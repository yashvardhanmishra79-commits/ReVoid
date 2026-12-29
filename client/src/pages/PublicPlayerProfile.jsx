import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { PageShell } from '../components/common/PageShell.jsx'
import { getApiErrorMessage } from '../services/api.js'
import { getPublicPlayer } from '../services/tournamentApi.js'

export default function PublicPlayerProfile() {
  const { username } = useParams()
  const [player, setPlayer] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function load() {
      try {
        const data = await getPublicPlayer(username)
        if (active) {
          setPlayer(data)
        }
      } catch (requestError) {
        if (active) {
          setError(getApiErrorMessage(requestError, 'Unable to load player'))
        }
      }
    }

    void load()

    return () => {
      active = false
    }
  }, [username])

  if (error) {
    return (
      <PageShell eyebrow="Player" title="Player unavailable">
        <p role="alert" className="text-[#FCA5A5]">
          {error}
        </p>
      </PageShell>
    )
  }

  if (!player) {
    return (
      <PageShell eyebrow="Player" title="Loading player…">
        <p role="status" />
      </PageShell>
    )
  }

  return (
    <PageShell
      eyebrow="Public player"
      title={player.displayName || player.username}
      description={`@${player.username}`}
    >
      <div className="grid gap-6 lg:grid-cols-[0.7fr_1.3fr]">
        <div className="card-border rounded-2xl p-5 sm:p-6">
          {player.avatar ? (
            <img src={player.avatar} alt="" className="h-32 w-32 rounded-2xl object-cover" />
          ) : (
            <div className="flex h-32 w-32 items-center justify-center rounded-2xl bg-[#8B5CF6]/15 text-4xl font-semibold text-[#C4B5FD]">
              {player.username.slice(0, 1).toUpperCase()}
            </div>
          )}
          <p className="mt-5 text-sm text-[#A1A1AA]">{player.bio || 'No bio provided.'}</p>
          <p className="mt-4 text-sm text-[#A1A1AA]">IGN: {player.ign || 'Not set'}</p>
        </div>
        <div className="card-border rounded-2xl p-5 sm:p-6">
          <h2 className="text-xl font-semibold">Competitive statistics</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#272733] p-4">
              <p className="text-xs text-[#A1A1AA]">Matches</p>
              <p className="mt-2 text-2xl font-semibold">{player.stats.matches}</p>
            </div>
            <div className="rounded-xl border border-[#272733] p-4">
              <p className="text-xs text-[#A1A1AA]">Kills</p>
              <p className="mt-2 text-2xl font-semibold">{player.stats.kills}</p>
            </div>
            <div className="rounded-xl border border-[#272733] p-4">
              <p className="text-xs text-[#A1A1AA]">Points</p>
              <p className="mt-2 text-2xl font-semibold">{player.stats.points}</p>
            </div>
            <div className="rounded-xl border border-[#272733] p-4">
              <p className="text-xs text-[#A1A1AA]">Best placement</p>
              <p className="mt-2 text-2xl font-semibold">{player.stats.bestPlacement ?? '—'}</p>
            </div>
          </div>
          <p className="mt-5 text-sm text-[#A1A1AA]">
            Tournament registrations: {player.tournamentRegistrations}
          </p>
        </div>
      </div>
    </PageShell>
  )
}
