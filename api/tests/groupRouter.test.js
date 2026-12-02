import express from 'express'
import cookieParser from 'cookie-parser'
import request from 'supertest'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'

import groupRouter from '../routes/groupRouter.js'
import { createGroup } from '../models/Group.js'
import errorHandler from '../middleware/errorHandler.js'

vi.mock('../models/Group.js')

const app = express()
app.use(express.json())
app.use(cookieParser())
app.use('/api/groups', groupRouter)
app.use(errorHandler)

beforeEach(() => {
    vi.resetAllMocks()
})

describe('POST /api/groups', () => {
    it('rejects group creation when not logged in', async ()=>{
        const response = await request (app)
        .post('/api/groups')
        .send({
            name: 'Testgroup',
            description: 'Testgroup',
            is_public: true
        })

        expect(response.status).toBe(401)
        expect(response.body.message).toBe('Kirjautuminen vaaditaan')
        expect(createGroup).not.toHaveBeenCalled()
    })
})