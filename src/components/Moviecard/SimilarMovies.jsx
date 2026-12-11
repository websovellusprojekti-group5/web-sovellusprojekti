import { useEffect, useState } from 'react'
import { api } from '../../api'
import Moviecard from './Moviecard'
import './SimilarMovies.css'

export default function SimilarMovies({ movieId }) {
    const [result, setResult] = useState({
        movieId: null,
        movies: [],
        loading: true,
        error: ''
    })

    useEffect(() => {
        const controller = new AbortController()
        setResult({ movieId, movies: [], loading: true, error: '' })

        api(`/tmdb/movie/${movieId}/similar`, { signal: controller.signal })
            .then(data => {
                if (!Array.isArray(data.results)) {
                    throw new Error('Samankaltaisten elokuvien vastauksessa oli virhe.')
                }

                const movies = data.results
                    .filter(movie => String(movie.id) !== String(movieId))
                    .slice(0, 5)

                if (!controller.signal.aborted) {
                    setResult({ movieId, movies, loading: false, error: '' })
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setResult({
                        movieId,
                        movies: [],
                        loading: false,
                        error: error.message || 'Samankaltaisten elokuvien hakeminen epäonnistui.'
                    })
                }
            })

        return () => controller.abort()
    }, [movieId])

    if (result.movieId !== movieId || result.loading) {
        return (
            <section className="similar-movies" aria-labelledby="similar-movies-heading">
                <h2 id="similar-movies-heading">Samankaltaiset elokuvat</h2>
                <p role="status">Haetaan samankaltaisia elokuvia…</p>
            </section>
        )
    }

    return (
        <section className="similar-movies" aria-labelledby="similar-movies-heading">
            <h2 id="similar-movies-heading">Samankaltaiset elokuvat</h2>

            {result.error ? (
                <p role="alert">{result.error}</p>
            ) : result.movies.length > 0 ? (
                <div className="similar-movies-grid">
                    {result.movies.map(movie => (
                        <Moviecard key={movie.id} movie={movie} />
                    ))}
                </div>
            ) : (
                <p>Samankaltaisia elokuvia ei löytynyt.</p>
            )}
        </section>
    )
}
