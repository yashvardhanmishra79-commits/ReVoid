import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { FormAlert } from '../components/auth/FormAlert.jsx'
import { PageShell } from '../components/common/PageShell.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { getApiErrorMessage } from '../services/api.js'

export default function VerifyEmail() {
  const { verifyEmail, requestEmailVerification, isAuthenticated } = useAuth()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [token] = useState(() => params.get('token') ?? '')
  const [status, setStatus] = useState(token ? 'loading' : 'missing')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (params.has('token')) {
      navigate('/verify-email', { replace: true })
    }
  }, [navigate, params])

  useEffect(() => {
    if (!token) {
      return
    }

    let active = true

    async function verify() {
      try {
        await verifyEmail(token)
        if (active) {
          setStatus('success')
          setMessage('Email verified successfully.')
        }
      } catch (error) {
        if (active) {
          setStatus('error')
          setMessage(getApiErrorMessage(error, 'Unable to verify email'))
        }
      }
    }

    void verify()

    return () => {
      active = false
    }
  }, [token, verifyEmail])

  async function requestVerification() {
    setStatus('loading')
    setMessage('')

    try {
      await requestEmailVerification()
      setStatus('success')
      setMessage('If verification is needed, instructions were sent.')
    } catch (error) {
      setStatus('error')
      setMessage(getApiErrorMessage(error, 'Unable to request verification'))
    }
  }

  return (
    <PageShell
      eyebrow="Account verification"
      title="Verify your email"
      description="Email verification is architecture-only when no email provider is configured."
    >
      <div className="card-border max-w-lg space-y-5 rounded-2xl p-5 sm:p-6">
        {status === 'loading' ? <FormAlert type="success">Processing…</FormAlert> : null}
        {status === 'success' ? <FormAlert type="success">{message}</FormAlert> : null}
        {status === 'error' ? <FormAlert>{message}</FormAlert> : null}
        {status === 'missing' ? (
          <FormAlert>
            No verification token was found in this link. Sign in to request a new one.
          </FormAlert>
        ) : null}
        {isAuthenticated ? (
          <button
            type="button"
            onClick={requestVerification}
            disabled={status === 'loading'}
            className="min-h-11 rounded-xl border border-[#8B5CF6]/50 px-5 py-3 text-sm font-semibold text-[#C4B5FD] hover:bg-[#8B5CF6]/10"
          >
            {status === 'loading' ? 'Sending…' : 'Request verification email'}
          </button>
        ) : null}
        <Link to="/login" className="block text-sm text-[#C4B5FD] hover:text-[#F5F3FF]">
          Back to sign in
        </Link>
      </div>
    </PageShell>
  )
}
