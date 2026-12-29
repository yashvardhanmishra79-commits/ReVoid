import { PageShell } from '../components/common/PageShell.jsx'

export default function Dashboard() {
  return (
    <PageShell
      eyebrow="Player space"
      title="Dashboard"
      description="Player tournament history and profile controls will live here."
    >
      <div className="card-border rounded-2xl p-6">
        <p className="text-sm text-[#A1A1AA]">Dashboard foundation ready.</p>
      </div>
    </PageShell>
  )
}
