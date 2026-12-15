import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { api } from '../api'
import './Groups.css'
import GroupChat from '../components/Groupchat/GroupChat'
import GroupReviews from '../components/Groups/GroupReviews'
import GroupThreads from '../components/Groupchat/GroupThreads'
import GroupRecommendations from '../components/Groups/GroupRecommendations'
import GroupLists from '../components/Groups/GroupLists'
import GroupEditForm from '../components/Groups/GroupEditForm'
import GroupJoinRequests from '../components/Groups/GroupJoinRequests'
import GroupMembers from '../components/Groups/GroupMembers'
import GroupNavigation from '../components/Groups/GroupNavigation'
import GroupInviteLink from '../components/Groups/GroupInviteLink'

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
    const { user } = useAuth()
    const [joinRequested, setJoinRequested] = useState(false)
    const [joinRequests, setJoinRequests] = useState([])
    const [requestsError, setRequestsError] = useState('')
    const [activeView, setActiveView] = useState('details')
    const [selectedThread, setSelectedThread] = useState(null)

    function changeView(view) {
        setEditing(false)
        setError('')
        setActiveView(view)
    }

    useEffect(() => {
        const controller = new AbortController()

        async function loadGroup() {
            try {
                const data = await api(`/groups/${id}`, {
                    signal: controller.signal
                })

                if (!controller.signal.aborted) {
                    setGroup(data.group)
                    setJoinRequested(data.group.membership_status === 'pending')
                    if (data.group.can_edit) {
                        try {
                            const requestsData = await api(`/groups/${id}/join-requests`, {
                                signal: controller.signal
                            })

                            if (!controller.signal.aborted) {
                                setJoinRequests(requestsData.joinRequests)
                            }
                        } catch {
                            if (!controller.signal.aborted) {
                                setRequestsError('Liittymispyyntöjen hakeminen epäonnistui.')
                            }
                        }
                    }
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

    async function handleJoinRequest() {
        if (busy) return

        setBusy(true)
        setError('')
        setNotice('')

        try {
            await api(`/groups/${id}/join`, { method: 'POST' })
            setJoinRequested(true)
            setNotice('Liittymispyyntö lähetetty')
        } catch (error) {
            setError(error.message)
        } finally {
            setBusy(false)
        }
    }

    async function handleCancelJoinRequest() {
        if (busy) return

        setBusy(true)
        setError('')
        setNotice('')

        try {
            await api(`/groups/${id}/join`, { method: 'DELETE' })
            setJoinRequested(false)
            setNotice('Liittymispyyntö peruutettu.')
        } catch (error) {
            setError(error.message)
        } finally {
            setBusy(false)
        }
    }

    async function handleJoinDecision(requester, status) {
        if (busy) return

        setBusy(true)
        setError('')
        setNotice('')

        try {
            await api(`/groups/${id}/join-requests/${requester.id}`, {
                method: 'PATCH',
                body: JSON.stringify({ status })
            })

            setJoinRequests(previous =>
                previous.filter(request => request.id !== requester.id)
            )

            if (status === 'accepted') {
                setGroup(current => ({
                    ...current,
                    members: [
                        ...current.members,
                        {
                            id: requester.id,
                            username: requester.username,
                            role: 'member'
                        }
                    ]
                }))
            }

            setNotice(
                status === 'accepted'
                    ? 'Liittymispyyntö hyväksytty.'
                    : 'Liittymispyyntö hylätty.'
            )
        } catch (error) {
            setError(error.message)
        } finally {
            setBusy(false)
        }
    }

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

            navigate('/groups', { replace: true })
        } catch (error) {
            setError(error.message)
        } finally {
            setBusy(false)
        }
    }

    async function handleRemoveMember(member) {
        if (busy) return
        const confirmed = window.confirm(
            `Haluatko poistaa käyttäjän ${member.username} ryhmästä?`
        )

        if (!confirmed) return

        setBusy(true)
        setError('')
        setNotice('')

        try {
            await api(`/groups/${id}/members/${member.id}`, {
                method: 'DELETE'
            })

            setGroup(current => ({
                ...current,
                members: current.members.filter(
                    currentMember => currentMember.id !== member.id
                )
            }))

            setNotice(`Käyttäjä ${member.username} poistettiin ryhmästä.`)
        } catch (error) {
            setError(error.message)
        } finally {
            setBusy(false)
        }
    }

    async function handlePromoteMember(member) {
        if (busy) return

        const confirmed = window.confirm(
            `Haluatko antaa käyttäjälle ${member.username} omistajaoikeudet?`
        )

        if (!confirmed) return

        setBusy(true)
        setError('')
        setNotice('')

        try {
            await api(`/groups/${id}/members/${member.id}/role`, {
                method: 'PATCH'
            })

            setGroup(current => ({
                ...current,
                members: current.members.map(currentMember =>
                    currentMember.id === member.id
                        ? { ...currentMember, role: 'owner' }
                        : currentMember
                )
            }))

            setNotice(
                `Käyttäjälle ${member.username} annettiin omistajaoikeudet.`
            )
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
            <GroupMembers
                members={group.members}
                canManage={group.can_edit}
                onPromote={handlePromoteMember}
                onRemove={handleRemoveMember}
                busy={busy}
            />

            <article className="group-editor">
                <GroupNavigation
                    group={group}
                    activeView={activeView}
                    editing={editing}
                    busy={busy}
                    onChangeView={changeView}
                    onEdit={() => {
                        setActiveView('details')
                        startEditing()
                    }}
                    onDelete={handleDelete}
                    onLeave={handleLeave}
                />
                <h1>{group.name}</h1>
                <div hidden={activeView !== 'details'}>
                    <p>{group.is_public ? 'Julkinen ryhmä' : 'Yksityinen ryhmä'}</p>
                    {group.is_public &&
                        !group.members.some(member => member.id === user.id) && (
                            <div className="group-actions">
                                <button
                                    type="button"
                                    onClick={handleJoinRequest}
                                    disabled={busy || joinRequested}
                                >
                                    {joinRequested
                                        ? 'Pyyntö lähetetty'
                                        : 'Lähetä liittymispyyntö'}
                                </button>

                                {joinRequested && (
                                    <button
                                        type="button"
                                        onClick={handleCancelJoinRequest}
                                        disabled={busy}
                                    >
                                        Peruuta liittymispyyntö
                                    </button>
                                )}

                            </div>
                        )}

                    {editing ? (
                        <GroupEditForm
                            name={name}
                            description={description}
                            onNameChange={setName}
                            onDescriptionChange={setDescription}
                            onSave={handleSave}
                            onCancel={() => {
                                setEditing(false)
                                setError('')
                            }}
                            busy={busy}
                        />
                    ) : (
                        <p className="group-description">
                            {group.description || 'Ei kuvausta.'}
                        </p>
                    )}

                    {busy && <p role="status">Käsitellään…</p>}
                    {error && <p role="alert">{error}</p>}
                    {notice && <p role="status">{notice}</p>}

                    {group.can_edit && (
                        <GroupJoinRequests
                            requests={joinRequests}
                            error={requestsError}
                            busy={busy}
                            onDecision={handleJoinDecision}
                        />
                    )}

                    {group.can_edit && !group.is_public && (
                        <GroupInviteLink key={id} groupId={id} />
                    )}

                </div>
                {activeView === 'lists' && group.is_member && (
                    <GroupLists key={id} groupId={id} canEdit={group.can_edit} />
                )}
                {activeView === 'reviews' && (

                    <GroupReviews key={id} groupId={id} />
                )}

                {activeView === 'recommendations' && (
                    <GroupRecommendations key={id}
                        groupId={id}
                        user={user}
                        isMember={group.is_member}
                        canManage={group.can_edit} />
                )}

                {
                    activeView === 'chat' &&
                    group.membership_status === 'accepted' && (
                        <div>
                            <GroupThreads
                                groupId={id}
                                onSelectThread={setSelectedThread}
                                canManage={group.can_edit}
                                onDeleteThread={(threadId) => {
                                    setSelectedThread(current =>
                                        current?.id === threadId ? null : current
                                    )
                                }}
                            />

                            <GroupChat
                                key={`${id}:${selectedThread?.id ?? 'general'}`}
                                groupId={id}
                                threadId={selectedThread?.id ?? null}
                                title={selectedThread?.title ?? 'Yleinen keskustelu'}
                            />
                        </div>
                    )
                }

            </article >
        </div >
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
