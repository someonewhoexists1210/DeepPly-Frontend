import http from './http'
import { API_ENDPOINTS } from './endpoints'
import {
  clearSession,
  emitAuthChanged,
  getSession,
  hasValidToken,
  setSession,
} from './session'

function extractUserPayload(payload) {
  return payload?.user ?? payload?.profile ?? payload
}

function normalizeAuthPayload(payload, fallbackUsername) {
  const source = payload?.session ?? payload?.auth ?? payload
  const accessToken =
    source?.accessToken ?? source?.access ?? source?.tokens?.accessToken ?? null
  const refreshToken =
    source?.refreshToken ?? source?.refresh ?? null
  const userPayload = extractUserPayload(source)
  const username = userPayload?.username ?? fallbackUsername

  if (!accessToken) {
    throw new Error('Missing access token in authentication response')
  }

  if (!username) {
    throw new Error('Missing username in authentication response')
  }

  return {
    accessToken,
    refreshToken,
    user: {
      username,
      date_joined: userPayload?.date_joined ?? null,
      lichessUsername: userPayload?.lichessUsername ?? null,
      chessComUsername: userPayload?.chessComUsername ?? null,
    },
  }
}

function mergeUser(currentUser, payload) {
  const nextUser = extractUserPayload(payload)

  return {
    ...currentUser,
    ...(nextUser ?? {}),
    username: nextUser?.username ?? currentUser.username,
    date_joined: nextUser?.date_joined ?? currentUser.date_joined ?? null,
    lichessUsername: nextUser?.lichessUsername ?? currentUser.lichessUsername ?? null,
    chessComUsername: nextUser?.chessComUsername ?? currentUser.chessComUsername ?? null,
  }
}

export function getAuthSession() {
  const session = getSession()

  if (!hasValidToken(session)) {
    clearSession()
    return null
  }

  return session
}

export async function loginWithPassword({ username, password }) {
  const normalizedUsername = username.trim()

  if (!normalizedUsername || password.length < 6) {
    throw new Error('Invalid credentials')
  }

  const response = await http.post(API_ENDPOINTS.auth.login, {
    username: normalizedUsername,
    password: password,
  })

  const session = normalizeAuthPayload(response.data, normalizedUsername)
  setSession(session)
  emitAuthChanged()
  return session
}

export async function registerUser({ username, email, password }) {
  const response = await http.post(API_ENDPOINTS.auth.register, {
    username: username.trim(),
    email: email.trim(),
    password,
  })
  if (response.status !== 201) {
    throw new Error('Registration failed')
  }
  const session = normalizeAuthPayload(response.data, username.trim())
  setSession(session)
  emitAuthChanged()
  return session
}

export async function refreshAccessToken(refreshTokenValue, tries = 0) {
  if (!refreshTokenValue) {
    throw new Error('Missing refresh token')
  }

  try {
    const response = await http.post(
      API_ENDPOINTS.auth.refresh,
      { refresh: refreshTokenValue },
      { skipAuthRefresh: true },
    )
    const accessToken =
      response?.data?.access ?? response?.data?.accessToken ?? null

    if (!accessToken) {
      throw new Error('Missing access token in refresh response')
    }

    return accessToken
  } catch (error) {
    if (tries < 2) {
      return refreshAccessToken(refreshTokenValue, tries + 1)
    }

    throw error
  }
}

export async function fetchUserProfile() {
  const current = getAuthSession()

  if (!current) {
    throw new Error('Not authenticated')
  }

  const response = await http.get(API_ENDPOINTS.user.profile)
  const session = {
    ...current,
    user: mergeUser(current.user, response.data),
  }

  setSession(session)
  emitAuthChanged()
  return session.user
}

export async function updateUsername(nextUsername) {
  const normalized = nextUsername.trim()

  if (!normalized) {
    throw new Error('Username is required')
  }

  const current = getAuthSession()

  if (!current) {
    throw new Error('Not authenticated')
  }

  const response = await http.patch(API_ENDPOINTS.user.profile, { username: normalized })
  const session = {
    ...current,
    user: mergeUser(current.user, response.data),
  }

  setSession(session)
  emitAuthChanged()
  return session.user
}

export async function connectLichess() {
  const response = await http.get(API_ENDPOINTS.user.setLichessSession)
  if (response.status !== 200 || response.data?.state === null) {
    throw new Error('Failed to initiate Lichess authentication')
  }

  window.location = API_ENDPOINTS.user.linkLichess + `?state=${response.data.state}`
}

export async function connectChessCom(chessComUsername) {
  const normalized = chessComUsername.trim()

  if (!normalized) {
    throw new Error('Chess.com username is required')
  }

  const current = getAuthSession()

  if (!current) {
    throw new Error('Not authenticated')
  }

  const response = await http.post(API_ENDPOINTS.user.linkChessCom, {
    username: normalized,
    months: 4
  })
  const session = {
    ...current,
    user: mergeUser(current.user, response.data),
  }

  setSession(session)
  emitAuthChanged()
  window.location = '/dashboard?message=chesscomsuccess'
  return session.user
}

export function logout() {
  clearSession()
  emitAuthChanged()
}