import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../models/db.js', () => ({
  pool: {
    connect: vi.fn(),
    query: vi.fn()
  }
}))

import { pool } from '../models/db.js'
import {
  ensureFavoriteListForUser,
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
