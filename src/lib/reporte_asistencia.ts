import { formatFecha, formatHora } from '@/lib/fecha'
import type { Asistencia, Evento } from '@/types/account'

function esc(valor: string | number | null | undefined) {
  return String(valor ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

export async function descargarExcelAsistencia(filas: Asistencia[], evento?: Evento) {
  const titulo = evento?.nombre ?? 'Evento'
  const fechaEvento = evento ? formatFecha(evento.fecha) : '—'
  const horario = evento ? `${formatHora(evento.horaInicio)} – ${formatHora(evento.horaFin)}` : '—'
  const lugar = evento?.lugar?.trim() || '—'
  const generado = new Date().toLocaleString('es-CO')

  const ordenadas = [...filas].sort(
    (a, b) => new Date(a.fechaHoraEntrada).getTime() - new Date(b.fechaHoraEntrada).getTime(),
  )

  const filasHtml =
    ordenadas.length === 0
      ? `<tr><td colspan="7" style="padding:14px;color:#6b7280;font-style:italic;border:1px solid #e5e7eb;">Sin asistencias registradas en este evento.</td></tr>`
      : ordenadas
          .map((item, index) => {
            const fondo = index % 2 === 1 ? '#f9fafb' : '#ffffff'
            return `
              <tr>
                <td style="padding:8px 10px;border:1px solid #e5e7eb;text-align:center;background:${fondo};">${index + 1}</td>
                <td style="padding:8px 10px;border:1px solid #e5e7eb;background:${fondo};font-weight:700;">${esc(item.persona?.fullName)}</td>
                <td style="padding:8px 10px;border:1px solid #e5e7eb;text-align:center;background:${fondo};">${esc(item.persona?.tipoDocumento)}</td>
                <td style="padding:8px 10px;border:1px solid #e5e7eb;background:${fondo};mso-number-format:'\\@';">${esc(item.persona?.numeroDocumento)}</td>
                <td style="padding:8px 10px;border:1px solid #e5e7eb;text-align:center;background:${fondo};">${item.metodo === 'codigo_barras' ? 'Escáner' : 'Manual'}</td>
                <td style="padding:8px 10px;border:1px solid #e5e7eb;background:${fondo};">${esc(new Date(item.fechaHoraEntrada).toLocaleString('es-CO'))}</td>
                <td style="padding:8px 10px;border:1px solid #e5e7eb;background:${fondo};mso-number-format:'\\@';">${esc(item.constancia?.codigoVerificacion)}</td>
              </tr>`
          })
          .join('')

  const html = `
<html xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="UTF-8" />
<!--[if gte mso 9]>
<xml>
 <x:ExcelWorkbook>
  <x:ExcelWorksheets>
   <x:ExcelWorksheet>
    <x:Name>Asistencia</x:Name>
    <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
   </x:ExcelWorksheet>
  </x:ExcelWorksheets>
 </x:ExcelWorkbook>
</xml>
<![endif]-->
<style>
  body { font-family: Calibri, Arial, sans-serif; color: #111827; }
  table { border-collapse: collapse; width: 100%; }
</style>
</head>
<body>
  <table>
    <tr>
      <td colspan="7" style="font-size:18px;font-weight:700;padding:8px 0 4px;color:#111827;">
        Reporte de asistencia — SINDESENA / SINOVA
      </td>
    </tr>
    <tr>
      <td colspan="7" style="font-size:14px;font-weight:700;padding:0 0 10px;color:#b91c1c;">
        ${esc(titulo)}
      </td>
    </tr>
    <tr>
      <td style="padding:6px 8px;font-weight:700;background:#f3f4f6;border:1px solid #e5e7eb;">Fecha del evento</td>
      <td style="padding:6px 8px;border:1px solid #e5e7eb;">${esc(fechaEvento)}</td>
      <td style="padding:6px 8px;font-weight:700;background:#f3f4f6;border:1px solid #e5e7eb;">Horario</td>
      <td style="padding:6px 8px;border:1px solid #e5e7eb;">${esc(horario)}</td>
      <td style="padding:6px 8px;font-weight:700;background:#f3f4f6;border:1px solid #e5e7eb;">Lugar</td>
      <td colspan="2" style="padding:6px 8px;border:1px solid #e5e7eb;">${esc(lugar)}</td>
    </tr>
    <tr>
      <td style="padding:6px 8px;font-weight:700;background:#f3f4f6;border:1px solid #e5e7eb;">Total registrados</td>
      <td style="padding:6px 8px;border:1px solid #e5e7eb;font-weight:700;color:#b91c1c;">${filas.length}</td>
      <td style="padding:6px 8px;font-weight:700;background:#f3f4f6;border:1px solid #e5e7eb;">Generado</td>
      <td colspan="4" style="padding:6px 8px;border:1px solid #e5e7eb;">${esc(generado)}</td>
    </tr>
    <tr><td colspan="7" style="height:12px;border:none;"></td></tr>
    <tr>
      <th style="padding:10px;background:#b91c1c;color:#ffffff;border:1px solid #991b1b;text-align:center;">#</th>
      <th style="padding:10px;background:#b91c1c;color:#ffffff;border:1px solid #991b1b;text-align:left;">Nombre completo</th>
      <th style="padding:10px;background:#b91c1c;color:#ffffff;border:1px solid #991b1b;text-align:center;">Tipo doc.</th>
      <th style="padding:10px;background:#b91c1c;color:#ffffff;border:1px solid #991b1b;text-align:left;">Documento</th>
      <th style="padding:10px;background:#b91c1c;color:#ffffff;border:1px solid #991b1b;text-align:center;">Método</th>
      <th style="padding:10px;background:#b91c1c;color:#ffffff;border:1px solid #991b1b;text-align:left;">Hora de entrada</th>
      <th style="padding:10px;background:#b91c1c;color:#ffffff;border:1px solid #991b1b;text-align:left;">Código constancia</th>
    </tr>
    ${filasHtml}
  </table>
</body>
</html>`

  const blob = new Blob([`\uFEFF${html}`], {
    type: 'application/vnd.ms-excel;charset=utf-8;',
  })
  const slug = (evento?.nombre ?? `evento-${evento?.id ?? 'sin-nombre'}`)
    .replace(/[^\w.-]+/g, '-')
    .toLowerCase()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `asistencia-${slug}.xls`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
