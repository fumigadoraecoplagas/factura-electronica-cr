// Ciclo completo de un comprobante, en tres pasos separados a propósito:
//
//   node --env-file=.env emitir.mjs preparar ordenes/fe-contado.json salida/fe-1
//   node --env-file=.env emitir.mjs enviar   salida/fe-1
//   node --env-file=.env emitir.mjs estado   salida/fe-1
//
// "preparar" no usa la red ni credenciales: asigna consecutivo, calcula, arma y valida contra el XSD.
// "enviar" firma y manda UNA sola vez; si algo se cae a medio camino, se usa "estado", nunca reenviar.
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { ApiError, getNextSequence, getStatus, signXml, submitAndWait, validateDocumentXml } from "@dojocoding/hacienda-sdk";
import { cargarEmisor, cargarLlave, carpetaConsecutivos, clienteAutenticado } from "./lib/config.mjs";
import { armarComprobante, solicitudRecepcion, validarOrden } from "./lib/comprobante.mjs";

const USO = "Uso: node emitir.mjs preparar <orden.json> <carpeta-nueva> | enviar <carpeta> | estado <carpeta>";
const [comando, entrada, destino, ...sobra] = process.argv.slice(2);

const guardar = (dir, nombre, valor, sobrescribir = false) =>
  writeFile(join(dir, nombre), typeof valor === "string" ? valor : JSON.stringify(valor, null, 2) + "\n", {
    mode: 0o600,
    flag: sobrescribir ? "w" : "wx", // "wx" falla si ya existe: protege la evidencia de envíos anteriores
  });
const leerJson = async (dir, nombre) => JSON.parse(await readFile(join(dir, nombre), "utf8"));
const existe = (dir, nombre) => stat(join(dir, nombre)).then(() => true, (e) => (e.code === "ENOENT" ? false : Promise.reject(e)));

async function preparar() {
  const orden = JSON.parse(await readFile(resolve(entrada), "utf8"));
  const tipo = validarOrden(orden); // valida antes de gastar un consecutivo
  const emisor = await cargarEmisor();
  const dir = resolve(destino);
  await mkdir(resolve(dir, ".."), { recursive: true });
  await mkdir(dir, { mode: 0o700 }); // falla si la carpeta ya existe: no se pisa un comprobante anterior
  const secuencia = await getNextSequence(tipo.codigo, emisor.sucursal, emisor.terminal, {
    configDir: carpetaConsecutivos(emisor),
  });
  const { doc, xml } = await armarComprobante({ orden, emisor, secuencia });
  await guardar(dir, "comprobante.json", doc);
  await guardar(dir, "sin-firmar.xml", xml);
  console.log(`Listo ${orden.tipo} ${doc.numeroConsecutivo} (clave ${doc.clave}), total ₡${doc.resumenFactura.totalComprobante}. Sin red.`);
}

async function enviar() {
  const dir = resolve(entrada);
  if ((await existe(dir, "intento.json")) || (await existe(dir, "solicitud.json"))) {
    throw new Error("Este comprobante ya tuvo un intento de envío. Usá 'estado'; reenviar la misma clave da 400 (ya fue recibido) y volver a firmar crea otra firma bajo la misma clave.");
  }
  const doc = await leerJson(dir, "comprobante.json");
  const xml = await readFile(join(dir, "sin-firmar.xml"), "utf8");
  if (!(await validateDocumentXml(xml)).valid) throw new Error("El XML guardado ya no valida; prepará uno nuevo.");

  const emisor = await cargarEmisor();
  const http = await clienteAutenticado(emisor);
  const { p12, pin } = await cargarLlave();
  const firmado = await signXml(xml, p12, pin);
  const xsd = await validateDocumentXml(firmado, { requireSignature: true });
  if (!xsd.valid) throw new Error("XML firmado inválido: " + xsd.issues.join("; "));

  const solicitud = solicitudRecepcion(doc, firmado);
  await guardar(dir, "firmado.xml", firmado);
  await guardar(dir, "solicitud.json", solicitud);
  // El marcador sobrevive a un corte de luz o timeout y bloquea un segundo "enviar".
  await guardar(dir, "intento.json", { clave: doc.clave, inicio: new Date().toISOString() });

  try {
    const r = await submitAndWait(http, solicitud, { onPoll: (s) => console.log(`Hacienda: ${s.status}`) });
    await guardar(dir, "resultado.json", r);
    if (r.responseXml) await guardar(dir, "respuesta-hacienda.xml", r.responseXml);
    console.log(`${r.clave}: ${r.status}${r.rejectionReason ? " | " + r.rejectionReason.replace(/\s+/g, " ").slice(0, 300) : ""}`);
    if (!r.accepted) process.exitCode = 1;
  } catch (e) {
    console.error(`No se sabe cómo terminó ${doc.clave}. Corré: node emitir.mjs estado ${entrada}`);
    if (yaRecibido(e)) console.error("Hacienda ya tiene esa clave: consultá su estado.");
    throw e;
  }
}

async function estado() {
  const dir = resolve(entrada);
  const doc = await leerJson(dir, "comprobante.json");
  const http = await clienteAutenticado(await cargarEmisor());
  const s = await getStatus(http, doc.clave);
  if (s.clave !== doc.clave) throw new Error("La respuesta no corresponde a la clave guardada.");
  await guardar(dir, "estado.json", s, true);
  if (s.responseXml) await guardar(dir, "respuesta-hacienda.xml", s.responseXml, true);
  console.log(`${doc.clave}: ${s.status}`);
}

// Hacienda responde 400 "ya fue recibido" a una clave repetida; algunas capas lo traducen a 409.
function yaRecibido(e) {
  return e instanceof ApiError && (e.statusCode === 409 || (e.statusCode === 400 && /ya fue recibido/i.test(JSON.stringify(e.responseBody ?? "") + e.message)));
}

const acciones = { preparar, enviar, estado };
if (!acciones[comando] || !entrada || sobra.length || (comando === "preparar") !== Boolean(destino)) {
  console.error(USO);
  process.exit(2);
}
acciones[comando]().catch((e) => {
  console.error(e instanceof Error ? e.message : String(e));
  process.exitCode = 1;
});
