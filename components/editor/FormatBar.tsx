'use client'
import type { Editor } from '@tiptap/react'
import { cn } from '@/lib/utils'

interface Props { editor: Editor | null }

function Btn({ onClick, active, title, children }: {
  onClick: () => void; active?: boolean; title: string; children: React.ReactNode
}) {
  return (
    <button
      onMouseDown={e => { e.preventDefault(); onClick() }}
      title={title}
      className={cn(
        'w-7 h-7 flex items-center justify-center rounded text-xs transition-colors',
        active ? 'bg-[#6D28D9] text-white' : 'text-slate-300 hover:bg-slate-700 hover:text-white'
      )}
    >
      {children}
    </button>
  )
}

export default function FormatBar({ editor }: Props) {
  if (!editor) return null
  return (
    <div className="bg-slate-900 border-b border-slate-800 flex flex-wrap items-center gap-0.5 px-4 py-1.5">
      {/* Headings */}
      <Btn
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        active={editor.isActive('heading', { level: 1 })}
        title="Heading 1"
      >H1</Btn>
      <Btn
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        active={editor.isActive('heading', { level: 2 })}
        title="Heading 2"
      >H2</Btn>
      <Btn
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        active={editor.isActive('heading', { level: 3 })}
        title="Heading 3"
      >H3</Btn>

      <div className="w-px h-4 bg-slate-700 mx-1" />

      {/* Inline */}
      <Btn onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive('bold')} title="Bold">
        <strong>B</strong>
      </Btn>
      <Btn onClick={() => editor.chain().focus().toggleItalic().run()} active={editor.isActive('italic')} title="Italic">
        <em>I</em>
      </Btn>
      <Btn onClick={() => editor.chain().focus().toggleUnderline().run()} active={editor.isActive('underline')} title="Underline">
        <span style={{textDecoration:'underline'}}>U</span>
      </Btn>
      <Btn onClick={() => editor.chain().focus().toggleCode().run()} active={editor.isActive('code')} title="Inline code">
        {'<>'}
      </Btn>

      <div className="w-px h-4 bg-slate-700 mx-1" />

      {/* Lists */}
      <Btn onClick={() => editor.chain().focus().toggleBulletList().run()} active={editor.isActive('bulletList')} title="Bullet list">
        ≡
      </Btn>
      <Btn onClick={() => editor.chain().focus().toggleOrderedList().run()} active={editor.isActive('orderedList')} title="Ordered list">
        1=
      </Btn>

      <div className="w-px h-4 bg-slate-700 mx-1" />

      {/* Align */}
      <Btn onClick={() => editor.chain().focus().setTextAlign('left').run()} active={editor.isActive({ textAlign: 'left' })} title="Align left">⫷</Btn>
      <Btn onClick={() => editor.chain().focus().setTextAlign('center').run()} active={editor.isActive({ textAlign: 'center' })} title="Center">≡</Btn>
      <Btn onClick={() => editor.chain().focus().setTextAlign('right').run()} active={editor.isActive({ textAlign: 'right' })} title="Align right">⫸</Btn>

      <div className="w-px h-4 bg-slate-700 mx-1" />

      {/* Blocks */}
      <Btn onClick={() => editor.chain().focus().toggleBlockquote().run()} active={editor.isActive('blockquote')} title="Blockquote">
        "
      </Btn>
      <Btn onClick={() => editor.chain().focus().toggleCodeBlock().run()} active={editor.isActive('codeBlock')} title="Code block">
        {'{ }'}
      </Btn>
      <Btn onClick={() => editor.chain().focus().setHorizontalRule().run()} active={false} title="Divider">
        —
      </Btn>

      <div className="w-px h-4 bg-slate-700 mx-1" />

      {/* Table */}
      <Btn
        onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
        active={false}
        title="Insert table"
      >
        ⊞
      </Btn>

      {/* Undo / Redo */}
      <div className="ml-auto flex items-center gap-0.5">
        <Btn onClick={() => editor.chain().focus().undo().run()} active={false} title="Undo">↩</Btn>
        <Btn onClick={() => editor.chain().focus().redo().run()} active={false} title="Redo">↪</Btn>
      </div>
    </div>
  )
}
