import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from '@/lib/api'
import type { Account } from '@/types/account'

const LOCAL = 'sinova.token'
const SESSION = 'sinova.token.session'

type SessionValue = {
  user: Account | null
  token: string | null
  ready: boolean
  login: (usuario: string, password: string, remember: boolean) => Promise<void>
  logout: () => Promise<void>
}

const SessionContext = createContext<SessionValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Account | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem(LOCAL) ?? sessionStorage.getItem(SESSION)

    if (!stored) {
      setReady(true)
      return
    }

    setToken(stored)

    api<{ data: Account }>('/api/v1/account/profile', { token: stored })
      .then((body) => setUser(body.data))
      .catch(() => {
        localStorage.removeItem(LOCAL)
        sessionStorage.removeItem(SESSION)
        setToken(null)
      })
      .finally(() => setReady(true))
  }, [])

  const value = useMemo<SessionValue>(
    () => ({
      user,
      token,
      ready,
      async login(usuario, password, remember) {
        const body = await api<{ data: { user: Account; token: string } }>('/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify({ usuario, password }),
        })

        localStorage.removeItem(LOCAL)
        sessionStorage.removeItem(SESSION)
        const store = remember ? localStorage : sessionStorage
        store.setItem(remember ? LOCAL : SESSION, body.data.token)
        setToken(body.data.token)
        setUser(body.data.user)
      },
      async logout() {
        if (token) {
          await api('/api/v1/account/logout', { method: 'POST', token }).catch(() => undefined)
        }

        localStorage.removeItem(LOCAL)
        sessionStorage.removeItem(SESSION)
        setToken(null)
        setUser(null)
      },
    }),
    [ready, token, user],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession() {
  const value = useContext(SessionContext)

  if (!value) {
    throw new Error('useSession debe usarse dentro de SessionProvider')
  }

  return value
}
