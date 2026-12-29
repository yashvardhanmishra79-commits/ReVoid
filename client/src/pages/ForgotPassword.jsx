import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FormAlert } from '../components/auth/FormAlert.jsx'
import { FormField } from '../components/auth/FormField.jsx'
import { PageShell } from '../components/common/PageShell.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { getApiErrorMessage } from '../services/api.js'

export default function ForgotPassword() {
  const { forgotPassword } = useAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address')
      return
    }

    setLoading(true)

    try {
      await forgotPassword(email)
      setSuccess('If an account exists, password reset instructions were sent.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to request password reset'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <PageShell
      eyebrow="Account recovery"
      title="Forgot your password?"
      description="Request a secure reset link. The response is intentionally generic."
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="card-border max-w-lg space-y-5 rounded-2xl p-5 sm:p-6"
      >
        {error ? <FormAlert>{error}</FormAlert> : null}
        {success ? <FormAlert type="success">{success}</FormAlert> : null}
        <FormField
          id="forgot-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="player@example.com"
        />
        <button
          type="submit"
          disabled={loading}
          className="min-h-11 w-full rounded-xl bg-[#8B5CF6] px-5 py-3 text-sm font-semibold text-white hover:bg-[#7C3AED] disabled:opacity-60"
        >
          {loading ? 'Sending…' : 'Request reset link'}
        </button>
        <Link to="/login" className="block text-sm text-[#C4B5FD] hover:text-[#F5F3FF]">
          Back to sign in
        </Link>
      </form>
    </PageShell>
  )
}
