export function ModeCard({ icon: Icon, title, description, tag }) {
  return (
    <article className="card-border group rounded-2xl p-6 hover:border-[#8B5CF6]/50">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#8B5CF6]/12 text-[#C4B5FD]">
          <Icon size={21} />
        </div>
        <span className="text-xs font-semibold uppercase tracking-widest text-[#8B5CF6]">
          {tag}
        </span>
      </div>
      <h3 className="text-xl font-semibold text-[#F5F3FF]">{title}</h3>
      <p className="mt-3 text-sm leading-6 text-[#A1A1AA]">{description}</p>
    </article>
  )
}
