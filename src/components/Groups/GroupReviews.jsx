import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../../api'
import './GroupReviews.css'

export default function GroupReviews({ groupId }) {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadReviews() {
      try {
        const data = await api(`/groups/${groupId}/reviews`, {
          signal: controller.signal,
        })

        if (!Array.isArray(data.reviews)) {
          throw new Error('Virheellinen arvosteluvastaus.')
        }

        if (!controller.signal.aborted) {
          setReviews(data.reviews)
        }
      } catch {
        if (!controller.signal.aborted) {
          setError('Jäsenten arvostelujen hakeminen epäonnistui.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadReviews()
    return () => controller.abort()
  }, [groupId])

  return (
    <section className="group-reviews">
      <h2>Jäsenten arvostelut</h2>

      {loading && <p role="status">Ladataan arvosteluja…</p>}
      {error && <p role="alert">{error}</p>}

      {!loading && !error && reviews.length === 0 && (
        <p>Ryhmän jäsenillä ei ole vielä arvosteluja.</p>
      )}

      <ul className="group-review-list">
        {reviews.map(review => (
         <li key={review.id}>
  <article>
    {review.poster_path && (
      <Link
        className="group-review-poster"
        to={`/movies/${review.tmdb_id}`}
      >
        <img
          src={`https://image.tmdb.org/t/p/w185${review.poster_path}`}
          alt={review.title}
          loading="lazy"
        />
      </Link>
    )}

    <div className="group-review-content">
      <h3>
        <Link to={`/movies/${review.tmdb_id}`}>
          {review.title}
        </Link>
      </h3>

      <p>{review.username}</p>

      <p aria-label={`${review.rating} / 5 tähteä`}>
        <span className="group-review-stars" aria-hidden="true">
          {'★'.repeat(review.rating)}
          {'☆'.repeat(5 - review.rating)}
        </span>
      </p>

      <time dateTime={review.created_at}>
        {new Date(review.created_at).toLocaleString('fi-FI')}
      </time>

      {review.comment && (
        <p className="group-review-comment">
          {review.comment}
        </p>
      )}
    </div>
  </article>
</li>
        ))}
      </ul>
    </section>
  )
}