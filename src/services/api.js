import http from './http'
import { API_ENDPOINTS } from './endpoints'

function normalizeGamesPayload(payload) {
  if (Array.isArray(payload)) {
    return payload
  }

  if (Array.isArray(payload?.games)) {
    return payload.games
  }

  if (Array.isArray(payload?.data)) {
    return payload.data
  }

  return []
}

function normalizeGamePayload(payload) {
  return payload?.game ?? payload?.data ?? payload
}

function normalizeJobCreationPayload(payload) {
  const job = payload?.job ?? payload?.analysis ?? payload
  const jobId = job?.jobId ?? job?.id ?? job?.task_id ?? null

  if (!jobId) {
    throw new Error('Missing job id in analysis creation response')
  }

  return {
    ...job,
    jobId,
  }
}

function normalizeJobStatusPayload(payload) {
  const job = payload?.job ?? payload?.analysis ?? payload

  return {
    ...job,
    status: typeof job?.status === 'string' ? job.status.toLowerCase() : job?.status,
    progress: job?.meta?.progress ?? 0,
    gameId: job?.gameId ?? job?.game?.id ?? null,
  }
}

export async function fetchGames() {
  const response = await http.get(API_ENDPOINTS.games.list)
  return normalizeGamesPayload(response.data)
}

export async function fetchGameById(gameId) {
  const response = await http.get(API_ENDPOINTS.games.byId(gameId))
  return normalizeGamePayload(response.data)
}

export async function createAnalysisJob(payload)  {
    const analysisResponse = await http.post(API_ENDPOINTS.games.analyze, payload)
    return normalizeJobCreationPayload(analysisResponse.data)
}

export async function importGameForAnalysis(payload, mode='url') {
  let endpoint;
  switch (mode) {
    case 'url':
      endpoint = API_ENDPOINTS.games.lichessUrlSubmit
      break
    case 'pgn':
      endpoint = API_ENDPOINTS.games.pgnSubmit
      break
    default:
      throw new Error('Invalid analysis mode')
  }

  if (!endpoint) {
    throw new Error('Invalid analysis payload')
  }

  const response = await http.post(endpoint, payload)
  let ids = response.data?.ids ?? response.data?.id ?? response.data?.gameId ?? null
  if (!ids) {
    throw new Error('Failed to create analysis job')
  }

  if (!Array.isArray(ids)) {
    ids = [ids]
  }
  return ids[0]
}

export async function pollAnalysisJob(jobId) {
  const response = await http.get(API_ENDPOINTS.games.analysisStatus(jobId))
  return normalizeJobStatusPayload(response.data)
}

export async function fetchCachedPositions(payload){
  const response = await http.post(API_ENDPOINTS.games.fetchCachedEvals, payload)
  return response.data
}
