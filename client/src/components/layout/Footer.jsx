import { Link } from 'react-router-dom'
import { Logo } from '../common/Logo.jsx'

export function Footer() {
  return (
    <footer className="border-t border-[#272733] bg-[#09090D] pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
        <Logo />
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#A1A1AA]">
          <Link className="inline-flex min-h-10 items-center" to="/about">
            About
          </Link>
          <Link className="inline-flex min-h-10 items-center" to="/rules">
            Rules
          </Link>
          <Link className="inline-flex min-h-10 items-center" to="/faq">
            FAQ
          </Link>
          <Link className="inline-flex min-h-10 items-center" to="/contact">
            Contact
          </Link>
        </nav>
      </div>
    </footer>
  )
}
