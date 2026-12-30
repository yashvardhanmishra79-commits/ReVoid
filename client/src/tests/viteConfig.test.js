import { describe, expect, it } from 'vitest'
import { validateProductionApiUrl } from '../utils/productionApiUrl.js'

describe('production API URL validation', () => {
  it.each(['https://api.example.com/api/v1', '/api/v1'])('accepts %s', (value) => {
    expect(() => validateProductionApiUrl({ VITE_API_URL: value })).not.toThrow()
  })

  it.each([
    ['missing', {}],
    ['BOM-prefixed', { '\ufeffVITE_API_URL': '/api/v1' }],
    ['HTTP', { VITE_API_URL: 'http://api.example.com/api/v1' }],
    ['protocol-relative', { VITE_API_URL: '//api.example.com/api/v1' }],
    ['credentials', { VITE_API_URL: 'https://user:pass@api.example.com/api/v1' }],
    ['malformed', { VITE_API_URL: 'https:// bad host/api' }],
    ['query string', { VITE_API_URL: 'https://api.example.com/api?v=1' }],
    ['fragment', { VITE_API_URL: 'https://api.example.com/api#v1' }],
  ])('rejects %s URL input', (_label, environment) => {
    expect(() => validateProductionApiUrl(environment)).toThrow()
  })
})
