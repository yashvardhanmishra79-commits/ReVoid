import { useEffect, useState } from 'react'
import { PageShell } from '../components/common/PageShell.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { getAdminSession } from '../services/authApi.js'
import { getApiErrorMessage } from '../services/api.js'

export default function Admin() {
  const { user } = useAuth()
  const [status, setStatus] = useState('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true

    async function verifyAdmin() {
      try {
        const data = await getAdminSession()
        if (active) {
          setStatus('success')
          setMessage(data.message)
        }
      } catch (error) {
        if (active) {
          setStatus('error')
          setMessage(getApiErrorMessage(error, 'Unable to verify Super Admin access'))
        }
      }
    }

    void verifyAdmin()

    return () => {
      active = false
    }
  }, [])

  return (
    <PageShell
      eyebrow="Administration"
      title="Admin console"
      description="Role-authorized Super Admin access is verified by the backend."
    >
      <div className="card-border rounded-2xl p-6">
        {status === 'loading' ? (
          <p role="status" className="text-sm text-[#A1A1AA]">
            Verifying Super Admin access…
          </p>
        ) : null}
        {status === 'success' ? (
          <div className="space-y-3">
            <p className="text-sm text-[#C4B5FD]">{message}</p>
            <p className="text-sm text-[#A1A1AA]">
              Signed in as {user?.username ?? 'Super Admin'}.
            </p>
          </div>
        ) : null}
        {status === 'error' ? (
          <p role="alert" className="text-sm text-[#FCA5A5]">
            {message}
          </p>
        ) : null}
      </div>
    </PageShell>
  )
}
