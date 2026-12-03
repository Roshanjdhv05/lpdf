'use client'
import { useState, useRef, useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { Editor } from '@tiptap/react'
import { useEditorStore } from '@/store/editorStore'
import toast from 'react-hot-toast'
import ColorPalettePopover from './ColorPalettePopover'
import HomeDialogs, {
  type HomeDialogType,
  type StyleDef,
  BUILTIN_STYLES,
  applyStyleToEditor,
  updateBlockStyles,
} from './HomeDialogs'

interface Props {
  editor: Editor | null
  onSave: () => void
  onDownload: () => void
  onFindReplace: () => void
  activeTab: string
  setActiveTab: (t: string) => void
}

/* ─── Constants ─── */
const TABS = ['File', 'Home', 'Insert', 'Layout', 'References', 'Review', 'View', 'Help']

const FONT_GROUPS = [
  { label: 'Recently Used',      fonts: ['Calibri', 'Arial', 'Times New Roman'] },
  { label: 'Sans Serif',         fonts: ['Arial', 'Arial Black', 'Arial Narrow', 'Calibri', 'Calibri Light', 'Century Gothic', 'Franklin Gothic Medium', 'Gill Sans', 'Helvetica', 'Impact', 'Lucida Sans', 'Microsoft Sans Serif', 'Segoe UI', 'Tahoma', 'Trebuchet MS', 'Verdana'] },
  { label: 'Serif',              fonts: ['Book Antiqua', 'Bookman Old Style', 'Cambria', 'Century', 'Constantia', 'Garamond', 'Georgia', 'Palatino Linotype', 'Times New Roman'] },
  { label: 'Monospace',          fonts: ['Cascadia Code', 'Consolas', 'Courier', 'Courier New', 'Lucida Console', 'Lucida Typewriter', 'Monaco'] },
  { label: 'Script & Handwriting', fonts: ['Bradley Hand', 'Brush Script MT', 'Comic Sans MS', 'Freestyle Script', 'Lucida Handwriting', 'Segoe Print', 'Segoe Script'] },
]

const SIZES = ['8','9','10','10.5','11','12','14','16','18','20','22','24','26','28','36','48','72']

const PARAGRAPH_STYLES = [
  { label: 'Normal',      heading: null, style: { fontWeight: 400, fontSize: 11.5 } },
  { label: 'No Spacing',  heading: null, style: { fontWeight: 400, fontSize: 11.5, letterSpacing: -0.1 } },
  { label: 'Title',       heading: 1,    style: { fontWeight: 700, fontSize: 15, color: '#1a1a2e' } },
  { label: 'Subtitle',    heading: 2,    style: { fontWeight: 400, fontSize: 12, color: '#666', fontStyle: 'italic' } },
  { label: 'Heading 1',   heading: 1,    style: { fontWeight: 700, fontSize: 13.5, color: '#1f3864' } },
  { label: 'Heading 2',   heading: 2,    style: { fontWeight: 700, fontSize: 12.5, color: '#2b579a' } },
  { label: 'Heading 3',   heading: 3,    style: { fontWeight: 700, fontSize: 11.5, color: '#374151' } },
]

const TEXT_COLORS  = ['#000000','#1a1a1a','#c0392b','#e67e22','#f39c12','#27ae60','#2980b9','#8e44ad','#ffffff','#7f8c8d']
const HL_COLORS    = ['#FFE066','#b6fcb6','#b3d9ff','#ffb3de','#ffb3ae','#ffd6b3','none']

/* ═══════════════════════════════════════════
   Shared micro-components
   ═══════════════════════════════════════════ */

/** Small icon-only button */
function IB({ onClick, active, title, children, w = 26, h = 26 }: {
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void; active?: boolean; title: string; children: ReactNode; w?: number; h?: number
}) {
  return (
    <button
      data-ribbon-menu-trigger="true"
      onMouseDown={e => { e.preventDefault(); e.stopPropagation(); onClick?.(e) }}
      title={title}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: w, height: h, padding: 0, flexShrink: 0,
        background: active ? '#cce4ff' : 'transparent',
        border: active ? '1px solid #aac8e8' : '1px solid transparent',
        borderRadius: 3, cursor: 'pointer', color: '#1f1f1f',
      }}
      onMouseOver={el => { if (!active) el.currentTarget.style.background = '#e5e9ec' }}
      onMouseOut={el => { if (!active) el.currentTarget.style.background = 'transparent' }}
    >{children}</button>
  )
}

/** Dropdown chevron pill attached to an IB */
function DropBtn({ onClick, title }: { onClick: (e: React.MouseEvent<HTMLButtonElement>) => void; title: string }) {
  return (
    <button
      data-ribbon-menu-trigger="true"
      onMouseDown={e => { e.preventDefault(); e.stopPropagation(); onClick(e) }}
      title={title}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: 12, height: 26, padding: 0,
        background: 'transparent', border: '1px solid transparent',
        borderRadius: '0 3px 3px 0', cursor: 'pointer', color: '#555',
      }}
      onMouseOver={e => e.currentTarget.style.background = '#d0d8e0'}
      onMouseOut={e => e.currentTarget.style.background = 'transparent'}
    >
      <svg width="8" height="8" viewBox="0 0 10 10"><path d="M2 3.5l3 3 3-3" stroke="currentColor" strokeWidth="1.6" fill="none"/></svg>
    </button>
  )
}

/** Vertical separator between groups */
function Sep() {
  return <div style={{ width: 1, height: 56, background: '#d8d8d8', margin: '0 3px', flexShrink: 0 }} />
}

/** Ribbon group with label + expand arrow at bottom */
function RGroup({ label, children, expand }: { label: string; children: ReactNode; expand?: () => void }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flexShrink: 0, padding: '3px 4px 0', minWidth: 0 }}>
      {/* Button area */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1 }}>
        {children}
      </div>
      {/* Label bar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2,
        borderTop: '1px solid #d8d8d8', marginTop: 2, paddingTop: 1,
      }}>
        <span style={{ fontSize: 9.5, color: '#666', whiteSpace: 'nowrap' }}>{label}</span>
        {expand && (
          <button
            onClick={expand}
            title={`${label} settings`}
            style={{
              width: 13, height: 13, padding: 0,
              background: 'none', border: '1px solid transparent', borderRadius: 2,
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
            onMouseOver={e => e.currentTarget.style.background = '#cce4ff'}
            onMouseOut={e => e.currentTarget.style.background = 'none'}
          >
            <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
              <path d="M1 11L11 1M11 1H7M11 1V5" stroke="#666" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}

/** Big tall button (icon + label, Word-style) */
function BigBtn({ onClick, title, icon, label }: { onClick: () => void; title: string; icon: ReactNode; label: string }) {
  return (
    <button onMouseDown={e => { e.preventDefault(); onClick() }} title={title} style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      gap: 1, width: 46, height: 52, background: 'none',
      border: '1px solid transparent', borderRadius: 3, cursor: 'pointer', color: '#1f1f1f', flexShrink: 0,
    }}
      onMouseOver={e => e.currentTarget.style.background = '#e5e9ec'}
      onMouseOut={e => e.currentTarget.style.background = 'none'}
    >
      {icon}
      <span style={{ fontSize: 9, whiteSpace: 'nowrap', color: '#1f1f1f' }}>{label}</span>
    </button>
  )
}

/** Small horizontal button (icon + text label) */
function SmBtn({ onClick, title, icon, label }: { onClick: () => void; title: string; icon: ReactNode; label: string }) {
  return (
    <button onMouseDown={e => { e.preventDefault(); onClick() }} title={title} style={{
      display: 'flex', alignItems: 'center', gap: 4,
      padding: '1px 5px', height: 19, background: 'none',
      border: '1px solid transparent', borderRadius: 2, cursor: 'pointer',
      color: '#1f1f1f', fontSize: 11, whiteSpace: 'nowrap', flexShrink: 0,
    }}
      onMouseOver={e => e.currentTarget.style.background = '#e5e9ec'}
      onMouseOut={e => e.currentTarget.style.background = 'none'}
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}

/* ─── SVG icon set ─── */
const ic = {
  paste:    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>,
  cut:      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="6" cy="20" r="2"/><circle cx="6" cy="4" r="2"/><line x1="6" y1="6" x2="6" y2="18"/><line x1="6" y1="12" x2="21" y2="3"/><line x1="6" y1="12" x2="21" y2="21"/></svg>,
  copy:     <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>,
  format:   <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg>,
  bold:     <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/><path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/></svg>,
  italic:   <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/></svg>,
  under:    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 3v7a6 6 0 0 0 12 0V3"/><line x1="4" y1="21" x2="20" y2="21"/></svg>,
  strike:   <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="4" y1="12" x2="20" y2="12"/><path d="M8 7c0-2 1.5-3 4-3s4 1 4 3-1 2-4 3"/><path d="M8 17c0 2 1.5 3 4 3s4-1 4-3"/></svg>,
  code:     <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16,18 22,12 16,6"/><polyline points="8,6 2,12 8,18"/></svg>,
  bullet:   <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/><circle cx="4" cy="6" r="1.5" fill="currentColor"/><circle cx="4" cy="12" r="1.5" fill="currentColor"/><circle cx="4" cy="18" r="1.5" fill="currentColor"/></svg>,
  ordered:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><text x="1" y="8" fontSize="7.5" fill="currentColor" stroke="none" fontFamily="monospace">1.</text><text x="1" y="14" fontSize="7.5" fill="currentColor" stroke="none" fontFamily="monospace">2.</text><text x="1" y="20" fontSize="7.5" fill="currentColor" stroke="none" fontFamily="monospace">3.</text></svg>,
  multilevel:<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="4" y1="5" x2="20" y2="5"/><line x1="7" y1="10" x2="20" y2="10"/><line x1="10" y1="15" x2="20" y2="15"/><circle cx="2" cy="5" r="1" fill="currentColor"/><circle cx="5" cy="10" r="1" fill="currentColor"/><circle cx="8" cy="15" r="1" fill="currentColor"/></svg>,
  outdent:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="5" x2="21" y2="5"/><line x1="3" y1="19" x2="21" y2="19"/><line x1="9" y1="12" x2="21" y2="12"/><polyline points="6,9 3,12 6,15"/></svg>,
  indent:   <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="5" x2="21" y2="5"/><line x1="3" y1="19" x2="21" y2="19"/><line x1="9" y1="12" x2="21" y2="12"/><polyline points="3,9 6,12 3,15"/></svg>,
  pilcrow:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 4v16"/><path d="M17 4v16"/><path d="M9 4h7a4 4 0 0 1 0 8H9V4z"/></svg>,
  alignL:   <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="18" y2="18"/></svg>,
  alignC:   <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="6" y1="12" x2="18" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>,
  alignR:   <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="9" y1="12" x2="21" y2="12"/><line x1="6" y1="18" x2="21" y2="18"/></svg>,
  justify:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>,
  lineSpace:<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><polyline points="3,8 3,3"/><polyline points="3,16 3,21"/><line x1="3" y1="3" x2="3" y2="21"/></svg>,
  shading:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 8h18M3 13h18M3 18h18M8 3v18M13 3v18M18 3v18" strokeOpacity="0.35"/></svg>,
  borders:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18"/><line x1="3" y1="12" x2="21" y2="12" strokeDasharray="2 1"/><line x1="12" y1="3" x2="12" y2="21" strokeDasharray="2 1"/></svg>,
  quote:    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 2v8c0 7 4 7 4 7z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 2v8c0 7 4 7 4 7z"/></svg>,
  find:     <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  replace:  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 7h13M4 7l3-3M4 7l3 3"/><path d="M20 17H7M20 17l-3 3M20 17l-3-3"/></svg>,
  select:   <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 3l14 9-7 1-4 7z"/></svg>,
  undo:     <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>,
  redo:     <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/></svg>,
  table:    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="2" y="3" width="20" height="18" rx="2"/><line x1="2" y1="9" x2="22" y2="9"/><line x1="2" y1="15" x2="22" y2="15"/><line x1="9" y1="9" x2="9" y2="21"/><line x1="15" y1="9" x2="15" y2="21"/></svg>,
  image:    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21,15 16,10 5,21"/></svg>,
  link:     <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>,
  hr:       <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="12" x2="21" y2="12"/></svg>,
  save:     <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17,21 17,13 7,13 7,21"/><polyline points="7,3 7,8 15,8"/></svg>,
  print:    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="6,9 6,2 18,2 18,9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>,
  download: <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
  margin:   <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="2" y="2" width="20" height="20" rx="1"/><rect x="6" y="6" width="12" height="12" rx="1" strokeDasharray="2 1"/></svg>,
}

/* ══════════════════════════════════════════════════════════
   TAB ROW
   ══════════════════════════════════════════════════════════ */
function TabRow({ activeTab, setActiveTab }: { activeTab: string; setActiveTab: (t: string) => void }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-end',
      background: '#fff',
      borderBottom: '1px solid #e0e0e0',
      paddingLeft: 2,
    }}>
      {TABS.map(t => {
        const isFile   = t === 'File'
        const isActive = t === activeTab
        return (
          <button key={t} onClick={() => setActiveTab(t)} style={{
            padding: isFile ? '6px 14px 7px' : '6px 14px 5px',
            fontSize: 12,
            background: isFile ? '#6D28D9' : 'none',
            color: isFile ? '#fff' : (isActive ? '#6D28D9' : '#3c4043'),
            border: 'none', cursor: 'pointer',
            fontWeight: isActive && !isFile ? 600 : isFile ? 600 : 400,
            fontFamily: "'Segoe UI', system-ui, sans-serif",
            borderBottom: !isFile && isActive ? '2px solid #6D28D9' : '2px solid transparent',
            borderRadius: isFile ? '4px 4px 0 0' : 0,
            transition: 'color .1s',
            flexShrink: 0,
          }}
            onMouseOver={ev => { if (!isActive && !isFile) ev.currentTarget.style.color = '#6D28D9' }}
            onMouseOut={ev => { if (!isActive && !isFile) ev.currentTarget.style.color = '#3c4043' }}
          >{t}</button>
        )
      })}
    </div>
  )
}

/* ══════════════════════════════════════════════════════════
   MAIN COMPONENT
   ══════════════════════════════════════════════════════════ */
export default function WordRibbon({ editor: e, onSave, onDownload, onFindReplace, activeTab, setActiveTab }: Props) {
  const { doc } = useEditorStore()
  const [fontFamily, setFontFamily] = useState('Calibri')
  const [fontSize, setFontSize] = useState('11')
  const [fontSearch, setFontSearch] = useState('')
  const [currentTextColor, setCurrentTextColor] = useState('#c0392b')
  const [currentHlColor, setCurrentHlColor] = useState('#ffff00')
  const [currentShadingColor, setCurrentShadingColor] = useState('#fff2cc')

  const [openMenu, setOpenMenu] = useState<
    null | 'paste' | 'font' | 'size' | 'underline' | 'case' | 'effects' | 'txtClr' | 'hlClr' |
    'bullets' | 'numbering' | 'multilevel' | 'lineSpacing' | 'shading' | 'borders' | 'select' | 'findMenu'
  >(null)
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 })
  const [activeDialog, setActiveDialog] = useState<HomeDialogType>(null)
  const [customStyles, setCustomStyles] = useState<StyleDef[]>([])

  const [showFormatting, setShowFormatting] = useState(false)
  const [activeStyle, setActiveStyle] = useState('Normal')

  // Format Painter state: null | { mode: 'once' | 'sticky', ...copiedMarks }
  const [painter, setPainter] = useState<{
    mode: 'once' | 'sticky'
    bold: boolean
    italic: boolean
    underline: boolean
    strike: boolean
    color?: string | null
    fontFamily?: string | null
    fontSize?: string | null
    highlight?: string | null
  } | null>(null)
  const copiedFormattingRef = useRef<{
    bold: boolean; italic: boolean; underline: boolean; strike: boolean;
    color?: string | null; fontFamily?: string | null; fontSize?: string | null; highlight?: string | null
  } | null>(null)

  const fontRef = useRef<HTMLDivElement>(null)
  const sizeRef = useRef<HTMLDivElement>(null)
  const imgRef = useRef<HTMLInputElement>(null)

  function openDropdown(
    name: NonNullable<typeof openMenu>,
    ev: React.MouseEvent<HTMLElement>
  ) {
    const target = (ev.currentTarget as HTMLElement)
    const rect = target.getBoundingClientRect()
    setMenuPos({ top: rect.bottom + 2, left: Math.min(rect.left, window.innerWidth - 250) })
    setOpenMenu(prev => (prev === name ? null : name))
  }

  /* ── Clipboard Helpers ── */
  async function handlePaste(mode: 'normal' | 'plain' | 'formatting') {
    setOpenMenu(null)
    if (!e) return
    if (mode === 'formatting') {
      if (copiedFormattingRef.current) applyPainterMarks(copiedFormattingRef.current)
      else toast('Copy formatting first with Format Painter')
      return
    }
    try {
      if (mode === 'plain') {
        const text = await navigator.clipboard.readText()
        if (text) e.chain().focus().insertContent(text).run()
      } else {
        if (navigator.clipboard.read) {
          const items = await navigator.clipboard.read()
          for (const item of items) {
            if (item.types.includes('text/html')) {
              const blob = await item.getType('text/html')
              const html = await blob.text()
              e.chain().focus().insertContent(html).run()
              return
            }
          }
        }
        const text = await navigator.clipboard.readText()
        if (text) e.chain().focus().insertContent(text).run()
      }
    } catch {
      document.execCommand('paste')
      toast('Use Ctrl+V to paste from system clipboard')
    }
  }

  async function handleCutCopy(action: 'cut' | 'copy') {
    if (!e) return
    const { from, to } = e.state.selection
    const text = e.state.doc.textBetween(from, to, '\n')
    try {
      if (text) await navigator.clipboard.writeText(text)
      if (action === 'cut' && from !== to) {
        e.chain().focus().deleteSelection().run()
      }
    } catch {
      document.execCommand(action)
    }
  }

  function captureMarks() {
    if (!e) return null
    const ts = e.getAttributes('textStyle') || {}
    const hl = e.getAttributes('highlight') || {}
    const captured = {
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      strike: e.isActive('strike'),
      color: ts.color || null,
      fontFamily: ts.fontFamily || null,
      fontSize: ts.fontSize || null,
      highlight: hl.color || null,
    }
    copiedFormattingRef.current = captured
    return captured
  }

  function applyPainterMarks(marks: NonNullable<typeof copiedFormattingRef.current>) {
    if (!e) return
    const chain = e.chain().focus() as any
    if (marks.bold !== e.isActive('bold')) chain.toggleBold()
    if (marks.italic !== e.isActive('italic')) chain.toggleItalic()
    if (marks.underline !== e.isActive('underline')) chain.toggleUnderline()
    if (marks.strike !== e.isActive('strike')) chain.toggleStrike()
    if (marks.color) chain.setColor(marks.color); else chain.unsetColor()
    if (marks.fontFamily) chain.setFontFamily(marks.fontFamily); else chain.unsetFontFamily()
    if (marks.fontSize) chain.setFontSize(marks.fontSize); else chain.unsetFontSize()
    if (marks.highlight) chain.setHighlight({ color: marks.highlight }); else chain.unsetHighlight()
    chain.run()
  }

  function activateFormatPainter(sticky: boolean) {
    if (painter) {
      setPainter(null)
      return
    }
    const marks = captureMarks()
    if (!marks) return
    setPainter({ mode: sticky ? 'sticky' : 'once', ...marks })
  }

  useEffect(() => {
    if (!painter || !e) return
    const onMouseUp = () => {
      if (!e || e.state.selection.empty) return
      applyPainterMarks(painter)
      if (painter.mode === 'once') setPainter(null)
    }
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setPainter(null)
    }
    const pm = document.querySelector('.ProseMirror')
    pm?.addEventListener('mouseup', onMouseUp)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      pm?.removeEventListener('mouseup', onMouseUp)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [painter, e])

  /* ── Change Case ── */
  function changeSelectionCase(mode: 'sentence' | 'lower' | 'upper' | 'title' | 'toggle') {
    setOpenMenu(null)
    if (!e) return
    const { from, to } = e.state.selection
    if (from === to) return
    const text = e.state.doc.textBetween(from, to, '\n')
    let next = text
    if (mode === 'lower') next = text.toLowerCase()
    else if (mode === 'upper') next = text.toUpperCase()
    else if (mode === 'title') next = text.replace(/\b\w+/g, w => w[0].toUpperCase() + w.slice(1).toLowerCase())
    else if (mode === 'sentence') next = text.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, c => c.toUpperCase())
    else if (mode === 'toggle') next = text.split('').map(c => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join('')
    e.chain().focus().insertContentAt({ from, to }, next).run()
  }

  /* ── Sort Selected Paragraphs A–Z / Z–A ── */
  function sortParagraphs(dir: 'asc' | 'desc') {
    if (!e) return
    const { from, to } = e.state.selection
    const text = e.state.doc.textBetween(from, to, '\n')
    const lines = text.split('\n').filter(Boolean)
    if (lines.length < 2) {
      toast('Select 2 or more lines to sort')
      return
    }
    lines.sort((a, b) => (dir === 'asc' ? a.localeCompare(b) : b.localeCompare(a)))
    e.chain().focus().insertContentAt({ from, to }, lines.join('\n')).run()
  }

  // Helper: apply line-height or spacing to current paragraph
  function applyLineSpacing(value: string) {
    if (!e) return
    updateBlockStyles(e, { 'line-height': value })
    setOpenMenu(null)
  }

  // Helper: indent/outdent via margin manipulation
  function indentParagraph(direction: 'in' | 'out') {
    if (!e) return
    if (direction === 'in') {
      const success = e.chain().focus().sinkListItem('listItem').run()
      if (!success) {
        const { from, to } = e.state.selection
        e.chain().focus().command(({ tr, state }) => {
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (node.type.name === 'paragraph' || node.type.name === 'heading') {
              const style = node.attrs.style || ''
              const marginMatch = style.match(/margin-left:\s*(\d+)px/)
              const current = marginMatch ? parseInt(marginMatch[1]) : 0
              const newStyle = style.replace(/margin-left:\s*\d+px;?\s*/g, '') + ` margin-left: ${current + 24}px;`
              tr.setNodeMarkup(pos, undefined, { ...node.attrs, style: newStyle.trim() })
            }
          })
          return true
        }).run()
      }
    } else {
      const success = e.chain().focus().liftListItem('listItem').run()
      if (!success) {
        e.chain().focus().command(({ tr, state }) => {
          const { from, to } = e.state.selection
          state.doc.nodesBetween(from, to, (node, pos) => {
            if (node.type.name === 'paragraph' || node.type.name === 'heading') {
              const style = node.attrs.style || ''
              const marginMatch = style.match(/margin-left:\s*(\d+)px/)
              const current = marginMatch ? parseInt(marginMatch[1]) : 0
              const newMargin = Math.max(0, current - 24)
              const newStyle = style.replace(/margin-left:\s*\d+px;?\s*/g, '') + (newMargin > 0 ? ` margin-left: ${newMargin}px;` : '')
              tr.setNodeMarkup(pos, undefined, { ...node.attrs, style: newStyle.trim() })
            }
          })
          return true
        }).run()
      }
    }
  }

  // Toggle show/hide formatting marks
  function toggleFormattingMarks() {
    const wrapper = document.querySelector('.tiptap-wrapper') as HTMLElement
    if (wrapper) {
      wrapper.classList.toggle('show-formatting')
    } else {
      const pm = document.querySelector('.ProseMirror') as HTMLElement
      pm?.closest('div')?.classList.toggle('show-formatting')
    }
    setShowFormatting(v => !v)
  }

  // Apply shading to selection
  function applyShading(color: string | null) {
    if (!e) return
    if (color) {
      setCurrentShadingColor(color)
      updateBlockStyles(e, { 'background-color': color, padding: '2px 4px', 'border-radius': '2px' })
    } else {
      updateBlockStyles(e, { 'background-color': null })
    }
    setOpenMenu(null)
  }

  // Apply paragraph border
  function applyBorder(type: string) {
    if (!e) return
    if (type === 'none') {
      updateBlockStyles(e, {
        border: null, 'border-top': null, 'border-bottom': null,
        'border-left': null, 'border-right': null, padding: null,
      })
    } else if (type === 'all' || type === 'outside') {
      updateBlockStyles(e, { border: '1px solid #1f3864', padding: '4px 6px' })
    } else if (type === 'bottom') {
      updateBlockStyles(e, { 'border-bottom': '1px solid #1f3864', 'padding-bottom': '4px' })
    } else if (type === 'top') {
      updateBlockStyles(e, { 'border-top': '1px solid #1f3864', 'padding-top': '4px' })
    } else if (type === 'left') {
      updateBlockStyles(e, { 'border-left': '2px solid #1f3864', 'padding-left': '8px' })
    } else if (type === 'right') {
      updateBlockStyles(e, { 'border-right': '2px solid #1f3864', 'padding-right': '8px' })
    }
    setOpenMenu(null)
  }

  /* Close dropdowns on outside click */
  useEffect(() => {
    function h(ev: MouseEvent) {
      const target = ev.target as HTMLElement | null
      if (target?.closest('[data-ribbon-menu-trigger], [data-ribbon-menu-content]')) return
      if (fontRef.current && fontRef.current.contains(ev.target as Node)) return
      if (sizeRef.current && sizeRef.current.contains(ev.target as Node)) return
      setOpenMenu(null)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  /* Sync font display with cursor */
  useEffect(() => {
    if (!e || typeof e.on !== 'function') return
    const sync = () => {
      const attrs = e.getAttributes('textStyle')
      if (attrs?.fontFamily) setFontFamily(attrs.fontFamily)
      if (attrs?.fontSize) setFontSize(attrs.fontSize)
      if (attrs?.color) setCurrentTextColor(attrs.color)
      const hl = e.getAttributes('highlight')
      if (hl?.color) setCurrentHlColor(hl.color)
    }
    e.on('selectionUpdate', sync)
    e.on('transaction', sync)
    return () => {
      if (typeof e.off === 'function') {
        e.off('selectionUpdate', sync)
        e.off('transaction', sync)
      }
    }
  }, [e])

  if (!doc) return null

  /* ── File tab overlay ── */
  if (activeTab === 'File') {
    return (
      <div style={{ background: '#fff', fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
        <TabRow activeTab={activeTab} setActiveTab={setActiveTab} />
        <div style={{ display: 'flex', minHeight: 300 }}>
          <div style={{ width: 200, background: '#6D28D9', flexShrink: 0 }}>
            {[
              { icon: ic.save,     label: 'Save',              action: onSave },
              { icon: ic.download, label: 'Save as PDF',       action: onDownload },
              { icon: ic.print,    label: 'Print',             action: () => {} },
            ].map(item => (
              <button key={item.label} onMouseDown={() => { item.action(); if (item.label !== 'Print') setActiveTab('Home') }}
                style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', padding: '11px 18px', background: 'none', border: 'none', color: '#fff', fontSize: 13, cursor: 'pointer', textAlign: 'left' }}
                onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
                onMouseOut={e => e.currentTarget.style.background = 'none'}
              >{item.icon} {item.label}</button>
            ))}
            <div style={{ height: 1, background: 'rgba(255,255,255,0.2)', margin: '8px 14px' }} />
            <button onClick={() => setActiveTab('Home')} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '10px 18px', background: 'none', border: 'none', color: 'rgba(255,255,255,0.75)', fontSize: 12, cursor: 'pointer' }}>← Back to Editor</button>
          </div>
          <div style={{ flex: 1, padding: '24px 28px' }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14, color: '#1a1a2e' }}>Document Info</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              {[['ID', doc.id?.slice(0,8) + '…'], ['Version', `v${doc.version}`], ['Author', doc.author || '—'], ['Category', doc.category || '—'], ['Views', String(doc.views || 0)], ['Downloads', String(doc.downloads || 0)]].map(([k, v]) => (
                <div key={k}><div style={{ fontSize: 10.5, color: '#888', marginBottom: 1 }}>{k}</div><div style={{ fontSize: 13, fontWeight: 500 }}>{v}</div></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ background: '#fff', borderBottom: '2px solid #d6d9dc', userSelect: 'none', fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
      <TabRow activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Ribbon area */}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 0, padding: '0 2px 0', overflowX: 'auto', minHeight: 72, background: '#fff' }}>

        {/* ════ HOME ════ */}
        {activeTab === 'Home' && e && (<>

          {/* ── Clipboard ── */}
          <RGroup label="Clipboard" expand={() => handlePaste('normal')}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginRight: 2 }}>
              <button onMouseDown={ev => { ev.preventDefault(); handlePaste('normal') }} title="Paste (Ctrl+V)"
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: 42, height: 38, background: 'none', border: '1px solid transparent', borderRadius: 3, cursor: 'pointer', color: '#1f1f1f', gap: 1 }}
                onMouseOver={ev => ev.currentTarget.style.background = '#e5e9ec'}
                onMouseOut={ev => ev.currentTarget.style.background = 'none'}
              >
                {ic.paste}
                <span style={{ fontSize: 9 }}>Paste</span>
              </button>
              <button
                data-ribbon-menu-trigger="true"
                onMouseDown={ev => { ev.preventDefault(); ev.stopPropagation(); openDropdown('paste', ev) }}
                title="Paste options"
                style={{ width: 42, height: 12, border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#555' }}
              >
                <svg width="8" height="8" viewBox="0 0 10 10"><path d="M2 3.5l3 3 3-3" stroke="currentColor" strokeWidth="1.6" fill="none"/></svg>
              </button>
              {openMenu === 'paste' && (
                <div onMouseDown={ev => ev.stopPropagation()} style={menuStyle(menuPos)}>
                  <MenuOption label="Paste (Keep Formatting)" onClick={() => handlePaste('normal')} />
                  <MenuOption label="Paste as Plain Text" onClick={() => handlePaste('plain')} />
                  <MenuOption label="Paste Formatting" onClick={() => handlePaste('formatting')} />
                  <MenuOption label="Paste Special…" onClick={() => handlePaste('plain')} />
                </div>
              )}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1, justifyContent: 'center' }}>
              <SmBtn onClick={() => handleCutCopy('cut')} title="Cut (Ctrl+X)" icon={ic.cut} label="Cut" />
              <SmBtn onClick={() => handleCutCopy('copy')} title="Copy (Ctrl+C)" icon={ic.copy} label="Copy" />
              <button
                onMouseDown={ev => { ev.preventDefault(); activateFormatPainter(false) }}
                onDoubleClick={ev => { ev.preventDefault(); activateFormatPainter(true) }}
                title="Format Painter (Click: once, Double-click: multiple times, Esc: cancel)"
                style={{
                  display: 'flex', alignItems: 'center', gap: 4, padding: '1px 5px', height: 19,
                  background: painter ? '#cce4ff' : 'none',
                  border: painter ? '1px solid #6D28D9' : '1px solid transparent',
                  borderRadius: 2, cursor: 'pointer', color: '#1f1f1f', fontSize: 11, whiteSpace: 'nowrap',
                }}
              >
                {ic.format}
                <span>{painter?.mode === 'sticky' ? 'Painter (Lock)' : 'Format Painter'}</span>
              </button>
            </div>
          </RGroup>
          <Sep />

          {/* ── Font ── */}
          <RGroup label="Font" expand={() => setActiveDialog('font')}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {/* Row 1 — font family | size | A↑ A↓ Aa Clear */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {/* Font family dropdown with search */}
                <div ref={fontRef} style={{ position: 'relative' }}>
                  <div
                    onMouseDown={ev => { ev.preventDefault(); openDropdown('font', ev) }}
                    style={{ height: 22, width: 132, border: '1px solid #aaa', borderRadius: 2, padding: '0 5px', background: '#fff', fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontFamily: fontFamily, userSelect: 'none', boxSizing: 'border-box' }}
                  >
                    <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{fontFamily}</span>
                    <svg width="9" height="9" viewBox="0 0 10 10"><path d="M2 3.5l3 3 3-3" stroke="#888" strokeWidth="1.6" fill="none"/></svg>
                  </div>
                  {openMenu === 'font' && (
                    <div onMouseDown={ev => ev.stopPropagation()} style={{ position: 'fixed', top: menuPos.top, left: menuPos.left, zIndex: 99999, background: '#fff', border: '1px solid #ccc', borderRadius: 3, boxShadow: '0 6px 24px rgba(0,0,0,0.16)', width: 230, maxHeight: 380, overflowY: 'auto' }}>
                      <div style={{ padding: 6, borderBottom: '1px solid #eee', position: 'sticky', top: 0, background: '#fff', zIndex: 2 }}>
                        <input
                          placeholder="Search fonts…"
                          value={fontSearch}
                          onChange={ev => setFontSearch(ev.target.value)}
                          autoFocus
                          style={{ width: '100%', height: 24, fontSize: 11.5, border: '1px solid #cbd5e1', borderRadius: 3, padding: '0 6px', boxSizing: 'border-box' }}
                        />
                      </div>
                      {FONT_GROUPS.map(grp => {
                        const filtered = grp.fonts.filter(f => f.toLowerCase().includes(fontSearch.toLowerCase()))
                        if (filtered.length === 0) return null
                        return (
                          <div key={grp.label}>
                            <div style={{ fontSize: 9.5, fontWeight: 700, color: '#888', padding: '5px 10px 2px', textTransform: 'uppercase', letterSpacing: 0.5, background: '#f7f7f7', borderBottom: '1px solid #eee' }}>{grp.label}</div>
                            {filtered.map(f => (
                              <div key={f} onMouseDown={ev => { ev.preventDefault(); setFontFamily(f); setOpenMenu(null); (e.chain().focus() as any).setFontFamily(f).run() }}
                                style={{ padding: '4px 12px', fontSize: 13, fontFamily: f, cursor: 'pointer', background: fontFamily === f ? '#EDE9FE' : 'transparent', color: fontFamily === f ? '#6D28D9' : '#1f1f1f' }}
                                onMouseOver={ev => { if (fontFamily !== f) ev.currentTarget.style.background = '#f0f4ff' }}
                                onMouseOut={ev => { if (fontFamily !== f) ev.currentTarget.style.background = 'transparent' }}
                              >{f}</div>
                            ))}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* Font size dropdown */}
                <div ref={sizeRef} style={{ position: 'relative' }}>
                  <div
                    onMouseDown={ev => { ev.preventDefault(); openDropdown('size', ev) }}
                    style={{ height: 22, width: 44, border: '1px solid #aaa', borderRadius: 2, padding: '0 4px', background: '#fff', fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', userSelect: 'none', boxSizing: 'border-box' }}
                  >
                    <span>{fontSize}</span>
                    <svg width="8" height="8" viewBox="0 0 10 10"><path d="M2 3.5l3 3 3-3" stroke="#888" strokeWidth="1.6" fill="none"/></svg>
                  </div>
                  {openMenu === 'size' && (
                    <div onMouseDown={ev => ev.stopPropagation()} style={{ position: 'fixed', top: menuPos.top, left: menuPos.left, zIndex: 99999, background: '#fff', border: '1px solid #ccc', borderRadius: 3, boxShadow: '0 6px 20px rgba(0,0,0,0.14)', width: 64, maxHeight: 240, overflowY: 'auto' }}>
                      {SIZES.map(s => (
                        <div key={s} onMouseDown={ev => { ev.preventDefault(); setFontSize(s); setOpenMenu(null); (e.chain().focus() as any).setFontSize(s).run() }}
                          style={{ padding: '3px 10px', fontSize: 12, cursor: 'pointer', background: fontSize === s ? '#EDE9FE' : 'transparent', color: fontSize === s ? '#6D28D9' : '#1f1f1f' }}
                          onMouseOver={ev => { if (fontSize !== s) ev.currentTarget.style.background = '#f0f4ff' }}
                          onMouseOut={ev => { if (fontSize !== s) ev.currentTarget.style.background = 'transparent' }}
                        >{s}</div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Increase / Decrease / Change Case / Clear */}
                <IB onClick={() => { const n = String(Math.min(72, (+fontSize || 11) + 1)); setFontSize(n); (e.chain().focus() as any).setFontSize(n).run() }} title="Increase Font Size">
                  <svg width="14" height="14" viewBox="0 0 20 20"><text x="1" y="13" fontSize="10" fill="currentColor" stroke="none" fontWeight="bold">A</text><path d="M13 8l3-3 3 3" stroke="currentColor" strokeWidth="1.6" fill="none"/></svg>
                </IB>
                <IB onClick={() => { const n = String(Math.max(6, (+fontSize || 11) - 1)); setFontSize(n); (e.chain().focus() as any).setFontSize(n).run() }} title="Decrease Font Size">
                  <svg width="14" height="14" viewBox="0 0 20 20"><text x="1" y="13" fontSize="10" fill="currentColor" stroke="none" fontWeight="bold">A</text><path d="M13 6l3 3 3-3" stroke="currentColor" strokeWidth="1.6" fill="none"/></svg>
                </IB>
                <IB onClick={ev => openDropdown('case', ev)} active={openMenu === 'case'} title="Change Case">
                  <span style={{ fontSize: 11, fontWeight: 600 }}>Aa</span>
                </IB>
                {openMenu === 'case' && (
                  <div onMouseDown={ev => ev.stopPropagation()} style={menuStyle(menuPos)}>
                    <MenuOption label="Sentence case." onClick={() => changeSelectionCase('sentence')} />
                    <MenuOption label="lowercase" onClick={() => changeSelectionCase('lower')} />
                    <MenuOption label="UPPERCASE" onClick={() => changeSelectionCase('upper')} />
                    <MenuOption label="Capitalize Each Word" onClick={() => changeSelectionCase('title')} />
                    <MenuOption label="tOGGLE cASE" onClick={() => changeSelectionCase('toggle')} />
                  </div>
                )}
                <IB onClick={() => (e.chain().focus() as any).unsetAllMarks().unsetHighlight?.().run()} title="Clear All Formatting">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 11l-6-6-8 8 4 4 10-6z"/><line x1="21" y1="21" x2="10" y2="21"/><line x1="19" y1="3" x2="21" y2="5"/></svg>
                </IB>
              </div>

              {/* Row 2 — B I U▼ S X₂ X² | Effects | A▼ | ab▼ */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <IB onClick={() => e.chain().focus().toggleBold().run()} active={e.isActive('bold')} title="Bold (Ctrl+B)"><strong style={{ fontSize: 13, fontFamily: 'serif' }}>B</strong></IB>
                <IB onClick={() => e.chain().focus().toggleItalic().run()} active={e.isActive('italic')} title="Italic (Ctrl+I)"><em style={{ fontSize: 13, fontFamily: 'serif' }}>I</em></IB>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <IB onClick={() => e.chain().focus().toggleUnderline().run()} active={e.isActive('underline')} title="Underline (Ctrl+U)"><span style={{ fontSize: 12, textDecoration: 'underline' }}>U</span></IB>
                  <DropBtn onClick={ev => openDropdown('underline', ev)} title="Underline Styles" />
                  {openMenu === 'underline' && (
                    <div onMouseDown={ev => ev.stopPropagation()} style={menuStyle(menuPos)}>
                      {[
                        ['solid', 'Single Underline'],
                        ['double', 'Double Underline'],
                        ['dotted', 'Dotted Underline'],
                        ['dashed', 'Dashed Underline'],
                        ['wavy', 'Wavy Underline'],
                      ].map(([style, label]) => (
                        <MenuOption key={style} label={label} onClick={() => {
                          const chain = e.chain().focus() as any
                          if (!e.isActive('underline')) chain.toggleUnderline()
                          chain.setUnderlineVariant?.(style).run()
                          setOpenMenu(null)
                        }} />
                      ))}
                      <MenuOption label="Remove Underline" onClick={() => {
                        const chain = e.chain().focus() as any
                        if (e.isActive('underline')) chain.toggleUnderline()
                        chain.setUnderlineVariant?.(null).run()
                        setOpenMenu(null)
                      }} />
                    </div>
                  )}
                </div>
                <IB onClick={() => e.chain().focus().toggleStrike().run()} active={e.isActive('strike')} title="Strikethrough"><span style={{ fontSize: 11, textDecoration: 'line-through' }}>S</span></IB>
                <IB onClick={() => (e.chain().focus() as any).toggleSubscript?.().run()} active={e.isActive('subscript')} title="Subscript"><span style={{ fontSize: 10 }}>X<sub style={{ fontSize: 7.5 }}>2</sub></span></IB>
                <IB onClick={() => (e.chain().focus() as any).toggleSuperscript?.().run()} active={e.isActive('superscript')} title="Superscript"><span style={{ fontSize: 10 }}>X<sup style={{ fontSize: 7.5 }}>2</sup></span></IB>

                {/* Text Effects & Typography */}
                <IB onClick={ev => openDropdown('effects', ev)} active={openMenu === 'effects'} title="Text Effects and Typography">
                  <span style={{ fontSize: 12, fontWeight: 700, color: '#6D28D9', textShadow: '1px 1px 2px rgba(26,115,232,0.4)' }}>A</span>
                </IB>
                {openMenu === 'effects' && (
                  <div onMouseDown={ev => ev.stopPropagation()} style={menuStyle(menuPos)}>
                    <MenuOption label="None (Clear Effects)" onClick={() => { (e.chain().focus() as any).setTextEffectStyle?.(null).run(); setOpenMenu(null) }} />
                    <MenuOption label="Text Shadow" onClick={() => { (e.chain().focus() as any).setTextEffectStyle?.('text-shadow: 1.5px 1.5px 3px rgba(0,0,0,0.38);').run(); setOpenMenu(null) }} />
                    <MenuOption label="Text Outline" onClick={() => { (e.chain().focus() as any).setTextEffectStyle?.('-webkit-text-stroke: 0.7px #1f3864; color: transparent;').run(); setOpenMenu(null) }} />
                    <MenuOption label="Glow (Blue)" onClick={() => { (e.chain().focus() as any).setTextEffectStyle?.('text-shadow: 0 0 8px rgba(26,115,232,0.8);').run(); setOpenMenu(null) }} />
                    <MenuOption label="Reflection" onClick={() => { (e.chain().focus() as any).setTextEffectStyle?.('text-shadow: 0 10px 4px rgba(0,0,0,0.2);').run(); setOpenMenu(null) }} />
                    <MenuOption label="Typography & Spacing…" onClick={() => { setOpenMenu(null); setActiveDialog('font') }} />
                  </div>
                )}

                <div style={{ width: 1, height: 18, background: '#d0d0d0', margin: '0 2px' }}/>

                {/* Font color: A with colored underbar + shared ColorPalettePopover */}
                <div style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
                  <IB onClick={ev => openDropdown('txtClr', ev)} active={openMenu === 'txtClr'} title={`Font Color (${currentTextColor})`}>
                    <span style={{ fontSize: 12, fontWeight: 700, borderBottom: `2.5px solid ${currentTextColor}`, lineHeight: 1, paddingBottom: 1 }}>A</span>
                  </IB>
                  <DropBtn onClick={ev => openDropdown('txtClr', ev)} title="Font Color Palette" />
                  {openMenu === 'txtClr' && (
                    <ColorPalettePopover
                      mode="font"
                      currentColor={currentTextColor}
                      position={menuPos}
                      onSelect={c => {
                        if (c) {
                          setCurrentTextColor(c)
                          e.chain().focus().setColor(c).run()
                        } else {
                          e.chain().focus().unsetColor().run()
                        }
                      }}
                      onClose={() => setOpenMenu(null)}
                    />
                  )}
                </div>

                {/* Text Highlight Color + shared ColorPalettePopover */}
                <div style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
                  <IB
                    onClick={ev => openDropdown('hlClr', ev)}
                    active={openMenu === 'hlClr' || e.isActive('highlight')}
                    title="Text Highlight Color"
                  >
                    <span style={{ fontSize: 11, background: currentHlColor, padding: '0 2px', borderRadius: 1, color: '#000' }}>ab</span>
                  </IB>
                  <DropBtn onClick={ev => openDropdown('hlClr', ev)} title="Highlight Color Palette" />
                  {openMenu === 'hlClr' && (
                    <ColorPalettePopover
                      mode="highlight"
                      currentColor={currentHlColor}
                      position={menuPos}
                      onSelect={c => {
                        const chain = e.chain().focus() as any
                        if (c) {
                          setCurrentHlColor(c)
                          chain.setHighlight({ color: c }).run()
                        } else {
                          chain.unsetHighlight().run()
                        }
                      }}
                      onClose={() => setOpenMenu(null)}
                    />
                  )}
                </div>
              </div>
            </div>
          </RGroup>
          <Sep />

          {/* ── Paragraph ── */}
          <RGroup label="Paragraph" expand={() => setActiveDialog('paragraph')}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {/* Row 1: bullets, numbering, multilevel, indent, sort, pilcrow */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <IB onClick={() => e.chain().focus().toggleBulletList().run()} active={e.isActive('bulletList')} title="Bullets">{ic.bullet}</IB>
                  <DropBtn onClick={ev => openDropdown('bullets', ev)} title="Bullet Library" />
                  {openMenu === 'bullets' && (
                    <div onMouseDown={ev => ev.stopPropagation()} style={menuStyle(menuPos)}>
                      {[
                        ['disc', '● Filled Round Bullets'],
                        ['circle', '○ Open Circle Bullets'],
                        ['square', '■ Square Bullets'],
                        ['"◆ "', '◆ Diamond Bullets'],
                        ['"✓ "', '✓ Checkmark Bullets'],
                      ].map(([lst, label]) => (
                        <MenuOption key={lst} label={label} onClick={() => {
                          const chain = e.chain().focus()
                          if (!e.isActive('bulletList')) chain.toggleBulletList()
                          chain.updateAttributes('bulletList', { listStyleType: lst }).run()
                          setOpenMenu(null)
                        }} />
                      ))}
                      <MenuOption label="No Bullets" onClick={() => {
                        if (e.isActive('bulletList')) e.chain().focus().toggleBulletList().run()
                        setOpenMenu(null)
                      }} />
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <IB onClick={() => e.chain().focus().toggleOrderedList().run()} active={e.isActive('orderedList')} title="Numbering">{ic.ordered}</IB>
                  <DropBtn onClick={ev => openDropdown('numbering', ev)} title="Numbering Library" />
                  {openMenu === 'numbering' && (
                    <div onMouseDown={ev => ev.stopPropagation()} style={menuStyle(menuPos)}>
                      {[
                        ['decimal', '1, 2, 3'],
                        ['upper-alpha', 'A, B, C'],
                        ['lower-alpha', 'a, b, c'],
                        ['upper-roman', 'I, II, III'],
                        ['lower-roman', 'i, ii, iii'],
                      ].map(([lst, label]) => (
                        <MenuOption key={lst} label={label} onClick={() => {
                          const chain = e.chain().focus()
                          if (!e.isActive('orderedList')) chain.toggleOrderedList()
                          chain.updateAttributes('orderedList', { listStyleType: lst }).run()
                          setOpenMenu(null)
                        }} />
                      ))}
                      <MenuOption label="Restart at 1" onClick={() => {
                        e.chain().focus().updateAttributes('orderedList', { start: 1 }).run()
                        setOpenMenu(null)
                      }} />
                      <MenuOption label="Set Numbering Value…" onClick={() => {
                        const val = prompt('Start numbering at:', '1')
                        if (val && !isNaN(Number(val))) {
                          const chain = e.chain().focus()
                          if (!e.isActive('orderedList')) chain.toggleOrderedList()
                          chain.updateAttributes('orderedList', { start: Number(val) }).run()
                        }
                        setOpenMenu(null)
                      }} />
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <IB onClick={() => e.chain().focus().toggleBulletList().run()} title="Multilevel List">{ic.multilevel}</IB>
                  <DropBtn onClick={ev => openDropdown('multilevel', ev)} title="Multilevel List Templates" />
                  {openMenu === 'multilevel' && (
                    <div onMouseDown={ev => ev.stopPropagation()} style={menuStyle(menuPos)}>
                      <MenuOption label="1, 1.1, 1.1.1 (Numeric)" onClick={() => {
                        const chain = e.chain().focus()
                        if (!e.isActive('orderedList')) chain.toggleOrderedList()
                        chain.updateAttributes('orderedList', { listStyleType: 'decimal' }).run()
                        setOpenMenu(null)
                      }} />
                      <MenuOption label="A, 1, a (Alpha-Numeric)" onClick={() => {
                        const chain = e.chain().focus()
                        if (!e.isActive('orderedList')) chain.toggleOrderedList()
                        chain.updateAttributes('orderedList', { listStyleType: 'upper-alpha' }).run()
                        setOpenMenu(null)
                      }} />
                      <MenuOption label="I, A, 1 (Roman-Alpha)" onClick={() => {
                        const chain = e.chain().focus()
                        if (!e.isActive('orderedList')) chain.toggleOrderedList()
                        chain.updateAttributes('orderedList', { listStyleType: 'upper-roman' }).run()
                        setOpenMenu(null)
                      }} />
                      <MenuOption label="Increase List Level (Indent)" onClick={() => { indentParagraph('in'); setOpenMenu(null) }} />
                      <MenuOption label="Decrease List Level (Outdent)" onClick={() => { indentParagraph('out'); setOpenMenu(null) }} />
                    </div>
                  )}
                </div>

                <div style={{ width: 1, height: 18, background: '#d0d0d0', margin: '0 2px' }}/>
                <IB onClick={() => indentParagraph('out')} title="Decrease Indent">{ic.outdent}</IB>
                <IB onClick={() => indentParagraph('in')} title="Increase Indent">{ic.indent}</IB>
                <IB onClick={() => sortParagraphs('asc')} title="Sort A–Z"><span style={{ fontSize: 9.5, fontWeight: 700 }}>A↓</span></IB>
                <IB onClick={() => sortParagraphs('desc')} title="Sort Z–A"><span style={{ fontSize: 9.5, fontWeight: 700 }}>Z↓</span></IB>
                <IB onClick={toggleFormattingMarks} active={showFormatting} title="Show/Hide Formatting Marks (¶)">{ic.pilcrow}</IB>
              </div>

              {/* Row 2: alignment + line spacing + shading + borders */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <IB onClick={() => e.chain().focus().setTextAlign('left').run()} active={e.isActive({ textAlign: 'left' })} title="Align Left (Ctrl+L)">{ic.alignL}</IB>
                <IB onClick={() => e.chain().focus().setTextAlign('center').run()} active={e.isActive({ textAlign: 'center' })} title="Center (Ctrl+E)">{ic.alignC}</IB>
                <IB onClick={() => e.chain().focus().setTextAlign('right').run()} active={e.isActive({ textAlign: 'right' })} title="Align Right (Ctrl+R)">{ic.alignR}</IB>
                <IB onClick={() => e.chain().focus().setTextAlign('justify').run()} active={e.isActive({ textAlign: 'justify' })} title="Justify (Ctrl+J)">{ic.justify}</IB>
                <div style={{ width: 1, height: 18, background: '#d0d0d0', margin: '0 2px' }}/>

                {/* Line spacing dropdown */}
                <div style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
                  <IB onClick={ev => openDropdown('lineSpacing', ev)} active={openMenu === 'lineSpacing'} title="Line and Paragraph Spacing">{ic.lineSpace}</IB>
                  <DropBtn onClick={ev => openDropdown('lineSpacing', ev)} title="Spacing options" />
                  {openMenu === 'lineSpacing' && (
                    <div onMouseDown={ev => ev.stopPropagation()} style={menuStyle(menuPos)}>
                      {[['1.0', '1.0 (Single)'], ['1.08', '1.08'], ['1.15', '1.15'], ['1.5', '1.5'], ['2.0', '2.0 (Double)'], ['2.5', '2.5'], ['3.0', '3.0']].map(([v, label]) => (
                        <MenuOption key={v} label={label} onClick={() => applyLineSpacing(v)} />
                      ))}
                      <div style={{ height: 1, background: '#eee', margin: '3px 0' }} />
                      <MenuOption label="Add Space Before Paragraph" onClick={() => { updateBlockStyles(e, { 'margin-top': '12pt' }); setOpenMenu(null) }} />
                      <MenuOption label="Remove Space Before" onClick={() => { updateBlockStyles(e, { 'margin-top': '0pt' }); setOpenMenu(null) }} />
                      <MenuOption label="Add Space After Paragraph" onClick={() => { updateBlockStyles(e, { 'margin-bottom': '12pt' }); setOpenMenu(null) }} />
                      <MenuOption label="Remove Space After" onClick={() => { updateBlockStyles(e, { 'margin-bottom': '0pt' }); setOpenMenu(null) }} />
                      <MenuOption label="Line Spacing Options…" onClick={() => { setOpenMenu(null); setActiveDialog('paragraph') }} />
                    </div>
                  )}
                </div>

                {/* Shading dropdown using shared ColorPalettePopover */}
                <div style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
                  <IB onClick={ev => openDropdown('shading', ev)} active={openMenu === 'shading'} title="Paragraph Shading">
                    <span style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center' }}>
                      {ic.shading}
                      <span style={{ width: 13, height: 2.5, background: currentShadingColor, marginTop: 1 }} />
                    </span>
                  </IB>
                  <DropBtn onClick={ev => openDropdown('shading', ev)} title="Shading Color Palette" />
                  {openMenu === 'shading' && (
                    <ColorPalettePopover
                      mode="shading"
                      currentColor={currentShadingColor}
                      position={menuPos}
                      onSelect={c => applyShading(c)}
                      onClose={() => setOpenMenu(null)}
                    />
                  )}
                </div>

                {/* Borders dropdown */}
                <div style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
                  <IB onClick={ev => openDropdown('borders', ev)} active={openMenu === 'borders'} title="Borders">{ic.borders}</IB>
                  <DropBtn onClick={ev => openDropdown('borders', ev)} title="Border Options" />
                  {openMenu === 'borders' && (
                    <div onMouseDown={ev => ev.stopPropagation()} style={menuStyle(menuPos)}>
                      {[
                        ['bottom', 'Bottom Border'],
                        ['top', 'Top Border'],
                        ['left', 'Left Border'],
                        ['right', 'Right Border'],
                        ['none', 'No Border'],
                        ['all', 'All Borders'],
                        ['outside', 'Outside Borders'],
                      ].map(([t, label]) => (
                        <MenuOption key={t} label={label} onClick={() => applyBorder(t)} />
                      ))}
                      <div style={{ height: 1, background: '#eee', margin: '3px 0' }} />
                      <MenuOption label="Borders and Shading…" onClick={() => { setOpenMenu(null); setActiveDialog('borders') }} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </RGroup>
          <Sep />

          {/* ── Styles ── */}
          <RGroup label="Styles" expand={() => setActiveDialog('styles')}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, maxWidth: 310 }}>
              <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', maxHeight: 56, overflow: 'hidden' }}>
                {[...BUILTIN_STYLES.slice(0, 7), ...customStyles].slice(0, 8).map(s => (
                  <button key={s.id}
                    onMouseDown={ev => {
                      ev.preventDefault()
                      setActiveStyle(s.label)
                      applyStyleToEditor(e, s)
                    }}
                    style={{
                      padding: '2px 8px',
                      fontSize: s.heading === 1 ? 13 : s.heading === 2 ? 12 : 11,
                      fontWeight: s.bold ? 700 : 400,
                      fontStyle: s.italic ? 'italic' : 'normal',
                      color: s.color || '#1a1a2e',
                      background: activeStyle === s.label ? '#dce8ff' : '#fafafa',
                      border: activeStyle === s.label ? '1.5px solid #6D28D9' : '1px solid #d8d8d8',
                      borderRadius: 3, cursor: 'pointer', whiteSpace: 'nowrap', height: 25,
                      display: 'flex', alignItems: 'center',
                    }}
                    onMouseOver={ev => { if (activeStyle !== s.label) ev.currentTarget.style.background = '#edf2fc' }}
                    onMouseOut={ev => { if (activeStyle !== s.label) ev.currentTarget.style.background = '#fafafa' }}
                  >{s.label}</button>
                ))}
              </div>
            </div>
          </RGroup>
          <Sep />

          {/* ── Editing ── */}
          <RGroup label="Editing" expand={onFindReplace}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1, justifyContent: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <SmBtn onClick={onFindReplace} title="Find (Ctrl+F)" icon={ic.find} label="Find" />
                <DropBtn onClick={ev => openDropdown('findMenu', ev)} title="Find options" />
                {openMenu === 'findMenu' && (
                  <div onMouseDown={ev => ev.stopPropagation()} style={menuStyle(menuPos)}>
                    <MenuOption label="Find…" onClick={() => { setOpenMenu(null); onFindReplace() }} />
                    <MenuOption label="Advanced Find & Navigation…" onClick={() => { setOpenMenu(null); onFindReplace() }} />
                  </div>
                )}
              </div>
              <SmBtn onClick={onFindReplace} title="Replace (Ctrl+H)" icon={ic.replace} label="Replace" />
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <SmBtn onClick={() => e.chain().focus().selectAll().run()} title="Select All (Ctrl+A)" icon={ic.select} label="Select" />
                <DropBtn onClick={ev => openDropdown('select', ev)} title="Select options" />
                {openMenu === 'select' && (
                  <div onMouseDown={ev => ev.stopPropagation()} style={menuStyle(menuPos)}>
                    <MenuOption label="Select All (Ctrl+A)" onClick={() => { e.chain().focus().selectAll().run(); setOpenMenu(null) }} />
                    <MenuOption label="Select Objects (Images)" onClick={() => {
                      let found = false
                      e.state.doc.descendants((node, pos) => {
                        if (!found && node.type.name === 'image') {
                          e.chain().focus().setNodeSelection(pos).run()
                          found = true
                        }
                      })
                      if (!found) toast('No image objects in document')
                      setOpenMenu(null)
                    }} />
                    <MenuOption label="Select Text with Similar Formatting" onClick={() => {
                      e.chain().focus().selectParentNode().run()
                      setOpenMenu(null)
                    }} />
                  </div>
                )}
              </div>
            </div>
          </RGroup>

          {/* Dialogs */}
          <HomeDialogs
            editor={e}
            activeDialog={activeDialog}
            onClose={() => setActiveDialog(null)}
            customStyles={customStyles}
            setCustomStyles={setCustomStyles}
            onActiveStyleChange={setActiveStyle}
          />
        </>)}

        {/* ════ INSERT ════ */}
        {activeTab === 'Insert' && e && (<>
          <RGroup label="Pages">
            <BigBtn onClick={() => e.chain().focus().setHorizontalRule().run()} title="Page Break" icon={<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="12" x2="21" y2="12" strokeDasharray="3 2"/></svg>} label="Page Break" />
          </RGroup>
          <Sep />
          <RGroup label="Tables">
            <BigBtn onClick={() => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} title="Insert Table" icon={ic.table} label="Table" />
          </RGroup>
          <Sep />
          <RGroup label="Illustrations">
            <BigBtn onClick={() => imgRef.current?.click()} title="Insert Picture" icon={ic.image} label="Pictures" />
            <input ref={imgRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={ev => {
              const f = ev.target.files?.[0]; if (!f) return
              const r = new FileReader(); r.onload = () => e.chain().focus().setImage({ src: r.result as string }).run(); r.readAsDataURL(f)
            }}/>
          </RGroup>
          <Sep />
          <RGroup label="Links">
            <BigBtn onClick={() => { const u = prompt('Enter URL:'); if (u) e.chain().focus().setLink({ href: u }).run() }} title="Hyperlink (Ctrl+K)" icon={ic.link} label="Link" />
          </RGroup>
          <Sep />
          <RGroup label="Text">
            <BigBtn onClick={() => e.chain().focus().toggleBlockquote().run()} title="Blockquote" icon={ic.quote} label="Quote" />
            <BigBtn onClick={() => e.chain().focus().setHorizontalRule().run()} title="Horizontal Rule" icon={ic.hr} label="H-Rule" />
          </RGroup>
          <Sep />
          <RGroup label="Symbols">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 2, maxWidth: 170 }}>
              {['©','®','™','→','←','↑','↓','↔','•','…','—','≠','√','∞','≤','≥','°','±'].map(sym => (
                <button key={sym} onMouseDown={ev => { ev.preventDefault(); e.chain().focus().insertContent(sym).run() }}
                  style={{ width: 22, height: 22, fontSize: 12, background: '#fff', border: '1px solid #d0d0d0', borderRadius: 2, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  onMouseOver={el => el.currentTarget.style.background = '#e5e9ec'}
                  onMouseOut={el => el.currentTarget.style.background = '#fff'}
                >{sym}</button>
              ))}
            </div>
          </RGroup>
        </>)}

        {/* ════ LAYOUT ════ */}
        {activeTab === 'Layout' && (<>
          <RGroup label="Page Setup" expand={() => {}}>
            <BigBtn onClick={() => {}} title="Margins"     icon={ic.margin} label="Margins" />
            <BigBtn onClick={() => {}} title="Orientation" icon={<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="2" width="18" height="20" rx="1"/><rect x="6" y="6" width="12" height="1.5" rx="0.75" fill="currentColor" stroke="none"/><rect x="6" y="10" width="8" height="1.5" rx="0.75" fill="currentColor" stroke="none"/></svg>} label="Orientation" />
            <BigBtn onClick={() => {}} title="Paper Size"  icon={<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="2" width="18" height="20" rx="1"/><text x="8" y="14" fontSize="8" fill="currentColor" stroke="none">A4</text></svg>} label="Size" />
            <BigBtn onClick={() => {}} title="Columns"     icon={<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="2" y="3" width="9" height="18" rx="1"/><rect x="13" y="3" width="9" height="18" rx="1"/></svg>} label="Columns" />
          </RGroup>
          <Sep />
          <RGroup label="Paragraph" expand={() => {}}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '2px 0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
                <span style={{ color: '#666', width: 60 }}>Indent Left</span>
                <input type="number" defaultValue={0} min={0} max={120} step={0.5} style={{ width: 52, height: 20, fontSize: 11, border: '1px solid #aaa', borderRadius: 2, padding: '0 4px' }} /> <span style={{ fontSize: 10, color: '#888' }}>cm</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
                <span style={{ color: '#666', width: 60 }}>Spacing</span>
                <input type="number" defaultValue={0} min={0} max={120} step={0.5} style={{ width: 52, height: 20, fontSize: 11, border: '1px solid #aaa', borderRadius: 2, padding: '0 4px' }} /> <span style={{ fontSize: 10, color: '#888' }}>pt</span>
              </div>
            </div>
          </RGroup>
        </>)}

        {/* ════ REFERENCES ════ */}
        {activeTab === 'References' && e && (<>
          <RGroup label="Table of Contents">
            <BigBtn onClick={() => {
              const hs = e.getJSON().content?.filter((n: any) => n.type === 'heading') || []
              alert('Table of Contents:\n' + (hs.map((h: any) => h.content?.[0]?.text).join('\n') || 'No headings found'))
            }} title="Table of Contents" icon={<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><line x1="3" y1="5" x2="21" y2="5"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="6" y1="15" x2="21" y2="15"/><line x1="6" y1="20" x2="21" y2="20"/></svg>} label="TOC" />
          </RGroup>
          <Sep />
          <RGroup label="Footnotes">
            <BigBtn onClick={() => e.chain().focus().insertContent('<sup>[1]</sup>').run()} title="Insert Footnote" icon={<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><line x1="4" y1="20" x2="20" y2="20"/><path d="M12 4v12"/><path d="M8 8l4-4 4 4"/></svg>} label="Footnote" />
          </RGroup>
        </>)}

        {/* ════ REVIEW ════ */}
        {activeTab === 'Review' && e && (<>
          <RGroup label="Proofing">
            <BigBtn onClick={() => alert(`Word count: ${e.getText().trim().split(/\s+/).filter(Boolean).length} words`)} title="Word Count"
              icon={<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 6h16M4 10h16M4 14h8"/></svg>} label="Word Count" />
          </RGroup>
          <Sep />
          <RGroup label="Comments">
            <BigBtn onClick={() => { const sel = window.getSelection()?.toString(); sel && alert('Comment: ' + sel) }} title="New Comment"
              icon={<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>} label="New Comment" />
          </RGroup>
          <Sep />
          <RGroup label="Changes">
            <SmBtn onClick={() => e.chain().focus().undo().run()} title="Undo (Ctrl+Z)"  icon={ic.undo} label="Undo" />
            <SmBtn onClick={() => e.chain().focus().redo().run()} title="Redo (Ctrl+Y)"  icon={ic.redo} label="Redo" />
          </RGroup>
        </>)}

        {/* ════ VIEW ════ */}
        {activeTab === 'View' && (<>
          <RGroup label="Views">
            <BigBtn onClick={() => {}} title="Print Layout" icon={<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="4" y="2" width="16" height="20" rx="1"/></svg>} label="Print Layout" />
            <BigBtn onClick={() => {}} title="Read Mode"    icon={<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>} label="Read Mode" />
          </RGroup>
          <Sep />
          <RGroup label="Show">
            <BigBtn onClick={() => {}} title="Ruler" icon={<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="2" y="8" width="20" height="8" rx="1"/><line x1="6" y1="8" x2="6" y2="13"/><line x1="10" y1="8" x2="10" y2="11"/><line x1="14" y1="8" x2="14" y2="13"/><line x1="18" y1="8" x2="18" y2="11"/></svg>} label="Ruler" />
          </RGroup>
        </>)}

        {/* ════ HELP ════ */}
        {activeTab === 'Help' && (
          <div style={{ padding: '10px 16px', fontSize: 12, color: '#3c4043', maxWidth: 420 }}>
            <div style={{ fontWeight: 700, fontSize: 14, color: '#6D28D9', marginBottom: 10 }}>LivePDF Keyboard Shortcuts</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 24px' }}>
              {[
                ['Ctrl + S', 'Save document'],
                ['Ctrl + Z', 'Undo'],
                ['Ctrl + Y', 'Redo'],
                ['Ctrl + H / F', 'Find & Replace'],
                ['Ctrl + B', 'Bold'],
                ['Ctrl + I', 'Italic'],
                ['Ctrl + U', 'Underline'],
                ['Ctrl + L/E/R/J', 'Align text'],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <code style={{ background: '#f1f3f4', borderRadius: 3, padding: '1px 5px', fontSize: 11, color: '#6D28D9', fontFamily: 'monospace' }}>{k}</code>
                  <span style={{ fontSize: 11, color: '#5f6368' }}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

function menuStyle(pos: { top: number; left: number }): React.CSSProperties {
  return {
    position: 'fixed',
    top: pos.top,
    left: pos.left,
    zIndex: 99999,
    background: '#fff',
    border: '1px solid #cbd5e1',
    borderRadius: 4,
    boxShadow: '0 8px 24px rgba(0,0,0,0.16)',
    minWidth: 165,
    padding: '4px 0',
  }
}

function MenuOption({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <div
      onMouseDown={ev => { ev.preventDefault(); onClick() }}
      style={{ padding: '5px 12px', fontSize: 12, cursor: 'pointer', color: '#1f2937', whiteSpace: 'nowrap' }}
      onMouseOver={ev => (ev.currentTarget.style.background = '#eef4ff')}
      onMouseOut={ev => (ev.currentTarget.style.background = 'transparent')}
    >
      {label}
    </div>
  )
}
