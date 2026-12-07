#!/usr/bin/env node
// Lee o arma una clave numérica de 50 dígitos, sin dependencias.
//
//   node tools/clave.mjs 50607122600310100000000100001010000000001132525595
//   node tools/clave.mjs armar --cedula 3101000000 --tipo 01 --consecutivo 1 [--sucursal 001] [--terminal 00001] [--situacion 1] [--fecha 2026-12-07]
//
// Estructura (50 dígitos):
//   506         código de país
//   DDMMAA      día, mes y año de emisión
//   12 dígitos  cédula del emisor, rellenada con ceros a la izquierda
//   20 dígitos  número consecutivo: sucursal(3) + terminal(5) + tipo(2) + número(10)
//   1 dígito    situación: 1 normal, 2 contingencia, 3 sin internet
//   8 dígitos   código de seguridad (aleatorio, lo genera el emisor)
import { randomInt } from "node:crypto";

const TIPOS = {
  "01": "Factura electrónica", "02": "Nota de débito", "03": "Nota de crédito", "04": "Tiquete electrónico",
  "05": "Confirmación de aceptación (mensaje receptor)", "06": "Aceptación parcial (mensaje receptor)",
  "07": "Rechazo (mensaje receptor)", "08": "Factura electrónica de compra", "09": "Factura electrónica de exportación",
  "10": "Recibo electrónico de pago",
};
const SITUACION = { 1: "normal", 2: "contingencia", 3: "sin internet" };

export function leerClave(clave) {
  if (!/^\d{50}$/.test(clave)) throw new Error("La clave debe tener exactamente 50 dígitos.");
  const c = clave.slice(21, 41);
  return {
    pais: clave.slice(0, 3),
    fecha: `20${clave.slice(7, 9)}-${clave.slice(5, 7)}-${clave.slice(3, 5)}`,
    cedulaEmisor: clave.slice(9, 21).replace(/^0+/, ""),
    consecutivo: c,
    sucursal: c.slice(0, 3),
    terminal: c.slice(3, 8),
    tipo: `${c.slice(8, 10)} ${TIPOS[c.slice(8, 10)] ?? "desconocido"}`,
    numero: Number(c.slice(10)),
    situacion: `${clave[41]} ${SITUACION[clave[41]] ?? "desconocida"}`,
    codigoSeguridad: clave.slice(42),
  };
}

export function armarClave({ cedula, tipo, consecutivo, sucursal = "001", terminal = "00001", situacion = "1", fecha = new Date(), seguridad }) {
  // La fecha va en hora de Costa Rica: a las 7 p. m. del 31 en CR ya es día 1 en UTC.
  const cr = new Date(new Date(fecha).getTime() - 6 * 3600 * 1000);
  const ddmmaa = [cr.getUTCDate(), cr.getUTCMonth() + 1, cr.getUTCFullYear() % 100].map((n) => String(n).padStart(2, "0")).join("");
  const consec = `${sucursal}${terminal}${tipo}${String(consecutivo).padStart(10, "0")}`;
  const seg = seguridad ?? String(randomInt(0, 1e8)).padStart(8, "0");
  const clave = `506${ddmmaa}${String(cedula).padStart(12, "0")}${consec}${situacion}${seg}`;
  if (clave.length !== 50) throw new Error("Algún componente tiene un largo inválido.");
  return clave;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [primero, ...resto] = process.argv.slice(2);
  if (primero === "armar") {
    const o = {};
    for (let i = 0; i < resto.length; i += 2) o[resto[i].replace(/^--/, "")] = resto[i + 1];
    if (!o.cedula || !o.tipo || !o.consecutivo) { console.error("Faltan --cedula, --tipo y --consecutivo."); process.exit(2); }
    if (o.fecha) o.fecha = new Date(`${o.fecha}T12:00:00-06:00`);
    console.log(armarClave(o));
  } else if (primero) {
    console.table(leerClave(primero));
  } else {
    console.error("Uso: node tools/clave.mjs <clave> | armar --cedula N --tipo 01 --consecutivo N");
    process.exit(2);
  }
}
