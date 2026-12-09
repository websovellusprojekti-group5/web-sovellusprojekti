import { useState } from 'react'
import { useAuth } from '../../auth/AuthProvider'

export default function ChangeUsername() {
    const { user, changeUsername } = useAuth()
    const [showForm, setShowForm] = useState(false)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [message, setMessage] = useState('')

    async function handleSubmit(event) {
        event.preventDefault()
        if (saving) return

        const data = new FormData(event.currentTarget)
        setError('')
        setMessage('')
        setSaving(true)

        try {
            await changeUsername(data.get('username'))
            setShowForm(false)
            setMessage('Käyttäjänimi vaihdettu.')
        } catch (error) {
            setError(error.message)
        } finally {
            setSaving(false)
        }
    }

    if (!user) return null

    return (
        <div>
            {showForm ? (
                <form onSubmit={handleSubmit}>
                    <fieldset disabled={saving}>
                        <legend>Vaihda käyttäjänimi</legend>
                        <label>
                            Uusi käyttäjänimi
                            <input
                                name="username"
                                defaultValue={user.username}
                                autoComplete="username"
                                minLength={3}
                                maxLength={50}
                                required
                            />
                        </label>
                        <button type="submit">
                            {saving ? 'Tallennetaan...' : 'Tallenna'}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setShowForm(false)
                                setError('')
                            }}
                        >
                            Peruuta
                        </button>
                    </fieldset>
                </form>
            ) : (
                <button
                    type="button"
                    onClick={() => {
                        setError('')
                        setMessage('')
                        setShowForm(true)
                    }}
                >
                    Vaihda käyttäjänimi
                </button>
            )}
            {error && <p role="alert">{error}</p>}
            {message && <p role="status">{message}</p>}
        </div>
    )
}
