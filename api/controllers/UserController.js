import argon2 from 'argon2'
import {
    findProfileById, findListsByUserId, findReviewsByUserId, deleteUser, createListForUser, deleteListForUser, updateUsername, findPasswordHashByUserId, updatePasswordHash, setUserListSharing
} from "../models/User.js";

export const getProfile = async (req, res, next) => {
    try {
        const profile = await findProfileById(req.params.userId)

        if (!profile) {
            return res.status(404).json({
                message: 'Käyttäjää ei löytynyt.'
            })
        }
        return res.status(200).json({ profile })
    } catch (error) {
        next(error)
    }
}

export const getUserLists = async (req, res, next) => {
    try {
        const profile = await findProfileById(req.params.userId)

        if (!profile) {
            return res.status(404).json({
                message: 'Käyttäjää ei löytynyt'
            })
        }
        const lists = await findListsByUserId(profile.id)

        return res.status(200).json({
            profile,
            lists
        })
    } catch (error) {
        next(error)
    }
}

export const postUserList = async (req, res, next) => {
    try {
        const { name } = req.body ?? {}

        if (typeof name !== 'string' || !name.trim()) {
            return res.status(400).json({
                message: 'List name is required'
            })
        }

        if (name.trim().length > 100) {
            return res.status(400).json({
                message: 'List name must be at most 100 characters'
            })
        }

        const list = await createListForUser(req.user.id, name.trim())

        return res.status(201).json({ list })
    } catch (error) {
        next(error)
    }
}

export const deleteUserList = async (req, res, next) => {
    const listId = Number(req.params.listId)

    if (!Number.isSafeInteger(listId) || listId < 1) {
        return res.status(400).json({
            message: 'Virheellinen listan tunniste.'
        })
    }

    try {
        const deleted = await deleteListForUser(req.user.id, listId)

        if (!deleted) {
            return res.status(404).json({
                message: 'Listaa ei löytynyt.'
            })
        }

        return res.status(204).end()
    } catch (error) {
        next(error)
    }
}

export const patchUserListSharing = async (req, res, next) => {
    const listId = Number(req.params.listId)
    const { is_public } = req.body ?? {}

    if (!Number.isSafeInteger(listId) || listId < 1) {
        return res.status(400).json({
            message: 'Virheellinen listan tunniste.'
        })
    }

    if (typeof is_public !== 'boolean') {
        return res.status(400).json({
            message: 'is_public must be boolean'
        })
    }

    try {
        const list = await setUserListSharing(
            req.user.id,
            listId,
            is_public
        )

        if (!list) {
            return res.status(404).json({
                message: 'Listaa ei löytynyt.'
            })
        }

        return res.status(200).json({ list })
    } catch (error) {
        next(error)
    }
}

export const getUserReviews = async (req, res, next) => {
    try {
        const profile = await findProfileById(req.params.userId)

        if (!profile) {
            return res.status(404).json({
                message: 'käyttäjää ei löytynyt'
            })
        }
        const reviews = await findReviewsByUserId(profile.id)

        return res.status(200).json({
            profile,
            reviews
        })
    } catch (error) {
        next(error)
    }
}
export const deleteAccount = async (req, res, next) => {
    try {
        const deleted = await deleteUser(req.user.id)

        if (!deleted) {
            return res.status(404).json({
                message: 'Käyttäjää ei löytynyt.'
            })
        }

        res.clearCookie('auth', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/'
        })

        return res.status(200).json({
            message: 'Käyttäjätili poistettu.'
        })
    } catch (error) {
        next(error)
    }
}
export const changeUsername = async (req, res, next) => {
    const { username } = req.body ?? {}

    if (typeof username !== 'string') {
        return res.status(400).json({
            message: 'Anna uusi käyttäjänimi.'
        })
    }

    const cleanUsername = username.trim()

    if (cleanUsername.length < 3 || cleanUsername.length > 50) {
        return res.status(400).json({
            message: 'Käyttäjänimen tulee olla 3–50 merkkiä.'
        })
    }

    try {
        const user = await updateUsername(
            req.user.id,
            cleanUsername
        )

        if (!user) {
            return res.status(404).json({
                message: 'Käyttäjää ei löytynyt.'
            })
        }

        return res.status(200).json({
            message: 'Käyttäjänimi vaihdettu.',
            user
        })
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Käyttäjänimi on jo käytössä.'
            })
        }

        next(error)
    }
}

export const changePassword = async (req, res, next) => {
    const { currentPassword, newPassword } = req.body ?? {}

    if (
        typeof currentPassword !== 'string' ||
        typeof newPassword !== 'string' ||
        !currentPassword
    ) {
        return res.status(400).json({
            message: 'Anna nykyinen ja uusi salasana.'
        })
    }

    if (
        newPassword.length < 8 ||
        newPassword.length > 64 ||
        !/\p{Lu}/u.test(newPassword) ||
        !/[0-9]/.test(newPassword) ||
        !/[\p{P}\p{S}]/u.test(newPassword)
    ) {
        return res.status(400).json({
            message:
                'Salasanan tulee olla 8–64 merkkiä ja sisältää ' +
                'iso kirjain, numero ja erikoismerkki.'
        })
    }

    try {
        const currentHash = await findPasswordHashByUserId(
            req.user.id
        )

        if (!currentHash) {
            return res.status(404).json({
                message: 'Käyttäjää ei löytynyt.'
            })
        }

        const matches = await argon2.verify(
            currentHash,
            currentPassword
        )

        if (!matches) {
            return res.status(400).json({
                message: 'Nykyinen salasana on väärä.'
            })
        }

        const newHash = await argon2.hash(newPassword, {
            type: argon2.argon2id
        })

        const updated = await updatePasswordHash(
            req.user.id,
            currentHash,
            newHash
        )

        if (!updated) {
            return res.status(409).json({
                message: 'Salasana on muuttunut. Yritä uudelleen.'
            })
        }

        res.clearCookie('auth', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/'
        })

        return res.status(200).json({
            message: 'Salasana vaihdettu. Kirjaudu uudelleen.'
        })
    } catch (error) {
        next(error)
    }
}