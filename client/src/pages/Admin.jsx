import { useEffect, useState } from 'react'
import { PageShell } from '../components/common/PageShell.jsx'
import { getAdminSession } from '../services/authApi.js'
import { getApiErrorMessage } from '../services/api.js'
import { AdminDashboard } from '../components/admin/AdminDashboard.jsx'

export default function Admin() {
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
        {status === 'success' ? <AdminDashboard /> : null}
        {status === 'error' ? (
          <p role="alert" className="text-sm text-[#FCA5A5]">
            {message}
          </p>
        ) : null}
      </div>
    </PageShell>
  )
}
