import express from 'express'
import {
    getInvitePreview,
    postInviteJoinRequest
} from '../controllers/GroupInviteController.js'
import { requireAuth } from '../middleware/requireAuth.js'

const router = express.Router()

router.get('/:token', getInvitePreview)
router.post('/:token/join', requireAuth, postInviteJoinRequest)

export default router