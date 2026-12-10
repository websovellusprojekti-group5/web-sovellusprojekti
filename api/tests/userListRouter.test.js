import express from 'express'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../models/User.js', () => ({
  createListForUser: vi.fn(),
  deleteListForUser: vi.fn(),
  setUserListSharing: vi.fn(),
  findProfileById: vi.fn(),
  findListsByUserId: vi.fn(),
  findReviewsByUserId: vi.fn()
}))
vi.mock('../middleware/requireAuth.js', () => ({
  requireAuth: vi.fn()
}))

import {
  createListForUser,
  deleteListForUser,
  setUserListSharing
} from '../models/User.js'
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

  it('enables sharing for an owned list', async () => {
    setUserListSharing.mockResolvedValue({
      id: 12,
      name: 'Sci-fi',
      is_public: true,
      list_token: 'a'.repeat(43)
    })

    const response = await request(app)
      .patch('/api/users/me/lists/12/share')
      .send({ is_public: true })

    expect(response.status).toBe(200)
    expect(response.body.list.is_public).toBe(true)
    expect(setUserListSharing).toHaveBeenCalledWith(7, 12, true)
  })

  it('revokes sharing for an owned list', async () => {
    setUserListSharing.mockResolvedValue({
      id: 12,
      name: 'Sci-fi',
      is_public: false,
      list_token: null
    })

    const response = await request(app)
      .patch('/api/users/me/lists/12/share')
      .send({ is_public: false })

    expect(response.status).toBe(200)
    expect(setUserListSharing).toHaveBeenCalledWith(7, 12, false)
  })

  it('rejects invalid sharing input', async () => {
    const response = await request(app)
      .patch('/api/users/me/lists/not-a-number/share')
      .send({ is_public: true })

    expect(response.status).toBe(400)
    expect(setUserListSharing).not.toHaveBeenCalled()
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

  it('deletes a list owned by the authenticated user', async () => {
    deleteListForUser.mockResolvedValue(true)

    const response = await request(app)
      .delete('/api/users/me/lists/12')

    expect(response.status).toBe(204)
    expect(deleteListForUser).toHaveBeenCalledWith(7, 12)
  })

  it('returns 404 when the list does not belong to the authenticated user', async () => {
    deleteListForUser.mockResolvedValue(false)

    const response = await request(app)
      .delete('/api/users/me/lists/12')

    expect(response.status).toBe(404)
  })

  it('rejects an invalid list id', async () => {
    const response = await request(app)
      .delete('/api/users/me/lists/not-a-number')

    expect(response.status).toBe(400)
    expect(deleteListForUser).not.toHaveBeenCalled()
  })
})
