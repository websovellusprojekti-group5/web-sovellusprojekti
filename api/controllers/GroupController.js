import {
    createGroup,
    getPublicGroups,
    getOneGroup,
    updateGroup,
    deleteGroup,
    getOwnedGroups,
    getUserGroups,
    leaveGroup as leaveGroupModel,
    createJoinRequest,
    cancelJoinRequest,
    getPendingJoinRequests,
    decideJoinRequest,
    removedGroupMember,
    getGroupReviews,
    grantGroupOwnership
} from '../models/Group.js'

export const postGroup = async (req, res, next) => {
    try {
        const {
            name,
            description = '',
            is_public = false
        } = req.body ?? {}

        if (typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({
                message: 'Group name is required'
            })
        }

        if (name.trim().length > 50) {
            return res.status(400).json({
                message: 'Group name must be at most 50 characters'
            })
        }

        if (typeof description !== 'string') {
            return res.status(400).json({
                message: 'Description must be a string'
            })
        }

        if (typeof is_public !== 'boolean') {
            return res.status(400).json({
                message: 'is_public must be boolean'
            })
        }

        const group = await createGroup({
            name: name.trim(),
            description: description.trim(),
            isPublic: is_public,
            userId: req.user.id
        })

        return res.status(201).json({ group })
    } catch (error) { 
        if (
            error.code === '23505' &&
            error.constraint === 'groups_name_unique'
        ) {
            return res.status(409).json({
                message: 'Ryhmän nimi on jo käytössä'
            })
        }
        next(error)
    }
}

export const getGroups = async (req, res, next) => {
    try {
        const groups = await getPublicGroups()

        return res.status(200).json({ groups })
    } catch (error) {
        next(error)
    }
}
export const getMembershipGroups = async (req, res, next) => {
    try {
        const groups = await getUserGroups(req.user.id)
        return res.status(200).json({ groups })
    } catch (error) {
        next(error)
    }
}
export const getGroup = async (req, res, next) => {
    try {
        const { id } = req.params
        const groupId = Number(id)

        if (
            !/^[1-9]\d*$/.test(id) ||
            !Number.isSafeInteger(groupId) ||
            groupId > 2147483647
        ) {
            return res.status(400).json({
                message: 'Invalid group ID'
            })
        }

        const group = await getOneGroup(groupId, req.user.id)
        if (!group) {
            return res.status(404).json({
                message: 'Group not found'
            })
        }

        return res.status(200).json({ group })
    } catch (error) {
        next(error)
    }
}

export const patchGroup = async (req, res, next) => {
    try {
        const { id } = req.params
        const groupId = Number(id)

        if (
            !/^[1-9]\d*$/.test(id) ||
            !Number.isSafeInteger(groupId) ||
            groupId > 2147483647
        ) {
            return res.status(400).json({
                message: 'Invalid group ID'
            })
        }

        const { name, description, is_public } = req.body ?? {}

        if (
            name === undefined &&
            description === undefined &&
            is_public === undefined
        ) {
            return res.status(400).json({
                message: 'Provide name, description or privacy status'
            })
        }

        if (
            name !== undefined && (
                typeof name !== 'string' ||
                !name.trim() ||
                name.trim().length > 50
            )
        ) {
            return res.status(400).json({
                message: 'Group name must be between 1 and 50 characters'
            })
        }

        if (
            description !== undefined &&
            typeof description !== 'string'
        ) {
            return res.status(400).json({
                message: 'Description must be a string'
            })
        }

        if (
            is_public !== undefined &&
            typeof is_public !== 'boolean'
        ) {
            return res.status(400).json({
                message: 'is_public must be boolean'
            })
        }

        const group = await updateGroup({
            groupId,
            userId: req.user.id,
            name: name?.trim(),
            description: description?.trim(),
            isPublic: is_public
        })

        if (!group) {
            return res.status(404).json({
                message: 'Group not found'
            })
        }

        return res.status(200).json({ group })
    } catch (error) {
        next(error)
    }
}

export const removeGroup = async (req, res, next) => {
    try {
        const { id } = req.params
        const groupId = Number(id)

        if (
            !/^[1-9]\d*$/.test(id) ||
            !Number.isSafeInteger(groupId) ||
            groupId > 2147483647
        ) {
            return res.status(400).json({
                message: 'Invalid group ID'
            })
        }

        const group = await deleteGroup(groupId, req.user.id)

        if (!group) {
            return res.status(404).json({
                message: 'Group not found or you cannot delete it'
            })
        }

        return res.status(204).end()
    } catch (error) {
        next(error)
    }
}

export const getMyGroups = async (req, res, next) => {
    try {
        const groups = await getOwnedGroups(req.user.id)
        return res.status(200).json({ groups })
    } catch (error) {
        next(error)
    }
}

export const postJoinRequest = async (req, res, next) => {
    try {
        const groupId = Number(req.params.id)

        if (
            !/^[1-9]\d*$/.test(req.params.id) ||
            !Number.isSafeInteger(groupId) ||
            groupId > 2147483647
        ) {
            return res.status(400).json({
                message: 'Invalid group ID'
            })
        }

        const joinRequest = await createJoinRequest(groupId, req.user.id)

        if (!joinRequest) {
            return res.status(400).json({
                message: 'Group not found or you cannot join it'
            })
        }

        return res.status(201).json({
            message: 'Join request created successfully',
            joinRequest
        })
    } catch (error) {
        next(error)
    }
}

export const deleteJoinRequest = async (req, res, next) => {
    try {
        const groupId = Number(req.params.id)

        if (
            !/^[1-9]\d*$/.test(req.params.id) ||
            !Number.isSafeInteger(groupId) ||
            groupId > 2147483647
        ) {
            return res.status(400).json({
                message: 'Invalid group ID'
            })
        }

        const joinRequest = await cancelJoinRequest(groupId, req.user.id)

        if (!joinRequest) {
            return res.status(404).json({
                message: 'Pending join request not found or you cannot cancel it'
            })
        }

        return res.status(204).end()
    } catch (error) {
        next(error)
    }
}

export const getJoinRequests = async (req, res, next) => {
    try {
        const groupId = Number(req.params.id)

        if (
            !/^[1-9]\d*$/.test(req.params.id) ||
            !Number.isSafeInteger(groupId) ||
            groupId > 2147483647
        ) {
            return res.status(400).json({
                message: 'Invalid group ID'
            })
        }

        const group = await getOneGroup(groupId, req.user.id)

        if (!group) {
            return res.status(404).json({
                message: 'Group not found'
            })
        }

        if (!group.can_edit) {
            return res.status(403).json({
                message: 'Only group owners can view join requests'
            })
        }

        const joinRequests = await getPendingJoinRequests(
            groupId,
            req.user.id
        )

        return res.status(200).json({ joinRequests })
    } catch (error) {
        next(error)
    }
}

export const patchJoinRequest = async (req, res, next) => {
    try {
        const groupId = Number(req.params.id)
        const requesterId = Number(req.params.userId)
        const status = req.body?.status

        if (
            !/^[1-9]\d*$/.test(req.params.id) ||
            !/^[1-9]\d*$/.test(req.params.userId) ||
            !Number.isSafeInteger(groupId) ||
            !Number.isSafeInteger(requesterId) ||
            groupId > 2147483647 ||
            requesterId > 2147483647
        ) {
            return res.status(400).json({
                message: 'Invalid group ID or user ID'
            })
        }

        if (!['accepted', 'rejected'].includes(status)) {
            return res.status(400).json({
                message: 'Status must be either accepted or rejected'
            })
        }

        const joinRequest = await decideJoinRequest(
            groupId,
            req.user.id,
            requesterId,
            status
        )

        if (!joinRequest) {
            return res.status(404).json({
                message: 'Pending request not found or you do not have permission to process it'
            })
        }

        return res.status(200).json({ joinRequest })
    } catch (error) {
        next(error)
    }
}
export const leaveGroup = async (req, res, next) => {
    try {
        const { id } = req.params
        const groupId = Number(id)

        if (
            !/^[1-9]\d*$/.test(id) ||
            !Number.isSafeInteger(groupId) ||
            groupId > 2147483647
        ) {
            return res.status(400).json({
                message: 'Virheellinen ryhmätunniste.',
            })
        }

        const result = await leaveGroupModel(groupId, req.user.id)

        if (result.status === 'not_found') {
            return res.status(404).json({
                message: 'Ryhmää tai hyväksyttyä jäsenyyttä ei löytynyt.',
            })
        }

        if (result.status === 'owner_required') {
            return res.status(409).json({
                message:
                    'Siirrä omistajuus toiselle jäsenelle ennen poistumista.',
            })
        }

        return res.status(200).json({
            message: result.groupDeleted
                ? 'Poistuit ryhmästä. Tyhjä ryhmä poistettiin.'
                : 'Poistuit ryhmästä.',
            groupDeleted: result.groupDeleted,
        })
    } catch (error) {
        next(error)
    }
}

export const getMemberReviews = async (req, res, next) => {
    try {
        const { id } = req.params
        const groupId = Number(id)

        if (
            !/^[1-9]\d*$/.test(id) ||
            !Number.isSafeInteger(groupId) ||
            groupId > 2147483647
        ) {
            return res.status(400).json({
                message: 'Virheellinen ryhmätunniste.',
            })
        }

        const group = await getOneGroup(groupId, req.user.id)

        if (!group) {
            return res.status(404).json({
                message: 'Ryhmää ei löytynyt.',
            })
        }

        const reviews = await getGroupReviews(groupId)

        return res.status(200).json({ reviews })
    } catch (error) {
        next(error)
    }
}

export const removeMember = async (req, res, next) => {
    try {
        const groupId = Number(req.params.id)
        const memberId = Number(req.params.userId)

        if (
            !/^[1-9]\d*$/.test(req.params.id) ||
            !/^[1-9]\d*$/.test(req.params.userId) ||
            !Number.isSafeInteger(groupId) ||
            !Number.isSafeInteger(memberId) ||
            groupId > 2147483647 ||
            memberId > 2147483647
        ) {
            return res.status(400).json({
                message: 'Invalid group ID or user ID',
            })
        }

        const group = await getOneGroup(groupId, req.user.id)

        if (!group) {
            return res.status(404).json({
                message: 'Group not found',
            })
        }

        if (!group.can_edit) {
            return res.status(403).json({
                message: 'Only group owners can remove members',
            })
        }

        const member = group.members.find(member => member.id === memberId)

        if (!member) {
            return res.status(404).json({
                message: 'Group member not found',
            })
        }

        if (member.role === 'owner') {
            return res.status(409).json({
                message: 'Group owners cannot be removed',
            })
        }

        const removedMember = await removedGroupMember(
            groupId,
            req.user.id,
            memberId
        )

        if (!removedMember) {
            return res.status(404).json({
                message: 'Member not found or removal is no longer permitted',
            })
        }

        return res.status(204).end()
    } catch (error) {
        next(error)
    }
}

export const promoteMember = async (req, res, next)=>{
    try{
        const groupId = Number(req.params.id)
        const memberId = Number(req.params.userId)

        if (
            !/^[1-9]\d*$/.test(req.params.id) ||
            !/^[1-9]\d*$/.test(req.params.userId) ||
            !Number.isSafeInteger(groupId) ||
            !Number.isSafeInteger(memberId) ||
            groupId > 2147483647 ||
            memberId > 2147483647
        ) {
            return res.status(400).json({
                message: 'Invalid groupID or user ID'
            })
        }

        const group = await getOneGroup(groupId, req.user.id)

        if (!group) {
            return res.status(404).json({
                message: 'Group not found'
            })
        }

        if (!group.can_edit) {
            return res.status(403).json({
                message: 'Only group owners can grant ownership'
            })
        }

        const member = group.members.find(
            member => member.id === memberId
        )

        if (!member) {
            return res.status(404).json({
                message: 'Group member not found'
            })
        }

        if (member.role === 'owner') {
            return res.status(409).json({
                message: 'Member is already a group owner'
            })
        }

        const membership = await grantGroupOwnership(
            groupId,
            req.user.id,
            memberId
        )

        if (!membership) {
            return res.status(409).json({
                message: 'Membership or permissions have changed'
            })
        }

        return res.status(200).json({ membership })
    } catch (error) {
        next(error)
    }
}