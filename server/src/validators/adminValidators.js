import { z } from 'zod'

export const listUsersQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    role: z.enum(['USER', 'SUPER_ADMIN']).optional(),
    isActive: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
  })
  .strict()
