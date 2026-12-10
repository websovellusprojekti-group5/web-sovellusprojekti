import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../models/User.js', () => ({
  findPublicListByToken: vi.fn()
}))

import { findPublicListByToken } from '../models/User.js'
import listRouter from '../routes/listRouter.js'
import errorHandler from '../middleware/errorHandler.js'

const app = express()
app.use('/api/lists', listRouter)
app.use(errorHandler)

describe('Shared lists API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns a public list without authentication', async () => {
    findPublicListByToken.mockResolvedValue({
      id: 12,
      name: 'Sci-fi',
      username: 'Testuser',
      movies: [{ tmdb_id: 348, title: 'Alien' }]
    })

    const response = await request(app)
      .get(`/api/lists/shared/${'a'.repeat(43)}`)

    expect(response.status).toBe(200)
    expect(response.body.list.name).toBe('Sci-fi')
  })

  it('returns 404 for an unknown or revoked token', async () => {
    findPublicListByToken.mockResolvedValue(null)

    const response = await request(app)
      .get(`/api/lists/shared/${'b'.repeat(43)}`)

    expect(response.status).toBe(404)
  })

  it('rejects an implausibly short token', async () => {
    const response = await request(app)
      .get('/api/lists/shared/short')

    expect(response.status).toBe(404)
    expect(findPublicListByToken).not.toHaveBeenCalled()
  })
})
