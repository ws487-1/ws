// Search and Settings are placeholders in this mockup.
import React from 'react'
import { useRemote } from '../remote.js'
import { Hints } from '../ui.jsx'

export default function Placeholder({ active, nav, title }) {
  useRemote(active, (k) => k === 'back' && nav.pop())
  return (
    <div className="screen placeholder">
      <div className="kicker">{title}</div>
      <h2>Not part of this mockup</h2>
      <p>{title === 'Search' ? 'Search will take a typed query on a TV keyboard.' : 'Settings will cover display, sources and account.'}</p>
      <Hints items={['Backspace Back']} />
    </div>
  )
}
