import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { api } from '../api'
import './Groups.css'

function OwnedGroups() {
    const [groups, setGroups] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const controller = new AbortController()

        async function loadGroups() {
            try {
                const data = await api('/groups/memberships', {
                    signal: controller.signal
                })

                if (!controller.signal.aborted) {
                    setGroups(data.groups)
                }
            } catch (error) {
                if (!controller.signal.aborted)
                    setError(error.message)
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }


        }

        loadGroups()
        return () => controller.abort()
    }, [])

    return (
        <>
            {loading && <p role="status">Ladataan ryhmiä...</p>}
            {error && <p role="alert">{error}</p>}

            {!loading && !error && groups.length === 0 && (
                <p>Et ole vielä missään ryhmässä</p>
            )}

            {groups.map(group => (
                <article className="group-editor" key={group.id}>
                    <h2>
                        <Link to={`/groups/${group.id}`}>
                            {group.name}
                        </Link>
                    </h2>
                    <p>{group.description || 'Ei kuvausta.'}</p>
                    <p>{group.is_public ? 'Julkinen' : 'Yksityinen'}</p>
                </article>
            ))}
        </>
    )
}





export default function Groups() {
    const { user, loading } = useAuth()

    if (loading) {
        return <p role="status">Tarkistetaan kirjautumista…</p>
    }

    return (
        <section className="groups-page owned-groups-page">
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
