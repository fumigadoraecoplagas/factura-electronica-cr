# Factura electrónica en Costa Rica (v4.4)

Guía práctica y ejemplos de código para emitir comprobantes electrónicos ante el Ministerio de Hacienda de Costa Rica con un sistema propio: normativa, estructura del XML, firma XAdES-EPES, API de recepción, credenciales en TRIBU-CR, el ecosistema de librerías abiertas y una infraestructura de referencia lista para adaptar.

Todo lo que dice "probado" se probó contra el **sandbox de Hacienda** en diciembre de 2026. Lo que no se pudo verificar está marcado como tal.

> No es asesoría legal ni tributaria. Ante cualquier diferencia, mandan la resolución y el Anexo vigentes ([fuentes](docs/fuentes.md)).

## Contenido

| | Capítulo |
|---|---|
| 1 | [Normativa vigente y qué cambió en la 4.4](docs/01-normativa.md) |
| 2 | [El flujo completo, de la venta a la aceptación](docs/02-flujo-completo.md) |
| 3 | [Clave numérica y número consecutivo](docs/03-clave-y-consecutivo.md) |
| 4 | [El XML v4.4 y sus catálogos](docs/04-xml-v44.md) |
| 5 | [Firma XAdES-EPES](docs/05-firma-xades.md) |
| 6 | [API de recepción, autenticación y APIs públicas](docs/06-api-recepcion.md) |
| 7 | [Credenciales del API y llave criptográfica](docs/07-credenciales-y-llave.md) |
| 8 | [Librerías y proyectos de código abierto](docs/08-ecosistema-open-source.md) |
| 9 | [Facturador gratuito y proveedores](docs/09-proveedores.md) |
| 10 | [Errores frecuentes y trampas](docs/10-errores-y-trampas.md) |
| 11 | [Lista para pasar a producción](docs/11-checklist-produccion.md) |
| 12 | [Representación gráfica y entrega al cliente](docs/12-representacion-grafica.md) |
| | [Fuentes](docs/fuentes.md) |

## Código

| Carpeta | Qué hay |
|---|---|
| [`examples/node-sdk`](examples/node-sdk) | Ciclo completo en Node.js: preparar, firmar, enviar, consultar, generar PDF, lotes de prueba y consulta de contribuyentes. Probado en sandbox. |
| [`examples/infra/firebase`](examples/infra/firebase) | Servicio en Cloud Functions + Firestore + Storage: consecutivos transaccionales, envío una sola vez, callback y reconciliación. |
| [`examples/infra/postgres`](examples/infra/postgres) | El mismo modelo en SQL para cualquier lenguaje. |
| [`tools/clave.mjs`](tools/clave.mjs) | Lee y arma claves de 50 dígitos, sin dependencias. |
| [`tools/descargar-xsd.sh`](tools/descargar-xsd.sh) | Baja los XSD, el Anexo y la Guía del IdP vigentes desde Hacienda. |

## En cinco minutos (sandbox)

```bash
git clone https://github.com/fumigadoraecoplagas/factura-electronica-cr.git
cd factura-electronica-cr/examples/node-sdk
npm install
cp .env.example .env               # credenciales y llave de PRUEBAS (capítulo 7)
cp emisor.example.json emisor.json # tus datos de emisor

node --env-file=.env emitir.mjs preparar ordenes/fe-contado.json salida/fe-1
node --env-file=.env emitir.mjs enviar salida/fe-1
node representacion.mjs salida/fe-1 --pdf
```

## Lo que más tiempo ahorra saber

1. El sandbox que publica el Anexo no funciona; el bueno es `api-sandbox.comprobanteselectronicos.go.cr`.
2. El código de actividad va en CIIU 4 con punto (`6201.0`); el formato viejo de seis dígitos da error -408.
3. Que el POST responda 2xx no es aceptación. El resultado llega en la consulta de estado.
4. Nunca reenviar ni volver a firmar tras un timeout: consultar primero.
5. Generar una llave criptográfica de producción nueva revoca la anterior.

El resto, en [errores y trampas](docs/10-errores-y-trampas.md).

## Seguridad

Este repositorio no contiene credenciales, llaves ni datos de contribuyentes reales. Las cédulas de los ejemplos son ficticias. El `.gitignore` excluye `.env`, `*.p12`, `emisor.json`, consecutivos y salidas. Si encontrás un secreto publicado por error en un fork, revocalo en TRIBU-CR de inmediato.

## Créditos

- [`@dojocoding/hacienda-sdk`](https://github.com/DojoCodingLabs/hacienda-cr) (MIT) hace el trabajo pesado de XML, cálculo, firma y API en los ejemplos.
- [CRLibre](https://github.com/CRLibre/API_Hacienda) documentó buena parte de este camino antes que nadie.

## Autor y licencia

Pablo Paniagua. Código y documentación bajo licencia [MIT](LICENSE). Correcciones y aportes, por issue o pull request.
