# 12. Representación gráfica y entrega al cliente

El documento legal es el **XML firmado**. El PDF es una representación gráfica para que una persona lo lea. Al receptor se le entregan tres archivos, normalmente por correo, todos nombrados con la clave:

| Archivo | Contenido |
|---|---|
| `<clave>.xml` | El comprobante firmado tal como se envió a Hacienda. |
| `<clave>_respuesta.xml` | El `MensajeHacienda` firmado por Hacienda con el estado (aceptado o rechazado). |
| `<clave>.pdf` | La representación gráfica. |

El receptor que es contribuyente usa el XML (no el PDF) para registrar la compra y, si corresponde, para enviar su propio mensaje receptor de aceptación o rechazo.

## Qué debe mostrar el PDF

Como mínimo, lo que permite al receptor ubicar el comprobante y verificar los montos:

- Tipo de comprobante y número consecutivo.
- Clave numérica completa.
- Fecha de emisión.
- Emisor y receptor con nombre y cédula.
- Condición de venta, plazo si es crédito, medio de pago y moneda.
- Líneas con detalle, cantidad, precio, descuento, impuesto y total.
- Totales: venta, descuentos, venta neta, impuestos y total del comprobante.

Ver [`plantilla/comprobante.html`](../examples/node-sdk/plantilla/comprobante.html) y [`representacion.mjs`](../examples/node-sdk/representacion.mjs). El PDF se genera con Chromium (Playwright) a partir del HTML; cualquier motor que imprima HTML sirve.

## Recomendaciones

- **Armá el PDF después de la respuesta**, no antes. Así el PDF puede decir "aceptado" y no se le manda al cliente algo que después Hacienda rechazó.
- **No pongas en el PDF información que no está en el XML** (otro total, otra fecha). Si hay diferencias, vale el XML.
- Si el comprobante es de pruebas, el PDF debe decirlo con claridad.
