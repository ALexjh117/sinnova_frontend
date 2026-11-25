import type { EventoEstado } from '@/types/account'

export const ESTADO: Record<EventoEstado, { label: string; className: string }> = {
  programado: { label: 'Programado', className: 'bg-sky-50 text-sky-800' },
  en_curso: { label: 'En curso', className: 'bg-emerald-50 text-emerald-800' },
  cerrado: { label: 'Cerrado', className: 'bg-neutral-100 text-neutral-600' },
  cancelado: { label: 'Cancelado', className: 'bg-red-50 text-red-700' },
}

export const SIGUIENTE: Record<EventoEstado, { estado: EventoEstado; label: string }[]> = {
  programado: [
    { estado: 'en_curso', label: 'Pasar a en curso' },
    { estado: 'cancelado', label: 'Cancelar' },
  ],
  en_curso: [
    { estado: 'cerrado', label: 'Cerrar evento' },
    { estado: 'cancelado', label: 'Cancelar' },
  ],
  cerrado: [],
  cancelado: [],
}
