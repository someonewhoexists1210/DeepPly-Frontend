import { useEffect, useState } from 'react'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import useAuth from '../hooks/useAuth'
import {
  connectChessCom,
  connectLichess,
  fetchUserProfile,
  updateUsername,
} from '../services/auth'

function formatDate(value) {
  if (!value) {
    return 'Not available'
  }

  const parsed = new Date(value)

  if (Number.isNaN(parsed.getTime())) {
    return 'Not available'
  }

  return parsed.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

export default function ProfilePage() {
  const { user } = useAuth()
  const [chessComDraft, setChessComDraft] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)


  useEffect(() => {
    let active = true

    const hydrateProfile = async () => {
      try {
        await fetchUserProfile()
      } catch {
        if (active) {
          setError('Unable to refresh profile from backend right now.')
        }
      }
    }

    hydrateProfile()

    return () => {
      active = false
    }
  }, [])

  const clearMessages = () => {
    setStatus('')
    setError('')
  }

  const handleLichessConnect = async () => {
    clearMessages()
    setIsBusy(true)

    try {
      await connectLichess()
      setStatus('Lichess connected.')
    } catch {
      setError('Lichess connection failed.')
    } finally {
      setIsBusy(false)
    }
  }

  const handleChessComConnect = async () => {
    clearMessages()

    if (!chessComDraft.trim()) {
      setError('Enter your Chess.com username first.')
      return
    }

    setIsBusy(true)

    try {
      await connectChessCom(chessComDraft)
      setChessComDraft('')
      setStatus('Chess.com account linked.')
    } catch {
      setError('Chess.com linking failed.')
    } finally {
      setIsBusy(false)
    }
  }

  if (!user) {
    return (
      <Card>
        <p className="text-slate-300">Loading profile...</p>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <section className="panel p-6 md:p-8">
        <h1 className="text-3xl font-bold text-white">Profile</h1>
        <p className="mt-2 text-slate-300">
          Manage account links, username, and identity settings.
        </p>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-4 p-6">
          <h2 className="text-xl font-bold text-white">Account Details</h2>
          <div className="space-y-1 text-sm text-slate-300">
            <p>
              <span className="text-slate-400">Created:</span> {formatDate(user.date_joined)}
            </p>
            <p>
              <span className="text-slate-400">Current username:</span> {user.username}
            </p>
          </div>
        </Card>

        <Card className="space-y-4 p-6">
          <h2 className="text-xl font-bold text-white">Connected Accounts</h2>

          {user.lichessUsername == null ? (
            <div className="panel-soft p-4">
              <p className="text-sm text-slate-300">Connect your Lichess account to import games automatically.</p>
              <Button
                type="button"
                variant="secondary"
                className="mt-3"
                onClick={handleLichessConnect}
                disabled={isBusy}
              >
                Connect Lichess OAuth
              </Button>
            </div>
          ) : (
            <div className="panel-soft p-4 text-sm text-slate-200">
              Lichess connected as {user.lichessUsername}
            </div>
          )}

          {user.chessComUsername == null ? (
            <div className="panel-soft space-y-3 p-4">
              <p className="text-sm text-slate-300">Link your Chess.com username for cross-platform analysis history.</p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={chessComDraft}
                  onChange={(event) => setChessComDraft(event.target.value)}
                  placeholder="Chess.com username"
                  className="w-full rounded-lg border border-white/15 bg-night-900/60 px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-ocean-400 focus:outline-none focus:ring-2 focus:ring-ocean-500/40"
                  disabled={isBusy}
                />
                <Button
                  type="button"
                  variant="secondary"
                  className="sm:min-w-32"
                  onClick={handleChessComConnect}
                  disabled={isBusy}
                >
                  Link
                </Button>
              </div>
            </div>
          ) : (
            <div className="panel-soft p-4 text-sm text-slate-200">
              Chess.com linked as {user.chessComUsername}
            </div>
          )}
        </Card>
      </section>

      {status ? (
        <p className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {status}
        </p>
      ) : null}

      {error ? (
        <p className="rounded-lg border border-rose-400/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </p>
      ) : null}
    </div>
  )
}
