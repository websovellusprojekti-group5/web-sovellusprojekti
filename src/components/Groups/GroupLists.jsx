import { useEffect, useState } from 'react'
import { api } from '../../api'
import Moviecard from '../Moviecard/Moviecard'

export default function GroupLists({ groupId, canEdit }) {
    const [lists, setLists] = useState(null)
    const [error, setError] = useState('')
    const [name, setName] = useState('')
    const [saving, setSaving] = useState(false)
    const [createError, setCreateError] = useState('')
    const [selectedList, setSelectedList] = useState('')
    const [message, setMessage] = useState('')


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
        setMessage('')

        try {
            const data = await api(`/groups/${groupId}/lists`, {
                method: 'POST',
                body: JSON.stringify({ name: name.trim() })
            })

            setLists(current => [{ ...data.list, movies: [] }, ...current])
            setName('')
            setSelectedList(String(data.list.id))
            setMessage('Lista luotu.')
        } catch (error) {
            setCreateError(error.message)
        } finally {
            setSaving(false)
        }
    }

    function handleRemove(listId, movieId) {
        if (saving) return
        setSaving(true)
        setError('')

        api(`/movies/${movieId}/group-lists/${listId}`, { method: 'DELETE' })
            .then(() => api(`/groups/${groupId}/lists`))
            .then(data => setLists(data.lists))
            .catch(error => setError(error.message))
            .finally(() => setSaving(false))
    }

    function handleDeleteList() {
        if (saving || !window.confirm('Poistetaanko valittu lista?')) return

        setSaving(true)
        setError('')
        setMessage('')

        api(`/groups/${groupId}/lists/${selectedList}`, { method: 'DELETE' })
            .then(() => {
                setLists(current => current.filter(
                    list => String(list.id) !== selectedList
                ))
                setSelectedList('')
            })
            .catch(error => setError(error.message))
            .finally(() => setSaving(false))
    }

    return (
        <section>
            <div className="list-header">
                <h2>Ryhmän listat</h2>

                {canEdit && selectedList && selectedList !== 'new' && (
                    <button
                        type="button"
                        className="list-delete-button"
                        disabled={saving}
                        onClick={handleDeleteList}
                    >
                        Poista lista
                    </button>
                )}
            </div>

            {lists !== null && (
                <>
                    <label htmlFor="group-list-select">Valitse lista</label>
                    <select
                        id="group-list-select"
                        value={selectedList}
                        disabled={saving}
                        onChange={event => {
                            setSelectedList(event.target.value)
                            setCreateError('')
                            setMessage('')
                        }}
                    >
                        <option value="">Valitse lista…</option>
                        {lists.map(list => (
                            <option key={list.id} value={String(list.id)}>
                                {list.name}
                            </option>
                        ))}
                        {canEdit && <option value="new">+ Luo uusi lista</option>}
                    </select>

                </>
            )}

            {canEdit && selectedList === 'new' && lists !== null && (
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
            {message && <p role="status">{message}</p>}
            {error && <p role="alert">{error}</p>}
            {!error && lists === null && <p>Ladataan listoja…</p>}
            {lists?.length === 0 && <p>Ryhmässä ei ole vielä listoja.</p>}

            {lists?.filter(list => String(list.id) === selectedList).map(list => (
                <article key={list.id}>

                    {list.movies.length === 0 && (
                        <p>Listalla ei ole vielä elokuvia.</p>
                    )}

                    <div className="movie-grid group-list-movies">
                        {list.movies.map(movie => (
                            <div key={movie.tmdb_id}>
                                <Moviecard movie={{ ...movie, id: movie.tmdb_id }} />

                                {canEdit && (
                                    <button
                                        type="button"
                                        className="list-movie-remove-button"
                                        aria-label={`Poista ${movie.title} listalta`}
                                        disabled={saving}
                                        onClick={() => handleRemove(list.id, movie.tmdb_id)}
                                    >
                                        ×
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </article>
            ))}
        </section>
    )
}
