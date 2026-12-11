import { useEffect, useState, } from 'react'
import { Link } from 'react-router'
import { api } from '../../api'
import './GroupRecommendations.css'

export default function GroupRecommendations({ groupId, user, isMember, canManage }) {
  const [recommendations, setRecommendations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [deletingId, setDeletingId] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  function canDelete(recommendation) {
    return Boolean(
      user &&
      isMember && (
        canManage || String(user.id) === String(recommendation.user_id)
      )
    )
  }

  async function handleDelete(recommendation) {
    if (loading || deletingId !== null || !canDelete(recommendation)) return

    if (!window.confirm(
      `Poistetaanko elokuvan "${recommendation.title}" suositus?`
    )) return

    setDeletingId(recommendation.id)
    setDeleteError('')

    try {
      await api(
        `/groups/${groupId}/recommendations/${recommendation.id}`,
        { method: 'DELETE' }
      )

      setRecommendations(current =>
        current.filter(item => item.id !== recommendation.id)
      )
    } catch (error) {
      setDeleteError(error.message || 'Suosituksen poistaminen epäonnistui.')
    } finally {
      setDeletingId(null)
    }
  }

  useEffect(() => {
    const controller = new AbortController()

    async function loadRecommendations() {
      setLoading(true)
      setError('')

      try {
        const data = await api(`/groups/${groupId}/recommendations`, {
          signal: controller.signal,
        })

        if (!Array.isArray(data.recommendations)) {
          throw new Error('Virheellinen suositusvastaus.')
        }

        if (!controller.signal.aborted) {
          setRecommendations(data.recommendations)
        }
      } catch {
        if (!controller.signal.aborted) {
          setError('Suositusten hakeminen epäonnistui.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadRecommendations()
    return () => controller.abort()
  }, [groupId, reload])

  return (
    <section className="group-recommendations">
      <h2>Jäsenten suositukset</h2>

      <button
        type="button"
        disabled={loading || deletingId !== null}
        onClick={() => setReload(previous => previous + 1)}
      >
        Päivitä suositukset
      </button>

      {loading && <p role="status">Ladataan suosituksia…</p>}
      {error && <p role="alert">{error}</p>}
      {deleteError && <p role="alert">{deleteError}</p>}

      {!loading && !error && recommendations.length === 0 && (
        <p>Ryhmälle ei ole vielä annettu suosituksia.</p>
      )}

      {!loading && !error && (
        <ul className="group-recommendation-list">
          {recommendations.map(recommendation => (
            <li key={recommendation.id}>
              <article>
                {recommendation.poster_path && (
                  <img
                    src={`https://image.tmdb.org/t/p/w185${recommendation.poster_path}`}
                    alt={`Elokuvan ${recommendation.title} juliste`}
                    width={92}
                    loading="lazy"
                  />
                )}

                <div>
                  <h3>
                    <Link to={`/movies/${recommendation.tmdb_id}`}>
                      {recommendation.title}
                    </Link>
                  </h3>

                  <p>{recommendation.username} suosittelee</p>

                  {recommendation.comment && (
                    <p className="group-recommendation-comment">
                      {recommendation.comment}
                    </p>
                  )}

                  <time dateTime={recommendation.created_at}>
                    {new Date(recommendation.created_at)
                      .toLocaleString('fi-FI')}
                  </time>
                  {canDelete(recommendation) && (
                    <button
                      type="button"
                      className="recommendation-delete"
                      disabled={loading || deletingId !== null}
                      onClick={() => handleDelete(recommendation)}
                    >
                      {deletingId === recommendation.id
                        ? 'Poistetaan…'
                        : 'Poista suositus'}
                    </button>
                  )}
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}