import {useEffect, useState} from 'react'
import { Link } from 'react-router'
import {api} from '../api'
import './Groups.css'

export default function PublicGroups() {
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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

  return (
    <section className="groups-page">
      <h1>Julkiset ryhmät</h1>
      {loading && <p role="status">Ladataan ryhmiä…</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && groups.length === 0 && <p>Ryhmiä ei löytynyt.</p>}
      {groups.map(group => (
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
