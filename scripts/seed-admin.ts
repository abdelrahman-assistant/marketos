import { createClient } from '@supabase/supabase-js'
import { resolve } from 'path'

process.loadEnvFile(resolve(process.cwd(), '.env.local'))

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl) throw new Error('NEXT_PUBLIC_SUPABASE_URL is not set')
if (!serviceRoleKey) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not set (uncomment it in .env.local)')

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})

const email = process.argv[2]
const password = process.argv[3]

if (!email || !password) {
  console.log('Usage: npx tsx scripts/seed-admin.ts <email> <password>')
  console.log('Example: npx tsx scripts/seed-admin.ts admin@example.com mypassword123')
  process.exit(1)
}

async function getOrCreateUser() {
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })

  if (error) {
    if (error.message.includes('already been registered')) {
      const { data: users } = await supabase.auth.admin.listUsers()
      const existing = users?.users.find((u: any) => u.email === email)
      if (existing) {
        console.log(`User already exists: ${existing.email} (${existing.id})`)
        return existing
      }
    }
    console.error('Failed to create user:', error.message)
    process.exit(1)
  }

  console.log(`Created user: ${data.user.email} (${data.user.id})`)
  return data.user
}

async function main() {
  const user = await getOrCreateUser()

  const { error: insertError } = await supabase
    .from('platform_admins')
    .insert({ user_id: user.id })

  if (insertError) {
    if (insertError.message.includes('duplicate key')) {
      console.log('Already in platform_admins')
    } else {
      console.error('Failed to add admin:', insertError.message)
      process.exit(1)
    }
  } else {
    console.log('Added to platform_admins')
  }

  const { data: adminIds } = await supabase.from('platform_admins').select('user_id')
  if (adminIds && adminIds.length > 0) {
    for (const row of adminIds) {
      const { data: userData } = await supabase.auth.admin.getUserById(row.user_id)
      if (userData?.user && ['admin@marketos.com', 'owner@marketos.com'].includes(userData.user.email!)) {
        await supabase.from('platform_admins').delete().eq('user_id', row.user_id)
        console.log('Removed old admin:', userData.user.email)
      }
    }
  }

  console.log('\nDone! You can now log in with:', email)
}

main().catch(console.error)
