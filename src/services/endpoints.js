const baseUrl = import.meta.env.VITE_BACKEND_IP || 'http://localhost:8000'

export const API_ENDPOINTS = {
  auth: {
    login: `${baseUrl}/api/auth/login/`,
    register: `${baseUrl}/api/auth/register/`,
    refresh: `${baseUrl}/api/auth/token/refresh/`,
  },
  user: {
    profile: `${baseUrl}/api/profile/`,
    setLichessSession: `${baseUrl}/api/import/lichess/set_session`,
    linkLichess: `${baseUrl}/api/import/lichess/login/`,
    linkChessCom: `${baseUrl}/api/import/chesscom/import/`    ,
  },
  games: {
    list: `${baseUrl}/api/games/`,
    byId: (gameId) => `${baseUrl}/api/game/${gameId}/`,
    lichessUrlSubmit: `${baseUrl}/api/import/lichess/url/`,
    pgnSubmit: `${baseUrl}/api/import/pgn/`,
    analyze: `${baseUrl}/api/analysis/`,
    analysisStatus: (jobId) => `${baseUrl}/api/analysis/status/${jobId}/`,
    fetchCachedEvals: `${baseUrl}/api/analysis/cached_evals/`
  },

}