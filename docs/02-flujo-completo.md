# 2. El flujo completo, de la venta a la aceptación

Emitir un comprobante electrónico en Costa Rica son siete pasos. Hacienda solo interviene en los dos últimos; todo lo demás ocurre en el sistema del emisor.

```mermaid
sequenceDiagram
  autonumber
  participant S as Sistema del emisor
  participant IDP as IDP Hacienda (OAuth2)
  participant API as API Recepción
  participant R as Receptor
  S->>S: Asignar consecutivo y armar la clave de 50 dígitos
  S->>S: Calcular líneas y resumen (5 decimales, HALF_UP)
  S->>S: Generar XML v4.4 y validarlo contra el XSD
  S->>S: Firmar con XAdES-EPES usando la llave .p12
  S->>IDP: POST token (usuario y clave del API)
  IDP-->>S: access_token (vida corta) y refresh_token
  S->>API: POST /recepcion (XML firmado en base64)
  API-->>S: 202 Accepted
  loop hasta estado final
    S->>API: GET /recepcion/{clave}
    API-->>S: procesando | aceptado | rechazado + MensajeHacienda
  end
  S->>R: Correo con XML firmado, MensajeHacienda y PDF
```

## Paso a paso

| # | Paso | Dónde se documenta | Error típico |
|---|---|---|---|
| 1 | Consecutivo y clave | [03](03-clave-y-consecutivo.md) | Dos procesos con el mismo contador; fecha de la clave en UTC en vez de hora de Costa Rica. |
| 2 | Cálculo | [04](04-xml-v44.md) | Redondear con `toFixed` (no es HALF_UP decimal); totales del resumen que no cuadran con las líneas. |
| 3 | XML y XSD | [04](04-xml-v44.md) | Actividad económica en formato viejo (6 dígitos sin punto): error -408. |
| 4 | Firma | [05](05-firma-xades.md) | Usar la llave de producción en sandbox o al revés; PIN equivocado. |
| 5 | Token | [06](06-api-recepcion.md) | `\r` al final del usuario o la clave: 401 que parece clave mala. |
| 6 | Envío | [06](06-api-recepcion.md) | Reenviar o volver a firmar tras un timeout: 400 "ya fue recibido" o una segunda firma bajo la misma clave. |
| 7 | Estado y entrega | [06](06-api-recepcion.md), [12](12-representacion-grafica.md) | Dar por buena una factura que quedó "procesando" sin volver a consultar. |

## Lo que dice el sandbox (evidencia propia)

El 5 y el 7 de diciembre de 2026 se enviaron al sandbox, con el código de [`examples/node-sdk`](../examples/node-sdk), 18 comprobantes (FE de contado, FE a crédito con descuento, TE a consumidor final). 17 fueron aceptados; el único rechazo fue el primero, por el formato del código de actividad (ver abajo). Observaciones concretas de esas pruebas:

- La primera consulta de estado suele devolver `procesando`; la respuesta final llegó en uno o dos ciclos de consulta, en segundos.
- `FechaEmision` fue aceptada tanto en UTC con `Z` como con desfase `-06:00`. Este repositorio usa `-06:00` para que coincida con la hora que ve el cliente.
- El `MensajeHacienda` del sandbox dice textualmente: *"Este comprobante fue recibido en el ambiente de pruebas, por lo cual no tiene validez para fines tributarios."* Viene firmado por el certificado de sello electrónico del Ministerio de Hacienda.
- `CodigoActividadEmisor` con formato `NNNN.N` (por ejemplo `6201.0`) fue aceptado; el formato de seis dígitos sin punto fue rechazado con error -408: *"El Código de la Actividad Económica del emisor que se indica en el comprobante electrónico, no es un código valido conforme el Catalogo de Actividades Económicas del Registro Único Tributario."* El código correcto es el que devuelve la consulta pública `api.hacienda.go.cr/fe/ae`.
- El rechazo no llega como error HTTP: el POST responde 202 y el rechazo aparece después, en el `MensajeHacienda` de la consulta de estado.
