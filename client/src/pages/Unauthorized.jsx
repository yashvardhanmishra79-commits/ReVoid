import { Link } from 'react-router-dom'

export default function Unauthorized() {
  return (
    <section className="mx-auto flex min-h-[65vh] max-w-3xl flex-col items-center justify-center px-5 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[#8B5CF6]">403</p>
      <h1 className="mt-4 text-4xl font-semibold">Access denied</h1>
      <p className="mt-4 text-[#A1A1AA]">
        Your account does not have permission to access this area.
      </p>
      <Link
        to="/"
        className="mt-8 rounded-xl bg-[#8B5CF6] px-5 py-3 text-sm font-semibold text-white"
      >
        Back to ReVoid
      </Link>
    </section>
  )
}
