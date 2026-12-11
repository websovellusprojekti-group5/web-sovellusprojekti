import express from 'express'
import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import tmdbRouter, { buildMovieRecommendations } from '../routes/tmdbRouter.js'
import errorHandler from '../middleware/errorHandler.js'

const app = express()
app.use('/api/tmdb', tmdbRouter)
app.use(errorHandler)

describe('GET /api/tmdb/movie/:id/recommendations', () => {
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
    const response = await request(app).get('/api/tmdb/movie/0/recommendations')

    expect(response.status).toBe(400)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('prioritizes collection and recommendation results, then fills from relevant similar movies', async () => {
    const responseData = {
      '/3/movie/1': {
        id: 1,
        genres: [{ id: 10 }, { id: 20 }, { id: 30 }],
        belongs_to_collection: { id: 80 }
      },
      '/3/movie/1/recommendations': {
        results: [
          { id: 3, poster_path: '/3.jpg', genre_ids: [10, 20] },
          { id: 4, poster_path: '/4.jpg', genre_ids: [10] },
          { id: 5, poster_path: '/5.jpg', genre_ids: [20, 30] },
          { id: 6, poster_path: null, genre_ids: [10, 20] }
        ]
      },
      '/3/collection/80': {
        parts: [
          { id: 1, poster_path: '/1.jpg', genre_ids: [10, 20, 30] },
          { id: 2, poster_path: '/2.jpg', genre_ids: [30] }
        ]
      },
      '/3/movie/1/similar': {
        results: [
          { id: 7, poster_path: '/7.jpg', genre_ids: [20, 30] },
          { id: 8, poster_path: '/8.jpg', genre_ids: [10, 20] },
          { id: 9, poster_path: '/9.jpg', genre_ids: [10] }
        ]
      }
    }

    fetchMock.mockImplementation(url => {
      const data = responseData[new URL(url).pathname]
      return Promise.resolve({
        ok: true,
        json: async () => data
      })
    })

    const response = await request(app).get('/api/tmdb/movie/1/recommendations')

    expect(response.status).toBe(200)
    expect(response.body.results.map(movie => movie.id)).toEqual([2, 3, 5, 7, 8])
    expect(fetchMock).toHaveBeenCalledTimes(4)

    for (const [url] of fetchMock.mock.calls) {
      expect(new URL(url).searchParams.get('language')).toBe('fi-FI')
    }
  })

  it('does not request similar movies when collection and recommendations already fill five slots', async () => {
    const responseData = {
      '/3/movie/1': {
        id: 1,
        genres: [{ id: 10 }],
        belongs_to_collection: { id: 80 }
      },
      '/3/movie/1/recommendations': {
        results: [
          { id: 3, poster_path: '/3.jpg', genre_ids: [10] },
          { id: 4, poster_path: '/4.jpg', genre_ids: [10] },
          { id: 5, poster_path: '/5.jpg', genre_ids: [10] }
        ]
      },
      '/3/collection/80': {
        parts: [
          { id: 2, poster_path: '/2.jpg', genre_ids: [10] },
          { id: 6, poster_path: '/6.jpg', genre_ids: [10] }
        ]
      }
    }

    fetchMock.mockImplementation(url => Promise.resolve({
      ok: true,
      json: async () => responseData[new URL(url).pathname]
    }))

    const response = await request(app).get('/api/tmdb/movie/1/recommendations')

    expect(response.body.results.map(movie => movie.id)).toEqual([2, 6, 3, 4, 5])
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('returns TMDB failures as API errors', async () => {
    fetchMock.mockImplementation(url => Promise.resolve(
      new URL(url).pathname.endsWith('/recommendations')
        ? { ok: false, status: 429 }
        : { ok: true, json: async () => ({ id: 1, genres: [] }) }
    ))

    const response = await request(app).get('/api/tmdb/movie/1/recommendations')

    expect(response.status).toBe(429)
    expect(response.body.error).toBe('TMDB API request failed')
  })

  it('filters duplicate and unrelated entries from combined TMDB results', () => {
    const movies = buildMovieRecommendations(
      1,
      { genres: [{ id: 10 }, { id: 20 }, { id: 30 }] },
      { parts: [{ id: 1, poster_path: '/1.jpg' }] },
      [
        { id: 2, poster_path: '/2.jpg', genre_ids: [10, 20] },
        { id: 3, poster_path: '/3.jpg', genre_ids: [10] }
      ],
      [
        { id: 2, poster_path: '/2.jpg', genre_ids: [10, 20] },
        { id: 4, poster_path: '/4.jpg', genre_ids: [10, 30] }
      ]
    )

    expect(movies.map(movie => movie.id)).toEqual([2, 4])
  })

  it('never returns more than five results', () => {
    const movies = buildMovieRecommendations(
      1,
      { genres: [{ id: 10 }] },
      {
        parts: Array.from({ length: 7 }, (_, index) => ({
          id: index + 2,
          poster_path: `/${index + 2}.jpg`
        }))
      },
      [{ id: 20, poster_path: '/20.jpg', genre_ids: [10] }],
      []
    )

    expect(movies).toHaveLength(5)
    expect(movies.map(movie => movie.id)).toEqual([2, 3, 4, 5, 6])
  })
})
