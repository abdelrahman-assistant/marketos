'use client'

import { useEffect } from 'react'
import { useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'

/**
 * Converts pasted Markdown or HTML into a ProseMirror document for strategy import.
 * Lives in its own module so the editor bundle (TipTap/ProseMirror) is only fetched
 * when someone actually pastes content into the import tab, not on the strategy list.
 */
export function DocConverter({
  text, format, onDoc,
}: {
  text: string
  format: 'markdown' | 'html'
  onDoc: (doc: Record<string, unknown>) => void
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({ codeBlock: false }), Markdown],
    content: '',
  })

  useEffect(() => {
    if (!editor || !text.trim()) return
    if (format === 'markdown') {
      editor.commands.setContent(text, { contentType: 'markdown' })
    } else {
      editor.commands.setContent(text)
    }
    onDoc(editor.getJSON())
  }, [text, format, editor, onDoc])

  return null
}
