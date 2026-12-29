import { Logo } from '../common/Logo.jsx'

export function Footer() {
  return (
    <footer className="border-t border-[#272733] bg-[#09090D] pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
        <Logo />
        <div className="flex flex-wrap gap-5 text-sm text-[#A1A1AA]">
          <Link to="/about">About</Link>
          <Link to="/rules">Rules</Link>
          <Link to="/faq">FAQ</Link>
          <Link to="/contact">Contact</Link>
        </div>
      </div>
    </footer>
  )
}
import { Link } from 'react-router-dom'
