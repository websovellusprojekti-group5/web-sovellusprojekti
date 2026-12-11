import express from 'express'
import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import tmdbRouter from '../routes/tmdbRouter.js'
import errorHandler from '../middleware/errorHandler.js'

const app = express()
app.use('/api/tmdb', tmdbRouter)
app.use(errorHandler)

describe('GET /api/tmdb/movie/:id/similar', () => {
  let fetchMock

  beforeEach(() => {
    vi.stubEnv('TMDB_API_KEY', 'test-key')
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('rejects invalid movie IDs without calling TMDB', async () => {
    const response = await request(app).get('/api/tmdb/movie/0/similar')

    expect(response.status).toBe(400)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('returns similar movies from TMDB in Finnish', async () => {
    const data = { results: [{ id: 2, title: 'Elokuva' }] }
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => data
    })

    const response = await request(app).get('/api/tmdb/movie/1/similar')

    expect(response.status).toBe(200)
    expect(response.body).toEqual(data)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    const url = new URL(fetchMock.mock.calls[0][0])
    expect(url.pathname).toBe('/3/movie/1/similar')
    expect(url.searchParams.get('language')).toBe('fi-FI')
  })

  it('returns TMDB failures as API errors', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 429 })

    const response = await request(app).get('/api/tmdb/movie/1/similar')

    expect(response.status).toBe(429)
    expect(response.body.error).toBe('TMDB API request failed')
  })
})
