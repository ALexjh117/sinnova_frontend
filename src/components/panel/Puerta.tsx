import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Camera, CameraRotate, Flashlight, Scan, X } from '@phosphor-icons/react'
import { GhostButton, PrimaryButton } from '@/components/panel/ui'
import { ApiError, api, errorMessage } from '@/lib/api'
import type { Asistencia, Data } from '@/types/account'

type Simbolo = { format?: string; bytes?: Uint8Array; text?: string }

type Lector = (image: ImageData, options: Record<string, unknown>) => Promise<Simbolo[]>

type Trabajador = {
  setParameters: (parametros: Record<string, string>) => Promise<void>
  recognize: (imagen: HTMLCanvasElement) => Promise<{ data: { text?: string } }>
  terminate: () => Promise<void>
}

type CodigoLeido = { formato: string; contenido: string }

type Rango = { min: number; max: number; step: number }

const FORMATOS = [
  'PDF417',
  'QRCode',
  'Aztec',
  'DataMatrix',
  'Code128',
  'Code39',
  'Code93',
  'Codabar',
  'EAN-13',
  'EAN-8',
  'ITF',
]

const NOMBRE_FORMATO: Record<string, string> = {
  PDF417: 'PDF417',
  QRCODE: 'QR_CODE',
  MICROQRCODE: 'QR_CODE',
  RMQRCODE: 'QR_CODE',
  AZTEC: 'AZTEC',
  DATAMATRIX: 'DATA_MATRIX',
  MAXICODE: 'MAXICODE',
  CODE128: 'CODE_128',
  CODE39: 'CODE_39',
  CODE93: 'CODE_93',
  CODABAR: 'CODABAR',
  EAN13: 'EAN_13',
  EAN8: 'EAN_8',
  ITF: 'ITF',
  UPCA: 'UPC_A',
  UPCE: 'UPC_E',
  DATABAR: 'DATABAR',
  DATABAREXPANDED: 'DATABAR_EXPANDED',
  DATABARLIMITED: 'DATABAR_LIMITED',
}

let lector: Lector | null = null
let lectorPendiente: Promise<void> | null = null
const lienzo = document.createElement('canvas')
const contexto = lienzo.getContext('2d', { willReadFrequently: true })

function cargarLector() {
  if (lector) return Promise.resolve()
  if (lectorPendiente) return lectorPendiente
  const importar = new Function('url', 'return import(url)') as (url: string) => Promise<{
    setZXingModuleOverrides: (opciones: { locateFile: (path: string, prefix: string) => string }) => void
    readBarcodes: Lector
  }>
  lectorPendiente = importar('https://cdn.jsdelivr.net/npm/zxing-wasm@2.2.0/dist/es/reader/index.js').then(
    (modulo) => {
      modulo.setZXingModuleOverrides({
        locateFile(path, prefix) {
          if (path.endsWith('.wasm')) {
            return `https://cdn.jsdelivr.net/npm/zxing-wasm@2.2.0/dist/reader/${path}`
          }
          return prefix + path
        },
      })
      lector = modulo.readBarcodes
    },
  )
  return lectorPendiente
}

void cargarLector()

function bytesATexto(bytes: Uint8Array) {
  let texto = ''
  for (const byte of bytes) texto += String.fromCharCode(byte)
  return texto
}

function hexATexto(hex: string) {
  const limpio = hex.replace(/[^0-9A-Fa-f]/g, '')
  if (limpio.length < 20 || limpio.length % 2 !== 0) return hex
  let texto = ''
  for (let i = 0; i < limpio.length; i += 2) {
    texto += String.fromCharCode(Number.parseInt(limpio.slice(i, i + 2), 16))
  }
  return texto
}

function textoCodigo(text: string) {
  if (text.includes('PubDSK_') || text.includes('<<') || text.includes('ICCOL')) return text
  const sinEspacios = text.replace(/\s/g, '')
  if (/^[0-9A-Fa-f]+$/.test(sinEspacios) && sinEspacios.length % 2 === 0 && sinEspacios.length > 20) {
    return hexATexto(sinEspacios)
  }
  return text
}

function payload(codigo: Simbolo) {
  const desdeBytes = codigo.bytes?.length ? bytesATexto(codigo.bytes) : ''
  const desdeTexto = textoCodigo(codigo.text ?? '')
  const puntaje = (valor: string) => {
    if (valor.includes('PubDSK_')) return 3
    if (valor.includes('<<') || valor.toUpperCase().includes('ICCOL')) return 2
    return valor ? 1 : 0
  }
  return puntaje(desdeTexto) > puntaje(desdeBytes) ? desdeTexto : desdeBytes
}

function esLecturaUtil(texto: string) {
  if (texto.includes('PubDSK_') || texto.includes('<<') || texto.toUpperCase().includes('ICCOL')) return true
  let raros = 0
  for (const ch of texto) {
    const code = ch.charCodeAt(0)
    if (code < 32 || code > 126) {
      if (!'ÁÉÍÓÚÑáéíóúñ'.includes(ch)) raros++
    }
  }
  return raros < 8 && texto.replace(/\0/g, '').trim().length > 0
}

function canonFormato(formato: string) {
  const clave = formato.toUpperCase().replace(/[^A-Z0-9]/g, '')
  return NOMBRE_FORMATO[clave] ?? (clave.slice(0, 40) || 'DESCONOCIDO')
}

function limpiarContenido(formato: string, texto: string) {
  const cedula = formato === 'PDF417' || texto.includes('PubDSK_')
  if (cedula) {
    return texto.replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, 2000)
  }
  return texto
    .replace(/\0/g, '')
    .replace(/[\u0001-\u001F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 2000)
}

function extraerCedula(raw: string) {
  const upper = raw.toUpperCase().replace(/[«‹]/g, '<')
  const pegado = upper
    .replace(/[^A-Z0-9<]/g, '')
    .replace(/ICCO[I1]/g, 'ICCOL')
    .replace(/I<CO[I1]/g, 'I<COL')
  const linea1 = pegado.match(/I[C<]COL([0-9O]{6,9})/)
  let numero = (linea1?.[1] ?? '').replace(/O/g, '0').replace(/^0+/, '')
  if (!numero) {
    const opcional = pegado.match(/[MF<]\d{6}[0-9O]COL([0-9O]{6,12})/)
    numero = (opcional?.[1] ?? '').replace(/O/g, '0').replace(/^0+/, '')
    if (numero.length > 10) numero = numero.slice(0, 10)
  }
  const nombre = upper
    .replace(/[^A-Z<\n\r ]+/g, ' ')
    .replace(/\s*<\s*<\s*/g, '<<')
    .replace(/[ \t]+/g, '<')
    .replace(/<{3,}/g, '<<')
    .match(/([A-Z]{2,}(?:<[A-Z]{2,})*)<<([A-Z]{2,}(?:<[A-Z]{2,})*)/)
  if (numero.length >= 6 && nombre) {
    const apellidos = nombre[1].replace(/<+/g, ' ').replace(/\s+/g, ' ').trim()
    const nombres = nombre[2].replace(/<+/g, ' ').replace(/\s+/g, ' ').trim()
    if (apellidos && nombres) return `${numero}|${apellidos}|${nombres}`
  }
  // Si el OCR armó las 3 líneas del MRZ, mándalas completas al API.
  if (/I[C<]COL/.test(pegado) && pegado.includes('<<')) return raw.slice(0, 2000)
  if (upper.includes('PubDSK_')) return raw.slice(0, 2000)
  return null
}

/**
 * El QR de la cédula nueva viene cifrado: ZXing lo “lee”, pero no trae identidad.
 * Si lo mandamos al API, tapa el MRZ y la puerta se queda quieta.
 * Los QR de carné (número o código corto) sí se aceptan.
 */
function convieneIgnorar(codigo: CodigoLeido) {
  const texto = codigo.contenido.trim()
  if (!texto) return true
  if (texto.includes('PubDSK_') || texto.includes('<<') || /ICCOL|I<COL/i.test(texto)) return false
  if (/^(?:CC|CE|PA|PPT|TI)?[\s:.\-]*\d{6,20}$/i.test(texto)) return false
  if (/^\d{6,12}\|/.test(texto)) return false

  const esQr = /QR/i.test(codigo.formato)
  if (!esQr) return false

  if (/^[A-Z0-9\-_.]{4,48}$/i.test(texto)) return false

  if (/^https?:\/\//i.test(texto) || /registraduria|gov\.co/i.test(texto)) {
    try {
      const url = new URL(texto)
      const ultimo = decodeURIComponent(url.pathname.split('/').filter(Boolean).pop() ?? '')
      if (/^\d{6,12}$/.test(ultimo) || /^[A-Z0-9\-_]{4,40}$/i.test(ultimo)) return false
      for (const valor of url.searchParams.values()) {
        if (/^\d{6,12}$/.test(valor.trim())) return false
      }
    } catch {
      return true
    }
    return true
  }

  // Binario / base64 / payload biométrico de la cédula nueva.
  return true
}

function numeroDe(lectura: string) {
  const pipe = lectura.match(/^(\d{6,12})\|/)
  return pipe?.[1] ?? null
}

const ocrLienzo = document.createElement('canvas')
const mrzLienzo = document.createElement('canvas')

const FORMATOS_RAPIDOS = ['PDF417', 'QRCode', 'Code128']

function binarizar(
  ctx: CanvasRenderingContext2D,
  ancho: number,
  alto: number,
  sesgo = 0,
) {
  const imagen = ctx.getImageData(0, 0, ancho, alto)
  const datos = imagen.data
  let suma = 0
  for (let i = 0; i < datos.length; i += 4) {
    suma += 0.299 * datos[i] + 0.587 * datos[i + 1] + 0.114 * datos[i + 2]
  }
  const corte = suma / (datos.length / 4) + sesgo
  for (let i = 0; i < datos.length; i += 4) {
    const luz = 0.299 * datos[i] + 0.587 * datos[i + 1] + 0.114 * datos[i + 2]
    const valor = luz < corte ? 0 : 255
    datos[i] = valor
    datos[i + 1] = valor
    datos[i + 2] = valor
  }
  ctx.putImageData(imagen, 0, 0)
}

function contraste(
  origen: CanvasImageSource & { width?: number; height?: number; videoWidth?: number; videoHeight?: number },
  maximo: number,
) {
  const ancho = origen.videoWidth || origen.width || 1
  const alto = origen.videoHeight || origen.height || 1
  const recorteX = Math.round(ancho * 0.04)
  const recorteY = Math.round(alto * 0.42)
  const recorteAncho = Math.max(1, Math.round(ancho * 0.92))
  const recorteAlto = Math.max(1, Math.round(alto * 0.5))
  const escala = Math.min(1, maximo / recorteAncho)
  const destinoAncho = Math.max(1, Math.round(recorteAncho * escala))
  const destinoAlto = Math.max(1, Math.round(recorteAlto * escala))
  ocrLienzo.width = destinoAncho
  ocrLienzo.height = destinoAlto
  const ctx = ocrLienzo.getContext('2d', { willReadFrequently: true })
  if (!ctx) return ocrLienzo
  ctx.drawImage(origen, recorteX, recorteY, recorteAncho, recorteAlto, 0, 0, destinoAncho, destinoAlto)
  binarizar(ctx, destinoAncho, destinoAlto)
  return ocrLienzo
}

/**
 * Recorta la zona del marco grande (centro de la pantalla) y la agranda
 * para que Tesseract vea las 3 líneas con más detalle.
 */
function bandaMrz(
  origen: CanvasImageSource & { width?: number; height?: number; videoWidth?: number; videoHeight?: number },
  maximo: number,
  franja: 'centro' | 'amplia' = 'centro',
  duro = true,
) {
  const ancho = origen.videoWidth || origen.width || 1
  const alto = origen.videoHeight || origen.height || 1
  const recorteX = Math.round(ancho * 0.02)
  const recorteY = Math.round(alto * (franja === 'centro' ? 0.28 : 0.2))
  const recorteAncho = Math.max(1, Math.round(ancho * 0.96))
  const recorteAlto = Math.max(1, Math.round(alto * (franja === 'centro' ? 0.44 : 0.56)))
  const escala = Math.min(2.8, Math.max(1.4, maximo / recorteAncho))
  const destinoAncho = Math.max(1, Math.round(recorteAncho * escala))
  const destinoAlto = Math.max(1, Math.round(recorteAlto * escala))
  mrzLienzo.width = destinoAncho
  mrzLienzo.height = destinoAlto
  const ctx = mrzLienzo.getContext('2d', { willReadFrequently: true })
  if (!ctx) return mrzLienzo
  ctx.filter = duro ? 'none' : 'contrast(1.35) brightness(1.08)'
  ctx.drawImage(origen, recorteX, recorteY, recorteAncho, recorteAlto, 0, 0, destinoAncho, destinoAlto)
  ctx.filter = 'none'
  if (duro) binarizar(ctx, destinoAncho, destinoAlto, -12)
  return mrzLienzo
}

function cuadro(
  origen: CanvasImageSource & {
    videoWidth?: number
    naturalWidth?: number
    width?: number
    videoHeight?: number
    naturalHeight?: number
    height?: number
  },
  maximo: number,
) {
  const ancho = origen.videoWidth || origen.naturalWidth || origen.width || 1
  const alto = origen.videoHeight || origen.naturalHeight || origen.height || 1
  const escala = Math.min(1, maximo / ancho)
  const destinoAncho = Math.max(1, Math.round(ancho * escala))
  const destinoAlto = Math.max(1, Math.round(alto * escala))
  if (lienzo.width !== destinoAncho) lienzo.width = destinoAncho
  if (lienzo.height !== destinoAlto) lienzo.height = destinoAlto
  contexto?.drawImage(origen, 0, 0, destinoAncho, destinoAlto)
  return lienzo
}

function puntaje(formato: string, texto: string) {
  if (texto.includes('PubDSK_')) return 100
  const upper = texto.toUpperCase()
  if (upper.includes('ICCOL') || texto.includes('<<')) return 90
  if (formato.toUpperCase().includes('PDF417')) return 70
  if (formato.toUpperCase().includes('QR')) return 60
  return 50
}

async function leerCodigo(
  canvas: HTMLCanvasElement,
  formats: string[],
  intensivo = false,
): Promise<{ codigo: CodigoLeido | null; vioBasura: boolean }> {
  await cargarLector()
  if (!lector || !contexto) return { codigo: null, vioBasura: false }
  const imagen = contexto.getImageData(0, 0, canvas.width, canvas.height)
  const codigos = await lector(imagen, {
    formats,
    tryHarder: true,
    tryRotate: intensivo,
    tryInvert: intensivo,
    tryDenoise: intensivo,
    textMode: 'Hex',
    maxNumberOfSymbols: 3,
  })
  let mejor: CodigoLeido | null = null
  let mejorPuntaje = 0
  let vioBasura = false
  for (const codigo of codigos) {
    const crudo = payload(codigo)
    const formato = canonFormato(codigo.format ?? '')
    const texto = limpiarContenido(formato, crudo)
    if (!esLecturaUtil(texto)) {
      if (texto.replace(/\0/g, '').trim()) vioBasura = true
      continue
    }
    const candidato = { formato, contenido: texto }
    if (convieneIgnorar(candidato)) continue
    const puntos = puntaje(codigo.format ?? '', texto)
    if (!mejor || puntos > mejorPuntaje) {
      mejor = candidato
      mejorPuntaje = puntos
    }
  }
  return { codigo: mejor, vioBasura }
}

async function buscarCodigo(
  origen: CanvasImageSource & {
    videoWidth?: number
    naturalWidth?: number
    width?: number
    videoHeight?: number
    naturalHeight?: number
    height?: number
  },
  pasada: number,
) {
  const rapido = await leerCodigo(cuadro(origen, 1400), FORMATOS_RAPIDOS, false)
  if (rapido.codigo) return rapido

  if (pasada % 4 !== 0) {
    return { codigo: null, vioBasura: rapido.vioBasura }
  }

  const amplio = await leerCodigo(cuadro(origen, 1600), FORMATOS, true)
  return {
    codigo: amplio.codigo,
    vioBasura: rapido.vioBasura || amplio.vioBasura,
  }
}

async function prepararOcr() {
  const ventana = window as Window & { Tesseract?: { createWorker: (idioma: string) => Promise<Trabajador> } }
  if (!ventana.Tesseract) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('No se pudo cargar el lector de texto'))
      document.head.appendChild(script)
    })
  }
  if (!ventana.Tesseract) return null
  const worker = await ventana.Tesseract.createWorker('eng')
  await worker.setParameters({
    tessedit_pageseg_mode: '6',
    tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<',
  })
  return worker
}

type EstadoOcr = 'off' | 'cargando' | 'listo' | 'error'
type ModoPuerta = 'vieja' | 'nueva'

export function Puerta({
  eventoId,
  token,
  abierta,
  facing,
  onFacing,
  onEntrada,
  onEstado,
  onCerrar,
  onManual,
  onSinUsuario,
}: {
  eventoId: string
  token: string | null
  abierta: boolean
  facing: 'environment' | 'user'
  onFacing: (facing: 'environment' | 'user') => void
  onEntrada: (asistencia: Asistencia) => void
  onEstado: (mensaje: string, error: boolean) => void
  onCerrar: () => void
  onManual: () => void
  onSinUsuario: (lectura: { formato: string; contenido: string; visible: string }) => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const archivoRef = useRef<HTMLInputElement>(null)
  const procesarRef = useRef<(imagen: CanvasImageSource & { width: number; height: number }) => Promise<void>>(
    async () => undefined,
  )
  const vistos = useRef(new Set<string>())
  const eventoRef = useRef(eventoId)
  const tokenRef = useRef(token)
  const entradaRef = useRef(onEntrada)
  const estadoRef = useRef(onEstado)
  const sinUsuarioRef = useRef(onSinUsuario)
  const ocupado = useRef(false)
  const pausaHasta = useRef(0)
  const [fotoPendiente, setFotoPendiente] = useState(false)
  const [modo, setModo] = useState<ModoPuerta>('vieja')
  const modoRef = useRef<ModoPuerta>('vieja')
  const [mensaje, setMensaje] = useState('Centra el código de barras en el recuadro.')
  const [tono, setTono] = useState<'busca' | 'ok' | 'aviso'>('busca')
  const [zoom, setZoom] = useState(1)
  const [zoomRango, setZoomRango] = useState<Rango | null>(null)
  const [tieneLuz, setTieneLuz] = useState(false)
  const [luz, setLuz] = useState(false)

  eventoRef.current = eventoId
  tokenRef.current = token
  entradaRef.current = onEntrada
  estadoRef.current = onEstado
  sinUsuarioRef.current = onSinUsuario
  modoRef.current = modo

  useEffect(() => {
    if (!abierta) return
    const previo = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previo
    }
  }, [abierta])

  useEffect(() => {
    if (!abierta) return
    setTono('busca')
    setMensaje(
      modo === 'nueva'
        ? 'Modo cédula nueva: llena el marco grande con las 3 líneas.'
        : 'Modo cédula vieja: centra el código de barras.',
    )
  }, [modo, abierta])

  useEffect(() => {
    if (!abierta || !eventoId || !token) return
    let activo = true
    const video = videoRef.current
    let stream: MediaStream | null = null
    let timer = 0
    let worker: Trabajador | null = null
    let ocrPendiente: Promise<Trabajador | null> | null = null
    let estadoOcr: EstadoOcr = 'off'
    const enviadas = new Set<string>()
    const omitidas = new Set<string>()
    let proximaMrz = 0
    let pasada = 0
    const inicio = { valor: Date.now() }
    const seguir = { valor: true }
    let avisoLento = false

    function decir(texto: string, siguiente: 'busca' | 'ok' | 'aviso' = 'busca') {
      setMensaje((actual) => (actual === texto ? actual : texto))
      setTono((actual) => (actual === siguiente ? actual : siguiente))
    }

    async function registrar(lectura: CodigoLeido, enVivo: boolean) {
      const lecturaCruda = limpiarContenido(lectura.formato, lectura.contenido)
      const numero = numeroDe(lecturaCruda)
      const firma = `${lectura.formato}:${numero ?? lecturaCruda.replace(/\0/g, '').slice(0, 180)}`
      if (enviadas.has(firma) || (numero && vistos.current.has(numero))) {
        decir('Esa persona ya ingresó. Siguiente código.', 'aviso')
        pausaHasta.current = Date.now() + 1200
        return 'repetida' as const
      }
      if (enVivo && omitidas.has(firma)) return 'omitida' as const
      try {
        const respuesta = await api<Data<Asistencia>>(`/api/v1/eventos/${eventoRef.current}/asistencias`, {
          method: 'POST',
          token: tokenRef.current,
          body: JSON.stringify({
            metodo: 'codigo_barras',
            lecturaCruda,
            formato: lectura.formato,
          }),
        })
        enviadas.add(firma)
        const documento = respuesta.data.persona?.numeroDocumento
        if (documento) vistos.current.add(documento)
        if (numero) vistos.current.add(numero)
        entradaRef.current(respuesta.data)
        const nombre = respuesta.data.persona?.fullName
        decir(nombre ? `Registrado: ${nombre}. Siguiente código.` : 'Entrada registrada. Siguiente código.', 'ok')
        return 'ok' as const
      } catch (cause) {
        if (cause instanceof ApiError && cause.code === 'E_CODIGO_SIN_USUARIO') {
          omitidas.add(firma)
          const visible = lecturaCruda.replace(/\0/g, ' ').replace(/\s+/g, ' ').trim()
          const leida = cause.lectura ?? {
            formato: lectura.formato,
            contenido: lecturaCruda,
            visible,
          }
          sinUsuarioRef.current(leida)
          decir('Código leído. Falta asociar a una persona.', 'aviso')
          pausaHasta.current = Date.now() + 1800
          return 'sin_usuario' as const
        }
        if (/ya ingresó/i.test(errorMessage(cause, ''))) {
          enviadas.add(firma)
          if (numero) vistos.current.add(numero)
          decir('Esa persona ya ingresó. Siguiente código.', 'aviso')
          pausaHasta.current = Date.now() + 1200
          return 'repetida' as const
        }
        const texto = errorMessage(cause, '')
        if (/no se pudo leer|enfócala|sin reflejo/i.test(texto)) {
          decir('Cédula borrosa. Acércala sin reflejo.', 'aviso')
          pausaHasta.current = Date.now() + 500
          return 'borrosa' as const
        }
        if (enVivo) omitidas.add(firma)
        throw cause
      }
    }

    function asegurarOcr() {
      if (worker) {
        estadoOcr = 'listo'
        return Promise.resolve(worker)
      }
      if (!ocrPendiente) {
        estadoOcr = 'cargando'
        decir('Preparando lector de cédula nueva…')
        ocrPendiente = prepararOcr()
          .then((creado) => {
            if (!activo) {
              void creado?.terminate()
              return null
            }
            if (!creado) {
              estadoOcr = 'error'
              return null
            }
            worker = creado
            estadoOcr = 'listo'
            return creado
          })
          .catch(() => {
            estadoOcr = 'error'
            return null
          })
      }
      return ocrPendiente
    }

    async function leerMrz(imagen: CanvasImageSource & { width?: number; height?: number; videoWidth?: number; videoHeight?: number }) {
      const listo = await asegurarOcr()
      if (!listo || !worker) return null
      // Alterna contraste duro / suave para no congelar con muchos pases.
      const duro = pasada % 2 === 0
      const franja = pasada % 3 === 0 ? 'amplia' : 'centro'
      const reconocimiento = await worker.recognize(bandaMrz(imagen, 2000, franja, duro))
      return extraerCedula(reconocimiento.data.text ?? '')
    }

    async function leerImagen(imagen: CanvasImageSource & { width: number; height: number }) {
      if (modoRef.current === 'vieja') {
        const hallado = await buscarCodigo(imagen, 4)
        return hallado.codigo
      }
      const listo = await asegurarOcr()
      if (!listo || !worker) return null
      for (const lienzo of [
        bandaMrz(imagen, 2200, 'centro', true),
        bandaMrz(imagen, 2200, 'centro', false),
        bandaMrz(imagen, 2200, 'amplia', true),
        contraste(imagen, 1800),
      ]) {
        const reconocimiento = await worker.recognize(lienzo)
        const extraido = extraerCedula(reconocimiento.data.text ?? '')
        if (extraido) return { formato: 'MRZ', contenido: limpiarContenido('MRZ', extraido) }
      }
      return null
    }

    async function registrarResultado(lectura: CodigoLeido) {
      const resultado = await registrar(lectura, true)
      if (
        resultado === 'ok' ||
        resultado === 'repetida' ||
        resultado === 'sin_usuario' ||
        resultado === 'omitida' ||
        resultado === 'borrosa'
      ) {
        inicio.valor = Date.now()
        avisoLento = false
        const pausa =
          resultado === 'sin_usuario' ? 1600 : resultado === 'borrosa' ? 500 : resultado === 'omitida' ? 400 : 700
        pausaHasta.current = Date.now() + pausa
        return pausa
      }
      return null
    }

    procesarRef.current = async (imagen) => {
      const limite = Date.now() + 2000
      while (ocupado.current && activo && Date.now() < limite) {
        await new Promise((resolve) => window.setTimeout(resolve, 40))
      }
      if (!activo || ocupado.current) return
      ocupado.current = true
      pausaHasta.current = Date.now() + 12000
      decir('Leyendo la foto…')
      try {
        const texto = await leerImagen(imagen)
        if (!activo) return
        if (!texto) {
          decir('No se leyó. Acerca la foto, sin reflejo, hasta que se vea nítida.', 'aviso')
          return
        }
        await registrar(texto, false)
        inicio.valor = Date.now()
        avisoLento = false
        seguir.valor = true
      } catch (cause) {
        const texto = errorMessage(cause, 'No se pudo leer la cédula')
        if (/ya ingresó/i.test(texto)) {
          decir('Esa persona ya ingresó. Siguiente código.', 'aviso')
        } else {
          estadoRef.current(texto, true)
          decir(texto, 'aviso')
        }
      } finally {
        ocupado.current = false
        pausaHasta.current = Date.now() + 1600
      }
    }

    function programar(espera: number) {
      timer = window.setTimeout(() => void ciclo(), espera)
    }

    async function ciclo() {
      if (!activo || !seguir.valor) return
      if (ocupado.current || !stream || Date.now() < pausaHasta.current || !video?.videoWidth) {
        programar(60)
        return
      }
      ocupado.current = true
      let espera = 80
      try {
        pasada += 1
        if (modoRef.current === 'vieja') {
          const hallado = await buscarCodigo(video, pasada)
          if (!activo || !seguir.valor) return
          if (hallado.codigo) {
            decir('Código leído. Guardando…')
            const pausa = await registrarResultado(hallado.codigo)
            if (pausa != null) {
              espera = pausa
              return
            }
          } else if (!avisoLento && Date.now() - inicio.valor > 7000) {
            avisoLento = true
            decir('Centra el código de barras. Si es cédula nueva, cambia a “Cédula nueva”.')
          }
        } else {
          // Modo cédula nueva: solo MRZ. Sin ZXing, para no trabarse con el QR cifrado.
          if (Date.now() < proximaMrz) {
            espera = 120
          } else if (estadoOcr === 'error') {
            proximaMrz = Date.now() + 1500
            decir('No cargó el lector de texto. Toma foto de las 3 líneas o escribe el número.', 'aviso')
            espera = 1000
          } else if (estadoOcr === 'cargando' || estadoOcr === 'off') {
            decir('Preparando lector de cédula nueva…')
            void asegurarOcr()
            espera = 250
          } else {
            proximaMrz = Date.now() + 350
            decir('Acerca las 3 líneas al recuadro…')
            const mrz = await leerMrz(video)
            if (!activo || !seguir.valor) return
            if (mrz) {
              decir('Texto leído. Guardando…')
              const pausa = await registrarResultado({
                formato: 'MRZ',
                contenido: limpiarContenido('MRZ', mrz),
              })
              if (pausa != null) {
                espera = pausa
                return
              }
            } else if (!avisoLento && Date.now() - inicio.valor > 6000) {
              avisoLento = true
              decir('No las veo aún. Acerca más las 3 líneas o usa “Tomar foto”. Linterna si hay poca luz.')
            }
          }
        }
      } catch (cause) {
        const texto = errorMessage(cause, 'No se pudo leer la cédula')
        if (/ya ingresó/i.test(texto)) {
          decir('Esa persona ya ingresó. Siguiente código.', 'aviso')
          pausaHasta.current = Date.now() + 1200
          espera = 1200
        } else {
          estadoRef.current(texto, true)
          decir(texto, 'aviso')
          pausaHasta.current = Date.now() + 1200
          espera = 1200
        }
      } finally {
        ocupado.current = false
        if (activo && seguir.valor) programar(espera)
      }
    }

    void (async () => {
      try {
        decir('Abriendo la cámara…')
        setZoom(1)
        setZoomRango(null)
        setTieneLuz(false)
        setLuz(false)
        await cargarLector()
        if (modoRef.current === 'nueva') void asegurarOcr()
        if (!activo) return
        const pedido = {
          audio: false,
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 1920, min: 1280 },
            height: { ideal: 1080, min: 720 },
            frameRate: { ideal: 24 },
          },
        }
        try {
          stream = await navigator.mediaDevices.getUserMedia(pedido)
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: facing === 'environment' ? 'user' : 'environment' },
          })
        }
        if (!activo) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        streamRef.current = stream
        if (video) {
          video.srcObject = stream
          await video.play().catch(() => undefined)
        }
        const track = stream.getVideoTracks()[0]
        const capacidades = track.getCapabilities?.() as {
          focusMode?: string[]
          exposureMode?: string[]
          whiteBalanceMode?: string[]
          exposureCompensation?: { min: number; max: number }
          torch?: boolean
          zoom?: { min?: number; max?: number; step?: number }
          pointsOfInterest?: boolean
        }
        const ajustes: Record<string, string | number | boolean>[] = []
        if (capacidades?.focusMode?.includes('continuous')) ajustes.push({ focusMode: 'continuous' })
        if (capacidades?.exposureMode?.includes('continuous')) ajustes.push({ exposureMode: 'continuous' })
        if (capacidades?.whiteBalanceMode?.includes('continuous')) ajustes.push({ whiteBalanceMode: 'continuous' })
        if (capacidades?.exposureCompensation) {
          const { min, max } = capacidades.exposureCompensation
          ajustes.push({ exposureCompensation: Math.min(max, Math.max(min, 0)) })
        }
        if (ajustes.length > 0) {
          await track.applyConstraints({ advanced: ajustes } as unknown as MediaTrackConstraints).catch(() => undefined)
        }
        if (capacidades?.pointsOfInterest) {
          await track
            .applyConstraints({ pointsOfInterest: [{ x: 0.5, y: 0.5 }] } as MediaTrackConstraints)
            .catch(() => undefined)
        }
        if (capacidades?.torch) setTieneLuz(true)
        if (capacidades?.zoom && typeof capacidades.zoom.max === 'number' && capacidades.zoom.max > 1) {
          setZoomRango({
            min: capacidades.zoom.min ?? 1,
            max: Math.min(capacidades.zoom.max, 3),
            step: capacidades.zoom.step && capacidades.zoom.step > 0 ? capacidades.zoom.step : 0.1,
          })
        }
        inicio.valor = Date.now()
        decir(
          modoRef.current === 'nueva'
            ? 'Modo cédula nueva: acerca las 3 líneas al recuadro.'
            : 'Modo cédula vieja: centra el código de barras.',
        )
        programar(60)
      } catch (cause) {
        if (activo) {
          const texto = errorMessage(cause, 'No se pudo abrir la cámara.')
          estadoRef.current(texto, true)
          decir(texto, 'aviso')
        }
      }
    })()

    return () => {
      activo = false
      seguir.valor = false
      procesarRef.current = async () => undefined
      window.clearTimeout(timer)
      void worker?.terminate()
      stream?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      if (video) video.srcObject = null
    }
  }, [abierta, eventoId, token, facing])

  async function aplicar(ajustes: Record<string, number | boolean>) {
    const track = streamRef.current?.getVideoTracks()[0]
    if (!track) return
    await track.applyConstraints({ advanced: [ajustes] } as unknown as MediaTrackConstraints).catch(() => undefined)
  }

  async function tomarFoto() {
    const track = streamRef.current?.getVideoTracks()[0]
    const Captura = (window as Window & {
      ImageCapture?: new (pista: MediaStreamTrack) => { takePhoto: () => Promise<Blob> }
    }).ImageCapture
    if (track && Captura) {
      setFotoPendiente(true)
      try {
        const blob = await new Captura(track).takePhoto()
        const bitmap = await createImageBitmap(blob)
        try {
          await procesarRef.current(bitmap)
        } finally {
          bitmap.close()
        }
      } catch {
        archivoRef.current?.click()
      } finally {
        setFotoPendiente(false)
      }
      return
    }
    archivoRef.current?.click()
  }

  async function alElegirFoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setFotoPendiente(true)
    try {
      const bitmap = await createImageBitmap(file)
      try {
        await procesarRef.current(bitmap)
      } finally {
        bitmap.close()
      }
    } finally {
      setFotoPendiente(false)
    }
  }

  if (!abierta) return null

  const control =
    'grid size-11 touch-manipulation place-items-center rounded-full bg-white text-neutral-950 select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'

  return (
    <div className="fixed inset-0 z-[60] flex h-dvh flex-col bg-black text-white overscroll-none">
      <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 h-full w-full bg-black object-cover" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/50 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/75 to-transparent" />
      <header className="relative z-10 flex items-center justify-between gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <button
          type="button"
          className="inline-flex min-h-11 touch-manipulation items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-neutral-950 select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          onClick={onCerrar}
        >
          <X size={18} weight="bold" />
          Cerrar
        </button>
        <div className="flex gap-2">
          {tieneLuz && (
            <button
              type="button"
              aria-pressed={luz}
              className={control}
              onClick={() => {
                const siguiente = !luz
                setLuz(siguiente)
                void aplicar({ torch: siguiente })
              }}
            >
              <Flashlight size={20} weight={luz ? 'fill' : 'bold'} />
              <span className="sr-only">{luz ? 'Apagar luz' : 'Encender luz'}</span>
            </button>
          )}
          <button
            type="button"
            className={control}
            onClick={() => onFacing(facing === 'environment' ? 'user' : 'environment')}
          >
            <CameraRotate size={20} weight="bold" />
            <span className="sr-only">{facing === 'environment' ? 'Usar cámara frontal' : 'Usar cámara trasera'}</span>
          </button>
        </div>
      </header>
      <div className="relative z-10 flex flex-1 items-center justify-center px-5">
        {modo === 'vieja' ? (
          <div className="relative aspect-[4/3] w-[min(88vw,26rem)]">
            <span className="absolute top-0 left-0 size-10 rounded-tl-2xl border-t-[3px] border-l-[3px] border-red-sinova" />
            <span className="absolute top-0 right-0 size-10 rounded-tr-2xl border-t-[3px] border-r-[3px] border-red-sinova" />
            <span className="absolute bottom-0 left-0 size-10 rounded-bl-2xl border-b-[3px] border-l-[3px] border-red-sinova" />
            <span className="absolute right-0 bottom-0 size-10 rounded-br-2xl border-r-[3px] border-b-[3px] border-red-sinova" />
            {tono === 'busca' && (
              <span className="pointer-events-none absolute inset-x-8 top-1/2 h-0.5 -translate-y-1/2 bg-red-sinova motion-safe:animate-pulse" />
            )}
          </div>
        ) : (
          <div className="relative h-[min(46vh,22rem)] w-[min(96vw,36rem)]">
            <div className="absolute inset-0 rounded-[1.25rem] border-[3px] border-red-sinova/90 shadow-[0_0_0_999px_rgba(0,0,0,0.45)]" />
            <span className="absolute top-0 left-0 size-12 rounded-tl-2xl border-t-4 border-l-4 border-red-sinova" />
            <span className="absolute top-0 right-0 size-12 rounded-tr-2xl border-t-4 border-r-4 border-red-sinova" />
            <span className="absolute bottom-0 left-0 size-12 rounded-bl-2xl border-b-4 border-l-4 border-red-sinova" />
            <span className="absolute right-0 bottom-0 size-12 rounded-br-2xl border-r-4 border-b-4 border-red-sinova" />
            <div className="pointer-events-none absolute inset-x-6 top-[22%] space-y-5">
              <span className="block h-1 rounded-full bg-red-sinova motion-safe:animate-pulse" />
              <span className="block h-1 rounded-full bg-red-sinova motion-safe:animate-pulse" />
              <span className="block h-1 rounded-full bg-red-sinova motion-safe:animate-pulse" />
            </div>
            <p className="pointer-events-none absolute inset-x-0 -bottom-9 text-center text-sm font-semibold text-white">
              Llena este marco con las 3 líneas
            </p>
          </div>
        )}
      </div>
      <footer className="relative z-10 space-y-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-black/55 p-1">
          <button
            type="button"
            className={`min-h-11 rounded-xl px-3 text-sm font-bold select-none ${
              modo === 'vieja' ? 'bg-white text-neutral-950' : 'text-white'
            }`}
            onClick={() => {
              setModo('vieja')
              setTono('busca')
              setMensaje('Modo cédula vieja: centra el código de barras.')
            }}
          >
            Cédula vieja
          </button>
          <button
            type="button"
            className={`min-h-11 rounded-xl px-3 text-sm font-bold select-none ${
              modo === 'nueva' ? 'bg-white text-neutral-950' : 'text-white'
            }`}
            onClick={() => {
              setModo('nueva')
              setTono('busca')
              setMensaje('Modo cédula nueva: llena el marco grande con las 3 líneas.')
              if (zoomRango && zoom < Math.min(zoomRango.max, 1.6)) {
                const valor = Math.min(zoomRango.max, 1.6)
                setZoom(valor)
                void aplicar({ zoom: valor })
              }
            }}
          >
            Cédula nueva
          </button>
        </div>
        <div
          role="status"
          aria-live="polite"
          className={`rounded-2xl px-4 py-3 text-center shadow-[0_10px_24px_rgba(0,0,0,0.28)] ${
            tono === 'ok' ? 'bg-emerald-700 text-white' : tono === 'aviso' ? 'bg-white text-neutral-950' : 'bg-neutral-950 text-white'
          }`}
        >
          <p className="text-base font-semibold">{mensaje}</p>
          {tono === 'busca' && (
            <p className="mt-1 text-sm text-white/80">
              {modo === 'nueva'
                ? 'Acerca el reverso hasta que las 3 líneas se vean grandes en el marco. Linterna si hay poca luz.'
                : 'Código de barras / carné / QR. Si es cédula nueva, cambia de modo.'}
            </p>
          )}
        </div>
        {zoomRango && (
          <label className="block px-1">
            <span className="mb-1 flex items-center justify-between text-xs font-semibold text-white">
              Acercar
              <span>{zoom.toFixed(1)}×</span>
            </span>
            <input
              type="range"
              min={zoomRango.min}
              max={zoomRango.max}
              step={zoomRango.step}
              value={zoom}
              className="w-full accent-red-sinova"
              onChange={(event) => {
                const valor = Number(event.target.value)
                setZoom(valor)
                void aplicar({ zoom: valor })
              }}
            />
          </label>
        )}
        <div className="grid grid-cols-2 gap-2">
          <PrimaryButton type="button" disabled={fotoPendiente} onClick={() => void tomarFoto()}>
            <span className="inline-flex items-center gap-2">
              <Camera size={18} weight="fill" />
              {fotoPendiente ? 'Leyendo…' : modo === 'nueva' ? 'Foto 3 líneas' : 'Tomar foto'}
            </span>
          </PrimaryButton>
          <GhostButton type="button" onClick={onManual}>
            Escribir número
          </GhostButton>
        </div>
        {mensaje.includes('asociar') && (
          <GhostButton type="button" className="w-full" onClick={onCerrar}>
            Asociar persona
          </GhostButton>
        )}
        <input
          ref={archivoRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(event) => void alElegirFoto(event)}
        />
      </footer>
    </div>
  )
}

export function BotonPuerta({
  abierta,
  disabled,
  onClick,
}: {
  abierta: boolean
  disabled: boolean
  onClick: () => void
}) {
  return abierta ? null : (
    <PrimaryButton type="button" className="w-full sm:w-auto" disabled={disabled} onClick={onClick}>
      <span className="inline-flex items-center gap-2">
        <Scan size={16} weight="bold" />
        Escanear código
      </span>
    </PrimaryButton>
  )
}
