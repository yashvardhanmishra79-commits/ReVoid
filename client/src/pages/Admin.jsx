import { PageShell } from '../components/common/PageShell.jsx'

export default function Admin() {
  return (
    <PageShell
      eyebrow="Administration"
      title="Admin console"
      description="Super Admin controls will be introduced after authorization architecture is implemented."
    >
      <div className="card-border rounded-2xl p-6">
        <p className="text-sm text-[#A1A1AA]">Administrative foundation ready.</p>
      </div>
    </PageShell>
  )
}
