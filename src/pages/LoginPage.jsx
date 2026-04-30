import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import InputField from '../components/ui/InputField'
import useAuth from '../hooks/useAuth'
import { loginWithPassword } from '../services/auth'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthed } = useAuth()

  const [form, setForm] = useState({ username: '', password: '' })
  const [errors, setErrors] = useState({ username: '', password: '', generic: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const redirectPath = useMemo(() => {
    return location.state?.from || '/dashboard'
  }, [location.state])

  useEffect(() => {
    if (isAuthed) {
      navigate('/dashboard', { replace: true })
    }
  }, [isAuthed, navigate])

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '', generic: '' }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const nextErrors = {
      username: form.username.trim() ? '' : 'Username is required.',
      password:
        form.password.length >= 6
          ? ''
          : 'Password must be at least 6 characters.',
      generic: '',
    }

    if (nextErrors.username || nextErrors.password) {
      setErrors(nextErrors)
      return
    }

    setIsSubmitting(true)

    try {
      await loginWithPassword(form)
      navigate(redirectPath, { replace: true })
    } catch {
      setErrors((current) => ({
        ...current,
        generic: 'Authentication failed. Try again with valid credentials.',
      }))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="mx-auto max-w-md">
      <Card className="p-8">
        <div className="mb-6 space-y-2 text-center">
          <h1 className="text-3xl font-bold text-white">Login to Deepply</h1>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <InputField
            id="username"
            label="Username"
            value={form.username}
            onChange={updateField}
            placeholder="e.g. tacticalowl"
            autoComplete="username"
            error={errors.username}
          />
          <InputField
            id="password"
            label="Password"
            type="password"
            value={form.password}
            onChange={updateField}
            placeholder="Minimum 6 characters"
            autoComplete="current-password"
            error={errors.password}
          />

          {errors.generic ? (
            <p className="rounded-md border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
              {errors.generic}
            </p>
          ) : null}

          <Button className="w-full" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </Button>

          <p className="text-center text-xs text-slate-400">
            <Link to='/register' className='text-blue-400 hover:text-ocean-200'>
              Don't have an account? Register here.
            </Link>
          </p>
        </form>

        <div className="mt-6 text-center text-sm text-slate-300">
          <Link to="/" className="text-ocean-300 hover:text-ocean-200">
            Back to Home
          </Link>
        </div>
      </Card>
    </section>
  )
}