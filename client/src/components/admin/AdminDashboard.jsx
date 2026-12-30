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
  getTournamentRegistrations,
  saveMatchResults,
  updateAdminUserRole,
  updateAdminUserStatus,
  updateRegistrationStatus,
  updateTournament,
} from '../../services/tournamentApi.js'

export function AdminDashboard() {
  const [tab, setTab] = useState('overview')
  const [overview, setOverview] = useState(null)
  const [tournaments, setTournaments] = useState([])
  const [users, setUsers] = useState([])
  const [audit, setAudit] = useState([])
  const [participants, setParticipants] = useState([])
  const [participantsTournamentId, setParticipantsTournamentId] = useState('')
  const [participantsLoading, setParticipantsLoading] = useState(false)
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
      }
    }, 0)

    return () => {
      clearTimeout(timer)
    }
  }, [tab, loadUsers, userSearch, userActiveFilter, userPage])

  function updateForm(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function submitTournament(event) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      await createTournament({
        ...form,
        maxParticipants: Number(form.maxParticipants),
        entryFee: Number(form.entryFee),
        startAt: new Date(form.startAt).toISOString(),
        registrationEndsAt: new Date(form.registrationEndsAt).toISOString(),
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
    setError('')
    setSuccess('')
    setSubmittingMatch(true)
    try {
      await createMatch(matchForm.tournamentId, {
        stage: matchForm.stage,
        matchNumber: Number(matchForm.matchNumber),
        scheduledAt: new Date(matchForm.scheduledAt).toISOString(),
      })
      setSuccess('Match created.')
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
      setSuccess('Match result saved.')
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Unable to save result'))
    } finally {
      setSubmittingResult(false)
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
            {name[0].toUpperCase() + name.slice(1)}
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
            <input
              name="startAt"
              type="datetime-local"
              value={form.startAt}
              onChange={updateForm}
              aria-label="Tournament start date and time"
              required
              className="min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 text-[#F5F3FF]"
            />
            <input
              name="registrationEndsAt"
              type="datetime-local"
              value={form.registrationEndsAt}
              onChange={updateForm}
              aria-label="Registration closing date and time"
              required
              className="min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 text-[#F5F3FF]"
            />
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
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={submitMatch} className="card-border space-y-4 rounded-2xl p-5 sm:p-6">
            <h2 className="text-xl font-semibold">Create match</h2>
            <label className="block text-sm text-[#A1A1AA]">
              Tournament ID
              <input
                value={matchForm.tournamentId}
                onChange={(event) =>
                  setMatchForm((current) => ({ ...current, tournamentId: event.target.value }))
                }
                required
                className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 text-[#F5F3FF]"
              />
            </label>
            <label className="block text-sm text-[#A1A1AA]">
              Stage
              <input
                value={matchForm.stage}
                onChange={(event) =>
                  setMatchForm((current) => ({ ...current, stage: event.target.value }))
                }
                required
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
              Scheduled at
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
              disabled={submittingMatch}
              className="min-h-11 w-full rounded-xl bg-[#8B5CF6] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
            >
              {submittingMatch ? 'Creating match…' : 'Create match'}
            </button>
          </form>
          <form onSubmit={submitResult} className="card-border space-y-4 rounded-2xl p-5 sm:p-6">
            <h2 className="text-xl font-semibold">Save match result</h2>
            <label className="block text-sm text-[#A1A1AA]">
              Match ID
              <input
                value={resultForm.matchId}
                onChange={(event) =>
                  setResultForm((current) => ({ ...current, matchId: event.target.value }))
                }
                required
                className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 text-[#F5F3FF]"
              />
            </label>
            <label className="block text-sm text-[#A1A1AA]">
              Registration ID
              <input
                value={resultForm.registrationId}
                onChange={(event) =>
                  setResultForm((current) => ({ ...current, registrationId: event.target.value }))
                }
                required
                className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 text-[#F5F3FF]"
              />
            </label>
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
                  className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 text-[#F5F3FF]"
                />
              </label>
            ))}
            <button
              type="submit"
              disabled={submittingResult}
              className="min-h-11 w-full rounded-xl bg-[#8B5CF6] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
            >
              {submittingResult ? 'Saving result…' : 'Save result'}
            </button>
          </form>
        </div>
      ) : null}
    </div>
  )
}
