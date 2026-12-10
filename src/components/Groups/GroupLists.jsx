import { useEffect, useState } from 'react'
import { api } from '../../api'
import Moviecard from '../Moviecard/Moviecard'

export default function GroupLists({ groupId, canEdit }) {
    const [lists, setLists] = useState(null)
    const [error, setError] = useState('')
    const [name, setName] = useState('')
    const [saving, setSaving] = useState(false)
    const [createError, setCreateError] = useState('')


    useEffect(() => {
        const controller = new AbortController()

        api(`/groups/${groupId}/lists`, {
            signal: controller.signal
        })
            .then(data => setLists(data.lists))
            .catch(error => {
                if (!controller.signal.aborted) {
                    setError(error.message)
                }
            })

        return () => controller.abort()
    }, [groupId])

    async function handleCreate(event) {
        event.preventDefault()
        if (saving || !name.trim()) return

        setSaving(true)
        setCreateError('')

        try {
            const data = await api(`/groups/${groupId}/lists`, {
                method: 'POST',
                body: JSON.stringify({ name: name.trim() })
            })

            setLists(current => [{ ...data.list, movies: [] }, ...current])
            setName('')
        } catch (error) {
            setCreateError(error.message)
        } finally {
            setSaving(false)
        }
    }

    return (
        <section>
            <h2>Ryhmän listat</h2>

            {canEdit && lists !== null && (
                <form onSubmit={handleCreate}>
                    <label htmlFor="group-list-name">Uuden listan nimi</label>
                    <input
                        id="group-list-name"
                        value={name}
                        onChange={event => setName(event.target.value)}
                        maxLength={100}
                        required
                        disabled={saving}
                    />
                    <button type="submit" disabled={saving || !name.trim()}>
                        {saving ? 'Luodaan…' : 'Luo lista'}
                    </button>
                    {createError && <p role="alert">{createError}</p>}
                </form>
            )}

            {error && <p role="alert">{error}</p>}
            {!error && lists === null && <p>Ladataan listoja…</p>}
            {lists?.length === 0 && <p>Ryhmässä ei ole vielä listoja.</p>}

            {lists?.map(list => (
                <article key={list.id}>
                    <h3>{list.name}</h3>

                    {list.movies.length === 0 && (
                        <p>Listalla ei ole vielä elokuvia.</p>
                    )}

                    <div className="movie-grid">
                        {list.movies.map(movie => (
                            <Moviecard
                                key={movie.tmdb_id}
                                movie={{ ...movie, id: movie.tmdb_id }}
                            />
                        ))}
                    </div>
                </article>
            ))}
        </section>
    )
}