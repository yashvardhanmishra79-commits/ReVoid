export function SectionHeading({ eyebrow, title, description }) {
  return (
    <div className="mb-8 max-w-2xl">
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#8B5CF6]">
        {eyebrow}
      </p>
      <h2 className="text-3xl font-semibold tracking-tight text-[#F5F3FF] sm:text-4xl">{title}</h2>
      {description ? <p className="mt-4 leading-7 text-[#A1A1AA]">{description}</p> : null}
    </div>
  )
}
