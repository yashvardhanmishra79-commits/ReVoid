import mongoose from 'mongoose'

const { Schema } = mongoose

const userSchema = new Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      minlength: 3,
      maxlength: 20,
      match: /^[a-z0-9_]+$/,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['USER', 'SUPER_ADMIN'],
      default: 'USER',
      required: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
    displayName: {
      type: String,
      trim: true,
      minlength: 1,
      maxlength: 50,
      default: '',
    },
    ign: {
      type: String,
      trim: true,
      minlength: 1,
      maxlength: 24,
    },
    freeFireUid: {
      type: String,
      trim: true,
      match: /^\d{8,20}$/,
    },
    avatar: {
      type: String,
      trim: true,
      maxlength: 2048,
      validate: {
        validator(value) {
          if (!value) return true
          try {
            return new URL(value).protocol === 'https:'
          } catch {
            return false
          }
        },
        message: 'Avatar must be a valid HTTPS URL',
      },
    },
    banner: {
      type: String,
      trim: true,
      maxlength: 2048,
      validate: {
        validator(value) {
          if (!value) return true
          try {
            return new URL(value).protocol === 'https:'
          } catch {
            return false
          }
        },
        message: 'Banner must be a valid HTTPS URL',
      },
    },
    profileTheme: {
      type: String,
      enum: ['violet', 'blue', 'crimson', 'gold'],
      default: 'violet',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 280,
    },
    passwordChangedAt: {
      type: Date,
      default: Date.now,
    },
    authSessionVersion: {
      type: Number,
      default: 0,
      select: false,
    },
    emailVerificationTokenHash: {
      type: String,
      select: false,
    },
    emailVerificationExpiresAt: {
      type: Date,
      select: false,
    },
    passwordResetTokenHash: {
      type: String,
      select: false,
    },
    passwordResetExpiresAt: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_document, result) {
        delete result.passwordHash
        delete result.authSessionVersion
        delete result.emailVerificationTokenHash
        delete result.emailVerificationExpiresAt
        delete result.passwordResetTokenHash
        delete result.passwordResetExpiresAt
        return result
      },
    },
  },
)

userSchema.index({ username: 1 }, { unique: true })
userSchema.index({ email: 1 }, { unique: true })
userSchema.index({ freeFireUid: 1 }, { unique: true, sparse: true })

const User = mongoose.model('User', userSchema)

export default User
