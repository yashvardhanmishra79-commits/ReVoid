import { PageShell } from '../components/common/PageShell.jsx'
import { TournamentCard } from '../components/ui/TournamentCard.jsx'

const tournaments = [
  { title: 'Violet Open', mode: 'FFI', slots: '48 / 64', date: '18 Jan', status: 'Registration' },
  { title: 'Nightfall Cup', mode: 'FFM', slots: '20 / 32', date: '22 Jan', status: 'Upcoming' },
  { title: 'Aftershock Clash', mode: 'FFI', slots: '12 / 16', date: '28 Jan', status: 'Upcoming' },
]

export default function Tournaments() {
  return (
    <PageShell
      eyebrow="Tournament hub"
      title="Upcoming competitions"
      description="Tournament discovery and registration will be implemented in a future milestone."
    >
      <div className="grid gap-4 md:grid-cols-3">
        {tournaments.map((tournament) => (
          <TournamentCard key={tournament.title} {...tournament} />
        ))}
      </div>
    </PageShell>
  )
}
