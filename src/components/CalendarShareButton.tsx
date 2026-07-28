'use client'

import { useState } from 'react'
import { Share2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ShareCalendarModal } from './ShareCalendarModal'

interface CalendarShareButtonProps {
  workspaceId: string
}

export function CalendarShareButton({ workspaceId }: CalendarShareButtonProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        <Share2 className="h-4 w-4" />
        Share
      </Button>
      <ShareCalendarModal
        workspaceId={workspaceId}
        open={open}
        onClose={() => setOpen(false)}
      />
    </>
  )
}
