import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import axios from "axios";
import { useAuth } from '../auth/AuthProvider'
import { api } from '../api'
import './MovieDetails.css'
import MovieReviews from '../components/Reviews/MovieReviews'
import RecommendMovie from '../components/Groups/RecommendMovie'

export default function MovieDetails() {
    const { id } = useParams()
    const { user, loading: authLoading } = useAuth()
    const userId = user?.id

    const [result, setResult] = useState({
        id: null,
        movie: null,
        error: ''
    })
    const [isFavorite, setIsFavorite] = useState(false)
    const [favoriteLoading, setFavoriteLoading] = useState(false)
    const [favoriteSaving, setFavoriteSaving] = useState(false)
    const [favoriteError, setFavoriteError] = useState('')
    const [favoriteMessage, setFavoriteMessage] = useState('')

    useEffect(() => {
        if (authLoading) return
        if (!userId) {
            setIsFavorite(false)
            setFavoriteLoading(false)
            setFavoriteError('')
            return
        }

        const controller = new AbortController()
        setIsFavorite(false)
        setFavoriteError('')
        setFavoriteMessage('')
        setFavoriteLoading(true)

        api(`/movies/${id}/favorite`, { signal: controller.signal })
            .then(data => {
                if (!controller.signal.aborted) {
                    setIsFavorite(data.isFavorite)
                }
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setFavoriteError(error.message || 'Suosikkitilan tarkistaminen epäonnistui.')
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setFavoriteLoading(false)
            })

        return () => controller.abort()
    }, [id, userId, authLoading])

    async function toggleFavorite() {
        setFavoriteSaving(true)
        setFavoriteError('')
        setFavoriteMessage('')

        try {
            if (isFavorite) {
                const result = await api(`/movies/${id}/favorite`, { method: 'DELETE' })
                setIsFavorite(false)
                setFavoriteMessage(
                    result.removed
                        ? 'Elokuva poistettiin suosikeista.'
                        : 'Elokuva ei ollut suosikeissasi.'
                )
            } else {
                const result = await api(`/movies/${id}/favorite`, { method: 'POST' })
                setIsFavorite(true)
                setFavoriteMessage(
                    result.added
                        ? 'Elokuva lisättiin suosikkeihin.'
                        : 'Elokuva on jo suosikeissasi.'
                )
            }
        } catch (error) {
            setFavoriteError(error.message || 'Suosikkien päivittäminen epäonnistui.')
        } finally {
            setFavoriteSaving(false)
        }
    }

    useEffect(() => {
        const controller = new AbortController()

        async function fetchMovie() {
            try {
                const { data } = await axios.get(`/api/tmdb/movie/${id}`, {
                    signal: controller.signal,
                })
                
                if (!data.id || !data.title) {
                    throw new Error('Invalid movie response')
                }

                if (!controller.signal.aborted) {
                    setResult({
                        id,
                        movie: data,
                        error: ''
                    })
            }

            } catch (error) {
                if (!controller.signal.aborted) {
                    setResult({
                        id,
                        movie: null,
                        error: error.response?.status === 404
                            ? 'Elokuvaa ei löytynyt.'
                            : 'Elokuvan hakeminen epäonnistui. Yritä myöhemmin uudelleen.'
            })
                }
            }
        }

        fetchMovie()

        return () => controller.abort()
    }, [id])

    const loading = result.id !== id
    const { movie, error } = result

    return (
        <section className="movie-details" aria-label="Elokuvan tiedot">
            <Link to="/">Takaisin etusivulle</Link>

            {loading ? (
                <p role="status">Ladataan elokuvan tietoja…</p>
            ) : error ? (
                <p role="alert">{error}</p>
            ) : movie && (
                <article className="movie-details-content">
                    {movie.poster_path && (
                        <img
                            src={`https://image.tmdb.org/t/p/w342${movie.poster_path}`}
                            alt={movie.title}
                            width="342"
                            height="513"
                        />  
                    )}

                    <div>
                        <h1>{movie.title}</h1>

                        {!authLoading && (user ? (
                            <div>
                                <button
                                    type="button"
                                    onClick={toggleFavorite}
                                    disabled={favoriteLoading || favoriteSaving}
                                >
                                    {favoriteLoading
                                        ? 'Tarkistetaan suosikkeja…'
                                        : favoriteSaving
                                            ? isFavorite
                                                ? 'Poistetaan…'
                                                : 'Lisätään…'
                                            : isFavorite
                                                ? 'Poista suosikeista'
                                                : 'Lisää suosikkeihin'}
                                </button>
                                {favoriteError && <p role="alert">{favoriteError}</p>}
                                {favoriteMessage && <p role="status">{favoriteMessage}</p>}
                            </div>
                        ) : (
                            <p><Link to="/login">Kirjaudu sisään lisätäksesi suosikkeihin.</Link></p>
                        ))}

                        {movie.tagline && (
                            <p><em>{movie.tagline}</em></p>
                        )}

                        <p>
                            {movie.overview ||
                            'Elokuvan kuvaus ei ole saatavilla suomeksi.'}
                        </p>

                        <dl>
                            <dt>Julkaisupäivä</dt>
                            <dd>{movie.release_date || 'Ei tiedossa'}</dd>

                            <dt>Kesto</dt>
                            <dd>
                                {movie.runtime ? `${movie.runtime} minuuttia` : 'Ei tiedossa'}
                            </dd>

                            <dt>Lajityypit</dt>
                            <dd>
                                {movie.genres?.map((genre) => genre.name).join(', ') || 
                                'Ei tiedossa'}
                            </dd>

                            <dt>TMDB-arvosana</dt>
                            <dd>
                                {movie.vote_count > 0
                                ? `${movie.vote_average.toFixed(1)} / 10 (${movie.vote_count} arviota)`
                                : 'Ei arvioita'}
                            </dd>

                            <dt>Pääosissa</dt>
                            <dd>
                                {movie.credits?.cast?.length > 0 ? (
                                    <ul>
                                        {movie.credits.cast.slice(0, 5).map((actor) => (
                                            <li key={actor.credit_id}>
                                                {actor.name}
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p>Ei tiedossa</p>
                                )}
                            </dd>
                        </dl>
                    </div>
                </article>
            )}
            {!loading && !error && movie && <MovieReviews key={id} movieId={id} />}
            {!loading && !error && movie && !authLoading && user && (
  <RecommendMovie
    key={`${user.id}-${id}`}
    movieId={id}
  />
)}
        </section>
    )
            }
