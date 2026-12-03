import AccountDetails from '../components/Settings/AccountDetails'
import ChangePassword from '../components/Settings/ChangePassword'
import DeleteAccount from '../components/Settings/DeleteAccount'
import './Settings.css'
export default function Settings() {
  return (
    <div className="Settings-page">
        <header className="settings-header">
          <h1>Asetukset</h1>
          <p>Hallitse käyttäjätietojasi ja tilisi turvallisuutta.</p>
        </header>
        <div className="settings-card">
          <AccountDetails />
        </div>
        <section className="settings-card" aria-labelledby="security-heading">
          <h2 id="security-heading">Turvallisuus</h2>
          <p className="settings-description">
            Salasanan vaihtaminen kirjaa sinut ulos kaikilta laitteilta.
          </p>
          <ChangePassword />
        </section>
        <section className="settings-card settings-danger" aria-labelledby="delete-heading">
          <h2 id="delete-heading">Tilin poistaminen</h2>
          <p className="settings-description">
            Käyttäjätilin poistaminen on pysyvää. Myös arvostelusi, omat listasi ja viestisi poistetaan.
          </p>
          <DeleteAccount />
        </section>
    </div>
  )
}
