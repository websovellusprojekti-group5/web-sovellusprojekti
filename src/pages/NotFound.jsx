import React from 'react'
import { Link } from 'react-router'
import './NotFound.css'

export default function NotFound() {
  return (
    <section className="not-found-page">
      <div className="not-found-card">
        <h1>404 - Sivua ei löytynyt</h1>
        <Link to ="/">Takaisin etusivulle</Link>
      </div>
    </section>
  )
}
