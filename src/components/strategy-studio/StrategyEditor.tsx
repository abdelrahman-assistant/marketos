'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { EditorContent, useEditor, type Editor } from '@tiptap/react'
import { Extension } from '@tiptap/core'
import { Markdown } from '@tiptap/markdown'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Image from '@tiptap/extension-image'
import Highlight from '@tiptap/extension-highlight'
import { TextStyle } from '@tiptap/extension-text-style'
import Color from '@tiptap/extension-color'
import TextAlign from '@tiptap/extension-text-align'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import { Table } from '@tiptap/extension-table'
import TableRow from '@tiptap/extension-table-row'
import TableCell from '@tiptap/extension-table-cell'
import TableHeader from '@tiptap/extension-table-header'
import CharacterCount from '@tiptap/extension-character-count'
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'
import { Node as ProseNode, mergeAttributes } from '@tiptap/core'
import { TextSelection } from '@tiptap/pm/state'
import { createLowlight, common } from 'lowlight'
import {
  Heading1, Heading2, Heading3, Bold, Italic, Underline as UnderlineIcon,
  Strikethrough, Highlighter, Code2, List, ListOrdered, ListChecks,
  TextQuote, Minus, Table as TableIcon, Image as ImageIcon, Lightbulb,
  Undo2, Redo2, Link2, AlignLeft, AlignCenter, AlignRight, Palette,
  Pilcrow, RemoveFormatting, Upload, FolderOpen, Loader2, Type,
} from 'lucide-react'
import { useToast } from '@/components/ui/Toast'
import { MediaBrowser } from '@/components/MediaBrowser'
import { uploadToCloudinary, validateFile } from '@/lib/cloudinary'
import { createMedia } from '@/lib/actions/media'
import { useI18n } from '@/components/I18nProvider'


const lowlight = createLowlight(common)

const Callout = ProseNode.create({
  name: 'callout',
  group: 'block',
  content: 'inline*',
  parseHTML() {
    return [{ tag: 'div[data-callout]' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-callout': '' }), 0]
  },
})

// Per-block text direction (RTL / LTR / auto) via core commands.
// Named 'autoDirection' to avoid clashing with the built-in 'textDirection'
// core extension that the editor registers automatically.
const TextDirection = Extension.create({
  name: 'autoDirection',
  addOptions() {
    return {
      types: [
        'heading', 'paragraph', 'listItem', 'bulletList', 'orderedList',
        'taskList', 'taskItem', 'blockquote', 'callout', 'table',
        'tableRow', 'tableCell', 'tableHeader',
      ],
    }
  },
  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          dir: {
            default: null,
            parseHTML: (el) => el.getAttribute('dir'),
            renderHTML: (attrs) => (attrs.dir ? { dir: attrs.dir } : {}),
          },
        },
      },
    ]
  },
})

// Google Docs style font size via TextStyle
const FontSize = Extension.create({
  name: 'fontSize',
  addOptions() {
    return { types: ['textStyle'] }
  },
  addGlobalAttributes() {
    return [
      {
        types: ['textStyle'],
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (el) => el.style.fontSize?.replace(/['"]/g, '') || null,
            renderHTML: (attrs) =>
              attrs.fontSize ? { style: `font-size: ${attrs.fontSize}` } : {},
          },
        },
      },
    ]
  },
  addCommands() {
    return {
      setFontSize:
        (size: string) =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontSize: size }).run(),
      unsetFontSize:
        () =>
        ({ chain }) =>
          chain().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run(),
    }
  },
})

const FONT_SIZES = [12, 14, 16, 18, 20, 24, 28, 32]

type SlashCommand = {
  id: string
  label: string
  hint: string
  icon: React.ComponentType<{ className?: string }>
  run: (editor: Editor) => void
}

const slashCommands: SlashCommand[] = [
  { id: 'h1', label: 'Heading 1', hint: 'Large section heading', icon: Heading1, run: (e) => e.chain().focus().toggleHeading({ level: 1 }).run() },
  { id: 'h2', label: 'Heading 2', hint: 'Medium section heading', icon: Heading2, run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run() },
  { id: 'h3', label: 'Heading 3', hint: 'Small section heading', icon: Heading3, run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run() },
  { id: 'p', label: 'Plain text', hint: 'Regular paragraph', icon: Pilcrow, run: (e) => e.chain().focus().setParagraph().run() },
  { id: 'bullet', label: 'Bulleted list', hint: 'Unordered list', icon: List, run: (e) => e.chain().focus().toggleBulletList().run() },
  { id: 'number', label: 'Numbered list', hint: 'Ordered list', icon: ListOrdered, run: (e) => e.chain().focus().toggleOrderedList().run() },
  { id: 'task', label: 'Checklist', hint: 'Task list', icon: ListChecks, run: (e) => e.chain().focus().toggleTaskList().run() },
  { id: 'quote', label: 'Blockquote', hint: 'Quote text', icon: TextQuote, run: (e) => e.chain().focus().toggleBlockquote().run() },
  { id: 'code', label: 'Code block', hint: 'Fenced code block', icon: Code2, run: (e) => e.chain().focus().toggleCodeBlock().run() },
  { id: 'table', label: 'Table', hint: 'Insert a 3×3 table', icon: TableIcon, run: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
  { id: 'divider', label: 'Divider', hint: 'Horizontal rule', icon: Minus, run: (e) => e.chain().focus().setHorizontalRule().run() },
  { id: 'callout', label: 'Callout', hint: 'Highlight a note', icon: Lightbulb, run: (e) => e.chain().focus().toggleNode('callout', 'paragraph').run() },
]

const TEXT_COLORS = [
  { label: 'Default', value: null },
  { label: 'Primary', value: '#0066cc' },
  { label: 'Red', value: '#DC2626' },
  { label: 'Green', value: '#16A34A' },
  { label: 'Blue', value: '#2563EB' },
  { label: 'Amber', value: '#EFA820' },
  { label: 'Purple', value: '#7C3AED' },
  { label: 'Pink', value: '#DB2777' },
  { label: 'Gray', value: '#6B7280' },
]

const ARABIC_STRONG_RE = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/

export interface TextSelectionData {
  text: string
  from: number
  to: number
  rect: { top: number; left: number; right: number; bottom: number }
}

interface StrategyEditorProps {
  workspaceId?: string
  initialContent: Record<string, unknown> | null
  readOnly?: boolean
  onDocChange?: (doc: Record<string, unknown>) => void
  onStatsChange?: (stats: { words: number; characters: number }) => void
  onEditorReady?: (editor: Editor) => void
  onSelectionChange?: (selection: TextSelectionData | null) => void
}

export function StrategyEditor({
  workspaceId,
  initialContent,
  readOnly = false,
  onDocChange,
  onStatsChange,
  onEditorReady,
  onSelectionChange,
}: StrategyEditorProps) {
  const { t } = useI18n()
  const { toast } = useToast()
  const [slash, setSlash] = useState<{ open: boolean; top: number; left: number; filter: string; index: number } | null>(null)
  const [imagePicker, setImagePicker] = useState<{ top: number; left: number } | null>(null)
  const [uploading, setUploading] = useState(false)
  const [showMediaBrowser, setShowMediaBrowser] = useState(false)
  const [imageUrl, setImageUrl] = useState('')
  const uploadQueue = useRef(0)
  const autoDirGuard = useRef(false)
  const selectionReported = useRef(false)

  const applyAutoDirection = useCallback((e: Editor) => {
    if (autoDirGuard.current) return
    const { $from } = e.state.selection
    const node = $from.node()
    if (!node || !['paragraph', 'heading'].includes(node.type.name)) return
    const attrs = node.attrs as { dir?: string | null }
    if (attrs.dir) return
    const text = node.textBetween(0, node.content.size, ' ', ' ').trim()
    if (!text) return
    const wanted = ARABIC_STRONG_RE.test(text) ? 'rtl' : 'ltr'
    if (wanted === node.attrs.dir) return
    autoDirGuard.current = true
    try {
      const pos = $from.before($from.depth)
      const tr = e.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, dir: wanted })
      e.view.dispatch(tr)
    } finally {
      autoDirGuard.current = false
    }
  }, [])

  const editor = useEditor({
    immediatelyRender: false,
    editable: !readOnly,
    extensions: [
      StarterKit.configure({
        codeBlock: false,
        link: { openOnClick: false, autolink: true },
      }),
      Highlight,
      TextStyle,
      Color,
      FontSize,
      TextDirection,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Image.configure({ inline: false, allowBase64: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableCell,
      TableHeader,
      CharacterCount,
      CodeBlockLowlight.configure({ lowlight }),
      Callout,
       Placeholder.configure({ placeholder: t('Write your strategy here… or press / for commands') }),
      Markdown,
    ],
    content: initialContent ?? '',
    editorProps: {
      attributes: {
        class: 'strategy-editor-focus',
      },
      handleKeyDown: (view, event) => {
        if (readOnly) return false
        if (!slash?.open) return false
        if (event.key === 'ArrowDown') {
          event.preventDefault()
          setSlash((s) => s && { ...s, index: Math.min(s.index + 1, slashCommands.length - 1) })
          return true
        }
        if (event.key === 'ArrowUp') {
          event.preventDefault()
          setSlash((s) => s && { ...s, index: Math.max(s.index - 1, 0) })
          return true
        }
        if (event.key === 'Enter') {
          event.preventDefault()
          const cmd = filteredCommands[slash.index]
          if (cmd && editor) runSlashCommand(editor, cmd)
          return true
        }
        if (event.key === 'Escape') {
          event.preventDefault()
          setSlash(null)
          return true
        }
        return false
      },
      handlePaste: (view, event) => {
        if (readOnly) return false
        const files = Array.from(event.clipboardData?.files ?? []).filter((f) => f.type.startsWith('image/'))
        if (files.length === 0) return false
        event.preventDefault()
        files.forEach((file) => uploadImage(file))
        return true
      },
      handleDrop: (view, event) => {
        if (readOnly) return false
        const files = Array.from(event.dataTransfer?.files ?? []).filter((f) => f.type.startsWith('image/'))
        if (files.length === 0) return false
        event.preventDefault()
        const coords = view.posAtCoords({ left: event.clientX, top: event.clientY })
        if (coords) {
          const pos = view.state.doc.resolve(coords.pos)
          view.dispatch(view.state.tr.setSelection(TextSelection.near(pos)))
        }
        files.forEach((file) => uploadImage(file))
        return true
      },
    },
    onUpdate: ({ editor: e }) => {
      if (readOnly) return
      const doc = e.getJSON()
      onDocChange?.(doc)
      const words = e.storage.characterCount.words()
      const characters = e.storage.characterCount.characters()
      onStatsChange?.({ words, characters })

      applyAutoDirection(e)

      const { from } = e.state.selection
      const $pos = e.state.doc.resolve(from)
      const textBefore = $pos.parent.textBetween(0, $pos.parentOffset, '\n', ' ')
      const match = textBefore.match(/^\/\S*$/)
      if (match && $pos.parent.type.isBlock && $pos.parentOffset <= 20) {
        const coords = e.view.coordsAtPos(from)
        const top = coords.bottom + 6 > window.innerHeight - 300 ? coords.top - 260 : coords.bottom + 6
        setSlash({
          open: true,
          top,
          left: Math.min(coords.left, window.innerWidth - 280),
          filter: match[0].slice(1).toLowerCase(),
          index: 0,
        })
      } else {
        setSlash(null)
      }
    },
    onSelectionUpdate: ({ editor: e }) => {
      if (readOnly) return
      if (slash) {
        const { from } = e.state.selection
        const $pos = e.state.doc.resolve(from)
        const textBefore = $pos.parent.textBetween(0, $pos.parentOffset, '\n', ' ')
        if (!textBefore.match(/^\/\S*$/)) setSlash(null)
      }

      const { from, to } = e.state.selection
      if (from !== to) {
        const text = e.state.doc.textBetween(from, to, ' ')
        if (text.trim().length > 0) {
          const coords = e.view.coordsAtPos(from)
          const endCoords = e.view.coordsAtPos(to)
          const data: TextSelectionData = {
            text: text.trim(),
            from,
            to,
            rect: {
              top: coords.top,
              left: coords.left,
              right: endCoords.right,
              bottom: coords.bottom,
            },
          }
          onSelectionChange?.(data)
          selectionReported.current = true
          return
        }
      }
      if (selectionReported.current) {
        selectionReported.current = false
        onSelectionChange?.(null)
      }
    },
  })

  useEffect(() => {
    if (editor) onEditorReady?.(editor)
  }, [editor, onEditorReady])

  const runSlashCommand = useCallback((editor: Editor, command: SlashCommand) => {
    const { from } = editor.state.selection
    const textBefore = editor.state.doc.textBetween(Math.max(0, from - 21), from, '\n', ' ')
    const removeFrom = from - textBefore.length
    const tr = editor.state.tr.replaceWith(removeFrom, from, editor.state.schema.text(''))
    editor.view.dispatch(tr)
    if (command.id === 'image') {
      const coords = editor.view.coordsAtPos(editor.state.selection.from)
      setImagePicker({
        top: coords.bottom + 6,
        left: Math.min(coords.left, window.innerWidth - 320),
      })
    } else {
      command.run(editor)
    }
    setSlash(null)
  }, [])

  const uploadImage = async (file: File) => {
    if (!workspaceId) return
    const err = validateFile(file, true)
    if (err) {
      toast('error', err)
      return
    }
    uploadQueue.current += 1
    setUploading(true)
    try {
      const result = await uploadToCloudinary(file, 'strategy')
      try {
        await createMedia(workspaceId, {
          cloudinary_id: result.cloudinary_id,
          url: result.url,
          filename: file.name,
          mime_type: file.type,
          size_bytes: result.bytes,
          width: result.width,
          height: result.height,
        })
      } catch {
        // media record optional — still insert the image
      }
      editor?.chain().focus().setImage({ src: result.url }).run()
    } catch {
      toast('error', t('Failed to upload image'))
    } finally {
      uploadQueue.current -= 1
      if (uploadQueue.current === 0) setUploading(false)
    }
  }

  const insertImageUrl = (url: string) => {
    if (!url.trim()) return
    editor?.chain().focus().setImage({ src: url.trim() }).run()
    setImagePicker(null)
  }

  const filteredCommands = slash
    ? slashCommands.filter((c) => {
        const f = slash.filter.toLowerCase()
        return c.label.toLowerCase().includes(f) || c.hint.toLowerCase().includes(f)
      })
    : []

  if (!editor) {
    return (
      <div className="flex items-center justify-center py-24 text-sm text-[var(--color-text-muted)]">
        {t('Loading editor…')}
      </div>
    )
  }

  const activeAlign = (align: 'left' | 'center' | 'right') => {
    if (editor.isActive({ textAlign: align })) return true
    if (align === 'left' && !editor.isActive({ textAlign: 'center' }) && !editor.isActive({ textAlign: 'right' })) return true
    return false
  }

  const currentDir = (editor.state.selection.$from.node().attrs as { dir?: string | null }).dir

  return (
    <div className="strategy-editor flex flex-col h-full min-h-full">
      {!readOnly && (
        <div className="sticky top-0 z-20 w-full flex flex-wrap items-center gap-0.5 border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 shadow-sm">
          <ToolbarButton label={t('Undo (Ctrl+Z)')} active={false} onClick={() => editor.chain().focus().undo().run()}>
            <Undo2 className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton label={t('Redo (Ctrl+Y)')} active={false} onClick={() => editor.chain().focus().redo().run()}>
            <Redo2 className="h-4 w-4" />
          </ToolbarButton>

          <ToolbarDivider />

          <ToolbarButton
            label={t('Plain text')}
            active={editor.isActive('paragraph')}
            onClick={() => editor.chain().focus().setParagraph().run()}
          >
            <Pilcrow className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            label={t('Heading 1')}
            active={editor.isActive('heading', { level: 1 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          >
            <Heading1 className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            label={t('Heading 2')}
            active={editor.isActive('heading', { level: 2 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            <Heading2 className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            label={t('Heading 3')}
            active={editor.isActive('heading', { level: 3 })}
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          >
            <Heading3 className="h-4 w-4" />
          </ToolbarButton>

          <ToolbarPopover label={t('Font size')} icon={Type} active={false}>
            {(close) => (
              <div className="w-36 p-2">
                <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">{t('Font size')}</p>
                <div className="space-y-0.5">
                  {FONT_SIZES.map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        if (s === 16) editor.chain().focus().unsetFontSize().run()
                        else editor.chain().focus().setFontSize(`${s}px`).run()
                        close()
                      }}
                      className="flex w-full cursor-pointer items-center justify-between rounded-[var(--radius-sm)] px-2 py-1.5 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors"
                      style={{ fontSize: `${Math.max(12, s)}px` }}
                    >
                      {s}
                      {s === 16 && <span className="text-[10px] text-[var(--color-text-muted)]">{t('Default')}</span>}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </ToolbarPopover>

          <ToolbarDivider />

          <ToolbarButton label={t('Bold (Ctrl+B)')} active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
            <Bold className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton label={t('Italic (Ctrl+I)')} active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
            <Italic className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton label={t('Underline (Ctrl+U)')} active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}>
            <UnderlineIcon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton label={t('Strikethrough')} active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}>
            <Strikethrough className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton label={t('Highlight')} active={editor.isActive('highlight')} onClick={() => editor.chain().focus().toggleHighlight().run()}>
            <Highlighter className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton label={t('Inline code')} active={editor.isActive('code')} onClick={() => editor.chain().focus().toggleCode().run()}>
            <Code2 className="h-4 w-4" />
          </ToolbarButton>

          <ToolbarDivider />

          <ToolbarButton label={t('Bulleted list')} active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>
            <List className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton label={t('Numbered list')} active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
            <ListOrdered className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton label={t('Checklist')} active={editor.isActive('taskList')} onClick={() => editor.chain().focus().toggleTaskList().run()}>
            <ListChecks className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton label={t('Blockquote')} active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
            <TextQuote className="h-4 w-4" />
          </ToolbarButton>

          <ToolbarDivider />

          <ToolbarButton label={t('Align left')} active={activeAlign('left')} onClick={() => editor.chain().focus().setTextAlign('left').run()}>
            <AlignLeft className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton label={t('Align center')} active={activeAlign('center')} onClick={() => editor.chain().focus().setTextAlign('center').run()}>
            <AlignCenter className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton label={t('Align right')} active={activeAlign('right')} onClick={() => editor.chain().focus().setTextAlign('right').run()}>
            <AlignRight className="h-4 w-4" />
          </ToolbarButton>

          <ToolbarDivider />

          <ToolbarButton
            label={t('Right to left (RTL)')}
            active={currentDir === 'rtl'}
            onClick={() => editor.chain().focus().setTextDirection('rtl').run()}
          >
            <span className="text-[13px] font-bold leading-none">ع</span>
          </ToolbarButton>
          <ToolbarButton
            label={t('Left to right (LTR)')}
            active={currentDir === 'ltr'}
            onClick={() => editor.chain().focus().setTextDirection('ltr').run()}
          >
            <span className="text-[13px] font-bold leading-none">A</span>
          </ToolbarButton>
          <ToolbarButton
            label={t('Auto direction')}
            active={!currentDir || currentDir === 'auto'}
            onClick={() => editor.chain().focus().setTextDirection('auto').run()}
          >
            <span className="text-[13px] font-bold leading-none">Aع</span>
          </ToolbarButton>

          <ToolbarDivider />

          <ToolbarPopover label={t('Text color')} icon={Palette}>
            {(close) => (
              <div className="w-40 p-2">
                <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">{t('Text color')}</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {TEXT_COLORS.map((c) => (
                    <button
                      key={c.label}
                      title={t(c.label)}
                      onClick={() => {
                        if (c.value) editor.chain().focus().setColor(c.value).run()
                        else editor.chain().focus().unsetColor().run()
                        close()
                      }}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-border)] hover:bg-[var(--color-surface-secondary)] transition-colors"
                    >
                      {c.value ? (
                        <span className="h-4 w-4 rounded-full" style={{ backgroundColor: c.value }} />
                      ) : (
                        <Type className="h-4 w-4 text-[var(--color-text-secondary)]" />
                      )}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => {
                    editor.chain().focus().unsetColor().run()
                    close()
                  }}
                  className="mt-2 flex w-full cursor-pointer items-center gap-1.5 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors"
                >
                  <RemoveFormatting className="h-3.5 w-3.5" />
                  {t('Remove color')}
                </button>
              </div>
            )}
          </ToolbarPopover>

          <ToolbarPopover label={t('Link (Ctrl+K)')} icon={Link2} active={editor.isActive('link')}>
            {(close) => (
              <LinkForm
                onSave={(url) => {
                  if (editor.isActive('link')) editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
                  else editor.chain().focus().setLink({ href: url }).run()
                  close()
                }}
                onRemove={() => {
                  editor.chain().focus().unsetLink().run()
                  close()
                }}
                currentUrl={(editor.getAttributes('link') as { href?: string })?.href || ''}
              />
            )}
          </ToolbarPopover>

          <ToolbarButton
            label={t('Insert image')}
            active={false}
            onClick={() => {
              const coords = editor.view.coordsAtPos(editor.state.selection.from)
              setImagePicker({
                top: coords.bottom + 6,
                left: Math.min(coords.left, window.innerWidth - 320),
              })
            }}
          >
            <ImageIcon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton
            label={t('Table')}
            active={editor.isActive('table')}
            onClick={() => {
              if (editor.isActive('table')) editor.chain().focus().deleteTable().run()
              else editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
            }}
          >
            <TableIcon className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton label={t('Divider')} active={false} onClick={() => editor.chain().focus().setHorizontalRule().run()}>
            <Minus className="h-4 w-4" />
          </ToolbarButton>
          <ToolbarButton label={t('Callout')} active={editor.isActive('callout')} onClick={() => editor.chain().focus().toggleNode('callout', 'paragraph').run()}>
            <Lightbulb className="h-4 w-4" />
          </ToolbarButton>
        </div>
      )}

      <div className="flex-1 w-full bg-[var(--color-surface)] px-6 py-10 sm:px-10 lg:px-14">
        <EditorContent editor={editor} className="w-full [&_.ProseMirror]:w-full [&_.ProseMirror]:max-w-none" />
        
        {uploading && (
          <div className="mt-4 flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {t('Uploading image…')}
          </div>
        )}
      </div>

      {slash && filteredCommands.length > 0 && (
        <div
          className="fixed z-50 w-64 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-[var(--shadow-xl)]"
          style={{ top: slash.top, left: slash.left }}
        >
          {filteredCommands.map((cmd, i) => {
            const Icon = cmd.icon
            return (
              <button
                key={cmd.id}
                onClick={() => runSlashCommand(editor, cmd)}
                onMouseEnter={() => setSlash((s) => s && { ...s, index: i })}
                className={`flex w-full cursor-pointer items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2 text-left transition-colors ${i === slash.index ? 'bg-[var(--color-surface-secondary)]' : ''}`}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-[var(--color-text-primary)]">{t(cmd.label)}</span>
                  <span className="block truncate text-xs text-[var(--color-text-muted)]">{t(cmd.hint)}</span>
                </span>
              </button>
            )
          })}
        </div>
      )}

      {imagePicker && (
        <div
          className="fixed z-50 w-72 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 shadow-[var(--shadow-xl)]"
          style={{ top: imagePicker.top, left: imagePicker.left }}
        >
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">{t('Insert image')}</p>
          <div className="flex flex-col gap-2">
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-md)] border border-dashed border-[var(--color-border)] px-3 py-2.5 text-sm text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors">
              <Upload className="h-4 w-4" />
              {t('Upload from device')}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) {
                    setImagePicker(null)
                    uploadImage(file)
                  }
                }}
              />
            </label>
            <button
              onClick={() => {
                setShowMediaBrowser(true)
                setImagePicker(null)
              }}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2.5 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors"
            >
              <FolderOpen className="h-4 w-4" />
              {t('From media library')}
            </button>
            <div className="flex items-center gap-2">
              <input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder={t('Paste image URL')}
                className="h-10 min-w-0 flex-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              />
              <button
                onClick={() => insertImageUrl(imageUrl)}
                className="h-10 shrink-0 cursor-pointer rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3.5 text-sm font-medium text-white hover:opacity-90 transition-opacity"
              >
                {t('Add')}
              </button>
            </div>
          </div>
        </div>
      )}

      {showMediaBrowser && workspaceId && (
        <MediaBrowser
          workspaceId={workspaceId}
          selectedUrls={[]}
          onAttach={(urls) => {
            urls.forEach((url) => editor?.chain().focus().setImage({ src: url }).run())
          }}
          onClose={() => setShowMediaBrowser(false)}
        />
      )}
    </div>
  )
}

function ToolbarButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      title={label}
      aria-label={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] transition-colors ${
        active
          ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
          : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
      }`}
    >
      {children}
    </button>
  )
}

function ToolbarDivider() {
  return <div className="mx-1.5 h-5 w-px bg-[var(--color-border)]" />
}

function ToolbarPopover({
  label,
  icon: Icon,
  active,
  children,
}: {
  label: string
  icon: React.ComponentType<{ className?: string }>
  active?: boolean
  children: (close: () => void) => React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0 })
  const btnRef = useRef<HTMLButtonElement>(null)
  const popRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (btnRef.current?.contains(e.target as Node)) return
      if (popRef.current?.contains(e.target as Node)) return
      setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const toggle = () => {
    if (!open) {
      const r = btnRef.current?.getBoundingClientRect()
      if (r) {
        const left = Math.min(r.left, window.innerWidth - 240)
        setPos({ top: r.bottom + 8, left: Math.max(8, left) })
      }
    }
    setOpen((v) => !v)
  }

  return (
    <>
      <button
        ref={btnRef}
        title={label}
        aria-label={label}
        onMouseDown={(e) => e.preventDefault()}
        onClick={toggle}
        className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] transition-colors ${
          open || active
            ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
            : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]'
        }`}
      >
        <Icon className="h-4 w-4" />
      </button>
      {open && (
        <div
          ref={popRef}
          className="fixed z-50 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-xl)]"
          style={{ top: pos.top, left: pos.left }}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </>
  )
}

function LinkForm({
  onSave,
  onRemove,
  currentUrl,
}: {
  onSave: (url: string) => void
  onRemove: () => void
  currentUrl: string
}) {
  const { t } = useI18n()
  const [url, setUrl] = useState(currentUrl)
  const save = () => {
    if (!url.trim()) return
    const href = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`
    onSave(href)
  }
  return (
    <div className="w-64 p-3">
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">{t('Link')}</p>
      <input
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') save()
        }}
        placeholder={t('https://…')}
        autoFocus
        className="h-10 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
      />
      <div className="mt-2 flex items-center gap-2">
        <button
          onClick={save}
          className="h-9 flex-1 cursor-pointer rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3 text-sm font-medium text-white hover:opacity-90 transition-opacity"
        >
          {t('Apply')}
        </button>
        {currentUrl && (
          <button
            onClick={onRemove}
            className="h-9 cursor-pointer rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] transition-colors"
          >
            {t('Remove')}
          </button>
        )}
      </div>
    </div>
  )
}
