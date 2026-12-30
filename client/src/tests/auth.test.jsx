import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useContext } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { AuthProvider } from '../context/AuthContext.jsx'
import { AuthContext } from '../context/authContext.js'
import { ProtectedRoute, PublicOnlyRoute } from '../components/routes/ProtectedRoute.jsx'
import Login from '../pages/Login.jsx'
import Register from '../pages/Register.jsx'

vi.mock('../services/authApi.js', () => ({
  ensureCsrfToken: vi.fn(),
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  updateProfile: vi.fn(),
  changePassword: vi.fn(),
  forgotPassword: vi.fn(),
  resetPassword: vi.fn(),
  requestEmailVerification: vi.fn(),
  verifyEmail: vi.fn(),
}))

import * as authApi from '../services/authApi.js'

function AuthState() {
  const { user, loading } = useAuthForTest()

  if (loading) {
    return <span>loading</span>
  }

  return <span>{user ? user.username : 'unauthenticated'}</span>
}

function useAuthForTest() {
  return useContext(AuthContext)
}

function AuthActions() {
  const { user, login, logout } = useAuthForTest()

  async function handleLogin() {
    try {
      await login({ identifier: 'player', password: 'StrongPassword123!' })
    } catch {
      return
    }
  }

  async function handleLogout() {
    await logout()
  }

  return (
    <>
      <span>{user ? user.username : 'unauthenticated'}</span>
      <button type="button" onClick={handleLogin}>
        Login
      </button>
      <button type="button" onClick={handleLogout}>
        Logout
      </button>
    </>
  )
}

describe('AuthProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authApi.ensureCsrfToken.mockResolvedValue('csrf')
  })

  test('shows initial session loading', async () => {
    authApi.getCurrentUser.mockImplementation(() => new Promise(() => {}))
    render(
      <AuthProvider>
        <AuthState />
      </AuthProvider>,
    )

    expect(screen.getByText('loading')).toBeTruthy()
  })

  test('restores an authenticated session', async () => {
    authApi.getCurrentUser.mockResolvedValue({
      id: '1',
      username: 'restored_player',
      role: 'USER',
    })
    render(
      <AuthProvider>
        <AuthState />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByText('restored_player')).toBeTruthy()
    })
  })

  test('restores an unauthenticated state from a 401', async () => {
    authApi.getCurrentUser.mockRejectedValue({ response: { status: 401 } })
    render(
      <AuthProvider>
        <AuthState />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByText('unauthenticated')).toBeTruthy()
    })
  })

  test('login failure remains available to the caller', async () => {
    authApi.getCurrentUser.mockRejectedValue({ response: { status: 401 } })
    authApi.login.mockRejectedValue({
      response: { status: 401, data: { message: 'Invalid credentials' } },
    })
    render(
      <AuthProvider>
        <AuthActions />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByText('unauthenticated')).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Login' }))

    await waitFor(() => {
      expect(authApi.login).toHaveBeenCalled()
    })
  })

  test('logout clears the authenticated state', async () => {
    authApi.getCurrentUser.mockResolvedValue({
      id: '1',
      username: 'logged_in_player',
      role: 'USER',
    })
    authApi.logout.mockResolvedValue()
    render(
      <AuthProvider>
        <AuthActions />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByText('logged_in_player')).toBeTruthy()
    })
    fireEvent.click(screen.getByRole('button', { name: 'Logout' }))

    await waitFor(() => {
      expect(screen.getByText('unauthenticated')).toBeTruthy()
    })
  })
})

describe('authentication routes', () => {
  test('protected route redirects unauthenticated users', () => {
    const value = { user: null, loading: false }
    render(
      <AuthContext.Provider value={value}>
        <MemoryRouter initialEntries={['/profile']}>
          <Routes>
            <Route path="/login" element={<div>login page</div>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/profile" element={<div>profile page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByText('login page')).toBeTruthy()
  })

  test('dashboard requires an authenticated player', () => {
    const value = { user: null, loading: false }
    render(
      <AuthContext.Provider value={value}>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route path="/login" element={<div>login page</div>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<div>dashboard page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByText('login page')).toBeTruthy()
  })

  test('admin route rejects a regular player', () => {
    const value = { user: { username: 'player', role: 'USER' }, loading: false }
    render(
      <AuthContext.Provider value={value}>
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/" element={<div>home page</div>} />
            <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']} />}>
              <Route path="/admin" element={<div>admin page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByText('home page')).toBeTruthy()
  })

  test('admin route allows a super admin', () => {
    const value = { user: { username: 'root', role: 'SUPER_ADMIN' }, loading: false }
    render(
      <AuthContext.Provider value={value}>
        <MemoryRouter initialEntries={['/admin']}>
          <Routes>
            <Route path="/" element={<div>home page</div>} />
            <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']} />}>
              <Route path="/admin" element={<div>admin page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByText('admin page')).toBeTruthy()
  })

  test('public-only route redirects authenticated users', () => {
    const value = {
      user: { username: 'player', role: 'USER' },
      loading: false,
    }
    render(
      <AuthContext.Provider value={value}>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/profile" element={<div>profile page</div>} />
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<div>login page</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByText('profile page')).toBeTruthy()
  })
})

describe('authentication pages', () => {
  test('registration validation blocks invalid input', () => {
    const value = { register: vi.fn() }
    render(
      <AuthContext.Provider value={value}>
        <MemoryRouter>
          <Register />
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByText(/Use 3–20/)).toBeTruthy()
    expect(value.register).not.toHaveBeenCalled()
  })

  test('login failure shows the API error', async () => {
    const value = {
      login: vi.fn().mockRejectedValue({
        response: { status: 401, data: { message: 'Invalid credentials' } },
      }),
    }
    render(
      <AuthContext.Provider value={value}>
        <MemoryRouter>
          <Login />
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    fireEvent.change(screen.getByLabelText('Email or username'), {
      target: { value: 'player' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'StrongPassword123!' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    await waitFor(() => {
      expect(screen.getByText('Invalid credentials')).toBeTruthy()
    })
  })
})
