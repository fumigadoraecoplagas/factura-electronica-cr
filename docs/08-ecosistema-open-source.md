# 8. Librerías y proyectos de código abierto

Revisión del 7 de diciembre de 2026: estrellas y última actividad tomadas de GitHub ese día. "4.4" significa que el código genera los namespaces `xml-schemas/v4.4` (verificado leyendo el código, no solo el README). Que una librería genere 4.4 no significa que tenga envíos aceptados: eso se indica aparte.

## Con soporte 4.4 y actividad reciente

| Proyecto | Lenguaje | Licencia | ★ | Última actividad | Qué cubre | Observaciones |
|---|---|---|---|---|---|---|
| [DojoCodingLabs/hacienda-cr](https://github.com/DojoCodingLabs/hacienda-cr) (npm `@dojocoding/hacienda-sdk`) | TypeScript | MIT | 47 | dic-2026 | XML de todos los tipos, cálculo, firma, OAuth, envío, consulta, CLI, servidor MCP | Es el que usa este repositorio. Publica evidencia de aceptación en sandbox de FE, TE, NC, ND, FEC y mensaje receptor. Bloquea a propósito el envío de REP. No hace PDF. |
| [CRLibre/API_Hacienda](https://github.com/CRLibre/API_Hacienda) | PHP | AGPL-3.0 | 244 | sep-2026 | API autohospedable: XML, firma, envío, consulta, QR, correo | El referente histórico de la comunidad. Issue abierto de REP (#176) y avisos sobre versión de PHP (#230, #231). La AGPL obliga a publicar cambios si se ofrece como servicio. |
| [BoltbitCR/API_Hacienda_Laravel](https://github.com/BoltbitCR/API_Hacienda_Laravel) | PHP (Laravel 12) | AGPL-3.0 | 5 | nov-2026 | Port de CRLibre a Laravel | Trae telemetría que se apaga por `.env`. |
| [cstea/factura-electronica](https://github.com/cstea/factura-electronica) (Packagist `stea/factura-electronica`) | PHP 8.3+ | MIT | 0 | nov-2026 | XML, firma (xmlseclibs), envío, consultas públicas | Declara FE, FEE, FEC y MR aceptados en sandbox. |
| [josiasmc/facturador-electronico-cr](https://github.com/josiasmc/facturador-electronico-cr) (Packagist `contica/facturador-electronico-cr`) | PHP | MIT | 20 | abr-2026 | XML, envío, almacenamiento en MySQL | Usa la política de firma vigente. |
| [agile-sd/facturacr](https://github.com/agile-sd/facturacr) (gem `facturacr`) | Ruby | MIT | 12 | nov-2026 | XML, firma, API, CLI | El repositorio tiene 4.4, pero la última gema publicada (1.1.4, set-2023) es anterior: hay que instalar desde git. |
| [facturacr/facturar-costa-rica-lib](https://github.com/facturacr/facturar-costa-rica-lib) (npm `@facturacr/atv-sdk`) | TypeScript | MIT | 21 | oct-2026 | XML, firma, envío | Se declara beta. |
| [jeffrycascate/HaciendaCR.Net-Core](https://github.com/jeffrycascate/HaciendaCR.Net-Core) (NuGet `Hacienda.CR.SDK`) | C# (.NET 10) | MIT (NuGet) | 0 | nov-2026 | XML, XSD, firma, verificación | Port del SDK de Dojo 0.13. |
| [PabloVillaplana/factutica-package](https://github.com/PabloVillaplana/factutica-package) | PHP (Laravel) | sin declarar | 1 | nov-2026 | XML, firma, envío, CABYS, webhook | Proyecto pequeño. |
| [edwinjuarezpe/cr-mh-sdk](https://github.com/edwinjuarezpe/cr-mh-sdk) | PHP | sin declarar | 1 | nov-2026 | Firma, envío, consulta | No genera el XML. |
| [dazza-dev/dgt-cr](https://github.com/dazza-dev/dgt-cr) | PHP | sin declarar | 0 | nov-2025 | XML, firma, envío (FE, NC, ND, TE) | Un año sin actividad. |
| [tavocg/go-tribu](https://github.com/tavocg/go-tribu) | Go | sin declarar | 0 | jun-2026 | Token, clave, XML de FE, envío | Usa un OpenAPI propio, no oficial. |
| [InstinctBYTE/facturacion_electronica_cr_rust](https://github.com/InstinctBYTE/facturacion_electronica_cr_rust) | Rust | sin declarar | 0 | ago-2026 | Referencias a 4.4 | Alcance no verificado; sin README. |
| [JPGuevara37/mifacturacr](https://github.com/JPGuevara37/mifacturacr) | C# | sin declarar | 0 | ago-2026 | XML, firma, XSD, PDF, correo | Su README dice que falta la prueba de punta a punta con Hacienda. |

"Sin declarar" significa que el repositorio no tiene licencia: legalmente no da permiso de uso. Pedile permiso al autor antes de usarlo en algo serio.

## Piezas sueltas

- [open-byte/xml-signer](https://github.com/open-byte/xml-signer): firmador en Python (MIT), con referencias a 4.3. Útil como punto de partida para la firma en Python.
- [asystec-cr/xmlseclibs_hacienda](https://github.com/asystec-cr/xmlseclibs_hacienda): firmador PHP (BSD-3).

## Sin 4.4 o abandonados

| Proyecto | Estado |
|---|---|
| [odoocr/l10n_cr](https://github.com/odoocr/l10n_cr) | Python/Odoo, AGPL. La rama 15.0 (set-2025) solo trae XSD 4.2 y 4.3. Sin 4.4 en el repositorio público. |
| [royrojas/FacturaElectronicaCR](https://github.com/royrojas/FacturaElectronicaCR) | C#/VB, 48 ★, última actividad dic-2022, v4.2 y política de firma vieja. |
| CRLibre/fe-hacienda-cr-odoo, fe-hacienda-cr-dotnet, fe-hacienda-cr-docs | Inactivos (2018 en adelante). |
| contica/facturacion-electronica-cr | Reemplazado por facturador-electronico-cr. |
| aazcast/haciendacostarica-signer, kporras07/cecr, enzojimenez/hacienda-firmador-php, stibenamm/firma-xades-cr, opencodecr/Faktur-PHP-SDK, balmacefa/Facturacion_C_Sharp | 2017 a 2021. |
| Grod30/hacienda-js, Enderguy747/factura-electronica | v4.3. |

## Huecos del ecosistema

- **Python**: no hay librería 4.4 mantenida en PyPI.
- **Java**: no se encontró ninguna mantenida.
- **PDF**: casi ninguna librería genera la representación gráfica; cada quien hace la suya (ver [capítulo 12](12-representacion-grafica.md)).
- **REP**: ninguna librería abierta tiene envío de REP con evidencia de aceptación.

## Cómo elegir

1. **¿Tiene envíos aceptados documentados?** Generar XML que pasa el XSD es lo fácil; que Hacienda lo acepte es otra cosa.
2. **¿Firma con la política vigente?** Buscá el hash `DWxin1xWOeI8OuWQXazh4VjLWAaCLAA954em7DMh0h8=` en el código. Si encontrás una URL de `tribunet` o un hash SHA-1, está desactualizada.
3. **¿Licencia compatible con tu uso?** AGPL obliga a liberar el código si das el servicio por red; "sin licencia" no da permiso.
4. **¿Separa calcular, armar, firmar y enviar?** Así podés guardar evidencia entre pasos y reintentar sin volver a firmar.
