import { useCallback, useEffect, useState } from 'react'
import { getApiErrorMessage } from '../../services/api.js'
import {
  createMatch,
  createTournament,
  deleteTournament,
  getAdminAudit,
  getAdminOverview,
  getAdminUsers,
  getAdminTournaments,
  getTournamentMatches,
  getTournamentRegistrations,
  saveMatchResults,
  updateMatch,
  updateAdminUserRole,
  updateAdminUserStatus,
  updateRegistrationStatus,
  updateTournament,
} from '../../services/tournamentApi.js'

function toDateTimeLocalValue(value) {
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

function toIsoDateTime(value) {
  const date = new Date(value)
  return Number.isFinite(date.getTime()) ? date.toISOString() : null
}

export function AdminDashboard() {
  const [tab, setTab] = useState('overview')
  const [overview, setOverview] = useState(null)
  const [tournaments, setTournaments] = useState([])
  const [users, setUsers] = useState([])
  const [audit, setAudit] = useState([])
  const [participants, setParticipants] = useState([])
  const [participantsTournamentId, setParticipantsTournamentId] = useState('')
  const [participantsLoading, setParticipantsLoading] = useState(false)
  const [scheduleEdits, setScheduleEdits] = useState({})
  const [updatingScheduleId, setUpdatingScheduleId] = useState('')
  const [matchManagementTournaments, setMatchManagementTournaments] = useState([])
  const [managedMatches, setManagedMatches] = useState([])
  const [matchScheduleEdits, setMatchScheduleEdits] = useState({})
  const [matchRegistrations, setMatchRegistrations] = useState([])
  const [selectedMatchTournamentId, setSelectedMatchTournamentId] = useState('')
  const [loadingMatchManagement, setLoadingMatchManagement] = useState(false)
  const [updatingMatchId, setUpdatingMatchId] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const [submittingMatch, setSubmittingMatch] = useState(false)
  const [submittingResult, setSubmittingResult] = useState(false)
  const [updatingRegistrationId, setUpdatingRegistrationId] = useState('')
  const [updatingTournamentId, setUpdatingTournamentId] = useState('')
  const [userSearchInput, setUserSearchInput] = useState('')
  const [userSearch, setUserSearch] = useState('')
  const [userActiveFilter, setUserActiveFilter] = useState('')
  const [userPage, setUserPage] = useState(1)
  const [form, setForm] = useState({
    title: '',
    slug: '',
    description: '',
    gameCompatibility: 'FFI',
    mode: 'SOLO',
    status: 'DRAFT',
    startAt: '',
    registrationEndsAt: '',
    maxParticipants: 64,
    entryFee: 0,
    rules: '',
  })
  const [matchForm, setMatchForm] = useState({
    tournamentId: '',
    stage: 'Main Stage',
    matchNumber: 1,
    scheduledAt: '',
  })
  const [resultForm, setResultForm] = useState({
    matchId: '',
    registrationId: '',
    placement: 1,
    kills: 0,
    points: 0,
  })

  const selectedMatchTournament = matchManagementTournaments.find(
    (tournament) => tournament.id === selectedMatchTournamentId,
  )
  const matchTournamentMatches = managedMatches

  async function loadOverview() {
    setLoading(true)
    setError('')
    try {
      setOverview(await getAdminOverview())
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to load overview'))
    } finally {
      setLoading(false)
    }
  }

  async function loadTournaments() {
    setLoading(true)
    setError('')
    try {
      setTournaments(await getAdminTournaments())
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to load tournaments'))
    } finally {
      setLoading(false)
    }
  }

  const loadUsers = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setUsers(
        await getAdminUsers({
          search: userSearch || undefined,
          isActive: userActiveFilter || undefined,
          page: userPage,
        }),
      )
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to load users'))
    } finally {
      setLoading(false)
    }
  }, [userActiveFilter, userPage, userSearch])

  async function loadAudit() {
    setLoading(true)
    setError('')
    try {
      setAudit(await getAdminAudit())
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to load audit log'))
    } finally {
      setLoading(false)
    }
  }

  const loadMatchManagement = useCallback(async (tournamentId) => {
    setSelectedMatchTournamentId(tournamentId)
    setMatchForm((current) => ({ ...current, tournamentId }))
    setMatchScheduleEdits({})
    setResultForm((current) => ({ ...current, matchId: '', registrationId: '' }))
    if (!tournamentId) {
      setManagedMatches([])
      setMatchRegistrations([])
      return
    }

    setLoadingMatchManagement(true)
    setError('')
    try {
      const [matches, registrations] = await Promise.all([
        getTournamentMatches(tournamentId),
        getTournamentRegistrations(tournamentId),
      ])
      setManagedMatches(matches)
      setMatchRegistrations(registrations)
      setResultForm((current) => ({
        ...current,
        matchId: matches[0]?.id ?? '',
        registrationId:
          registrations.find((registration) => registration.status === 'REGISTERED')?.id ?? '',
      }))
    } catch (requestError) {
      setManagedMatches([])
      setMatchRegistrations([])
      setError(getApiErrorMessage(requestError, 'Unable to load tournament match information'))
    } finally {
      setLoadingMatchManagement(false)
    }
  }, [])

  const loadMatchManagementTournaments = useCallback(async () => {
    setLoadingMatchManagement(true)
    setError('')
    try {
      const availableTournaments = await getAdminTournaments({ limit: 100 })
      setMatchManagementTournaments(availableTournaments)
      const nextTournamentId = availableTournaments.some(
        (tournament) => tournament.id === selectedMatchTournamentId,
      )
        ? selectedMatchTournamentId
        : (availableTournaments[0]?.id ?? '')
      await loadMatchManagement(nextTournamentId)
    } catch (requestError) {
      setMatchManagementTournaments([])
      setManagedMatches([])
      setMatchRegistrations([])
      setError(getApiErrorMessage(requestError, 'Unable to load tournaments for match management'))
    } finally {
      setLoadingMatchManagement(false)
    }
  }, [loadMatchManagement, selectedMatchTournamentId])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (tab === 'overview') {
        void loadOverview()
      } else if (tab === 'tournaments') {
        void loadTournaments()
      } else if (tab === 'users') {
        void loadUsers()
      } else if (tab === 'audit') {
        void loadAudit()
      } else if (tab === 'matches') {
        void loadMatchManagementTournaments()
      }
    }, 0)

    return () => {
      clearTimeout(timer)
    }
  }, [tab, loadUsers, loadMatchManagementTournaments, userSearch, userActiveFilter, userPage])

  function updateForm(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function submitTournament(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    const startAt = toIsoDateTime(form.startAt)
    const registrationEndsAt = toIsoDateTime(form.registrationEndsAt)
    if (!startAt || !registrationEndsAt) {
      setError('Enter both a tournament start time and a registration closing time.')
      return
    }
    if (registrationEndsAt > startAt) {
      setError('Registration must close on or before the tournament start time.')
      return
    }
    setLoading(true)
    try {
      await createTournament({
        ...form,
        maxParticipants: Number(form.maxParticipants),
        entryFee: Number(form.entryFee),
        startAt,
        registrationEndsAt,
      })
      setSuccess('Tournament created.')
      await loadTournaments()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to create tournament'))
    } finally {
      setLoading(false)
    }
  }

  async function editTournament(tournament, status) {
    if (status === tournament.status || updatingTournamentId === tournament.id) return
    setError('')
    setSuccess('')
    setUpdatingTournamentId(tournament.id)
    try {
      await updateTournament(tournament.id, { status })
      setSuccess('Tournament updated.')
      await loadTournaments()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to update tournament'))
    } finally {
      setUpdatingTournamentId('')
    }
  }

  function tournamentScheduleDraft(tournament) {
    return (
      scheduleEdits[tournament.id] ?? {
        startAt: toDateTimeLocalValue(tournament.startAt),
        registrationEndsAt: toDateTimeLocalValue(tournament.registrationEndsAt),
      }
    )
  }

  async function saveTournamentSchedule(tournament) {
    const draft = tournamentScheduleDraft(tournament)
    const startAt = toIsoDateTime(draft.startAt)
    const registrationEndsAt = toIsoDateTime(draft.registrationEndsAt)
    if (!startAt || !registrationEndsAt) {
      setError('Enter both a tournament start time and a registration closing time.')
      return
    }
    if (registrationEndsAt > startAt) {
      setError('Registration must close on or before the tournament start time.')
      return
    }

    setError('')
    setSuccess('')
    setUpdatingScheduleId(tournament.id)
    try {
      await updateTournament(tournament.id, { startAt, registrationEndsAt })
      setScheduleEdits((current) => ({ ...current, [tournament.id]: draft }))
      await loadTournaments()
      setSuccess('Tournament schedule updated.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to update tournament schedule'))
    } finally {
      setUpdatingScheduleId('')
    }
  }

  async function removeTournament(tournament) {
    if (!window.confirm(`Delete ${tournament.title}?`)) {
      return
    }
    setError('')
    setSuccess('')
    try {
      await deleteTournament(tournament.id)
      setSuccess('Tournament deleted.')
      await loadTournaments()
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to delete tournament'))
    }
  }

  async function loadParticipants(tournamentId) {
    setError('')
    setParticipantsTournamentId(tournamentId)
    setParticipants([])
    setParticipantsLoading(true)
    try {
      setParticipants(await getTournamentRegistrations(tournamentId))
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to load participants'))
    } finally {
      setParticipantsLoading(false)
    }
  }

  async function changeRegistration(registrationId, status) {
    setError('')
    setUpdatingRegistrationId(registrationId)
    try {
      await updateRegistrationStatus(registrationId, status)
      setParticipants((current) =>
        current.map((participant) =>
          participant.id === registrationId ? { ...participant, status } : participant,
        ),
      )
      setSuccess('Participant status updated.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to update participant'))
    } finally {
      setUpdatingRegistrationId('')
    }
  }

  async function submitMatch(event) {
    event.preventDefault()
    if (submittingMatch) return
    if (!selectedMatchTournamentId) {
      setError('Choose the tournament this match belongs to.')
      return
    }
    setError('')
    setSuccess('')
    setSubmittingMatch(true)
    try {
      await createMatch(selectedMatchTournamentId, {
        stage: matchForm.stage,
        matchNumber: Number(matchForm.matchNumber),
        scheduledAt: new Date(matchForm.scheduledAt).toISOString(),
      })
      await loadMatchManagement(selectedMatchTournamentId)
      setSuccess(
        `${selectedMatchTournament?.title}: ${matchForm.stage}, match ${matchForm.matchNumber} scheduled.`,
      )
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to create match'))
    } finally {
      setSubmittingMatch(false)
    }
  }

  async function submitResult(event) {
    event.preventDefault()
    if (submittingResult) return
    setError('')
    setSuccess('')
    setSubmittingResult(true)
    try {
      await saveMatchResults(resultForm.matchId, [
        {
          registrationId: resultForm.registrationId,
          placement: Number(resultForm.placement),
          kills: Number(resultForm.kills),
          points: Number(resultForm.points),
        },
      ])
      await loadMatchManagement(selectedMatchTournamentId)
      setSuccess('Result saved for this tournament registration and added to tournament standings.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to save result'))
    } finally {
      setSubmittingResult(false)
    }
  }

  async function changeMatchStatus(matchId, status) {
    const currentMatch = managedMatches.find((match) => match.id === matchId)
    if (!currentMatch || currentMatch.status === status || updatingMatchId === matchId) return
    setError('')
    setSuccess('')
    setUpdatingMatchId(matchId)
    try {
      await updateMatch(matchId, { status })
      await loadMatchManagement(selectedMatchTournamentId)
      setSuccess('Tournament match status updated.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to update tournament match'))
    } finally {
      setUpdatingMatchId('')
    }
  }

  async function saveMatchSchedule(match) {
    const scheduledAt = toIsoDateTime(
      matchScheduleEdits[match.id] ?? toDateTimeLocalValue(match.scheduledAt),
    )
    if (!scheduledAt) {
      setError('Enter a valid scheduled match time.')
      return
    }
    setError('')
    setSuccess('')
    setUpdatingMatchId(match.id)
    try {
      await updateMatch(match.id, { scheduledAt })
      await loadMatchManagement(selectedMatchTournamentId)
      setSuccess('Tournament match schedule updated.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to update match schedule'))
    } finally {
      setUpdatingMatchId('')
    }
  }

  async function changeRole(id, role) {
    setError('')
    try {
      await updateAdminUserRole(id, role)
      setUsers((current) =>
        current.map((account) => (account.id === id ? { ...account, role } : account)),
      )
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to update role'))
    }
  }

  async function changeStatus(id, isActive) {
    setError('')
    try {
      await updateAdminUserStatus(id, isActive)
      setUsers((current) =>
        current.map((account) => (account.id === id ? { ...account, isActive } : account)),
      )
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to update status'))
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Admin sections">
        {['overview', 'tournaments', 'users', 'audit', 'matches'].map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => setTab(name)}
            aria-pressed={tab === name}
            className={`min-h-11 rounded-xl border px-4 py-2 text-sm ${tab === name ? 'border-[#8B5CF6] bg-[#8B5CF6]/15 text-[#C4B5FD]' : 'border-[#272733] text-[#A1A1AA]'}`}
          >
            {name === 'matches' ? 'Tournament matches' : name[0].toUpperCase() + name.slice(1)}
          </button>
        ))}
      </div>
      {error ? (
        <p role="alert" className="mb-5 text-[#FCA5A5]">
          {error}
        </p>
      ) : null}
      {success ? (
        <p role="status" className="mb-5 text-[#C4B5FD]">
          {success}
        </p>
      ) : null}
      {loading ? (
        <p role="status" className="text-[#A1A1AA]">
          Loading…
        </p>
      ) : null}
      {tab === 'overview' && overview ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(overview).map(([label, value]) => (
            <div key={label} className="card-border rounded-2xl p-5">
              <p className="text-xs uppercase tracking-wider text-[#A1A1AA]">{label}</p>
              <p className="mt-3 text-3xl font-semibold">{value}</p>
            </div>
          ))}
        </div>
      ) : null}
      {tab === 'tournaments' ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_0.85fr]">
          <div className="space-y-4">
            {!loading && !error && tournaments.length === 0 ? (
              <p className="card-border rounded-2xl p-5 text-sm text-[#A1A1AA]">
                No tournaments have been created yet.
              </p>
            ) : null}
            {tournaments.map((tournament) => (
              <div key={tournament.id} className="card-border rounded-2xl p-5">
                <h2 className="text-lg font-semibold">{tournament.title}</h2>
                <p className="mt-2 text-sm text-[#A1A1AA]">
                  {tournament.status} · {tournament.mode} · {tournament.gameCompatibility}
                </p>
                <p className="mt-3 text-sm text-[#A1A1AA]">
                  Tournament starts: {new Date(tournament.startAt).toLocaleString()}
                  <br />
                  Registration closes: {new Date(tournament.registrationEndsAt).toLocaleString()}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <label className="flex min-h-11 items-center gap-2 rounded-xl border border-[#272733] px-3 text-xs text-[#A1A1AA]">
                    Status
                    <select
                      aria-label={`Change ${tournament.title} status`}
                      value={tournament.status}
                      disabled={updatingTournamentId === tournament.id}
                      onChange={(event) => editTournament(tournament, event.target.value)}
                      className="min-h-9 max-w-48 bg-[#09090D] px-2 text-sm text-[#F5F3FF]"
                    >
                      {[
                        tournament.status,
                        ...({
                          DRAFT: ['UPCOMING', 'CANCELLED'],
                          UPCOMING: ['REGISTRATION_OPEN', 'CANCELLED'],
                          REGISTRATION_OPEN: ['UPCOMING', 'ONGOING', 'CANCELLED'],
                          ONGOING: ['COMPLETED', 'CANCELLED'],
                        }[tournament.status] ?? []),
                      ].map((status) => (
                        <option key={status}>{status}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={() => removeTournament(tournament)}
                    className="min-h-11 rounded-xl border border-[#FCA5A5]/40 px-4 text-sm text-[#FCA5A5]"
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => loadParticipants(tournament.id)}
                    className="min-h-11 rounded-xl border border-[#272733] px-4 text-sm text-[#A1A1AA]"
                  >
                    Participants
                  </button>
                </div>
                <details className="mt-4 rounded-xl border border-[#272733] p-4">
                  <summary className="cursor-pointer text-sm font-medium">
                    Edit tournament dates
                  </summary>
                  <div className="mt-4 space-y-3">
                    <label className="block text-sm text-[#A1A1AA]">
                      Tournament start date and time
                      <span className="mt-1 block text-xs">
                        When the tournament is scheduled to begin.
                      </span>
                      <input
                        type="datetime-local"
                        value={tournamentScheduleDraft(tournament).startAt}
                        onChange={(event) =>
                          setScheduleEdits((current) => ({
                            ...current,
                            [tournament.id]: {
                              ...tournamentScheduleDraft(tournament),
                              startAt: event.target.value,
                            },
                          }))
                        }
                        className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-3 text-[#F5F3FF]"
                      />
                    </label>
                    <label className="block text-sm text-[#A1A1AA]">
                      Registration closing date and time
                      <span className="mt-1 block text-xs">
                        Players must register by this time; it must be on or before the tournament
                        start.
                      </span>
                      <input
                        type="datetime-local"
                        max={tournamentScheduleDraft(tournament).startAt || undefined}
                        value={tournamentScheduleDraft(tournament).registrationEndsAt}
                        onChange={(event) =>
                          setScheduleEdits((current) => ({
                            ...current,
                            [tournament.id]: {
                              ...tournamentScheduleDraft(tournament),
                              registrationEndsAt: event.target.value,
                            },
                          }))
                        }
                        className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-3 text-[#F5F3FF]"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={updatingScheduleId === tournament.id}
                      onClick={() => saveTournamentSchedule(tournament)}
                      className="min-h-11 rounded-xl border border-[#272733] px-4 text-sm disabled:opacity-60"
                    >
                      {updatingScheduleId === tournament.id ? 'Saving dates…' : 'Save dates'}
                    </button>
                  </div>
                </details>
              </div>
            ))}
          </div>
          <form
            onSubmit={submitTournament}
            className="card-border space-y-4 rounded-2xl p-5 sm:p-6"
          >
            <h2 className="text-xl font-semibold">Create tournament</h2>
            {['title', 'slug', 'description', 'rules'].map((name) => (
              <label key={name} className="block text-sm text-[#A1A1AA]">
                {name}
                {name === 'description' || name === 'rules' ? (
                  <textarea
                    name={name}
                    value={form[name]}
                    onChange={updateForm}
                    className="mt-2 min-h-24 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 py-3 text-[#F5F3FF]"
                  />
                ) : (
                  <input
                    name={name}
                    value={form[name]}
                    onChange={updateForm}
                    className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 text-[#F5F3FF]"
                  />
                )}
              </label>
            ))}
            <select
              name="gameCompatibility"
              value={form.gameCompatibility}
              onChange={updateForm}
              aria-label="Game compatibility"
              className="min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 text-[#F5F3FF]"
            >
              <option>FFI</option>
              <option>FFM</option>
              <option>BOTH</option>
            </select>
            <select
              name="mode"
              value={form.mode}
              onChange={updateForm}
              aria-label="Tournament mode"
              className="min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 text-[#F5F3FF]"
            >
              <option>SOLO</option>
              <option>DUO</option>
              <option>SQUAD</option>
              <option>CLASH_SQUAD</option>
            </select>
            <select
              name="status"
              value={form.status}
              onChange={updateForm}
              aria-label="Initial tournament status"
              className="min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 text-[#F5F3FF]"
            >
              <option>DRAFT</option>
              <option>UPCOMING</option>
            </select>
            <label className="block text-sm text-[#A1A1AA]">
              Tournament start date and time
              <span className="mt-1 block text-xs">When the tournament is scheduled to begin.</span>
              <input
                name="startAt"
                type="datetime-local"
                value={form.startAt}
                onChange={updateForm}
                required
                className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 text-[#F5F3FF]"
              />
            </label>
            <label className="block text-sm text-[#A1A1AA]">
              Registration closing date and time
              <span className="mt-1 block text-xs">
                Players must register by this time; it must be on or before the tournament start.
              </span>
              <input
                name="registrationEndsAt"
                type="datetime-local"
                max={form.startAt || undefined}
                value={form.registrationEndsAt}
                onChange={updateForm}
                required
                className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 text-[#F5F3FF]"
              />
            </label>
            <input
              name="maxParticipants"
              type="number"
              min="1"
              value={form.maxParticipants}
              onChange={updateForm}
              aria-label="Maximum participants"
              className="min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 text-[#F5F3FF]"
            />
            <p className="rounded-xl border border-[#272733] px-4 py-3 text-sm text-[#A1A1AA]">
              Free entry only. Paid registration is disabled until payment processing is integrated.
            </p>
            <button
              type="submit"
              disabled={loading}
              className="min-h-11 w-full rounded-xl bg-[#8B5CF6] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
            >
              Create tournament
            </button>
          </form>
          {participantsTournamentId ? (
            <div className="card-border rounded-2xl p-5 lg:col-span-2">
              <h2 className="text-xl font-semibold">Participants</h2>
              <div className="mt-4 space-y-3">
                {participants.length === 0 ? (
                  <p role="status" className="text-sm text-[#A1A1AA]">
                    {participantsLoading
                      ? 'Loading participants…'
                      : 'No active registrations for this tournament.'}
                  </p>
                ) : null}
                {participants.map((participant) => (
                  <div
                    key={participant.id}
                    className="flex flex-wrap items-center justify-between gap-3 border-b border-[#272733] pb-3"
                  >
                    <span>{participant.user?.displayName || participant.user?.username}</span>
                    <select
                      value={participant.status}
                      disabled={updatingRegistrationId === participant.id}
                      onChange={(event) => changeRegistration(participant.id, event.target.value)}
                      aria-label={`Registration status for ${participant.user?.username || participant.user?.displayName || 'player'}`}
                      className="min-h-11 rounded-xl border border-[#272733] bg-[#09090D] px-3 text-sm text-[#F5F3FF]"
                    >
                      <option>REGISTERED</option>
                      <option>WAITLISTED</option>
                      <option>CANCELLED</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
      {tab === 'users' ? (
        <div>
          <form
            className="mb-4 flex flex-col gap-3 sm:flex-row"
            onSubmit={(event) => {
              event.preventDefault()
              setUserPage(1)
              setUserSearch(userSearchInput.trim())
            }}
          >
            <label className="sr-only" htmlFor="admin-user-search">
              Search players
            </label>
            <input
              id="admin-user-search"
              value={userSearchInput}
              onChange={(event) => setUserSearchInput(event.target.value)}
              placeholder="Search username or email"
              maxLength={80}
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-[#272733] bg-[#09090D] px-4 text-sm"
            />
            <label className="sr-only" htmlFor="admin-user-active">
              Filter by account status
            </label>
            <select
              id="admin-user-active"
              value={userActiveFilter}
              onChange={(event) => {
                setUserPage(1)
                setUserActiveFilter(event.target.value)
              }}
              className="min-h-11 rounded-xl border border-[#272733] bg-[#09090D] px-4 text-sm"
            >
              <option value="">All account states</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
            <button
              type="submit"
              className="min-h-11 rounded-xl bg-[#8B5CF6] px-5 text-sm font-semibold text-white"
            >
              Search
            </button>
          </form>
          <div className="mb-4 space-y-3 md:hidden">
            {users.map((account) => (
              <article key={account.id} className="card-border rounded-2xl p-4">
                <div className="mb-4 min-w-0">
                  <h2 className="break-words font-medium">{account.username}</h2>
                  <p className="break-all text-xs text-[#A1A1AA]">{account.email}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs text-[#A1A1AA]">
                    Role
                    <select
                      value={account.role}
                      onChange={(event) => changeRole(account.id, event.target.value)}
                      aria-label={`Role for ${account.username}`}
                      className="mt-1 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-2 text-xs text-[#F5F3FF]"
                    >
                      <option>USER</option>
                      <option>SUPER_ADMIN</option>
                    </select>
                  </label>
                  <div className="text-xs text-[#A1A1AA]">
                    <span className="block">Account status</span>
                    <button
                      type="button"
                      onClick={() => changeStatus(account.id, !account.isActive)}
                      className="mt-1 min-h-11 w-full rounded-xl border border-[#272733] px-2 text-xs text-[#F5F3FF]"
                      aria-label={`${account.isActive ? 'Deactivate' : 'Activate'} ${account.username}`}
                    >
                      {account.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </div>
                </div>
                <p className="mt-3 text-xs text-[#A1A1AA]">
                  Email: {account.isEmailVerified ? 'Verified' : 'Not verified'}
                </p>
              </article>
            ))}
          </div>
          <div className="card-border hidden overflow-x-auto rounded-2xl md:block">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#272733] text-[#A1A1AA]">
                  <th className="p-4">User</th>
                  <th>Role</th>
                  <th>Active</th>
                  <th>Verified</th>
                </tr>
              </thead>
              <tbody>
                {users.map((account) => (
                  <tr key={account.id} className="border-b border-[#272733] last:border-0">
                    <td className="p-4">
                      <p className="font-medium">{account.username}</p>
                      <p className="text-xs text-[#A1A1AA]">{account.email}</p>
                    </td>
                    <td>
                      <select
                        value={account.role}
                        onChange={(event) => changeRole(account.id, event.target.value)}
                        className="min-h-11 rounded-xl border border-[#272733] bg-[#09090D] px-3"
                      >
                        <option>USER</option>
                        <option>SUPER_ADMIN</option>
                      </select>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => changeStatus(account.id, !account.isActive)}
                        className="min-h-11 rounded-xl border border-[#272733] px-3"
                      >
                        {account.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="p-4">{account.isEmailVerified ? 'Yes' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {users.length === 0 ? (
              <p className="p-5 text-sm text-[#A1A1AA]">No users match these filters.</p>
            ) : null}
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={userPage <= 1 || loading}
              onClick={() => setUserPage((page) => Math.max(1, page - 1))}
              className="min-h-11 rounded-xl border border-[#272733] px-4 text-sm disabled:opacity-50"
            >
              Previous
            </button>
            <span className="text-sm text-[#A1A1AA]">Page {userPage}</span>
            <button
              type="button"
              disabled={users.length < 100 || loading}
              onClick={() => setUserPage((page) => page + 1)}
              className="min-h-11 rounded-xl border border-[#272733] px-4 text-sm disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
      {tab === 'audit' ? (
        <div className="card-border rounded-2xl p-5">
          {!loading && !error && audit.length === 0 ? (
            <p className="text-sm text-[#A1A1AA]">No administrative activity has been recorded.</p>
          ) : null}
          {audit.map((log) => (
            <div key={log.id} className="border-b border-[#272733] py-4 last:border-0">
              <p className="font-medium">{log.action}</p>
              <p className="mt-1 text-sm text-[#A1A1AA]">
                {log.actor} · {log.targetType} · {new Date(log.createdAt).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      ) : null}
      {tab === 'matches' ? (
        <section aria-labelledby="tournament-matches-heading">
          <h2 id="tournament-matches-heading" className="text-xl font-semibold">
            Tournament match management
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-[#A1A1AA]">
            Schedule matches within a tournament and record each registered player or team&apos;s
            placement, kills and points. Saved results contribute to tournament standings. Matches
            do not assign participants or generate brackets automatically.
          </p>
          <label className="mt-5 block max-w-xl text-sm text-[#A1A1AA]">
            Tournament
            <select
              value={selectedMatchTournamentId}
              onChange={(event) => void loadMatchManagement(event.target.value)}
              disabled={loadingMatchManagement || matchManagementTournaments.length === 0}
              className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 text-[#F5F3FF] disabled:opacity-60"
            >
              <option value="">
                {matchManagementTournaments.length
                  ? 'Choose a tournament'
                  : 'No tournaments available'}
              </option>
              {matchManagementTournaments.map((tournament) => (
                <option key={tournament.id} value={tournament.id}>
                  {tournament.title} ({tournament.status})
                </option>
              ))}
            </select>
          </label>
          {loadingMatchManagement ? (
            <p role="status" className="mt-4 text-sm text-[#A1A1AA]">
              Loading tournament matches?
            </p>
          ) : null}
          {!loadingMatchManagement && selectedMatchTournamentId ? (
            <div className="mt-5 grid gap-6 lg:grid-cols-2">
              <form onSubmit={submitMatch} className="card-border space-y-4 rounded-2xl p-5 sm:p-6">
                <h3 className="text-lg font-semibold">Schedule a match</h3>
                <p className="text-sm text-[#A1A1AA]">
                  This match will belong to {selectedMatchTournament?.title}.
                </p>
                <label className="block text-sm text-[#A1A1AA]">
                  Stage
                  <input
                    value={matchForm.stage}
                    onChange={(event) =>
                      setMatchForm((current) => ({ ...current, stage: event.target.value }))
                    }
                    required
                    maxLength={80}
                    className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 text-[#F5F3FF]"
                  />
                </label>
                <label className="block text-sm text-[#A1A1AA]">
                  Match number
                  <input
                    type="number"
                    min="1"
                    value={matchForm.matchNumber}
                    onChange={(event) =>
                      setMatchForm((current) => ({ ...current, matchNumber: event.target.value }))
                    }
                    required
                    className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 text-[#F5F3FF]"
                  />
                </label>
                <label className="block text-sm text-[#A1A1AA]">
                  Scheduled date and time
                  <input
                    type="datetime-local"
                    value={matchForm.scheduledAt}
                    onChange={(event) =>
                      setMatchForm((current) => ({ ...current, scheduledAt: event.target.value }))
                    }
                    required
                    className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 text-[#F5F3FF]"
                  />
                </label>
                <button
                  type="submit"
                  disabled={submittingMatch || !matchForm.scheduledAt}
                  className="min-h-11 w-full rounded-xl bg-[#8B5CF6] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {submittingMatch ? 'Creating match?' : 'Schedule match'}
                </button>
              </form>
              <form
                onSubmit={submitResult}
                className="card-border space-y-4 rounded-2xl p-5 sm:p-6"
              >
                <h3 className="text-lg font-semibold">Record a match result</h3>
                <p className="text-sm text-[#A1A1AA]">
                  Choose a registered player or team from this tournament.
                </p>
                <label className="block text-sm text-[#A1A1AA]">
                  Match
                  <select
                    value={resultForm.matchId}
                    onChange={(event) =>
                      setResultForm((current) => ({ ...current, matchId: event.target.value }))
                    }
                    required
                    disabled={matchTournamentMatches.length === 0}
                    className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-3 text-[#F5F3FF]"
                  >
                    <option value="">Choose a match</option>
                    {matchTournamentMatches.map((match) => (
                      <option key={match.id} value={match.id}>
                        {match.stage} ? Match {match.matchNumber}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm text-[#A1A1AA]">
                  Player or team
                  <select
                    value={resultForm.registrationId}
                    onChange={(event) =>
                      setResultForm((current) => ({
                        ...current,
                        registrationId: event.target.value,
                      }))
                    }
                    required
                    disabled={
                      !matchRegistrations.some(
                        (registration) => registration.status === 'REGISTERED',
                      )
                    }
                    className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-3 text-[#F5F3FF]"
                  >
                    <option value="">Choose a registered player or team</option>
                    {matchRegistrations
                      .filter((registration) => registration.status === 'REGISTERED')
                      .map((registration) => (
                        <option key={registration.id} value={registration.id}>
                          {registration.teamName ||
                            registration.user?.displayName ||
                            registration.user?.username ||
                            'Registered player'}
                        </option>
                      ))}
                  </select>
                </label>
                {!matchRegistrations.some(
                  (registration) => registration.status === 'REGISTERED',
                ) ? (
                  <p className="text-xs text-[#A1A1AA]">
                    No registered players or teams are available yet. Approve a tournament
                    registration before recording results.
                  </p>
                ) : null}
                <div className="grid grid-cols-3 gap-3">
                  {['placement', 'kills', 'points'].map((field) => (
                    <label key={field} className="block text-sm capitalize text-[#A1A1AA]">
                      {field}
                      <input
                        type="number"
                        min={field === 'placement' ? 1 : 0}
                        value={resultForm[field]}
                        onChange={(event) =>
                          setResultForm((current) => ({ ...current, [field]: event.target.value }))
                        }
                        required
                        className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-3 text-[#F5F3FF]"
                      />
                    </label>
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={submittingResult || !resultForm.matchId || !resultForm.registrationId}
                  className="min-h-11 w-full rounded-xl bg-[#8B5CF6] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {submittingResult ? 'Saving result?' : 'Save result'}
                </button>
              </form>
            </div>
          ) : null}
          {!loadingMatchManagement &&
          selectedMatchTournamentId &&
          matchTournamentMatches.length === 0 ? (
            <p role="status" className="card-border mt-5 rounded-2xl p-5 text-sm text-[#A1A1AA]">
              No matches are scheduled for {selectedMatchTournament?.title} yet.
            </p>
          ) : null}
          {matchTournamentMatches.length > 0 ? (
            <div className="mt-6 space-y-3">
              {matchTournamentMatches.map((match) => (
                <article key={match.id} className="card-border rounded-2xl p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">
                        {selectedMatchTournament?.title} ? {match.stage} ? Match {match.matchNumber}
                      </h3>
                      <p className="mt-1 text-sm text-[#A1A1AA]">
                        Scheduled: {new Date(match.scheduledAt).toLocaleString()}
                      </p>
                    </div>
                    <label className="text-sm text-[#A1A1AA]">
                      Status
                      <select
                        value={match.status}
                        disabled={updatingMatchId === match.id}
                        onChange={(event) => void changeMatchStatus(match.id, event.target.value)}
                        className="ml-2 min-h-11 rounded-xl border border-[#272733] bg-[#09090D] px-3 text-[#F5F3FF]"
                      >
                        {['SCHEDULED', 'LIVE', 'COMPLETED', 'CANCELLED'].map((status) => (
                          <option key={status}>{status}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
                    <label className="min-w-0 flex-1 text-sm text-[#A1A1AA]">
                      Scheduled date and time
                      <input
                        type="datetime-local"
                        value={
                          matchScheduleEdits[match.id] ?? toDateTimeLocalValue(match.scheduledAt)
                        }
                        onChange={(event) =>
                          setMatchScheduleEdits((current) => ({
                            ...current,
                            [match.id]: event.target.value,
                          }))
                        }
                        className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-3 text-[#F5F3FF]"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={updatingMatchId === match.id}
                      onClick={() => saveMatchSchedule(match)}
                      className="min-h-11 rounded-xl border border-[#272733] px-4 text-sm disabled:opacity-60"
                    >
                      Save schedule
                    </button>
                  </div>
                  <div className="mt-4 border-t border-[#272733] pt-3">
                    <h4 className="text-sm font-medium">Recorded results</h4>
                    {match.results?.length ? (
                      <ul className="mt-2 space-y-1 text-sm text-[#A1A1AA]">
                        {match.results.map((result) => (
                          <li key={result.registrationId}>
                            {result.participant}: place {result.placement}, {result.kills} kills,{' '}
                            {result.points} points
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-sm text-[#A1A1AA]">No results recorded yet.</p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  )
}
