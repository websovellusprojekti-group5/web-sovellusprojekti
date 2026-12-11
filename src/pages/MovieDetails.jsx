import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import axios from "axios";
import { useAuth } from '../auth/useAuth'
import { api } from '../api'
import './MovieDetails.css'
import MovieReviews from '../components/Reviews/MovieReviews'
import RecommendMovie from '../components/Groups/RecommendMovie'
import AddToGroupList from '../components/Groups/AddToGroupList'
import SimilarMovies from '../components/Moviecard/SimilarMovies'

export default function MovieDetails() {
    const { id } = useParams()
    const { user, loading: authLoading } = useAuth()
    const userId = user?.id

    useEffect(() => {
        window.scrollTo(0, 0)
    }, [id])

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
    const [lists, setLists] = useState([])
    const [listsLoading, setListsLoading] = useState(false)
    const [selectedListId, setSelectedListId] = useState('')
    const [savingListId, setSavingListId] = useState(null)
    const [showCreateList, setShowCreateList] = useState(false)
    const [newListName, setNewListName] = useState('')
    const [creatingList, setCreatingList] = useState(false)
    const [listError, setListError] = useState('')
    const [listMessage, setListMessage] = useState('')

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

    useEffect(() => {
        if (authLoading) return
        if (!userId) {
            setLists([])
            setSelectedListId('')
            setListsLoading(false)
            setListError('')
            return
        }

        const controller = new AbortController()
        setLists([])
        setSelectedListId('')
        setListsLoading(true)
        setListError('')
        setListMessage('')

        api(`/users/${userId}/lists`, { signal: controller.signal })
            .then(data => {
                if (controller.signal.aborted) return

                const customLists = data.lists.filter(list => list.name !== 'Suosikit')
                setLists(customLists)
            })
            .catch(error => {
                if (!controller.signal.aborted) {
                    setListError(error.message || 'Listojen hakeminen epäonnistui.')
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) setListsLoading(false)
            })

        return () => controller.abort()
    }, [userId, authLoading])

    async function addToList(list) {
        if (savingListId !== null) return

        setSavingListId(String(list.id))
        setListError('')
        setListMessage('')

        try {
            const result = await api(`/movies/${id}/lists/${list.id}`, {
                method: 'POST'
            })
            setListMessage(
                result.added
                    ? `Elokuva lisättiin listalle "${list.name}".`
                    : `Elokuva on jo listalla "${list.name}".`
            )
        } catch (error) {
            setListError(error.message || 'Elokuvan lisääminen listalle epäonnistui.')
        } finally {
            setSavingListId(null)
            setSelectedListId('')
        }
    }

    async function createListAndAddMovie(event) {
        event.preventDefault()
        if (creatingList || !newListName.trim()) return

        setCreatingList(true)
        setListError('')
        setListMessage('')

        try {
            const data = await api('/users/me/lists', {
                method: 'POST',
                body: JSON.stringify({ name: newListName.trim() })
            })
            const newList = { ...data.list, movies: [] }
            setLists(currentLists => [newList, ...currentLists])
            setNewListName('')
            setShowCreateList(false)

            try {
                const result = await api(`/movies/${id}/lists/${newList.id}`, {
                    method: 'POST'
                })
                setListMessage(
                    result.added
                        ? `Lista "${newList.name}" luotiin ja elokuva lisättiin siihen.`
                        : `Lista "${newList.name}" luotiin, mutta elokuva oli jo sillä.`
                )
            } catch (error) {
                setListError(
                    `Lista "${newList.name}" luotiin, mutta elokuvan lisääminen epäonnistui: ` +
                    (error.message || 'Yritä lisätä elokuva uudelleen listalta.')
                )
            }
        } catch (error) {
            setListError(error.message || 'Listan luominen epäonnistui.')
        } finally {
            setCreatingList(false)
        }
    }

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

                                <div>
                                    {listsLoading ? (
                                        <p role="status">Haetaan listoja…</p>
                                    ) : listError && lists.length === 0 ? (
                                        <p role="alert">{listError}</p>
                                    ) : (
                                        <>
                                            <label htmlFor="movie-list">Lisää elokuva listalle</label>
                                            <div className="movie-list-controls">
                                                <select
                                                    id="movie-list"
                                                    value={selectedListId}
                                                    disabled={
                                                        lists.length === 0 ||
                                                        savingListId !== null ||
                                                        creatingList
                                                    }
                                                    onChange={event => {
                                                        const listId = event.target.value
                                                        setSelectedListId(listId)
                                                        const list = lists.find(
                                                            currentList => String(currentList.id) === listId
                                                        )
                                                        if (list) addToList(list)
                                                    }}
                                                >
                                                    <option value="">
                                                        {lists.length > 0 ? 'Valitse lista…' : 'Ei vielä omia listoja'}
                                                    </option>
                                                    {lists.map(list => (
                                                        <option key={list.id} value={list.id}>
                                                            {list.name}
                                                        </option>
                                                    ))}
                                                </select>
                                                <button
                                                    className="movie-list-create-button"
                                                    type="button"
                                                    aria-label="Luo uusi lista"
                                                    title="Luo uusi lista"
                                                    aria-expanded={showCreateList}
                                                    onClick={() => {
                                                        setShowCreateList(true)
                                                        setListError('')
                                                        setListMessage('')
                                                    }}
                                                    disabled={creatingList}
                                                >
                                                    +
                                                </button>
                                            </div>
                                            {savingListId !== null && <p role="status">Lisätään listalle…</p>}
                                        </>
                                    )}
                                    {showCreateList && (
                                        <form className="movie-list-create-form" onSubmit={createListAndAddMovie}>
                                            <label htmlFor="new-movie-list-name">Uuden listan nimi</label>
                                            <input
                                                id="new-movie-list-name"
                                                value={newListName}
                                                onChange={event => setNewListName(event.target.value)}
                                                maxLength={100}
                                                required
                                            />
                                            <div>
                                                <button
                                                    type="submit"
                                                    disabled={creatingList || !newListName.trim()}
                                                >
                                                    {creatingList
                                                        ? 'Luodaan listaa ja lisätään elokuvaa…'
                                                        : 'Luo lista ja lisää elokuva'}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setShowCreateList(false)
                                                        setNewListName('')
                                                    }}
                                                    disabled={creatingList}
                                                >
                                                    Peruuta
                                                </button>
                                            </div>
                                        </form>
                                    )}
                                    {listError && lists.length > 0 && <p role="alert">{listError}</p>}
                                    {listMessage && <p role="status">{listMessage}</p>}
                                    <AddToGroupList
                                        key={`lists-${user.id}-${id}`}
                                        movieId={id}
                                    />
                                </div>
                            </div>
                        ) : (
                            <p><Link to="/login">Kirjaudu sisään lisätäksesi elokuvia listoille.</Link></p>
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
            {!loading && !error && movie && <SimilarMovies key={`similar-${id}`} movieId={id} />}
            {!loading && !error && movie && <MovieReviews key={`reviews-${id}`} movieId={id} />}
            {!loading && !error && movie && !authLoading && user && (
                <>

                    <RecommendMovie
                        key={`${user.id}-${id}`}
                        movieId={id}
                    />
                </>
            )}
        </section>
    )
}
