import { useState, type FormEvent } from 'react'
import type { AuthError, SupabaseClient } from '@supabase/supabase-js'

function translate(error: AuthError): string {
  switch (error.code) {
    case 'invalid_credentials':
      return 'E-Mail oder Passwort ist falsch.'
    case 'email_not_confirmed':
      return 'Bitte bestätige zuerst deine E-Mail-Adresse.'
    case 'user_already_exists':
    case 'email_exists':
      return 'Für diese E-Mail gibt es bereits ein Konto.'
    case 'weak_password':
      return 'Das Passwort ist zu schwach.'
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Zu viele Versuche. Bitte warte einen Moment.'
    default:
      return error.message
  }
}

export default function Auth({ client }: { client: SupabaseClient }) {
  const [signUp, setSignUp] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setInfo('')
    if (signUp) {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin + window.location.pathname },
      })
      if (error) setError(translate(error))
      else if (!data.session) {
        setInfo('Fast geschafft: Bitte bestätige den Link in der E-Mail und melde dich dann an.')
        setSignUp(false)
        setPassword('')
      }
    } else {
      const { error } = await client.auth.signInWithPassword({ email, password })
      if (error) setError(translate(error))
    }
    setBusy(false)
  }

  return (
    <main className="card narrow">
      <h1>{signUp ? 'Konto erstellen' : 'Anmelden'}</h1>
      <form className="stack" onSubmit={submit}>
        <label>
          E-Mail
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Passwort
          <input
            type="password"
            autoComplete={signUp ? 'new-password' : 'current-password'}
            minLength={signUp ? 8 : undefined}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {signUp && <small className="muted">Mindestens 8 Zeichen</small>}
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {info && <p className="info" role="status">{info}</p>}
        <button className="primary" disabled={busy}>
          {busy ? 'Bitte warten …' : signUp ? 'Registrieren' : 'Anmelden'}
        </button>
      </form>
      <button
        className="link"
        onClick={() => {
          setSignUp(!signUp)
          setError('')
          setInfo('')
        }}
      >
        {signUp ? 'Schon ein Konto? Anmelden' : 'Noch kein Konto? Registrieren'}
      </button>
    </main>
  )
}
