import { PageShell } from '../components/common/PageShell.jsx'

export default function Contact() {
  return (
    <PageShell eyebrow="Support" title="Contact ReVoid">
      <div className="card-border max-w-3xl rounded-2xl p-6 text-[#A1A1AA]">
        <p>
          Use the tournament rules and FAQ first. For account or tournament issues, contact the
          tournament administrator through the platform&apos;s operational support channel when
          configured.
        </p>
        <p className="mt-4">No external support email is configured in the current foundation.</p>
      </div>
    </PageShell>
  )
}
