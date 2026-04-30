import { Link } from 'react-router-dom'
import useAuth from '../hooks/useAuth'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'


export default function HomePage() {
  const { isAuthed } = useAuth()

  return (
    <div className="space-y-12">
      <section className="panel overflow-hidden p-8 md:p-12">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div className="space-y-6">
            <h1 className="text-4xl font-extrabold leading-tight text-white md:text-5xl lg:text-6xl">
              DeepPly turns game history into strategic clarity.
            </h1>
            <p className="max-w-xl text-base text-slate-300 md:text-lg">
              Analyze each game with intent-focused feedback, move-by-move board
              navigation, and insights that connect tactics to long-term plans.
            </p>

            <div className="flex flex-wrap gap-3">
              <Button as={Link} to={isAuthed ? '/dashboard' : '/login'}>
                {isAuthed ? 'Open Dashboard' : 'Login to Start'}
              </Button>
            </div>
          </div>

          <div className="panel-soft relative p-6">
            <div className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-ocean-500/25 blur-3xl" />
            <p className="mb-4 text-xs uppercase tracking-[0.2em] text-slate-400">
              What Deepply Does
            </p>
            <ul className="space-y-4">
              <li className="rounded-lg border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200">
                Converts PGN into interactive replay and positional context.
              </li>
              <li className="rounded-lg border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200">
                Shows strategic inflection points where evaluation shifts.
              </li>
              <li className="rounded-lg border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-200">
                Highlights intent mismatch between candidate moves and game plans.
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  )
}