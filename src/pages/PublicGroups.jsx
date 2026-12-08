import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api'
import './Groups.css'

export default function PublicGroups() {
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    async function fetchGroups() {
      try {
        const data = await api('/groups')
        setGroups(data.groups)
      } catch (error) {
        setError(
          error.status === 401
            ? 'Kirjaudu sisään nähdäksesi ryhmät.'
            : 'Ryhmien hakeminen epäonnistui. Yritä myöhemmin uudelleen.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchGroups()
  }, [])

  const searchTerm = search.trim().toLowerCase()

  const filteredGroups = groups.filter(group =>
    group.name.toLowerCase().includes(searchTerm) ||
    (group.description || '').toLowerCase().includes(searchTerm)
  )

  return (
    <section className="groups-page public-groups-page">
      <h1>Julkiset ryhmät</h1>
      <label htmlFor="group-search">Hae julkisia ryhmiä</label>
      <input
        id="group-search"
        type="search"
        placeholder="Ryhmän nimi tai kuvaus"
        value={search}
        onChange={event => setSearch(event.target.value)}
      />
      {loading && <p role="status">Ladataan ryhmiä…</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && filteredGroups.length === 0 && <p>Ryhmiä ei löytynyt.</p>}
      {filteredGroups.map(group => (
        <article className="group-editor" key={group.id}>
          <h2>
            <Link to={`/groups/${group.id}`}>
              {group.name}
            </Link>
          </h2>
          <p>{group.description}</p>
        </article>
      ))}
    </section>
  )
}
