import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { api } from '../api'
import './Groups.css'

function GroupEditor({ group, onSaved, onDeleted}) {
    const [name, setName] = useState(group.name)
    const [description, setDescription] = useState(group.description)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')

    async function handleSave(event) {
        event.preventDefault()
        if (busy) return

        setError('')
        setNotice('')

        if (!name.trim() || name.trim().length > 50) {
            setError('Ryhmän nimen tulee olla 1–50 merkkiä.')
            return
        }

        setBusy(true)

        try {
            const data = await api(`/groups/${group.id}`, {
                method: 'PATCH',
                body: JSON.stringify({
                    name: name.trim(),
                    description: description.trim()
                })
            })

            setName(data.group.name)
            setDescription(data.group.description ?? '')
            onSaved(data.group)
            setNotice('Muutokset tallennettu.')
        } catch(error) {
            setError(error.message)
        } finally {
            setBusy(false)
        }
    }

    async function handleDelete() {
        if (busy) return

        const confirmed = window.confirm(
            `Poistetaanko ryhmä "${group.name}"?` +
            'Myös ryhmän keskustelut ja listat poistetaan'
        )

        if (!confirmed) return

        setBusy(true)
        setError('')
        setNotice('')

        try {
            await api(`/groups/${group.id}`, {
                method: 'DELETE'
            })

            onDeleted(group.id)
        } catch (error) {
            setError(error.message)
        } finally {
            setBusy(false)
        }
    }

    return (
        <article className="group-editor">
            <h2>{group.name}</h2>
            <p>{group.is_public ? 'Julkinen' : 'Yksityinen'}</p>

            <form onSubmit={handleSave}>
                <label>
                    Ryhmän nimi
                    <input 
                        value={name}
                        onChange={event => setName(event.target.value)}
                        maxLength={50}
                        required
                        disabled={busy}/>
                </label>

                <label>
                    Kuvaus
                    <textarea
                        value={description}
                        onChange={event =>
                            setDescription(event.target.value)
                        }
                        rows={4}
                        disabled={busy}/>
                </label>

                <div className="group-actions">
                    <button type="submit" disabled={busy}>
                        Tallenna
                    </button>
                    <button
                        type="button"
                        onClick={handleDelete}
                        disabled={busy}>
                            Poista ryhmä
                        </button>
                </div>
            </form>

            {busy && <p role="status">Käsitellään…</p>}
            {error && <p role="alert">{error}</p>}
            {notice && <p role="status">{notice}</p>}
        </article>
    )
}

export default function Groups() {
    const { user, loading } = useAuth()

    if (loading) {
        return <p role="status">Tarkistetaan kirjautumista…</p>
    }

    return (
        <section className="groups-page">
            <h1>Omat ryhmät</h1>

            {user ? (
                <>
                    <Link to="/groups/new">Luo uusi ryhmä</Link>
                    <OwnedGroups key={user.id} />
                </>
            ) : (
                <p>
                    <Link to="/login">Kirjaudu</Link>
                    {' '}nähdäksesi ryhmäsi.
                </p>
            )}
        </section>
    )
}
