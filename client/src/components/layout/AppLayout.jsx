import { Outlet } from 'react-router-dom'
import { Footer } from './Footer.jsx'
import { Navbar } from './Navbar.jsx'

export function AppLayout() {
  return (
    <div className="min-h-screen bg-[#09090D] text-[#F5F3FF]">
      <a
        href="#main-content"
        className="fixed left-4 top-4 z-[60] -translate-y-24 rounded-lg bg-[#8B5CF6] px-4 py-3 text-sm font-semibold text-white focus:translate-y-0"
      >
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
