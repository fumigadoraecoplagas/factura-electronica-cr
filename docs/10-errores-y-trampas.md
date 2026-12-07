# 10. Errores frecuentes y trampas

Cada punto dice de dónde viene: **[propio]** observado en las pruebas de este repositorio, **[oficial]** documento de Hacienda, **[comunidad]** issues y repositorios de terceros.

## Al configurar

1. **El sandbox del Anexo no funciona.** El Anexo 3 publica `api.comprobanteselectronicos.go.cr/recepcion-sandbox/v1/`, que responde 403 aun con token válido. Usar `api-sandbox.comprobanteselectronicos.go.cr/recepcion/v1/`. [comunidad, confirmado propio]
2. **Credenciales con `\r`.** Si el archivo de credenciales viene de Windows, cada línea termina en `\r`. El IdP responde 401 y parece que la clave está mala. [propio]
3. **Clave sin codificar.** Las claves del API traen símbolos; si el cuerpo del token no va como `x-www-form-urlencoded`, da "credenciales inválidas". [oficial, Guía IdP]
4. **Usuario de otro ambiente.** El de pruebas termina en `@stag.comprobanteselectronicos.go.cr`; el de producción, en `@comprobanteselectronicos.go.cr`. [oficial]
5. **PIN de 14 caracteres.** Las llaves generadas en TRIBU-CR traen un PIN más largo que los 4 dígitos de la época de ATV. [propio]
6. **`issuer` con `http://`.** El discovery del IdP declara su emisor con `http`. Un validador JWT estricto lo rechaza. [comunidad, confirmado en discovery]
7. **Descargar XSD con un script.** `www.hacienda.go.cr/docs` respondió 400 a un User-Agent de navegador y 200 a `curl`. Usar la ruta `www.hacienda.go.cr/docs`, no la vieja de ATV, que da 404. [comunidad]

## Al armar el XML

8. **Código de actividad viejo.** Un código de seis dígitos sin punto (por ejemplo `620900`) da error -408; el mismo en CIIU 4 (`6209.0`) pasa. Usar el que devuelve `api.hacienda.go.cr/fe/ae`. [propio]
9. **Fecha de la clave en UTC.** Entre las 6 p. m. y la medianoche de Costa Rica, UTC ya está en el día siguiente. La fecha de la clave y la de `FechaEmision` deben coincidir. [oficial]
10. **El ejemplo oficial tiene el signo invertido.** El Anexo muestra `+06:00`; Costa Rica es `-06:00`, sin horario de verano. [oficial]
11. **`FechaEmision` en el futuro o muy en el pasado.** Solo se admite anterior con situación 3 (sin internet). Sincronizar el servidor por NTP. [oficial]
12. **Redondeo con `toFixed`.** No es HALF_UP decimal; falla en la sexta cifra. [comunidad, SDK Dojo]
13. **Medios de pago que no suman el total.** Desde la 4.4, la suma de `TotalMedioPago` debe ser igual a `TotalComprobante`, con un máximo de 4 medios. [oficial]
14. **XSD 1.1.** Los esquemas usan `vc:minVersion="1.1"` e importan `xmldsig-core-schema.xsd` por ruta relativa: hay que tenerlo en local para validar. [comunidad]
15. **Dígito verificador inventado.** La clave no tiene dígito de control; las posiciones 43 a 50 son libres. [oficial]

## Al firmar

16. **Tocar el XML después de firmar.** Cualquier cambio (indentar, cambiar comillas, agregar un salto de línea) invalida la firma. [general]
17. **Generar una llave de producción "para probar".** Revoca la llave vigente y deja sin facturar al sistema que la usa. [secundaria, siemprealdia.co y Alegra]
18. **Política de firma vieja.** URLs con `tribunet` o hash SHA-1 son de versiones anteriores. [comunidad]

## Al enviar

19. **Creer que 2xx es aceptado.** El POST solo confirma recepción. El rechazo llega después, en la consulta de estado. [propio]
20. **Reenviar tras un timeout.** La misma clave da 400 "ya fue recibido". Volver a firmar genera otra firma (cambia `SigningTime`) bajo la misma clave. Siempre consultar antes. [oficial, comunidad]
21. **Confiar solo en el callback.** Hacienda reintenta 3 veces y desiste; además, el ejemplo de callback usa `indEstado`/`respuestaXml` y el GET usa `ind-estado`/`respuesta-xml`. [oficial]
22. **Pedir un token por envío.** El token dura 5 minutos; reutilizarlo y renovarlo con `refresh_token`. Las respuestas traen cabeceras `X-Ratelimit-*`. [oficial]
23. **Consultar un mensaje receptor solo con la clave.** Su estado se consulta con `{clave}-{consecutivoReceptor}`. [comunidad]

## Al operar

24. **No guardar el XML.** Hacienda no lo devuelve después; la obligación de conservar 5 años es del emisor. [oficial]
25. **Corregir un rechazado con nota de crédito.** El rechazado no existe para efectos fiscales: se sustituye con un comprobante nuevo (referencia 16). [oficial]
26. **Contadores compartidos entre sandbox y producción.** Producción arranca en un número que no corresponde. [propio]

## Mensajes de rechazo vistos

| Código | Mensaje (resumido) | Causa |
|---|---|---|
| -408 | El código de la actividad económica del emisor no es válido conforme al catálogo del Registro Único Tributario. | Formato viejo o actividad no inscrita. [propio] |
| -411 | Actividad económica inválida. | Igual que el anterior. [comunidad] |
| -37 | El emisor no está "Inscrito", identificación inválida o advertencia de dirección. | Datos del emisor que no cuadran con el registro. [comunidad] |

Hacienda no publica un catálogo completo de códigos de rechazo en los documentos revisados.
