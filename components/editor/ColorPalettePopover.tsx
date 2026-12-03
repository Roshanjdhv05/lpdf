'use client'
import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'

export const THEME_COLOR_COLUMNS: string[][] = [
  ['#ffffff', '#f2f2f2', '#d8d8d8', '#bfbfbf', '#a5a5a5', '#7f7f7f'],
  ['#000000', '#7f7f7f', '#595959', '#3f3f3f', '#262626', '#0d0d0d'],
  ['#e7e6e6', '#d0cece', '#aeaaaa', '#757070', '#3a3838', '#161616'],
  ['#44546a', '#d6dce4', '#adb9ca', '#8497b0', '#333f4f', '#222a35'],
  ['#4472c4', '#d9e1f2', '#b4c6e7', '#8ea9db', '#305496', '#203764'],
  ['#ed7d31', '#fce4d6', '#f8cbad', '#f4b084', '#c65911', '#833c0c'],
  ['#a5a5a5', '#ededed', '#dbdbdb', '#c9c9c9', '#7b7b7b', '#525252'],
  ['#ffc000', '#fff2cc', '#ffe699', '#ffd966', '#bf8f00', '#806000'],
  ['#5b9bd5', '#ddebf7', '#bdd7ee', '#9bc2e6', '#2f75b5', '#1f4e78'],
  ['#70ad47', '#e2efda', '#c6e0b4', '#a9d08e', '#548235', '#375623'],
]

export const STANDARD_COLORS = [
  '#c00000', '#ff0000', '#ffc000', '#ffff00', '#92d050',
  '#00b050', '#00b0f0', '#0070c0', '#002060', '#7030a0',
]

export const HIGHLIGHT_COLORS: { name: string; color: string }[] = [
  { name: 'Yellow', color: '#ffff00' },
  { name: 'Bright Green', color: '#00ff00' },
  { name: 'Turquoise', color: '#00ffff' },
  { name: 'Pink', color: '#ff00ff' },
  { name: 'Blue', color: '#0000ff' },
  { name: 'Red', color: '#ff0000' },
  { name: 'Dark Blue', color: '#000080' },
  { name: 'Teal', color: '#008080' },
  { name: 'Violet', color: '#800080' },
  { name: 'Dark Red', color: '#800000' },
  { name: 'Dark Yellow', color: '#808000' },
  { name: 'Light Gray', color: '#c0c0c0' },
]

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim()
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16)
    const g = parseInt(clean[1] + clean[1], 16)
    const b = parseInt(clean[2] + clean[2], 16)
    return { r: isNaN(r) ? 0 : r, g: isNaN(g) ? 0 : g, b: isNaN(b) ? 0 : b }
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    return { r: isNaN(r) ? 0 : r, g: isNaN(g) ? 0 : g, b: isNaN(b) ? 0 : b }
  }
  return { r: 0, g: 0, b: 0 }
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n || 0)))
  return '#' + [clamp(r), clamp(g), clamp(b)].map(v => v.toString(16).padStart(2, '0')).join('')
}

const RECENT_KEY = 'livepdf_recent_colors'

export function getRecentColors(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(RECENT_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function pushRecentColor(color: string) {
  if (typeof window === 'undefined' || !color || color === 'none') return
  try {
    const prev = getRecentColors().filter(c => c.toLowerCase() !== color.toLowerCase())
    const next = [color, ...prev].slice(0, 10)
    localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch {}
}

interface ColorPalettePopoverProps {
  mode: 'font' | 'highlight' | 'shading' | 'border'
  currentColor?: string
  onSelect: (color: string | null) => void
  onClose: () => void
  position?: { top: number; left: number }
}

export default function ColorPalettePopover({
  mode,
  currentColor = '#000000',
  onSelect,
  onClose,
  position,
}: ColorPalettePopoverProps) {
  const [recentColors, setRecentColors] = useState<string[]>([])
  const [showCustom, setShowCustom] = useState(false)
  const [hexInput, setHexInput] = useState(currentColor.startsWith('#') ? currentColor : '#1a73e8')
  const [rgb, setRgb] = useState(() => hexToRgb(currentColor.startsWith('#') ? currentColor : '#1a73e8'))

  useEffect(() => {
    setRecentColors(getRecentColors())
  }, [])

  const pickColor = (c: string | null) => {
    if (c) pushRecentColor(c)
    onSelect(c)
    onClose()
  }

  const handleHexChange = (val: string) => {
    setHexInput(val)
    if (/^#[0-9a-fA-F]{6}$/.test(val)) {
      setRgb(hexToRgb(val))
    }
  }

  const handleRgbChange = (channel: 'r' | 'g' | 'b', val: number) => {
    const next = { ...rgb, [channel]: Math.max(0, Math.min(255, val || 0)) }
    setRgb(next)
    setHexInput(rgbToHex(next.r, next.g, next.b))
  }

  const resetLabel = mode === 'font' || mode === 'border' ? 'Automatic' : 'No Color'

  const content = (
    <div
      data-ribbon-menu-content="true"
      onMouseDown={e => e.stopPropagation()}
      style={{
        position: position ? 'fixed' : 'absolute',
        top: position ? position.top : 28,
        left: position ? position.left : 0,
        zIndex: 999999,
        background: '#fff',
        border: '1px solid #c8c8c8',
        borderRadius: 4,
        boxShadow: '0 8px 28px rgba(0,0,0,0.18)',
        padding: 8,
        width: 222,
        fontFamily: "'Segoe UI', system-ui, sans-serif",
      }}
    >
      {/* Automatic / No Color */}
      <button
        type="button"
        onMouseDown={e => { e.preventDefault(); pickColor(null) }}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '4px 6px',
          background: '#fafafa',
          border: '1px solid #ddd',
          borderRadius: 3,
          cursor: 'pointer',
          fontSize: 11.5,
          color: '#1f1f1f',
          marginBottom: 8,
        }}
        onMouseOver={e => (e.currentTarget.style.background = '#eef4ff')}
        onMouseOut={e => (e.currentTarget.style.background = '#fafafa')}
      >
        <span style={{
          width: 14,
          height: 14,
          border: '1px solid #999',
          background: mode === 'font' || mode === 'border' ? '#000' : 'transparent',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 9,
          color: '#666',
        }}>
          {mode === 'highlight' || mode === 'shading' ? '✕' : ''}
        </span>
        <span>{resetLabel}</span>
      </button>

      {mode === 'highlight' && (
        <>
          <div style={{ fontSize: 10.5, fontWeight: 600, color: '#555', marginBottom: 4 }}>
            Standard Highlight Colors
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 4, marginBottom: 8 }}>
            {HIGHLIGHT_COLORS.map(h => (
              <button
                key={h.name}
                type="button"
                title={h.name}
                onMouseDown={e => { e.preventDefault(); pickColor(h.color) }}
                style={{
                  width: 28,
                  height: 22,
                  background: h.color,
                  border: '1px solid #ccc',
                  borderRadius: 2,
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
        </>
      )}

      {/* Theme Colors */}
      <div style={{ fontSize: 10.5, fontWeight: 600, color: '#555', marginBottom: 4 }}>
        Theme Colors
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 3, marginBottom: 8 }}>
        {[0, 1, 2, 3, 4, 5].map(row =>
          THEME_COLOR_COLUMNS.map((col, colIdx) => {
            const c = col[row]
            return (
              <button
                key={`${colIdx}-${row}`}
                type="button"
                title={c}
                onMouseDown={e => { e.preventDefault(); pickColor(c) }}
                style={{
                  width: 17,
                  height: 15,
                  background: c,
                  border: c === '#ffffff' ? '1px solid #ccc' : '1px solid rgba(0,0,0,0.08)',
                  borderRadius: 1,
                  cursor: 'pointer',
                  padding: 0,
                }}
              />
            )
          })
        )}
      </div>

      {/* Standard Colors */}
      <div style={{ fontSize: 10.5, fontWeight: 600, color: '#555', marginBottom: 4 }}>
        Standard Colors
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: 3, marginBottom: 8 }}>
        {STANDARD_COLORS.map(c => (
          <button
            key={c}
            type="button"
            title={c}
            onMouseDown={e => { e.preventDefault(); pickColor(c) }}
            style={{
              width: 17,
              height: 16,
              background: c,
              border: '1px solid rgba(0,0,0,0.12)',
              borderRadius: 1,
              cursor: 'pointer',
              padding: 0,
            }}
          />
        ))}
      </div>

      {/* Recent Colors */}
      {recentColors.length > 0 && (
        <>
          <div style={{ fontSize: 10.5, fontWeight: 600, color: '#555', marginBottom: 4 }}>
            Recent Colors
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, marginBottom: 8 }}>
            {recentColors.map(c => (
              <button
                key={c}
                type="button"
                title={c}
                onMouseDown={e => { e.preventDefault(); pickColor(c) }}
                style={{
                  width: 17,
                  height: 16,
                  background: c,
                  border: '1px solid #ccc',
                  borderRadius: 1,
                  cursor: 'pointer',
                  padding: 0,
                }}
              />
            ))}
          </div>
        </>
      )}

      {/* More Colors toggle */}
      <button
        type="button"
        onMouseDown={e => { e.preventDefault(); setShowCustom(v => !v) }}
        style={{
          width: '100%',
          padding: '5px 6px',
          fontSize: 11.5,
          textAlign: 'left',
          background: showCustom ? '#eef4ff' : 'transparent',
          border: 'none',
          borderTop: '1px solid #eee',
          cursor: 'pointer',
          color: '#1a73e8',
          fontWeight: 500,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span>More Colors…</span>
        <span>{showCustom ? '▲' : '▼'}</span>
      </button>

      {showCustom && (
        <div style={{ paddingTop: 8, borderTop: '1px solid #eee', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(hexInput) ? hexInput : '#1a73e8'}
              onChange={e => handleHexChange(e.target.value)}
              style={{ width: 32, height: 26, border: '1px solid #ccc', padding: 0, cursor: 'pointer', background: 'none' }}
            />
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: 9.5, color: '#666', display: 'block' }}>HEX</label>
              <input
                type="text"
                value={hexInput}
                onChange={e => handleHexChange(e.target.value)}
                style={{ width: '100%', height: 22, fontSize: 11, border: '1px solid #ccc', borderRadius: 2, padding: '0 4px', boxSizing: 'border-box' }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4 }}>
            {(['r', 'g', 'b'] as const).map(ch => (
              <div key={ch}>
                <label style={{ fontSize: 9.5, color: '#666', textTransform: 'uppercase', display: 'block' }}>{ch}</label>
                <input
                  type="number"
                  min={0}
                  max={255}
                  value={rgb[ch]}
                  onChange={e => handleRgbChange(ch, Number(e.target.value))}
                  style={{ width: '100%', height: 22, fontSize: 11, border: '1px solid #ccc', borderRadius: 2, padding: '0 4px', boxSizing: 'border-box' }}
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onMouseDown={e => {
              e.preventDefault()
              const finalHex = /^#[0-9a-fA-F]{6}$/.test(hexInput) ? hexInput : rgbToHex(rgb.r, rgb.g, rgb.b)
              pickColor(finalHex)
            }}
            style={{
              height: 24,
              background: '#1a73e8',
              color: '#fff',
              border: 'none',
              borderRadius: 3,
              fontSize: 11.5,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Apply Custom Color
          </button>
        </div>
      )}
    </div>
  )

  if (position && typeof document !== 'undefined') {
    return createPortal(content, document.body)
  }
  return content
}
