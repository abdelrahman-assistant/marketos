import { redirect } from 'next/navigation'

// Members now live at the agency level (/workspace/members).
export default function WorkspaceMembersPage() {
  redirect('/workspace/members')
}
