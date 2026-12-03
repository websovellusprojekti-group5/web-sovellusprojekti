import { Link, useParams } from 'react-router'
import { useEffect, useState } from 'react'
import {useAuth} from '../auth/AuthProvider'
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
                )}

                {lists.length === 0 ? (
                    <p>Ei vielä listoja.</p>
                ) : (
                    lists.map(list => (
                        <article key={list.id}>
                            <h2>{list.name}</h2>
                            {list.movies.length === 0 ? (
                                <p>Lista on vielä tyhjä.</p>
                            ) : (
                                <ul>
                                    {list.movies.map(movie => (
                                        <li key={movie.tmdb_id}>
                                            <Link to={`/movies/${movie.tmdb_id}`}>
                                                {movie.title}
                                            </Link>
                                            {movie.release_date && (
                                                <span> ({movie.release_date.slice(0, 4)})</span>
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