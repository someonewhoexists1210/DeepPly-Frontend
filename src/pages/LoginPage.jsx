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
    <section className="mx-auto max-w-sm py-12">
      <Card className="p-7">
        <div className="mb-6 space-y-2">
          <h1 className="text-xl font-semibold text-white">Login to Deepply</h1>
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
            <p className="rounded-md border border-rose-900 bg-rose-950 px-3 py-2 text-sm text-rose-300">
              {errors.generic}
            </p>
          ) : null}

          <Button className="w-full" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        <div className="mt-6 flex flex-col items-center text-sm justify-between gap-2 border-t border-zinc-800 pt-4">
          <Link to='/register' className='text-blue-400 hover:text-blue-300'>Don't have an account? Register here.</Link>
          <Link to="/" className="text-zinc-500 hover:text-zinc-300">Back to Home</Link>
        </div>
      </Card>
    </section>
  )
}