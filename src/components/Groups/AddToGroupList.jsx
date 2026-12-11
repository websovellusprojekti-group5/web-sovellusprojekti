import { useEffect, useState } from 'react'
import { api } from '../../api'

export default function AddToGroupList({ movieId }) {
  const [lists, setLists] = useState([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [groups, setGroups] = useState([])
  const [showCreate, setShowCreate] = useState(false)
  const [groupId, setGroupId] = useState('')
  const [name, setName] = useState('')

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
          setGroups(groups)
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

  async function handleCreate(event) {
  event.preventDefault()
  if (saving || !groupId || !name.trim()) return

  setSaving(true)
  setError('')
  setMessage('')
  let listCreated = false

  try {
    const data = await api(`/groups/${groupId}/lists`, {
      method: 'POST',
      body: JSON.stringify({ name: name.trim() })
    })

    listCreated = true

    setLists(current => [{
      ...data.list,
      groupName: groups.find(group => String(group.id) === groupId)?.name
    }, ...current])

    setShowCreate(false)
    setName('')

    await api(`/movies/${movieId}/group-lists/${data.list.id}`, {
      method: 'POST'
    })

    setMessage('Lista luotu ja elokuva lisätty.')
  } catch (error) {
    setError(listCreated
      ? `Lista luotiin, mutta elokuvan lisääminen epäonnistui: ${error.message}`
      : error.message
    )
  } finally {
    setSaving(false)
  }
}

  if (groups.length === 0 && !error) return null

  function handleRemove(listId, movieId) {
  if (saving) return
  setSaving(true)
  setError('')

  api(`/movies/${movieId}/group-lists/${listId}`, { method: 'DELETE' })
    .then(() => api(`/groups/${groupId}/lists`))
    .then(data => setLists(data.lists))
    .catch(error => setError(error.message))
    .finally(() => setSaving(false))
}

  return (
    <section>
      {groups.length > 0 && (
        <>
          <label htmlFor="group-movie-list">Lisää ryhmän listalle</label>
           <div className="movie-list-controls">
          <select
            id="group-movie-list"
            value=""
           disabled={saving || lists.length === 0}
            onChange={event => handleAdd(event.target.value)}
          >
            <option value="">Valitse ryhmän lista</option>
            {lists.map(list => (
              <option key={list.id} value={list.id}>
                {list.groupName} – {list.name}
              </option>
            ))}
          </select>

          <button
            className="movie-list-create-button"
            type="button"
            aria-label="Luo uusi ryhmän lista"
            disabled={saving}
            onClick={() => {
              setGroupId(groups.length === 1 ? String(groups[0].id) : '')
              setShowCreate(true)
              setError('')
              setMessage('')
            }}
            >
              +
            </button>
            </div>
          {showCreate && (
            <form className="movie-list-create-form" onSubmit={handleCreate}>
              {groups.length > 1 && (
                <>  
                <label htmlFor="new-list-group">Ryhmä</label>
                <select
                id="new-list-group"
                value={groupId}
                onChange={event => setGroupId(event.target.value)}
                disabled={saving}
                required
                >
                  <option value="">Valitse ryhmä</option>
                  {groups.map(group => (
                    <option key={group.id} value={String(group.id)}>
                      {group.name}
                    </option>
                  ))}
                </select>
                </>
              )}
<label htmlFor="new-group-list-name">Uuden listan nimi</label>
              <input
                id="new-group-list-name"
                value={name}
                onChange={event => setName(event.target.value)}
                maxLength={100}
                disabled={saving}
                required
              />

              <div>
                <button
                  type="submit"
                  disabled={saving || !groupId || !name.trim()}
                >
                  Luo lista ja lisää elokuva
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setShowCreate(false)
                    setName('')
                  }}
                >
                  Peruuta
                </button>
              </div>
            </form>
          )}
        </>
      )}

      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
    </section>
  )
}