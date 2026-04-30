const AUTH_KEY = 'deepply_auth_session'

export function emitAuthChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('auth-changed'))
  }
}

export function getSession() {
  if (typeof window === 'undefined') {
    return null
  }

  const value = window.localStorage.getItem(AUTH_KEY)

  if (!value) {
    return null
  }

  try {
    return JSON.parse(value)
  } catch {
    window.localStorage.removeItem(AUTH_KEY)
    return null
  }
}

export function setSession(session) {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(AUTH_KEY, JSON.stringify(session))
}

export function clearSession() {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.removeItem(AUTH_KEY)
}

function decodeJwtPayload(token) {
  try {
    const payload = token.split('.')[1]

    if (!payload) {
      return null
    }

    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=')
    return JSON.parse(window.atob(padded))
  } catch {
    return null
  }
}

export function isTokenExpired(token) {
  if (!token) {
    return true
  }

  const payload = decodeJwtPayload(token)

  if (!payload?.exp) {
    return false
  }

  const now = Math.floor(Date.now() / 1000)
  return now >= payload.exp
}

export function hasValidToken(session) {
  if (!session?.accessToken) {
    return false
  }

  return !isTokenExpired(session.accessToken)
}

