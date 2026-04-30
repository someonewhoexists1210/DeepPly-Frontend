import { Link, NavLink, useNavigate } from 'react-router-dom'
import useAuth from '../../hooks/useAuth'
import { logout } from '../../services/auth'
import Button from '../ui/Button'

const navLinkClass = ({ isActive }) =>
  `rounded-md px-3 py-2 text-sm transition ${
    isActive
      ? 'bg-ocean-500/25 text-ocean-300'
      : 'text-slate-300 hover:bg-white/10 hover:text-white'
  }`

export default function Navbar() {
  const navigate = useNavigate()
  const { isAuthed, username } = useAuth()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-night-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="group flex items-center gap-2">
          <div>
            <p className="text-base font-bold text-white">DeepPly</p>
            <p className="text-xs text-slate-400">Strategic Chess Analysis</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-2 md:flex">
          <NavLink to="/" className={navLinkClass} end>
            Home
          </NavLink>
          {isAuthed ? (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
              <NavLink to="/profile" className={navLinkClass}>
                Profile
              </NavLink>
            </>
          ) : null}
        </nav>

        <div className="flex items-center gap-2">
          {isAuthed ? (
            <>
              <span className="hidden text-sm text-slate-300 sm:inline">
                Signed in as <span className="font-semibold text-white">{username}</span>
              </span>
              <Button variant="ghost" onClick={handleLogout}>
                Logout
              </Button>
            </>
          ) : (
            <>
              <Button as={Link} to="/login" variant="secondary">
                Login
              </Button>
              <Button as={Link} to="/register" variant="secondary">
                Register
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}