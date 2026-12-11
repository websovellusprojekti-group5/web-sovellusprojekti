import express from 'express'
import { loginIpLimiter, loginAttemptLimiter, loginBurstLimiter } from '../middleware/loginLimiters.js'
import { register, login, logout, refreshSession } from '../controllers/AuthController.js'
import { requireAuth } from '../middleware/requireAuth.js'

const router = express.Router()

router.post('/register', register)
router.post('/login', loginBurstLimiter, loginIpLimiter, loginAttemptLimiter, login)
router.post('/refresh', requireAuth, refreshSession)
router.get('/me', requireAuth,(req,res) => {
    return res.status(200).json({
        user: req.user
    })
})
router.post('/logout', logout)
export default router
