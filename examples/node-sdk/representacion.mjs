// Representación gráfica (HTML y, opcional, PDF) de un comprobante ya preparado o enviado.
// Lee comprobante.json y resultado.json (o estado.json) de la carpeta del comprobante.
//
//   node representacion.mjs salida/fe-1            -> salida/fe-1/representacion.html
//   node representacion.mjs salida/fe-1 --pdf      -> además <clave>.pdf, <clave>.xml y <clave>_respuesta.xml
//
// Para --pdf hace falta playwright-core y un Chromium: `npx playwright install chromium`
// o la variable CHROMIUM_PATH apuntando a un Chrome instalado.
import { copyFile, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = dirname(fileURLToPath(import.meta.url));
const MEDIOS = { "01": "Efectivo", "02": "Tarjeta", "03": "Cheque", "04": "Transferencia", "05": "Recaudado por terceros", "06": "SINPE Móvil", "07": "Plataforma digital", "99": "Otros" };
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const leer = async (f) => { try { return JSON.parse(await readFile(f, "utf8")); } catch { return null; } };
const fechaCR = (iso) => new Date(iso).toLocaleString("es-CR", { timeZone: "America/Costa_Rica", dateStyle: "long", timeStyle: "short" });

export async function representar(dir) {
  const doc = JSON.parse(await readFile(join(dir, "comprobante.json"), "utf8"));
  const res = (await leer(join(dir, "estado.json"))) ?? (await leer(join(dir, "resultado.json")));
  const moneda = doc.resumenFactura.codigoTipoMoneda?.codigoMoneda ?? "CRC";
  const dinero = (n) => Number(n ?? 0).toLocaleString("es-CR", { style: "currency", currency: moneda });
  const tipo = doc.numeroConsecutivo.slice(8, 10);
  const titulo = { "01": "Factura electrónica", "04": "Tiquete electrónico", "02": "Nota de débito", "03": "Nota de crédito" }[tipo] ?? "Comprobante electrónico";
  const c = doc.numeroConsecutivo;
  const s = doc.resumenFactura;
  const e = doc.emisor;
  const r = doc.receptor;
  const estado = res?.status ?? "sin enviar";
  const sandbox = (res?.responseXml ?? "").includes("ambiente de pruebas");

  const filas = doc.detalleServicio.map((l) => `<tr><td>${l.numeroLinea}</td><td>${esc(l.detalle)}<small>CABYS ${l.codigoCabys}</small></td><td class="n">${l.cantidad}</td><td class="n">${dinero(l.precioUnitario)}</td><td class="n">${dinero((l.descuento ?? []).reduce((a, d) => a + Number(d.montoDescuento), 0))}</td><td class="n">${l.impuesto?.[0]?.tarifa ?? 0} %</td><td class="n">${dinero(l.montoTotalLinea)}</td></tr>`).join("");
  const sumas = [["Venta", s.totalVenta], ["Descuentos", s.totalDescuentos], ["Venta neta", s.totalVentaNeta], ["Impuestos", s.totalImpuesto]]
    .map(([k, v]) => `<div><span>${k}</span><span>${dinero(v)}</span></div>`).join("") + `<div class="t"><span>Total</span><span>${dinero(s.totalComprobante)}</span></div>`;

  const html = (await readFile(join(RAIZ, "plantilla/comprobante.html"), "utf8"))
    .replaceAll("{{TITULO}}", titulo)
    .replace("{{CONSECUTIVO}}", c)
    .replace("{{ESTADO}}", esc(`Hacienda: ${estado}${sandbox ? " (ambiente de pruebas, sin validez tributaria)" : ""}`))
    .replace("{{NUMERO}}", `${c.slice(0, 3)}-${c.slice(3, 8)}-${tipo}-${c.slice(10)}`)
    .replace("{{FECHA}}", fechaCR(doc.fechaEmision))
    .replace("{{EMISOR}}", `<b>${esc(e.nombreComercial ?? e.nombre)}</b><br>${esc(e.nombre)}<br>Cédula ${esc(e.identificacion.numero)} · ${esc(e.correoElectronico)}`)
    .replace("{{RECEPTOR}}", r ? `<b>${esc(r.nombre)}</b><br>Cédula ${esc(r.identificacion?.numero)}<br>${esc(r.correoElectronico)}` : "<b>Consumidor final</b>")
    .replace("{{CONDICION}}", doc.condicionVenta === "02" ? `Crédito ${doc.plazoCredito} días` : "Contado")
    .replace("{{MEDIO}}", s.medioPago.map((m) => MEDIOS[m.tipoMedioPago] ?? m.tipoMedioPago).join(", "))
    .replace("{{MONEDA}}", moneda)
    .replace("{{FILAS}}", filas)
    .replace("{{SUMAS}}", sumas)
    .replace("{{CLAVE}}", doc.clave);
  await writeFile(join(dir, "representacion.html"), html);
  return { doc, res };
}

async function pdf(dirs) {
  const { chromium } = await import("playwright-core");
  const navegador = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  for (const dir of dirs) {
    const { doc, res } = await representar(dir);
    if (res?.status !== "aceptado") { console.log(`${doc.numeroConsecutivo}: ${res?.status ?? "sin enviar"}, no se arma el paquete para el cliente.`); continue; }
    // Lo que se le entrega al receptor: XML firmado, respuesta de Hacienda y PDF, todos con la clave como nombre.
    await copyFile(join(dir, "firmado.xml"), join(dir, `${doc.clave}.xml`));
    await writeFile(join(dir, `${doc.clave}_respuesta.xml`), res.responseXml);
    const p = await navegador.newPage();
    await p.goto("file://" + join(dir, "representacion.html"));
    await p.pdf({ path: join(dir, `${doc.clave}.pdf`), format: "Letter", printBackground: true, preferCSSPageSize: true });
    await p.close();
    console.log(`${doc.numeroConsecutivo}: paquete listo en ${dir}`);
  }
  await navegador.close();
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const conPdf = process.argv.includes("--pdf");
  const dirs = process.argv.slice(2).filter((a) => a !== "--pdf").map((d) => resolve(d));
  if (!dirs.length) { console.error("Uso: node representacion.mjs <carpeta> [...] [--pdf]"); process.exit(2); }
  if (conPdf) await pdf(dirs);
  else for (const d of dirs) { await representar(d); console.log(join(d, "representacion.html")); }
}
