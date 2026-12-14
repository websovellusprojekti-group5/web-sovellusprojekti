import { useState } from 'react'
import { api } from '../../api'

export default function GroupInviteLink({ groupId }) {
    const [invite, setInvite] = useState(null)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const [notice, setNotice] = useState('')

    const inviteUrl = invite
        ? `${window.location.origin}/group-invites/${invite.token}`
        : ''

    async function handleGenerate() {
        if (busy) return

        setBusy(true)
        setError('')
        setNotice('')

        try {
            const data = await api(`/groups/${groupId}/invites`, {
                method: 'POST'
            })

            setInvite(data.invite)
        } catch (error) {
            setError(error.message)
        } finally {
            setBusy(false)
        }
    }

    async function handleCopy() {
        setError('')
        setNotice('')

        try {
            await navigator.clipboard.writeText(inviteUrl)
            setNotice('Kutsulinkki kopioitu.')
        } catch {
            setError('Kopiointi epäonnistui. Voit kopioida linkin tekstikentästä.')
        }
    }

    return (
        <section aria-labelledby="group-invite-heading">
            <h2 id="group-invite-heading">Kutsu ryhmään</h2>

            <p>
                Linkin vastaanottaja voi lähettää liittymispyynnön.
                Omistajan täytyy hyväksyä pyyntö.
            </p>

            <button
                type="button"
                onClick={handleGenerate}
                disabled={busy}
            >
                {busy
                    ? 'Luodaan kutsulinkkiä…'
                    : invite
                        ? 'Luo uusi kutsulinkki'
                        : 'Luo kutsulinkki'}
            </button>

            {invite && (
                <div>
                    <label>
                        Kutsulinkki
                        <input
                            type="text"
                            value={inviteUrl}
                            readOnly
                            onFocus={event => event.target.select()}
                        />
                    </label>

                    <button type="button" onClick={handleCopy}>
                        Kopioi linkki
                    </button>

                    <p>
                        Voimassa asti:{' '}
                        {new Date(invite.expires_at).toLocaleString('fi-FI')}
                    </p>
                </div>
            )}

            {error && <p role="alert">{error}</p>}
            {notice && <p role="status">{notice}</p>}
        </section>
    )
}