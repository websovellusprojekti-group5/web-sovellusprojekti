import { useState } from "react";
import { api } from '../../api'

export default function MovieDiscussionPicker({
    onSelectMovie,
    disabled = false
}) {
    const [query, setQuery] = useState('')
    const [movies, setMovies] = useState([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [searched, setSearched] = useState(false)

    function handleQueryChange(event) {
        const value = event.target.value
        setQuery(value)

        if (!value.trim()) {
            setMovies([])
            setError('')
            setSearched(false)
        }
    }

    async function handleSearch(event) {
        event.preventDefault()
        if (!query.trim() || loading || disabled) return

        setLoading(true)
        setError('')
        setMovies([])
        setSearched(true)

        try {
            const params = new URLSearchParams({
                query: query.trim()
            })

            const data = await api(`/tmdb/search?${params}`)
            setMovies(data.movies)
        } catch (error) {
            setError(error.message)
        } finally {
            setLoading(false)
        }
    }
        return (
            <section>
                <h3>Aloita elokuvakeskustelu</h3>

                <form onSubmit={handleSearch}>
                    <label htmlFor="thread-movie-search">
                        Elokuvan nimi
                    </label>

                    <input
                        id="thread-movie-search"
                        type="search"
                        value={query}
                        onChange={handleQueryChange}
                        disabled={loading || disabled}
                        placeholder="Esimerkiksi Batman"
                    />
                    <button
                        type="submit"
                        disabled={loading || disabled || !query.trim()}>
                        {loading ? 'Haetaan...' : 'Hae elokuva'}
                    </button>
                </form>

                {error && <p role="alert">{error}</p>}

                {searched && !loading && !error && movies.length === 0 && (
                    <p>Elokuvia ei löytynyt.</p>
                )}
                <ul>
                    {movies.map(movie => (
                        <li key={movie.id}>
                            <button
                                className="discussion-movie-result"
                                type="button"
                                disabled={disabled}
                                onClick={() => onSelectMovie(movie)}
                            >
                                {movie.poster_path ? (
                                    <img
                                        className="discussion-movie-poster"
                                        src={`https://image.tmdb.org/t/p/w185${movie.poster_path}`}
                                        alt=""
                                        loading="lazy"
                                        width="36"
                                        height="54"
                                    />
                                ) : (
                                    <span className="discussion-movie-poster discussion-movie-no-poster">
                                        Ei julistetta
                                    </span>
                                )}
                                <span className="discussion-movie-title">
                                    {movie.title}
                                    {movie.release_date &&
                                        ` (${movie.release_date.slice(0, 4)})`}
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            </section>
        )
    }
