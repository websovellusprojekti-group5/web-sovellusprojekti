import { useEffect, useState } from 'react'
import { api } from '../../api'

export default function AddToGroupList({ movieId }) {
  const [lists, setLists] = useState([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadLists() {
      try {
        const { groups } = await api('/groups/mine', {
          signal: controller.signal
        })

        const results = await Promise.all(groups.map(async group => {
          const data = await api(`/groups/${group.id}/lists`, {
            signal: controller.signal
          })

          return data.lists.map(list => ({
            ...list,
            groupName: group.name
          }))
        }))

        if (!controller.signal.aborted) {
          setLists(results.flat())
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error.message)
        }
      }
    }

    loadLists()
    return () => controller.abort()
  }, [])

  async function handleAdd(listId) {
    if (!listId || saving) return

    setSaving(true)
    setError('')
    setMessage('')

    try {
      const result = await api(
        `/movies/${movieId}/group-lists/${listId}`,
        { method: 'POST' }
      )

      setMessage(result.added
        ? 'Elokuva lisättiin ryhmän listalle.'
        : 'Elokuva on jo tällä listalla.'
      )
    } catch (error) {
      setError(error.message)
    } finally {
      setSaving(false)
    }
  }

  if (lists.length === 0 && !error) return null

  return (
    <section>
      {lists.length > 0 && (
        <>
          <label htmlFor="group-movie-list">Lisää ryhmän listalle</label>
          <select
            id="group-movie-list"
            value=""
            disabled={saving}
            onChange={event => handleAdd(event.target.value)}
          >
            <option value="">
              {saving ? 'Lisätään…' : 'Valitse ryhmän lista…'}
            </option>
            {lists.map(list => (
              <option key={list.id} value={list.id}>
                {list.groupName} – {list.name}
              </option>
            ))}
          </select>
        </>
      )}

      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
    </section>
  )
}