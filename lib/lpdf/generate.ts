export interface LpdfDoc {
  id: string
  title: string
  content: string
  author?: string | null
  category?: string | null
  version: number
  updated_at: string
  appUrl?: string
  headerText?: string
  footerText?: string
}

export function buildSnapshotHTML(doc: LpdfDoc): string {
  const appUrl = doc.appUrl || process.env.NEXT_PUBLIC_APP_URL || 'https://livepdf.app'
  const syncUrl = `${appUrl}/api/doc/${doc.id}`
  // Detect PDF-converted content (produced by convertPdfToLiveHtml)
  const isPdf = doc.content.includes('data-lpdf-source="pdf"')

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(doc.title)}</title>
<meta name="lpdf:id" content="${doc.id}">
<meta name="lpdf:version" content="${doc.version}">
<meta name="lpdf:sync" content="${syncUrl}">
<style>
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html, body { height: 100%; }
body {
  font-family: 'Segoe UI', system-ui, sans-serif;
  background: #525659;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* ── Toolbar ── */
#toolbar {
  flex-shrink: 0;
  height: 40px;
  background: #323639;
  display: flex;
  align-items: center;
  padding: 0 8px;
  user-select: none;
  -webkit-user-select: none;
  position: relative;
  z-index: 300;
}
.tb-sep { width:1px; height:20px; background:rgba(255,255,255,0.15); margin:0 5px; flex-shrink:0; }
.tb-btn {
  width:32px; height:32px; display:flex; align-items:center; justify-content:center;
  background:none; border:none; border-radius:4px; color:#d4d4d4; cursor:pointer;
  flex-shrink:0; position:relative; transition: background .12s;
}
.tb-btn:hover { background:rgba(255,255,255,0.1); }
.tb-btn.active { background:#0078d4; color:#fff; }
.tb-btn.active:hover { background:#006cbd; }
#tb-filename {
  color:#e8e8e8; font-size:12.5px; margin:0 6px 0 4px;
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
  max-width:260px; flex-shrink:1;
}
.page-input {
  width:32px; height:24px; background:#3d4144; border:1px solid #5a5d60;
  color:#e8e8e8; font-size:12px; text-align:center; border-radius:2px; outline:none;
  font-family:inherit;
}
.page-input:focus { border-color:#0078d4; }
.zoom-input {
  width:48px; height:24px; background:#3d4144; border:1px solid #5a5d60;
  color:#e8e8e8; font-size:12px; text-align:center; border-radius:2px; outline:none;
  font-family:inherit;
}
.page-of { color:#b0b0b0; font-size:12px; white-space:nowrap; }
#tb-right { margin-left:auto; display:flex; align-items:center; gap:1px; flex-shrink:0; }
#tb-sync { display:flex; align-items:center; gap:5px; padding:2px 7px; flex-shrink:0; }
#sync-dot { width:6px; height:6px; border-radius:50%; background:#4ade80; }
#sync-label { font-size:11px; color:#8ecf8e; }

/* ── Second toolbar row: annotation tools ── */
#anno-bar {
  flex-shrink:0;
  height: 36px;
  background: #2a2d2f;
  border-bottom: 1px solid #1e2022;
  display: flex;
  align-items: center;
  padding: 0 10px;
  gap: 4px;
  user-select:none;
}
#anno-bar.hidden { display:none; }
.anno-label { color:#999; font-size:11px; margin-right:4px; white-space:nowrap; }

/* Color swatches */
.swatch {
  width:18px; height:18px; border-radius:50%; cursor:pointer;
  border:2px solid transparent; flex-shrink:0; transition: transform .1s;
}
.swatch:hover { transform:scale(1.2); }
.swatch.selected { border-color:#fff; transform:scale(1.15); }

/* Thickness slider */
#thickness-slider {
  -webkit-appearance:none; appearance:none;
  width:80px; height:4px; border-radius:2px;
  background:#555; outline:none; cursor:pointer;
}
#thickness-slider::-webkit-slider-thumb {
  -webkit-appearance:none; width:14px; height:14px;
  border-radius:50%; background:#d4d4d4; cursor:pointer;
}
.anno-sep { width:1px; height:20px; background:rgba(255,255,255,0.12); margin:0 6px; }

/* ── Viewer / scroll area ── */
#viewer {
  flex:1; overflow-y:auto; overflow-x:auto;
  padding:24px 0 48px;
  display:flex;
  flex-direction:column;
  align-items:center;
}
#pages-wrap {
  display:flex;
  flex-direction:row;
  gap:16px;
  align-items:flex-start;
  justify-content:center;
}
#pages-wrap.single { flex-direction:column; align-items:center; }

/* ── A4 page ── */
.page-wrap {
  position:relative;
  flex-shrink:0;
}
.page {
  width:794px;
  min-height:1123px;
  background:#fff;
  padding:96px 96px 112px;
  box-shadow:0 2px 12px rgba(0,0,0,0.5), 0 0 0 1px rgba(0,0,0,0.3);
  position:relative;
}
/* Draw canvas sits on top of page */
.draw-canvas {
  position:absolute;
  top:0; left:0;
  width:100%; height:100%;
  pointer-events:none;
  z-index:10;
}
.draw-canvas.active { pointer-events:all; cursor:crosshair; }

/* ── Doc typography ── */
.doc-body {
  font-family:'Calibri','Segoe UI',Arial,sans-serif;
  font-size:11pt; line-height:1.5; color:#000;
  position:relative; z-index:1;
}
.doc-body h1 { font-size:20pt;font-weight:700;color:#2f3f8c;margin:0 0 6pt;line-height:1.15 }
.doc-body h2 { font-size:14pt;font-weight:700;color:#2f3f8c;margin:14pt 0 4pt }
.doc-body h3 { font-size:12pt;font-weight:700;color:#1f3864;margin:10pt 0 3pt }
.doc-body h4 { font-size:11pt;font-weight:700;margin:8pt 0 2pt }
.doc-body p  { margin:0 0 8pt }
.doc-body ul,.doc-body ol { margin:0 0 8pt 24pt }
.doc-body li { margin-bottom:2pt }
.doc-body strong { font-weight:700 }
.doc-body em { font-style:italic }
.doc-body u  { text-decoration:underline }
.doc-body s  { text-decoration:line-through }
.doc-body a  { color:#0563c1;text-decoration:underline }
.doc-body blockquote { border-left:3px solid #c7c7c7;margin:8pt 0 8pt 12pt;padding:4pt 12pt;color:#555;font-style:italic }
.doc-body table { border-collapse:collapse;width:100%;margin:8pt 0;font-size:10pt }
.doc-body th { background:#d6e4f0;font-weight:700;text-align:left;padding:5pt 8pt;border:1px solid #aec6d4;color:#17375e }
.doc-body td { padding:4pt 8pt;border:1px solid #d0d0d0;vertical-align:top }
.doc-body tr:nth-child(even) td { background:#f4f8fb }
.doc-body code { font-family:'Consolas',monospace;font-size:9.5pt;background:#f3f3f3;padding:1pt 4pt;border-radius:2px;color:#333 }
.doc-body pre  { background:#f8f8f8;border:1px solid #e0e0e0;padding:10pt 12pt;border-radius:3px;overflow-x:auto;margin:8pt 0 }
.doc-body pre code { background:none;padding:0 }
.doc-body hr { border:none;border-top:1px solid #d0d0d0;margin:12pt 0 }
.doc-body img { max-width:100% }
.page-num { position:absolute;bottom:32px;left:96px;right:96px;text-align:center;font-size:9pt;color:#aaa;font-family:'Calibri',Arial,sans-serif; }
.doc-header { padding:12px 96px 8px; font-size:9pt; color:#666; font-family:'Calibri',Arial,sans-serif; border-bottom:1px dashed #c8c8c8; }
.doc-footer { padding:8px 96px 12px; font-size:9pt; color:#666; font-family:'Calibri',Arial,sans-serif; border-top:1px dashed #c8c8c8; }

/* ── PDF-sourced multi-page content ── */
.lpdf-pdf-pages { display:flex; flex-direction:column; align-items:center; gap:16px; }
.lpdf-pdf-page {
  position:relative; flex-shrink:0;
  background:#fff;
  box-shadow:0 2px 12px rgba(0,0,0,0.5), 0 0 0 1px rgba(0,0,0,0.3);
  overflow:hidden;
}
.lpdf-pdf-bg { display:block; width:100%; height:100%; object-fit:contain; user-select:none; -webkit-user-select:none; }
.lpdf-pdf-text-layer {
  position:absolute; top:0; left:0; width:100%; height:100%;
  overflow:hidden; pointer-events:none; z-index:2;
}
.lpdf-pdf-span {
  position:absolute; white-space:pre-wrap;
  cursor:text; pointer-events:all;
  user-select:text; -webkit-user-select:text;
}
.lpdf-pdf-span::selection { background:rgba(26,115,232,0.3); }
.lpdf-pdf-img { pointer-events:none; user-select:none; }
.lpdf-pdf-rect { pointer-events:none; }
/* highlight marks overlaid on PDF text */
mark.lpdf-hl { background:rgba(255,224,102,0.55); color:transparent; border-radius:2px; }

/* Highlight tooltip (color picker when text selected) */
#hl-tooltip {
  position:fixed; display:none; z-index:9999;
  background:#2c2f31; border:1px solid #484b4d;
  border-radius:6px; padding:6px 10px;
  box-shadow:0 4px 16px rgba(0,0,0,0.5);
  align-items:center; gap:6px;
}
#hl-tooltip.show { display:flex; }
#hl-tooltip .hw { font-size:11px; color:#bbb; margin-right:2px; white-space:nowrap; }

/* Page view dropdown */
#pv-dropdown {
  position:absolute; top:40px; right:200px;
  background:#2c2f31; border:1px solid #484b4d;
  border-radius:6px; padding:12px;
  box-shadow:0 4px 16px rgba(0,0,0,0.5);
  z-index:999; display:none; min-width:220px;
}
#pv-dropdown.show { display:block; }
#pv-dropdown h4 { color:#ccc; font-size:12px; margin-bottom:10px; font-weight:600; }
.pv-opts { display:flex; gap:8px; margin-bottom:10px; }
.pv-opt {
  display:flex; flex-direction:column; align-items:center; gap:5px;
  background:#3a3d3f; border:2px solid transparent; border-radius:5px;
  padding:8px 14px; cursor:pointer; color:#ccc; font-size:11px;
  transition: all .15s;
}
.pv-opt:hover { background:#444; }
.pv-opt.selected { border-color:#0078d4; color:#fff; }
.pv-opt svg { opacity:.8; }
.pv-toggle-row { display:flex; align-items:center; justify-content:space-between; color:#bbb; font-size:12px; }
.toggle-sw {
  width:34px; height:18px; background:#555; border-radius:9px; cursor:pointer;
  position:relative; transition:background .2s;
}
.toggle-sw.on { background:#0078d4; }
.toggle-sw::after {
  content:''; position:absolute; top:2px; left:2px;
  width:14px; height:14px; border-radius:50%; background:#fff;
  transition:left .2s;
}
.toggle-sw.on::after { left:18px; }

/* Hamburger dropdown */
#ctx-menu {
  position:absolute; top:40px; left:8px; z-index:999;
  background:#2c2f31; border:1px solid #484b4d;
  border-radius:4px; box-shadow:0 4px 16px rgba(0,0,0,0.5);
  min-width:180px; padding:4px 0; display:none;
}
#ctx-menu.show { display:block; }
.ctx-item {
  padding:8px 16px; color:#d4d4d4; font-size:13px;
  cursor:pointer; display:flex; align-items:center; gap:10px;
}
.ctx-item:hover { background:rgba(255,255,255,0.08); }

@keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.4;transform:scale(.8)} }

/* Scrollbar */
#viewer::-webkit-scrollbar { width:8px; }
#viewer::-webkit-scrollbar-track { background:#3a3d40; }
#viewer::-webkit-scrollbar-thumb { background:#686b6e; border-radius:4px; }

@media print {
  body { background:#fff;overflow:visible;display:block; }
  #toolbar,#anno-bar { display:none!important; }
  #viewer { overflow:visible;padding:0;display:block; }
  .page { width:100%;min-height:0;box-shadow:none;padding:15mm 20mm 20mm; }
  .draw-canvas { display:none; }
  @page { size:A4;margin:0; }
}
</style>
</head>
<body>

<!-- ══ MAIN TOOLBAR ══ -->
<div id="toolbar">

  <!-- Hamburger -->
  <button class="tb-btn" id="btn-menu" title="Menu">
    <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
      <rect x="2" y="4"    width="14" height="1.5" rx=".75"/>
      <rect x="2" y="8.25" width="14" height="1.5" rx=".75"/>
      <rect x="2" y="12.5" width="14" height="1.5" rx=".75"/>
    </svg>
  </button>

  <span id="tb-filename">${escapeHtml(doc.title)}.lpdf</span>
  <div class="tb-sep"></div>

  <!-- Page counter -->
  <input class="page-input" id="page-input" type="text" value="1" readonly title="Page"/>
  <span class="page-of">&nbsp;/ <span id="page-total">1</span></span>
  <div class="tb-sep"></div>

  <!-- Zoom -->
  <button class="tb-btn" id="btn-zoom-out" title="Zoom out">
    <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
      <path d="M6.5 1a5.5 5.5 0 1 0 3.47 9.73l3.4 3.4a.75.75 0 1 0 1.06-1.06l-3.4-3.4A5.5 5.5 0 0 0 6.5 1zm-4 5.5a4 4 0 1 1 8 0 4 4 0 0 1-8 0zM3.75 6a.75.75 0 0 0 0 1.5h5.5a.75.75 0 0 0 0-1.5z"/>
    </svg>
  </button>
  <input class="zoom-input" id="zoom-input" value="100%"/>
  <button class="tb-btn" id="btn-zoom-in" title="Zoom in">
    <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
      <path d="M6.5 1a5.5 5.5 0 1 0 3.47 9.73l3.4 3.4a.75.75 0 1 0 1.06-1.06l-3.4-3.4A5.5 5.5 0 0 0 6.5 1zm-4 5.5a4 4 0 1 1 8 0 4 4 0 0 1-8 0zM6.5 3.75a.75.75 0 0 1 .75.75V6h1.5a.75.75 0 0 1 0 1.5H7.25V9a.75.75 0 0 1-1.5 0V7.5H4.25a.75.75 0 0 1 0-1.5H5.75V4.5a.75.75 0 0 1 .75-.75z"/>
    </svg>
  </button>
  <div class="tb-sep"></div>

  <!-- Annotation tool buttons -->
  <!-- Highlight toggle -->
  <button class="tb-btn" id="btn-highlight" title="Highlight text">
    <svg width="16" height="16" viewBox="0 0 20 20" fill="currentColor">
      <path d="M13.5 2a1 1 0 0 1 .707.293l3.5 3.5a1 1 0 0 1 0 1.414l-8 8A1 1 0 0 1 9 15.5H5.5a1 1 0 0 1-1-1V11a1 1 0 0 1 .293-.707l8-8A1 1 0 0 1 13.5 2zM6.5 11.414V13.5h2.086l7-7L13.5 4.414l-7 7zM3 17.5h14a.5.5 0 0 1 0 1H3a.5.5 0 0 1 0-1z"/>
    </svg>
  </button>

  <!-- Draw/pencil toggle -->
  <button class="tb-btn" id="btn-draw" title="Draw / Pencil">
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
      <path d="M11.013 1.427a1.75 1.75 0 0 1 2.474 0l1.086 1.086a1.75 1.75 0 0 1 0 2.474l-8.61 8.61c-.21.21-.47.364-.756.445l-3.251.93a.75.75 0 0 1-.927-.928l.929-3.25c.081-.286.235-.547.445-.758l8.61-8.61zm1.414 1.06a.25.25 0 0 0-.354 0L10.811 3.75l1.439 1.44 1.263-1.263a.25.25 0 0 0 0-.354zm-2.56 3.498-1.439-1.44-6.289 6.29a.25.25 0 0 0-.064.108l-.558 1.953 1.953-.558a.249.249 0 0 0 .108-.064z"/>
    </svg>
  </button>

  <!-- Eraser -->
  <button class="tb-btn" id="btn-erase" title="Erase drawing">
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
      <path d="M3.5 13h9a.75.75 0 0 1 0 1.5h-9A.75.75 0 0 1 3.5 13zM8.78 1.97a.75.75 0 0 0-1.06 0L1.47 8.22a.75.75 0 0 0 0 1.06l3.75 3.75c.146.146.337.22.53.22h4.5a.75.75 0 0 0 .53-.22l3.75-3.75a.75.75 0 0 0 0-1.06L8.78 1.97zm-5.25 7.31 4.47-4.47 4.03 4.03-4.03 4.03H5.59L3.53 9.28z"/>
    </svg>
  </button>

  <!-- Clear all drawings -->
  <button class="tb-btn" id="btn-clear" title="Clear all drawings">
    <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
      <path d="M11 1.75V3h2.25a.75.75 0 0 1 0 1.5H2.75a.75.75 0 0 1 0-1.5H5V1.75C5 .784 5.784 0 6.75 0h2.5C10.216 0 11 .784 11 1.75zm-4.5 0v1.25h3V1.75a.25.25 0 0 0-.25-.25h-2.5a.25.25 0 0 0-.25.25zM4.997 6.5a.75.75 0 1 0-1.498.056l.5 8.5a.75.75 0 1 0 1.498-.056l-.5-8.5zm5.006.056a.75.75 0 1 0-1.498-.056l-.5 8.5a.75.75 0 1 0 1.498.056l.5-8.5z"/>
    </svg>
  </button>

  <div class="tb-sep"></div>

  <!-- Page view toggle -->
  <button class="tb-btn" id="btn-pageview" title="Page view">
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
      <path d="M1.75 1A1.75 1.75 0 0 0 0 2.75v10.5C0 14.216.784 15 1.75 15H7v-1.5H1.75a.25.25 0 0 1-.25-.25V2.75a.25.25 0 0 1 .25-.25H7V1H1.75zM9 1v1.5h5.25a.25.25 0 0 1 .25.25v10.5a.25.25 0 0 1-.25.25H9V15h5.25A1.75 1.75 0 0 0 16 13.25V2.75A1.75 1.75 0 0 0 14.25 1H9z"/>
    </svg>
  </button>

  <!-- Sync -->
  <div id="tb-sync">
    <div id="sync-dot" style="animation:pulse 2.5s ease-in-out infinite"></div>
    <span id="sync-label">LIVE</span>
  </div>

  <!-- Right -->
  <div id="tb-right">
    <button class="tb-btn" title="Print" onclick="window.print()">
      <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
        <path d="M3 2.5A1.5 1.5 0 0 1 4.5 1h7A1.5 1.5 0 0 1 13 2.5V4h.5A2.5 2.5 0 0 1 16 6.5v3A2.5 2.5 0 0 1 13.5 12H13v1.5A1.5 1.5 0 0 1 11.5 15h-7A1.5 1.5 0 0 1 3 13.5V12h-.5A2.5 2.5 0 0 1 0 9.5v-3A2.5 2.5 0 0 1 2.5 4H3zM4.5 2.5v1.5h7V2.5zM3 11h-.5A1 1 0 0 1 1.5 10V6.5A1 1 0 0 1 2.5 5.5h11A1 1 0 0 1 14.5 6.5V10a1 1 0 0 1-1 1H13v2.5h-7V11zm1 0v3h7v-3z"/>
      </svg>
    </button>
    <button class="tb-btn" title="Download" onclick="saveSelf()">
      <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor">
        <path d="M2.75 14A1.75 1.75 0 0 1 1 12.25v-2.5a.75.75 0 0 1 1.5 0v2.5c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25v-2.5a.75.75 0 0 1 1.5 0v2.5A1.75 1.75 0 0 1 13.25 14zM7.25 7.689 4.03 4.47a.749.749 0 1 0-1.06 1.06l4.5 4.5a.749.749 0 0 0 1.06 0l4.5-4.5a.749.749 0 1 0-1.06-1.06L8.75 7.689V1.75a.75.75 0 0 0-1.5 0z"/>
      </svg>
    </button>
  </div>
</div>

<!-- ══ ANNOTATION BAR (shown when highlight or draw is active) ══ -->
<div id="anno-bar" class="hidden">

  <!-- HIGHLIGHT panel -->
  <div id="hl-panel" style="display:flex;align-items:center;gap:5px;">
    <span class="anno-label">Highlight:</span>
    <div class="swatch selected" data-hl="#FFE066" style="background:#FFE066" title="Yellow"></div>
    <div class="swatch" data-hl="#86efac" style="background:#86efac" title="Green"></div>
    <div class="swatch" data-hl="#93c5fd" style="background:#93c5fd" title="Blue"></div>
    <div class="swatch" data-hl="#f9a8d4" style="background:#f9a8d4" title="Pink"></div>
    <div class="swatch" data-hl="#fca5a5" style="background:#fca5a5" title="Red"></div>
    <div class="anno-sep"></div>
    <span style="font-size:11px;color:#999;">Select text on the page to highlight</span>
  </div>

  <!-- DRAW panel -->
  <div id="draw-panel" style="display:none;align-items:center;gap:5px;">
    <span class="anno-label">Pen:</span>
    <div class="swatch selected" data-pen="#e74c3c" style="background:#e74c3c" title="Red"></div>
    <div class="swatch" data-pen="#2563eb" style="background:#2563eb" title="Blue"></div>
    <div class="swatch" data-pen="#16a34a" style="background:#16a34a" title="Green"></div>
    <div class="swatch" data-pen="#f97316" style="background:#f97316" title="Orange"></div>
    <div class="swatch" data-pen="#000000" style="background:#000" title="Black"></div>
    <div class="swatch" data-pen="#ffffff" style="background:#fff;border:1px solid #555" title="White"></div>
    <div class="anno-sep"></div>
    <span class="anno-label">Size:</span>
    <input type="range" id="thickness-slider" min="1" max="20" value="3"/>
    <span id="thickness-val" style="font-size:11px;color:#ccc;min-width:20px;">3</span>
    <div class="anno-sep"></div>
    <span style="font-size:11px;color:#999;">Draw on the page</span>
  </div>

</div>

<!-- ══ PAGE VIEW DROPDOWN ══ -->
<div id="pv-dropdown">
  <h4>Page view</h4>
  <div class="pv-opts">
    <div class="pv-opt selected" id="pv-single" onclick="setPageView('single')">
      <svg width="24" height="30" viewBox="0 0 24 30" fill="none">
        <rect x="3" y="1" width="18" height="28" rx="1.5" fill="#555" stroke="#888" stroke-width="1.5"/>
        <rect x="6" y="6" width="12" height="1.5" rx=".75" fill="#888"/>
        <rect x="6" y="10" width="12" height="1.5" rx=".75" fill="#888"/>
        <rect x="6" y="14" width="8" height="1.5" rx=".75" fill="#888"/>
      </svg>
      Single page
    </div>
    <div class="pv-opt" id="pv-double" onclick="setPageView('double')">
      <svg width="44" height="30" viewBox="0 0 44 30" fill="none">
        <rect x="1" y="1" width="18" height="28" rx="1.5" fill="#555" stroke="#888" stroke-width="1.5"/>
        <rect x="4" y="6" width="12" height="1.5" rx=".75" fill="#888"/>
        <rect x="4" y="10" width="12" height="1.5" rx=".75" fill="#888"/>
        <rect x="25" y="1" width="18" height="28" rx="1.5" fill="#555" stroke="#888" stroke-width="1.5"/>
        <rect x="28" y="6" width="12" height="1.5" rx=".75" fill="#888"/>
        <rect x="28" y="10" width="12" height="1.5" rx=".75" fill="#888"/>
      </svg>
      Two page
    </div>
  </div>
  <div class="pv-toggle-row">
    <span>Show cover page separately</span>
    <div class="toggle-sw" id="cover-toggle" onclick="this.classList.toggle('on')"></div>
  </div>
</div>

<!-- ══ HAMBURGER MENU ══ -->
<div id="ctx-menu">
  <div class="ctx-item" onclick="window.print();closeMenus()">🖨 Print</div>
  <div class="ctx-item" onclick="saveSelf();closeMenus()">💾 Save as .lpdf</div>
  <div style="height:1px;background:rgba(255,255,255,0.1);margin:4px 0"></div>
  <a class="ctx-item" href="${appUrl}/d/${doc.id}" target="_blank" style="text-decoration:none" onclick="closeMenus()">🔗 View online</a>
</div>

<!-- ══ DOCUMENT VIEWER ══ -->
<div id="viewer">
  <div id="pages-wrap" class="single">

    ${isPdf ? `
    <!-- PDF-sourced content: rendered as faithful page images with text overlay -->
    <div class="page-wrap pdf-wrap" id="wrap-1" style="padding:0;background:transparent;box-shadow:none;">
      <div id="lpdf-body" style="background:transparent;">
        ${doc.content}
      </div>
    </div>
    ` : `
    <!-- Page 1 (the document) -->
    <div class="page-wrap" id="wrap-1">
      <div class="page" id="page-1">
        ${doc.headerText ? `<div class="doc-header">${escapeHtml(doc.headerText)}</div>` : ''}
        <div class="doc-body" id="lpdf-body">
          ${doc.content || '<p style="color:#9ca3af;font-style:italic">No content yet.</p>'}
        </div>
        ${doc.footerText ? `<div class="doc-footer">${escapeHtml(doc.footerText)}</div>` : ''}
        <div class="page-num">1</div>
      </div>
      <canvas class="draw-canvas" id="canvas-1"></canvas>
    </div>
    `}

  </div>
</div>

<!-- ══ HIGHLIGHT COLOR TOOLTIP (floats near selection) ══ -->
<div id="hl-tooltip">
  <span class="hw">Highlight:</span>
  <div class="swatch" data-hl="#FFE066" style="background:#FFE066" title="Yellow"></div>
  <div class="swatch" data-hl="#86efac" style="background:#86efac" title="Green"></div>
  <div class="swatch" data-hl="#93c5fd" style="background:#93c5fd" title="Blue"></div>
  <div class="swatch" data-hl="#f9a8d4" style="background:#f9a8d4" title="Pink"></div>
  <div class="swatch" data-hl="#fca5a5" style="background:#fca5a5" title="Red"></div>
</div>

<script>
(function(){
/* ═══════════════════════════════════════════════
   STATE
═══════════════════════════════════════════════ */
var SYNC_URL = '${syncUrl}';
var APP_URL  = '${appUrl}';
var DOC_ID   = '${doc.id}';
var currentVersion = ${doc.version};

var mode = 'none';          // 'none' | 'highlight' | 'draw' | 'erase'
var hlColor  = '#FFE066';   // current highlight color
var penColor = '#e74c3c';   // current pen color
var penSize  = 3;           // current pen thickness
var pageView = 'single';    // 'single' | 'double'
var zoom     = 100;

/* per-canvas drawing state */
var drawing = false;
var lastX = 0, lastY = 0;

/* ═══════════════════════════════════════════════
   ZOOM
═══════════════════════════════════════════════ */
function applyZoom(z) {
  zoom = Math.max(25, Math.min(400, z));
  document.getElementById('zoom-input').value = zoom + '%';
  document.querySelectorAll('.page-wrap').forEach(function(w) {
    w.style.transform = 'scale(' + zoom/100 + ')';
    w.style.transformOrigin = 'top center';
    w.style.marginBottom = (1123*(zoom/100 - 1)) + 'px';
  });
}
document.getElementById('btn-zoom-in').onclick  = function(){ applyZoom(zoom+10); };
document.getElementById('btn-zoom-out').onclick = function(){ applyZoom(zoom-10); };
document.getElementById('zoom-input').addEventListener('change', function(){
  var v = parseInt(this.value); if(!isNaN(v)) applyZoom(v);
});

/* ═══════════════════════════════════════════════
   MODE BUTTONS
═══════════════════════════════════════════════ */
function setMode(m) {
  mode = (mode === m) ? 'none' : m; // toggle off if already active
  updateModeUI();
}

function updateModeUI() {
  /* toolbar buttons */
  document.getElementById('btn-highlight').classList.toggle('active', mode === 'highlight');
  document.getElementById('btn-draw').classList.toggle('active',      mode === 'draw');
  document.getElementById('btn-erase').classList.toggle('active',     mode === 'erase');

  /* anno bar visibility */
  var bar = document.getElementById('anno-bar');
  var hlP  = document.getElementById('hl-panel');
  var drP  = document.getElementById('draw-panel');

  if (mode === 'highlight') {
    bar.classList.remove('hidden');
    hlP.style.display = 'flex';
    drP.style.display = 'none';
  } else if (mode === 'draw' || mode === 'erase') {
    bar.classList.remove('hidden');
    hlP.style.display = 'none';
    drP.style.display = 'flex';
  } else {
    bar.classList.add('hidden');
  }

  /* canvas pointer events */
  document.querySelectorAll('.draw-canvas').forEach(function(c){
    if (mode === 'draw' || mode === 'erase') {
      c.classList.add('active');
    } else {
      c.classList.remove('active');
    }
  });

  /* text selection style */
  document.querySelectorAll('.doc-body').forEach(function(b){
    b.style.userSelect    = (mode === 'draw' || mode === 'erase') ? 'none' : '';
    b.style.webkitUserSelect = b.style.userSelect;
  });
}

document.getElementById('btn-highlight').onclick = function(){ setMode('highlight'); };
document.getElementById('btn-draw').onclick       = function(){ setMode('draw'); };
document.getElementById('btn-erase').onclick      = function(){ setMode('erase'); };
document.getElementById('btn-clear').onclick      = function(){
  document.querySelectorAll('.draw-canvas').forEach(function(c){
    var ctx = c.getContext('2d');
    ctx.clearRect(0,0,c.width,c.height);
  });
  saveDrawings();
};

/* ═══════════════════════════════════════════════
   CANVAS — size to match page
═══════════════════════════════════════════════ */
function sizeCanvas(canvas) {
  var page = canvas.previousElementSibling; // .page div
  canvas.width  = page.offsetWidth  || 794;
  canvas.height = page.offsetHeight || 1123;
}

function initCanvas(canvas) {
  sizeCanvas(canvas);
  restoreDrawings(canvas);

  /* mouse */
  canvas.addEventListener('mousedown',  startDraw);
  canvas.addEventListener('mousemove',  moveDraw);
  canvas.addEventListener('mouseup',    endDraw);
  canvas.addEventListener('mouseleave', endDraw);

  /* touch */
  canvas.addEventListener('touchstart',  function(e){ e.preventDefault(); var t=e.touches[0]; startDrawAt(canvas,t.clientX,t.clientY); }, {passive:false});
  canvas.addEventListener('touchmove',   function(e){ e.preventDefault(); var t=e.touches[0]; moveDrawAt(canvas,t.clientX,t.clientY); },  {passive:false});
  canvas.addEventListener('touchend',    function(e){ e.preventDefault(); endDraw(); }, {passive:false});
}

function getCanvasPos(canvas, clientX, clientY) {
  var rect = canvas.getBoundingClientRect();
  var scaleX = canvas.width  / rect.width;
  var scaleY = canvas.height / rect.height;
  return { x: (clientX - rect.left) * scaleX, y: (clientY - rect.top) * scaleY };
}

function startDraw(e) {
  var pos = getCanvasPos(e.target, e.clientX, e.clientY);
  startDrawAt(e.target, e.clientX, e.clientY);
}
function startDrawAt(canvas, cx, cy) {
  if (mode !== 'draw' && mode !== 'erase') return;
  drawing = true;
  var pos = getCanvasPos(canvas, cx, cy);
  lastX = pos.x; lastY = pos.y;
  /* dot on click */
  var ctx = canvas.getContext('2d');
  if (mode === 'draw') {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = penColor;
    ctx.lineWidth   = penSize;
  } else {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = penSize * 4;
  }
  ctx.beginPath();
  ctx.arc(lastX, lastY, ctx.lineWidth/2, 0, Math.PI*2);
  ctx.fillStyle = mode === 'draw' ? penColor : 'rgba(0,0,0,1)';
  ctx.fill();
}

function moveDraw(e) {
  moveDrawAt(e.target, e.clientX, e.clientY);
}
function moveDrawAt(canvas, cx, cy) {
  if (!drawing) return;
  var pos = getCanvasPos(canvas, cx, cy);
  var ctx = canvas.getContext('2d');
  ctx.lineCap  = 'round';
  ctx.lineJoin = 'round';
  if (mode === 'draw') {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = penColor;
    ctx.lineWidth   = penSize;
  } else {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = penSize * 4;
  }
  ctx.beginPath();
  ctx.moveTo(lastX, lastY);
  ctx.lineTo(pos.x, pos.y);
  ctx.stroke();
  lastX = pos.x; lastY = pos.y;
}

function endDraw() {
  if (drawing) { drawing = false; saveDrawings(); }
}

/* ═══════════════════════════════════════════════
   PERSIST DRAWINGS (localStorage per doc)
═══════════════════════════════════════════════ */
var STORE_KEY = 'lpdf-draw-' + DOC_ID;

function saveDrawings() {
  try {
    var data = {};
    document.querySelectorAll('.draw-canvas').forEach(function(c){
      data[c.id] = c.toDataURL();
    });
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  } catch(e){}
}

function restoreDrawings(canvas) {
  try {
    var raw = localStorage.getItem(STORE_KEY);
    if (!raw) return;
    var data = JSON.parse(raw);
    if (!data[canvas.id]) return;
    var img = new Image();
    img.onload = function(){ canvas.getContext('2d').drawImage(img,0,0); };
    img.src = data[canvas.id];
  } catch(e){}
}

/* ═══════════════════════════════════════════════
   HIGHLIGHT (text selection → wrap in <mark>)
═══════════════════════════════════════════════ */
var HLSTORE_KEY = 'lpdf-hl-' + DOC_ID;

function applyHighlight(color) {
  var sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
  var range = sel.getRangeAt(0);

  /* Only highlight inside the doc body */
  var body = document.getElementById('lpdf-body');
  if (!body.contains(range.commonAncestorContainer)) { sel.removeAllRanges(); return; }

  var mark = document.createElement('mark');
  mark.style.backgroundColor = color;
  mark.style.color = 'inherit';
  mark.style.borderRadius = '2px';
  mark.style.padding = '0 1px';
  try {
    range.surroundContents(mark);
  } catch(e) {
    /* range spans multiple nodes — extract and wrap */
    var frag = range.extractContents();
    mark.appendChild(frag);
    range.insertNode(mark);
  }
  sel.removeAllRanges();
  saveHighlights();
  hideHlTooltip();
}

function saveHighlights() {
  try {
    localStorage.setItem(HLSTORE_KEY, document.getElementById('lpdf-body').innerHTML);
  } catch(e){}
}

function restoreHighlights() {
  try {
    var saved = localStorage.getItem(HLSTORE_KEY);
    if (saved) document.getElementById('lpdf-body').innerHTML = saved;
  } catch(e){}
}

/* Floating tooltip on text selection */
var hlTooltip = document.getElementById('hl-tooltip');

document.addEventListener('mouseup', function(e) {
  if (mode !== 'highlight') { hideHlTooltip(); return; }
  setTimeout(function() {
    var sel = window.getSelection();
    if (!sel || sel.isCollapsed) { hideHlTooltip(); return; }
    var range = sel.getRangeAt(0);
    var rect  = range.getBoundingClientRect();
    hlTooltip.style.top  = (rect.top  - 42 + window.scrollY) + 'px';
    hlTooltip.style.left = (rect.left + rect.width/2 - 80) + 'px';
    hlTooltip.classList.add('show');
  }, 10);
});

function hideHlTooltip() {
  hlTooltip.classList.remove('show');
}

/* Swatches in the floating tooltip */
hlTooltip.querySelectorAll('.swatch').forEach(function(s){
  s.addEventListener('mousedown', function(e){
    e.preventDefault();
    applyHighlight(s.getAttribute('data-hl'));
  });
});

/* Swatches in the anno bar (highlight panel) */
document.querySelectorAll('#hl-panel .swatch').forEach(function(s){
  s.addEventListener('click', function(){
    hlColor = s.getAttribute('data-hl');
    document.querySelectorAll('#hl-panel .swatch').forEach(function(x){ x.classList.remove('selected'); });
    s.classList.add('selected');
  });
});

/* ═══════════════════════════════════════════════
   PEN COLOR + THICKNESS
═══════════════════════════════════════════════ */
document.querySelectorAll('#draw-panel .swatch').forEach(function(s){
  s.addEventListener('click', function(){
    penColor = s.getAttribute('data-pen');
    document.querySelectorAll('#draw-panel .swatch').forEach(function(x){ x.classList.remove('selected'); });
    s.classList.add('selected');
  });
});

var slider = document.getElementById('thickness-slider');
var thVal  = document.getElementById('thickness-val');
slider.addEventListener('input', function(){
  penSize = parseInt(this.value);
  thVal.textContent = penSize;
});

/* ═══════════════════════════════════════════════
   PAGE VIEW
═══════════════════════════════════════════════ */
window.setPageView = function(v) {
  pageView = v;
  var wrap = document.getElementById('pages-wrap');
  if (v === 'double') {
    wrap.classList.remove('single');
    /* Create a second page clone if needed */
    if (!document.getElementById('wrap-2')) {
      var w2 = document.createElement('div');
      w2.className = 'page-wrap';
      w2.id = 'wrap-2';
      w2.innerHTML =
        '<div class="page" id="page-2"><div class="doc-body" style="color:#9ca3af;font-style:italic;padding-top:200px;text-align:center">Page 2</div><div class="page-num">2</div></div>' +
        '<canvas class="draw-canvas" id="canvas-2"></canvas>';
      wrap.appendChild(w2);
      var c2 = document.getElementById('canvas-2');
      initCanvas(c2);
      if (mode === 'draw' || mode === 'erase') c2.classList.add('active');
    }
    document.getElementById('page-total').textContent = '2';
  } else {
    wrap.classList.add('single');
    var w2 = document.getElementById('wrap-2');
    if (w2) w2.remove();
    document.getElementById('page-total').textContent = '1';
  }
  /* update dropdown UI */
  document.getElementById('pv-single').classList.toggle('selected', v === 'single');
  document.getElementById('pv-double').classList.toggle('selected', v === 'double');
};

/* Page view dropdown toggle */
document.getElementById('btn-pageview').addEventListener('click', function(e){
  e.stopPropagation();
  var dd = document.getElementById('pv-dropdown');
  dd.classList.toggle('show');
  document.getElementById('ctx-menu').classList.remove('show');
});

/* ═══════════════════════════════════════════════
   HAMBURGER MENU
═══════════════════════════════════════════════ */
document.getElementById('btn-menu').addEventListener('click', function(e){
  e.stopPropagation();
  document.getElementById('ctx-menu').classList.toggle('show');
  document.getElementById('pv-dropdown').classList.remove('show');
});

window.closeMenus = function() {
  document.getElementById('ctx-menu').classList.remove('show');
  document.getElementById('pv-dropdown').classList.remove('show');
};

document.addEventListener('click', function(){
  window.closeMenus();
  hideHlTooltip();
});

/* ═══════════════════════════════════════════════
   LIVE SYNC
═══════════════════════════════════════════════ */
function fetchLatest() {
  fetch(SYNC_URL + '?t=' + Date.now())
    .then(function(r){
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function(data){
      var dot = document.getElementById('sync-dot');
      var label = document.getElementById('sync-label');
      if (dot) dot.style.background = '#4ade80';
      if (label) label.style.color = '#8ecf8e';

      if (data.version > currentVersion) {
        currentVersion = data.version;
        var bodyEl = document.getElementById('lpdf-body');
        var wrapEl = document.getElementById('wrap-1');
        var newContent = data.content || '<p style="color:#9ca3af;font-style:italic">No content.</p>';

        if (wrapEl && wrapEl.classList.contains('pdf-wrap') && newContent.indexOf('data-lpdf-source="pdf"') === -1) {
          wrapEl.className = 'page-wrap';
          wrapEl.removeAttribute('style');
          wrapEl.innerHTML =
            '<div class="page" id="page-1">' +
              '<div class="doc-body" id="lpdf-body"></div>' +
              '<div class="page-num">1</div>' +
            '</div>' +
            '<canvas class="draw-canvas" id="canvas-1"></canvas>';
          bodyEl = document.getElementById('lpdf-body');
        }

        if (bodyEl) bodyEl.innerHTML = newContent;
        if (label) {
          label.textContent = 'Updated';
          setTimeout(function(){ label.textContent = 'LIVE'; }, 2500);
        }
      } else if (label && label.textContent === 'Offline') {
        label.textContent = 'LIVE';
      }
    })
    .catch(function(){
      document.getElementById('sync-dot').style.background = '#f87171';
      document.getElementById('sync-label').style.color = '#f87171';
      document.getElementById('sync-label').textContent = 'Offline';
    });
}

fetchLatest();
window.addEventListener('focus', fetchLatest);
setInterval(fetchLatest, 10000);

fetch(APP_URL + '/api/doc/' + DOC_ID + '/view', {
  method:'POST', headers:{'Content-Type':'application/json'},
  body: JSON.stringify({ version: currentVersion })
}).catch(function(){});

/* ═══════════════════════════════════════════════
   SAVE SELF
═══════════════════════════════════════════════ */
window.saveSelf = function() {
  var html = '<!DOCTYPE html>' + document.documentElement.outerHTML;
  var blob = new Blob([html], {type:'application/octet-stream'});
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = document.title.replace(/[^a-z0-9]/gi,'_').toLowerCase() + '.lpdf';
  a.click();
  URL.revokeObjectURL(a.href);
};

/* ═══════════════════════════════════════════════
   INIT
═══════════════════════════════════════════════ */
// Wait for page to render then size canvas
window.addEventListener('load', function(){
  restoreHighlights();
  var c1 = document.getElementById('canvas-1');
  initCanvas(c1);
});

})();
</script>
</body>
</html>`
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}
