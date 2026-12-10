import { getGroupThreads, createGroupThread, ensureThreadMovie } from '../models/GroupThread.js'
import { getOneGroup } from '../models/Group.js'
import { fetchTmdb } from '../routes/tmdbRouter.js'
import { deleteGroupThread } from '../models/GroupThread.js'

export const listGroupThreads = async (req, res, next) => {
    try {
        const groupId = Number(req.params.id)

        if (
            !/^[1-9]\d*$/.test(req.params.id) ||
            !Number.isSafeInteger(groupId) ||
            groupId > 2147483647
        ) {
            return res.status(400).json({
                message: 'Virheellinen ryhmän tunnus.'
            })
        }

        const group = await getOneGroup(groupId, req.user.id)

        if (!group) {
            return res.status(404).json({
                message: 'Ryhmää ei löytynyt.'
            })
        }

        if (group.membership_status !== 'accepted') {
            return res.status(403).json({
                message: 'Vain ryhmän jäsenet voivat nähdä keskustelut.'
            })
        }

        const threads = await getGroupThreads(groupId)

        return res.json({ threads })
    } catch (error) {
        next(error)
    }
}
export const postGroupThread = async (req, res, next) => {
    try {
        const groupId = Number(req.params.id)
        const tmdbId = req.body?.tmdbId

        if (
            !/^[1-9]\d*$/.test(req.params.id) ||
            !Number.isSafeInteger(groupId) ||
            groupId > 2147483647
        ) {
            return res.status(400).json({
                message: 'Virheellinen ryhmän tunnus.'
            })
        }

        if (
            !Number.isInteger(tmdbId) ||
            tmdbId < 1 ||
            tmdbId > 2147483647
        ) {
            return res.status(400).json({
                message: 'Virheellinen elokuvan tunnus.'
            })
        }

        const group = await getOneGroup(groupId, req.user.id)

        if (!group) {
            return res.status(404).json({
                message: 'Ryhmää ei löytynyt.'
            })
        }

        if (group.membership_status !== 'accepted') {
            return res.status(403).json({
                message: 'Vain ryhmän jäsenet voivat luoda keskusteluja.'
            })
        }

        const movie = await fetchTmdb(`movie/${tmdbId}`, {
            language: 'fi-FI'
        })

        if (
            movie.id !== tmdbId ||
            typeof movie.title !== 'string' ||
            !movie.title.trim()
        ) {
            return res.status(502).json({
                message: 'Elokuvan tiedot ovat virheelliset.'
            })
        }

        if (
            movie.title.length > 100 ||
            (movie.poster_path?.length ?? 0) > 200
        ) {
            return res.status(422).json({
                message: 'Elokuvan tiedot ylittävät kenttien enimmäispituudet.'
            })
        }

        const savedMovie = await ensureThreadMovie(movie)
        const thread = await createGroupThread(groupId, savedMovie.id)

        return res.status(200).json({ thread })
    } catch (error) {
        next(error)
    }
}
export const removeGroupThread = async (req, res, next) => {
    const groupId = Number(req.params.id)
    const threadId = Number(req.params.threadId)

    if (
        ![groupId, threadId].every(
            id => Number.isInteger(id) && id > 0 && id <= 2147483647
        )
    ) {
        return res.status(400).json({
            message: 'Virheellinen ryhmän tai keskustelun tunnus.'
        })
    }

    try {
        const deleted = await deleteGroupThread(
            groupId,
            threadId,
            req.user.id
        )

        if (!deleted) {
            return res.status(404).json({
                message: 'Keskustelua ei löydy tai sinulla ei ole poisto-oikeutta.'
            })
        }

        return res.status(204).end()
    } catch (error) {
        next(error)
    }
}