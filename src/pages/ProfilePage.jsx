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
        <p className="text-sm text-zinc-400">Loading profile...</p>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Profile</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Manage account links, username, and identity settings.
        </p>
      </div>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-4 p-5">
          <h2 className="mb-4 text-base font-bold text-white">Account Details</h2>
          <div className="space-y-1 text-sm text-slate-300">
            <dl className="divide-y divide-zinc-800">
              <dt className="text-zinc-500">Created:</dt>
              <dd className="text-zinc-200">{formatDate(user.date_joined)}</dd>
            </dl>
            <dl>
              <dt className="text-zinc-500">Current username:</dt>
              <dd className="text-zinc-200">{user.username}</dd>
            </dl>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <h2 className="mb-4 text-base font-bold text-white">Connected Accounts</h2>

          {user.lichessUsername == null ? (
            <div className="panel-soft p-4">
              <p className="text-sm text-zinc-400">Connect your Lichess account to import games automatically.</p>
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
            <div className="panel-soft flex items-center justify-between p-4 text-sm">
              <span className="text-zinc-500">Lichess</span> connected as <span className="text-zinc-200">{user.lichessUsername}</span>
            </div>
          )}

          {user.chessComUsername == null ? (
            <div className="panel-soft space-y-3 p-4">
              <p className="text-sm text-zinc-400">Link your Chess.com username for cross-platform analysis history.</p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={chessComDraft}
                  onChange={(event) => setChessComDraft(event.target.value)}
                  placeholder="Chess.com username"
                  className="w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  disabled={isBusy}
                />
                <Button
                  type="button"
                  variant="secondary"
                  className="sm:w-24"
                  onClick={handleChessComConnect}
                  disabled={isBusy}
                >
                  Link
                </Button>
              </div>
            </div>
          ) : (
            <div className="panel-soft flex items-center justify-between p-4 text-sm">
              <span className='text-zinc-500'>Chess.com</span> linked as <span className='text-zinc-200'>{user.chessComUsername}</span>
            </div>
          )}
        </Card>
      </section>

      {status ? (
        <p className="rounded-lg border border-emerald-900 bg-emerald-950 px-4 py-3 text-sm text-emerald-300">
          {status}
        </p>
      ) : null}

      {error ? (
        <p className="rounded-lg border border-rose-900 bg-rose-950 px-4 py-3 text-sm text-rose-300">
          {error}
        </p>
      ) : null}
    </div>
  )
}
