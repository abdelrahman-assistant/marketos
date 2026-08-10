'use client'

import { useState } from 'react'
import { Share2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ShareModal } from './ShareModal'

interface CalendarShareButtonProps {
  workspaceId: string
}

export function CalendarShareButton({ workspaceId }: CalendarShareButtonProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        <Share2 className="h-4 w-4" />
        Share
      </Button>
      <ShareModal
        workspaceId={workspaceId}
        open={open}
        onClose={() => setOpen(false)}
        title="Share calendar"
        description="Generate a public link to share your calendar with clients or team members. Anyone with the link can view your scheduled content."
        path="/share/calendar"
      />
    </>
  )
}