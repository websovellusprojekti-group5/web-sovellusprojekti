import express from 'express'
import {requireAuth} from '../middleware/requireAuth.js'
import {requireProfileAccess} from '../middleware/requireProfileAccess.js'
import {
    getProfile,
    getUserLists,
    getUserReviews,
    deleteAccount,
    postUserList
} from '../controllers/UserController.js'

const router = express.Router()

router.post('/me/lists', requireAuth, postUserList)

router.get('/:userId', requireAuth, requireProfileAccess, getProfile)
router.delete('/me', requireAuth, deleteAccount)
router.get(
    '/:userId/lists',
    requireAuth,
    requireProfileAccess,
    getUserLists
)

router.get(
    '/:userId/reviews',
    requireAuth,
    requireProfileAccess,
    getUserReviews
)
export default router