import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FormAlert } from '../components/auth/FormAlert.jsx'
import { FormField } from '../components/auth/FormField.jsx'
import { PageShell } from '../components/common/PageShell.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { getApiErrorMessage } from '../services/api.js'
import {
  cancelTournamentRegistration,
  getTournament,
  getTournamentLeaderboard,
  getTournamentMatches,
  getTournamentParticipants,
  getMyTournamentRegistration,
  registerForTournament,
} from '../services/tournamentApi.js'

export default function TournamentDetail() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const userId = user?.id
  const [tournament, setTournament] = useState(null)
  const [participants, setParticipants] = useState([])
  const [myRegistration, setMyRegistration] = useState(null)
  const [matches, setMatches] = useState([])
  const [standings, setStandings] = useState([])
  const [teamName, setTeamName] = useState('')
  const [teamMembers, setTeamMembers] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [registrationOpen, setRegistrationOpen] = useState(false)

  useEffect(() => {
    let active = true
    let closeRegistrationTimer

    async function load() {
      setLoading(true)
      setError('')
      setTournament(null)
      setParticipants([])
      setMatches([])
      setStandings([])
      setMyRegistration(null)
      setRegistrationOpen(false)

      try {
        const data = await getTournament(slug)
        if (!active) {
          return
        }
        setTournament(data)
        const registrationClosesAt = new Date(data.registrationEndsAt).getTime()
        const closeRegistration = () => {
          const remaining = registrationClosesAt - Date.now()
          if (remaining <= 0) {
            setRegistrationOpen(false)
            return
          }
          closeRegistrationTimer = window.setTimeout(
            closeRegistration,
            Math.min(remaining, 2_147_000_000),
          )
        }
        setRegistrationOpen(
          data.status === 'REGISTRATION_OPEN' && registrationClosesAt > Date.now(),
        )
        if (data.status === 'REGISTRATION_OPEN') closeRegistration()
        const [participantData, matchData, standingData, registrationData] = await Promise.all([
          getTournamentParticipants(data.id),
          getTournamentMatches(data.id),
          getTournamentLeaderboard(data.id),
          userId ? getMyTournamentRegistration(data.id) : Promise.resolve(null),
        ])
        if (active) {
          setParticipants(participantData)
          setMatches(matchData)
          setStandings(standingData)
          setMyRegistration(registrationData)
        }
      } catch (requestError) {
        if (active) {
          setError(getApiErrorMessage(requestError, 'Unable to load tournament'))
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
      window.clearTimeout(closeRegistrationTimer)
    }
  }, [slug, userId])

  async function register(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!user) {
      navigate('/login', { state: { from: { pathname: `/tournaments/${slug}` } } })
      return
    }

    setSubmitting(true)

    try {
      const registration = await registerForTournament(tournament.id, {
        teamName: teamName || undefined,
        teamMembers: teamMembers
          .split(',')
          .map((member) => member.trim().toLowerCase())
          .filter(Boolean),
      })
      setMyRegistration(registration)
      setSuccess(
        registration.status === 'WAITLISTED'
          ? 'You have been added to the waitlist.'
          : 'Tournament registration submitted.',
      )
      setParticipants(await getTournamentParticipants(tournament.id))
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to register'))
    } finally {
      setSubmitting(false)
    }
  }

  async function cancelRegistration() {
    if (cancelling || submitting) return
    setError('')
    setSuccess('')
    setCancelling(true)

    try {
      await cancelTournamentRegistration(tournament.id)
      setMyRegistration(null)
      setSuccess('Registration cancelled.')
      setParticipants(await getTournamentParticipants(tournament.id))
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to cancel registration'))
    } finally {
      setCancelling(false)
    }
  }

  if (loading) {
    return (
      <PageShell eyebrow="Tournament" title="Loading tournament…">
        <p role="status" />
      </PageShell>
    )
  }

  if (error && !tournament) {
    return (
      <PageShell eyebrow="Tournament" title="Tournament unavailable">
        <FormAlert>{error}</FormAlert>
      </PageShell>
    )
  }

  const isRegistered = ['REGISTERED', 'WAITLISTED'].includes(myRegistration?.status)
  const isWaitlisted = myRegistration?.status === 'WAITLISTED'
  return (
    <PageShell
      eyebrow={tournament.gameCompatibility}
      title={tournament.title}
      description={tournament.description}
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_0.75fr]">
        <div className="space-y-6">
          <div className="card-border rounded-2xl p-5 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-[#A1A1AA]">Mode</p>
                <p className="mt-1 font-medium">{tournament.mode}</p>
              </div>
              <div>
                <p className="text-xs text-[#A1A1AA]">Status</p>
                <p className="mt-1 font-medium">{tournament.status}</p>
              </div>
              <div>
                <p className="text-xs text-[#A1A1AA]">Tournament starts</p>
                <p className="mt-1 font-medium">{new Date(tournament.startAt).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-[#A1A1AA]">Registration closes</p>
                <p className="mt-1 font-medium">
                  {new Date(tournament.registrationEndsAt).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#A1A1AA]">Capacity</p>
                <p className="mt-1 font-medium">
                  {tournament.registeredCount ?? 0} / {tournament.maxParticipants}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#A1A1AA]">Entry fee</p>
                <p className="mt-1 font-medium">
                  {tournament.entryFee > 0 ? 'Paid entry unavailable' : 'Free'}
                </p>
              </div>
            </div>
          </div>
          <div className="card-border rounded-2xl p-5 sm:p-6">
            <h2 className="text-xl font-semibold">Rules</h2>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-[#A1A1AA]">
              {tournament.rules || 'No rules have been published.'}
            </p>
          </div>
          <div className="card-border rounded-2xl p-5 sm:p-6">
            <h2 className="text-xl font-semibold">Match schedule</h2>
            <div className="mt-4 space-y-3">
              {matches.length === 0 ? (
                <p className="text-sm text-[#A1A1AA]">No matches scheduled.</p>
              ) : null}
              {matches.map((match) => (
                <div key={match.id} className="rounded-xl border border-[#272733] p-4">
                  <p className="font-medium">
                    {match.stage} — Match {match.matchNumber}
                  </p>
                  <p className="mt-2 text-sm text-[#A1A1AA]">
                    {new Date(match.scheduledAt).toLocaleString()} · {match.status}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
        <aside className="space-y-6">
          <div className="card-border rounded-2xl p-5 sm:p-6">
            <h2 className="text-xl font-semibold">Registration</h2>
            {error ? (
              <div className="mt-4">
                <FormAlert>{error}</FormAlert>
              </div>
            ) : null}
            {success ? (
              <div className="mt-4">
                <FormAlert type="success">{success}</FormAlert>
              </div>
            ) : null}
            {isRegistered ? (
              <>
                {isWaitlisted ? (
                  <p className="mt-4 text-sm text-[#FCD34D]">
                    You are on the waitlist. An administrator can move you into an available slot.
                  </p>
                ) : null}
                <button
                  type="button"
                  onClick={cancelRegistration}
                  disabled={cancelling}
                  aria-busy={cancelling}
                  className="mt-5 min-h-11 rounded-xl border border-[#FCA5A5]/40 px-5 py-3 text-sm font-semibold text-[#FCA5A5] disabled:cursor-wait disabled:opacity-60"
                >
                  {cancelling ? 'Cancelling…' : 'Cancel registration'}
                </button>
              </>
            ) : (
              <form onSubmit={register} className="mt-5 space-y-4">
                {tournament.mode !== 'SOLO' ? (
                  <>
                    <FormField
                      id="team-name"
                      label="Team name"
                      required
                      value={teamName}
                      onChange={(event) => setTeamName(event.target.value)}
                    />
                    <FormField
                      id="team-members"
                      label="Teammate usernames"
                      required
                      value={teamMembers}
                      onChange={(event) => setTeamMembers(event.target.value)}
                      hint={`Enter ${tournament.mode === 'DUO' ? '1' : '3'} comma-separated existing usernames.`}
                    />
                  </>
                ) : null}
                <button
                  type="submit"
                  disabled={submitting || tournament.entryFee > 0 || !registrationOpen}
                  className="min-h-11 w-full rounded-xl bg-[#8B5CF6] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {submitting
                    ? 'Registering…'
                    : tournament.entryFee > 0
                      ? 'Paid entry unavailable'
                      : registrationOpen
                        ? 'Register'
                        : 'Registration closed'}
                </button>
              </form>
            )}
          </div>
          <div className="card-border rounded-2xl p-5 sm:p-6">
            <h2 className="text-xl font-semibold">Standings</h2>
            <div className="mt-4 space-y-3">
              {standings.length === 0 ? (
                <p className="text-sm text-[#A1A1AA]">No results yet.</p>
              ) : null}
              {standings.slice(0, 10).map((row) => (
                <div
                  key={row.registrationId}
                  className="flex items-center justify-between border-b border-[#272733] pb-3 text-sm"
                >
                  <span>
                    {row.rank}. {row.displayName}
                  </span>
                  <span className="text-[#C4B5FD]">{row.points} pts</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card-border rounded-2xl p-5 sm:p-6">
            <h2 className="text-xl font-semibold">Participants</h2>
            <div className="mt-4 space-y-2">
              {participants.length === 0 ? (
                <p className="text-sm text-[#A1A1AA]">No participants yet.</p>
              ) : null}
              {participants.slice(0, 20).map((participant) => (
                <Link
                  key={participant.id}
                  to={`/players/${participant.user?.username}`}
                  className="block text-sm text-[#C4B5FD]"
                >
                  {participant.user?.displayName || participant.user?.username}
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </PageShell>
  )
}
