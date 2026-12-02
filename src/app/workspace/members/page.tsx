import { redirect } from 'next/navigation'

// Members now live inside each workspace (/workspace/{id}/members).
export default function AgencyMembersPage() {
  redirect('/workspace')
}
