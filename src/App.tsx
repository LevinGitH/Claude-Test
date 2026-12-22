import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import Auth from './Auth'
import Todos from './Todos'

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!supabase) return
    // Liefert beim Start sofort INITIAL_SESSION, danach jede An-/Abmeldung.
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
      setLoading(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (!supabase) {
    return (
      <main className="card narrow">
        <h1>Supabase einrichten</h1>
        <p>
          Kopiere <code>.env.example</code> nach <code>.env</code>, trage URL und Publishable Key deines
          Supabase-Projekts ein und starte den Server neu.
        </p>
      </main>
    )
  }
  if (loading) return <p className="center muted">Wird geladen …</p>
  if (!session) return <Auth client={supabase} />
  // key: beim Benutzerwechsel wird der gesamte Zustand verworfen.
  return <Todos key={session.user.id} client={supabase} email={session.user.email ?? ''} />
}
