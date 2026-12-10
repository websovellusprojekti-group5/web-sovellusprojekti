import { useEffect, useState } from "react";
import MovieDiscussionPicker from './MovieDiscussionPicker'
import { api } from '../../api.js'

export default function GroupThreads({ groupId, onSelectThread, canManage = false, onDeleteThread }) {
    const [threads, setThreads] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [creating, setCreating] = useState(false)
    const [deletingId, setDeletingId] = useState(null)

    async function handleDeleteThread(thread) {
        if (deletingId !== null) return

        if (!window.confirm(
            `Poistetaanko keskustelu "${thread.title}" ja kaikki sen viestit?`
        )) return

        setDeletingId(thread.id)
        setError('')

        try {
            await api(`/groups/${groupId}/threads/${thread.id}`, {
                method: 'DELETE'
            })

            setThreads(previous =>
                previous.filter(item => item.id !== thread.id)
            )

            onDeleteThread?.(thread.id)
        } catch (error) {
            setError(error.message)
        } finally {
            setDeletingId(null)
        }
    }

    useEffect(() => {
        const controller = new AbortController()

        async function loadThreads() {
            setLoading(true)
            setError('')
            setThreads([])

            try {
                const data = await api(`/groups/${groupId}/threads`, {
                    signal: controller.signal
                })

                if (!controller.signal.aborted) {
                    setThreads(data.threads)
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    setError(error.message)
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }
        loadThreads()
        return () => controller.abort()
    }, [groupId])

    async function handleMovieSelect(movie) {
        if (creating) return

        setCreating(true)
        setError('')

        try {
            const { thread } = await api(`/groups/${groupId}/threads`, {
                method: 'POST',
                body: JSON.stringify({ tmdbId: movie.id })
            })

            const selected = {
                ...thread,
                tmdb_id: movie.id,
                title: movie.title,
                release_date: movie.release_date,
                poster_path: movie.poster_path
            }

            setThreads(previous => [
                selected,
                ...previous.filter(item => item.id !== selected.id)
            ])

            onSelectThread(selected)
        } catch (error) {
            setError(error.message)
        } finally {
            setCreating(false)
        }
    }
    return (
        <section>
            <h2>Keskustelut</h2>
            <MovieDiscussionPicker
                onSelectMovie={handleMovieSelect}
                disabled={creating}
            />

            {creating && <p role="status">Avataan keskustelua…</p>}

            <button type="button" onClick={() => onSelectThread(null)}>
                Yleinen keskustelu
            </button>
            <h3 className="group-threads-label">Elokuvakohtaiset keskustelut</h3>
            {loading && <p role="status">Ladataan keskusteluja...</p>}
            {error && <p role="alert">{error}</p>}

            {!loading && !error && threads.length === 0 && (
                <p>Ei vielä elokuvakeskusteluja.</p>
            )}
            <ul aria-label="Elokuvakohtaiset keskustelut">
                {threads.map(thread => (
                    <li className="group-thread-row" key={thread.id}>
                        <button
                            className="discussion-movie-result"
                            type="button"
                            onClick={() => onSelectThread(thread)}
                        >
                            {thread.poster_path && (
                                <img
                                    className="discussion-movie-poster"
                                    src={`https://image.tmdb.org/t/p/w185${thread.poster_path}`}
                                    alt=""
                                    loading="lazy"
                                    width="36"
                                    height="54"
                                />
                            )}
                            <span className="discussion-movie-title">
                                {thread.title}
                            </span>
                        </button>
                        {canManage && (
                            <button
                                className="group-thread-delete"
                                type="button"
                                disabled={deletingId !== null}
                                onClick={() => handleDeleteThread(thread)}
                                aria-label={`Poista keskustelu: ${thread.title}`}
                            >
                                {deletingId === thread.id ? 'Poistetaan...' : 'Poista'}
                            </button>
                        )}
                    </li>
                ))}
            </ul>
        </section>
    )
}

