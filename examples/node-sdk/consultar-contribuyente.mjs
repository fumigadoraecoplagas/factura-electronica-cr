// Consulta pública de un contribuyente en Hacienda: nombre, régimen, situación y actividades económicas.
// No necesita credenciales. Sirve para validar al receptor antes de facturarle y para
// llenar CodigoActividadReceptor (obligatorio en v4.4 cuando el receptor está inscrito).
//
//   node consultar-contribuyente.mjs 3101123456
const API = "https://api.hacienda.go.cr/fe/ae";

const id = (process.argv[2] ?? "").replace(/\D/g, "");
if (!/^\d{9,12}$/.test(id)) {
  console.error("Uso: node consultar-contribuyente.mjs <cédula de 9 a 12 dígitos, sin guiones>");
  process.exit(2);
}

const r = await fetch(`${API}?identificacion=${id}`, { headers: { accept: "application/json" } });
if (r.status === 404) {
  console.log(`${id}: no está inscrito en Hacienda (a un no inscrito se le emite FE sin actividad del receptor, o TE).`);
  process.exit(0);
}
if (!r.ok) throw new Error(`Hacienda respondió ${r.status}. Este API limita la cantidad de consultas por minuto: no lo llames en cada tecla.`);

const c = await r.json();
console.log(`${c.nombre} (tipo ${c.tipoIdentificacion})`);
console.log(`Régimen: ${c.regimen?.descripcion ?? "?"} | Estado: ${c.situacion?.estado ?? "?"} | Moroso: ${c.situacion?.moroso ?? "?"} | Omiso: ${c.situacion?.omiso ?? "?"}`);
for (const a of c.actividades ?? []) {
  console.log(`  ${a.codigo}  ${a.estado === "A" ? "activa  " : "inactiva"}  ${a.descripcion}`);
}
