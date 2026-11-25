import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Camera, CameraRotate, Scan, Stop } from '@phosphor-icons/react'
import { GhostButton, PrimaryButton } from '@/components/panel/ui'
import { api, errorMessage } from '@/lib/api'
import type { Asistencia, Data } from '@/types/account'

type Lector = (
  image: ImageData,
  options: Record<string, unknown>,
) => Promise<{ bytes?: Uint8Array; text?: string }[]>

type Trabajador = {
  setParameters: (parametros: Record<string, string>) => Promise<void>
  recognize: (imagen: HTMLCanvasElement) => Promise<{ data: { text?: string } }>
  terminate: () => Promise<void>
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

function sirve(texto: string) {
  if (!texto || /^https?:/i.test(texto)) return false
  return texto.includes('PubDSK_') || texto.includes('<<') || texto.includes('ICCOL')
}

function extraerCedula(raw: string) {
  const upper = raw.toUpperCase().replace(/[«‹]/g, '<')
  const pegado = upper.replace(/[^A-Z0-9<]/g, '')
  const doc = pegado.match(/COL([0-9O]{6,12})/)
  let numero = doc?.[1].replace(/O/g, '0').replace(/^0+/, '') ?? ''
  if (numero.length > 10) numero = numero.slice(0, 10)
  const nombre = upper.match(/([A-Z]{2,}(?:\s*<\s*[A-Z]{2,})*)\s*<\s*<\s*([A-Z]{2,}(?:\s*<\s*[A-Z]{2,})*)/)
  if (numero.length >= 6 && nombre) {
    const apellidos = nombre[1].replace(/<+/g, ' ').replace(/\s+/g, ' ').trim()
    const nombres = nombre[2].replace(/<+/g, ' ').replace(/\s+/g, ' ').trim()
    if (apellidos && nombres) return `${numero}|${apellidos}|${nombres}`
  }
  if (upper.includes('PubDSK_')) return raw.slice(0, 2000)
  return null
}

const ocrLienzo = document.createElement('canvas')

function contraste(
  origen: CanvasImageSource & { width?: number; height?: number; videoWidth?: number; videoHeight?: number },
  maximo: number,
  completo: boolean,
) {
  const ancho = origen.videoWidth || origen.width || 1
  const alto = origen.videoHeight || origen.height || 1
  const recorteX = completo ? 0 : Math.round(ancho * 0.04)
  const recorteY = completo ? 0 : Math.round(alto * 0.42)
  const recorteAncho = completo ? ancho : Math.max(1, Math.round(ancho * 0.92))
  const recorteAlto = completo ? alto : Math.max(1, Math.round(alto * 0.5))
  const escala = Math.min(1, maximo / recorteAncho)
  const destinoAncho = Math.max(1, Math.round(recorteAncho * escala))
  const destinoAlto = Math.max(1, Math.round(recorteAlto * escala))
  ocrLienzo.width = destinoAncho
  ocrLienzo.height = destinoAlto
  const ctx = ocrLienzo.getContext('2d', { willReadFrequently: true })
  if (!ctx) return ocrLienzo
  ctx.drawImage(origen, recorteX, recorteY, recorteAncho, recorteAlto, 0, 0, destinoAncho, destinoAlto)
  const imagen = ctx.getImageData(0, 0, destinoAncho, destinoAlto)
  const datos = imagen.data
  let suma = 0
  const pixeles = datos.length / 4
  for (let i = 0; i < datos.length; i += 4) {
    suma += 0.299 * datos[i] + 0.587 * datos[i + 1] + 0.114 * datos[i + 2]
  }
  const corte = suma / pixeles
  for (let i = 0; i < datos.length; i += 4) {
    const luz = 0.299 * datos[i] + 0.587 * datos[i + 1] + 0.114 * datos[i + 2]
    const valor = luz < corte ? 0 : 255
    datos[i] = valor
    datos[i + 1] = valor
    datos[i + 2] = valor
  }
  ctx.putImageData(imagen, 0, 0)
  return ocrLienzo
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
  completo: boolean,
) {
  const ancho = origen.videoWidth || origen.naturalWidth || origen.width || 1
  const alto = origen.videoHeight || origen.naturalHeight || origen.height || 1
  const recorteX = completo ? 0 : Math.round(ancho * 0.06)
  const recorteY = completo ? 0 : Math.round(alto * 0.48)
  const recorteAncho = completo ? ancho : Math.max(1, Math.round(ancho * 0.88))
  const recorteAlto = completo ? alto : Math.max(1, Math.round(alto * 0.42))
  const escala = Math.min(1, maximo / recorteAncho)
  const destinoAncho = Math.max(1, Math.round(recorteAncho * escala))
  const destinoAlto = Math.max(1, Math.round(recorteAlto * escala))
  if (lienzo.width !== destinoAncho) lienzo.width = destinoAncho
  if (lienzo.height !== destinoAlto) lienzo.height = destinoAlto
  contexto?.drawImage(origen, recorteX, recorteY, recorteAncho, recorteAlto, 0, 0, destinoAncho, destinoAlto)
  return lienzo
}

async function textoDeCodigo(canvas: HTMLCanvasElement, intenso: boolean) {
  await cargarLector()
  if (!lector || !contexto) return null
  const imagen = contexto.getImageData(0, 0, canvas.width, canvas.height)
  const codigos = await lector(imagen, {
    formats: ['PDF417', 'QRCode'],
    tryHarder: true,
    tryRotate: true,
    tryInvert: true,
    tryDenoise: intenso,
    textMode: 'Hex',
    maxNumberOfSymbols: 3,
  })
  for (const codigo of codigos) {
    const candidatos = []
    if (codigo.bytes?.length) candidatos.push(bytesATexto(codigo.bytes))
    candidatos.push(textoCodigo(codigo.text ?? ''))
    for (const texto of candidatos) {
      if (sirve(texto)) return texto.slice(0, 2000)
    }
  }
  return null
}

export function Puerta({
  eventoId,
  token,
  abierta,
  facing,
  onFacing,
  onEntrada,
  onEstado,
  onCerrar,
}: {
  eventoId: string
  token: string | null
  abierta: boolean
  facing: 'environment' | 'user'
  onFacing: (facing: 'environment' | 'user') => void
  onEntrada: (asistencia: Asistencia) => void
  onEstado: (mensaje: string, error: boolean) => void
  onCerrar: () => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const archivoRef = useRef<HTMLInputElement>(null)
  const procesarRef = useRef<(imagen: CanvasImageSource & { width: number; height: number }) => Promise<void>>(
    async () => undefined,
  )
  const [fotoPendiente, setFotoPendiente] = useState(false)
  const eventoRef = useRef(eventoId)
  const tokenRef = useRef(token)
  const entradaRef = useRef(onEntrada)
  const estadoRef = useRef(onEstado)
  const ocupado = useRef(false)
  const pausaHasta = useRef(0)
  const fallos = useRef(0)
  const [mensaje, setMensaje] = useState('Si la cédula está en una pantalla, usa Tomar foto.')

  eventoRef.current = eventoId
  tokenRef.current = token
  entradaRef.current = onEntrada
  estadoRef.current = onEstado

  useEffect(() => {
    if (!abierta || !eventoId || !token) return
    let activo = true
    const video = videoRef.current
    let stream: MediaStream | null = null
    let timer = 0
    let worker: Trabajador | null = null

    async function registrar(lecturaCruda: string) {
      const respuesta = await api<Data<Asistencia>>(`/api/v1/eventos/${eventoRef.current}/asistencias`, {
        method: 'POST',
        token: tokenRef.current,
        body: JSON.stringify({ metodo: 'codigo_barras', lecturaCruda }),
      })
      entradaRef.current(respuesta.data)
      const codigo = respuesta.data.constancia?.codigoVerificacion
      setMensaje(
        codigo
          ? `${respuesta.data.persona?.fullName ?? 'Entrada registrada'}. Código ${codigo}`
          : 'Entrada registrada. Siguiente cédula.',
      )
    }

    async function lineas() {
      if (!video) return null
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
      if (!worker) {
        worker = await ventana.Tesseract.createWorker('eng')
        await worker.setParameters({ tessedit_pageseg_mode: '6' })
      }
      const reconocimiento = await worker.recognize(cuadro(video, 1600, false))
      const texto = (reconocimiento.data.text ?? '').trim()
      return texto ? texto.slice(0, 2000) : null
    }

    async function leerImagen(imagen: CanvasImageSource & { width: number; height: number }) {
      const codigo = await textoDeCodigo(cuadro(imagen, 1800, true), true)
      const delCodigo = codigo ? extraerCedula(codigo) : null
      if (delCodigo) return delCodigo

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
      if (!worker) worker = await ventana.Tesseract.createWorker('eng')
      await worker.setParameters({
        tessedit_pageseg_mode: '6',
        tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<',
      })

      const completa = await worker.recognize(contraste(imagen, 1600, true))
      const deCompleta = extraerCedula(completa.data.text ?? '')
      if (deCompleta) return deCompleta

      const franja = await worker.recognize(contraste(imagen, 1800, false))
      return extraerCedula(franja.data.text ?? '')
    }

    procesarRef.current = async (imagen) => {
      if (ocupado.current) return
      ocupado.current = true
      pausaHasta.current = Date.now() + 12000
      setMensaje('Leyendo la foto…')
      try {
        const texto = await leerImagen(imagen)
        if (!activo) return
        if (!texto) {
          setMensaje('No se leyeron las tres líneas. Acerca la foto, sin reflejo, hasta que se vean nítidas.')
          return
        }
        await registrar(texto)
        pausaHasta.current = Date.now() + 2200
      } catch (cause) {
        const texto = errorMessage(cause, 'No se pudo leer la cédula')
        if (/ya ingresó/i.test(texto)) {
          setMensaje('Esa persona ya ingresó.')
          pausaHasta.current = Date.now() + 2200
        } else {
          estadoRef.current(texto, true)
          setMensaje(texto)
        }
      } finally {
        ocupado.current = false
      }
    }

    async function leer() {
      if (!video) return null
      const texto = await textoDeCodigo(cuadro(video, 1600, true), true)
      const delCodigo = texto ? extraerCedula(texto) : null
      if (delCodigo) return delCodigo
      if (fallos.current % 2 === 1) {
        const leido = await lineas()
        return leido ? extraerCedula(leido) : null
      }
      return null
    }

    function programar(espera: number) {
      timer = window.setTimeout(() => void ciclo(), espera)
    }

    async function ciclo() {
      if (!activo) return
      if (ocupado.current || !stream || Date.now() < pausaHasta.current || !video?.videoWidth) {
        programar(140)
        return
      }
      ocupado.current = true
      let espera = 50
      try {
        const texto = await leer()
        if (!activo) return
        if (texto) {
          fallos.current = 0
          await registrar(texto)
          pausaHasta.current = Date.now() + 2200
          espera = 2200
          return
        }
        fallos.current += 1
      } catch (cause) {
        const texto = errorMessage(cause, 'No se pudo leer la cédula')
        if (/ya ingresó/i.test(texto)) {
          setMensaje('Esa persona ya ingresó.')
          pausaHasta.current = Date.now() + 2200
          espera = 2200
        } else {
          estadoRef.current(texto, true)
          pausaHasta.current = Date.now() + 1600
          espera = 1600
        }
      } finally {
        ocupado.current = false
        if (activo) programar(espera)
      }
    }

    void (async () => {
      try {
        setMensaje('Preparando la cámara…')
        await cargarLector()
        if (!activo) return
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
              facingMode: facing,
              width: { ideal: 1920, min: 1280 },
              height: { ideal: 1080, min: 720 },
            },
          })
        } catch {
          const otra = facing === 'environment' ? 'user' : 'environment'
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
              facingMode: otra,
              width: { ideal: 1920, min: 1280 },
              height: { ideal: 1080, min: 720 },
            },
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
          exposureCompensation?: { min: number; max: number }
        }
        const ajustes: Record<string, string | number>[] = []
        if (capacidades?.focusMode?.includes('continuous')) ajustes.push({ focusMode: 'continuous' })
        if (capacidades?.exposureCompensation) {
          const { min, max } = capacidades.exposureCompensation
          ajustes.push({ exposureCompensation: Math.min(max, Math.max(min, 0)) })
        }
        if (ajustes.length > 0) {
          await track.applyConstraints({ advanced: ajustes } as unknown as MediaTrackConstraints).catch(() => undefined)
        }
        setMensaje('Si la cédula está en una pantalla, usa Tomar foto.')
        programar(60)
      } catch (cause) {
        if (activo) estadoRef.current(errorMessage(cause, 'No se pudo abrir la cámara.'), true)
      }
    })()

    return () => {
      activo = false
      procesarRef.current = async () => undefined
      window.clearTimeout(timer)
      void worker?.terminate()
      stream?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      if (video) video.srcObject = null
    }
  }, [abierta, eventoId, token, facing])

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

  return (
    <div className="overflow-hidden rounded-2xl bg-neutral-950 text-white">
      <div className="relative h-44 sm:h-56">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="h-full w-full bg-neutral-950 object-cover"
        />
        <div className="pointer-events-none absolute inset-3 rounded-xl border-2 border-white/90" aria-hidden="true" />
        <p className="absolute inset-x-0 bottom-0 bg-neutral-950/70 px-3 py-2 text-xs font-semibold">
          {mensaje}
        </p>
      </div>
      <div className="space-y-2 p-3">
        <PrimaryButton type="button" className="w-full" disabled={fotoPendiente} onClick={() => void tomarFoto()}>
          <span className="inline-flex items-center gap-2">
            <Camera size={18} weight="fill" />
            {fotoPendiente ? 'Leyendo foto…' : 'Tomar foto'}
          </span>
        </PrimaryButton>
        <input
          ref={archivoRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(event) => void alElegirFoto(event)}
        />
        <div className="flex gap-2">
        <GhostButton type="button" className="flex-1 bg-white" onClick={() => onFacing(facing === 'environment' ? 'user' : 'environment')}>
          <span className="inline-flex items-center gap-2">
            <CameraRotate size={18} weight="bold" />
            {facing === 'environment' ? 'Trasera' : 'Frontal'}
          </span>
        </GhostButton>
        <GhostButton type="button" className="flex-1 bg-white" onClick={onCerrar}>
          <span className="inline-flex items-center gap-2">
            <Stop size={16} weight="fill" />
            Detener
          </span>
        </GhostButton>
        </div>
      </div>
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
  return abierta ? (
    <GhostButton type="button" className="w-full sm:w-auto" onClick={onClick}>
      <span className="inline-flex items-center gap-2">
        <Stop size={16} weight="fill" />
        Detener
      </span>
    </GhostButton>
  ) : (
    <PrimaryButton type="button" className="w-full sm:w-auto" disabled={disabled} onClick={onClick}>
      <span className="inline-flex items-center gap-2">
        <Scan size={16} weight="bold" />
        Escanear cédula
      </span>
    </PrimaryButton>
  )
}
