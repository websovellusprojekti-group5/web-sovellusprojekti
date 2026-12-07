import { useParams } from 'react-router'
import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { api } from '../api'
import './Profile.css'
import ReviewItem from '../components/Reviews/ReviewItem'
import '../components/Reviews/MovieReviews.css'

export default function ProfileReviews() {
    const { userId } = useParams()
    const { user, loading: authLoading } = useAuth()

    const [profile, setProfile] = useState(null)
    const [reviews, setReviews] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const targetUserId = userId ?? user?.id

    useEffect(() => {
        if (authLoading || !user || !targetUserId) return

        const controller = new AbortController()

        async function loadReviews() {
            setLoading(true)
            setError('')

            try {
                const data = await api(`/users/${targetUserId}/reviews`, {
                    signal: controller.signal,
                })
                if (controller.signal.aborted) return
                setProfile(data.profile)
                setReviews(data.reviews)
            } catch (error) {
                if (controller.signal.aborted) return

                setError(
                    error.status === 403
                        ? 'Ei oikeutta tämän käyttäjän arvostelujen katseluun.'
                        : error.status === 401
                            ? 'Kirjaudu sisään nähdäksesi arvostelut.'
                            : error.message
                )
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false)
                }
            }
        }
        loadReviews()

        return () => controller.abort()
    }, [authLoading, user, targetUserId])

    function handleUpdated(updatedReview) {
        setReviews(previous  =>
            previous.map(review =>
                review.id === updatedReview.id ?
                    { ...review, ...updatedReview } :
                    review
            )
        )
    }
        
    function handleDeleted(reviewId) {
    setReviews(previous =>
        previous.filter(review => review.id !== reviewId)
    )
}
        

    if (authLoading) return <p>Ladataan...</p>
    if (!user) return <p>Kirjaudu sisään nähdäksesi arvostelut.</p>
    if (loading) return <p>Ladataan arvosteluja...</p>
    if (error) return <p role="alert">{error}</p>
    if (!profile) return <p>Profiilia ei löytynyt.</p>

return (
    <div className="profile-page">
        <section>
            <h1>Käyttäjän {profile.username} arvostelut</h1>

            {reviews.length === 0 ? (
                <p>Ei vielä arvosteluja.</p>
            ) : (
                <ul className="profile-review-list">
                    {reviews.map(review => (
                        <ReviewItem
                            key={review.id}
                            review={{
                                ...review,
                                username: profile.username,
                            }}
                            user={user}
                            onUpdated={handleUpdated}
                            onDeleted={handleDeleted}
                        />
                    ))}
                </ul>
            )}
        </section>
    </div>
)
}