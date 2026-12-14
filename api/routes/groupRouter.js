import express from 'express'
import { postGroup,
        getGroups,
        getGroup, 
        patchGroup, 
        removeGroup, 
        getMyGroups, 
        getMembershipGroups, 
        leaveGroup, 
        postJoinRequest, 
        deleteJoinRequest, 
        getJoinRequests, 
        patchJoinRequest, 
        removeMember, 
        getMemberReviews,
        promoteMember } from '../controllers/GroupController.js'
import { listGroupThreads, postGroupThread, removeGroupThread } from '../controllers/GroupThreadController.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { sendGroupMessage, getGroupChat } from '../controllers/GroupChatController.js'
import {
  getRecommendations,
  postRecommendation,
  removeRecommendation
} from '../controllers/GroupRecommendationController.js'
import { postGroupList, getLists, removeGroupList } from '../controllers/GroupListController.js'
import { postGroupInvite } from '../controllers/GroupInviteController.js'

const router = express.Router()

router.get('/', requireAuth, getGroups)
router.get('/mine', requireAuth, getMyGroups)
router.get('/memberships', requireAuth, getMembershipGroups)
router.get('/:id', requireAuth, getGroup)
router.get('/:id/recommendations', requireAuth, getRecommendations)
router.post('/:id/recommendations', requireAuth, postRecommendation)
router.delete('/:id/recommendations/:recommendationId', requireAuth, removeRecommendation)
router.post('/', requireAuth, postGroup)
router.patch('/:id', requireAuth, patchGroup)
router.delete('/:id', requireAuth, removeGroup)
router.delete('/:id/membership',requireAuth,leaveGroup)
router.post('/:id/join', requireAuth, postJoinRequest)
router.delete('/:id/join', requireAuth, deleteJoinRequest)
router.get('/:id/join-requests', requireAuth, getJoinRequests)
router.patch('/:id/join-requests/:userId', requireAuth, patchJoinRequest)
router.post('/:id/messages', requireAuth, sendGroupMessage)
router.get('/:id/messages', requireAuth, getGroupChat)
router.get('/:id/reviews', requireAuth, getMemberReviews)
router.patch('/:id/members/:userId/role', requireAuth, promoteMember)
router.delete('/:id/members/:userId', requireAuth, removeMember)
router.post('/:id/lists', requireAuth, postGroupList)
router.get('/:id/lists', requireAuth, getLists)
router.delete('/:id/lists/:listId', requireAuth, removeGroupList)
router.get('/:id/threads', requireAuth, listGroupThreads)
router.post('/:id/threads', requireAuth, postGroupThread)
router.delete('/:id/threads/:threadId', requireAuth, removeGroupThread)
router.post('/:id/invites', requireAuth, postGroupInvite)

export default router
