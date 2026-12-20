import { useId, useState } from 'react'
import './PasswordField.css'

// Render a password input with an accessible visibility control.
export default function PasswordField({ label, name, autoComplete, minLength, placeholder }) {
  const [visible, setVisible] = useState(false)
  const inputId = useId()

  // Toggle visibility without changing the input value or submitting the form.
  function toggleVisibility() {
    setVisible(current => !current)
  }

  return <div className="password-field">
    <label htmlFor={inputId}>{label}</label>
    <span className="password-field__control">
      <input id={inputId} name={name} type={visible ? 'text' : 'password'} autoComplete={autoComplete}
        minLength={minLength} placeholder={placeholder} required />
      <button type="button" className="password-field__toggle" onClick={toggleVisibility}
        aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`} aria-pressed={visible}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
          <circle cx="12" cy="12" r="2.5" />
          {visible && <path d="M3 21 21 3" />}
        </svg>
      </button>
    </span>
  </div>
}
