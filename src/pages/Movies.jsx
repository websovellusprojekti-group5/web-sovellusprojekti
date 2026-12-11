import { useEffect, useState } from 'react'
import axios from 'axios'
import { useSearchParams } from 'react-router'
import Moviecard from '../components/Moviecard/Moviecard'


export default function Movies() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedPage = Number(searchParams.get('page'))
  const page = Number.isInteger(requestedPage) &&
  requestedPage >= 1 && requestedPage <= 500
  ? requestedPage
  : 1
  const sort = searchParams.get('sort') || 'all'
  const [movies, setMovies] = useState([])
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const titles = {
    all: 'Kaikki elokuvat',
    newest: 'Uusimmat elokuvat',
    popular: 'Suosituimmat elokuvat',
    top_rated: 'Parhaiten arvostellut elokuvat',
  }

  useEffect(() => {
    const controller = new AbortController()

    async function fetchMovies() {
      setLoading(true)
      setError('')
      try {
        const { data } = await axios.get(`/api/tmdb/dropdown/${sort}`, {
          params: { page },
          signal: controller.signal,
        })
        if (!Array.isArray(data.results)) {
          throw new Error('Invalid movie response')
        }
        setMovies(data.results)
        setTotalPages(Math.min(data.total_pages, 500))
      } catch {
        if (!controller.signal.aborted) {
          setError('Elokuvien hakeminen epäonnistui. Yritä myöhemmin uudelleen.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    fetchMovies()
    return () => controller.abort()
  }, [sort, page])

  function changePage(nextPage) {
  const targetPage = Math.max(1, Math.min(totalPages, nextPage))
  const params = new URLSearchParams(searchParams)

  params.set('page', String(targetPage))
  setSearchParams(params)
}

  return (<section aria-label="Elokuvat">
    <h1>{titles[sort] || 'Elokuvat'}</h1>
    {loading && <p role="status">Ladataan elokuvia…</p>}
    {error && <p role="alert">{error}</p>}
    {!loading && !error && movies.length === 0 && <p>Elokuvia ei löytynyt.</p>}

<nav className="movie-pagination" aria-label="Elokuvien sivutus">
  <p className="movie-pagination-status" aria-live="polite">
    Sivu <strong>{page}</strong> / {totalPages}
  </p>

  <div className="movie-pagination-buttons">
    <button
      type="button"
      aria-label="Ensimmäinen sivu"
      disabled={loading || page <= 1}
      onClick={() => changePage(1)}
    >
      «
    </button>

    <button
      type="button"
      aria-label="Viisi sivua taaksepäin"
      disabled={loading || page <= 1}
      onClick={() => changePage(page - 5)}
    >
      −5
    </button>

    <button
      type="button"
      aria-label="Edellinen sivu"
      disabled={loading || page <= 1}
      onClick={() => changePage(page - 1)}
    >
      ‹
    </button>

    <button
      type="button"
      aria-label="Seuraava sivu"
      disabled={loading || page >= totalPages}
      onClick={() => changePage(page + 1)}
    >
      ›
    </button>

    <button
      type="button"
      aria-label="Viisi sivua eteenpäin"
      disabled={loading || page >= totalPages}
      onClick={() => changePage(page + 5)}
    >
      +5
    </button>

    <button
      type="button"
      aria-label="Viimeinen sivu"
      disabled={loading || page >= totalPages}
      onClick={() => changePage(totalPages)}
    >
      »
    </button>
  </div>
</nav>

    <div className="movie-grid">
      {movies.map(movie => (
        <Moviecard key={movie.id} movie={movie} />
      ))}
    </div>
  </section>
  )
}