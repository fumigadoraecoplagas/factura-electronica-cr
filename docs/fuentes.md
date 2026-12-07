# Fuentes

Consultadas entre el 5 y el 7 de diciembre de 2026. Las de Hacienda se descargaron y se revisaron directamente; los endpoints se probaron con `curl`.

## Oficiales (Ministerio de Hacienda)

- Reglamento de Comprobantes Electrónicos, Decreto 44739-H: <https://www.hacienda.go.cr/docs/REGLAMENTO_DE_COMPROBANTES_ELECTRONICOS.pdf>
- Resolución MH-DGT-RES-0027-2024 (también es la política de firma): <https://cdn.comprobanteselectronicos.go.cr/xml-schemas/Resoluci%C3%B3n_General_sobre_disposiciones_t%C3%A9cnicas_comprobantes_electr%C3%B3nicos_para_efectos_tributarios.pdf>
- Anexos y Estructuras v4.4 (bitácora al 22-abr-2026): <https://www.hacienda.go.cr/docs/ANEXOS_Y_ESTRUCTURAS_V4.4.pdf>
- Actualización de los Anexos v4.4 (CEv2, abril de 2026): <https://www.hacienda.go.cr/docs/ActualizacionAnexosyEstructurasVersion4.4CEv2.pdf>
- Esquemas XSD v4.4: `https://www.hacienda.go.cr/docs/<Tipo>_V4.4.xsd` (ver [`tools/descargar-xsd.sh`](../tools/descargar-xsd.sh))
- Guía del IdP: <https://www.hacienda.go.cr/docs/Guia_IdP.pdf>
- Documentación del API de recepción: <https://www.hacienda.go.cr/docs/ComprobantesElectronicosAPI.html>
- Comunicado CP-08-2025, prórroga de la v4.4 (copia publicada por un tercero): <https://guru-soft.com/wp-content/uploads/2025/03/CP08-TRIBUTACION_AMPLIA-PLAZO_PARA_IMPLEMENTAR_CAMBIOS_EN_COMPROBANTES_ELECTRONICOS-1.pdf>
- Oficina Virtual TRIBU-CR: <https://ovitribucr.hacienda.go.cr>
- APIs públicas: `https://api.hacienda.go.cr/fe/ae`, `/fe/cabys`, `/fe/ex`, `/indicadores/tc`

## Secundarias (prensa y firmas)

- KPMG, Tax News Flash, Costa Rica, 20-nov-2024: <https://kpmg.com/kpmg-us/content/dam/kpmg/taxnewsflash/pdf/2024/11/tnf-costa-rica-nov20-2024.pdf>
- EY, ampliación del plazo de implementación: <https://www.ey.com/es_ce/technical/tax/tax-alerts/costa-rica-amplicacion-plazo-implementacion-comprobantes-electronicos>
- El Financiero, Hacienda aplicará versión 4.4: <https://www.elfinancierocr.com/finanzas/hacienda-aplicara-version-44-de-facturacion/26AWMEZ7WVEYNFN72ZZT4XZJ2A/story/>
- El Financiero, caída del sistema de factura electrónica: <https://www.elfinancierocr.com/tecnologia/sistema-de-factura-electronica-de-hacienda-volvio/43UJUMF4JRHNXA24UPTH5PUETE/story>
- Teletica, lanzamiento de TRIBU-CR: <https://www.teletica.com/nacional/este-lunes-hacienda-lanza-tribu-cr-el-nuevo-sistema-tributario-con-facturador-gratuito_393790>
- Delfino, inicio de TRIBU-CR: <https://www.delfino.cr/2025/10/este-6-de-octubre-inicia-el-nuevo-sistema-tributario-tribu-cr>
- Delfino, fallas de PDF en Tico Factura: <https://delfino.cr/2026/08/colegio-de-contadores-publicos-alerta-sobre-fallas-para-generar-pdf-en-tico-factura>
- Diario Extra, actualizar el código de actividad: <https://www.diarioextra.com/noticia/recuerde-actualizar-el-codigo-de-la-actividad-de-su-empresa/>
- Siempre al Día, códigos de actividad: <https://siemprealdia.co/costa-rica/impuestos/codigos-de-actividades-economicas-en-costa-rica/>
- Siempre al Día, llave criptográfica en TRIBU-CR: <https://siemprealdia.co/costa-rica/impuestos/llave-criptografica-tribu-cr/>
- Siempre al Día, Tico Factura: <https://siemprealdia.co/costa-rica/impuestos/tico-factura/>
- Alegra, llave criptográfica: <https://blog.alegra.com/costa-rica/llave-criptografica-hacienda/>

## Comunidad

- DojoCodingLabs/hacienda-cr, matriz de soporte y guías de sandbox y producción: <https://github.com/DojoCodingLabs/hacienda-cr>
  - <https://github.com/DojoCodingLabs/hacienda-cr/blob/main/docs/support-matrix.md>
  - <https://github.com/DojoCodingLabs/hacienda-cr/blob/main/docs/production-integration.md>
  - <https://github.com/DojoCodingLabs/hacienda-cr/blob/main/docs/testing/sandbox-403-debug.md>
- CRLibre/API_Hacienda: <https://github.com/CRLibre/API_Hacienda>
- Issue sobre la ruta congelada de los XSD en ATV: <https://github.com/monsterwhat/Mercurius/issues/3>
- Uso del API de exoneraciones en odoocr: <https://github.com/odoocr/l10n_cr/blob/15.0/cr_electronic_invoice/models/res_company.py>
- El resto de repositorios, en el [capítulo 8](08-ecosistema-open-source.md).

## Evidencia propia

Pruebas en el sandbox de Hacienda con el código de [`examples/node-sdk`](../examples/node-sdk), 5 y 7 de diciembre de 2026: 18 comprobantes enviados (FE y TE), 17 aceptados, 1 rechazado por el formato del código de actividad. Los datos del contribuyente usado en las pruebas no se publican.

## No verificado

- Límite oficial de tamaño del XML o del cuerpo del POST.
- Catálogo oficial completo de códigos de rechazo.
- Dirección de la consulta pública de proveedores de sistemas (Res. 0027-2024, art. 8).
- Fecha exacta de la resolución MH-DGT-RES-0001-2025 (las fuentes dan 3 y 13 de febrero de 2025).
- Documentación oficial de las APIs públicas de consulta (está en un documento que exige inicio de sesión).
