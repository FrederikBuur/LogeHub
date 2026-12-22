/** A person with a key: the passkey. */
export function PasskeyIcon() {
  return (
    <svg className="sign-in-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <circle cx="9.5" cy="6" r="4.6" />
      <path d="M1.6 20.6v-2.4c0-3.6 2.7-6 6.2-6h3.5c1 0 1.9.2 2.7.6.3 1.4 1 2.5 2 3.3v4.5z" />
      <path
        fillRule="evenodd"
        d="M19 6.8a3.9 3.9 0 0 0-1.7 7.4v6.1l1.8 1.8 2.7-2.7-1.6-1.6 1.6-1.6-1.4-1.6A3.9 3.9 0 0 0 19 6.8zm0 1.7a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z"
      />
    </svg>
  )
}

export function MailIcon() {
  return (
    <svg className="sign-in-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M3.5 4.5h17A1.5 1.5 0 0 1 22 6v.6l-10 6.2L2 6.6V6a1.5 1.5 0 0 1 1.5-1.5z" />
      <path d="M2 8.9l10 6.2 10-6.2V18a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 18z" />
    </svg>
  )
}
