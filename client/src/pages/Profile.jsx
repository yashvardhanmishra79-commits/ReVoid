import { useState } from 'react'
import { FormAlert } from '../components/auth/FormAlert.jsx'
import { FormField } from '../components/auth/FormField.jsx'
import { PasswordField } from '../components/auth/PasswordField.jsx'
import { PageShell } from '../components/common/PageShell.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { getApiErrorMessage } from '../services/api.js'

export default function Profile() {
  const { user, updateProfile, uploadProfileImage, changePassword, requestEmailVerification } =
    useAuth()
  const [profile, setProfile] = useState(() => ({
    displayName: user?.displayName ?? '',
    ign: user?.ign ?? '',
    freeFireUid: user?.freeFireUid ?? '',
    profileTheme: user?.profileTheme ?? 'violet',
    bio: user?.bio ?? '',
  }))
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  })
  const [profileError, setProfileError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [success, setSuccess] = useState('')
  const [profileLoading, setProfileLoading] = useState(false)
  const [passwordLoading, setPasswordLoading] = useState(false)
  const [uploadingKind, setUploadingKind] = useState('')

  function updateProfileField(event) {
    setProfile((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }))
  }

  async function handleImageUpload(event, kind) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setProfileError('')
    setSuccess('')
    setUploadingKind(kind)
    try {
      await uploadProfileImage(file, kind)
      setSuccess(kind === 'avatar' ? 'Profile picture updated.' : 'Profile banner updated.')
    } catch (error) {
      setProfileError(getApiErrorMessage(error, 'Unable to upload image'))
    } finally {
      setUploadingKind('')
    }
  }

  async function saveProfile(event) {
    event.preventDefault()
    setProfileError('')
    setSuccess('')

    if (!profile.displayName.trim()) {
      setProfileError('Display name is required')
      return
    }

    if (profile.freeFireUid && !/^\d{8,20}$/.test(profile.freeFireUid)) {
      setProfileError('Free Fire UID must contain 8 to 20 digits')
      return
    }

    setProfileLoading(true)

    try {
      await updateProfile(profile)
      setSuccess('Profile updated successfully.')
    } catch (error) {
      setProfileError(getApiErrorMessage(error, 'Unable to update profile'))
    } finally {
      setProfileLoading(false)
    }
  }

  async function savePassword(event) {
    event.preventDefault()
    setPasswordError('')
    setSuccess('')

    if (
      passwords.newPassword.length < 12 ||
      !/[a-z]/.test(passwords.newPassword) ||
      !/[A-Z]/.test(passwords.newPassword) ||
      !/\d/.test(passwords.newPassword) ||
      !/[^A-Za-z0-9\s]/.test(passwords.newPassword)
    ) {
      setPasswordError('Use 12+ characters with uppercase, lowercase, number and symbol')
      return
    }

    if (passwords.newPassword !== passwords.confirmNewPassword) {
      setPasswordError('Password confirmation does not match')
      return
    }

    setPasswordLoading(true)

    try {
      await changePassword(passwords)
      setPasswords({
        currentPassword: '',
        newPassword: '',
        confirmNewPassword: '',
      })
      setSuccess('Password changed successfully.')
    } catch (error) {
      setPasswordError(getApiErrorMessage(error, 'Unable to change password'))
    } finally {
      setPasswordLoading(false)
    }
  }

  async function requestVerification() {
    setProfileError('')
    setSuccess('')

    try {
      await requestEmailVerification()
      setSuccess('If verification is needed, instructions were sent.')
    } catch (error) {
      setProfileError(getApiErrorMessage(error, 'Unable to request verification'))
    }
  }

  return (
    <PageShell
      eyebrow="Player account"
      title="Your unified profile"
      description="Manage one ReVoid profile for FFI and FFM tournament compatibility."
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
        <form
          onSubmit={saveProfile}
          noValidate
          className="card-border space-y-5 rounded-2xl p-5 sm:p-6"
        >
          {profileError ? <FormAlert>{profileError}</FormAlert> : null}
          {success ? <FormAlert type="success">{success}</FormAlert> : null}
          <FormField
            id="profile-display-name"
            name="displayName"
            label="Display name"
            value={profile.displayName}
            onChange={updateProfileField}
          />
          <FormField
            id="profile-username"
            label="Username"
            value={user?.username ?? ''}
            readOnly
            hint="Username cannot be changed from this page."
          />
          <FormField
            id="profile-email"
            label="Email"
            value={user?.email ?? ''}
            readOnly
            hint="Email cannot be changed from this page."
          />
          <FormField
            id="profile-ign"
            name="ign"
            label="Free Fire IGN"
            value={profile.ign}
            onChange={updateProfileField}
          />
          <FormField
            id="profile-uid"
            name="freeFireUid"
            label="Free Fire UID"
            inputMode="numeric"
            value={profile.freeFireUid}
            onChange={updateProfileField}
            hint="Use 8 to 20 digits."
          />
          <div className="space-y-3 rounded-xl border border-[#272733] p-4">
            <div>
              <p className="text-sm font-medium text-[#F5F3FF]">Profile picture</p>
              <p className="mt-1 text-xs text-[#A1A1AA]">JPG, PNG or WebP · max 3 MB</p>
            </div>
            <div className="flex items-center gap-4">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt="Player avatar"
                  className="h-20 w-20 rounded-2xl object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#8B5CF6]/15 text-2xl font-semibold text-[#C4B5FD]">
                  {(user?.displayName || user?.username || '?').slice(0, 1).toUpperCase()}
                </div>
              )}
              <label className="cursor-pointer rounded-xl border border-[#8B5CF6]/50 px-4 py-2 text-sm font-semibold text-[#C4B5FD] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#8B5CF6]">
                {uploadingKind === 'avatar' ? 'Uploading…' : 'Upload picture'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={Boolean(uploadingKind)}
                  onChange={(event) => handleImageUpload(event, 'avatar')}
                />
              </label>
            </div>
          </div>
          <div className="space-y-3 rounded-xl border border-[#272733] p-4">
            <div>
              <p className="text-sm font-medium text-[#F5F3FF]">Profile banner</p>
              <p className="mt-1 text-xs text-[#A1A1AA]">JPG, PNG or WebP · max 5 MB</p>
            </div>
            {user?.banner ? (
              <img
                src={user.banner}
                alt="Current banner"
                className="h-28 w-full rounded-xl object-cover"
              />
            ) : (
              <div className="h-28 w-full rounded-xl bg-gradient-to-r from-[#24134B] via-[#31205E] to-[#102B4F]" />
            )}
            <label className="inline-flex cursor-pointer rounded-xl border border-[#8B5CF6]/50 px-4 py-2 text-sm font-semibold text-[#C4B5FD] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#8B5CF6]">
              {uploadingKind === 'banner' ? 'Uploading…' : 'Upload banner'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                disabled={Boolean(uploadingKind)}
                onChange={(event) => handleImageUpload(event, 'banner')}
              />
            </label>
          </div>
          <div>
            <label htmlFor="profile-theme" className="text-sm font-medium text-[#F5F3FF]">
              Profile accent
            </label>
            <select
              id="profile-theme"
              name="profileTheme"
              value={profile.profileTheme}
              onChange={updateProfileField}
              className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 text-sm text-[#F5F3FF] outline-none focus:border-[#8B5CF6]"
            >
              <option value="violet">Violet</option>
              <option value="blue">Blue</option>
              <option value="crimson">Crimson</option>
              <option value="gold">Gold</option>
            </select>
          </div>
          <div>
            <label htmlFor="profile-bio" className="text-sm font-medium text-[#F5F3FF]">
              Bio
            </label>
            <textarea
              id="profile-bio"
              name="bio"
              maxLength={280}
              rows={4}
              value={profile.bio}
              onChange={updateProfileField}
              className="mt-2 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 py-3 text-sm text-[#F5F3FF] outline-none focus:border-[#8B5CF6]"
            />
          </div>
          <button
            type="submit"
            disabled={profileLoading || Boolean(uploadingKind)}
            className="min-h-11 w-full rounded-xl bg-[#8B5CF6] px-5 py-3 text-sm font-semibold text-white hover:bg-[#7C3AED] disabled:opacity-60"
          >
            {profileLoading ? 'Saving…' : 'Save profile'}
          </button>
        </form>

        <div className="space-y-6">
          <form
            onSubmit={savePassword}
            noValidate
            className="card-border space-y-5 rounded-2xl p-5 sm:p-6"
          >
            {passwordError ? <FormAlert>{passwordError}</FormAlert> : null}
            <PasswordField
              id="change-current-password"
              label="Current password"
              autoComplete="current-password"
              value={passwords.currentPassword}
              onChange={(event) =>
                setPasswords((current) => ({
                  ...current,
                  currentPassword: event.target.value,
                }))
              }
            />
            <PasswordField
              id="change-new-password"
              label="New password"
              autoComplete="new-password"
              value={passwords.newPassword}
              onChange={(event) =>
                setPasswords((current) => ({
                  ...current,
                  newPassword: event.target.value,
                }))
              }
            />
            <PasswordField
              id="change-confirm-password"
              label="Confirm new password"
              autoComplete="new-password"
              value={passwords.confirmNewPassword}
              onChange={(event) =>
                setPasswords((current) => ({
                  ...current,
                  confirmNewPassword: event.target.value,
                }))
              }
            />
            <button
              type="submit"
              disabled={passwordLoading}
              className="min-h-11 w-full rounded-xl border border-[#8B5CF6]/50 px-5 py-3 text-sm font-semibold text-[#C4B5FD] hover:bg-[#8B5CF6]/10 disabled:opacity-60"
            >
              {passwordLoading ? 'Changing…' : 'Change password'}
            </button>
          </form>

          <div className="card-border rounded-2xl p-5 sm:p-6">
            <p className="text-sm text-[#A1A1AA]">
              Email verification status:{' '}
              <span className="font-medium text-[#F5F3FF]">
                {user?.isEmailVerified ? 'Verified' : 'Not verified'}
              </span>
            </p>
            {!user?.isEmailVerified ? (
              <button
                type="button"
                onClick={requestVerification}
                className="mt-4 min-h-11 rounded-xl border border-[#8B5CF6]/50 px-5 py-3 text-sm font-semibold text-[#C4B5FD] hover:bg-[#8B5CF6]/10"
              >
                Request verification email
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </PageShell>
  )
}
