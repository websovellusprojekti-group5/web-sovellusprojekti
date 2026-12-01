import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../models/db.js', () => ({
  pool: {
    connect: vi.fn()
  }
}))

import { pool } from '../models/db.js'
import { createUser } from '../models/User.js'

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
    expect(client.query.mock.calls[2][0]).toContain("'Suosikit', true")
    expect(client.query.mock.calls[2][1]).toEqual([42])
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
