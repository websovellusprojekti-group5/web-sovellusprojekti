import express from 'express'
import jwt from 'jsonwebtoken'
import cookieParser from 'cookie-parser'
import request from 'supertest'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'

import groupRouter from '../routes/groupRouter.js'
import { createGroup, getOneGroup, grantGroupOwnership } from '../models/Group.js'
import errorHandler from '../middleware/errorHandler.js'
import { findUserById } from '../models/User.js'

vi.mock('../models/Group.js')
vi.mock('../models/User.js')

const app = express()
app.use(express.json())
app.use(cookieParser())
app.use('/api/groups', groupRouter)
app.use(errorHandler)

beforeEach(() => {
    vi.resetAllMocks()
})

afterEach(()=> {
    vi.unstubAllEnvs()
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
        expect(response.body.message).toBe('Kirjautuminen vaaditaan.')
        expect(createGroup).not.toHaveBeenCalled()
    })

    it('creates a group for a logged-in user', async ()=>{
        vi.stubEnv('JWT_SECRET', 'test-secret')

        const user = {
            id: 7,
            username: 'testuser',
            email: 'test@test.com',
            token_version: 0
        }

        findUserById.mockResolvedValue(user)

        const token = jwt.sign(
            { sub: String(user.id), tokenVersion: user.token_version },
            process.env.JWT_SECRET,
            {
                algorithm: 'HS256',
                issuer: 'movie-app',
                audience: 'movie-app-web',
                expiresIn: '5m'
            }
        )

        const group = {
            id: 1,
            name: 'Movie Club',
            description: '"Weekly movies',
            is_public: true,
            created_at: '2026-01-01T12:00:00.000Z'
        }

        createGroup.mockResolvedValue(group)

        const response = await request(app)
            .post('/api/groups')
            .set('Cookie', `auth=${token}`)
            .send({
                name: 'Movie Club',
                description: 'Weekly movies',
                is_public: true
            })

        expect(response.status).toBe(201)
        expect(response.body.group).toEqual(group)
        expect(createGroup).toHaveBeenCalledWith({
            name: 'Movie Club',
            description: 'Weekly movies',
            isPublic: true,
            userId: user.id
        })
    })
})

describe('PATCH /api/groups/:id/members/:userId/role', () => {
    it('allows an owner to grant ownership to a member', async () => {
        vi.stubEnv('JWT_SECRET', 'test-secret')

        const owner = {
            id: 7,
            username: 'owner',
            email: 'owner@test.com',
            token_version: 0
        }

        findUserById.mockResolvedValue(owner)

        const token = jwt.sign(
            {
                sub: String(owner.id),
                tokenVersion: owner.token_version
            },
            process.env.JWT_SECRET,
            {
                algorithm: 'HS256',
                issuer: 'movie-app',
                audience: 'movie-app-web',
                expiresIn: '5m'
            }
        )

        getOneGroup.mockResolvedValue({
            id: 1,
            can_edit: true,
            members: [
                {id: owner.id, username: 'owner', role: 'owner'},
                {id: 8, username: 'member', role: 'member'}
            ]
        })

        const membership = {
            group_id: 1,
            user_id: 8,
            role: 'owner'
        }

        grantGroupOwnership.mockResolvedValue(membership)

        const response = await request(app)
            .patch('/api/groups/1/members/8/role')
            .set('cookie', `auth=${token}`)
        
        expect(response.status).toBe(200)
        expect(response.body).toEqual({ membership })

        expect(getOneGroup).toHaveBeenCalledWith(1, owner.id)
        expect(grantGroupOwnership).toHaveBeenCalledExactlyOnceWith(1,owner.id,8)
    })
})
