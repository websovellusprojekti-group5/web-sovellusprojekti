import { useState } from 'react'
import  { api } from '../../api'

export default function ReviewItem({
    review,
    user,
    onUpdated,
    onDeleted,
}) {
    const [editing, setEditing] = useState(false)
    const [comment, setComment] = useState(review.comment || '')
    const [rating, setRating] = useState(review.rating)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')

    const isOwner = 
        user && String(user.id) === String(review.user_id)

    async function save(event) {
        event.preventDefault()
        if (busy) return

        setBusy(true)
        setError('')

        try {
            const data = await api(`/movies/reviews/${review.id}`, {
                method: 'PATCH',
                body: JSON.stringify({ comment, rating })
            })

            onUpdated(data.review)
            setEditing(false)
        } catch (error) {
            setError(error.message)
        } finally {
            setBusy(false)
        }
    }
      async function remove() {
    if (busy) return
    if (!window.confirm('Poistetaanko arvostelu ja sen tähdet?')) return

    setBusy(true)
    setError('')

    try {
      await api(`/movies/reviews/${review.id}`, {
        method: 'DELETE',
      })

      onDeleted(review.id)
    } catch (error) {
      setError(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <li>
        <article>
            {review.poster_path && (
  <img
    src={`https://image.tmdb.org/t/p/w185${review.poster_path}`}
    alt={`Elokuvan ${review.title} juliste`}
    width={92}
    loading="lazy"
  />
)}

{review.title && <h2>{review.title}</h2>}
            <h3>{review.username}</h3>

            <p>
                <span className="review-display-stars" aria-hidden="true">
                    {'★'.repeat(review.rating)}
                    {'☆'.repeat(5 - review.rating)}
                </span>
                <span className="review-sr-only">
                    {review.rating} / 5 tähteä
                </span>
            </p>

            <time dateTime={review.created_at}>
          {new Date(review.created_at).toLocaleString('fi-FI')}
        </time>

        {isOwner && editing ? (
          <form className="review-edit-form" onSubmit={save}>
 <fieldset disabled={busy}>
    <legend>Tähtiarvio</legend>

    <div className="review-stars">
      {[1, 2, 3, 4, 5].map(value => (
        <label key={value} className="review-star">
          <input
            type="radio"
            name={`edit-rating-${review.id}`}
            value={value}
            required
            checked={rating === value}
            onChange={() => setRating(value)}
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

    <p>{rating} / 5 tähteä</p>
  </fieldset>

  <label htmlFor={`edit-${review.id}`}>
    Muokkaa kommenttia
  </label>

            <textarea
              id={`edit-${review.id}`}
              value={comment}
              onChange={event => setComment(event.target.value)}
              maxLength={2000}
              rows={4}
              disabled={busy}
            />

            <div className="review-actions">
              <button type="submit" disabled={busy}>
                {busy ? 'Tallennetaan…' : 'Tallenna'}
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setComment(review.comment || '')
                  setRating(review.rating)
                  setError('')
                  setEditing(false)
                }}
              >
                Peruuta
              </button>
            </div>
          </form>
        ) : (
          <>
            {review.comment && (
              <p className="review-comment">{review.comment}</p>
            )}

            {isOwner && (
              <div className="review-actions">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setComment(review.comment || '')
                    setRating(review.rating)
                    setError('')
                    setEditing(true)
                  }}
                >
                  Muokkaa
                </button>

                <button type="button" disabled={busy} onClick={remove}>
                  Poista arvostelu
                </button>
              </div>
            )}
          </>
        )}

        {error && <p role="alert">{error}</p>}
      </article>
    </li>
  )
}
