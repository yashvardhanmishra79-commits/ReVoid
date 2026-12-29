import { ArrowRight, ShieldCheck, Sparkles, Swords, Trophy, Users, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ModeCard } from '../components/ui/ModeCard.jsx'
import { SectionHeading } from '../components/ui/SectionHeading.jsx'
import { TournamentCard } from '../components/ui/TournamentCard.jsx'

const modes = [
  {
    icon: Users,
    title: 'Solo',
    description: 'A pure test of aim, movement, and decision-making.',
    tag: '1 Player',
  },
  {
    icon: Swords,
    title: 'Duo',
    description: 'Coordinate rotations and outplay rivals as a two-player unit.',
    tag: '2 Players',
  },
  {
    icon: ShieldCheck,
    title: 'Squad',
    description: 'Build a complete team and compete across full matches.',
    tag: '4 Players',
  },
  {
    icon: Zap,
    title: 'Clash Squad',
    description: 'Fast, tactical rounds designed for decisive team fights.',
    tag: '4 Players',
  },
]

const tournaments = [
  {
    title: 'Violet Open — Solo',
    mode: 'FFI',
    slots: '48 / 64',
    date: '18 Jan',
    status: 'Registration',
  },
  {
    title: 'Nightfall Cup — Squad',
    mode: 'FFM',
    slots: '20 / 32',
    date: '22 Jan',
    status: 'Upcoming',
  },
  {
    title: 'Aftershock Clash',
    mode: 'FFI',
    slots: '12 / 16',
    date: '28 Jan',
    status: 'Upcoming',
  },
]

export default function Home() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-[#272733]">
        <div className="grid-pattern absolute inset-0" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[1.15fr_0.85fr] lg:py-28">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#C4B5FD]">
              <Sparkles size={13} />
              The next arena is forming
            </div>
            <h1 className="max-w-4xl text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
              Compete. Rise.
              <span className="text-gradient block">Own the arena.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-[#A1A1AA]">
              ReVoid brings organized esports tournaments, clear match workflows, and competitive
              progression into one focused platform.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link
                to="/tournaments"
                className="inline-flex items-center gap-2 rounded-xl bg-[#8B5CF6] px-5 py-3 text-sm font-semibold text-white hover:bg-[#7C3AED]"
              >
                Explore tournaments
                <ArrowRight size={17} />
              </Link>
              <Link
                to="/register"
                className="rounded-xl border border-[#272733] px-5 py-3 text-sm font-semibold text-[#F5F3FF] hover:border-[#8B5CF6]/70 hover:bg-[#171720]"
              >
                Create player profile
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="violet-glow subtle-float card-border rounded-3xl p-6">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-[#8B5CF6]">Featured</p>
                  <h2 className="mt-2 text-2xl font-semibold">Violet Invitational</h2>
                </div>
                <Trophy className="text-[#C4B5FD]" size={28} />
              </div>
              <div className="rounded-2xl border border-[#272733] bg-[#09090D] p-5">
                <p className="text-sm text-[#A1A1AA]">Prize pool</p>
                <p className="mt-2 text-3xl font-semibold text-[#F5F3FF]">Coming soon</p>
                <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-[#171720] p-3">
                    <p className="text-[#A1A1AA]">Format</p>
                    <p className="mt-1 font-medium">Squad</p>
                  </div>
                  <div className="rounded-xl bg-[#171720] p-3">
                    <p className="text-[#A1A1AA]">Platform</p>
                    <p className="mt-1 font-medium">FFI</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <SectionHeading
          eyebrow="Game modes"
          title="Built for every competitive format"
          description="Flexible tournament structures for solo competitors, duos, squads, and fast-paced Clash Squad matches."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {modes.map((mode) => (
            <ModeCard key={mode.title} {...mode} />
          ))}
        </div>
      </section>

      <section className="border-y border-[#272733] bg-[#0D0D13]">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <SectionHeading
            eyebrow="Upcoming"
            title="Find your next tournament"
            description="A focused preview of the structured competitions planned for the platform."
          />
          <div className="grid gap-4 md:grid-cols-3">
            {tournaments.map((tournament) => (
              <TournamentCard key={tournament.title} {...tournament} />
            ))}
          </div>
          <Link
            to="/tournaments"
            className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#C4B5FD]"
          >
            View all tournaments <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr]">
          <SectionHeading
            eyebrow="Leaderboard"
            title="Performance that earns its place"
            description="Rankings will reward consistent, verified tournament performance across the supported formats."
          />
          <div className="card-border rounded-2xl p-5">
            {['NovaRift', 'HexVortex', 'AstraLine'].map((team, index) => (
              <div
                key={team}
                className="flex items-center justify-between border-b border-[#272733] py-4 last:border-0"
              >
                <div className="flex items-center gap-4">
                  <span className="text-sm font-semibold text-[#8B5CF6]">0{index + 1}</span>
                  <span className="font-medium">{team}</span>
                </div>
                <span className="text-sm text-[#A1A1AA]">{1200 - index * 37} RP</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
