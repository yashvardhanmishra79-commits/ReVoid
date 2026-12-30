import { PageShell } from '../components/common/PageShell.jsx'

export default function Rules() {
  return (
    <PageShell eyebrow="Rules" title="Tournament rules">
      <div className="card-border max-w-3xl rounded-2xl p-6 text-sm leading-7 text-[#A1A1AA]">
        <p>
          Every tournament publishes its own rules. Players must follow the published tournament
          rules, room instructions and match schedules.
        </p>
        <p className="mt-4">
          FFI and FFM compatibility is tournament-specific. Players must not assume cross-version
          compatibility.
        </p>
        <p className="mt-4">
          Unauthorized account sharing, role manipulation, exploit abuse and false results are
          prohibited.
        </p>
      </div>
    </PageShell>
  )
}
