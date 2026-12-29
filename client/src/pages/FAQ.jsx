import { PageShell } from '../components/common/PageShell.jsx'

const items = [
  [
    'Can one account use FFI and FFM?',
    'Yes. ReVoid uses one unified player profile. Tournament compatibility is configured per tournament.',
  ],
  [
    'How do I register?',
    'Open a tournament, review its rules and registration status, then submit the registration form.',
  ],
  [
    'How are results recorded?',
    'Authorized administrators record match results. Standings are computed from recorded match results.',
  ],
  [
    'How do I become an admin?',
    'Super Admin provisioning is controlled through the secure CLI. Public registration cannot create an admin.',
  ],
]

export default function FAQ() {
  return (
    <PageShell eyebrow="FAQ" title="Frequently asked questions">
      <div className="max-w-3xl space-y-4">
        {items.map(([question, answer]) => (
          <details key={question} className="card-border rounded-2xl p-5">
            <summary className="cursor-pointer font-medium text-[#F5F3FF]">{question}</summary>
            <p className="mt-3 text-sm leading-6 text-[#A1A1AA]">{answer}</p>
          </details>
        ))}
      </div>
    </PageShell>
  )
}
