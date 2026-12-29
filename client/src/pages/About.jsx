import { PageShell } from '../components/common/PageShell.jsx'

export default function About() {
  return (
    <PageShell eyebrow="About ReVoid" title="Competitive tournaments, organized">
      <div className="card-border max-w-3xl rounded-2xl p-6 text-[#A1A1AA]">
        <p className="leading-7">
          ReVoid is a unified esports tournament platform for Free Fire India and Free Fire MAX. One
          account can maintain one player profile while tournament compatibility remains
          configurable.
        </p>
        <p className="mt-4 leading-7">
          The platform supports tournament discovery, registration, match schedules, results,
          standings and role-authorized administration.
        </p>
      </div>
    </PageShell>
  )
}
