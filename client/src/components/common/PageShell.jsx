export function PageShell({ eyebrow, title, description, children }) {
  return (
    <section className="mx-auto w-full max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
      <div className="mb-10 max-w-3xl">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.24em] text-[#8B5CF6]">
          {eyebrow}
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-[#F5F3FF] sm:text-5xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-4 max-w-2xl text-base leading-7 text-[#A1A1AA]">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  )
}
