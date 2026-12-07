# 1. Normativa vigente

Estado al 7 de diciembre de 2026. Esto es un resumen técnico, no asesoría legal: ante cualquier duda manda el texto oficial (enlaces en [fuentes](fuentes.md)).

## Las normas

| Norma | Qué fija |
|---|---|
| **Decreto Ejecutivo 44739-H**, Reglamento de Comprobantes Electrónicos (2 de octubre de 2024) | Obligaciones generales: quién emite, plazos, contingencia, conservación. Deroga el 41820-H. |
| **Resolución MH-DGT-RES-0027-2024** (13 de noviembre de 2024, Alcance 186 a La Gaceta 217) | Disposiciones técnicas. Pone en vigor el *Anexo y Estructuras* v4.4. Es también el PDF que se usa como **política de firma**. |
| **Resolución MH-DGT-RES-0001-2025** | Prorroga la obligatoriedad de la v4.4 al **1 de setiembre de 2025**. |
| **Comunicado del 22 de abril de 2026**, actualización de los Anexos v4.4 (CEv2) | Agrega códigos de referencia y de documento nuevos, obligatorios desde el **1 de noviembre de 2026**. |

## Fechas clave

| Fecha | Qué pasó |
|---|---|
| 1 de abril de 2025 | La v4.4 se puede usar de forma voluntaria. |
| 1 de setiembre de 2025 | La v4.4 es obligatoria; se deroga la 4.3. Las versiones anteriores solo sirven para notas que ajusten comprobantes emitidos con ellas. |
| 6 de octubre de 2025 | Arranca **TRIBU-CR**, que reemplaza a ATV. El facturador gratuito pasa a ser **Tico Factura**. Los códigos de actividad pasan a CIIU 4 (`NNNN.N`). |
| 1 de noviembre de 2026 | Obligatorios los códigos de referencia 13 a 17 y los documentos 19 y 20 de la actualización CEv2. |

## Obligaciones con impacto técnico

| Tema | Regla | Fuente |
|---|---|---|
| Envío | Inmediato y automatizado. | Reglamento, art. 21 |
| Sin internet | Firmar en el acto y enviar a más tardar **2 días hábiles** después, con situación 3 en la clave. | Reglamento, art. 21 |
| Contingencia | Si falla el sistema del emisor: comprobante provisional preimpreso y luego el electrónico dentro de 2 días hábiles, referenciándolo. | Reglamento, art. 23 |
| Validación de Hacienda | Hasta **3 horas** para aceptar o rechazar. Sin aceptación, el comprobante no respalda crédito fiscal ni gasto deducible. | Res. 0027-2024, art. 11 |
| Comprobante rechazado | No es válido. No se anula con nota de crédito: se emite uno nuevo que lo sustituye. | Res. 0027-2024, art. 9; Reglamento, art. 19 |
| Mensaje receptor | El receptor acepta, acepta parcialmente o rechaza dentro de **8 días hábiles** contados desde el primer día del mes siguiente. Sin beneficio fiscal y sin respuesta, se presume aceptado. | Res. 0027-2024, art. 10; Reglamento, art. 20 |
| Conservación | **5 años**, en el soporte electrónico que se prefiera. El facturador gratuito de Hacienda guarda solo 2 meses. | Reglamento, art. 22; Código de Normas y Procedimientos Tributarios, art. 109 |
| Representación gráfica | PDF entregado en el acto de la venta. El código QR está **suspendido** hasta que Hacienda lo comunique. | Res. 0027-2024, art. 5 y transitorio III |
| Proveedor de sistemas | Todo comprobante identifica al proveedor del software en `ProveedorSistemas`. Si el sistema es propio, va la cédula del mismo emisor. | Anexo v4.4, p. 4 |

## Qué cambió de la 4.3 a la 4.4

La bitácora del borrador enumera unos 145 cambios. Los que más afectan a quien programa:

- **`ProveedorSistemas`**: campo nuevo y obligatorio.
- **`CodigoActividadReceptor`**: nuevo. En la FE es condicional; Hacienda anunciará cuándo será obligatorio.
- **Código de actividad en CIIU 4**: formato `NNNN.N`, como lo devuelve `api.hacienda.go.cr/fe/ae`.
- **Medio de pago** pasa al resumen, hasta **4** medios con su monto, que deben sumar el total. Nuevos: **06 SINPE Móvil** y **07 Plataforma digital**.
- **Recibo Electrónico de Pago (REP)**, tipo 10: comprobante nuevo para pagos de ventas a crédito al Estado o de IVA diferido a 90 días.
- **Identificación**: tipos 05 (extranjero no domiciliado) y 06 (no contribuyente), solo para la Factura Electrónica de Compra. Preparación para cédulas jurídicas alfanuméricas.
- **Condiciones de venta** nuevas, del 12 al 15 (arrendamiento operativo y financiero, entre otras).
- **Código de descuento** obligatorio en cada descuento.
- **Base imponible** obligatoria, **`TotalDesgloseImpuesto`** en el resumen, nodo de impuestos específicos, totales no sujetos.
- **Códigos de referencia** nuevos: 13 anula por error material, 14 corrige monto por error material, 15 sustituye por error material, 16 sustituye comprobante rechazado, 17 pago a comprobante (exclusivo del REP).
- Se elimina el fax. En NC y ND, moneda y tipo de cambio pasan a obligatorios.
- **CABYS** ya era obligatorio desde la 4.3; la 4.4 agrega reglas para combos y para la partida arancelaria en exportación.

Los catálogos de códigos más usados están en [el capítulo 4](04-xml-v44.md).
