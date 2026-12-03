import express from 'express'

const router = express.Router()

const normalizeName = (name) => name
  .normalize('NFKC')
  .trim()
  .replace(/\s+/g, ' ')
  .toLocaleLowerCase()

router.get('/', async (req, res, next) => {
  try {
    const { query, page = '1' } = req.query

    if (typeof query !== 'string' || !query.trim()) {
      return res.status(400).json({
        error: 'Search query is required'
      })
    }

    if (
      typeof page !== 'string' ||
      !/^[1-9]\d*$/.test(page) ||
      Number(page) > 500
    ) {
      return res.status(400).json({
        error: 'Invalid page'
      })
    }

    const moviePage = Number(page)

    if (!process.env.TMDB_API_KEY) {
      return res.status(500).json({
        error: 'TMDB API key is not configured'
      })
    }

    const searchTypes = [
      ['movies', 'movie'],
      ['people', 'person'],
      ['keywords', 'keyword']
    ]

    const responses = await Promise.all(searchTypes.map(([key, type]) => {
      const url = new URL(`https://api.themoviedb.org/3/search/${type}`)
      url.searchParams.set('api_key', process.env.TMDB_API_KEY)
      url.searchParams.set('query', query.trim())
      if (key === 'movies') {
        url.searchParams.set('page', String(moviePage))
      }
      return fetch(url)
    }))

    const failedResponse = responses.find((response) => !response.ok)
    if (failedResponse) {
      return res.status(failedResponse.status).json({
        error: 'TMDB API request failed'
      })
    }

    const searchResults = await Promise.all(
      responses.map((response) => response.json())
    )

    const [movieData, personData] = searchResults
    if (
      searchResults.some((data) => !Array.isArray(data.results)) ||
      !Number.isInteger(movieData.page) ||
      movieData.page < 1 ||
      !Number.isInteger(movieData.total_pages) ||
      movieData.total_pages < 0 ||
      !Number.isInteger(movieData.total_results) ||
      movieData.total_results < 0
    ) {
      throw new Error('Invalid TMDB search response')
    }

    const matchedPerson = personData.results.find(
      (person) => Number.isInteger(person.id) &&
        typeof person.name === 'string' &&
        normalizeName(person.name) === normalizeName(query)
    )

    let personFilmography = null
    if (matchedPerson) {
      const creditsUrl = new URL(
        `https://api.themoviedb.org/3/person/${matchedPerson.id}/movie_credits`
      )
      creditsUrl.searchParams.set('api_key', process.env.TMDB_API_KEY)

      const creditsResponse = await fetch(creditsUrl)
      if (!creditsResponse.ok) {
        return res.status(creditsResponse.status).json({
          error: 'TMDB API request failed'
        })
      }

      const creditsData = await creditsResponse.json()
      if (!Array.isArray(creditsData.cast)) {
        throw new Error('Invalid TMDB movie credits response')
      }

      const searchedMovieIds = new Set(movieData.results.map(({ id }) => id))
      personFilmography = {
        person: {
          id: matchedPerson.id,
          name: matchedPerson.name
        },
        movies: creditsData.cast.filter(
          (movie) => movie?.id != null && !searchedMovieIds.has(movie.id)
        )
      }
    }

    return res.json({
      ...Object.fromEntries(
        searchTypes.map(([key], index) => [key, searchResults[index].results])
      ),
      moviePagination: {
        page: movieData.page,
        totalPages: Math.min(movieData.total_pages, 500),
        totalResults: movieData.total_results
      },
      personFilmography
    })
  } catch (error) {
    return next(error)
  }
})

export default router
