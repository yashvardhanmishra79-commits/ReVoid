import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageShell } from '../components/common/PageShell.jsx'
import { getApiErrorMessage } from '../services/api.js'
import { getTournaments } from '../services/tournamentApi.js'

export default function Tournaments() {
  const [tournaments, setTournaments] = useState([])
  const [search, setSearch] = useState('')
  const [gameCompatibility, setGameCompatibility] = useState('')
  const [mode, setMode] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    const timer = setTimeout(
      async () => {
        setLoading(true)
        setError('')

        try {
          const data = await getTournaments({
            search,
            gameCompatibility,
            mode,
            status,
          })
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
      },
      search ? 250 : 0,
    )

    return () => {
      clearTimeout(timer)
      active = false
    }
  }, [search, gameCompatibility, mode, status])

  return (
    <PageShell
      eyebrow="Tournament hub"
      title="Upcoming competitions"
      description="Search real tournament data by game compatibility, mode and status."
    >
      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search tournaments"
          placeholder="Search tournaments"
          className="min-h-11 rounded-xl border border-[#272733] bg-[#09090D] px-4 text-sm text-[#F5F3FF] outline-none focus:border-[#8B5CF6]"
        />
        <select
          value={gameCompatibility}
          onChange={(event) => setGameCompatibility(event.target.value)}
          aria-label="Filter tournaments by game compatibility"
          className="min-h-11 rounded-xl border border-[#272733] bg-[#09090D] px-4 text-sm text-[#F5F3FF]"
        >
          <option value="">All compatibility</option>
          <option value="FFI">FFI</option>
          <option value="FFM">FFM</option>
          <option value="BOTH">BOTH</option>
        </select>
        <select
          value={mode}
          onChange={(event) => setMode(event.target.value)}
          aria-label="Filter tournaments by mode"
          className="min-h-11 rounded-xl border border-[#272733] bg-[#09090D] px-4 text-sm text-[#F5F3FF]"
        >
          <option value="">All modes</option>
          <option value="SOLO">Solo</option>
          <option value="DUO">Duo</option>
          <option value="SQUAD">Squad</option>
          <option value="CLASH_SQUAD">Clash Squad</option>
        </select>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          aria-label="Filter tournaments by status"
          className="min-h-11 rounded-xl border border-[#272733] bg-[#09090D] px-4 text-sm text-[#F5F3FF]"
        >
          <option value="">All public statuses</option>
          <option value="UPCOMING">Upcoming</option>
          <option value="REGISTRATION_OPEN">Registration open</option>
          <option value="ONGOING">Ongoing</option>
          <option value="COMPLETED">Completed</option>
        </select>
      </div>
      {loading ? (
        <p role="status" className="text-[#A1A1AA]">
          Loading tournaments…
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-[#FCA5A5]">
          {error}
        </p>
      ) : null}
      {!loading && !error && tournaments.length === 0 ? (
        <p className="text-[#A1A1AA]">No tournaments match these filters.</p>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {tournaments.map((tournament) => (
          <Link
            key={tournament.id}
            to={`/tournaments/${tournament.slug}`}
            className="card-border rounded-2xl p-5 hover:border-[#8B5CF6]/60"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#8B5CF6]">
                {tournament.gameCompatibility}
              </span>
              <span className="text-xs text-[#A1A1AA]">{tournament.status}</span>
            </div>
            <h2 className="mt-4 text-xl font-semibold text-[#F5F3FF]">{tournament.title}</h2>
            <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#A1A1AA]">
              {tournament.description}
            </p>
            <div className="mt-5 flex items-center justify-between border-t border-[#272733] pt-4 text-xs text-[#A1A1AA]">
              <span>{tournament.mode}</span>
              <span>{new Date(tournament.startAt).toLocaleDateString()}</span>
            </div>
          </Link>
        ))}
      </div>
    </PageShell>
  )
}
