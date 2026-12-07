# 5. Firma XAdES-EPES

Todo comprobante se firma con la **llave criptográfica** del emisor (archivo `.p12` emitido por Hacienda, protegido con un PIN). La firma va embebida en el XML (*enveloped*).

## Parámetros

| Parámetro | Valor |
|---|---|
| Formato | XAdES-EPES (ETSI TS 101 903 v1.3.2), firma *enveloped* |
| Llave | RSA 2048 o 4096. Puede ser la llave criptográfica de Hacienda o una firma digital del BCCR (Ley 8454) |
| Firma | RSA con SHA-256 (`http://www.w3.org/2001/04/xmldsig-more#rsa-sha256`) |
| Digest | SHA-256 (`http://www.w3.org/2001/04/xmlenc#sha256`) |
| Canonicalización | `http://www.w3.org/TR/2001/REC-xml-c14n-20010315` |
| Transformaciones | `enveloped-signature` y luego c14n |
| Política de firma (tal cual va en el XML, con los acentos codificados) | `https://cdn.comprobanteselectronicos.go.cr/xml-schemas/Resoluci%C3%B3n_General_sobre_disposiciones_t%C3%A9cnicas_comprobantes_electr%C3%B3nicos_para_efectos_tributarios.pdf` |
| Hash de la política (SHA-256, base64) | `DWxin1xWOeI8OuWQXazh4VjLWAaCLAA954em7DMh0h8=` |

La URL y el hash de la política se tomaron del SDK `@dojocoding/hacienda-sdk` 0.16.1 (constantes de `hacienda-shared`), que desde la versión 0.5.0 usa el identificador oficial `/xml-schemas/` y el SHA-256 del PDF revisado. El hash coincide con el SHA-256 del PDF oficial descargado de esa URL (163.479 bytes) y con el ejemplo del Anexo. Firmas con exactamente estos parámetros fueron aceptadas por el sandbox en diciembre de 2026 (verificado leyendo el XML firmado). Hacienda, en su propio `MensajeHacienda`, usa canonicalización exclusiva (`xml-exc-c14n`); ambas son válidas para verificar.

## Cómo se ve

```xml
<ds:Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#" Id="id-…">
  <ds:SignedInfo>
    <ds:CanonicalizationMethod Algorithm="…"/>
    <ds:SignatureMethod Algorithm="http://www.w3.org/2001/04/xmldsig-more#rsa-sha256"/>
    <ds:Reference URI="">…documento completo…</ds:Reference>
    <ds:Reference Type="http://uri.etsi.org/01903#SignedProperties" URI="#xades-id-…">…</ds:Reference>
  </ds:SignedInfo>
  <ds:SignatureValue>…</ds:SignatureValue>
  <ds:KeyInfo><ds:X509Data><ds:X509Certificate>…</ds:X509Certificate></ds:X509Data></ds:KeyInfo>
  <ds:Object>
    <xades:QualifyingProperties>
      <xades:SignedProperties>
        <xades:SignedSignatureProperties>
          <xades:SigningTime>…</xades:SigningTime>
          <xades:SigningCertificate>…</xades:SigningCertificate>
          <xades:SignaturePolicyIdentifier>…política y hash…</xades:SignaturePolicyIdentifier>
        </xades:SignedSignatureProperties>
      </xades:SignedProperties>
    </xades:QualifyingProperties>
  </ds:Object>
</ds:Signature>
```

## Implementarla uno mismo o no

Firmar XAdES-EPES a mano es la parte más propensa a errores silenciosos: un espacio de más antes de canonicalizar invalida el digest. Recomendación: usar una librería que ya tenga envíos aceptados (ver [capítulo 8](08-ecosistema-open-source.md)) y **no tocar el XML después de firmar**, ni siquiera para darle formato.

## La llave

- El PIN de la llave de pruebas generada en TRIBU-CR en diciembre de 2026 tiene **14 caracteres**. Las guías escritas para ATV hablan de 4 dígitos; si tu validación de formularios limita el PIN a 4, se va a romper.
- La llave de pruebas y la de producción son distintas. Cada una se genera en su propia sección de TRIBU-CR (ver [capítulo 7](07-credenciales-y-llave.md)).
- **Generar una llave nueva de producción revoca la anterior.** Si un proveedor (o tu sistema viejo) sigue firmando con la anterior, sus comprobantes empezarán a ser rechazados. Coordiná el cambio.
- El `.p12` y el PIN son secretos: nunca en el repositorio, nunca en el cliente (navegador o app). En la nube, en un gestor de secretos.
- El certificado tiene fecha de vencimiento (la llave de pruebas generada en diciembre de 2026 vence a los cuatro años; la emite "CA PERSONA JURIDICA - SANDBOX" del Ministerio de Hacienda). Poné un recordatorio.
