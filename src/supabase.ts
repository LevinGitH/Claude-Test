import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

/** null, solange die .env noch nicht ausgefüllt ist. */
export const supabase = url && key ? createClient(url, key) : null

export type Priority = 1 | 2 | 3

export interface Todo {
  id: string
  title: string
  done: boolean
  priority: Priority
  due_date: string | null
  created_at: string
}
