import { redirect } from 'next/navigation'

// Placeholder route kept for backwards compatibility; send visitors to the
// homepage instead of a blank page.
export default function OwnerPage() {
  redirect('/')
}
