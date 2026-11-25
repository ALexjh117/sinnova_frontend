import { useEffect, useRef, useState, type ReactNode } from 'react'
import { DeviceMobileCamera, Scan, Stop, Webcam } from '@phosphor-icons/react'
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
}

let lector: Lector | null = null

function cargarLector() {
  if (lector) return Promise.resolve()
  const importar = new Function('url', 'return import(url)') as (url: string) => Promise<{
    setZXingModuleOverrides: (opciones: { locateFile: (path: string, prefix: string) => string }) => void
    readBarcodes: Lector
  }>
  return importar('https://cdn.jsdelivr.net/npm/zxing-wasm@2.2.0/dist/es/reader/index.js').then((modulo) => {
    modulo.setZXingModuleOverrides({
      locateFile(path, prefix) {
        if (path.endsWith('.wasm')) {
          return `https://cdn.jsdelivr.net/npm/zxing-wasm@2.2.0/dist/reader/${path}`
        }
        return prefix + path
      },
    })
    lector = modulo.readBarcodes
  })
}

function cargarTesseract() {
  const ventana = window as Window & { Tesseract?: { createWorker: (idioma: string) => Promise<Trabajador> } }
  if (ventana.Tesseract) return Promise.resolve(ventana.Tesseract)
  return new Promise<{ createWorker: (idioma: string) => Promise<Trabajador> }>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'
    script.onload = () => {
      if (ventana.Tesseract) resolve(ventana.Tesseract)
      else reject(new Error('No se pudo cargar el lector de texto'))
    }
    script.onerror = () => reject(new Error('No se pudo cargar el lector de texto'))
    document.head.appendChild(script)
  })
}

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

function cuadro(origen: CanvasImageSource & { videoWidth?: number; naturalWidth?: number; width?: number; videoHeight?: number; naturalHeight?: number; height?: number }, maximo: number) {
  const ancho = origen.videoWidth || origen.naturalWidth || origen.width || 1
  const alto = origen.videoHeight || origen.naturalHeight || origen.height || 1
  const escala = Math.min(1, maximo / ancho)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(ancho * escala))
  canvas.height = Math.max(1, Math.round(alto * escala))
  canvas.getContext('2d', { willReadFrequently: true })?.drawImage(origen, 0, 0, canvas.width, canvas.height)
  return canvas
}

async function textoDeCodigo(canvas: HTMLCanvasElement) {
  await cargarLector()
  if (!lector) return null
  const imagen = canvas.getContext('2d', { willReadFrequently: true })?.getImageData(0, 0, canvas.width, canvas.height)
  if (!imagen) return null
  const codigos = await lector(imagen, {
    formats: ['PDF417', 'QRCode'],
    tryHarder: true,
    tryRotate: true,
    tryInvert: true,
    tryDenoise: true,
    textMode: 'Hex',
    maxNumberOfSymbols: 3,
  })
  for (const codigo of codigos) {
    const candidatos = []
    if (codigo.bytes?.length) candidatos.push(bytesATexto(codigo.bytes))
    candidatos.push(textoCodigo(codigo.text ?? ''))
    for (const texto of candidatos) {
      if (!texto || /^https?:/i.test(texto)) continue
      if (texto.includes('PubDSK_') || texto.includes('<<') || texto.includes('ICCOL') || /\d{6,}/.test(texto)) {
        return texto.slice(0, 2000)
      }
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
}: {
  eventoId: string
  token: string | null
  abierta: boolean
  facing: 'environment' | 'user'
  onFacing: (facing: 'environment' | 'user') => void
  onEntrada: (asistencia: Asistencia) => void
  onEstado: (mensaje: string, error: boolean) => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const eventoRef = useRef(eventoId)
  const tokenRef = useRef(token)
  const entradaRef = useRef(onEntrada)
  const estadoRef = useRef(onEstado)
  const ocupado = useRef(false)
  const pausaHasta = useRef(0)
  const fallos = useRef(0)
  const worker = useRef<Trabajador | null>(null)
  const [mensaje, setMensaje] = useState('Escaneando. Acerca el reverso de la cédula.')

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

    async function lineas(origen: HTMLVideoElement) {
      const tesseract = await cargarTesseract()
      if (!worker.current) {
        worker.current = await tesseract.createWorker('eng')
        await worker.current.setParameters({ tessedit_pageseg_mode: '6' })
      }
      const reconocimiento = await worker.current.recognize(cuadro(origen, 1280))
      const texto = (reconocimiento.data.text ?? '').trim()
      return texto ? texto.slice(0, 2000) : null
    }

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

    async function ciclo() {
      if (!activo || ocupado.current || !stream || Date.now() < pausaHasta.current || !video?.videoWidth) return
      ocupado.current = true
      try {
        const texto = await textoDeCodigo(cuadro(video, 1280))
        if (!activo) return
        if (texto) {
          fallos.current = 0
          await registrar(texto)
          pausaHasta.current = Date.now() + 4000
          return
        }
        fallos.current += 1
        if (fallos.current >= 6) {
          fallos.current = 0
          setMensaje('Escaneando las líneas de la cédula…')
          const leido = await lineas(video)
          if (!activo) return
          if (leido) {
            await registrar(leido)
            pausaHasta.current = Date.now() + 4000
          } else {
            setMensaje('Escaneando. Acerca el reverso de la cédula.')
          }
        }
      } catch (cause) {
        const texto = errorMessage(cause, 'No se pudo leer la cédula')
        if (/ya ingresó/i.test(texto)) {
          setMensaje('Esa persona ya ingresó.')
          pausaHasta.current = Date.now() + 4000
        } else {
          estadoRef.current(texto, true)
          pausaHasta.current = Date.now() + 2000
        }
      } finally {
        ocupado.current = false
      }
    }

    void (async () => {
      try {
        setMensaje('Cargando el lector…')
        await cargarLector()
        if (!activo) return
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } },
          })
        } catch {
          const otra = facing === 'environment' ? 'user' : 'environment'
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: otra, width: { ideal: 1280 }, height: { ideal: 720 } },
          })
        }
        if (!activo) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        if (video) {
          video.srcObject = stream
          await video.play().catch(() => undefined)
        }
        const track = stream.getVideoTracks()[0]
        const capacidades = track.getCapabilities?.() as { focusMode?: string[] }
        if (capacidades?.focusMode?.includes('continuous')) {
          await track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] } as unknown as MediaTrackConstraints).catch(() => undefined)
        }
        setMensaje('Escaneando. Acerca el reverso de la cédula.')
        timer = window.setInterval(() => void ciclo(), 1200)
      } catch (cause) {
        if (activo) estadoRef.current(errorMessage(cause, 'No se pudo abrir la cámara.'), true)
      }
    })()

    return () => {
      activo = false
      window.clearInterval(timer)
      stream?.getTracks().forEach((track) => track.stop())
      if (video) video.srcObject = null
    }
  }, [abierta, eventoId, token, facing])

  if (!abierta) return null

  return (
    <div className="space-y-3 border-t border-neutral-100 pt-4">
      <video ref={videoRef} autoPlay playsInline muted className="aspect-video w-full rounded-xl bg-neutral-950 object-cover" />
      <div className="flex flex-wrap items-center gap-2">
        <CamaraBoton
          activo={facing === 'environment'}
          label="Trasera"
          onClick={() => onFacing('environment')}
          icon={<DeviceMobileCamera size={18} weight="fill" />}
        />
        <CamaraBoton
          activo={facing === 'user'}
          label="Frontal"
          onClick={() => onFacing('user')}
          icon={<Webcam size={18} weight="fill" />}
        />
      </div>
      <p className="text-sm font-semibold text-neutral-700">{mensaje}</p>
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
    <GhostButton type="button" onClick={onClick}>
      <span className="inline-flex items-center gap-2">
        <Stop size={16} weight="fill" />
        Detener
      </span>
    </GhostButton>
  ) : (
    <PrimaryButton type="button" disabled={disabled} onClick={onClick}>
      <span className="inline-flex items-center gap-2">
        <Scan size={16} weight="bold" />
        Escanear
      </span>
    </PrimaryButton>
  )
}

function CamaraBoton({
  activo,
  label,
  icon,
  onClick,
}: {
  activo: boolean
  label: string
  icon: ReactNode
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      onClick={onClick}
      className={
        activo
          ? 'inline-flex items-center gap-2 rounded-full bg-neutral-950 px-3 py-2 text-sm font-bold text-white'
          : 'inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-2 text-sm font-bold text-neutral-700'
      }
    >
      {icon}
      {label}
    </button>
  )
}
