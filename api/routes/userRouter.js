import express from 'express'
import {requireAuth} from '../middleware/requireAuth.js'
import {requireProfileAccess} from '../middleware/requireProfileAccess.js'
import {
    deleteUserList,
    getProfile,
    getUserLists,
    getUserReviews,
    postUserList
} from '../controllers/UserController.js'

const router = express.Router()

router.post('/me/lists', requireAuth, postUserList)
router.delete('/me/lists/:listId', requireAuth, deleteUserList)

router.get('/:userId', requireAuth, requireProfileAccess, getProfile)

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