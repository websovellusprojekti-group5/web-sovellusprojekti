import { useEffect, useState } from 'react'
import { api } from '../../api'
import './GroupChat.css'
import { useAuth } from '../../auth/AuthProvider'

function mergeMessages(current, incoming) {
    const uniqueMessages = new Map(
        [...current, ...incoming].map(message => [message.id, message])
    )

    return [...uniqueMessages.values()].sort((a, b) => a.id - b.id)
}

export default function GroupChat({ groupId, threadId = null, title = 'Yleinen keskustelu' }) {
    const [messages, setMessages] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [messageText, setMessageText] = useState('')
    const [sending, setSending] = useState(false)
    const [sendError, setSendError] = useState('')
    const { user } = useAuth()

    useEffect(() => {
        if (loading) return

        const list = document.querySelector('.chat-messages')

        if (list) {
            list.scrollTop = list.scrollHeight
        }
    }, [loading, messages.length])

    useEffect(() => {
        const controller = new AbortController()
        let timer
        let lastMessageId = 0
        let autoRefresh = true

        setLoading(true)
        setError('')
        setMessages([])

        async function loadMessages() {
            try {
                const params = new URLSearchParams({
                    lastMessageId: String(lastMessageId)
                })
                if (threadId !== null) {
                    params.set('threadId', String(threadId))
                }
                const data = await api(
                    `/groups/${groupId}/messages?${params}`,
                    { signal: controller.signal }
                )

                if (controller.signal.aborted) return

                setMessages(previous =>
                    mergeMessages(previous, data.messages)
                )

                lastMessageId = data.messages.reduce(
                    (latest, message) => Math.max(latest, message.id),
                    lastMessageId
                )

                setError('')
            } catch (error) {
                if (controller.signal.aborted) return

                setError(error.message)

                if (error.status === 401 || error.status === 403) {
                    autoRefresh = false
                    setMessages([])
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)

                    if (autoRefresh) {
                        timer = setTimeout(loadMessages, 3000)
                    }
                }
            }
        }

        loadMessages()

        return () => {
            controller.abort()
            clearTimeout(timer)
        }
    }, [groupId, threadId])

    async function handleSend(event) {
        event.preventDefault()
        if (sending || !messageText.trim()) {
            return
        }

        setSending(true)
        setSendError('')

        try {
            const data = await api(`/groups/${groupId}/messages`, {
                method: 'POST',
                body: JSON.stringify({ message: messageText.trim(), threadId })
            })
            setMessages(previous => mergeMessages(previous, [data.message]))
            setMessageText('')
        } catch (error) {
            setSendError(error.message)
        } finally {
            setSending(false)
        }
    }

    return (
        <section className="group-chat">
            <h2>{title}</h2>

            {loading && <p role="status">Ladataan viestejä...</p>}
            {error && <p role="alert">{error}</p>}

            {!loading && !error && messages.length === 0 && (
                <p>Ei viestejä</p>
            )}

            <ul className="chat-messages">
                {messages.map(message => (
                    <li
                        key={message.id}
                        className={
                            message.user_id === user.id
                                ? 'chat-message chat-message-own'
                                : 'chat-message'
                        }
                    >
                        <div className="chat-message-header">
                            <strong>
                                {message.user_id === user.id ? 'Sinä' : message.username}
                            </strong>

                            <time dateTime={message.sent_time}>
                                {new Date(message.sent_time).toLocaleTimeString('fi-FI', {
                                    day: 'numeric',
                                    month: 'numeric',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                })}
                            </time>
                        </div>

                        <p>{message.message}</p>
                    </li>
                ))}
            </ul>
            {!loading && !error && (
                <form className="chat-compose" onSubmit={handleSend}>
                    <label htmlFor="chat-message">Viesti</label>

                    <textarea
                        id="chat-message"
                        value={messageText}
                        onChange={event => setMessageText(event.target.value)}
                        placeholder="Kirjoita viesti…"
                        maxLength={5000}
                        disabled={sending}
                        rows={2}
                    />

                    <button
                        type="submit"
                        disabled={sending || !messageText.trim()}
                    >
                        {sending ? 'Lähetetään…' : 'Lähetä'}
                    </button>

                    {sendError && <p role="alert">{sendError}</p>}
                </form>
            )}
        </section>
    )
}