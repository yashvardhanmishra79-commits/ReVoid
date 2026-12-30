import { useState } from 'react'
import { FormAlert } from '../components/auth/FormAlert.jsx'
import { FormField } from '../components/auth/FormField.jsx'
import { PasswordField } from '../components/auth/PasswordField.jsx'
import { PageShell } from '../components/common/PageShell.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { getApiErrorMessage } from '../services/api.js'

const themes = [
  { value: 'violet', label: 'Violet' },
  { value: 'blue', label: 'Electric blue' },
  { value: 'crimson', label: 'Crimson' },
  { value: 'gold', label: 'Gold' },
]

const themeStyles = {
  violet: { frame: 'border-[#8B5CF6]', text: 'text-[#C4B5FD]' },
  blue: { frame: 'border-[#3B82F6]', text: 'text-[#93C5FD]' },
  crimson: { frame: 'border-[#E11D48]', text: 'text-[#FDA4AF]' },
  gold: { frame: 'border-[#D97706]', text: 'text-[#FCD34D]' },
}

function ImagePreview({ src, label, fallback }) {
  if (src) {
    return <img src={src} alt={label} className="h-full w-full object-cover" />
  }

  return (
    <div className="flex h-full w-full items-center justify-center bg-[#171321] text-3xl font-bold text-[#C4B5FD]">
      {fallback}
    </div>
  )
}

export default function Profile() {
  const { user, updateProfile, uploadProfileImage, changePassword, requestEmailVerification } =
    useAuth()
  const [profile, setProfile] = useState(() => ({
    displayName: user?.displayName ?? '',
    ign: user?.ign ?? '',
    freeFireUid: user?.freeFireUid ?? '',
    avatar: user?.avatar ?? '',
    banner: user?.banner ?? '',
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
  const [uploading, setUploading] = useState({ avatar: false, banner: false })
  const activeTheme = themeStyles[profile.profileTheme] ?? themeStyles.violet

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

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setProfileError('Choose a JPG, PNG or WebP image.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setProfileError('Images must be 5 MB or smaller.')
      return
    }

    setProfileError('')
    setSuccess('')
    setUploading((current) => ({ ...current, [kind]: true }))

    try {
      const updatedUser = await uploadProfileImage(file, kind)
      setProfile((current) => ({ ...current, [kind]: updatedUser[kind] ?? '' }))
      setSuccess(kind === 'avatar' ? 'Profile picture updated.' : 'Profile banner updated.')
    } catch (error) {
      setProfileError(getApiErrorMessage(error, 'Unable to upload image'))
    } finally {
      setUploading((current) => ({ ...current, [kind]: false }))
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
      const updatedUser = await updateProfile({
        displayName: profile.displayName,
        ign: profile.ign,
        freeFireUid: profile.freeFireUid,
        bio: profile.bio,
        profileTheme: profile.profileTheme,
      })
      setProfile((current) => ({
        ...current,
        avatar: updatedUser.avatar ?? '',
        banner: updatedUser.banner ?? '',
      }))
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
      title="Your player profile"
      description="Personalize your ReVoid identity and keep your player details up to date."
    >
      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-6">
          <section className="card-border overflow-hidden rounded-2xl">
            <div className="relative h-36 bg-gradient-to-r from-[#24134B] via-[#31205E] to-[#102B4F] sm:h-44">
              {profile.banner ? (
                <img
                  src={profile.banner}
                  alt="Profile banner"
                  className="h-full w-full object-cover"
                />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-t from-[#09090D]/70 to-transparent" />
            </div>
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-end">
              <div
                className={
                  '-mt-14 h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-4 border-[#111018] bg-[#171321] sm:-mt-16 sm:h-28 sm:w-28 ' +
                  activeTheme.frame
                }
              >
                <ImagePreview
                  src={profile.avatar}
                  label="Profile picture"
                  fallback={(profile.displayName || user?.username || 'P')
                    .slice(0, 1)
                    .toUpperCase()}
                />
              </div>
              <div className="min-w-0 pb-1">
                <p className={'truncate text-lg font-semibold ' + activeTheme.text}>
                  {profile.displayName || user?.username}
                </p>
                <p className="text-sm text-[#A1A1AA]">@{user?.username}</p>
              </div>
            </div>
            {profileError ? (
              <div className="px-5 pb-4">
                <FormAlert>{profileError}</FormAlert>
              </div>
            ) : null}
            {success ? (
              <div className="px-5 pb-4">
                <FormAlert type="success">{success}</FormAlert>
              </div>
            ) : null}
            <div className="grid gap-4 border-t border-[#272733] p-5 sm:grid-cols-2">
              <div>
                <label htmlFor="avatar-upload" className="text-sm font-medium text-[#F5F3FF]">
                  Profile picture
                </label>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  Square crop, JPG/PNG/WebP, up to 5 MB.
                </p>
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => handleImageUpload(event, 'avatar')}
                  disabled={uploading.avatar}
                  className="mt-3 block w-full text-xs text-[#A1A1AA] file:mr-3 file:rounded-lg file:border-0 file:bg-[#8B5CF6]/15 file:px-3 file:py-2 file:font-semibold file:text-[#C4B5FD] disabled:opacity-60"
                />
                {uploading.avatar ? (
                  <p className="mt-2 text-xs text-[#C4B5FD]">Uploading picture…</p>
                ) : null}
              </div>
              <div>
                <label htmlFor="banner-upload" className="text-sm font-medium text-[#F5F3FF]">
                  Profile banner
                </label>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  Wide cover image, JPG/PNG/WebP, up to 5 MB.
                </p>
                <input
                  id="banner-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => handleImageUpload(event, 'banner')}
                  disabled={uploading.banner}
                  className="mt-3 block w-full text-xs text-[#A1A1AA] file:mr-3 file:rounded-lg file:border-0 file:bg-[#8B5CF6]/15 file:px-3 file:py-2 file:font-semibold file:text-[#C4B5FD] disabled:opacity-60"
                />
                {uploading.banner ? (
                  <p className="mt-2 text-xs text-[#C4B5FD]">Uploading banner…</p>
                ) : null}
              </div>
            </div>
          </section>

          <form
            onSubmit={saveProfile}
            noValidate
            className="card-border space-y-5 rounded-2xl p-5 sm:p-6"
          >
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
              <p className="mt-1 text-right text-xs text-[#71717A]">{profile.bio.length}/280</p>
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
                className="mt-2 min-h-11 w-full rounded-xl border border-[#272733] bg-[#09090D] px-4 py-3 text-sm text-[#F5F3FF] outline-none focus:border-[#8B5CF6]"
              >
                {themes.map((theme) => (
                  <option key={theme.value} value={theme.value}>
                    {theme.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={profileLoading}
              className="min-h-11 w-full rounded-xl bg-[#8B5CF6] px-5 py-3 text-sm font-semibold text-white hover:bg-[#7C3AED] disabled:opacity-60"
            >
              {profileLoading ? 'Saving…' : 'Save profile'}
            </button>
          </form>
        </div>

        <div className="space-y-6">
          <form
            onSubmit={savePassword}
            noValidate
            className="card-border space-y-5 rounded-2xl p-5 sm:p-6"
          >
            <div>
              <h2 className="text-base font-semibold text-[#F5F3FF]">Account security</h2>
              <p className="mt-1 text-sm text-[#A1A1AA]">Change your password regularly.</p>
            </div>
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
            <h2 className="text-base font-semibold text-[#F5F3FF]">Email verification</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Status:{' '}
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
