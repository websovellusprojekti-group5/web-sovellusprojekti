import { useEffect, useState } from 'react'
import { api } from '../../api'
import './GroupRecommendations.css'

export default function RecommendMovie({ movieId }) {
  const [groups, setGroups] = useState([])
  const [groupId, setGroupId] = useState('')
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadGroups() {
      try {
        const data = await api('/groups/memberships', {
          signal: controller.signal,
        })

        if (!Array.isArray(data.groups)) {
          throw new Error('Virheellinen ryhmävastaus.')
        }

        if (!controller.signal.aborted) {
          setGroups(data.groups)
        }
      } catch {
        if (!controller.signal.aborted) {
          setLoadError('Ryhmien hakeminen epäonnistui.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadGroups()
    return () => controller.abort()
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving || !groupId) return

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await api(`/groups/${groupId}/recommendations`, {
        method: 'POST',
        body: JSON.stringify({
          tmdb_id: Number(movieId),
          comment,
        }),
      })

      setComment('')
      setSuccess('Suositus lisättiin ryhmälle.')
    } catch (error) {
      setError(
        error.status === 401
          ? 'Kirjaudu uudelleen sisään.'
          : error.status === 400 ||
            error.status === 403 ||
            error.status === 404 ||
            error.status === 409 ||
            error.status === 422
            ? error.message
            : 'Suosituksen tallentaminen epäonnistui.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="group-recommendations">
      <h2>Suosittele ryhmälle</h2>

      {loading ? (
        <p role="status">Ladataan ryhmiä…</p>
      ) : loadError ? (
        <p role="alert">{loadError}</p>
      ) : groups.length === 0 ? (
        <p>Liity ensin ryhmään tai luo oma ryhmä.</p>
      ) : (
        <form className="recommend-movie-form" onSubmit={handleSubmit}>
          <fieldset disabled={saving}>
            <legend>Elokuvasuositus</legend>

            <label htmlFor="recommend-group">Ryhmä</label>
            <select
              id="recommend-group"
              value={groupId}
              required
              onChange={event => {
                setGroupId(event.target.value)
                setError('')
                setSuccess('')
              }}
            >
              <option value="">Valitse ryhmä</option>

              {groups.map(group => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>

            <label htmlFor="recommend-comment">
              Perustelu (vapaaehtoinen)
            </label>
            <textarea
              id="recommend-comment"
              rows={4}
              maxLength={2000}
              value={comment}
              onChange={event => {
                setComment(event.target.value)
                setError('')
                setSuccess('')
              }}
            />

            <p>
              Suositus näkyy valitun ryhmän katseluoikeuksien mukaisesti.
            </p>

            <button type="submit">
              {saving ? 'Tallennetaan…' : 'Suosittele elokuvaa'}
            </button>
          </fieldset>

          {error && <p role="alert">{error}</p>}
          {success && <p role="status">{success}</p>}
        </form>
      )}
    </section>
  )
}