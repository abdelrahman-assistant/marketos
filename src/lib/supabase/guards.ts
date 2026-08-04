import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { createClient } from './server'

export async function getUser() {
  const cookieStore = await cookies()
  const supabase = createClient(cookieStore)
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
}

export async function requireUser() {
  const user = await getUser()
  if (!user) redirect('/login')
  return user
}

export async function redirectIfAuthenticated() {
  const user = await getUser()
  if (user) redirect('/')
}
