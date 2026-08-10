import { useEffect, useState } from 'react'
import { useMemo } from 'react'
import { Chess } from 'chess.js'
import { Chessboard } from 'react-chessboard'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import Modal from '../components/ui/Modal'
import StatusPill from '../components/ui/StatusPill'
import Toast from '../components/ui/Toast'
import { createAnalysisJob, fetchGames, importGameForAnalysis, pollAnalysisJob } from '../services/api'

const initialAnalysisForm = {
  pgn: '',
  lichessUrl: '',
  color: 'white',
}

const MESSAGE_MAP = {
  lichessoauthfail: {
    title: 'Lichess OAuth Failed',
    message: 'Unable to authenticate with Lichess. Please try again later',
    type: 'error',
  },
  importfail: {
    title: 'Lichess Game Import Failed',
    message: 'Unable to import games from Lichess. Please try again later',
    type: 'error',
  },
  importsuccess: {
    title: 'Lichess Game Import Successful',
    message: 'Your Lichess games have been imported. Open to analyze them now.',
    type: 'success',
  },
  lichesscancel: {
    title: 'Lichess OAuth Cancelled',
    message: 'Lichess authentication was cancelled. No games were imported.',
    type: 'warning',
  },
  chesscomsuccess: {
    title: 'Chess.com Import Successful',
    message: 'Your Chess.com game has been imported. Open to analyze it now.',
    type: 'success',
  }

}

function formatDate(value) {
  if (!value) {
    return 'Date Unknown'
  }
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function ColorBadge({ color }) {
  const label = color ? 'White' : 'Black'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${
        color
          ? 'border-slate-300/40 bg-slate-200/15 text-slate-100'
          : 'border-slate-500/40 bg-slate-800/40 text-slate-300'
      }`}
    >
      <span
        className={`h-2.5 w-2.5 rounded-full border ${
          color
            ? 'border-slate-200 bg-white'
            : 'border-slate-500 bg-slate-900'
        }`}
      />
      {label}
    </span>
  )
}

function formatTimeControl(value) {
  if (value == null || value === '') {
    return 'Unknown'
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    if (value % 60 === 0) {
      return `${value / 60}+0`
    }

    return `${value}s`
  }

  const text = String(value).trim()
  const match = text.match(/^(\d+)\+(\d+)$/)

  if (!match) {
    return text
  }

  const baseSeconds = Number(match[1])
  const increment = Number(match[2])

  if (!Number.isFinite(baseSeconds) || !Number.isFinite(increment)) {
    return text
  }

  const baseDisplay = baseSeconds % 60 === 0 ? baseSeconds / 60 : baseSeconds
  return (increment == 0) ? `${baseDisplay} minute(s)` : `${baseDisplay} minutes(s) + ${increment} seconds increment`
}

function TimeControlBadge({ timeControl }) {
  return (
    <span className="inline-flex items-center rounded-full border border-ocean-400/35 bg-ocean-500/15 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-ocean-200">
      TC {formatTimeControl(timeControl)}
    </span>
  )
}

  function GamePreviewBoard({ game }) {
    const color = (game?.color) ? 'white' : 'black' 
    const finalPosition = useMemo(() => {
      const fallbackPosition = 'start'
      const fenFromGame = game?.positions?.[game.positions.length - 1] ?? null
      if (fenFromGame) {
        return fenFromGame
      }

      if (!game?.moves) {
        return fallbackPosition
      }

      const chess = new Chess()

      try {
        game.moves.map((m) => {
          const result = chess.move(m);
          if (result === null){
            console.error(`Invalid move ${m}`) 
          }
        })
        return chess.fen()
      } catch {
        return fallbackPosition
      }
    }, [game])

    return (
      <div className="mx-auto w-fit rounded-lg border border-white/10 bg-white/[0.03] p-2">
        <Chessboard
          id={`dashboard-last-position-${game.id}`}
          boardOrientation={color}
          position={finalPosition}
          boardWidth={160}
          arePiecesDraggable={false}
        />
      </div>
    )
  }

export default function DashboardPage() {
  const navigate = useNavigate()
  const [games, setGames] = useState([])
  const [sortBy, setSortBy] = useState('date-desc')
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [analysisForm, setAnalysisForm] = useState(initialAnalysisForm)
  const [analysisError, setAnalysisError] = useState('')
  const [analysisJobId, setAnalysisJobId] = useState('')
  const [analysisProgress, setAnalysisProgress] = useState(0)
  const [isSubmittingAnalysis, setIsSubmittingAnalysis] = useState(false)
  const location = useLocation()

  const isAnalyzing = Boolean(analysisJobId)

  const dashboardMessage = useMemo(() => {
    const params = new URLSearchParams(location.search)
    const messageKey = params.get('message')
    if (!messageKey) {
      return null
    }

    return MESSAGE_MAP[messageKey] ?? null
  }, [location.search])

  const sortOptions = [
    { key: 'date-desc', label: 'Newest' },
    { key: 'date-asc', label: 'Oldest' },
    { key: 'opponent-asc', label: 'Opponent A-Z' },
    { key: 'opponent-desc', label: 'Opponent Z-A' },
  ]
  
  const filteredGames = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    if (!query) return games

    return games.filter((game) => {
      const searchable = [
        game.opponent_name || 'Unknown Opponent',
        game.result,
        formatDate(game.date),
        game.color ? 'white' : 'black',
        formatTimeControl(game.time_control),
      ]
        .join(' ')
        .toLowerCase()

      return searchable.includes(query)
    })
  }, [games, searchQuery])

  const sortedGames = useMemo(() => {
    const list = [...filteredGames]

    switch (sortBy) {
      case 'date-asc':
        return list.sort((a, b) => new Date(a.date) - new Date(b.date))
      case 'date-desc':
        return list.sort((a, b) => new Date(b.date) - new Date(a.date))
      case 'opponent-asc':
        return list.sort((a, b) =>
          (a.opponent_name || '').localeCompare(b.opponent_name || '')
        )
      case 'opponent-desc':
        return list.sort((a, b) =>
          (b.opponent_name || '').localeCompare(a.opponent_name || '')
        )
      default:
        return list
    }
  }, [filteredGames, sortBy])

  useEffect(() => {
    let active = true

    const loadGames = async () => {
      setLoading(true)
      setError('')

      try {
        const list = await fetchGames()

        if (active) {
          setGames(list)
        }
      } catch {
        if (active) {
          setError('Unable to load games. Please try again.')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadGames()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!analysisJobId) {
      return undefined
    }

    let active = true
    let timerId = null

    const poll = async () => {
      try {
        const result = await pollAnalysisJob(analysisJobId)

        if (!active) {
          return
        }

        if (typeof result.progress === 'number') {
          setAnalysisProgress(result.progress)
        }

        if (result.status === 'completed') {
          const completedGameId = result.gameId ?? result.game?.id

          if (!completedGameId) {
            setIsSubmittingAnalysis(false)
            setAnalysisJobId('')
            setAnalysisError('Analysis completed but no game id was returned.')
            return
          }

          setIsSubmittingAnalysis(false)
          setAnalysisJobId('')
          setAnalysisForm(initialAnalysisForm)
          setIsModalOpen(false)
          navigate(`/analysis/${completedGameId}`)
          return
        }

        if (result.status === 'failed') {
          setIsSubmittingAnalysis(false)
          setAnalysisJobId('')
          setAnalysisError(result.message || 'Analysis failed. Please try again.')
          return
        }

        timerId = window.setTimeout(poll, 1500)
      } catch {
        if (!active) {
          return
        }

        setIsSubmittingAnalysis(false)
        setAnalysisJobId('')
        setAnalysisError('Analysis polling failed. Please retry.')
      }
    }

    poll()

    return () => {
      active = false

      if (timerId) {
        window.clearTimeout(timerId)
      }
    }
  }, [analysisJobId, navigate])

  const handleOpenModal = () => {
    setAnalysisError('')
    setAnalysisProgress(0)
    setAnalysisForm(initialAnalysisForm)
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    if (isAnalyzing) {
      return
    }

    setIsModalOpen(false)
    setAnalysisError('')
    setAnalysisForm(initialAnalysisForm)
  }

  const updateAnalysisField = (event) => {
    const { name, value } = event.target
    setAnalysisForm((current) => ({
      ...current,
      [name]: value,
    }))
    setAnalysisError('')
  }

  const handleAnalyseSubmit = async (event) => {
    event.preventDefault()

    const pgn = analysisForm.pgn.trim()
    const lichessUrl = analysisForm.lichessUrl.trim()
    const color = +(analysisForm.color == "white")

    if (!pgn && !lichessUrl) {
      setAnalysisError('Paste a PGN or provide a Lichess URL.')
      return
    } else if (lichessUrl && !/^https?:\/\/lichess\.org\/[a-zA-Z0-9]+/.test(lichessUrl)) {
      setAnalysisError('Please provide a valid Lichess game URL.')
      return
    } else if (pgn && pgn.split(' ').length < 4) {
      setAnalysisError('Please provide a valid PGN with at least a few moves.')
      return
    } else if (pgn && lichessUrl) {
      setAnalysisError('Please provide either a PGN or a Lichess URL, not both.')
      return
    }

    setAnalysisError('')
    setIsSubmittingAnalysis(true)
    setAnalysisProgress(0)

    try {
      let result;
      if (lichessUrl) {
        result = await importGameForAnalysis({ lichessUrl, color }, 'url')
      } else {
        result = await importGameForAnalysis({ pgn, color }, 'pgn')
      }

      setTimeout(() =>  window.location.href = `/analysis/${result}`, 500)
     
    } catch (er) {
      console.error(er)
      setIsSubmittingAnalysis(false)
      setAnalysisProgress(0)
      setAnalysisError('Unable to start analysis. Please try again.')
    }
  }

  return (
    <div className="space-y-8">
      <section className="panel p-6 md:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">Your Dashboard</h1>
            <p className="mt-2 text-slate-300">
              Track recent matches and dive into move-by-move strategic analysis.
            </p>
          </div>

          <Button variant="secondary" className="w-full md:w-auto" onClick={handleOpenModal}>
            Analyze New Game
          </Button>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="section-title text-2xl">Recent Games</h2>
        </div>
        <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 shadow-deep lg:flex-row lg:items-center lg:gap-4">
          <div className="flex flex-wrap gap-2 lg:flex-none">
            {sortOptions.map((option) => (
              <Button
                key={option.key}
                variant={sortBy === option.key ? 'secondary' : 'ghost'}
                onClick={() => setSortBy(option.key)}
              >
                {option.label}
              </Button>
            ))}
          </div>

          <div className="flex-1 lg:flex lg:justify-end">
            <label className="relative block w-full lg:max-w-md">
              <span className="sr-only">Search games</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search opponent, result, color, or time control"
                className="w-full rounded-full border border-white/12 bg-night-950/70 py-2.5 pl-10 pr-4 text-sm text-white shadow-inner shadow-black/20 outline-none transition placeholder:text-slate-500 focus:border-ocean-400 focus:ring-2 focus:ring-ocean-500/30"
              />
            </label>
          </div>
        </div>
        {loading ? (
          <Card className="p-6">
            <p className="text-slate-300">Loading games...</p>
          </Card>
        ) : null}

        {error ? (
          <Card className="border-rose-400/40 bg-rose-500/10 p-6">
            <p className="text-rose-200">{error}</p>
          </Card>
        ) : null}

        {!loading && !error ? (
          <div className="grid gap-4">
            {sortedGames.map((game) => (
              <Card
                key={game.public_id}
                  className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between"
              >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
                    <GamePreviewBoard game={game} />

                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-lg font-semibold text-white">
                          vs {game.opponent_name || 'Unknown Opponent'}
                        </p>
                        <StatusPill result={game.result} />
                        <ColorBadge color={game.color} />
                        <TimeControlBadge timeControl={game.time_control} />
                      </div>
                      <p className="text-sm text-slate-300">
                        {formatDate(game.date)}
                      </p>
                  </div>
                </div>

                <Button as={Link} to={`/analysis/${game.public_id}`} className="md:min-w-36">
                   {game.analysed ? "Open Analysis" : "Analyse Game"}
                </Button>
              </Card>
            ))}
          </div>
        ) : null}
      </section>

      {dashboardMessage ? (
        <Toast title={dashboardMessage.title} message={dashboardMessage.message} type={dashboardMessage.type} />
       ) : null}
      
      <Modal
        isOpen={isModalOpen}
        title="Analyze New Game"
        onClose={handleCloseModal}
        disableClose={isAnalyzing}
      >
        <form className="space-y-4" onSubmit={handleAnalyseSubmit}>
          <div className="space-y-2">
            <label htmlFor="pgn" className="text-sm font-semibold text-slate-200">
              Paste PGN
            </label>
            <textarea
              id="pgn"
              name="pgn"
              value={analysisForm.pgn}
              onChange={updateAnalysisField}
              rows={7}
              placeholder="1. e4 e5 2. Nf3 Nc6 ..."
              className="w-full rounded-lg border border-white/15 bg-night-900/60 px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-ocean-400 focus:outline-none focus:ring-2 focus:ring-ocean-500/40"
              disabled={isAnalyzing}
            />
          </div>

          <p className="text-center text-xs uppercase tracking-[0.2em] text-slate-400">or</p>

          <div className="space-y-2">
            <label htmlFor="lichessUrl" className="text-sm font-semibold text-slate-200">
              Lichess URL
            </label>
            <input
              id="lichessUrl"
              name="lichessUrl"
              type="url"
              value={analysisForm.lichessUrl}
              onChange={updateAnalysisField}
              placeholder="https://lichess.org/xxxxxxxx"
              className="w-full rounded-lg border border-white/15 bg-night-900/60 px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-ocean-400 focus:outline-none focus:ring-2 focus:ring-ocean-500/40"
              disabled={isAnalyzing}
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-200">Your side</p>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-1">
              <button
                type="button"
                onClick={() =>
                  setAnalysisForm((current) => ({
                    ...current,
                    color: 'white',
                  }))
                }
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  analysisForm.color === 'white'
                    ? 'bg-ocean-500/25 text-ocean-100 ring-1 ring-ocean-300/40'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
                disabled={isAnalyzing}
              >
                White
              </button>
              <button
                type="button"
                onClick={() =>
                  setAnalysisForm((current) => ({
                    ...current,
                    color: 'black',
                  }))
                }
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  analysisForm.color === 'black'
                    ? 'bg-slate-100 text-slate-950 ring-1 ring-slate-200/60'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
                disabled={isAnalyzing}
              >
                Black
              </button>
            </div>
          </div>

          {analysisError ? (
            <p className="rounded-md border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
              {analysisError}
            </p>
          ) : null}

          {isSubmittingAnalysis ? (
            <div className="space-y-2">
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-ocean-500 to-ocean-300 transition-all"
                  style={{ width: `${analysisProgress}%` }}
                />
              </div>
              <p className="text-xs text-slate-300">Analyzing game... {analysisProgress}%</p>
            </div>
          ) : null}

          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              type="button"
              onClick={handleCloseModal}
              disabled={isAnalyzing}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isAnalyzing}>
              Analyze
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}