import { useEffect, useState } from 'react'
import { PageShell } from '../components/common/PageShell.jsx'
import { getApiErrorMessage } from '../services/api.js'
import { getGlobalLeaderboard } from '../services/tournamentApi.js'

export default function Leaderboard() {
  const [standings, setStandings] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function load() {
      try {
        const data = await getGlobalLeaderboard()
        if (active) {
          setStandings(data)
        }
      } catch (requestError) {
        if (active) {
          setError(getApiErrorMessage(requestError, 'Unable to load leaderboard'))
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
      eyebrow="Rankings"
      title="Leaderboard preview"
      description="Verified tournament rankings from recorded match results."
    >
      <div className="card-border overflow-hidden rounded-2xl">
        {error ? (
          <p role="alert" className="px-5 py-5 text-[#FCA5A5]">
            {error}
          </p>
        ) : null}
        {loading ? (
          <p role="status" className="px-5 py-5 text-[#A1A1AA]">
            Loading standings…
          </p>
        ) : null}
        {!loading && !error && standings.length === 0 ? (
          <p className="px-5 py-5 text-[#A1A1AA]">No standings yet.</p>
        ) : null}
        {standings.map((row) => (
          <div
            key={row.rank}
            className="flex items-center justify-between border-b border-[#272733] px-5 py-5 last:border-0"
          >
            <span className="font-medium text-[#F5F3FF]">
              {row.rank}. {row.displayName}
            </span>
            <span className="text-sm text-[#A1A1AA]">
              {row.points} pts · {row.kills} kills
            </span>
          </div>
        ))}
      </div>
    </PageShell>
  )
}
