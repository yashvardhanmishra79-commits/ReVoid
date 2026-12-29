import { Link } from 'react-router-dom'
import { PageShell } from '../components/common/PageShell.jsx'
import { useAuth } from '../hooks/useAuth.js'

export default function Dashboard() {
  const { user } = useAuth()

  return (
    <PageShell
      eyebrow="Player space"
      title="Dashboard"
      description="Your unified player account and profile overview."
    >
      <div className="card-border rounded-2xl p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-[#272733] bg-[#09090D] p-4">
            <p className="text-xs uppercase tracking-wider text-[#A1A1AA]">Username</p>
            <p className="mt-2 font-medium text-[#F5F3FF]">{user?.username}</p>
          </div>
          <div className="rounded-xl border border-[#272733] bg-[#09090D] p-4">
            <p className="text-xs uppercase tracking-wider text-[#A1A1AA]">Role</p>
            <p className="mt-2 font-medium text-[#F5F3FF]">{user?.role}</p>
          </div>
          <div className="rounded-xl border border-[#272733] bg-[#09090D] p-4">
            <p className="text-xs uppercase tracking-wider text-[#A1A1AA]">Email verification</p>
            <p className="mt-2 font-medium text-[#F5F3FF]">
              {user?.isEmailVerified ? 'Verified' : 'Not verified'}
            </p>
          </div>
        </div>
        <Link
          to="/profile"
          className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-[#8B5CF6] px-5 py-3 text-sm font-semibold text-white hover:bg-[#7C3AED]"
        >
          Manage player profile
        </Link>
      </div>
    </PageShell>
  )
}
