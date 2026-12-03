/** Línea impresa bajo el PDF417 de la cédula amarilla. */

export function compactSerialReverso(raw: string) {
  return raw
    .toUpperCase()
    .replace(/[–—]/g, '-')
    .replace(/[^A-Z0-9-]/g, '')
}

export function pareceSerialReverso(texto: string) {
  const compact = compactSerialReverso(texto)
  return /^[PAR]-?\d/.test(compact) && /[MF]-?\d{6,12}-?(?:19|20)\d{6}/.test(compact)
}

/**
 * Reconstruye P-/A-/R-… a partir de OCR (con o sin guiones).
 * Si solo ve sexo+documento+fecha, arma una línea válida para el API.
 */
export function extraerSerialReverso(raw: string) {
  const upper = raw.toUpperCase().replace(/[–—]/g, '-')
  const candidatos = [
    upper.replace(/\s+/g, ' ').trim(),
    ...upper
      .split(/\r?\n/)
      .map((linea) => linea.trim())
      .filter(Boolean),
  ]

  for (const candidato of candidatos) {
    const compact = candidato.replace(/[^A-Z0-9-]/g, '')
    const completo = compact.match(
      /([PAR])-?(\d{1,12})-?(\d{1,12})-?([MF])-?(\d{6,12})-?((?:19|20)\d{6})/,
    )
    if (completo) {
      return `${completo[1]}-${completo[2]}-${completo[3]}-${completo[4]}-${completo[5]}-${completo[6]}`
    }
  }

  const pegado = upper.replace(/[^A-Z0-9]/g, '')
  const conFecha = pegado.match(/([PAR])\d{4,12}\d{4,12}([MF])(\d{6,12})((?:19|20)\d{6})/)
  if (conFecha) {
    return `${conFecha[1]}-0000-0000-${conFecha[2]}-${conFecha[3]}-${conFecha[4]}`
  }

  const cola = pegado.match(/([MF])(\d{6,12})((?:19|20)\d{6})/)
  if (!cola) return null
  if (!/[PAR]/.test(pegado) && pegado.length < 18) return null
  return `P-0000-0000-${cola[1]}-${cola[2]}-${cola[3]}`
}

/** OCR a veces corta el NUIP (ej. M-1065). Devuelve el prefijo para completar a mano. */
export function extraerPrefijoDocumento(raw: string) {
  const upper = String(raw ?? '').toUpperCase()
  const pegado = upper.replace(/[^A-Z0-9]/g, '')
  const m =
    pegado.match(/P\d{5,}\d{5,}M(\d{3,11})/) ||
    upper.replace(/[^A-Z0-9-]/g, '').match(/P-?\d+-?\d+-?M-?(\d{3,11})/)
  if (!m?.[1]) return null
  const digitos = m[1].replace(/\D/g, '')
  if (digitos.length < 3 || digitos.length > 11) return null
  return digitos
}

export function numeroDesdeLectura(lectura: string) {
  const pipe = lectura.match(/^(\d{6,12})\|/)
  if (pipe) return pipe[1]

  const serial = extraerSerialReverso(lectura)
  if (serial) {
    const partes = serial.split('-')
    const doc = partes[4]
    if (doc && /^\d{6,12}$/.test(doc)) return doc.replace(/^0+/, '') || doc
  }

  const solo = lectura.trim()
  if (/^\d{6,12}$/.test(solo)) return solo.replace(/^0+/, '') || solo
  return null
}
