const fecha = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const hora = new Intl.DateTimeFormat('es-CO', {
  hour: 'numeric',
  minute: '2-digit',
})

export function formatFecha(value: string | null) {
  if (!value) return 'Sin fecha'
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return value
  return fecha.format(new Date(year, month - 1, day))
}

export function formatHora(value: string) {
  const [hour, minute] = value.split(':').map(Number)
  if (Number.isNaN(hour) || Number.isNaN(minute)) return value
  return hora.format(new Date(2000, 0, 1, hour, minute))
}

export function mesActual() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  return `${now.getFullYear()}-${month}`
}
