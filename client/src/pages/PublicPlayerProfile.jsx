import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { PageShell } from '../components/common/PageShell.jsx'
import { getApiErrorMessage } from '../services/api.js'
import { getPublicPlayer } from '../services/tournamentApi.js'

const themes = {
  violet: { border: 'border-[#8B5CF6]', text: 'text-[#C4B5FD]', glow: 'bg-[#8B5CF6]/15' },
  blue: { border: 'border-[#3B82F6]', text: 'text-[#93C5FD]', glow: 'bg-[#3B82F6]/15' },
  crimson: { border: 'border-[#E11D48]', text: 'text-[#FDA4AF]', glow: 'bg-[#E11D48]/15' },
  gold: { border: 'border-[#D97706]', text: 'text-[#FCD34D]', glow: 'bg-[#D97706]/15' },
}

export default function PublicPlayerProfile() {
  const { username } = useParams()
  const [profile, setProfile] = useState({ username: null, player: null, error: '' })
  const currentProfile = profile.username === username ? profile : { player: null, error: '' }
  const { player, error } = currentProfile

  useEffect(() => {
    let active = true

    async function load() {
      try {
        const data = await getPublicPlayer(username)
        if (active) setProfile({ username, player: data, error: '' })
      } catch (requestError) {
        if (active) {
          setProfile({
            username,
            player: null,
            error: getApiErrorMessage(requestError, 'Unable to load player'),
          })
        }
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [username])

  if (error)
    return (
      <PageShell eyebrow="Player" title="Player unavailable">
        <p role="alert" className="text-[#FCA5A5]">
          {error}
        </p>
      </PageShell>
    )
  if (!player)
    return (
      <PageShell eyebrow="Player" title="Loading player…">
        <p role="status" />
      </PageShell>
    )

  const theme = themes[player.profileTheme] ?? themes.violet
  const stats = [
    ['Matches', player.stats.matches],
    ['Kills', player.stats.kills],
    ['Points', player.stats.points],
    ['Best placement', player.stats.bestPlacement ?? '—'],
  ]

  return (
    <PageShell
      eyebrow="Public player"
      title={player.displayName || player.username}
      description={'@' + player.username}
    >
      <div className="grid gap-6 lg:grid-cols-[0.7fr_1.3fr]">
        <section className="card-border overflow-hidden rounded-2xl">
          <div className="relative h-36 bg-gradient-to-r from-[#24134B] via-[#31205E] to-[#102B4F]">
            {player.banner ? (
              <img src={player.banner} alt="" className="h-full w-full object-cover" />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-[#09090D]/70 to-transparent" />
          </div>
          <div className="p-5 sm:p-6">
            {player.avatar ? (
              <img
                src={player.avatar}
                alt=""
                className={
                  '-mt-16 h-28 w-28 rounded-2xl border-4 border-[#111018] object-cover ' +
                  theme.border
                }
              />
            ) : (
              <div
                className={
                  '-mt-16 flex h-28 w-28 items-center justify-center rounded-2xl border-4 border-[#111018] text-4xl font-semibold ' +
                  theme.glow +
                  ' ' +
                  theme.text
                }
              >
                {player.username.slice(0, 1).toUpperCase()}
              </div>
            )}
            <h2 className={'mt-5 text-xl font-semibold ' + theme.text}>
              {player.displayName || player.username}
            </h2>
            <p className="mt-1 text-sm text-[#A1A1AA]">@{player.username}</p>
            <p className="mt-5 text-sm leading-6 text-[#A1A1AA]">
              {player.bio || 'No bio provided.'}
            </p>
            <p className="mt-4 text-sm text-[#A1A1AA]">IGN: {player.ign || 'Not set'}</p>
            <p className="mt-2 text-xs text-[#71717A]">
              Player since {new Date(player.joinedAt).toLocaleDateString()}
            </p>
          </div>
        </section>
        <section className="card-border rounded-2xl p-5 sm:p-6">
          <h2 className="text-xl font-semibold">Competitive statistics</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {stats.map(([label, value]) => (
              <div key={label} className="rounded-xl border border-[#272733] p-4">
                <p className="text-xs text-[#A1A1AA]">{label}</p>
                <p className={'mt-2 text-2xl font-semibold ' + theme.text}>{value}</p>
              </div>
            ))}
          </div>
          <p className="mt-5 text-sm text-[#A1A1AA]">
            Tournament registrations: {player.tournamentRegistrations}
          </p>
        </section>
      </div>
    </PageShell>
  )
}
