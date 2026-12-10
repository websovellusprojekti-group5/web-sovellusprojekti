import { getOneGroup } from '../models/Group.js'
import {
  getGroupRecommendations,
  createGroupRecommendation,
  deleteGroupRecommendation
} from '../models/GroupRecommendation.js'

function validId(value) {
  return /^[1-9]\d*$/.test(String(value)) &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) <= 2147483647
}

export async function getRecommendations(req, res, next) {
  const { id } = req.params

  if (!validId(id)) {
    return res.status(400).json({
      message: 'Virheellinen ryhmän tunnus.'
    })
  }

  try {
    const groupId = Number(id)
    const group = await getOneGroup(groupId, req.user.id)

    if (!group) {
      return res.status(404).json({
        message: 'Ryhmää ei löydy tai sinulla ei ole katseluoikeutta.'
      })
    }

    const recommendations = await getGroupRecommendations(groupId)

    res.json({ recommendations })
  } catch (error) {
    next(error)
  }
}

export async function postRecommendation(req, res, next) {
  const { id } = req.params
  const { tmdb_id, comment = '' } = req.body ?? {}

  if (!validId(id)) {
    return res.status(400).json({
      message: 'Virheellinen ryhmän tunnus.'
    })
  }

  if (!Number.isInteger(tmdb_id) || !validId(tmdb_id)) {
    return res.status(400).json({
      message: 'Virheellinen elokuvan tunnus.'
    })
  }

  if (typeof comment !== 'string' || [...comment].length > 2000) {
    return res.status(400).json({
      message: 'Perustelun tulee olla tekstiä, enintään 2000 merkkiä.'
    })
  }

  try {
    const groupId = Number(id)
    const group = await getOneGroup(groupId, req.user.id)

    if (!group) {
      return res.status(404).json({
        message: 'Ryhmää ei löydy tai sinulla ei ole katseluoikeutta.'
      })
    }

    if (!group.is_member) {
      return res.status(403).json({
        message: 'Vain ryhmän jäsen voi lisätä suosituksen.'
      })
    }

    if (!process.env.TMDB_API_KEY) {
      return res.status(500).json({
        message: 'TMDB API key is not configured'
      })
    }

    const url = new URL(
      `https://api.themoviedb.org/3/movie/${tmdb_id}`
    )
    url.searchParams.set('api_key', process.env.TMDB_API_KEY)
    url.searchParams.set('language', 'fi-FI')

    const response = await fetch(url, {
      signal: AbortSignal.timeout(10000)
    })

    if (!response.ok) {
      return res.status(response.status === 404 ? 404 : 502).json({
        message: response.status === 404
          ? 'Elokuvaa ei löytynyt.'
          : 'Elokuvan tietojen hakeminen epäonnistui.'
      })
    }

    const movie = await response.json()

    if (
      movie.id !== tmdb_id ||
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
        message: 'Elokuvan tiedot ylittävät tietokannan kenttien enimmäispituuden.'
      })
    }

    const recommendation = await createGroupRecommendation(
      groupId,
      req.user.id,
      movie,
      comment.trim()
    )

    res.status(201).json({ recommendation })
  } catch (error) {
    if (error.status === 403 || error.status === 409) {
      return res.status(error.status).json({
        message: error.message
      })
    }

    next(error)
  }
}

export async function removeRecommendation(req, res, next) {
  const { id, recommendationId } = req.params

  if (!validId(id) || !validId(recommendationId)) {
    return res.status(400).json({
      message: 'Virheellinen ryhmän tai suosituksen tunnus.'
    })
  }

  try {
    const recommendation = await deleteGroupRecommendation(
      Number(id),
      Number(recommendationId),
      req.user.id
    )

    if (!recommendation) {
      return res.status(404).json({
        message: 'Suositusta ei löydy tai sinulla ei ole poisto-oikeutta'
      })
    }

    return res.status(204).end()
  } catch (error) {
    next(error)
  }
}