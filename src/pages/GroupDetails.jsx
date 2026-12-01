import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { api } from '../api'
import './Groups.css'

function GroupContent({ id }) {
    const navigate = useNavigate()
    const [group, setGroup] = useState(null)
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState('')
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')
    const [editing, setEditing] = useState(false)
    const [busy, setBusy] = useState(false)
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')

    useEffect(() => {
        const controller = new AbortController()

        async function loadGroup() {
            try {
                const data = await api(`/groups/${id}`, {
                    signal: controller.signal
                })

                if (!controller.signal.aborted) {
                    setGroup(data.group)
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    setLoadError(error.message)
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }

        loadGroup()
        return () => controller.abort()
    }, [id])

    function startEditing() {
        setName(group.name)
        setDescription(group.description ?? '')
        setError('')
        setNotice('')
        setEditing(true)
    }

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
            const data = await api(`/groups/${id}`, {
                method: 'PATCH',
                body: JSON.stringify({
                    name: name.trim(),
                    description: description.trim()
                })
            })

            setGroup(current => ({ ...current, ...data.group }))
            setEditing(false)
            setNotice('Muutokset tallennettu')

        } catch (error) {
            setError(error.message)
        } finally {
            setBusy(false)
        }
    }

    async function handleDelete() {
        if (busy) return

        const confirmed = window.confirm(
            `Poistetaanko ryhmä "${group.name}"? ` +
            'Myös sen jäsenyydet, keskustelut ja ryhmän listat poistetaan.'
        )

        if (!confirmed) return

        setBusy(true)
        setError('')
        setNotice('')

        try {
            await api(`/groups/${id}`, { method: 'DELETE' })
            navigate('/groups', { replace: true })
        } catch (error) {
            setError(error.message)
        } finally {
            setBusy(false)
        }
    }
    async function handleLeave() {
        if (busy) return

        const confirmed = window.confirm(
            `Haluatko poistua ryhmästä "${group.name}"? ` +
            'Jos olet viimeinen hyväksytty jäsen, ryhmä ja sen sisältö poistetaan.'
        )

        if (!confirmed) return

        setBusy(true)
        setError('')
        setNotice('')

        try {
            await api(`/groups/${id}/membership`, {
                method: 'DELETE',
            })

            navigate('/profile', { replace: true })
        } catch (error) {
            setError(error.message)
        } finally {
            setBusy(false)
        }
    }

    if (loading) {
        return <p role="status">Ladataan ryhmää…</p>
    }

    if (loadError) {
        return <p role="alert">{loadError}</p>
    }

    return (
        <div className="group-layout">
            <aside className="group-members" aria-labelledby="members-heading">
                <h2 id="members-heading">
                    Jäsenet ({group.members.length})
                </h2>

                {group.members.length === 0 ? (
                    <p>Ryhmässä ei ole vielä jäseniä.</p>
                ) : (
                    <ul className="group-members-list">
                        {group.members.map(member => (
                            <li key={member.id}>
                                <span>{member.username}</span>
                                <span>
                                    {member.role === 'owner'
                                        ? 'Omistaja'
                                        : 'Jäsen'}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </aside>

            <article className="group-editor">
                <h1>{group.name}</h1>
                <p>{group.is_public ? 'Julkinen ryhmä' : 'Yksityinen ryhmä'}</p>

                {editing ? (
                    <form onSubmit={handleSave}>
                        <label>
                            Ryhmän nimi
                            <input
                                value={name}
                                onChange={event => setName(event.target.value)}
                                maxLength={50}
                                required
                                disabled={busy}
                            />
                        </label>

                        <label>
                            Kuvaus
                            <textarea
                                value={description}
                                onChange={event =>
                                    setDescription(event.target.value)
                                }
                                rows={4}
                                disabled={busy}
                            />
                        </label>

                        <div className="group-actions">
                            <button type="submit" disabled={busy}>
                                Tallenna
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setEditing(false)
                                    setError('')
                                }}
                                disabled={busy}
                            >
                                Peruuta
                            </button>
                        </div>
                    </form>
                ) : (
                    <>
                        <p className="group-description">
                            {group.description || 'Ei kuvausta.'}
                        </p>

                        {group.can_edit && (
                            <div className="group-actions">
                                <button
                                    type="button"
                                    onClick={startEditing}
                                    disabled={busy}
                                >
                                    Muokkaa
                                </button>
                                <button
                                    type="button"
                                    onClick={handleDelete}
                                    disabled={busy}
                                >
                                    Poista ryhmä
                                </button>
                            </div>
                        )}
                        {group.is_member && (
                            <button
                                type="button"
                                onClick={handleLeave}
                                disabled={busy}
                            >
                                Poistu ryhmästä
                            </button>
                        )}
                    </>
                )}

                {busy && <p role="status">Käsitellään…</p>}
                {error && <p role="alert">{error}</p>}
                {notice && <p role="status">{notice}</p>}
            </article>
        </div>
    )
}

export default function GroupDetails() {
    const { id } = useParams()
    const { user, loading } = useAuth()

    if (loading) {
        return <p role="status">Tarkistetaan kirjautumista…</p>
    }

    return (
        <section className="groups-page group-details-page">
            {!user ? (
                <p>
                    <Link to="/login">Kirjaudu</Link>
                    {' '}nähdäksesi ryhmän.
                </p>
            ) : (
                <>
                    <Link to="/groups">Takaisin omiin ryhmiin</Link>
                    <GroupContent key={`${user.id}-${id}`} id={id} />
                </>
            )}
        </section>
    )
}
