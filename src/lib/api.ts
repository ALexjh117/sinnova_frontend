const BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:3333'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type ApiInit = RequestInit & {
  token?: string | null
}

export async function api<T>(path: string, init: ApiInit = {}): Promise<T> {
  const headers = new Headers(init.headers)

  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  if (init.token) {
    headers.set('Authorization', `Bearer ${init.token}`)
  }

  let response: Response

  try {
    response = await fetch(`${BASE}${path}`, { ...init, headers })
  } catch {
    throw new ApiError(0, 'No hay conexión con el servidor')
  }

  if (!response.ok) {
    throw await toError(response)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}

async function toError(response: Response) {
  const body = (await response.json().catch(() => null)) as {
    message?: string
    errors?: { message?: string }[]
  } | null

  const validation = body?.errors?.find((item) => item.message)?.message
  const message = validation || body?.message || 'No se pudo completar la solicitud'

  return new ApiError(response.status, message)
}

type Paged<T> = {
  data: T[]
  metadata: { lastPage: number }
}

export async function collectPages<T>(path: string, token?: string | null) {
  const items: T[] = []
  let page = 1
  let lastPage = 1

  while (page <= lastPage) {
    const joiner = path.includes('?') ? '&' : '?'
    const body = await api<Paged<T>>(`${path}${joiner}page=${page}&perPage=100`, { token })
    items.push(...body.data)
    lastPage = body.metadata.lastPage || 1
    page += 1
  }

  return items
}

export function errorMessage(cause: unknown, fallback: string) {
  return cause instanceof Error ? cause.message : fallback
}

export async function downloadFile(path: string, filename: string) {
  let response: Response

  try {
    response = await fetch(`${BASE}${path}`)
  } catch {
    throw new ApiError(0, 'No hay conexión con el servidor')
  }

  if (!response.ok) {
    throw await toError(response)
  }

  const blob = await response.blob()
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
