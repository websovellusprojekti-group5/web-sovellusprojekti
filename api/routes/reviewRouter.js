import express from 'express'
import { requireAuth } from '../middleware/requireAuth.js'
import { createReview, findMovieReviews, updateReview, deleteReview } from '../models/Review.js'
import {
  addMovieToUserList,
  addMovieToFavorites,
  isMovieFavorited,
  removeMovieFromUserList,
  removeMovieFromFavorites
} from '../models/Favorite.js'
import {
  addMovieToGroupList,
  removeMovieFromGroupList
} from '../models/GroupList.js'

const router = express.Router()

function httpError(status, message) {
  const error = new Error(message)
  error.status = status
  return error
}

function handleTmdbError(error, res, next) {
  if (error.status) {
    return res.status(error.status).json({ message: error.message })
  }
  return next(error)
}

async function fetchTmdbMovie(movieId) {
  if (!process.env.TMDB_API_KEY) {
    throw httpError(500, 'TMDB API key is not configured')
  }

  const url = new URL(`https://api.themoviedb.org/3/movie/${movieId}`)
  url.searchParams.set('api_key', process.env.TMDB_API_KEY)
  url.searchParams.set('language', 'fi-FI')
  const response = await fetch(url, { signal: AbortSignal.timeout(10000) })

  if (!response.ok) {
    throw httpError(
      response.status === 404 ? 404 : 502,
      response.status === 404
        ? 'Elokuvaa ei löytynyt.'
        : 'Elokuvan tietojen hakeminen epäonnistui.'
    )
  }

  const movie = await response.json()
  if (movie.id !== movieId || typeof movie.title !== 'string' || !movie.title.trim()) {
    throw httpError(502, 'Elokuvan tiedot ovat virheelliset.')
  }
  if (movie.title.length > 100 || (movie.poster_path?.length ?? 0) > 200) {
    throw httpError(422, 'Elokuvan tiedot ylittävät tietokannan kenttien enimmäispituuden.')
  }

  return movie
}

router.param('movieId', (req, res, next, value) => {
  const id = Number(value)
  if (!/^\d+$/.test(value) || !Number.isInteger(id) || id < 1 || id > 2147483647) {
    return res.status(400).json({ message: 'Virheellinen elokuvan tunnus.' })
  }
  req.movieId = id
  next()
})

router.param('listId', (req, res, next, value) => {
  const id = Number(value)
  if (!/^\d+$/.test(value) || !Number.isInteger(id) || id < 1 || id > 2147483647) {
    return res.status(400).json({ message: 'Virheellinen listan tunnus.' })
  }
  req.listId = id
  next()
})

router.get('/:movieId/reviews', async (req, res, next) => {
  try {
    res.json({ reviews: await findMovieReviews(req.movieId) })
  } catch (error) {
    next(error)
  }
})

router.get('/:movieId/favorite', requireAuth, async (req, res, next) => {
  try {
    const isFavorite = await isMovieFavorited(req.user.id, req.movieId)
    res.json({ isFavorite })
  } catch (error) {
    next(error)
  }
})

router.post('/:movieId/favorite', requireAuth, async (req, res, next) => {
  try {
    const movie = await fetchTmdbMovie(req.movieId)
    const added = await addMovieToFavorites(req.user.id, movie)
    res.status(added ? 201 : 200).json({ added })
  } catch (error) {
    handleTmdbError(error, res, next)
  }
})

router.post('/:movieId/lists/:listId', requireAuth, async (req, res, next) => {
  try {
    const movie = await fetchTmdbMovie(req.movieId)
    const added = await addMovieToUserList(req.user.id, req.listId, movie)

    if (added === null) {
      return res.status(404).json({ message: 'Listaa ei löytynyt.' })
    }

    return res.status(added ? 201 : 200).json({ added })
  } catch (error) {
    handleTmdbError(error, res, next)
  }
})

router.delete('/:movieId/lists/:listId', requireAuth, async (req, res, next) => {
  try {
    const removed = await removeMovieFromUserList(
      req.user.id,
      req.listId,
      req.movieId
    )

    if (removed === null) {
      return res.status(404).json({ message: 'Listaa ei löytynyt.' })
    }

    return res.json({ removed })
  } catch (error) {
    next(error)
  }
})

router.delete('/:movieId/favorite', requireAuth, async (req, res, next) => {
  try {
    const removed = await removeMovieFromFavorites(req.user.id, req.movieId)
    res.json({ removed })
  } catch (error) {
    next(error)
  }
})

router.post('/:movieId/reviews', requireAuth, async (req, res, next) => {
  const { rating, comment = '' } = req.body ?? {}
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'Valitse tähtiarvio väliltä 1–5.' })
  }
  if (typeof comment !== 'string' || [...comment].length > 2000) {
    return res.status(400).json({ message: 'Arvostelutekstin enimmäispituus on 2000 merkkiä.' })
  }
  try {
    const movie = await fetchTmdbMovie(req.movieId)
    const review = await createReview(req.user.id, movie, rating, comment.trim())
    res.status(201).json({ review: { ...review, username: req.user.username } })
  } catch (error) {
    handleTmdbError(error, res, next)
  }
})

router.param('reviewId', (req, res, next, value) => {
  const id = Number(value)

  if (!/^\d+$/.test(value) || !Number.isInteger(id)
    || id < 1 || id > 2147483647) {
    return res.status(400).json({
      message: 'Virheellinen arvostelun tunnus.'
    })
  }

  req.reviewId = id
  next()
})

router.patch('/reviews/:reviewId', requireAuth, async (req, res, next) => {
  const { comment, rating } = req.body ?? {}

  if (typeof comment !== 'string' || [...comment].length > 2000) {
    return res.status(400).json({
      message: 'Kommentin tulee olla tekstiä, enintään 2000 merkkiä.'
    })
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({
      message: 'Valitse tähtiarvio väliltä 1–5.'
    })
  }

  try {
    const review = await updateReview(
      req.reviewId,
      req.user.id,
      comment.trim(),
      rating
    )

    if (!review) {
      return res.status(404).json({
        message: 'Arvostelua ei löydy tai se ei ole omasi.'
      })
    }

    res.json({
      review: { ...review, username: req.user.username }
    })
  } catch (error) {
    next(error)
  }
})

router.delete('/reviews/:reviewId', requireAuth, async (req, res, next) => {
  try {
    const review = await deleteReview(req.reviewId, req.user.id)

    if (!review) {
      return res.status(404).json({
        message: 'Arvostelua ei löydy tai se ei ole omasi.'
      })
    }

    res.json({ message: 'Arvostelu poistettiin.' })
  } catch (error) {
    next(error)
  }
})

router.post('/:movieId/group-lists/:listId', requireAuth, async (req, res, next) => {
  try {
    const movie = await fetchTmdbMovie(req.movieId)
    const added = await addMovieToGroupList(
      req.user.id, req.listId, movie
    )

    if (added === null) {
      return res.status(403).json({
        message: 'Listaa ei löydy tai et ole ryhmän omistaja.'
      })
    }

    res.status(added ? 201 : 200).json({ added })
  } catch (error) {
    handleTmdbError(error, res, next)
  }
})

router.delete('/:movieId/group-lists/:listId', requireAuth, async (req, res, next) => {
  try {
    const removed = await removeMovieFromGroupList(
      req.user.id, req.listId, req.movieId
    )

    if (!removed) {
      return res.status(404).json({
        message: 'Elokuvaa ei löydy listalta tai sinulla ei ole poisto-oikeutta.'
      })
    }

    res.json({ removed })
  } catch (error) {
    next(error)
  }
})

export default router
