import express from 'express'
import { findPublicListByToken } from '../models/User.js'

const router = express.Router()

router.get('/shared/:token', async (req, res, next) => {
    const { token } = req.params

    if (typeof token !== 'string' || token.length < 20 || token.length > 100) {
        return res.status(404).json({
            message: 'Jaettua listaa ei löytynyt.'
        })
    }

    try {
        const list = await findPublicListByToken(token)

        if (!list) {
            return res.status(404).json({
                message: 'Jaettua listaa ei löytynyt.'
            })
        }

        return res.status(200).json({ list })
    } catch (error) {
        next(error)
    }
})

export default router
