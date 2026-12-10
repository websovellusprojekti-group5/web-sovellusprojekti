import express from 'express'
import {requireAuth} from '../middleware/requireAuth.js'
import {requireProfileAccess} from '../middleware/requireProfileAccess.js'
import {
    deleteUserList,
    getProfile,
    getUserLists,
    getUserReviews,
    deleteAccount,
    postUserList,
    changeUsername,
    changePassword,
    patchUserListSharing
} from '../controllers/UserController.js'

const router = express.Router()
router.patch('/me/username', requireAuth, changeUsername)
router.patch('/me/password', requireAuth, changePassword)
router.post('/me/lists', requireAuth, postUserList)
router.delete('/me/lists/:listId', requireAuth, deleteUserList)
router.patch('/me/lists/:listId/share', requireAuth, patchUserListSharing)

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