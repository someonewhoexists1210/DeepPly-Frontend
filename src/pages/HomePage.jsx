import { Link } from 'react-router-dom'
import useAuth from '../hooks/useAuth'
import Button from '../components/ui/Button'
// import Card from '../components/ui/Card'


export default function HomePage() {
  const { isAuthed } = useAuth()

  return (
    <div className="mx-auto max-w-4xl py-12 md:py-20">
      <section className="grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:items-start border-b border-white-800 pb-12 lg:pb-20">
          <div className="space-y-6">
            <h1 className="text-3xl font-semibold leading-tight tracking-tight text-white md:text-4xl">
              DeepPly turns game history into strategic clarity.
            </h1>
            <p className="text-base leading-relaxed text-zinc-400">
              Analyze each game with intent-focused feedback, move-by-move board
              navigation, and insights that connect tactics to long-term plans.
            </p>

            <div className="flex flex-wrap gap-3">
              <Button as={Link} to={isAuthed ? '/dashboard' : '/login'}>
                {isAuthed ? 'Open Dashboard' : 'Login to Start'}
              </Button>
            </div>
          </div>

          <div className="panel p-5">
            <p className="label mb-3">
              What DeepPly Does
            </p>
            <ul className="divide-y divide-zinc-800 text-sm text-zinc-300">
              <li className="py-3">
                Converts PGN into interactive replay and positional context.
              </li>
              <li className="py-3">
                Shows strategic inflection points where evaluation shifts.
              </li>
              <li className="py-3">
                Highlights intent mismatch between candidate moves and game plans.
              </li>
            </ul>
          </div>
      </section>
    </div>
  )
}