import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { api } from '../api'

function InviteContent({ token, user }) {
    const [invite, setInvite] = useState(null)
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState('')
    const [error, setError] = useState('')
    const [busy, setBusy] = useState(false)
    const [membership, setMembership] = useState(null)

    useEffect(() => {
        const controller = new AbortController()

        async function loadInvite() {
            try {
                const data = await api(`/group-invites/${token}`, {
                    signal: controller.signal
                })

                if (!controller.signal.aborted) {
                    setInvite(data.invite)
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

        loadInvite()
        return () => controller.abort()
    }, [token])

    async function handleJoin() {
        if (busy) return

        setBusy(true)
        setError('')

        try {
            const data = await api(`/group-invites/${token}/join`, {
                method: 'POST'
            })

            setMembership(data.membership)
        } catch (error) {
            setError(error.message)
        } finally {
            setBusy(false)
        }
    }

    if (loading) {
        return <p role="status">Ladataan kutsua…</p>
    }

    if (loadError) {
        return <p role="alert">{loadError}</p>
    }

    return (
        <section>
            <h1>Kutsu ryhmään: {invite.name}</h1>

            <p>{invite.description || 'Ei kuvausta.'}</p>

            {!user ? (
                <p>
                    <Link
                        to="/login"
                        state={{
                            from: {
                                pathname: `/group-invites/${token}`
                            }
                        }}
                    >
                        Kirjaudu
                    </Link>
                    {' '}lähettääksesi liittymispyynnön.
                </p>
            ) : membership?.request_status === 'accepted' ? (
                <p>
                    Olet jo ryhmän jäsen.{' '}
                    <Link to={`/groups/${membership.group_id}`}>
                        Avaa ryhmä
                    </Link>
                </p>
            ) : membership?.request_status === 'pending' ? (
                <p role="status">
                    Liittymispyyntö lähetetty. Odota omistajan hyväksyntää.
                </p>
            ) : (
                <button
                    type="button"
                    onClick={handleJoin}
                    disabled={busy}
                >
                    {busy
                        ? 'Lähetetään…'
                        : 'Lähetä liittymispyyntö'}
                </button>
            )}

            {error && <p role="alert">{error}</p>}
        </section>
    )
}

export default function GroupInvite() {
    const { token } = useParams()
    const { user, loading } = useAuth()

    if (loading) {
        return <p role="status">Tarkistetaan kirjautumista…</p>
    }

    return (
        <InviteContent
            key={`${token}:${user?.id ?? 'guest'}`}
            token={token}
            user={user}
        />
    )
}