# 11. Lista para pasar a producción

Marcá cada punto antes de emitir el primer comprobante real.

## Pruebas en sandbox

- [ ] Cada tipo de comprobante que vas a emitir fue **aceptado** en sandbox (FE, TE, NC, ND, según tu negocio).
- [ ] Probaste casos difíciles: crédito, descuento, varias líneas, varias tarifas de IVA, exoneración si aplica, moneda extranjera si aplica.
- [ ] Probaste una nota de crédito que anula una factura aceptada (referencia tipo 01, código 01).
- [ ] Probaste qué pasa si se corta la red justo después del POST: el sistema consulta, no reenvía.
- [ ] Los totales del XML cuadran con lo que tu sistema cobra (diferencias de redondeo resueltas con contabilidad).

## Datos del emisor

- [ ] Código de actividad tal como lo devuelve `api.hacienda.go.cr/fe/ae` (formato `NNNN.N`).
- [ ] `ProveedorSistemas` correcto: la cédula de quien desarrolló el sistema (si lo hiciste vos, la tuya).
- [ ] Ubicación (provincia, cantón, distrito) y correo coinciden con el registro tributario.
- [ ] CABYS revisado para cada producto o servicio, con su tarifa de IVA.

## Credenciales y llave

- [ ] Usuario y clave **de producción** generados (son distintos a los de pruebas).
- [ ] Llave criptográfica de producción generada **sabiendo que revoca la anterior**. Si otro sistema sigue emitiendo, coordinar el corte el mismo día.
- [ ] Llave, PIN y clave en un gestor de secretos; ninguna copia en correos, chats ni repositorios.
- [ ] Recordatorio del vencimiento del certificado.

## Sistema

- [ ] Consecutivos de producción en contador propio, empezando donde corresponde (si venías de otro sistema, continuar su numeración o usar otra terminal).
- [ ] Asignación de consecutivo transaccional (ver [`examples/infra`](../examples/infra)).
- [ ] Reconciliación periódica de comprobantes sin estado final.
- [ ] Alerta cuando haya rechazos o comprobantes atascados más de una hora.
- [ ] Conservación del XML firmado y la respuesta de Hacienda por el plazo legal (ver [capítulo 1](01-normativa.md)), con respaldo fuera del sistema principal.
- [ ] Envío al receptor de los tres archivos (XML, respuesta, PDF).
- [ ] Recepción de comprobantes de proveedores y envío de mensaje receptor, si tu régimen lo requiere.
- [ ] Plan de contingencia escrito: qué hace el personal si el sistema o Hacienda no responden.

## El día del cambio

- [ ] `HACIENDA_AMBIENTE=produccion` solo en el servidor de producción.
- [ ] Primer comprobante real de monto bajo, revisado de punta a punta antes de seguir.
- [ ] El sistema anterior (si existía) deja de emitir a la misma hora.
