import { CalendarDays, Users } from 'lucide-react'

export function TournamentCard({ title, mode, slots, date, status }) {
  return (
    <article className="card-border rounded-2xl p-5">
      <div className="mb-5 flex items-start justify-between">
        <span className="rounded-full border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-3 py-1 text-xs font-medium text-[#C4B5FD]">
          {status}
        </span>
        <span className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
          {mode}
        </span>
      </div>
      <h3 className="text-lg font-semibold text-[#F5F3FF]">{title}</h3>
      <div className="mt-5 flex items-center justify-between border-t border-[#272733] pt-4 text-xs text-[#A1A1AA]">
        <span className="inline-flex items-center gap-2">
          <CalendarDays size={14} />
          {date}
        </span>
        <span className="inline-flex items-center gap-2">
          <Users size={14} />
          {slots}
        </span>
      </div>
    </article>
  )
}
