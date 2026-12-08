import {useState} from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../../auth/AuthProvider'

export default function DeleteAccount() {
    const {deleteAccount} = useAuth()
    const navigate = useNavigate()

    const [deleting, setDeleting] = useState(false)
    const [error, setError] = useState('')

    async function handleDelete() {
        if (deleting) return

        const confirmed = window.confirm(
            'Olet poistamassa käyttäjätilisi pysyvästi. ' +
            'Arvostelusi, omat listasi ja viestisi poistetaan. ' +
            'Ryhmien omistajuus siirtyy tarvittaessa toiselle jäsenelle. ' +
            'Ryhmät, joissa olet ainoa jäsen, poistetaan. ' +
            'Oletko varma?'
        )
        if (!confirmed) return
        
        setDeleting(true)
        setError('')
        
        try{
            await deleteAccount()
            navigate('/', {replace: true})
        } catch (error) {
            setError(error.message || 'Tilin poistaminen epäonnistui.')
            setDeleting(false)
        }
    }

  return (
    <div>
        {error && <p role="alert">{error}</p>}
        <button
            type='button'
            onClick={handleDelete}
            disabled={deleting}
            >{deleting ? 'Poistetaan...' : 'Poista käyttäjätili'} 
            </button>

    </div>
  )
}
