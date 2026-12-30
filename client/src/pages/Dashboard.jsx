import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageShell } from '../components/common/PageShell.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { getApiErrorMessage } from '../services/api.js'
import { getDashboard } from '../services/tournamentApi.js'

export default function Dashboard() {
  const { user } = useAuth()
  const [dashboard, setDashboard] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function load() {
      try {
        const data = await getDashboard()
        if (active) {
          setDashboard(data)
        }
      } catch (requestError) {
        if (active) {
          setError(getApiErrorMessage(requestError, 'Unable to load dashboard'))
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()

    return () => {
      active = false
    }
  }, [])

  return (
    <PageShell
      eyebrow="Player space"
      title="Dashboard"
      description="Your unified player account and profile overview."
    >
      <div className="card-border rounded-2xl p-6">
        {loading ? (
          <p role="status" className="mb-5 text-sm text-[#A1A1AA]">
            Loading dashboard…
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="mb-5 text-[#FCA5A5]">
            {error}
          </p>
        ) : null}
        {loading ? (
          <p role="status" className="mb-5 text-sm text-[#A1A1AA]">
            Loading dashboard…
          </p>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-[#272733] bg-[#09090D] p-4">
            <p className="text-xs uppercase tracking-wider text-[#A1A1AA]">Username</p>
            <p className="mt-2 font-medium text-[#F5F3FF]">{user?.username}</p>
          </div>
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-[#272733] bg-[#09090D] p-4">
              <p className="text-xs uppercase tracking-wider text-[#A1A1AA]">Joined tournaments</p>
              <p className="mt-2 text-3xl font-semibold">
                {dashboard?.joinedTournaments ?? (loading ? '—' : 0)}
              </p>
            </div>
            <div className="rounded-xl border border-[#272733] bg-[#09090D] p-4">
              <p className="text-xs uppercase tracking-wider text-[#A1A1AA]">Upcoming matches</p>
              <p className="mt-2 text-3xl font-semibold">
                {dashboard?.upcomingMatches?.length ?? (loading ? '—' : 0)}
              </p>
            </div>
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div>
              <h2 className="text-lg font-semibold">Upcoming matches</h2>
              <div className="mt-3 space-y-3">
                {dashboard?.upcomingMatches?.length ? (
                  dashboard.upcomingMatches.map((match) => (
                    <div key={match.id} className="rounded-xl border border-[#272733] p-4">
                      <p className="font-medium">{match.tournament}</p>
                      <p className="mt-2 text-sm text-[#A1A1AA]">
                        {match.stage} · Match {match.matchNumber}
                      </p>
                      <p className="mt-1 text-xs text-[#A1A1AA]">
                        {new Date(match.scheduledAt).toLocaleString()}
                      </p>
                    </div>
                  ))
                ) : dashboard ? (
                  <p className="text-sm text-[#A1A1AA]">No upcoming matches.</p>
                ) : null}
              </div>
            </div>
            <div>
              <h2 className="text-lg font-semibold">Recent results</h2>
              <div className="mt-3 space-y-3">
                {dashboard?.recentResults?.length ? (
                  dashboard.recentResults.map((result) => (
                    <div key={result.id} className="rounded-xl border border-[#272733] p-4">
                      <p className="font-medium">{result.tournament}</p>
                      <p className="mt-2 text-sm text-[#A1A1AA]">
                        Placement {result.placement} · {result.kills} kills · {result.points} points
                      </p>
                    </div>
                  ))
                ) : dashboard ? (
                  <p className="text-sm text-[#A1A1AA]">No results yet.</p>
                ) : null}
              </div>
            </div>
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
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/profile"
            className="inline-flex min-h-11 items-center rounded-xl bg-[#8B5CF6] px-5 py-3 text-sm font-semibold text-white hover:bg-[#7C3AED]"
          >
            Manage player profile
          </Link>
          <Link
            to="/my-tournaments"
            className="inline-flex min-h-11 items-center rounded-xl border border-[#8B5CF6]/50 px-5 py-3 text-sm font-semibold text-[#C4B5FD]"
          >
            My tournaments
          </Link>
        </div>
      </div>
    </PageShell>
  )
}
