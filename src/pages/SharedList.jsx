import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { api } from '../api'
import './Profile.css'

export default function SharedList() {
    const { token } = useParams()
    const [list, setList] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    useEffect(() => {
        const controller = new AbortController()

        async function loadSharedList() {
            setLoading(true)
            setError('')

            try {
                const data = await api(`/lists/shared/${encodeURIComponent(token)}`, {
                    signal: controller.signal
                })
                setList(data.list)
            } catch (loadError) {
                if (controller.signal.aborted) return
                setError(
                    loadError.status === 404
                        ? 'Jaettu lista ei ole saatavilla tai linkki on poistettu.'
                        : loadError.message
                )
            } finally {
                if (!controller.signal.aborted) setLoading(false)
            }
        }

        loadSharedList()
        return () => controller.abort()
    }, [token])

    return (
        <div className="profile-page">
            <section>
                {loading ? (
                    <p>Ladataan jaettua listaa...</p>
                ) : error ? (
                    <p role="alert">{error}</p>
                ) : (
                    <>
                        <h1>{list.name}</h1>
                        <p>Listan omistaa {list.username}</p>
                        {list.movies.length === 0 ? (
                            <p>Lista on tyhjä.</p>
                        ) : (
                            <ul>
                                {list.movies.map(movie => (
                                    <li key={movie.tmdb_id}>
                                        <Link to={`/movies/${movie.tmdb_id}`}>
                                            {movie.title}
                                        </Link>
                                        {movie.release_date && (
                                            <span> ({movie.release_date.slice(0, 4)})</span>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </>
                )}
            </section>
        </div>
    )
}
