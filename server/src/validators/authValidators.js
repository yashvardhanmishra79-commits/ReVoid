import { z } from 'zod'

const passwordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/\d/, 'Password must contain a number')
  .regex(/[^A-Za-z0-9\s]/, 'Password must contain a symbol')

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Username must be at least 3 characters')
  .max(20, 'Username must be at most 20 characters')
  .regex(/^[a-z0-9_]+$/, 'Username can contain only lowercase letters, numbers and underscores')

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Email address is invalid')
  .max(254, 'Email address is too long')

export const registerSchema = z
  .object({
    username: usernameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .strict()
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Password confirmation does not match',
  })

export const loginSchema = z
  .object({
    identifier: z
      .string()
      .trim()
      .toLowerCase()
      .min(3, 'Email or username is required')
      .max(254, 'Email or username is too long'),
    password: z.string().min(1, 'Password is required').max(128),
  })
  .strict()

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required').max(128),
    newPassword: passwordSchema,
    confirmNewPassword: z.string(),
  })
  .strict()
  .refine((value) => value.newPassword === value.confirmNewPassword, {
    path: ['confirmNewPassword'],
    message: 'Password confirmation does not match',
  })
  .refine((value) => value.currentPassword !== value.newPassword, {
    path: ['newPassword'],
    message: 'New password must be different from the current password',
  })

export const forgotPasswordSchema = z.object({ email: emailSchema }).strict()

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(32).max(256),
    newPassword: passwordSchema,
    confirmNewPassword: z.string(),
  })
  .strict()
  .refine((value) => value.newPassword === value.confirmNewPassword, {
    path: ['confirmNewPassword'],
    message: 'Password confirmation does not match',
  })

export const verifyEmailSchema = z.object({ token: z.string().trim().min(32).max(256) }).strict()
