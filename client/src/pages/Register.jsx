import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FormAlert } from '../components/auth/FormAlert.jsx'
import { FormField } from '../components/auth/FormField.jsx'
import { PasswordField } from '../components/auth/PasswordField.jsx'
import { PageShell } from '../components/common/PageShell.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { getApiErrorMessage } from '../services/api.js'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}

    if (!/^[a-z0-9_]{3,20}$/i.test(form.username.trim())) {
      nextErrors.username = 'Use 3–20 lowercase letters, numbers or underscores'
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address'
    }

    if (
      form.password.length < 12 ||
      !/[a-z]/.test(form.password) ||
      !/[A-Z]/.test(form.password) ||
      !/\d/.test(form.password) ||
      !/[^A-Za-z0-9\s]/.test(form.password)
    ) {
      nextErrors.password = 'Use 12+ characters with uppercase, lowercase, number and symbol'
    }

    if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = 'Password confirmation does not match'
    }

    setErrors(nextErrors)
    setApiError('')
    setSuccess('')

    if (Object.keys(nextErrors).length > 0) {
      return
    }

    setLoading(true)

    try {
      const data = await register(form)

      if (data.accountCreated) {
        setSuccess('Account created successfully.')
        window.setTimeout(() => navigate('/profile', { replace: true }), 700)
      } else {
        setSuccess('If account was created, sign in with your credentials.')
        window.setTimeout(() => navigate('/login', { replace: true }), 700)
      }
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'Registration failed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <PageShell
      eyebrow="Join ReVoid"
      title="Create a player profile"
      description="Create one unified ReVoid account for FFI and FFM tournament compatibility."
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="card-border max-w-lg space-y-5 rounded-2xl p-5 sm:p-6"
      >
        {apiError ? <FormAlert>{apiError}</FormAlert> : null}
        {success ? <FormAlert type="success">{success}</FormAlert> : null}
        <FormField
          id="register-username"
          name="username"
          label="Username"
          autoComplete="username"
          value={form.username}
          onChange={updateField}
          error={errors.username}
          placeholder="player_name"
        />
        <FormField
          id="register-email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={updateField}
          error={errors.email}
          placeholder="player@example.com"
        />
        <PasswordField
          id="register-password"
          name="password"
          label="Password"
          autoComplete="new-password"
          value={form.password}
          onChange={updateField}
          error={errors.password}
        />
        <PasswordField
          id="register-confirm-password"
          name="confirmPassword"
          label="Confirm password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={updateField}
          error={errors.confirmPassword}
        />
        <p className="text-sm text-[#A1A1AA]">
          Already have an account?{' '}
          <Link to="/login" className="text-[#C4B5FD] hover:text-[#F5F3FF]">
            Sign in
          </Link>
        </p>
        <button
          type="submit"
          disabled={loading}
          className="min-h-11 w-full rounded-xl bg-[#8B5CF6] px-5 py-3 text-sm font-semibold text-white hover:bg-[#7C3AED] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </PageShell>
  )
}
