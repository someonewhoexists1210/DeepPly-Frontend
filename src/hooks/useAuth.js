import { useEffect, useMemo, useState } from 'react'
import { getAuthSession } from '../services/auth'

export default function useAuth() {
  const [session, setSession] = useState(getAuthSession())

  useEffect(() => {
    const syncSession = () => setSession(getAuthSession())

    window.addEventListener('storage', syncSession)
    window.addEventListener('auth-changed', syncSession)

    return () => {
      window.removeEventListener('storage', syncSession)
      window.removeEventListener('auth-changed', syncSession)
    }
  }, [])

  return useMemo(
    () => ({
      session,
      isAuthed: Boolean(session?.accessToken && session?.user?.username),
      user: session?.user ?? null,
      username: session?.user?.username ?? '',
    }),
    [session],
  )
}