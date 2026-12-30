import { useCallback, useEffect, useMemo, useState } from 'react'
import * as authApi from '../services/authApi.js'
import { getApiErrorMessage } from '../services/api.js'
import { AuthContext } from './authContext.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const restoreSession = useCallback(async () => {
    try {
      const currentUser = await authApi.getCurrentUser()
      setUser(currentUser)
    } catch (sessionError) {
      if (sessionError?.response?.status === 401) {
        setUser(null)
      } else {
        setError(getApiErrorMessage(sessionError, 'Unable to restore your session'))
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true

    async function initialize() {
      try {
        await authApi.ensureCsrfToken()
      } catch (csrfError) {
        if (active) {
          setError(getApiErrorMessage(csrfError, 'Unable to initialize secure requests'))
        }
      }

      if (active) {
        await restoreSession()
      }
    }

    void initialize()

    return () => {
      active = false
    }
  }, [restoreSession])

  useEffect(() => {
    function handleSessionExpired() {
      setUser(null)
      setError('Your session expired. Sign in again to continue.')
    }

    window.addEventListener('revoid:session-expired', handleSessionExpired)
    return () => window.removeEventListener('revoid:session-expired', handleSessionExpired)
  }, [])

  const login = useCallback(async (input) => {
    setError(null)
    const data = await authApi.login(input)
    setUser(data.user)
    return data
  }, [])

  const register = useCallback(async (input) => {
    setError(null)
    const data = await authApi.register(input)
    setUser(null)
    return data
  }, [])

  const logout = useCallback(async () => {
    setError(null)
    await authApi.logout()
    setUser(null)
    await authApi.ensureCsrfToken()
  }, [])

  const updateProfile = useCallback(async (input) => {
    setError(null)
    const updatedUser = await authApi.updateProfile(input)
    setUser(updatedUser)
    return updatedUser
  }, [])

  const uploadProfileImage = useCallback(async (file, kind) => {
    setError(null)
    const updatedUser = await authApi.uploadProfileImage(file, kind)
    setUser(updatedUser)
    return updatedUser
  }, [])

  const changePassword = useCallback(async (input) => {
    setError(null)
    const data = await authApi.changePassword(input)
    setUser(data.user)
    return data
  }, [])

  const forgotPassword = useCallback(async (email) => {
    setError(null)
    return authApi.forgotPassword(email)
  }, [])

  const resetPassword = useCallback(async (input) => {
    setError(null)
    return authApi.resetPassword(input)
  }, [])

  const requestEmailVerification = useCallback(async () => {
    setError(null)
    return authApi.requestEmailVerification()
  }, [])

  const verifyEmail = useCallback(async (token) => {
    setError(null)
    return authApi.verifyEmail(token)
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      error,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      updateProfile,
      uploadProfileImage,
      changePassword,
      forgotPassword,
      resetPassword,
      requestEmailVerification,
      verifyEmail,
      clearError: () => setError(null),
    }),
    [
      user,
      loading,
      error,
      login,
      register,
      logout,
      updateProfile,
      uploadProfileImage,
      changePassword,
      forgotPassword,
      resetPassword,
      requestEmailVerification,
      verifyEmail,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
