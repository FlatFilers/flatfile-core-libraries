import { CrossEnvConfig } from '@flatfile/cross-env-config'
import { AuthenticatedClient } from './authenticated.client'

describe('AuthenticatedClient', () => {
  let mockFetch: jest.Mock

  const jsonResponse = (data: unknown, status = 200) =>
    new Response(JSON.stringify({ data }), {
      status,
      headers: { 'content-type': 'application/json' },
    })

  const textResponse = (body: string, status = 200) =>
    new Response(body, {
      status,
      headers: { 'content-type': 'text/plain' },
    })

  beforeEach(() => {
    jest.spyOn(CrossEnvConfig, 'get').mockReturnValue(undefined)
    jest.spyOn(console, 'log').mockImplementation(() => {})
    mockFetch = jest.fn()
    jest.spyOn(globalThis, 'fetch').mockImplementation(mockFetch)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  describe('construction', () => {
    test('defaults the api url and access token', () => {
      const client = new AuthenticatedClient()

      expect(client._apiUrl).toBe('https://platform.flatfile.com/api/')
      expect(client._accessToken).toBe('...')
    })

    test('uses the given access token and api url', () => {
      const client = new AuthenticatedClient('token-123', 'https://example.com/api')

      expect(client._accessToken).toBe('token-123')
      expect(client._apiUrl).toBe('https://example.com/api/')
    })

    test('prefers AGENT_INTERNAL_URL from config over the apiUrl argument', () => {
      jest
        .spyOn(CrossEnvConfig, 'get')
        .mockImplementation((key) =>
          key === 'AGENT_INTERNAL_URL' ? 'https://internal.example.com' : undefined
        )

      const client = new AuthenticatedClient('token-123', 'https://example.com/api')

      expect(client._apiUrl).toBe('https://internal.example.com/')
    })

    test('prefers the config bearer token over the default', () => {
      jest
        .spyOn(CrossEnvConfig, 'get')
        .mockImplementation((key) =>
          key === 'FLATFILE_BEARER_TOKEN' ? 'bearer-token' : undefined
        )

      const client = new AuthenticatedClient()

      expect(client._accessToken).toBe('bearer-token')
    })
  })

  describe('fetch', () => {
    test('sends a GET request with auth headers', async () => {
      mockFetch.mockResolvedValue(jsonResponse({ id: 'rec_1' }))
      const client = new AuthenticatedClient('token-123')

      await client.fetch('/records/rec_1')

      expect(mockFetch).toHaveBeenCalledWith(
        'https://platform.flatfile.com/api//records/rec_1',
        expect.objectContaining({
          method: 'GET',
          headers: {
            Authorization: 'Bearer token-123',
            'x-disable-hooks': 'true',
            'Content-Type': 'application/json',
          },
        })
      )
    })

    test('returns the parsed data payload of a JSON response', async () => {
      mockFetch.mockResolvedValue(jsonResponse({ id: 'rec_1' }))
      const client = new AuthenticatedClient('token-123')

      await expect(client.fetch('/records/rec_1')).resolves.toEqual({
        id: 'rec_1',
      })
    })

    test('returns the raw body of a non-JSON response', async () => {
      mockFetch.mockResolvedValue(textResponse('ok'))
      const client = new AuthenticatedClient('token-123')

      await expect(client.fetch('/health')).resolves.toBe('ok')
    })

    test('logs and swallows HTTP errors, resolving undefined', async () => {
      mockFetch.mockResolvedValue(jsonResponse({}, 500))
      const client = new AuthenticatedClient('token-123')

      await expect(client.fetch('/records/rec_1')).resolves.toBeUndefined()
      expect(console.log).toHaveBeenCalledWith(
        'event.fetch error: ',
        expect.any(Error)
      )
    })

    test('merges custom headers, method, and body from options', async () => {
      mockFetch.mockResolvedValue(textResponse('created', 201))
      const client = new AuthenticatedClient('token-123')

      await client.fetch('/records', {
        method: 'POST',
        headers: { 'x-custom': 'yes' },
        data: '{"id":"rec_1"}',
      })

      expect(mockFetch).toHaveBeenCalledWith(
        'https://platform.flatfile.com/api//records',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'x-custom': 'yes',
            Authorization: 'Bearer token-123',
          }),
          body: '{"id":"rec_1"}',
        })
      )
    })
  })
})
