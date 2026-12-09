import { Link } from 'react-router'
import Navbar from '../Navbar/Navbar'
import './Header.css'

export default function Header() {
  return (
    <header className="site-header">
      <a className="skip-link" href="#main-content">Siirry sisältöön</a>
      <div className="site-header-content">
        <Link className="site-brand" to="/">ElokuvaSovellus</Link>
      </div>
      <Navbar />
    </header>
  )
}
