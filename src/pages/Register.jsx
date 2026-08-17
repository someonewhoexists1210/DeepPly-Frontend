import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/ui/Button'
import Card from '../components/ui/Card'
import InputField from '../components/ui/InputField'
import useAuth from '../hooks/useAuth'
import { registerUser } from '../services/auth'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { isAuthed } = useAuth()

  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    generic: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const redirectPath = useMemo(() => '/dashboard', [])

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
      email: form.email.trim() ? '' : 'Email is required.',
      password:
        form.password.length >= 8 ? '' : 'Password must be at least 8 characters.',
      confirmPassword:
        form.confirmPassword === form.password ? '' : 'Passwords do not match.',
      generic: '',
    }

    if (
      nextErrors.username ||
      nextErrors.email ||
      nextErrors.password ||
      nextErrors.confirmPassword
    ) {
      setErrors(nextErrors)
      return
    }

    setIsSubmitting(true)

    try {
      await registerUser(form)
      navigate(redirectPath, { replace: true })
    } catch {
      setErrors((current) => ({
        ...current,
        generic: 'Registration failed. Please try again.',
      }))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="mx-auto max-w-sm py-12">
      <Card className="p-7">
        <div className="mb-6 space-y-1 text-center">
          <h1 className="text-xl font-semibold text-white">Create your Deepply account</h1>
          <p className="text-sm text-zinc-400">
            Join Deepply to analyze games and track your chess improvement.
          </p>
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
            id="email"
            label="Email"
            type="email"
            value={form.email}
            onChange={updateField}
            placeholder="e.g. you@example.com"
            autoComplete="email"
            error={errors.email}
          />
          <InputField
            id="password"
            label="Password"
            type="password"
            value={form.password}
            onChange={updateField}
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
            error={errors.password}
          />
          <InputField
            id="confirmPassword"
            label="Confirm Password"
            type="password"
            value={form.confirmPassword}
            onChange={updateField}
            placeholder="Repeat your password"
            autoComplete="new-password"
            error={errors.confirmPassword}
          />

          {errors.generic ? (
            <p className="rounded-md border border-rose-900 bg-rose-950 px-3 py-2 text-sm text-rose-300">
              {errors.generic}
            </p>
          ) : null}

          <Button className="w-full" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>

        <div className="mt-6 text-center text-sm text-zinc-400 botder-t border-zinc-800 pt-4">
          <Link to="/login" className="text-blue-400 hover:text-blue-300">
            Already have an account? Sign in
          </Link>
        </div>
      </Card>
    </section>
  )
}