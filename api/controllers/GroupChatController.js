import { createGroupMessage, getGroupMessages } from '../models/GroupChat.js'
import { getOneGroup } from '../models/Group.js'

export const sendGroupMessage = async (req, res, next) => {
    try {
        const groupId = Number(req.params.id)
        const message = req.body?.message
        const threadId = req.body?.threadId ?? null

        if (
            !/^[1-9]\d*$/.test(req.params.id) ||
            !Number.isSafeInteger(groupId) ||
            groupId > 2147483647
        ) {
            return res.status(400).json({
                message: 'Invalid group ID'
            })
        }

        if (
            typeof message !== 'string' ||
            !message.trim() ||
            message.trim().length > 5000
        ) {
            return res.status(400).json({
                message: 'Message must contain 1–5000 characters'
            })
        }

        if (
            threadId !== null &&
            (
                !Number.isInteger(threadId) ||
                threadId < 1 ||
                threadId > 2147483647
            )
        ) {
            return res.status(400).json({
                message: 'Virheellinen keskustelun tunnus.'
            })
        }

        const savedMessage = await createGroupMessage(
            groupId,
            req.user.id,
            message.trim(),
            threadId
        )

        if (!savedMessage) {
            return res.status(403).json({
                message: 'Viestin lähetys ei ole sallittu. Tarkista ryhmäjäsenyys ja keskustelun kuuluminen ryhmään.'
            })
        }

        return res.status(201).json({
            message: {
                ...savedMessage,
                username: req.user.username
            }
        })
    } catch (error) {
        next(error)
    }
}

export const getGroupChat = async (req, res, next) => {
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

        const lastMessageId = Number(req.query.lastMessageId || 0)

        if (
            !Number.isSafeInteger(lastMessageId) ||
            lastMessageId < 0 ||
            lastMessageId > 2147483647
        ) {
            return res.status(400).json({
                message: 'Invalid message ID'
            })
        }
        const rawThreadId = req.query.threadId
        const threadId = rawThreadId === undefined
            ? null
            : Number(rawThreadId)

        if (
            rawThreadId !== undefined &&
            (
                typeof rawThreadId !== 'string' ||
                !/^[1-9]\d*$/.test(rawThreadId) ||
                !Number.isSafeInteger(threadId) ||
                threadId > 2147483647
            )
        ) {
            return res.status(400).json({
                message: 'Virheellinen keskustelun tunnus.'
            })
        }
        const group = await getOneGroup(groupId, req.user.id)

        if (!group) {
            return res.status(404).json({
                message: 'Group not found'
            })
        }

        if (group.membership_status !== 'accepted') {
            return res.status(403).json({
                message: 'Only accepted group members can view messages'
            })
        }

        const messages = await getGroupMessages(
            groupId,
            req.user.id,
            lastMessageId,
            threadId
        )

        return res.status(200).json({
            messages
        })
    } catch (error) {
        next(error)
    }
}
