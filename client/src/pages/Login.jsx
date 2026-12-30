import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { FormAlert } from '../components/auth/FormAlert.jsx'
import { FormField } from '../components/auth/FormField.jsx'
import { PasswordField } from '../components/auth/PasswordField.jsx'
import { PageShell } from '../components/common/PageShell.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { getApiErrorMessage } from '../services/api.js'

export default function Login() {
  const { login, error: authError, clearError } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}

    if (!identifier.trim()) {
      nextErrors.identifier = 'Email or username is required'
    }

    if (!password) {
      nextErrors.password = 'Password is required'
    }

    setErrors(nextErrors)
    setApiError('')
    clearError()

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setLoading(true)

    try {
      await login({ identifier, password })
      const destination = location.state?.from?.pathname || '/profile'
      navigate(destination, { replace: true })
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Login failed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <PageShell
      eyebrow="Player access"
      title="Sign in"
      description="Sign in to your unified ReVoid player account."
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="card-border max-w-lg space-y-5 rounded-2xl p-5 sm:p-6"
      >
        {authError ? <FormAlert>{authError}</FormAlert> : null}
        {apiError ? <FormAlert>{apiError}</FormAlert> : null}
        <FormField
          id="login-identifier"
          label="Email or username"
          type="text"
          autoComplete="username"
          value={identifier}
          onChange={(event) => setIdentifier(event.target.value)}
          error={errors.identifier}
          placeholder="player@example.com"
        />
        <PasswordField
          id="login-password"
          label="Password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <Link to="/forgot-password" className="text-[#C4B5FD] hover:text-[#F5F3FF]">
            Forgot password?
          </Link>
          <Link to="/register" className="text-[#A1A1AA] hover:text-[#F5F3FF]">
            Create account
          </Link>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="min-h-11 w-full rounded-xl bg-[#8B5CF6] px-5 py-3 text-sm font-semibold text-white hover:bg-[#7C3AED] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </PageShell>
  )
}
