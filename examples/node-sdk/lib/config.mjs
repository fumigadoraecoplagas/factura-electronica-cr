// Configuración compartida por los scripts del ejemplo.
// Todo lo secreto sale de variables de entorno; nada queda escrito en el código.
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  Environment,
  getEnvironmentConfig,
  HttpClient,
  loadCredentials,
  TokenManager,
} from "@dojocoding/hacienda-sdk";

// Los archivos de credenciales que se copian desde Windows traen CRLF.
// Un "\r" al final del usuario o la clave produce un 401 que parece clave mala.
const limpio = (v) => (v ?? "").replace(/\r/g, "").trim();

export function requerida(nombre) {
  const valor = limpio(process.env[nombre]);
  if (!valor) throw new Error(`Falta la variable ${nombre}. Revisá tu .env (ver .env.example).`);
  return valor;
}

export function ambiente() {
  const a = limpio(process.env.HACIENDA_AMBIENTE) || "sandbox";
  if (a !== "sandbox" && a !== "produccion") throw new Error("HACIENDA_AMBIENTE debe ser sandbox o produccion.");
  return a;
}

export async function cargarEmisor() {
  const ruta = resolve(limpio(process.env.EMISOR_JSON) || "./emisor.json");
  const cfg = JSON.parse(await readFile(ruta, "utf8"));
  const id = cfg.emisor?.identificacion;
  if (!id || !/^0[1-4]$/.test(id.tipo) || !/^\d{9,12}$/.test(id.numero)) {
    throw new Error("emisor.identificacion inválida: tipo 01 a 04 y número de 9 a 12 dígitos.");
  }
  // En v4.4 el código de actividad va con punto (ej. 6201.0). El formato viejo de 6 dígitos da error -408.
  if (!/^\d{4}\.\d$/.test(cfg.codigoActividadEmisor ?? "")) {
    throw new Error('codigoActividadEmisor debe tener el formato NNNN.N (ej. "6201.0").');
  }
  return { sucursal: "001", terminal: "00001", ...cfg };
}

export function carpetaConsecutivos(emisor) {
  const base = limpio(process.env.CONSECUTIVOS_DIR) || "./.consecutivos";
  const { tipo, numero } = emisor.emisor.identificacion;
  // Un contador por ambiente y por emisor: jamás compartir el de pruebas con el de producción.
  return resolve(base, ambiente(), `${tipo}-${numero}`);
}

export async function clienteAutenticado(emisor) {
  const envConfig = getEnvironmentConfig(ambiente() === "produccion" ? Environment.Production : Environment.Sandbox);
  const tokenManager = new TokenManager({ envConfig });
  await tokenManager.authenticate(
    loadCredentials({
      username: requerida("HACIENDA_USUARIO"),
      password: requerida("HACIENDA_CLAVE"),
      idType: emisor.emisor.identificacion.tipo,
      idNumber: emisor.emisor.identificacion.numero,
    }),
  );
  return new HttpClient({ envConfig, tokenManager });
}

export async function cargarLlave() {
  return { p12: await readFile(resolve(requerida("HACIENDA_P12"))), pin: requerida("HACIENDA_PIN") };
}
