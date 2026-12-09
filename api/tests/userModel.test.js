import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../models/db.js', () => ({
  pool: {
    connect: vi.fn(),
    query: vi.fn()
  }
}))

import { pool } from '../models/db.js'
import { createUser, deleteListForUser } from '../models/User.js'

describe('createUser', () => {
  let client

  beforeEach(() => {
    vi.resetAllMocks()
    client = {
      query: vi.fn(),
      release: vi.fn()
    }
    pool.connect.mockResolvedValue(client)
  })

  it('creates the user and public favorites list in one transaction', async () => {
    const user = { id: 42, username: 'testaaja' }
    client.query
      .mockResolvedValueOnce()
      .mockResolvedValueOnce({ rows: [user] })
      .mockResolvedValueOnce()
      .mockResolvedValueOnce()

    await expect(createUser('testaaja', 'test@example.com', 'hash')).resolves.toEqual(user)

    expect(client.query.mock.calls.map(([query]) => query.trim().split(/\s+/)[0]))
      .toEqual(['BEGIN', 'INSERT', 'INSERT', 'COMMIT'])
    expect(client.query.mock.calls[2][0]).toContain('VALUES ($1, $2, true)')
    expect(client.query.mock.calls[2][1]).toEqual([42, 'Suosikit'])
    expect(client.release).toHaveBeenCalledOnce()
  })

  it('rolls back user creation if creating the favorites list fails', async () => {
    const failure = new Error('Database error')
    client.query
      .mockResolvedValueOnce()
      .mockResolvedValueOnce({ rows: [{ id: 42 }] })
      .mockRejectedValueOnce(failure)
      .mockResolvedValueOnce()

    await expect(createUser('testaaja', 'test@example.com', 'hash')).rejects.toBe(failure)

    expect(client.query.mock.calls[3][0]).toBe('ROLLBACK')
    expect(client.release).toHaveBeenCalledOnce()
  })
})

describe('deleteListForUser', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('deletes only a list owned by the user', async () => {
    pool.query.mockResolvedValue({ rowCount: 1, rows: [{ id: 12 }] })

    await expect(deleteListForUser(7, 12)).resolves.toBe(true)

    expect(pool.query).toHaveBeenCalledWith(
      expect.stringContaining('AND name <> $3'),
      [12, 7, 'Suosikit']
    )
  })

  it('returns false when the list is missing or owned by someone else', async () => {
    pool.query.mockResolvedValue({ rowCount: 0, rows: [] })

    await expect(deleteListForUser(7, 12)).resolves.toBe(false)
  })
})
