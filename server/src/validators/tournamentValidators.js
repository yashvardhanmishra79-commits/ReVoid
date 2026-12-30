import { z } from 'zod'

const dateSchema = z.coerce.date()

const createTournamentBaseSchema = z
  .object({
    title: z.string().trim().min(3).max(100),
    slug: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9-]+$/)
        .optional(),
    ),
    description: z.string().trim().min(10).max(4000),
    gameCompatibility: z.enum(['FFI', 'FFM', 'BOTH']),
    mode: z.enum(['SOLO', 'DUO', 'SQUAD', 'CLASH_SQUAD']),
    status: z
      .enum(['DRAFT', 'UPCOMING', 'REGISTRATION_OPEN', 'ONGOING', 'COMPLETED', 'CANCELLED'])
      .default('DRAFT'),
    startAt: dateSchema,
    registrationEndsAt: dateSchema,
    maxParticipants: z.coerce.number().int().min(1).max(10000),
    entryFee: z.coerce.number().min(0).default(0),
    prizePool: z.string().trim().max(100).optional(),
    rules: z.string().trim().max(8000).optional(),
    map: z.string().trim().max(100).optional(),
    serverRegion: z.string().trim().max(100).optional(),
    thumbnail: z
      .string()
      .trim()
      .url()
      .max(2048)
      .refine((value) => new URL(value).protocol === 'https:', 'Thumbnail URL must use HTTPS')
      .optional(),
  })
  .strict()

export const createTournamentSchema = createTournamentBaseSchema
  .refine((value) => ['DRAFT', 'UPCOMING'].includes(value.status), {
    path: ['status'],
    message: 'New tournaments must start as DRAFT or UPCOMING',
  })
  .refine((value) => value.registrationEndsAt <= value.startAt, {
    path: ['registrationEndsAt'],
    message: 'Registration end must be before tournament start',
  })
  .refine((value) => value.entryFee === 0, {
    path: ['entryFee'],
    message: 'Paid tournaments are disabled until payment processing is implemented',
  })

const tournamentQuerySchema = z
  .object({
    search: z.string().trim().max(80).optional(),
    status: z.enum(['UPCOMING', 'REGISTRATION_OPEN', 'ONGOING', 'COMPLETED']).optional(),
    gameCompatibility: z.enum(['FFI', 'FFM', 'BOTH']).optional(),
    mode: z.enum(['SOLO', 'DUO', 'SQUAD', 'CLASH_SQUAD']).optional(),
    page: z.coerce.number().int().min(1).max(10000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(100),
  })
  .strict()

export const listTournamentsQuerySchema = tournamentQuerySchema

export const listAdminTournamentsQuerySchema = z
  .object({
    search: z.string().trim().max(80).optional(),
    status: z
      .enum(['DRAFT', 'UPCOMING', 'REGISTRATION_OPEN', 'ONGOING', 'COMPLETED', 'CANCELLED'])
      .optional(),
    page: z.coerce.number().int().min(1).max(10000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(100),
  })
  .strict()

export const listAdminUsersQuerySchema = z
  .object({
    search: z.string().trim().max(80).optional(),
    role: z.enum(['USER', 'SUPER_ADMIN']).optional(),
    isActive: z
      .enum(['true', 'false'])
      .transform((value) => value === 'true')
      .optional(),
    page: z.coerce.number().int().min(1).max(10000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(100),
  })
  .strict()

export const updateTournamentSchema = createTournamentBaseSchema
  .partial()
  .strict()
  .refine((value) => value.entryFee === undefined || value.entryFee === 0, {
    path: ['entryFee'],
    message: 'Paid tournaments are disabled until payment processing is implemented',
  })

export const registerTournamentSchema = z
  .object({
    teamName: z.string().trim().max(60).optional(),
    teamMembers: z.array(z.string().trim().toLowerCase().min(3).max(20)).max(3).default([]),
  })
  .strict()

export const createMatchSchema = z
  .object({
    stage: z.string().trim().max(60).default('Main Stage'),
    matchNumber: z.coerce.number().int().min(1),
    scheduledAt: dateSchema,
    status: z.enum(['SCHEDULED', 'LIVE', 'COMPLETED', 'CANCELLED']).default('SCHEDULED'),
    roomId: z.string().trim().max(100).optional(),
    roomPassword: z.string().trim().max(100).optional(),
    notes: z.string().trim().max(2000).optional(),
  })
  .strict()

export const updateMatchSchema = createMatchSchema.partial().strict()

export const matchResultSchema = z
  .object({
    registrationId: z.string().min(1),
    placement: z.coerce.number().int().min(1),
    kills: z.coerce.number().int().min(0),
    points: z.coerce.number().int().min(0),
  })
  .strict()

export const matchResultsSchema = z
  .object({
    results: z.array(matchResultSchema).min(1).max(100),
  })
  .strict()

export const updateRegistrationStatusSchema = z
  .object({
    status: z.enum(['REGISTERED', 'WAITLISTED', 'CANCELLED']),
  })
  .strict()

export const updateUserRoleSchema = z
  .object({
    role: z.enum(['USER', 'SUPER_ADMIN']),
  })
  .strict()

export const updateUserStatusSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict()
