// Envía un lote de órdenes al sandbox y deja un resumen. Útil para probar muchos casos de una vez
// (contado, crédito, descuentos, TE) antes de pasar a producción.
//
//   node --env-file=.env lote.mjs ordenes/*.json --salida salida/lote-1
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { getNextSequence, signXml, submitAndWait, validateDocumentXml } from "@dojocoding/hacienda-sdk";
import { ambiente, cargarEmisor, cargarLlave, carpetaConsecutivos, clienteAutenticado } from "./lib/config.mjs";
import { armarComprobante, solicitudRecepcion, validarOrden } from "./lib/comprobante.mjs";

const args = process.argv.slice(2);
const i = args.indexOf("--salida");
if (i < 0 || !args[i + 1] || i === 0) {
  console.error("Uso: node lote.mjs <orden.json> [...] --salida <carpeta>");
  process.exit(2);
}
const salida = resolve(args[i + 1]);
const archivos = args.slice(0, i);
if (ambiente() !== "sandbox") throw new Error("lote.mjs solo corre contra el sandbox.");

const emisor = await cargarEmisor();
const http = await clienteAutenticado(emisor);
const { p12, pin } = await cargarLlave();
await mkdir(salida, { recursive: true });

const resumen = [];
for (const archivo of archivos) {
  const orden = JSON.parse(await readFile(archivo, "utf8"));
  let fila = { orden: basename(archivo), tipo: orden.tipo };
  try {
    const tipo = validarOrden(orden);
    const secuencia = await getNextSequence(tipo.codigo, emisor.sucursal, emisor.terminal, { configDir: carpetaConsecutivos(emisor) });
    const { doc, xml } = await armarComprobante({ orden, emisor, secuencia });
    const dir = join(salida, doc.numeroConsecutivo);
    await mkdir(dir);
    const firmado = await signXml(xml, p12, pin);
    if (!(await validateDocumentXml(firmado, { requireSignature: true })).valid) throw new Error("firma no valida contra el XSD");
    await writeFile(join(dir, "comprobante.json"), JSON.stringify(doc, null, 2));
    await writeFile(join(dir, "firmado.xml"), firmado);
    const r = await submitAndWait(http, solicitudRecepcion(doc, firmado));
    await writeFile(join(dir, "resultado.json"), JSON.stringify(r, null, 2));
    fila = { ...fila, consecutivo: doc.numeroConsecutivo, total: doc.resumenFactura.totalComprobante, estado: r.status, motivo: (r.rejectionReason ?? "").replace(/\s+/g, " ").slice(0, 300) };
  } catch (e) {
    fila = { ...fila, estado: "error", motivo: e.message.slice(0, 300) };
  }
  resumen.push(fila);
  console.log(`${fila.tipo} ${fila.consecutivo ?? "-"} ${fila.orden} -> ${fila.estado}${fila.motivo ? " | " + fila.motivo : ""}`);
}
await writeFile(join(salida, "resumen.json"), JSON.stringify(resumen, null, 2));
const ok = resumen.filter((f) => f.estado === "aceptado").length;
console.log(`${ok} de ${resumen.length} aceptados.`);
if (ok !== resumen.length) process.exitCode = 1;
