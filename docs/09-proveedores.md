# 9. Opciones sin programar: facturador gratuito y proveedores

No todo el mundo necesita sistema propio. Esta es una descripción, no una recomendación; las capacidades de los proveedores son las que ellos declaran y no se verificaron.

## Tico Factura (Hacienda, gratuito)

Vive dentro de **TRIBU-CR** y se usa desde la Oficina Virtual (<https://ovitribucr.hacienda.go.cr>) y la app móvil. Reemplazó al facturador gratuito de ATV el 6 de octubre de 2025.

- Emite comprobantes; no lleva contabilidad, inventario ni cuentas por cobrar.
- Guarda los comprobantes **2 meses**. La obligación de conservar 5 años sigue siendo del contribuyente: hay que descargarlos.
- En agosto de 2026 el Colegio de Contadores Públicos reportó fallas para generar el PDF.
- Es también donde se generan las credenciales y la llave para un sistema propio ([capítulo 7](07-credenciales-y-llave.md)).

Sirve para quien emite pocos comprobantes a mano.

## Proveedores comerciales

| Proveedor | Tipo |
|---|---|
| [GTI](https://www.gticr.com) | Facturación y punto de venta, local. |
| [FACTURATica](https://www.facturatica.com) | Facturación, local. |
| [Alegra](https://www.alegra.com/costarica/) | Gestión contable en la nube con facturación 4.4. |
| EDICOM, Softland, Gosocket | Proveedores regionales que declaran soporte para Costa Rica. |

Hacienda debe mantener una consulta pública de proveedores de sistemas (Res. 0027-2024, art. 8); no se ubicó la dirección.

## Cuándo conviene sistema propio

- Ya tenés un sistema (agenda, punto de venta, CRM) donde nace la venta y copiar a mano al facturador es trabajo repetido.
- El volumen hace que la cuota por comprobante pese.
- Querés control sobre los datos, el formato del PDF y la automatización (cobro, recordatorios, reportes).

## Cuándo no

- Emitís pocos comprobantes al mes.
- No hay nadie que pueda atender un rechazo o una caída un viernes en la noche.
- Tu régimen tiene casos raros (exoneraciones, exportación, REP) y no hay tiempo de probarlos todos en sandbox.

## Cambiar de proveedor a sistema propio

Lo delicado es la **llave criptográfica**: generar una nueva revoca la que usa el proveedor. El orden seguro:

1. Probar todo en sandbox con credenciales de pruebas (no afectan nada).
2. Decidir el día del cambio y la numeración (continuar la del proveedor o usar otra terminal).
3. Ese día: generar llave y credenciales de producción, configurar, emitir un comprobante de prueba real de monto bajo, y avisarle al proveedor que deja de emitir.
