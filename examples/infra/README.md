# Infraestructura de ejemplo

Dos formas de pasar del script de línea de comandos a un servicio que factura solo, con varias personas o procesos emitiendo al mismo tiempo. Ambas resuelven los mismos cuatro problemas:

1. **Consecutivos sin huecos ni repetidos.** El número se asigna en la misma transacción que crea el comprobante. Si algo falla, se revierte todo.
2. **Enviar una sola vez.** Un candado de estado (`preparado` → `enviando`) impide que un reintento mande la misma clave dos veces.
3. **No depender del callback.** Hacienda puede avisar por `callbackUrl`, pero el aviso puede no llegar. Un proceso periódico consulta lo pendiente.
4. **Evidencia inmutable.** XML firmado y respuesta de Hacienda se guardan tal cual. Un comprobante enviado no se edita: se corrige con nota de crédito o débito.

```mermaid
flowchart LR
  A[App / punto de venta] -->|orden + id de idempotencia| B(emitirComprobante)
  B -->|transacción: consecutivo + documento| C[(comprobantes/clave<br/>estado: preparado)]
  C -->|trigger| D(enviarComprobante)
  D -->|firma XAdES-EPES| E[XML firmado en Storage]
  D -->|POST /recepcion| H[[API Hacienda]]
  H -.->|callbackUrl| F(callbackHacienda)
  F -->|GET /recepcion/clave| H
  G(reconciliarPendientes<br/>cada 10 min) -->|GET /recepcion/clave| H
  F --> C
  G --> C
```

| Carpeta | Qué trae | Estado |
|---|---|---|
| [`firebase/`](firebase/) | Cloud Functions v2, Firestore, Storage, Secret Manager, reglas de seguridad. | Revisado y con sintaxis validada; **no desplegado tal cual**. El núcleo (`lib/comprobante.mjs`) sí está probado contra el sandbox. |
| [`postgres/`](postgres/) | Esquema SQL con contadores, máquina de estados, idempotencia e inmutabilidad. | Probado con PGlite: asignación, candado de envío, bloqueo de edición y de borrado. |

## Firebase

```bash
cd examples/infra/firebase
(cd functions && npm install)
firebase use <tu-proyecto>
firebase functions:secrets:set HACIENDA_USUARIO
firebase functions:secrets:set HACIENDA_CLAVE
firebase functions:secrets:set HACIENDA_PIN
base64 -i llave.p12 | firebase functions:secrets:set HACIENDA_P12_B64 --data-file -
firebase deploy --only functions,firestore,storage
```

Antes de desplegar:

- Creá `emisores/{EMISOR_ID}` en Firestore con la misma forma que `examples/node-sdk/emisor.example.json`.
- Definí `EMISOR_ID`, `HACIENDA_AMBIENTE` (`sandbox` o `produccion`) y, si querés callback, `CALLBACK_URL` (la URL pública de `callbackHacienda`).
- Dale el custom claim `facturar: true` a los usuarios que pueden emitir.
- El `predeploy` copia `examples/node-sdk/lib/comprobante.mjs` dentro de `functions/`, para que lo que corre en la nube sea lo mismo que se probó en local.

Llamada desde la app:

```js
const emitir = httpsCallable(getFunctions(), "emitirComprobante");
const { data } = await emitir({ idempotencia: crypto.randomUUID(), orden });
// data.clave: el documento comprobantes/{clave} cambia solo a procesando, aceptado o rechazado.
```

## PostgreSQL

`postgres/schema.sql` trae las tablas y, en comentarios, las consultas exactas para asignar consecutivo y tomar el candado de envío. Sirve para cualquier lenguaje: el SQL es el que garantiza el orden, no la aplicación.

## Decisiones que conviene tomar con calma

- **Una terminal por proceso emisor.** Si tenés dos cajas físicas, usá terminales distintas (`00001`, `00002`): cada una lleva su propio consecutivo y no compiten por el mismo candado.
- **Sandbox y producción nunca comparten contador ni base.** El ambiente forma parte de la llave del consecutivo en ambos ejemplos.
- **Tiempo de respuesta.** El emisor tiene un plazo para enviar después de emitir (ver [docs/01-normativa.md](../../docs/01-normativa.md)); si Hacienda no responde, el comprobante sigue siendo válido mientras esté enviado. La contingencia (situación 2 o 3 en la clave) es para cuando no se puede enviar.
- **Copias de respaldo.** La obligación de conservar es del emisor, no de Hacienda. Activá el versionado del bucket o exportá la tabla periódicamente.
