import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[65vh] max-w-3xl flex-col items-center justify-center px-5 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[#8B5CF6]">404</p>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight text-[#F5F3FF]">
        This arena does not exist
      </h1>
      <p className="mt-4 text-[#A1A1AA]">
        The page may have moved, or the route is not part of the current foundation.
      </p>
      <Link
        to="/"
        className="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#8B5CF6] px-5 py-3 text-sm font-semibold text-white"
      >
        <ArrowLeft size={17} />
        Back to ReVoid
      </Link>
    </section>
  )
}
