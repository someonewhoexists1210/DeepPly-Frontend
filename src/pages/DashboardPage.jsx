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
      className={`inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-300`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          color
            ? 'bg-zinc-100'
            : 'bg-zinc-950 ring-1 ring-zinc-600'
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
    <span className="inline-flex items-center rounded-full border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinx-400">
      {formatTimeControl(timeControl)}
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
      <div className="mx-auto w-fit rounded-md border border-zinc-800 bg-zinc-950 p-1.5">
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
    <div className="space-y-6">
      <div>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-zinc-800 pb-5">
          <div>
            <h1 className="text-2xl font-semibold text-white">Games</h1>
            <p className="mt-1 text-sm text-zinx-400">
              Look at your recent matches.
            </p>
          </div>

          <Button className="w-full md:w-auto" onClick={handleOpenModal}>
            Analyze New Game
          </Button>
        </div>
      </div>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:justify-between lg:items-center lg:gap-4">
          <div className="flex flex-wrap gap-2 lg:flex-none">
            {sortOptions.map((option) => (
              <Button
                key={option.key}
                className='flex flex-wrap gap-1 rounded-md border border-zinc-800 bg-zinc-900 p-1'
                onClick={() => setSortBy(option.key)}
              >
                {option.label}
              </Button>
            ))}
          </div>

          <label className="relative block w-full lg:max-w-xs">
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
              className="w-full rounded-md border border-zinc-700 bg-zinx-950 py02 pl-9 pr-3 text-sm text-white placeholder:text-zinc-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
            />
          </label>
        </div>
        {loading ? (
          <p className="py-8 text-center text-sm text-zinc-500">Loading games...</p>
        ) : null}

        {error ? (
          <Card className="border-rose-900 bg-rose-950 p-6">
            <p className="text-sm text-rose-300">{error}</p>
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
                        <p className="font-medium text-white">
                          vs {game.opponent_name || 'Unknown Opponent'}
                        </p>
                        <StatusPill result={game.result} />
                        <ColorBadge color={game.color} />
                        <TimeControlBadge timeControl={game.time_control} />
                      </div>
                      <p className="text-xs text-zinc-500">
                        {formatDate(game.date)}
                      </p>
                  </div>
                </div>

                <Button as={Link} to={`/analysis/${game.public_id}`} className="lg:min-w-32" variant={game.analysed ? 'secondary':'primary'}>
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
            <label htmlFor="pgn" className="block text-sm font-medium text-zinc-300">
              Paste PGN
            </label>
            <textarea
              id="pgn"
              name="pgn"
              value={analysisForm.pgn}
              onChange={updateAnalysisField}
              rows={7}
              placeholder="1. e4 e5 2. Nf3 Nc6 ..."
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white placeholder:text-slate-400 font-mono focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              disabled={isAnalyzing}
            />
          </div>

          <div className='flex items-center gap-3'>
            <span className='h-px flex-1 bg-zinc-800' /><span className='text-xs text-zinc-500'>or</span><span className='h-px flex-1 bg-zinc-800' />
          </div>

          <div className="space-y-2">
            <label htmlFor="lichessUrl" className="block text-sm font-medium text-zinc-300">
              Lichess URL
            </label>
            <input
              id="lichessUrl"
              name="lichessUrl"
              type="url"
              value={analysisForm.lichessUrl}
              onChange={updateAnalysisField}
              placeholder="https://lichess.org/xxxxxxxx"
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              disabled={isAnalyzing}
            />
          </div>

          <div className="space-y-2">
            <p className="block text-sm font-medium text-zinc-300">Your side</p>
            <div className="grid grid-cols-2 gap-1 rounded-md border border-zinc-800 bg-zinc-950 p-1">
              <button
                type="button"
                onClick={() =>
                  setAnalysisForm((current) => ({
                    ...current,
                    color: 'white',
                  }))
                }
                className={`rounded px-3 py-2 text-sm font-medium transition ${
                  analysisForm.color === 'white'
                    ? 'bg-zinc-100 text-zinc-900 ring-1 ring-ocean-300/40'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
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
                    ? 'bg-zinc-800 text-zinc-100 ring-1 ring-inset ring-zinc-600'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                }`}
                disabled={isAnalyzing}
              >
                Black
              </button>
            </div>
          </div>

          {analysisError ? (
            <p className="rounded-md border border-rose-900 bg-rose-950 px-3 py-2 text-sm text-rose-300">
              {analysisError}
            </p>
          ) : null}

          {isSubmittingAnalysis ? (
            <div className="space-y-2">
              <p className="text-xs text-slate-300">Starting analysis...</p>
            </div>
          ) : null}

          <div className="flex justify-end gap-2 border-t boerder-zinc-800 pt-4">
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