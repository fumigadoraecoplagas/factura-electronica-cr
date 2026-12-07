// Infraestructura de ejemplo en Firebase (Cloud Functions v2 + Firestore + Cloud Storage).
//
// Flujo:
//   1. emitirComprobante (callable): valida la orden y, en UNA transacción, asigna el consecutivo
//      y crea comprobantes/{clave} con estado "preparado". Sin huecos ni consecutivos repetidos
//      aunque haya varias instancias corriendo.
//   2. enviarComprobante (trigger de Firestore): toma el documento, lo marca "enviando" (candado),
//      firma, guarda el XML en Storage y hace POST /recepcion con callbackUrl.
//   3. callbackHacienda (HTTP): Hacienda avisa. No se confía en el cuerpo: se vuelve a consultar
//      GET /recepcion/{clave} con nuestro token y se guarda eso.
//   4. reconciliarPendientes (cada 10 min): consulta lo que quedó en "procesando" o "enviando"
//      porque el callback no llegó o la función se cayó a medio envío.
//
// Secretos en Secret Manager (firebase functions:secrets:set NOMBRE):
//   HACIENDA_USUARIO, HACIENDA_CLAVE, HACIENDA_PIN, HACIENDA_P12_B64 (el .p12 en base64)
import { initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { defineSecret, defineString } from "firebase-functions/params";
import { HttpsError, onCall, onRequest } from "firebase-functions/v2/https";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { logger } from "firebase-functions";
import {
  ApiError,
  Environment,
  extractRejectionReason,
  getEnvironmentConfig,
  getStatus,
  HttpClient,
  loadCredentials,
  signXml,
  submitDocument,
  TokenManager,
  validateDocumentXml,
} from "@dojocoding/hacienda-sdk";
// Copiado desde examples/node-sdk/lib por el predeploy de firebase.json: el mismo núcleo que se probó en sandbox.
import { armarComprobante, solicitudRecepcion, validarOrden } from "./comprobante.mjs";

initializeApp();
const db = getFirestore();

const USUARIO = defineSecret("HACIENDA_USUARIO");
const CLAVE = defineSecret("HACIENDA_CLAVE");
const PIN = defineSecret("HACIENDA_PIN");
const P12 = defineSecret("HACIENDA_P12_B64");
const AMBIENTE = defineString("HACIENDA_AMBIENTE", { default: "sandbox" });
const EMISOR_ID = defineString("EMISOR_ID", { description: "Documento emisores/{id} con los datos del emisor" });
const CALLBACK_URL = defineString("CALLBACK_URL", { default: "" });
const SECRETOS = [USUARIO, CLAVE, PIN, P12];
const REGION = "us-central1";

// El token de Hacienda dura unos minutos; se reutiliza mientras viva la instancia.
let http;
async function cliente(emisor) {
  if (http) return http;
  const envConfig = getEnvironmentConfig(AMBIENTE.value() === "produccion" ? Environment.Production : Environment.Sandbox);
  const tokenManager = new TokenManager({ envConfig });
  await tokenManager.authenticate(
    loadCredentials({
      username: USUARIO.value().trim(),
      password: CLAVE.value().trim(),
      idType: emisor.emisor.identificacion.tipo,
      idNumber: emisor.emisor.identificacion.numero,
    }),
  );
  http = new HttpClient({ envConfig, tokenManager });
  return http;
}

async function cargarEmisor() {
  const snap = await db.doc(`emisores/${EMISOR_ID.value()}`).get();
  if (!snap.exists) throw new Error(`No existe emisores/${EMISOR_ID.value()}`);
  return { sucursal: "001", terminal: "00001", ...snap.data() };
}

// 1. Asignar consecutivo y crear el comprobante en la misma transacción.
export const emitirComprobante = onCall({ region: REGION }, async (req) => {
  if (!req.auth?.token?.facturar) throw new HttpsError("permission-denied", "Hace falta el claim 'facturar'.");
  const orden = req.data?.orden;
  let tipo;
  try { tipo = validarOrden(orden); } catch (e) { throw new HttpsError("invalid-argument", e.message); }

  const emisor = await cargarEmisor();
  const llave = `${AMBIENTE.value()}-${tipo.codigo}-${emisor.sucursal}-${emisor.terminal}`;
  const refCons = db.doc(`emisores/${EMISOR_ID.value()}/consecutivos/${llave}`);

  // Idempotencia: el cliente manda un id propio; si repite la llamada, recibe la misma clave.
  const idCliente = String(req.data?.idempotencia ?? "");
  if (!/^[\w-]{8,64}$/.test(idCliente)) throw new HttpsError("invalid-argument", "Falta 'idempotencia' (8 a 64 caracteres).");
  const refIdem = db.doc(`emisores/${EMISOR_ID.value()}/idempotencia/${idCliente}`);

  return db.runTransaction(async (tx) => {
    const previo = await tx.get(refIdem);
    if (previo.exists) return { clave: previo.data().clave, repetido: true };
    const actual = (await tx.get(refCons)).data()?.ultimo ?? 0;
    const secuencia = actual + 1;
    const { doc, xml } = await armarComprobante({ orden, emisor, secuencia });
    tx.set(refCons, { ultimo: secuencia, actualizado: FieldValue.serverTimestamp() }, { merge: true });
    tx.set(refIdem, { clave: doc.clave, creado: FieldValue.serverTimestamp() });
    tx.create(db.doc(`comprobantes/${doc.clave}`), {
      estado: "preparado",
      ambiente: AMBIENTE.value(),
      tipo: orden.tipo,
      consecutivo: doc.numeroConsecutivo,
      total: doc.resumenFactura.totalComprobante,
      comprobante: doc,
      xmlSinFirmar: xml,
      creadoPor: req.auth.uid,
      creado: FieldValue.serverTimestamp(),
    });
    return { clave: doc.clave, consecutivo: doc.numeroConsecutivo };
  });
});

// 2. Firmar y enviar. El candado "enviando" evita que un reintento del trigger mande dos veces.
export const enviarComprobante = onDocumentCreated(
  { document: "comprobantes/{clave}", region: REGION, secrets: SECRETOS, retry: false },
  async (event) => {
    const ref = event.data.ref;
    const tomado = await db.runTransaction(async (tx) => {
      const d = (await tx.get(ref)).data();
      if (d.estado !== "preparado") return null;
      tx.update(ref, { estado: "enviando", enviando: FieldValue.serverTimestamp() });
      return d;
    });
    if (!tomado) return;

    try {
      const emisor = await cargarEmisor();
      const firmado = await signXml(tomado.xmlSinFirmar, Buffer.from(P12.value(), "base64"), PIN.value().trim());
      const xsd = await validateDocumentXml(firmado, { requireSignature: true });
      if (!xsd.valid) throw new Error("XSD: " + xsd.issues.join("; "));

      // Cloud Storage: la ley pide conservar los comprobantes; Firestore no es lugar para XML grandes.
      const ruta = `comprobantes/${tomado.ambiente}/${event.params.clave}.xml`;
      await getStorage().bucket().file(ruta).save(firmado, { contentType: "application/xml", resumable: false });

      const solicitud = solicitudRecepcion(tomado.comprobante, firmado);
      if (CALLBACK_URL.value()) solicitud.callbackUrl = CALLBACK_URL.value();
      await submitDocument(await cliente(emisor), solicitud);
      await ref.update({ estado: "procesando", xmlFirmado: ruta, enviado: FieldValue.serverTimestamp() });
    } catch (e) {
      // Clave repetida (400 "ya fue recibido", o 409 según la capa): no es error, queda para reconciliar.
      const yaRecibido = e instanceof ApiError && (e.statusCode === 409 || (e.statusCode === 400 && /ya fue recibido/i.test(JSON.stringify(e.responseBody ?? "") + e.message)));
      logger.error("envio", { clave: event.params.clave, error: e.message });
      await ref.update(yaRecibido ? { estado: "procesando" } : { estado: "error", error: String(e.message).slice(0, 1000) });
    }
  },
);

async function actualizarDesdeHacienda(clave) {
  const ref = db.doc(`comprobantes/${clave}`);
  const s = await getStatus(await cliente(await cargarEmisor()), clave);
  if (s.clave !== clave) throw new Error("respuesta de otra clave");
  const cambios = { estado: s.status, consultado: FieldValue.serverTimestamp() };
  if (s.responseXml) {
    const ruta = `comprobantes/respuestas/${clave}.xml`;
    await getStorage().bucket().file(ruta).save(s.responseXml, { contentType: "application/xml", resumable: false });
    cambios.xmlRespuesta = ruta;
  }
  const motivo = s.responseXml ? extractRejectionReason(s.responseXml) : undefined;
  if (motivo) cambios.motivoRechazo = motivo.slice(0, 2000);
  await ref.update(cambios);
  return s.status;
}

// 3. Callback de Hacienda. Responder rápido; la verdad sale de nuestra propia consulta.
export const callbackHacienda = onRequest({ region: REGION, secrets: SECRETOS }, async (req, res) => {
  const clave = String(req.body?.clave ?? "");
  if (req.method !== "POST" || !/^\d{50}$/.test(clave)) return res.status(400).end();
  const existe = (await db.doc(`comprobantes/${clave}`).get()).exists;
  if (!existe) return res.status(404).end();
  try { await actualizarDesdeHacienda(clave); } catch (e) { logger.warn("callback", { clave, error: e.message }); }
  res.status(200).end();
});

// 4. Red de seguridad: lo que lleva más de 5 minutos sin respuesta final.
export const reconciliarPendientes = onSchedule({ schedule: "every 10 minutes", region: REGION, secrets: SECRETOS }, async () => {
  const limite = Timestamp.fromMillis(Date.now() - 5 * 60 * 1000);
  const q = await db.collection("comprobantes").where("estado", "in", ["procesando", "recibido", "enviando"]).where("creado", "<", limite).limit(50).get();
  for (const d of q.docs) {
    try { logger.info("reconciliado", { clave: d.id, estado: await actualizarDesdeHacienda(d.id) }); }
    catch (e) { logger.warn("reconciliar", { clave: d.id, error: e.message }); }
  }
});
