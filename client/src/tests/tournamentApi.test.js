import { beforeEach, describe, expect, test, vi } from 'vitest'

vi.mock('../services/api.js', () => ({
  api: { get: vi.fn() },
}))

import { api } from '../services/api.js'
import { getTournaments } from '../services/tournamentApi.js'

describe('getTournaments query normalization', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.get.mockResolvedValue({ data: { tournaments: [] } })
  })

  test('omits empty All-filter values instead of sending invalid query parameters', async () => {
    await getTournaments({
      search: '',
      status: '',
      gameCompatibility: '',
      mode: '',
    })

    expect(api.get).toHaveBeenCalledWith('/tournaments', { params: {} })
  })

  test('preserves active filters and pagination together', async () => {
    await getTournaments({
      search: 'open cup',
      status: 'UPCOMING',
      gameCompatibility: 'FFI',
      mode: 'SOLO',
      page: 2,
      limit: 12,
    })

    expect(api.get).toHaveBeenCalledWith('/tournaments', {
      params: {
        search: 'open cup',
        status: 'UPCOMING',
        gameCompatibility: 'FFI',
        mode: 'SOLO',
        page: 2,
        limit: 12,
      },
    })
  })
})
