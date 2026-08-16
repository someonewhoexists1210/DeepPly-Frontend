import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import AnalysisBoard from '../components/chess/AnalysisBoard'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import StatusPill from '../components/ui/StatusPill'
import { createAnalysisJob, fetchGameById, pollAnalysisJob, fetchCachedPositions } from '../services/api'
import { useGameAnalysis } from '../hooks/useStockfish'
import { Chess } from "chess.js"

function formatDate(value) {
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export default function AnalysisPage() {
  const { gameId } = useParams()
  const [game, setGame] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isRunningAnalysis, setIsRunningAnalysis] = useState(false)
  const [analysisProgress, setAnalysisProgress] = useState(0)
  const [moveIndex, setMoveIndex] = useState(0)
  const [moveCount, setMoveCount] = useState(0)
  const [depth, setDepth] = useState(16)
  const [multiPV, setMultiPV] = useState(2)
  const { results, progress, total, isRunning, isReady, start, cancel } = useGameAnalysis({
    moves: game?.moves || [],
    depth,
    multiPV,
  })

  useEffect(() => {
    return () => {
      cancel()
    }
  }, [cancel])

  const serializeMoves = (mvs) => {
    const chess = new Chess()
    return mvs.map((mv, index) => {
      var fen = chess.fen()
      chess.move(mv)
      return {
        index,
        move: mv,
        fen,
        variations: []
      }
    })
  }

  const isAnalyzed = (value) =>
    value?.analysed === true ||
    value?.analyzed === true ||
    String(value?.analysis_status || value?.status || '').toLowerCase() === 'completed'

  const startAnalysisPipeline = async ({ targetGameId, movesToAnalyze, activeRef }) => {
    setIsRunningAnalysis(true)
    setAnalysisProgress(0)

    const serializedMoves = serializeMoves(movesToAnalyze)
    const cachedEvalsResponse = await fetchCachedPositions({moves: serializedMoves })
    
    const filteredMovesToAnalyze = cachedEvalsResponse.filter((position) => {
      if (position?.variations?.length > 0) {
        return false
      }
      return true
    })

    var cachedCount = serializedMoves.length - filteredMovesToAnalyze.length
    setAnalysisProgress(10)

    const stockfishEvaluation = await start(filteredMovesToAnalyze, setAnalysisProgress)

    const mergedMoves = serializedMoves.map(serializedMove => {
      const cached = cachedEvalsResponse.find(sfMove => sfMove.index === serializedMove.index)
      return cached || stockfishEvaluation.find(sfMove => sfMove.index === serializedMove.index) || serializedMove
    })

    const job = await createAnalysisJob({ gameId: targetGameId, positions: mergedMoves, depth: depth})
    const jobId = job?.jobId

    if (!jobId) {
      throw new Error('Missing job id for analysis')
    }

    while (activeRef.active) {
      const result = await pollAnalysisJob(jobId)

      if (!activeRef.active) {
        return
      }

      if (typeof result.progress === 'number') {
        setAnalysisProgress(60 + result.progress)
      }

      if (result.status === 'success') {
        const completedGameId = result.gameId ?? targetGameId
        const analyzedGame = await fetchGameById(completedGameId)

        if (activeRef.active) {
          setGame(analyzedGame)
            setMoveIndex(0)
          setIsRunningAnalysis(false)
          setAnalysisProgress(100)
        }
        return
      }

      if (result.status === 'failed' || result.status === 'invalid task id') {
        throw new Error(result.message || 'Analysis failed')
      }
      

      await new Promise((resolve) => {
        window.setTimeout(resolve, 1500)
      })
    }
  }

  useEffect(() => {
    const activeRef = { active: true }

    const loadGame = async () => {
      setLoading(true)
      setError('')
      setIsRunningAnalysis(false)
      setAnalysisProgress(0)

      try {
        const response = await fetchGameById(gameId)

        if (!activeRef.active) {
          return
        }

        if (isAnalyzed(response)) {
          setGame(response)
          setMoveIndex(0)
          return
        }

        await startAnalysisPipeline({
          targetGameId: response?.id ?? gameId,
          movesToAnalyze: response?.moves || [],
          activeRef,
        })
      } catch {
        if (activeRef.active) {
          setError('Unable to load game analysis.')
          setIsRunningAnalysis(false)
        }
      } finally {
        if (activeRef.active) {
          setLoading(false)
        }
      }
    }

    loadGame()

    return () => {
      activeRef.active = false
    }
  }, [gameId])

  const moves = useMemo(() => {
    if (!game?.moves) {
      return []
    }

    return game.moves
  }, [game])

  useEffect(() => {
    setMoveCount(moves.length)
    setMoveIndex((current) => Math.min(Math.max(current, 0), moves.length))
  }, [moves.length])

  const insightsByPly = useMemo(() => {
    const map = new Map()

    const perPosition = game?.analysis?.explanations_per_position
    if (Array.isArray(perPosition)) {
      perPosition.forEach((obj) => {
        let exp = obj?.explanation ?? null;
        let moveNum = obj?.ply_number ?? null;
        let mistake = obj?.mistake ?? null;
        if (typeof exp !== 'string' || !exp.trim() || !Number.isFinite(moveNum)) {
          return
        }
        map.set(Number(moveNum), { explanation: exp.trim(), mistake })
      })
    }

    return map
  }, [game])

  const insightForMove = (ply) => {
    if (ply <= 0) {
      return null
    }

    return insightsByPly.get(ply - 1) ?? null
  }

  const currentInsight = useMemo(() => insightForMove(moveIndex), [moveIndex, insightsByPly])

  const visibleMoveEntries = useMemo(() => {
    if (moves.length === 0) {
      return []
    }

    const start = moveIndex > 0 ? Math.max(1, moveIndex - 1) : 1
    const end = moves.length
    const entries = []

    for (let ply = start; ply <= end; ply += 1) {
      entries.push({
        ply,
        san: moves[ply - 1],
        hasInsight: Boolean(insightForMove(ply)),
        mistake: insightForMove(ply)?.mistake || null,
      })
    }

    return entries
  }, [moveIndex, moves, insightsByPly])

  if (loading) {
    return (
      <Card>
         <div className="space-y-2">
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-ocean-500 to-ocean-300 transition-all"
                  style={{ width: `${analysisProgress}%` }}
                />
              </div>
              <p className="text-xs text-slate-300">Analyzing game... {analysisProgress}%</p>
              <p className="text-xs text-slate-400 flex items-center gap-2">
                <span className="inline-block h-2 w-2 rounded-full bg-white/80 animate-pulse" />
                Please wait — don't exit the browser
              </p>
            </div>
      </Card>
    )
  }

  if (isRunningAnalysis) {
    return (
      <Card className="space-y-4 p-6">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
          Analysis Pipeline
        </p>
        <h2 className="text-2xl font-bold text-white">Running game analysis...</h2>
        <p className="text-sm text-slate-300">
          Your game is being analyzed. The results will appear here automatically.
        </p>
        <p className="text-sm text-slate-300">
          This may take a few minutes.
        </p>
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-ocean-500 to-ocean-300 transition-all"
            style={{ width: `${analysisProgress}%` }}
          />
        </div>
        <p className="text-xs text-slate-300">{analysisProgress}% complete</p>
      </Card>
    )
  }

  if (error || !game) {
    return (
      <Card className="border-rose-400/40 bg-rose-500/10">
        <p className="text-rose-200">{error || 'Game not found.'}</p>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-slate-400">
            Game Analysis
          </p>
          <p className="mt-1 text-sm text-slate-300">
            vs {game.opponent} • {formatDate(game.date)}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <StatusPill result={game.result} />
          <Button as={Link} to="/dashboard" variant="secondary">
            Back to Dashboard
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.9fr)]">
        <section className="space-y-4">
          <AnalysisBoard
            moves={game.moves}
            color={game.color}
            moveIndex={moveIndex}
            onMoveCountChange={setMoveCount}
          />

          <Card className="space-y-3 p-6">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Summary</p>
            <p className="text-sm text-slate-200">{game.analysis.summary || 'No summary available.'}</p>
          </Card>
        </section>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card className="space-y-4 p-5 shadow-deep">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                onClick={() => setMoveIndex(0)}
                disabled={moveIndex === 0}
              >
                Start
              </Button>
              <Button
                variant="secondary"
                onClick={() => setMoveIndex((current) => Math.max(0, current - 1))}
                disabled={moveIndex === 0}
              >
                Prev
              </Button>
              <Button
                variant="secondary"
                onClick={() => setMoveIndex((current) => Math.min(moveCount, current + 1))}
                disabled={moveIndex === moveCount}
              >
                Next
              </Button>
              <Button
                variant="secondary"
                onClick={() => setMoveIndex(moveCount)}
                disabled={moveIndex === moveCount}
              >
                End
              </Button>
            </div>

            <div className="panel-soft p-3">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Move Line</p>
              <div className="mt-3 flex items-center gap-2 overflow-hidden whitespace-nowrap">

                {visibleMoveEntries.map((entry) => {
                  const distance = Math.abs(entry.ply - moveIndex)
                  const isActive = entry.ply === moveIndex

                  const opacityClass =
                    distance >= 2
                      ? 'opacity-45'
                      : distance === 1
                        ? 'opacity-65'
                        : 'opacity-90'

                  const toneClass = entry.mistake
                    ? 'border-amber-400/45 bg-amber-500/20 text-amber-200'
                    : 'border-white/15 bg-white/[0.03] text-slate-200'

                  const activeClass = entry.mistake
                    ? 'ring-2 ring-amber-300/40'
                    : 'ring-2 ring-ocean-300/45 bg-ocean-500/25 text-ocean-100'

                  return (
                    <button
                      key={`${entry.ply}-${entry.san}`}
                      type="button"
                      onClick={() => setMoveIndex(entry.ply)}
                      className={`shrink-0 rounded-md border px-2 py-1 text-xs font-medium transition ${
                        isActive ? activeClass : `${toneClass} ${opacityClass}`
                      }`}
                    >
                      {(entry.ply % 2 == 1) ? `${Math.floor(entry.ply / 2) + 1}. ${entry.san}` : `${entry.san}`}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Move Insight</p>
              <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200">
                {currentInsight?.explanation || 'No specific insight is available for this move.'}
              </div>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  )
}