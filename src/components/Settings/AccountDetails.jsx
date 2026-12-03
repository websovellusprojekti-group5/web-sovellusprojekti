import { useAuth } from '../../auth/AuthProvider'
import ChangeUsername from './ChangeUsername'
import './AccountDetails.css'

export default function AccountDetails() {
    const { user } = useAuth()

    if (!user) return null
    return (
        <section aria-labelledby="account-details-heading">
            <h2 id="account-details-heading">Käyttäjätiedot</h2>

            <dl>
                <dt>Käyttäjänimi</dt>
                <dd className="account-details-username">
                    <span>{user.username}</span>
                    <ChangeUsername />
                </dd>

                <dt>Sähköposti</dt>
                <dd>{user.email}</dd>

                <dt>Jäsenenä alkaen</dt>
                <dd>
                    {user.created_at ? (
                        <time dateTime={user.created_at}>
                            {new Date(user.created_at).toLocaleDateString('fi-FI')}
                        </time>
                    ) : 'Ei tiedossa'}
                </dd>
            </dl>
        </section>
    )
}
