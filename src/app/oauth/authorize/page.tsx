import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getMcpClientInfo } from '@/lib/actions/mcp'
import ConsentForm from './ConsentForm'

export const dynamic = 'force-dynamic'

type Params = {
  client_id?: string
  redirect_uri?: string
  code_challenge?: string
  code_challenge_method?: string
  state?: string
  scope?: string
  response_type?: string
}

export default async function AuthorizePage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams
  const clientId = typeof params.client_id === 'string' ? params.client_id : ''
  const redirectUri = typeof params.redirect_uri === 'string' ? params.redirect_uri : ''
  const challenge = typeof params.code_challenge === 'string' ? params.code_challenge : ''
  const method = typeof params.code_challenge_method === 'string' ? params.code_challenge_method : 'S256'
  const state = typeof params.state === 'string' ? params.state : ''
  const responseType = typeof params.response_type === 'string' ? params.response_type : 'code'

  const query = new URLSearchParams()
  if (clientId) query.set('client_id', clientId)
  if (redirectUri) query.set('redirect_uri', redirectUri)
  if (challenge) query.set('code_challenge', challenge)
  if (method) query.set('code_challenge_method', method)
  if (state) query.set('state', state)
  if (params.scope) query.set('scope', String(params.scope))
  query.set('response_type', responseType)
  const selfPath = `/oauth/authorize?${query.toString()}`

  const user = await getCurrentUser()
  if (!user) redirect(`/login?redirect=${encodeURIComponent(selfPath)}`)

  const clientRes = clientId ? await getMcpClientInfo(clientId) : null
  const client = clientRes && clientRes.ok ? clientRes.data : null

  if (!clientId || !redirectUri || !challenge || responseType !== 'code') {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-3 px-6">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">Invalid authorization request</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          The AI app sent an incomplete request. Start the connection again from the app.
        </p>
      </main>
    )
  }

  if (!client) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-3 px-6">
        <h1 className="text-xl font-bold text-[var(--color-text-primary)]">Unknown app</h1>
        <p className="text-sm text-[var(--color-text-muted)]">
          This app is not registered with MarketOS. Remove it from your AI tool and connect again.
        </p>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center px-5 py-10">
      <ConsentForm
        clientName={client.clientName}
        email={user.email ?? ''}
        params={{
          client_id: clientId,
          redirect_uri: redirectUri,
          code_challenge: challenge,
          code_challenge_method: method,
          state,
        }}
      />
    </main>
  )
}
