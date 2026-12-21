import { useId, useState } from 'react'

// Render a password input with an accessible visibility control.
export default function PasswordField({ label, name, autoComplete, minLength, placeholder }) {
  const [visible, setVisible] = useState(false)
  const inputId = useId()

  // Toggle visibility without changing the input value or submitting the form.
  function toggleVisibility() {
    setVisible(current => !current)
  }

  return <div className="password-field mb-4 grid gap-[.3rem]">
    <label htmlFor={inputId}>{label}</label>
    <span className="relative block">
      <input id={inputId} name={name} type={visible ? 'text' : 'password'} autoComplete={autoComplete}
        minLength={minLength} placeholder={placeholder} required className="pe-[3.25rem]" />
      <button type="button" className="password-field__toggle absolute inset-y-[2px] end-[2px] min-h-10 w-[42px] rounded-[calc(var(--control-radius)-2px)] border-0 bg-transparent p-0 text-[var(--muted)] shadow-none hover:bg-[var(--sand)] hover:text-[var(--wine)] focus-visible:outline-offset-[-2px] aria-pressed:bg-[var(--sand)] aria-pressed:text-[var(--wine)]" onClick={toggleVisibility}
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
