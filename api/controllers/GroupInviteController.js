import {
    createGroupInvite,
    getGroupInvite,
    requestGroupMembershipWithInvite
} from '../models/GroupInvite.js'

export async function postGroupInvite(req, res, next) {
    try {
        const groupId = Number(req.params.id)

        if (
            !/^[1-9]\d*$/.test(req.params.id) ||
            !Number.isSafeInteger(groupId) ||
            groupId > 2147483647
        ) {
            return res.status(400).json({
                message: 'Virheellinen ryhmätunniste.'
            })
        }

        const invite = await createGroupInvite(groupId, req.user.id)

        if (!invite) {
            return res.status(404).json({
                message: 'Ryhmää ei löytynyt tai sinulla ei ole omistajaoikeuksia.'
            })
        }

        res.set('Cache-Control', 'no-store')
        return res.status(201).json({ invite })
    } catch (error) {
        next(error)
    }
}

export async function getInvitePreview(req, res, next) {
    try {
        res.set('Cache-Control', 'no-store')

        const invite = await getGroupInvite(req.params.token)

        if (!invite) {
            return res.status(404).json({
                message: 'Kutsulinkki on virheellinen tai vanhentunut.'
            })
        }

        return res.status(200).json({ invite })
    } catch (error) {
        next(error)
    }
}

export async function postInviteJoinRequest(req, res, next) {
    try {
        res.set('Cache-Control', 'no-store')

        const membership = await requestGroupMembershipWithInvite(
            req.params.token,
            req.user.id
        )

        if (!membership) {
            return res.status(404).json({
                message: 'Kutsulinkki on virheellinen tai vanhentunut.'
            })
        }

        return res.status(200).json({ membership })
    } catch (error) {
        next(error)
    }
}