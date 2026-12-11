import { rateLimit, ipKeyGenerator } from 'express-rate-limit'

const options = {
    windowMs: 15 * 60 * 1000,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
        message: 'Liian monta kirjautumisyritystä. Yritä myöhemmin uudelleen.'
    }
}

export const loginIpLimiter = rateLimit({
    ...options,
    limit: 200
})
export const loginBurstLimiter = rateLimit({
    ...options,
    windowMs: 60 * 1000,
    limit: 20
})
export function loginAttemptKey(req) {
    const email = typeof req.body?.email === 'string'
        ? req.body.email.trim().toLowerCase()
        : ''

    return JSON.stringify([ipKeyGenerator(req.ip), email])
}

export const loginAttemptLimiter = rateLimit({
    ...options,
    limit: 10,
    keyGenerator: loginAttemptKey
})
