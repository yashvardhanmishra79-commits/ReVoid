import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { FormAlert } from '../components/auth/FormAlert.jsx'
import { PasswordField } from '../components/auth/PasswordField.jsx'
import { PageShell } from '../components/common/PageShell.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { getApiErrorMessage } from '../services/api.js'

export default function ResetPassword() {
  const { resetPassword } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [token] = useState(() => params.get('token') ?? '')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (params.has('token')) {
      navigate('/reset-password', { replace: true })
    }
  }, [navigate, params])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!token) {
      setError('A reset token is missing from this link')
      return
    }

    if (
      password.length < 12 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/\d/.test(password) ||
      !/[^A-Za-z0-9\s]/.test(password)
    ) {
      setError('Use 12+ characters with uppercase, lowercase, number and symbol')
      return
    }

    if (password !== confirmPassword) {
      setError('Password confirmation does not match')
      return
    }

    setLoading(true)

    try {
      await resetPassword({
        token,
        newPassword: password,
        confirmNewPassword: confirmPassword,
      })
      setSuccess('Password reset successfully. You can now sign in.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to reset password'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <PageShell
      eyebrow="Account recovery"
      title="Reset your password"
      description="Choose a strong new password."
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="card-border max-w-lg space-y-5 rounded-2xl p-5 sm:p-6"
      >
        {error ? <FormAlert>{error}</FormAlert> : null}
        {success ? <FormAlert type="success">{success}</FormAlert> : null}
        <PasswordField
          id="reset-password"
          label="New password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <PasswordField
          id="reset-confirm-password"
          label="Confirm new password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />
        <button
          type="submit"
          disabled={loading}
          className="min-h-11 w-full rounded-xl bg-[#8B5CF6] px-5 py-3 text-sm font-semibold text-white hover:bg-[#7C3AED] disabled:opacity-60"
        >
          {loading ? 'Resetting…' : 'Reset password'}
        </button>
        <Link to="/login" className="block text-sm text-[#C4B5FD] hover:text-[#F5F3FF]">
          Back to sign in
        </Link>
      </form>
    </PageShell>
  )
}
