# 6. API de recepción y autenticación

## Direcciones

| | Sandbox (pruebas) | Producción |
|---|---|---|
| Token (OAuth2) | `https://idp.comprobanteselectronicos.go.cr/auth/realms/rut-stag/protocol/openid-connect/token` | `https://idp.comprobanteselectronicos.go.cr/auth/realms/rut/protocol/openid-connect/token` |
| `client_id` | `api-stag` | `api-prod` |
| Recepción | `https://api-sandbox.comprobanteselectronicos.go.cr/recepcion/v1/` | `https://api.comprobanteselectronicos.go.cr/recepcion/v1/` |
| Usuario | `cpj-3-101-000000@stag.comprobanteselectronicos.go.cr` | `cpj-3-101-000000@comprobanteselectronicos.go.cr` |

Las direcciones coinciden con las que usa `@dojocoding/hacienda-sdk` y fueron las que respondieron en las pruebas de diciembre de 2026.

> **Ojo con el Anexo 3:** publica como sandbox `https://api.comprobanteselectronicos.go.cr/recepcion-sandbox/v1/`. Esa ruta responde 403 aun con token válido. La que funciona es `api-sandbox.comprobanteselectronicos.go.cr/recepcion/v1/`.

El IdP publica su configuración (discovery) en `/.well-known/openid-configuration` de cada realm. Su `issuer` empieza con `http://`, no `https://`: un validador de JWT estricto lo rechaza.

## 1. Obtener el token

```bash
curl -s -X POST "$IDP/token" \
  -d grant_type=password \
  -d client_id=api-stag \
  --data-urlencode "username=$HACIENDA_USUARIO" \
  --data-urlencode "password=$HACIENDA_CLAVE"
```

Responde `access_token` (dura **5 minutos**) y `refresh_token`. El cuerpo va como `x-www-form-urlencoded`: las claves traen símbolos y, sin codificar, dan "credenciales inválidas" (Guía IdP). Reutilizá el token mientras viva y renovalo con `grant_type=refresh_token`; pedir uno nuevo en cada envío funciona pero es lento y puede toparse con límites.

## 2. Enviar

```http
POST /recepcion/v1/recepcion
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "clave": "506…",
  "fecha": "2026-12-07T10:29:26-06:00",
  "emisor":   { "tipoIdentificacion": "02", "numeroIdentificacion": "3101000000" },
  "receptor": { "tipoIdentificacion": "02", "numeroIdentificacion": "3101123456" },
  "callbackUrl": "https://tu-dominio/callback-hacienda",
  "comprobanteXml": "<XML firmado en base64>"
}
```

- `receptor` se omite en tiquetes sin receptor identificado.
- `callbackUrl` es opcional. Si se manda, Hacienda hace un POST con el resultado a esa dirección.
- `comprobanteXml` es el XML firmado codificado en base64 (UTF-8). El campo `fecha` admite el formato con desfase `-06:00`.
- Respuesta: la documentación oficial dice **201** con cabecera `Location`; en nuestras pruebas de diciembre de 2026 el sandbox respondió **202**. Tratá cualquier 2xx como "recibido". Que lo reciba **no** significa que lo acepte.
- Hacienda tiene hasta **3 horas** para aceptar o rechazar (Res. MH-DGT-RES-0027-2024, art. 11). En sandbox tarda segundos.

## 3. Consultar el estado

```http
GET /recepcion/v1/recepcion/{clave}
Authorization: Bearer <access_token>
```

```json
{
  "clave": "506…",
  "fecha": "2026-12-07T10:29:28-06:00",
  "ind-estado": "aceptado",
  "respuesta-xml": "<MensajeHacienda firmado, en base64>"
}
```

| `ind-estado` | Significado | Qué hacer |
|---|---|---|
| `recibido` | Llegó, todavía no se procesa. | Consultar de nuevo. |
| `procesando` | En validación. | Consultar de nuevo (segundos, con espera creciente). |
| `aceptado` | Válido. | Guardar `respuesta-xml` y entregar al receptor. |
| `rechazado` | Tiene errores. | Leer el detalle del `MensajeHacienda`, corregir y emitir un comprobante **nuevo** (consecutivo nuevo) que sustituya al rechazado, con código de referencia 16. No se anula con nota de crédito. |
| `error` | Problema del lado de Hacienda. | Reintentar la consulta más tarde. |

## Códigos HTTP que conviene manejar

| Código | Causa habitual | Acción |
|---|---|---|
| 400 | Cuerpo mal formado, clave inválida, XML que no se pudo leer. Hacienda suele explicar en la cabecera `X-Error-Cause`. | Corregir; no reintentar igual. |
| 401 / 403 | Token vencido, usuario de otro ambiente, `\r` en las credenciales. | Renovar token; revisar credenciales. |
| 400 "ya fue recibido" (en POST) | La clave ya está en Hacienda. Algunas implementaciones lo ven como 409. | **No** reintentar: consultar el estado. |
| 404 (en GET) | La clave no existe en ese ambiente. En sandbox puede venir como 400 "no ha sido recibido". | Revisar ambiente; puede que el POST nunca llegó. |
| 429 / 5xx | Saturación o caída. | Reintentar con espera exponencial; para el POST, solo si se sabe que no llegó. |

## El callback no reemplaza la consulta

Hacienda hace un POST JSON al `callbackUrl` y espera 200; si no lo recibe, reintenta **3 veces** y desiste (Anexo 3). Además, el ejemplo oficial del callback usa los campos `indEstado` y `respuestaXml`, mientras que el GET usa `ind-estado` y `respuesta-xml`: aceptá ambas formas. El patrón robusto:

1. Al recibir el callback, responder 200 de inmediato.
2. Usar el callback solo como aviso: volver a consultar `GET /recepcion/{clave}` con tu propio token.
3. Tener un proceso periódico que consulte todo lo que lleva más de unos minutos sin estado final.

Implementado en [`examples/infra/firebase`](../examples/infra/firebase/functions/index.js).

## Otras consultas

- `GET /recepcion/v1/comprobantes`: lista de comprobantes (filtros por emisor y receptor, paginado con cabecera `Range`).
- `GET /recepcion/v1/comprobantes/{clave}`: metadatos de un comprobante, incluidas referencias.

Ninguna de las dos devuelve el XML original: el emisor es responsable de conservarlo. Todas las respuestas traen `X-Ratelimit-Limit`, `X-Ratelimit-Remaining` y `X-Ratelimit-Reset`.

La referencia oficial del API (RAML y esquemas JSON) está en <https://www.hacienda.go.cr/docs/ComprobantesElectronicosAPI.html>.

## APIs públicas (sin credenciales)

| Para qué | Dirección |
|---|---|
| Datos de un contribuyente y sus actividades económicas | `https://api.hacienda.go.cr/fe/ae?identificacion={cedula}` |
| Buscar CABYS por texto | `https://api.hacienda.go.cr/fe/cabys?q={texto}&top={n}` |
| CABYS por código | `https://api.hacienda.go.cr/fe/cabys?codigo={13 dígitos}` |
| Tipo de cambio del dólar | `https://api.hacienda.go.cr/indicadores/tc/dolar` |
| Exoneración por número de autorización | `https://api.hacienda.go.cr/fe/ex?autorizacion={numero}` |

Las tres primeras y la del tipo de cambio fueron consultadas el 7 de diciembre de 2026 y respondieron como se describe. Tienen límite de consultas por minuto: no las llames en cada tecla de un formulario; guardá el resultado.
