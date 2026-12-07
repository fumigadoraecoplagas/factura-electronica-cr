#!/usr/bin/env bash
# Descarga de Hacienda los esquemas XSD v4.4 vigentes, el Anexo y la Guía del IdP.
# No se versionan en este repositorio: siempre conviene la copia oficial más reciente.
#
#   bash tools/descargar-xsd.sh [carpeta]   (por defecto ./xsd)
#
# Nota: www.hacienda.go.cr/docs rechazó User-Agents de navegador en dic-2026; curl pasa.
set -euo pipefail
DEST="${1:-xsd}"
BASE="https://www.hacienda.go.cr/docs"
mkdir -p "$DEST"
for f in \
  FacturaElectronica_V4.4.xsd NotaDebitoElectronica_V4.4.xsd NotaCreditoElectronica_V4.4.xsd \
  TiqueteElectronico_V4.4.xsd FacturaElectronicaCompra_V4.4.xsd FacturaElectronicaExportacion_V4.4.xsd \
  ReciboElectronicoPago_V4.4.xsd MensajeReceptor_V4.4.xsd MensajeHacienda_V4.4.xsd \
  ANEXOS_Y_ESTRUCTURAS_V4.4.pdf Guia_IdP.pdf; do
  echo "-> $f"
  curl -fsS -A "curl/8" -o "$DEST/$f" "$BASE/$f"
done
# Los XSD importan ../../xmldsig-core-schema.xsd; se baja del W3C para poder validar en local.
curl -fsS -o "$DEST/xmldsig-core-schema.xsd" "https://www.w3.org/TR/xmldsig-core/xmldsig-core-schema.xsd"
echo "Listo en $DEST. Recordá: los XSD usan XSD 1.1 (vc:minVersion)."
