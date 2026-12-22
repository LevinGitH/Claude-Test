import { useEffect, useState, type FormEvent } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Priority, Todo } from './supabase'

type Filter = 'all' | 'open' | 'done'
type Draft = Pick<Todo, 'title' | 'priority' | 'due_date'>

const FILTERS: Record<Filter, string> = { all: 'Alle', open: 'Offen', done: 'Erledigt' }
const PRIORITIES: Record<Priority, string> = { 1: 'Hoch', 2: 'Mittel', 3: 'Niedrig' }
const EMPTY: Draft = { title: '', priority: 2, due_date: null }

/** Heutiges Datum in lokaler Zeit als JJJJ-MM-TT. */
function today(): string {
  const d = new Date()
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
}

function formatDate(iso: string): string {
  return iso.split('-').reverse().join('.')
}

/** Offene zuerst, dann Fälligkeit, Priorität, neueste. */
function compare(a: Todo, b: Todo): number {
  return (
    Number(a.done) - Number(b.done) ||
    (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999') ||
    a.priority - b.priority ||
    b.created_at.localeCompare(a.created_at)
  )
}

function TodoForm(props: {
  initial: Draft
  submitLabel: string
  onSubmit: (draft: Draft) => Promise<boolean>
  onCancel?: () => void
}) {
  const [draft, setDraft] = useState(props.initial)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const title = draft.title.trim()
    if (!title) return
    setBusy(true)
    const ok = await props.onSubmit({ ...draft, title })
    setBusy(false)
    if (ok) setDraft(EMPTY)
  }

  return (
    <form className="todo-form" onSubmit={submit}>
      <input
        className="grow"
        aria-label="Titel"
        placeholder="Was ist zu tun?"
        maxLength={200}
        required
        autoFocus
        value={draft.title}
        onChange={(e) => setDraft({ ...draft, title: e.target.value })}
      />
      <input
        type="date"
        aria-label="Fällig am"
        value={draft.due_date ?? ''}
        onChange={(e) => setDraft({ ...draft, due_date: e.target.value || null })}
      />
      <select
        aria-label="Priorität"
        value={draft.priority}
        onChange={(e) => setDraft({ ...draft, priority: Number(e.target.value) as Priority })}
      >
        {([1, 2, 3] as const).map((p) => (
          <option key={p} value={p}>{PRIORITIES[p]}</option>
        ))}
      </select>
      <button className="primary" disabled={busy}>{props.submitLabel}</button>
      {props.onCancel && <button type="button" onClick={props.onCancel}>Abbrechen</button>}
    </form>
  )
}

export default function Todos({ client, email }: { client: SupabaseClient; email: string }) {
  const [todos, setTodos] = useState<Todo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [editing, setEditing] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    client
      .from('todos')
      .select('id, title, done, priority, due_date, created_at')
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active) return
        if (error) setError(`Todos konnten nicht geladen werden: ${error.message}`)
        else setTodos(data as Todo[])
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [client])

  // user_id setzt die Datenbank selbst (default auth.uid()).
  async function add(draft: Draft): Promise<boolean> {
    setError('')
    const { data, error } = await client
      .from('todos')
      .insert(draft)
      .select('id, title, done, priority, due_date, created_at')
      .single()
    if (error) {
      setError(`Speichern fehlgeschlagen: ${error.message}`)
      return false
    }
    setTodos((list) => [data as Todo, ...list])
    return true
  }

  async function update(id: string, changes: Partial<Draft & { done: boolean }>): Promise<boolean> {
    setError('')
    const { data, error } = await client
      .from('todos')
      .update(changes)
      .eq('id', id)
      .select('id, title, done, priority, due_date, created_at')
      .single()
    if (error) {
      setError(`Ändern fehlgeschlagen: ${error.message}`)
      return false
    }
    setTodos((list) => list.map((t) => (t.id === id ? (data as Todo) : t)))
    return true
  }

  async function remove(todo: Todo) {
    if (!window.confirm(`„${todo.title}“ wirklich löschen?`)) return
    setError('')
    const { error } = await client.from('todos').delete().eq('id', todo.id)
    if (error) setError(`Löschen fehlgeschlagen: ${error.message}`)
    else setTodos((list) => list.filter((t) => t.id !== todo.id))
  }

  async function signOut() {
    const { error } = await client.auth.signOut({ scope: 'local' })
    if (error) setError(`Abmelden fehlgeschlagen: ${error.message}`)
  }

  const visible = todos.filter((t) => filter === 'all' || t.done === (filter === 'done')).sort(compare)
  const open = todos.filter((t) => !t.done).length
  const now = today()

  return (
    <main className="card">
      <header>
        <div>
          <h1>Meine Todos</h1>
          <p className="muted">{email} · {open} offen</p>
        </div>
        <button onClick={signOut}>Abmelden</button>
      </header>

      <TodoForm initial={EMPTY} submitLabel="Hinzufügen" onSubmit={add} />

      <div className="filters" role="group" aria-label="Filter">
        {(Object.keys(FILTERS) as Filter[]).map((f) => (
          <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{FILTERS[f]}</button>
        ))}
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      {loading ? (
        <p className="center muted">Wird geladen …</p>
      ) : visible.length === 0 ? (
        !error && <p className="center muted">Keine Todos in dieser Ansicht.</p>
      ) : (
        <ul>
          {visible.map((todo) =>
            editing === todo.id ? (
              <li key={todo.id}>
                <TodoForm
                  initial={{ title: todo.title, priority: todo.priority, due_date: todo.due_date }}
                  submitLabel="Speichern"
                  onCancel={() => setEditing(null)}
                  onSubmit={async (draft) => {
                    const ok = await update(todo.id, draft)
                    if (ok) setEditing(null)
                    return ok
                  }}
                />
              </li>
            ) : (
              <li key={todo.id} className={todo.done ? 'done' : ''}>
                <label className="grow check">
                  <input type="checkbox" checked={todo.done} onChange={() => update(todo.id, { done: !todo.done })} />
                  <span className="title">{todo.title}</span>
                </label>
                {todo.due_date && (
                  <span className={!todo.done && todo.due_date < now ? 'tag overdue' : 'tag'}>
                    {!todo.done && todo.due_date < now ? 'Überfällig: ' : ''}{formatDate(todo.due_date)}
                  </span>
                )}
                <span className={`tag p${todo.priority}`}>{PRIORITIES[todo.priority]}</span>
                <button aria-label={`„${todo.title}“ bearbeiten`} onClick={() => setEditing(todo.id)}>Bearbeiten</button>
                <button aria-label={`„${todo.title}“ löschen`} onClick={() => remove(todo)}>Löschen</button>
              </li>
            ),
          )}
        </ul>
      )}
    </main>
  )
}
