import { useEffect, useState } from "react";
import MovieDiscussionPicker from './MovieDiscussionPicker'
import { api } from '../../api.js'

export default function GroupThreads({ groupId, onSelectThread }) {
    const [threads, setThreads] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [creating, setCreating] = useState(false)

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
                    <li key={thread.id}>
                        <button
                            type="button"
                            onClick={() => onSelectThread(thread)}
                        >
                            {thread.title}
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    )
}

