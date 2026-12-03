import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../models/User.js', () => ({
  createListForUser: vi.fn(),
  findProfileById: vi.fn(),
  findListsByUserId: vi.fn(),
  findReviewsByUserId: vi.fn()
}))
vi.mock('../middleware/requireAuth.js', () => ({
  requireAuth: vi.fn()
}))

import { createListForUser } from '../models/User.js'
import { requireAuth } from '../middleware/requireAuth.js'
import userRouter from '../routes/userRouter.js'
import errorHandler from '../middleware/errorHandler.js'

const app = express()
app.use(express.json())
app.use('/api/users', userRouter)
app.use(errorHandler)

describe('User lists API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requireAuth.mockImplementation((req, res, next) => {
      req.user = { id: 7 }
      next()
    })
  })

  it('creates a list for the authenticated user', async () => {
    const list = { id: 12, name: 'Sci-fi', is_public: true }
    createListForUser.mockResolvedValue(list)

    const response = await request(app)
      .post('/api/users/me/lists')
      .send({ name: '  Sci-fi  ' })

    expect(response.status).toBe(201)
    expect(response.body).toEqual({ list })
    expect(createListForUser).toHaveBeenCalledWith(7, 'Sci-fi')
  })

  it('rejects an empty list name', async () => {
    const response = await request(app)
      .post('/api/users/me/lists')
      .send({ name: '   ' })

    expect(response.status).toBe(400)
    expect(createListForUser).not.toHaveBeenCalled()
  })

  it('requires authentication', async () => {
    requireAuth.mockImplementation((req, res) => res.status(401).json({
      message: 'Kirjautuminen vaaditaan'
    }))

    const response = await request(app)
      .post('/api/users/me/lists')
      .send({ name: 'Sci-fi' })

    expect(response.status).toBe(401)
    expect(createListForUser).not.toHaveBeenCalled()
  })
})
