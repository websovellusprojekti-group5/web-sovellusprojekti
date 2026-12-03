import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import axios from 'axios'
import Moviecard from '../components/Moviecard/Moviecard'
import './Search.css'

const categories = [
  { key: 'movies', label: 'Elokuvat' },
  { key: 'people', label: 'Henkilöt' },
  { key: 'keywords', label: 'Avainsanat' }
]

const emptyResults = {
  movies: [],
  people: [],
  keywords: [],
  moviePagination: {
    page: 1,
    totalPages: 1,
    totalResults: 0
  },
  personFilmography: null
}

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = (searchParams.get('query') || '').trim()
  const requestedPage = Number(searchParams.get('page'))
  const moviePage = Number.isSafeInteger(requestedPage) &&
    requestedPage >= 1 && requestedPage <= 500
    ? requestedPage
    : 1
  const [results, setResults] = useState(emptyResults)
  const [selectedCategory, setSelectedCategory] = useState('movies')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!query) {
      setResults(emptyResults)
      setError('')
      setLoading(false)
      return
    }

    const controller = new AbortController()

    async function fetchResults() {
      setLoading(true)
      setError('')

      try {
        const { data } = await axios.get('/api/tmdb/search', {
          params: { query, page: moviePage },
          signal: controller.signal,
        })
        if (
          !categories.every(({ key }) => Array.isArray(data[key])) ||
          !Number.isInteger(data.moviePagination?.page) ||
          !Number.isInteger(data.moviePagination?.totalPages) ||
          !Number.isInteger(data.moviePagination?.totalResults) ||
          (data.personFilmography !== null &&
            (!data.personFilmography ||
              typeof data.personFilmography.person?.name !== 'string' ||
              !Array.isArray(data.personFilmography.movies)))
        ) {
          throw new Error('Invalid search response')
        }
        setResults(data)
      } catch {
        if (!controller.signal.aborted) {
          setResults(emptyResults)
          setError('Haun tekeminen epäonnistui. Yritä myöhemmin uudelleen.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    fetchResults()
    return () => controller.abort()
  }, [query, moviePage])

  const selectedResults = results[selectedCategory]
  const movieResultCount = results.moviePagination.totalResults +
    (results.personFilmography?.movies.length || 0)
  const hasMovieResults = results.movies.length > 0 ||
    (results.personFilmography?.movies.length || 0) > 0
  const hasSelectedResults = selectedCategory === 'movies'
    ? hasMovieResults
    : selectedResults.length > 0

  function changeMoviePage(nextPage) {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(nextPage))
    setSearchParams(params)
  }

  return (
    <section className="search-page" aria-label="Elokuvahaku">
      <h1>Haku</h1>
      {query && <h2>Hakutulokset: {query}</h2>}
      {!query && <p>Hae elokuvia, henkilöitä tai avainsanoja.</p>}
      {loading && <p role="status">Haetaan tuloksia…</p>}
      {error && <p role="alert">{error}</p>}

      {query && !loading && !error && (
        <>
          <div className="search-category-tabs" role="group" aria-label="Hakutyyppi">
            {categories.map(({ key, label }) => (
              <button
                key={key}
                id={`search-tab-${key}`}
                type="button"
                aria-pressed={selectedCategory === key}
                onClick={() => setSelectedCategory(key)}
              >
                {label} ({key === 'movies'
                  ? movieResultCount
                  : results[key].length})
              </button>
            ))}
          </div>

          <div
            id="search-results-panel"
            className="search-results-panel"
          >
            {!hasSelectedResults ? (
              <p>{categories.find(({ key }) => key === selectedCategory).label} ei löytynyt.</p>
            ) : selectedCategory === 'movies' ? (
              <>
                {results.movies.length > 0 && (
                  <>
                    <h3>Elokuvanimiosumat</h3>
                    <div className="movie-grid">
                      {results.movies.map((movie) => (
                        <Moviecard key={movie.id} movie={movie} />
                      ))}
                    </div>
                  </>
                )}
                {results.moviePagination.totalPages > 1 && (
                  <div className="pagination" aria-label="Elokuvahaun sivutus">
                    <span className="page-number">
                      Sivu {moviePage} / {results.moviePagination.totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={loading || moviePage <= 1}
                      onClick={() => changeMoviePage(moviePage - 1)}
                    >
                      Edellinen sivu
                    </button>
                    <button
                      type="button"
                      disabled={loading || moviePage >= results.moviePagination.totalPages}
                      onClick={() => changeMoviePage(moviePage + 1)}
                    >
                      Seuraava sivu
                    </button>
                  </div>
                )}
                {results.personFilmography && (
                  <section aria-label={`Elokuvat, joissa ${results.personFilmography.person.name} näyttelee`}>
                    <h3>Elokuvat, joissa {results.personFilmography.person.name} näyttelee</h3>
                    {results.personFilmography.movies.length > 0 ? (
                      <div className="movie-grid">
                        {results.personFilmography.movies.map((movie) => (
                          <Moviecard key={movie.id} movie={movie} />
                        ))}
                      </div>
                    ) : (
                      <p>Elokuvakrediittejä ei löytynyt.</p>
                    )}
                  </section>
                )}
              </>
            ) : selectedCategory === 'people' ? (
              <div className="search-result-grid">
                {results.people.map((person) => (
                  <article className="search-result-card" key={person.id}>
                    {person.profile_path && (
                      <img
                        src={`https://image.tmdb.org/t/p/w185${person.profile_path}`}
                        alt=""
                        loading="lazy"
                      />
                    )}
                    <h3>{person.name}</h3>
                    {person.known_for_department && (
                      <p>{person.known_for_department}</p>
                    )}
                    {person.known_for?.length > 0 && (
                      <p>
                        Tunnettu: {person.known_for
                          .map((work) => work.title || work.name)
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <ul className="search-keyword-list">
                {results.keywords.map((keyword) => (
                  <li key={keyword.id}>{keyword.name}</li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  )
}
