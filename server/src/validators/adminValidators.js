import { z } from 'zod'

export const listUsersQuerySchema = z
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
