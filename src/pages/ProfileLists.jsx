import { Link, useParams } from 'react-router'
import { useEffect, useState } from 'react'
import {useAuth} from '../auth/useAuth'
import {api} from '../api'
import './Profile.css'

export default function ProfileLists() {
const {userId} = useParams()
const {user, loading: authLoading} = useAuth()

const [profile, setProfile] = useState(null)
const [lists, setLists] = useState([])
const [loading, setLoading] = useState(true)
const [error,setError] = useState('')
const [newListName, setNewListName] = useState('')
const [creatingList, setCreatingList] = useState(false)
const [createError, setCreateError] = useState('')
const [deletingListId, setDeletingListId] = useState(null)
const [deleteError, setDeleteError] = useState('')
const [removingMovieKey, setRemovingMovieKey] = useState(null)
const [removeMovieError, setRemoveMovieError] = useState('')
const [sharingListId, setSharingListId] = useState(null)
const [sharingError, setSharingError] = useState('')
const [copiedToken, setCopiedToken] = useState(null)

const targetUserId = userId ?? user?.id
const isOwnProfile = user && String(targetUserId) === String(user.id)

useEffect(() => {
    if (authLoading || !user || !targetUserId) return
    
    const controller = new AbortController()

    async function loadLists() {
        setLoading(true)
        setError('')

        try {
            const data = await api(`/users/${targetUserId}/lists`,
                {signal: controller.signal}
            )
            setProfile(data.profile)
            setLists(data.lists)
        } catch (error) {
            if (controller.signal.aborted) return

            setError(
                error.status === 403
                    ? 'Ei oikeutta tämän käyttäjän listojen katseluun.'
                    : error.status === 401
                        ? 'Kirjaudu sisään nähdäksesi listat.'
                        : error.message
            )
        } finally {
            if (!controller.signal.aborted) {
                setLoading(false)
            }
        }
    }
    loadLists()

    return () => controller.abort()
}, [authLoading,user,targetUserId])

async function handleCreateList(event) {
    event.preventDefault()
    setCreateError('')
    setCreatingList(true)

    try {
        const data = await api('/users/me/lists', {
            method: 'POST',
            body: JSON.stringify({ name: newListName.trim() })
        })
        setLists(currentLists => [
            { ...data.list, movies: [] },
            ...currentLists
        ])
        setNewListName('')
    } catch (error) {
        setCreateError(error.message || 'Listan luominen epäonnistui.')
    } finally {
        setCreatingList(false)
    }
}

async function handleDeleteList(list) {
    if (list.name === 'Suosikit') {
        setDeleteError('Suosikit on erityislista, eikä sitä voi poistaa.')
        return
    }

    if (!window.confirm(`Poistetaanko lista "${list.name}"?`)) return

    setDeleteError('')
    setDeletingListId(list.id)

    try {
        await api(`/users/me/lists/${list.id}`, { method: 'DELETE' })
        setLists(currentLists =>
            currentLists.filter(currentList => currentList.id !== list.id)
        )
    } catch (error) {
        setDeleteError(error.message || 'Listan poistaminen epäonnistui.')
    } finally {
        setDeletingListId(null)
    }
}

async function copyShareUrl(listToken) {
    const shareUrl = `${window.location.origin}/lists/shared/${listToken}`

    setCopiedToken(null)
    setSharingError('')

    try {
        await navigator.clipboard.writeText(shareUrl)
        setCopiedToken(listToken)
    } catch {
        setSharingError(`Kopiointi epäonnistui. Jakolinkki: ${shareUrl}`)
    }
}

async function handleToggleSharing(list) {
    setCopiedToken(null)
    setSharingListId(list.id)
    setSharingError('')

    try {
        const data = await api(`/users/me/lists/${list.id}/share`, {
            method: 'PATCH',
            body: JSON.stringify({ is_public: !list.is_public })
        })

        setLists(currentLists =>
            currentLists.map(currentList =>
                currentList.id === list.id
                    ? { ...currentList, ...data.list }
                    : currentList
            )
        )

    } catch (error) {
        setSharingError(error.message || 'Listan jakamisen muuttaminen epäonnistui.')
    } finally {
        setSharingListId(null)
    }
}

async function handleRemoveMovie(list, movie) {
    const removalKey = `${list.id}:${movie.tmdb_id}`
    setRemovingMovieKey(removalKey)
    setRemoveMovieError('')

    try {
        const result = await api(`/movies/${movie.tmdb_id}/lists/${list.id}`, {
            method: 'DELETE'
        })
        setLists(currentLists =>
            currentLists.map(currentList =>
                currentList.id === list.id
                    ? {
                        ...currentList,
                        movies: currentList.movies.filter(
                            currentMovie => currentMovie.tmdb_id !== movie.tmdb_id
                        )
                    }
                    : currentList
            )
        )
        if (!result.removed) {
            setRemoveMovieError('Elokuva oli jo poistettu listalta.')
        }
    } catch (error) {
        setRemoveMovieError(error.message || 'Elokuvan poistaminen listalta epäonnistui.')
    } finally {
        setRemovingMovieKey(null)
    }
}

if (authLoading) return <p>Ladataan...</p>
if (!user) return <p>Kirjaudu sisään nähdäksesi listat.</p>
if (loading) return <p>Ladataan listoja...</p>
if (error) return <p role="alert">{error}</p>
if (!profile) return <p>Profiilia ei löytynyt.</p>


    return (
        <div className="profile-page">
            <section>
                <h1>Käyttäjän {profile.username} listat</h1>

                {isOwnProfile && (
                    <>
                        <form className="list-create-form" onSubmit={handleCreateList}>
                            <label htmlFor="new-list-name">Uuden listan nimi</label>
                            <div>
                                <input
                                    id="new-list-name"
                                    type="text"
                                    value={newListName}
                                    onChange={event => setNewListName(event.target.value)}
                                    maxLength={100}
                                    required
                                />
                                <button
                                    type="submit"
                                    disabled={creatingList || !newListName.trim()}
                                >
                                    {creatingList ? 'Luodaan…' : 'Luo lista'}
                                </button>
                            </div>
                            {createError && <p role="alert">{createError}</p>}
                        </form>
                        {deleteError && <p role="alert">{deleteError}</p>}
                        {removeMovieError && <p role="alert">{removeMovieError}</p>}
                        {sharingError && <p role="alert">{sharingError}</p>}
                    </>
                )}

                {lists.length === 0 ? (
                    <p>Ei vielä listoja.</p>
                ) : (
                    lists.map(list => (
                        <article key={list.id}>
                            <div className="list-header">
                                <h2>{list.name}</h2>
                                {isOwnProfile && list.name !== 'Suosikit' && (
                                    <div className="list-actions">
                                        {list.is_public ? (
                                            <>
                                                <button
                                                    type="button"
                                                    className="list-share-button"
                                                    onClick={() => copyShareUrl(list.list_token)}
                                                >
                                                    Kopioi linkki
                                                </button>
                                        
                                                <button
                                                    type="button"
                                                    className="list-share-button"
                                                    onClick={() => handleToggleSharing(list)}
                                                    disabled={sharingListId === list.id}
                                                >
                                                    Poista jakaminen
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                type="button"
                                                className="list-share-button"
                                                onClick={() => handleToggleSharing(list)}
                                                disabled={sharingListId === list.id}
                                            >
                                                {sharingListId === list.id
                                                    ? 'Luodaan linkkiä…'
                                                    : 'Jaa lista'}
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            className="list-delete-button"
                                            onClick={() => handleDeleteList(list)}
                                            disabled={deletingListId === list.id}
                                        >
                                            {deletingListId === list.id ? 'Poistetaan…' : 'Poista lista'}
                                        </button>
                                    </div>
                                )}
                            </div>
                            {isOwnProfile &&
                            list.is_public &&
                            copiedToken !== null &&
                            copiedToken === list.list_token && (
                            <p role="status" className="list-copy-message">
                            Linkki kopioitu!
                            </p>
                            )}

                            {list.movies.length === 0 ? (
                                <p>Lista on vielä tyhjä.</p>
                            ) : (
                                <ul className="list-movies">
                                    {list.movies.map(movie => (
                                        <li className="list-movie-item" key={movie.tmdb_id}>
                                            <Link
                                                className="list-movie-link"
                                                to={`/movies/${movie.tmdb_id}`}
                                            >
                                                {movie.poster_path && (
                                                    <img
                                                        className="list-movie-poster"
                                                        src={`https://image.tmdb.org/t/p/w185${movie.poster_path}`}
                                                        alt={`Elokuvan ${movie.title} juliste`}
                                                        width={56}
                                                        height={84}
                                                        loading="lazy"
                                                    />
                                                )}
                                                <span className="list-movie-details">
                                                    <span>{movie.title}</span>
                                                    {movie.release_date && (
                                                        <span>{movie.release_date.slice(0, 4)}</span>
                                                    )}
                                                </span>
                                            </Link>
                                            {isOwnProfile && (
                                                <button
                                                    type="button"
                                                    className="list-movie-remove-button"
                                                    aria-label={`Poista ${movie.title} listalta ${list.name}`}
                                                    title="Poista elokuva listalta"
                                                    onClick={() => handleRemoveMovie(list, movie)}
                                                    disabled={removingMovieKey !== null}
                                                >
                                                    {removingMovieKey === `${list.id}:${movie.tmdb_id}`
                                                        ? '…'
                                                        : '×'}
                                                </button>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </article>
                    ))
                )}
            </section>
        </div>
    )
}