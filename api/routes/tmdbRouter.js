import express from 'express'
import tmdbSearchRouter from './tmdbSearchRouter.js'
import dropdownMoviesRouter from './dropdownMoviesRouter.js'
import movieRouter from './movieRouter.js'

const router = express.Router()

export async function fetchTmdb(path, params = {}) {
  if (!process.env.TMDB_API_KEY) {
    const error = new Error('TMDB API key is not configured')
    error.status = 500
    throw error
  }

  const url = new URL(`https://api.themoviedb.org/3/${path}`)
  url.searchParams.set('api_key', process.env.TMDB_API_KEY)

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value)
  }

  const response = await fetch(url)

  if (!response.ok) {
    const error = new Error('TMDB API request failed')
    error.status = response.status
    throw error
  }

  return response.json()
}

router.use('/search', tmdbSearchRouter)
router.use('/dropdown', dropdownMoviesRouter)
router.use('/', movieRouter)

export function buildMovieRecommendations(
  movieId,
  movie,
  collection,
  recommendations,
  similar
) {
  const genreIds = new Set(
    (Array.isArray(movie.genres) ? movie.genres : [])
      .map(genre => genre.id)
      .filter(Number.isInteger)
  )
  const minimumGenreOverlap = genreIds.size
    ? Math.ceil(genreIds.size / 2)
    : 0
  const results = []
  const seenIds = new Set([String(movieId)])

  const addMovies = (movies, fromCollection = false) => {
    if (results.length >= 5) return

    for (const candidate of Array.isArray(movies) ? movies : []) {
      if (
        !candidate?.id ||
        seenIds.has(String(candidate.id)) ||
        !candidate.poster_path
      ) {
        continue
      }

      const overlap = (Array.isArray(candidate.genre_ids) ? candidate.genre_ids : [])
        .filter(id => genreIds.has(id))
        .length

      if (
        !fromCollection &&
        genreIds.size > 0 &&
        overlap < minimumGenreOverlap
      ) {
        continue
      }

      seenIds.add(String(candidate.id))
      results.push(candidate)
      if (results.length === 5) return
    }
  }

  addMovies(collection?.parts, true)
  addMovies(recommendations)
  addMovies(similar)

  return results
}

router.get('/movie/:id/recommendations', async (req, res, next) => {
  const movieId = req.params.id

  if (!/^[1-9]\d*$/.test(movieId) || Number(movieId) > 2147483647) {
    return res.status(400).json({ error: 'Invalid movie ID' })
  }

  try {
    const params = { language: 'fi-FI' }
    const [movie, recommendationData] = await Promise.all([
      fetchTmdb(`movie/${movieId}`, params),
      fetchTmdb(`movie/${movieId}/recommendations`, params)
    ])

    let collection = null
    const collectionId = movie.belongs_to_collection?.id

    if (collectionId) {
      try {
        collection = await fetchTmdb(`collection/${collectionId}`, params)
      } catch (error) {
        if (error.status !== 404) throw error
      }
    }

    let similar = []
    let results = buildMovieRecommendations(
      movieId,
      movie,
      collection,
      recommendationData.results,
      similar
    )

    if (results.length < 5) {
      const similarData = await fetchTmdb(`movie/${movieId}/similar`, params)
      similar = similarData.results
      results = buildMovieRecommendations(
        movieId,
        movie,
        collection,
        recommendationData.results,
        similar
      )
    }

    res.json({ results })
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ error: error.message })
    }
    next(error)
  }
})

router.get('/trending/', async (req, res, next) => {
  try {
    const data = await fetchTmdb('trending/movie/week', {
      language: 'fi-FI'
    })

    res.json(data)
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ error: error.message })
    }
    next(error)
  }
})


router.get('/popular/', async (req, res, next) => {
  try {
    const data = await fetchTmdb('movie/popular', {
      language: 'fi-FI'
    })

    res.json(data)
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ error: error.message })
    }
    next(error)
  }
})

router.get('/top-rated/', async (req, res, next)=>{
  try {
    const data = await fetchTmdb('movie/top_rated', {
      language: 'fi-FI'
    })

    res.json(data)
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ error: error.message })
    }
    next(error)
  }
})

export default router