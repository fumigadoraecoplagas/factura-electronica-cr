# 3. Clave numérica y número consecutivo

Cada comprobante tiene dos identificadores que arma el emisor, no Hacienda.

## Número consecutivo (20 dígitos)

```
001  00001  01  0000000012
│    │      │   └─ número del documento (10 dígitos)
│    │      └───── tipo de comprobante (2)
│    └──────────── terminal o punto de venta (5)
└───────────────── sucursal o casa matriz (3)
```

| Tipo | Documento |
|---|---|
| 01 | Factura electrónica (FE) |
| 02 | Nota de débito electrónica (ND) |
| 03 | Nota de crédito electrónica (NC) |
| 04 | Tiquete electrónico (TE) |
| 05 | Mensaje receptor: confirmación de aceptación |
| 06 | Mensaje receptor: aceptación parcial |
| 07 | Mensaje receptor: rechazo |
| 08 | Factura electrónica de compra (FEC) |
| 09 | Factura electrónica de exportación (FEE) |
| 10 | Recibo electrónico de pago (REP), nuevo en v4.4 |

**Cada combinación de sucursal, terminal y tipo lleva su propio contador**, empezando en 1. La FE 1 y el TE 1 de la misma terminal conviven sin problema.

## Clave numérica (50 dígitos)

```
506 071226 003101000000 00100001010000000012 1 66307829
│   │      │            │                    │ └─ código de seguridad (8)
│   │      │            │                    └─── situación (1)
│   │      │            └──────────────────────── número consecutivo (20)
│   │      └───────────────────────────────────── cédula del emisor, 12 dígitos con ceros a la izquierda
│   └──────────────────────────────────────────── fecha de emisión DDMMAA
└──────────────────────────────────────────────── código de país
```

| Situación | Cuándo |
|---|---|
| 1 | Normal: se emite y se envía en línea. |
| 2 | Contingencia: falló el sistema del emisor y se entregó un comprobante provisional preimpreso; el electrónico se emite dentro de 2 días hábiles referenciándolo. |
| 3 | Sin internet: se firmó el XML en el momento de la venta pero no se pudo enviar. Hay que enviarlo a más tardar 2 días hábiles después. |

El código de seguridad es aleatorio y lo genera el emisor; su función es que la clave no sea adivinable.

## Reglas prácticas

- **La fecha de la clave es la de Costa Rica (UTC-6).** A las 7 p. m. del 31 de diciembre en Costa Rica ya es 1 de enero en UTC. Si la clave dice 01-01 y `FechaEmision` dice 31-12, Hacienda la rechaza.
- **Asigná el consecutivo en la misma transacción que guarda el comprobante.** Si el número se asigna y luego el proceso falla, queda un hueco; si dos procesos leen el mismo contador, queda un repetido. Ver [`examples/infra`](../examples/infra).
- **El ambiente forma parte del contador.** Los consecutivos usados en sandbox no cuentan para producción, pero mezclar contadores hace que producción arranque en un número raro.
- **No se reutiliza una clave.** Si un comprobante fue rechazado por Hacienda, no tiene validez: se emite uno nuevo con consecutivo nuevo que lo sustituye (código de referencia 16). Si un comprobante aceptado tiene un error, se anula o corrige con una nota de crédito o débito que lo referencia.
- **No hay dígito verificador.** Las posiciones 43 a 50 son un código de seguridad libre. Algunas implementaciones inventan un dígito de control; el Anexo no lo define.
- **La cédula jurídica puede volverse alfanumérica.** Desde abril de 2026 los XSD aceptan claves `[a-zA-Z0-9]{50}` para preparar las cédulas jurídicas alfanuméricas (formato 3-101-A00001); la fecha de uso real depende del Registro Nacional. Si guardás la clave como número, cambialo a texto.
- Cuando el número llega a 9999999999 vuelve a 1. Al cambiar de sistema se continúa la numeración.

## Herramienta

[`tools/clave.mjs`](../tools/clave.mjs) lee y arma claves sin dependencias:

```bash
node tools/clave.mjs 50607122600310100000000100001010000000001132525595
node tools/clave.mjs armar --cedula 3101000000 --tipo 01 --consecutivo 1
```
