import { Link } from 'react-router'
import './Footer.css'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-content">
        <p>{new Date().getFullYear()} ElokuvaSovellus</p>
        <nav className="site-footer-links" aria-label="Alatunnisteen linkit">
          <a href="#top">Ylös</a>
          <Link to="/">Etusivu</Link>
        </nav>
      </div>
    </footer>
  )
}
