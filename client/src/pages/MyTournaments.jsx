import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageShell } from '../components/common/PageShell.jsx'
import { getApiErrorMessage } from '../services/api.js'
import { getMyTournaments } from '../services/tournamentApi.js'

export default function MyTournaments() {
  const [tournaments, setTournaments] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function load() {
      try {
        const data = await getMyTournaments()
        if (active) {
          setTournaments(data)
        }
      } catch (requestError) {
        if (active) {
          setError(getApiErrorMessage(requestError, 'Unable to load tournaments'))
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    void load()

    return () => {
      active = false
    }
  }, [])

  return (
    <PageShell
      eyebrow="My tournaments"
      title="Your tournament activity"
      description="Joined tournaments and registration status from your account."
    >
      {loading ? (
        <p role="status" className="text-[#A1A1AA]">
          Loading…
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-[#FCA5A5]">
          {error}
        </p>
      ) : null}
      {!loading && !error && tournaments.length === 0 ? (
        <p className="text-[#A1A1AA]">You have no tournament registrations.</p>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {tournaments.map(({ tournament, registration }) => (
          <Link
            key={registration.id}
            to={`/tournaments/${tournament.slug}`}
            className="card-border rounded-2xl p-5 hover:border-[#8B5CF6]/60"
          >
            <p className="text-xs uppercase tracking-wider text-[#8B5CF6]">{registration.status}</p>
            <h2 className="mt-3 text-xl font-semibold">{tournament.title}</h2>
            <p className="mt-3 text-sm text-[#A1A1AA]">
              {tournament.mode} · {tournament.gameCompatibility}
            </p>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Starts {new Date(tournament.startAt).toLocaleString()}
            </p>
          </Link>
        ))}
      </div>
    </PageShell>
  )
}
