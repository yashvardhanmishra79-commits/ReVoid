export function serializeUser(user) {
  return {
    id: user._id.toString(),
    username: user.username,
    email: user.email,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
    isActive: user.isActive,
    displayName: user.displayName,
    ign: user.ign ?? null,
    freeFireUid: user.freeFireUid ?? null,
    avatar: user.avatar ?? null,
    banner: user.banner ?? null,
    profileTheme: user.profileTheme ?? 'violet',
    bio: user.bio ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}
