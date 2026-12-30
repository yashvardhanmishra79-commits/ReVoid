import { Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Logo } from '../common/Logo.jsx'
import { useAuth } from '../../hooks/useAuth.js'
import { getApiErrorMessage } from '../../services/api.js'

const links = [
  { label: 'Tournaments', to: '/tournaments' },
  { label: 'Leaderboard', to: '/leaderboard' },
]

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const menuButtonRef = useRef(null)
  const navigate = useNavigate()
  const { user, loading, logout } = useAuth()
  const [logoutError, setLogoutError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    if (!isOpen) {
      return undefined
    }

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setIsOpen(false)
        requestAnimationFrame(() => {
          menuButtonRef.current?.focus()
        })
      }
    }

    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen])

  function closeMenu() {
    setIsOpen(false)
  }

  async function handleLogout() {
    if (loggingOut) return
    setLogoutError('')
    setLoggingOut(true)

    try {
      await logout()
      closeMenu()
      navigate('/', { replace: true })
    } catch (error) {
      setLogoutError(getApiErrorMessage(error, 'Unable to logout'))
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-[#272733]/80 bg-[#09090D]/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
      <nav className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Logo />

        <div className="hidden items-center gap-6 xl:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `text-sm font-medium ${
                  isActive ? 'text-[#C4B5FD]' : 'text-[#A1A1AA] hover:text-[#F5F3FF]'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          {!loading && user ? (
            <NavLink
              to="/dashboard"
              className="text-sm font-medium text-[#A1A1AA] hover:text-[#F5F3FF]"
            >
              Dashboard
            </NavLink>
          ) : null}
          {!loading && user?.role === 'SUPER_ADMIN' ? (
            <NavLink
              to="/admin"
              className="text-sm font-medium text-[#C4B5FD] hover:text-[#F5F3FF]"
            >
              Admin
            </NavLink>
          ) : null}
          {loading ? (
            <span className="text-sm text-[#A1A1AA]">Checking session…</span>
          ) : user ? (
            <>
              <NavLink
                to="/profile"
                className="text-sm font-medium text-[#C4B5FD] hover:text-[#F5F3FF]"
              >
                Profile
              </NavLink>
              <NavLink
                to="/my-tournaments"
                className="text-sm font-medium text-[#C4B5FD] hover:text-[#F5F3FF]"
              >
                My tournaments
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="rounded-lg border border-[#8B5CF6]/50 px-4 py-2 text-sm font-semibold text-[#F5F3FF] hover:bg-[#8B5CF6]/10"
              >
                {loggingOut ? 'Logging out…' : 'Logout'}
              </button>
            </>
          ) : (
            <NavLink
              to="/login"
              className="rounded-lg border border-[#8B5CF6]/50 px-4 py-2 text-sm font-semibold text-[#F5F3FF] hover:border-[#8B5CF6] hover:bg-[#8B5CF6]/10"
            >
              Sign in
            </NavLink>
          )}
          {logoutError ? (
            <span role="alert" className="text-xs text-[#FCA5A5]">
              {logoutError}
            </span>
          ) : null}
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          className="min-h-11 min-w-11 rounded-lg border border-[#272733] p-2 text-[#F5F3FF] xl:hidden"
          onClick={() => setIsOpen((open) => !open)}
          aria-label={isOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={isOpen}
          aria-controls="mobile-navigation"
        >
          {isOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {isOpen ? (
        <div
          id="mobile-navigation"
          role="navigation"
          aria-label="Mobile"
          className="border-t border-[#272733] bg-[#09090D] px-5 py-5 xl:hidden"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-4">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={closeMenu}
                className={({ isActive }) =>
                  `min-h-11 py-3 text-sm font-medium ${isActive ? 'text-[#C4B5FD]' : 'text-[#A1A1AA]'}`
                }
              >
                {link.label}
              </NavLink>
            ))}
            {!loading && user ? (
              <NavLink
                to="/dashboard"
                onClick={closeMenu}
                className={({ isActive }) =>
                  `min-h-11 py-3 text-sm font-medium ${isActive ? 'text-[#C4B5FD]' : 'text-[#A1A1AA]'}`
                }
              >
                Dashboard
              </NavLink>
            ) : null}
            {!loading && user?.role === 'SUPER_ADMIN' ? (
              <NavLink
                to="/admin"
                onClick={closeMenu}
                className="min-h-11 py-3 text-sm font-medium text-[#C4B5FD]"
              >
                Admin
              </NavLink>
            ) : null}
            {loading ? (
              <span className="min-h-11 py-3 text-sm text-[#A1A1AA]">Checking session…</span>
            ) : user ? (
              <>
                <NavLink
                  to="/profile"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `min-h-11 py-3 text-sm font-medium ${isActive ? 'text-white' : 'text-[#C4B5FD]'}`
                  }
                >
                  Profile
                </NavLink>
                <NavLink
                  to="/my-tournaments"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `min-h-11 py-3 text-sm font-medium ${isActive ? 'text-white' : 'text-[#C4B5FD]'}`
                  }
                >
                  My tournaments
                </NavLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="min-h-11 py-3 text-left text-sm font-medium text-[#C4B5FD]"
                >
                  {loggingOut ? 'Logging out…' : 'Logout'}
                </button>
              </>
            ) : (
              <NavLink
                to="/login"
                onClick={closeMenu}
                className="min-h-11 py-3 text-sm font-medium text-[#C4B5FD]"
              >
                Sign in
              </NavLink>
            )}
            {logoutError ? (
              <span role="alert" className="text-xs text-[#FCA5A5]">
                {logoutError}
              </span>
            ) : null}
          </div>
        </div>
      ) : null}
    </header>
  )
}
