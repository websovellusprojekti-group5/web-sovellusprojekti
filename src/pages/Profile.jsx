import { useState, useEffect } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { api } from '../api'
import { Link } from 'react-router'
import ProfileHeader from '../components/Profile/ProfileHeader'
import ProfileNav from '../components/Profile/ProfileNav'
import './Profile.css'

export default function Profile() {
    const { user, loading } = useAuth()
    const userId = user?.id

    const [reviews, setReviews] = useState([])
    const [reviewsLoading, setReviewsLoading] = useState(true)
    const [error, setError] = useState('')

  useEffect(() => {
        if (!userId) return

        const controller = new AbortController()

        async function loadReviews() {
            setReviewsLoading(true)
            setError('')
            setReviews([])

            try {
                const data = await api(`/users/${userId}/reviews`, {
                    signal: controller.signal,
                })

                if (!controller.signal.aborted) {
                    setReviews(data.reviews.slice(0, 3))
                }
            } catch (error) {
                if (!controller.signal.aborted) {
                    setError(
                        error.message || 'Arvostelujen haku epäonnistui.'
                    )
                }
            } finally {
                if (!controller.signal.aborted) {
                    setReviewsLoading(false)
                }
            }
        }

        loadReviews()

        return () => controller.abort()
    }, [userId])

if (loading) return <p>Ladataan profiilia…</p>
if (!user) return <p>Kirjaudu sisään nähdäksesi profiilisi</p>

return (
    <div className="profile-page">
        <ProfileHeader user={user} />
        <ProfileNav userId={user.id} />
        <section aria-labelledby="latest-reviews-heading">
                <h2 id="latest-reviews-heading">
                    Viimeisimmät arvostelut
                </h2>

                {reviewsLoading ? (
                    <p>Ladataan arvosteluja…</p>
                ) : error ? (
                    <p role="alert">{error}</p>
                ) : reviews.length === 0 ? (
                    <p>Ei vielä arvosteluja.</p>
                ) : (
                    reviews.map(review => (
                        <article key={review.id}>
                            {review.poster_path && (
                                <img
                                    src={`https://image.tmdb.org/t/p/w185${review.poster_path}`}
                                    alt={`Elokuvan ${review.title} juliste`}
                                    width={92}
                                    loading="lazy"
                                />
                            )}

                            <h3>
                                <Link to={`/movies/${review.tmdb_id}`}>
                                    {review.title}
                                </Link>
                            </h3>

                            <p>Arvosana: {review.rating} / 5</p>

                            {review.comment && <p>{review.comment}</p>}

                            <time dateTime={review.created_at}>
                                {new Date(
                                    review.created_at
                                ).toLocaleDateString('fi-FI')}
                            </time>
                        </article>
                    ))
                )}
            </section>
    </div>
)
}
