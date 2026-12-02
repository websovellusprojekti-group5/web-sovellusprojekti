<<<<<<< HEAD
import { findProfileById, findListsByUserId, findReviewsByUserId, deleteUser } from "../models/User.js";
=======
import {
    createListForUser,
    findProfileById,
    findListsByUserId,
    findReviewsByUserId
} from "../models/User.js";
>>>>>>> origin/main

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