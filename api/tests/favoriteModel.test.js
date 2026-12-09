import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../models/db.js', () => ({
  pool: {
    connect: vi.fn(),
    query: vi.fn()
  }
}))

import { pool } from '../models/db.js'
import {
  addMovieToUserList,
  ensureFavoriteListForUser,
  removeMovieFromUserList,
  removeMovieFromFavorites
} from '../models/Favorite.js'

describe('ensureFavoriteListForUser', () => {
  let client

  beforeEach(() => {
    vi.resetAllMocks()
    client = {
      query: vi.fn(),
      release: vi.fn()
    }
    pool.connect.mockResolvedValue(client)
  })

  describe('removeMovieFromFavorites', () => {
    let client

    beforeEach(() => {
      vi.resetAllMocks()
      client = {
        query: vi.fn(),
        release: vi.fn()
      }
      pool.connect.mockResolvedValue(client)
    })

    it('deletes only the matching user’s favorite entry', async () => {
      client.query
        .mockResolvedValueOnce()
        .mockResolvedValueOnce()
        .mockResolvedValueOnce({ rowCount: 1 })
        .mockResolvedValueOnce()

      await expect(removeMovieFromFavorites(7, 348)).resolves.toBe(true)

      expect(client.query.mock.calls[2][0]).toContain('DELETE FROM list_movies')
      expect(client.query.mock.calls[2][1]).toEqual([7, 'Suosikit', 348])
      expect(client.query.mock.calls[3][0]).toBe('COMMIT')
      expect(client.release).toHaveBeenCalledOnce()
    })
  })

  describe('addMovieToUserList', () => {
    let client

    beforeEach(() => {
      vi.resetAllMocks()
      client = {
        query: vi.fn(),
        release: vi.fn()
      }
      pool.connect.mockResolvedValue(client)
    })

    it('saves a movie to a list owned by the user', async () => {
      client.query
        .mockResolvedValueOnce()
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 12 }] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ movie_id: 90 }] })
        .mockResolvedValueOnce()

      await expect(addMovieToUserList(7, 12, {
        id: 348,
        title: 'Alien'
      })).resolves.toBe(true)

      expect(client.query.mock.calls[1][1]).toEqual([12, 7])
      expect(client.query.mock.calls[2][0]).toContain('INSERT INTO list_movies')
      expect(client.query.mock.calls[2][1]).toEqual([
        12, 348, 'Alien', null, null, null
      ])
      expect(client.query.mock.calls[3][0]).toBe('COMMIT')
      expect(client.release).toHaveBeenCalledOnce()
    })

    it('does not save a movie to a list the user does not own', async () => {
      client.query
        .mockResolvedValueOnce()
        .mockResolvedValueOnce({ rowCount: 0, rows: [] })
        .mockResolvedValueOnce()

      await expect(addMovieToUserList(7, 12, {
        id: 348,
        title: 'Alien'
      })).resolves.toBeNull()

      expect(client.query.mock.calls[2][0]).toBe('ROLLBACK')
      expect(client.query).toHaveBeenCalledTimes(3)
      expect(client.release).toHaveBeenCalledOnce()
    })

    it('does not insert the same movie into a list twice', async () => {
      client.query
        .mockResolvedValueOnce()
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 12 }] })
        .mockResolvedValueOnce({ rowCount: 0, rows: [] })
        .mockResolvedValueOnce()

      await expect(addMovieToUserList(7, 12, {
        id: 348,
        title: 'Alien'
      })).resolves.toBe(false)

      expect(client.query.mock.calls[2][0]).toContain('ON CONFLICT (list_id, movie_id) DO NOTHING')
      expect(client.query.mock.calls[3][0]).toBe('COMMIT')
      expect(client.release).toHaveBeenCalledOnce()
    })
  })

  describe('removeMovieFromUserList', () => {
    let client

    beforeEach(() => {
      vi.resetAllMocks()
      client = {
        query: vi.fn(),
        release: vi.fn()
      }
      pool.connect.mockResolvedValue(client)
    })

    it('removes a movie from a list owned by the user', async () => {
      client.query
        .mockResolvedValueOnce()
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 12 }] })
        .mockResolvedValueOnce({ rowCount: 1, rows: [{ movie_id: 90 }] })
        .mockResolvedValueOnce()

      await expect(removeMovieFromUserList(7, 12, 348)).resolves.toBe(true)

      expect(client.query.mock.calls[1][1]).toEqual([12, 7])
      expect(client.query.mock.calls[2][0]).toContain('DELETE FROM list_movies')
      expect(client.query.mock.calls[2][1]).toEqual([12, 348])
      expect(client.query.mock.calls[3][0]).toBe('COMMIT')
      expect(client.release).toHaveBeenCalledOnce()
    })

    it('does not remove a movie from a list the user does not own', async () => {
      client.query
        .mockResolvedValueOnce()
        .mockResolvedValueOnce({ rowCount: 0, rows: [] })
        .mockResolvedValueOnce()

      await expect(removeMovieFromUserList(7, 12, 348)).resolves.toBeNull()

      expect(client.query.mock.calls[2][0]).toBe('ROLLBACK')
      expect(client.query).toHaveBeenCalledTimes(3)
      expect(client.release).toHaveBeenCalledOnce()
    })
  })

  it('creates an empty public favorites list when the user has none', async () => {
    client.query
      .mockResolvedValueOnce()
      .mockResolvedValueOnce()
      .mockResolvedValueOnce({ rowCount: 0, rows: [] })
      .mockResolvedValueOnce({ rows: [{ id: 12 }] })
      .mockResolvedValueOnce()

    await expect(ensureFavoriteListForUser(7)).resolves.toBe(12)

    expect(client.query.mock.calls[3][0]).toContain('VALUES ($1, $2, true)')
    expect(client.query.mock.calls[3][1]).toEqual([7, 'Suosikit'])
    expect(client.query.mock.calls[4][0]).toBe('COMMIT')
    expect(client.release).toHaveBeenCalledOnce()
  })

  it('reuses an existing favorites list without making another one', async () => {
    client.query
      .mockResolvedValueOnce()
      .mockResolvedValueOnce()
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 8 }] })
      .mockResolvedValueOnce()

    await expect(ensureFavoriteListForUser(7)).resolves.toBe(8)

    expect(client.query).toHaveBeenCalledTimes(4)
    expect(client.query.mock.calls[3][0]).toBe('COMMIT')
  })
})
