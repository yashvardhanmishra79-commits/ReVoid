import { z } from 'zod'
import { isCloudinaryImageUrl } from '../utils/cloudinaryImageUrl.js'

const nullableText = (maximum, message) =>
  z.preprocess(
    (value) => (value === '' ? null : value),
    z.string().trim().max(maximum, message).nullable().optional(),
  )

const secureImageUrl = (field) =>
  z.preprocess(
    (value) => (value === '' ? null : value),
    z
      .string()
      .trim()
      .url(field + ' must be a valid URL')
      .max(2048)
      .refine(
        isCloudinaryImageUrl,
        field + ' must be an image hosted by the configured Cloudinary account',
      )
      .nullable()
      .optional(),
  )

export const updateProfileSchema = z
  .object({
    displayName: z.string().trim().min(1).max(50).optional(),
    ign: nullableText(24, 'IGN must be at most 24 characters'),
    freeFireUid: z.preprocess(
      (value) => (value === '' ? null : value),
      z
        .string()
        .trim()
        .regex(/^\d{8,20}$/, 'Free Fire UID must contain 8 to 20 digits')
        .nullable()
        .optional(),
    ),
    avatar: secureImageUrl('Avatar'),
    banner: secureImageUrl('Banner'),
    profileTheme: z.enum(['violet', 'blue', 'crimson', 'gold']).optional(),
    bio: nullableText(280, 'Bio must be at most 280 characters'),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one profile field is required',
  })

export const profileMediaSignatureSchema = z.object({ kind: z.enum(['avatar', 'banner']) }).strict()
