import jwt from 'jsonwebtoken'
import { findUserById } from '../models/User.js'

export const requireAuth = async (req, res, next) => {
    const token = req.cookies?.auth

    if (!token) {
        return res.status(401).json({
            message: 'Kirjautuminen vaaditaan.'
        })
    }

    let payload

    try {
        payload = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ['HS256'],
            issuer: 'movie-app',
            audience: 'movie-app-web'
        })
    } catch (error) {
        if (
            error.name === 'JsonWebTokenError' ||
            error.name === 'TokenExpiredError' ||
            error.name === 'NotBeforeError'
        ) {
            return res.status(401).json({
                message: 'Istunto on päättynyt. Kirjaudu uudelleen.'
            })
        }

        return next(error)
    }

    if (
        typeof payload !== 'object' ||
        payload === null ||
        typeof payload.sub !== 'string' ||
        !/^[1-9]\d*$/.test(payload.sub) ||
        !Number.isInteger(payload.tokenVersion)
    ) {
        return res.status(401).json({
            message: 'Virheellinen istunto.'
        })
    }

    try {
        const user = await findUserById(payload.sub)

        if (!user || payload.tokenVersion !== user.token_version) {
            return res.status(401).json({
                message: 'Istunto on päättynyt. Kirjaudu uudelleen.'
            })
        }

        req.user = {
            id: user.id,
            username: user.username,
            email: user.email,
            created_at: user.created_at
        }

        return next()
    } catch (error) {
        return next(error)
    }
}