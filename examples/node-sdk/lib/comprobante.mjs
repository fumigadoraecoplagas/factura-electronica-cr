// Arma un comprobante v4.4 (FE o TE) a partir de una "orden" simple.
// Separado de emitir.mjs para que lote.mjs y la infraestructura lo reutilicen.
import {
  buildClave,
  buildFacturaXml,
  buildTiqueteXml,
  calculateInvoiceSummary,
  calculateLineItemTotals,
  DocumentType,
  Situation,
  validateDocumentXml,
  validateFacturaInput,
} from "@dojocoding/hacienda-sdk";

export const TIPOS = {
  FE: { codigo: DocumentType.FACTURA_ELECTRONICA, construir: buildFacturaXml, pideReceptor: true },
  TE: { codigo: DocumentType.TIQUETE_ELECTRONICO, construir: buildTiqueteXml, pideReceptor: false },
};

// Hacienda espera la hora de Costa Rica (UTC-6, sin horario de verano).
// El sandbox también acepta UTC con "Z", pero así el XML coincide con lo que ve el cliente.
export function fechaCostaRica(fecha = new Date()) {
  const cr = new Date(fecha.getTime() - 6 * 3600 * 1000);
  return cr.toISOString().slice(0, 19) + "-06:00";
}

const CAMPOS_ORDEN = ["tipo", "receptor", "codigoActividadReceptor", "condicionVenta", "plazoCredito", "medioPago", "lineas", "otros"];
const CAMPOS_LINEA = ["codigoCabys", "codigoComercial", "cantidad", "unidadMedida", "detalle", "precioUnitario", "descuento", "impuesto", "esServicio"];

function soloCampos(obj, permitidos, ruta) {
  for (const k of Object.keys(obj)) {
    if (!permitidos.includes(k)) throw new Error(`${ruta}.${k} no está soportado en este ejemplo; mapealo explícitamente antes de usarlo.`);
  }
}

export function validarOrden(orden) {
  soloCampos(orden, CAMPOS_ORDEN, "orden");
  const tipo = TIPOS[orden.tipo];
  if (!tipo) throw new Error('orden.tipo debe ser "FE" o "TE".');
  if (tipo.pideReceptor && !orden.receptor?.identificacion) throw new Error("Una FE necesita receptor con identificación.");
  if (orden.condicionVenta === "02" && !orden.plazoCredito) throw new Error("Venta a crédito (02) necesita plazoCredito en días.");
  if (!Array.isArray(orden.lineas) || orden.lineas.length === 0) throw new Error("orden.lineas no puede venir vacía.");
  orden.lineas.forEach((l, i) => {
    soloCampos(l, CAMPOS_LINEA, `orden.lineas.${i}`);
    if (!/^\d{13}$/.test(l.codigoCabys)) throw new Error(`orden.lineas.${i}.codigoCabys debe tener 13 dígitos.`);
  });
  return tipo;
}

/**
 * Convierte orden + emisor + consecutivo en el objeto del comprobante y su XML sin firmar.
 * No toca la red: se puede correr sin credenciales.
 */
export async function armarComprobante({ orden, emisor, secuencia, fecha = new Date() }) {
  const tipo = validarOrden(orden);
  const { sucursal, terminal } = emisor;
  const lineas = orden.lineas.map((l, i) => calculateLineItemTotals({ ...l, numeroLinea: i + 1 }));
  const resumen = calculateInvoiceSummary(lineas);

  const clave = buildClave({
    date: fecha,
    taxpayerId: emisor.emisor.identificacion.numero,
    branch: sucursal,
    pos: terminal,
    documentType: tipo.codigo,
    sequence: secuencia,
    situation: Situation.NORMAL,
  });

  const doc = {
    proveedorSistemas: emisor.proveedorSistemas,
    codigoActividadEmisor: emisor.codigoActividadEmisor,
    ...(orden.codigoActividadReceptor ? { codigoActividadReceptor: orden.codigoActividadReceptor } : {}),
    clave,
    numeroConsecutivo: `${sucursal}${terminal}${tipo.codigo}${String(secuencia).padStart(10, "0")}`,
    fechaEmision: fechaCostaRica(fecha),
    emisor: emisor.emisor,
    ...(orden.receptor ? { receptor: orden.receptor } : {}),
    condicionVenta: orden.condicionVenta,
    ...(orden.plazoCredito ? { plazoCredito: String(orden.plazoCredito) } : {}),
    detalleServicio: lineas,
    resumenFactura: {
      ...resumen,
      // v4.4: el medio de pago pasó al resumen y admite varios, cada uno con su monto.
      medioPago: [{ tipoMedioPago: orden.medioPago, totalMedioPago: resumen.totalComprobante }],
    },
    ...(orden.otros ? { otros: orden.otros } : {}),
  };

  if (orden.tipo === "FE") {
    const v = validateFacturaInput(doc);
    if (!v.valid) throw new Error("Reglas de negocio: " + JSON.stringify(v.errors));
  }
  const xml = tipo.construir(doc);
  const xsd = await validateDocumentXml(xml);
  if (!xsd.valid) throw new Error("XSD v4.4: " + xsd.issues.join("; "));
  return { doc, xml };
}

/** Cuerpo del POST /recepcion a partir del comprobante y su XML firmado. */
export function solicitudRecepcion(doc, xmlFirmado) {
  return {
    clave: doc.clave,
    fecha: doc.fechaEmision,
    emisor: {
      tipoIdentificacion: doc.emisor.identificacion.tipo,
      numeroIdentificacion: doc.emisor.identificacion.numero,
    },
    ...(doc.receptor?.identificacion
      ? {
          receptor: {
            tipoIdentificacion: doc.receptor.identificacion.tipo,
            numeroIdentificacion: doc.receptor.identificacion.numero,
          },
        }
      : {}),
    comprobanteXml: Buffer.from(xmlFirmado).toString("base64"),
  };
}
