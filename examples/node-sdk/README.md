# Ejemplo en Node.js: de una orden a un comprobante aceptado

Scripts pequeños sobre [`@dojocoding/hacienda-sdk`](https://www.npmjs.com/package/@dojocoding/hacienda-sdk) (MIT) que cubren el ciclo completo en el **sandbox** de Hacienda: consecutivo, cálculo, XML v4.4, validación XSD, firma XAdES-EPES, envío, consulta de estado y representación gráfica.

Probado el 7 de diciembre de 2026: las tres órdenes de `ordenes/` fueron **aceptadas** por el sandbox (FE de contado, FE a crédito con descuento y TE a consumidor final).

## Requisitos

- Node.js 22 o superior.
- Credenciales de pruebas y llave criptográfica de pruebas (ver [docs/07-credenciales-y-llave.md](../../docs/07-credenciales-y-llave.md)).

```bash
cd examples/node-sdk
npm install
cp .env.example .env               # llenar usuario, clave, ruta del .p12 y PIN
cp emisor.example.json emisor.json # datos reales del emisor (no son secretos, pero no van al repo)
```

## Uso

```bash
# 1. Preparar: asigna consecutivo, calcula, arma el XML y lo valida contra el XSD. No usa la red.
node --env-file=.env emitir.mjs preparar ordenes/fe-contado.json salida/fe-1

# 2. Enviar: firma, hace POST /recepcion y espera la respuesta.
node --env-file=.env emitir.mjs enviar salida/fe-1

# 3. Si el envío se cortó o quedó "procesando": consultar, nunca reenviar.
node --env-file=.env emitir.mjs estado salida/fe-1

# Representación gráfica (HTML) y paquete para el cliente (XML + respuesta + PDF)
node representacion.mjs salida/fe-1 --pdf

# Varios casos de una vez (solo sandbox)
node --env-file=.env lote.mjs ordenes/*.json --salida salida/lote-1

# Consulta pública de un contribuyente (sin credenciales)
node consultar-contribuyente.mjs 3101123456
```

## Qué queda en la carpeta de cada comprobante

| Archivo | Para qué |
|---|---|
| `comprobante.json` | El objeto que se convirtió en XML. |
| `sin-firmar.xml` | XML v4.4 validado contra el XSD. |
| `firmado.xml` | Lo que se envió. Es el documento legal. |
| `solicitud.json` | Cuerpo exacto del POST, incluye el XML en base64. |
| `intento.json` | Marca que ya hubo un envío: bloquea un segundo `enviar`. |
| `resultado.json` / `estado.json` | Estado devuelto por Hacienda. |
| `respuesta-hacienda.xml` | `MensajeHacienda` firmado por Hacienda: la prueba de aceptación o rechazo. |

## Formato de una orden

```json
{
  "tipo": "FE",
  "receptor": { "nombre": "...", "identificacion": { "tipo": "02", "numero": "3101123456" }, "correoElectronico": "..." },
  "condicionVenta": "02",
  "plazoCredito": "30",
  "medioPago": "04",
  "lineas": [
    {
      "codigoCabys": "8314300000000",
      "cantidad": 1,
      "unidadMedida": "Sp",
      "detalle": "Desarrollo de software",
      "precioUnitario": 30000,
      "esServicio": true,
      "descuento": [{ "montoDescuento": 5000, "codigoDescuento": "07", "naturalezaDescuento": "Descuento comercial" }],
      "impuesto": [{ "codigo": "01", "codigoTarifaIVA": "08", "tarifa": 13 }]
    }
  ]
}
```

`precioUnitario` va **sin IVA**. Si tu sistema guarda montos con IVA, dividí entre 1,13 y redondeá a 5 decimales antes de armar la línea. Los catálogos de códigos (condición de venta, medio de pago, tarifas, unidades) están en [docs/04-xml-v44.md](../../docs/04-xml-v44.md).

## Archivos

- `lib/config.mjs`: variables de entorno, emisor, cliente autenticado. Limpia los `\r` de credenciales copiadas desde Windows.
- `lib/comprobante.mjs`: orden a comprobante y XML. Es el núcleo que también usa la infraestructura de Firebase.
- `emitir.mjs`, `lote.mjs`, `representacion.mjs`, `consultar-contribuyente.mjs`: los comandos.
- `plantilla/comprobante.html`: representación gráfica neutra, para adaptar a tu marca.
