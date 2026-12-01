import { useState } from 'react'
import  { api } from '../../api'

export default function ReviewItem({
    review,
    user,
    onUpdated,
    onDeleted,
}) {
    const [editing, setEditing] = useState(false)
    const [comment, setComment] = useState(review.comment)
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
                body: JSON.stringify({ comment })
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
            <h3>{review.username}</h3>

            <p>
                <span ClassName="review-display-stars" aria-hidden="true">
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
                  setEditing(false)
                  setError('')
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
