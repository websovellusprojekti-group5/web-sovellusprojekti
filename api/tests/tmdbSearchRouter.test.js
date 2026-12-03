import express from 'express'
import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import tmdbSearchRouter from '../routes/tmdbSearchRouter.js'
import errorHandler from '../middleware/errorHandler.js'

const app = express()
app.use('/api/tmdb/search', tmdbSearchRouter)
app.use(errorHandler)

const searchTypes = ['movie', 'person', 'keyword']
const success = (results = [], pagination = {}) => ({
  ok: true,
  json: async () => ({
    results,
    page: 1,
    total_pages: 1,
    total_results: results.length,
    ...pagination
  })
})

describe('GET /api/tmdb/search', () => {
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

  it('returns 400 when the query is missing, repeated or blank', async () => {
    const responses = await Promise.all([
      request(app).get('/api/tmdb/search'),
      request(app).get('/api/tmdb/search?query=Alien&query=Avatar'),
      request(app).get('/api/tmdb/search').query({ query: '   ' })
    ])

    expect(responses.map(({ status }) => status)).toEqual([400, 400, 400])
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each(['0', '-1', 'abc', '501'])(
    'returns 400 for an invalid page number: %s',
    async (page) => {
      const response = await request(app)
        .get('/api/tmdb/search')
        .query({ query: 'Iron Man', page })

      expect(response.status).toBe(400)
      expect(fetchMock).not.toHaveBeenCalled()
    }
  )

  it('returns 500 when the API key is missing', async () => {
    vi.stubEnv('TMDB_API_KEY', undefined)

    const response = await request(app)
      .get('/api/tmdb/search')
      .query({ query: 'Alien' })

    expect(response.status).toBe(500)
    expect(response.body.error).toBe('TMDB API key is not configured')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it.each(searchTypes)(
    'returns the TMDB error status when the %s search fails',
    async (failedType) => {
      fetchMock.mockImplementation((url) => Promise.resolve(
        new URL(url).pathname.endsWith(`/search/${failedType}`)
          ? { ok: false, status: 429 }
          : success()
      ))

      const response = await request(app)
        .get('/api/tmdb/search')
        .query({ query: 'Alien' })

      expect(response.status).toBe(429)
      expect(response.body.error).toBe('TMDB API request failed')
    }
  )

  it('returns movie, person and keyword results in separate categories', async () => {
    const movies = [{ id: 348, title: 'Alien' }]
    const people = [{ id: 6384, name: 'Alien Creature' }]
    const keywords = [{ id: 123, name: 'alien' }]

    fetchMock
      .mockResolvedValueOnce(success(movies))
      .mockResolvedValueOnce(success(people))
      .mockResolvedValueOnce(success(keywords))

    const response = await request(app)
      .get('/api/tmdb/search')
      .query({ query: '  Alien  ' })

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      movies,
      people,
      keywords,
      moviePagination: {
        page: 1,
        totalPages: 1,
        totalResults: 1
      },
      personFilmography: null
    })
    expect(fetchMock).toHaveBeenCalledTimes(3)

    const requestedUrls = fetchMock.mock.calls.map(([url]) => new URL(url))
    expect(requestedUrls.map(({ pathname }) => pathname)).toEqual([
      '/3/search/movie',
      '/3/search/person',
      '/3/search/keyword'
    ])
    expect(requestedUrls.every(
      (url) => url.searchParams.get('query') === 'Alien'
    )).toBe(true)
    expect(requestedUrls[0].searchParams.get('page')).toBe('1')
    expect(requestedUrls[1].searchParams.has('page')).toBe(false)
    expect(requestedUrls[2].searchParams.has('page')).toBe(false)
  })

  it('requests the selected movie page and returns TMDB pagination metadata', async () => {
    const movies = [{ id: 1, title: 'Iron Man 2' }]
    fetchMock
      .mockResolvedValueOnce(success(movies, {
        page: 2,
        total_pages: 4,
        total_results: 65
      }))
      .mockResolvedValueOnce(success())
      .mockResolvedValueOnce(success())

    const response = await request(app)
      .get('/api/tmdb/search')
      .query({ query: 'Iron Man', page: '2' })

    expect(response.status).toBe(200)
    expect(response.body.movies).toEqual(movies)
    expect(response.body.moviePagination).toEqual({
      page: 2,
      totalPages: 4,
      totalResults: 65
    })
    expect(new URL(fetchMock.mock.calls[0][0]).searchParams.get('page'))
      .toBe('2')
  })

  it('returns empty arrays when there are no matches', async () => {
    fetchMock.mockResolvedValue(success())

    const response = await request(app)
      .get('/api/tmdb/search')
      .query({ query: 'no-matching-result' })

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      movies: [],
      people: [],
      keywords: [],
      moviePagination: {
        page: 1,
        totalPages: 1,
        totalResults: 0
      },
      personFilmography: null
    })
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('includes the matching person’s acting credits without duplicating movie results', async () => {
    const searchedMovie = { id: 348, title: 'The Martian' }
    const person = { id: 1892, name: 'Matt Damon' }
    const matchingCredit = { id: 348, title: 'The Martian' }
    const actingCredit = { id: 1124, title: 'The Prestige' }

    fetchMock
      .mockResolvedValueOnce(success([searchedMovie]))
      .mockResolvedValueOnce(success([person]))
      .mockResolvedValueOnce(success())
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ cast: [matchingCredit, actingCredit] })
      })

    const response = await request(app)
      .get('/api/tmdb/search')
      .query({ query: '  matt   damon ' })

    expect(response.status).toBe(200)
    expect(response.body.personFilmography).toEqual({
      person: { id: person.id, name: person.name },
      movies: [actingCredit]
    })
    expect(fetchMock).toHaveBeenCalledTimes(4)
    expect(new URL(fetchMock.mock.calls[3][0]).pathname)
      .toBe('/3/person/1892/movie_credits')
  })

  it('passes network failures to the error handler', async () => {
    fetchMock.mockRejectedValue(new Error('Network unavailable'))

    const response = await request(app)
      .get('/api/tmdb/search')
      .query({ query: 'Alien' })

    expect(response.status).toBe(500)
    expect(response.body.error).toEqual({
      message: 'Network unavailable',
      status: 500
    })
  })
})
