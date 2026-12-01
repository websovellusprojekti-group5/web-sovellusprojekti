import express from 'express'
import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../models/Favorite.js', () => ({
  addMovieToFavorites: vi.fn(),
  isMovieFavorited: vi.fn(),
  removeMovieFromFavorites: vi.fn()
}))
vi.mock('../models/Review.js', () => ({
  createReview: vi.fn(),
  findMovieReviews: vi.fn()
}))
vi.mock('../middleware/requireAuth.js', () => ({ requireAuth: vi.fn() }))

import {
  addMovieToFavorites,
  isMovieFavorited,
  removeMovieFromFavorites
} from '../models/Favorite.js'
import { requireAuth } from '../middleware/requireAuth.js'
import reviewRouter from '../routes/reviewRouter.js'
import errorHandler from '../middleware/errorHandler.js'

const app = express()
app.use(express.json())
app.use('/api/movies', reviewRouter)
app.use(errorHandler)

describe('Movie favorites API', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.stubEnv('TMDB_API_KEY', 'test-key')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id: 348, title: 'Alien' })
    }))
    requireAuth.mockImplementation((req, res, next) => {
      req.user = { id: 7 }
      next()
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('returns the authenticated user’s favorite status', async () => {
    isMovieFavorited.mockResolvedValue(true)

    const response = await request(app).get('/api/movies/348/favorite')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ isFavorite: true })
    expect(isMovieFavorited).toHaveBeenCalledWith(7, 348)
  })

  it('adds a TMDB movie to the authenticated user’s favorites', async () => {
    addMovieToFavorites.mockResolvedValue(true)

    const response = await request(app).post('/api/movies/348/favorite')

    expect(response.status).toBe(201)
    expect(response.body).toEqual({ added: true })
    expect(addMovieToFavorites).toHaveBeenCalledWith(7, { id: 348, title: 'Alien' })
  })

  it('reports an existing favorite without creating a duplicate', async () => {
    addMovieToFavorites.mockResolvedValue(false)

    const response = await request(app).post('/api/movies/348/favorite')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ added: false })
  })

  it('removes a movie from the authenticated user’s favorites', async () => {
    removeMovieFromFavorites.mockResolvedValue(true)

    const response = await request(app).delete('/api/movies/348/favorite')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({ removed: true })
    expect(removeMovieFromFavorites).toHaveBeenCalledWith(7, 348)
  })

  it('does not save a movie when TMDB cannot find it', async () => {
    fetch.mockResolvedValue({ ok: false, status: 404 })

    const response = await request(app).post('/api/movies/348/favorite')

    expect(response.status).toBe(404)
    expect(addMovieToFavorites).not.toHaveBeenCalled()
  })

  it('requires authentication before reading or changing favorites', async () => {
    requireAuth.mockImplementation((req, res) => res.status(401).json({
      message: 'Kirjautuminen vaaditaan'
    }))

    const response = await request(app).post('/api/movies/348/favorite')

    expect(response.status).toBe(401)
    expect(fetch).not.toHaveBeenCalled()
    expect(addMovieToFavorites).not.toHaveBeenCalled()
  })

  it('rejects invalid movie IDs before querying TMDB', async () => {
    const response = await request(app).post('/api/movies/not-a-number/favorite')

    expect(response.status).toBe(400)
    expect(fetch).not.toHaveBeenCalled()
    expect(addMovieToFavorites).not.toHaveBeenCalled()
  })
})
