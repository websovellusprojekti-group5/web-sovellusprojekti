import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../../auth/AuthProvider'

export default function ChangePassword() {
    const { changePassword } = useAuth()
    const navigate = useNavigate()

    const [open, setOpen] = useState(false)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    async function handleSubmit(event) {
        event.preventDefault()
        if (saving) return

        const data = new FormData(event.currentTarget)
        const currentPassword = data.get('currentPassword')
        const newPassword = data.get('newPassword')

        setError('')

        if (newPassword !== data.get('confirmation')) {
            setError('Uudet salasanat eivät täsmää.')
            return
        }

        setSaving(true)

        try {
            await changePassword(currentPassword, newPassword)
            navigate('/login', { replace: true })
        } catch (error) {
            setError(error.message)
            setSaving(false)
        }
    }

    if (!open) {
        return (
            <button type="button" onClick={() => setOpen(true)}>
                Vaihda salasana
            </button>
        )
    }

    return (
        <form onSubmit={handleSubmit}>
            <p>Salasanan vaihtaminen kirjaa sinut ulos kaikilta laitteilta.</p>

            <fieldset disabled={saving}>
                <legend>Vaihda salasana</legend>

                <label>
                    Nykyinen salasana
                    <input
                        name="currentPassword"
                        type="password"
                        autoComplete="current-password"
                        required
                    />
                </label>

                <label>
                    Uusi salasana
                    <input
                        name="newPassword"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        maxLength={64}
                        required
                    />
                </label>

                <label>
                    Vahvista uusi salasana
                    <input
                        name="confirmation"
                        type="password"
                        autoComplete="new-password"
                        required
                    />
                </label>

                {error && <p role="alert">{error}</p>}

                <button type="submit">
                    {saving ? 'Tallennetaan...' : 'Tallenna'}
                </button>

                <button
                    type="button"
                    onClick={() => {
                        setOpen(false)
                        setError('')
                    }}
                >
                    Peruuta
                </button>
            </fieldset>
        </form>
    )
}