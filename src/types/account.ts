export type Account = {
  id: number
  nombres: string
  apellidos: string
  fullName: string
  initials: string
  tipoDocumento: string
  numeroDocumento: string
  email: string
  estado: boolean
  isAdmin: boolean
  perfil: { id: number; codigo: string; nombre: string } | null
  centro: { id: number; nombre: string } | null
  regional: { id: number; nombre: string } | null
}

export type EventoEstado = 'programado' | 'en_curso' | 'cerrado' | 'cancelado'

export type Evento = {
  id: number
  nombre: string
  descripcion: string | null
  lugar: string | null
  fecha: string | null
  horaInicio: string
  horaFin: string
  estado: EventoEstado
  idCformacion: number
  creador: { id: number; fullName: string } | null
}

export type PageMeta = {
  total: number
  perPage: number
  currentPage: number
  lastPage: number
}

export type Page<T> = {
  data: T[]
  metadata: PageMeta
}

export type Data<T> = {
  data: T
}

export type Asistencia = {
  id: number
  idEvento: number
  fechaHoraEntrada: string
  metodo: 'codigo_barras' | 'manual'
  persona: {
    id: number
    tipoDocumento: string
    numeroDocumento: string
    nombres: string
    apellidos: string
    fullName: string
  } | null
  registrador: { id: number; fullName: string } | null
  constancia: {
    id: number
    folio: string
    codigoVerificacion: string
    estado: 'emitido' | 'anulado'
  } | null
}

export type OpcionConstancia = {
  idEvento: number
  nombre: string
  fecha: string | null
  lugar: string | null
  estadoConstancia: 'pendiente' | 'emitido' | 'anulado'
}

export type EventoResumen = {
  id: number
  nombre: string
  fecha: string | null
  lugar: string | null
  estado: EventoEstado
}

export type Constancia = {
  id: number
  folio: string
  codigoVerificacion: string
  fechaEmision: string
  estado: 'emitido' | 'anulado'
  persona: {
    nombres: string
    apellidos: string
    fullName: string
    tipoDocumento: string
    numeroDocumento: string
  } | null
  evento: {
    id: number
    nombre: string
    fecha: string | null
    horaInicio: string
    horaFin: string
    lugar: string | null
  } | null
}

export type Regional = {
  id: number
  nombre: string
  estado: boolean
}

export type Centro = {
  id: number
  nombre: string
  estado: boolean
  idRegional: number
  regional: { id: number; nombre: string } | null
}

export type Perfil = {
  id: number
  codigo: string
  nombre: string
  descripcion: string | null
}

export type Afiliado = {
  id: number
  idCformacion: number
  tipoDocumento: string
  numeroDocumento: string
  nombres: string
  apellidos: string
  fullName: string
  genero: string | null
  correo: string | null
  telefono: string | null
  cargo: string | null
  centroNombre: string | null
  estado: boolean
  centro: { id: number; nombre: string } | null
}

export type ImportacionAfiliados = {
  creados: number
  actualizados: number
  omitidos: number
  totalFilas: number
}

export const TIPOS_DOCUMENTO = ['CC', 'CE', 'PA', 'PPT'] as const
