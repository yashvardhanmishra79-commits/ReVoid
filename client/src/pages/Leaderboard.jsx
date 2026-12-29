import { PageShell } from '../components/common/PageShell.jsx'

export default function Leaderboard() {
  return (
    <PageShell
      eyebrow="Rankings"
      title="Leaderboard preview"
      description="Verified tournament rankings will appear here after the competition modules are added."
    >
      <div className="card-border overflow-hidden rounded-2xl">
        {['NovaRift', 'HexVortex', 'AstraLine'].map((team, index) => (
          <div
            key={team}
            className="flex items-center justify-between border-b border-[#272733] px-5 py-5 last:border-0"
          >
            <span className="font-medium text-[#F5F3FF]">
              {index + 1}. {team}
            </span>
            <span className="text-sm text-[#A1A1AA]">{1200 - index * 37} RP</span>
          </div>
        ))}
      </div>
    </PageShell>
  )
}
