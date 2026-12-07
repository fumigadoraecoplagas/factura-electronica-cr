# 7. Credenciales del API y llave criptográfica

Para emitir con sistema propio hacen falta dos cosas por ambiente (pruebas y producción):

1. **Usuario y clave del API**: para pedir el token OAuth2.
2. **Llave criptográfica** (`.p12`) con su **PIN**: para firmar el XML. La llave de pruebas generada en diciembre de 2026 vino con un PIN de 14 caracteres (las guías de la época de ATV hablan de 4 dígitos).

Desde octubre de 2025 se gestionan en **TRIBU-CR**, la plataforma que reemplazó a ATV.

## Ambiente de pruebas

Ruta observada en diciembre de 2026: **TRIBU-CR → Inicio → Tico Factura → Mi perfil → Credenciales pruebas**.

- Ahí se genera el usuario (`cpj-…@stag.comprobanteselectronicos.go.cr` o `cpf-…` para personas físicas), la clave y la llave de pruebas con su PIN.
- Generar credenciales de pruebas **no afecta** la facturación real.

## Ambiente de producción

En la misma sección de perfil hay una opción para la llave criptográfica de producción y otra para el usuario y clave de producción.

> **Cuidado:** generar una llave criptográfica de producción nueva **revoca la anterior**. Si hoy facturás con un proveedor que firma con tu llave, ese proveedor deja de poder emitir en el momento en que generás una nueva. Hacelo solo el día que vas a cambiar de sistema, y coordinado.

## Errores frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| 401 al pedir token, aunque la clave "está bien" | El archivo de credenciales viene de Windows y trae `\r` al final de cada línea. | Quitar `\r` y espacios (`tr -d '\r'`). [`lib/config.mjs`](../examples/node-sdk/lib/config.mjs) lo hace solo. |
| 401 en producción con credenciales que funcionan en sandbox | Son credenciales de otro ambiente (el usuario termina en `@stag`). | Generar las de producción. |
| Error al firmar: PIN o MAC inválido | PIN equivocado o llave de otro ambiente. | Revisar el PIN; no mezclar llaves. |
| Rechazo por firma | El certificado no corresponde a la cédula emisora o está revocado. | Verificar con qué llave se firmó; si se generó otra, la anterior ya no sirve. |

## Dónde guardarlas

| Entorno | Recomendación |
|---|---|
| Computadora de desarrollo | Archivo `.env` fuera del repositorio (está en `.gitignore`) y el `.p12` en una carpeta con permisos `700`. |
| Firebase / Google Cloud | Secret Manager (`firebase functions:secrets:set`). El `.p12` en base64. |
| Servidor propio | Variables de entorno del servicio o un gestor de secretos; nunca en la imagen de Docker. |

Nunca en el navegador ni en una app móvil: quien tiene el `.p12` y el PIN puede emitir comprobantes a nombre del contribuyente.
