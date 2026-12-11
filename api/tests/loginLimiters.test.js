import { describe, it, expect } from 'vitest'
import express from 'express'
import request from 'supertest'
import { loginIpLimiter, loginAttemptLimiter, loginAttemptKey, loginBurstLimiter } from '../middleware/loginLimiters.js'

describe('login rate limits', () => {
    it('blocks the 21st request even when the email changes', async () => {
        const app = express()
        app.post('/login', loginBurstLimiter, (req, res) => res.sendStatus(200))
        for (let i = 0; i < 20; i++) {
            expect((await request(app).post('/login').send({ email: `${i}@example.com` })).status).toBe(200)
        }
        const response = await request(app).post('/login').send({ email: 'another@example.com' })
        expect(response.status).toBe(429)
        expect(Number(response.headers['retry-after'])).toBeGreaterThan(0)
    })

    it('isolates emails, resets after success and retains the shared IP limit', async () => {
        const app = express()
        app.use(express.json())
        app.post('/login', loginIpLimiter, loginAttemptLimiter, async (req, res) => {
            if (req.body.password === 'correct') {
                await loginAttemptLimiter.resetKey(loginAttemptKey(req))
                return res.sendStatus(200)
            }
            res.sendStatus(401)
        })
        const send = (email, password = 'wrong') => request(app)
            .post('/login').send({ email, password })

        for (let i = 0; i < 9; i++) expect((await send('first@example.com')).status).toBe(401)
        expect((await send(' FIRST@example.com ', 'correct')).status).toBe(200)
        for (let i = 0; i < 10; i++) expect((await send('first@example.com')).status).toBe(401)
        expect((await send('first@example.com')).status).toBe(429)
        expect((await send('second@example.com')).status).toBe(401)

        // 22 requests above; successful logins must still count toward the IP limit.
        for (let i = 0; i < 178; i++) {
            expect((await send('third@example.com', 'correct')).status).toBe(200)
        }
        expect((await send('fourth@example.com', 'correct')).status).toBe(429)
    })
})
