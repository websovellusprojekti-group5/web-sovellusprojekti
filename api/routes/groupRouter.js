import express from 'express'
import { postGroup, getGroups, getGroup, patchGroup, removeGroup, getMyGroups, getMembershipGroups,leaveGroup } from '../controllers/GroupController.js'
import { requireAuth } from '../middleware/requireAuth.js'

const router = express.Router()

router.get('/', requireAuth, getGroups)
router.get('/mine', requireAuth, getMyGroups)
router.get('/memberships', requireAuth, getMembershipGroups)
router.get('/:id', requireAuth, getGroup)
router.post('/', requireAuth, postGroup)
router.patch('/:id', requireAuth, patchGroup)
router.delete('/:id', requireAuth, removeGroup)
router.delete('/:id/membership',requireAuth,leaveGroup)
export default router