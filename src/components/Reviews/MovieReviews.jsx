import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../../api'
import { useAuth } from '../../auth/AuthProvider'
import ReviewItem from './ReviewItem'
import './MovieReviews.css'

export default function MovieReviews({ movieId }) {
  const { user, loading: authLoading } = useAuth()
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadReviews() {
      try {
        const data = await api(`/movies/${movieId}/reviews`, {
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
          setLoadError('Arvostelujen hakeminen epäonnistui.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadReviews()
    return () => controller.abort()
  }, [movieId])

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving || loading) return

    setError('')
    setSuccess('')

    if (!rating) {
      setError('Valitse tähtiarvio ennen lähettämistä.')
      return
    }

    setSaving(true)

    try {
      const data = await api(`/movies/${movieId}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, comment }),
      })

      setReviews(previous => [data.review, ...previous])
      setRating(0)
      setComment('')
      setSuccess('Arvostelu tallennettiin.')
    } catch (error) {
      if (error.status === 401) {
        setError('Kirjaudu sisään lähettääksesi arvostelun.')
      } else if (error.status === 400) {
        setError(error.message)
      } else {
        setError('Arvostelun tallentaminen epäonnistui. Yritä uudelleen.')
      }
    } finally {
      setSaving(false)
    }
  }

  function handleUpdated(updatedReview) {
    setReviews(previous =>
      previous.map(review =>
        review.id === updatedReview.id ? updatedReview : review
      )
    )
    setSuccess('')
  }

  function handleDeleted(reviewId) {
    setReviews(previous =>
      previous.filter(review => review.id !== reviewId)
    )
    setSuccess('')
  }

  return (
    <section className="movie-reviews" aria-labelledby="reviews-heading">
      <h2 id="reviews-heading">Arvostelut</h2>

      {authLoading ? (
        <p role="status">Tarkistetaan kirjautumista…</p>
      ) : user ? (
        <form className="review-form" onSubmit={handleSubmit}>
          <h3>Kirjoita arvostelu</h3>

          <fieldset disabled={saving || loading}>
            <legend>Tähtiarvio (pakollinen)</legend>

            <div className="review-stars">
              {[1, 2, 3, 4, 5].map(value => (
                <label key={value} className="review-star">
                  <input
                    type="radio"
                    name="rating"
                    value={value}
                    required
                    checked={rating === value}
                    onChange={() => {
                      setRating(value)
                      setError('')
                      setSuccess('')
                    }}
                  />
                  <span
                    className={value <= rating ? 'is-selected' : ''}
                    aria-hidden="true"
                  >
                    ★
                  </span>
                  <span className="review-sr-only">
                    {value} / 5 tähteä
                  </span>
                </label>
              ))}
            </div>

            <p className="review-rating-text">
              {rating ? `${rating} / 5 tähteä` : 'Valitse 1–5 tähteä'}
            </p>

            <label htmlFor="review-comment">
              Arvosteluteksti (vapaaehtoinen)
            </label>

            <textarea
              id="review-comment"
              rows={5}
              maxLength={2000}
              value={comment}
              aria-describedby="review-length"
              onChange={event => {
                setComment(event.target.value)
                setError('')
                setSuccess('')
              }}
            />

            <p id="review-length">{comment.length} / 2000 merkkiä</p>

            <button type="submit">
              {saving ? 'Tallennetaan…' : 'Lähetä arvostelu'}
            </button>
          </fieldset>

          {error && <p role="alert">{error}</p>}
          {success && <p role="status">{success}</p>}
        </form>
      ) : (
        <p>
          <Link to="/login">Kirjaudu sisään</Link>
          {' '}kirjoittaaksesi arvostelun.
        </p>
      )}

      {loading && <p role="status">Ladataan arvosteluja…</p>}
      {loadError && <p role="alert">{loadError}</p>}

      {!loading && !loadError && reviews.length === 0 && (
        <p>Ei vielä arvosteluja.</p>
      )}

      <ul className="review-list">
        {reviews.map(review => (
          <ReviewItem
            key={review.id}
            review={review}
            user={user}
            onUpdated={handleUpdated}
            onDeleted={handleDeleted}
          />
        ))}
      </ul>
    </section>
  )
}