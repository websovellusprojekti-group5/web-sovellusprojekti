import express from 'express'
import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import tmdbSearchRouter from '../routes/tmdbSearchRouter.js'
import errorHandler from '../middleware/errorHandler.js'

const app = express()
app.use('/api/tmdb/search', tmdbSearchRouter)
app.use(errorHandler)

<<<<<<< HEAD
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
=======
describe('GET /api/tmdb/search', () => {
    let fetchMock

    beforeEach(()=>{
        vi.stubEnv('TMDB_API_KEY', 'test-key')
        fetchMock = vi.fn()
        vi.stubGlobal('fetch', fetchMock)
    })

    afterEach(()=>{
        vi.unstubAllGlobals()
        vi.unstubAllEnvs()
    })

    it('returns 400 when the query is missing',async()=>{
        const response = await request(app).get('/api/tmdb/search')

        expect(response.status).toBe(400)
        expect(response.body.error).toBe('Search query is required')
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it('returns 400 for repeated query parameters', async() =>{
        const response = await request(app).get('/api/tmdb/search?query=Alien&query=Avatar')

        expect(response.status).toBe(400)
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it('returns 400 for a whitespace-only query', async () => {
        const response = await request(app)
            .get('/api/tmdb/search')
            .query({ query: '   ' })

        expect(response.status).toBe(400)
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it('returns 500 when the API key is missing', async () => {
        vi.stubEnv('TMDB_API_KEY', undefined)

        const response = await request(app)
            .get('/api/tmdb/search')
            .query({ query: 'Alien' })

        expect(response.status).toBe(500)
        expect(response.body.error).toBe('TMDB API key is not configured')
        expect(fetchMock).not.toHaveBeenCalled()
    })

    it.each(['movie', 'keyword'])(
        'returns the TMDB error status when the %s search fails',
        async (failedSearch) => {
            const success = { ok: true, json: async () => ({ results: [] }) }
            const failure = { ok: false, status: 429 }

            fetchMock
                .mockResolvedValueOnce(failedSearch === 'movie' ? failure : success)
                .mockResolvedValueOnce(failedSearch === 'keyword' ? failure : success)

            const response = await request(app)
                .get('/api/tmdb/search')
                .query({ query: 'Alien' })

            expect(response.status).toBe(429)
            expect(response.body.error).toBe('TMDB API request failed')
        }
    )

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

    it('combines title and keyword movies without duplicates', async () => {
        const titleMatch = { id: 348, title: 'Alien' }
        const keywordMatch = { id: 679, title: 'Aliens' }

        fetchMock
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({ results: [titleMatch] })
            })
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({ results: [{ id: 123 }, { id: 456 }] })
            })
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({ results: [] })
            })
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({ results: [titleMatch, keywordMatch] })
            })

        const response = await request(app)
            .get('/api/tmdb/search')
            .query({ query: '  Alien  ' })

        expect(response.status).toBe(200)
        expect(response.body.results).toEqual([titleMatch, keywordMatch])
        expect(response.body.total_results).toBe(2)
        expect(fetchMock).toHaveBeenCalledTimes(4)

        // Check that user input and keyword IDs reach the correct TMDB requests.
        const movieUrl = new URL(fetchMock.mock.calls[0][0])
        const discoverUrl = new URL(fetchMock.mock.calls[3][0])
        expect(movieUrl.searchParams.get('query')).toBe('Alien')
        expect(discoverUrl.pathname).toBe('/3/discover/movie')
        expect(discoverUrl.searchParams.get('with_keywords')).toBe('123|456')
    })

    it('returns an error when keyword movie discovery fails', async () => {
        fetchMock
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({ results: [] })
            })
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({ results: [{ id: 123 }] })
            })
            .mockResolvedValueOnce({ ok: false, status: 503 })

        const response = await request(app)
            .get('/api/tmdb/search')
            .query({ query: 'space' })

        expect(response.status).toBe(503)
        expect(response.body.error).toBe('TMDB API request failed')
    })

    it('returns an empty list when neither search finds matches', async () => {
        fetchMock.mockResolvedValue({
            ok: true,
            json: async () => ({ results: [] })
        })

        const response = await request(app)
            .get('/api/tmdb/search')
            .query({ query: 'no-matching-movie' })

        expect(response.status).toBe(200)
        expect(response.body.results).toEqual([])
        expect(response.body.total_results).toBe(0)
        expect(fetchMock).toHaveBeenCalledTimes(3)
    })

    it('returns movie matches when no keywords match', async()=>{
        const movies = [{id: 348, title: 'Alien'}]

        fetchMock.mockResolvedValueOnce({
            ok: true,
            json: async()=>({results: movies})
        })
        .mockResolvedValueOnce({
            ok: true,
            json: async () => ({results: []})
        })
        .mockResolvedValueOnce({
            ok: true,
            json: async () => ({results: []})
        })

        const response = await request(app)
        .get('/api/tmdb/search')
        .query({query: 'Alien'})

        expect(response.status).toBe(200)
        expect(response.body.results).toEqual(movies)
        expect(response.body.total_results).toBe(1)
    })

    it("includes an actor's movie credits without duplicating movie results", async () => {
        const titleMatch = {id: 603, title: 'The Matrix'}
        const actorCredit = {id: 603, title: 'The Matrix'}
        const secondCredit = {id: 550, title: 'Fight Club'}

        fetchMock.mockResolvedValueOnce({
            ok: true,
            json: async () => ({results: [titleMatch]})
        })
        .mockResolvedValueOnce({
            ok: true,
            json: async () => ({results: []})
        })
        .mockResolvedValueOnce({
            ok: true,
            json: async () => ({results: [{id: 6384, name: 'Keanu Reeves'}]})
        })
        .mockResolvedValueOnce({
            ok: true,
            json: async () => ({cast: [actorCredit, secondCredit]})
        })

        const response = await request(app)
        .get('/api/tmdb/search')
        .query({query: 'Keanu Reeves'})

        expect(response.status).toBe(200)
        expect(response.body.results).toEqual([titleMatch, secondCredit])
        expect(response.body.total_results).toBe(2)
        expect(fetchMock.mock.calls[3][0].pathname).toBe('/3/person/6384/movie_credits')
    })
>>>>>>> 9acb3c8dc1562b7b25080480f7f42b162730f298
})
