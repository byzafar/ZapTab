window.UnmessPdfEditor = (() => {
  'use strict';

  function mountVisualPdfEditor(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="card" style="padding:14px;margin-bottom:14px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;" id="peToolbar">
            <button class="btn btn-primary btn-sm pe-tool active" data-t="text" type="button" title="Click on page to add text">T Text</button>
            <button class="btn btn-secondary btn-sm pe-tool" data-t="whiteout" type="button" title="Drag to whiteout existing text">▭ Whiteout</button>
            <button class="btn btn-secondary btn-sm pe-tool" data-t="redact" type="button" title="Drag to blackout sensitive info">⬛ Redact</button>
            <button class="btn btn-secondary btn-sm pe-tool" data-t="highlight" type="button" title="Drag to highlight text">🖍️ Highlight</button>
            <button class="btn btn-secondary btn-sm pe-tool" data-t="draw" type="button" title="Freehand draw or sign">✏️ Draw</button>
            <button class="btn btn-secondary btn-sm" id="peAddImgBtn" type="button" title="Stamp an image/signature" disabled>🖼️ Image</button>
            <input id="peImgInput" type="file" accept="image/png,image/jpeg" hidden />
          </div>

          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <label style="font-size:0.78rem;color:var(--muted);display:flex;align-items:center;gap:4px;">
              Color <input id="peColor" type="color" value="#111827" style="width:28px;height:28px;padding:0;border:none;cursor:pointer;" />
            </label>
            <label style="font-size:0.78rem;color:var(--muted);display:flex;align-items:center;gap:4px;">
              Size <input id="peSize" type="number" value="16" min="8" max="64" style="width:58px;padding:4px 6px;" />
            </label>
            <button id="peUndo" class="btn btn-secondary btn-sm" type="button" disabled>↩ Undo</button>
            <button id="peSample" class="btn btn-secondary btn-sm" type="button">Load Sample PDF</button>
            <button id="peExport" class="btn btn-primary btn-sm" type="button" disabled>⬇ Apply Changes &amp; Download</button>
          </div>
        </div>
      </div>

      <div id="peUploadWrap" class="card">
        <div id="peDrop" class="drop-zone" tabindex="0" role="button">
          <input id="peFile" type="file" accept=".pdf" hidden />
          <div class="drop-icon">✏️</div>
          <p class="drop-title">Drop any PDF to start editing visually</p>
          <p class="drop-sub">Add text, whiteout typos, highlight, redact, draw signatures &amp; insert images — 0 bytes uploaded</p>
        </div>
      </div>

      <div id="peStageWrap" class="card hidden" style="padding:16px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid var(--border);">
          <div style="display:flex;align-items:center;gap:8px;">
            <button id="pePrev" class="btn btn-secondary btn-sm" type="button">← Prev</button>
            <strong id="pePageLabel" style="font-size:0.86rem;">Page 1 of 1</strong>
            <button id="peNext" class="btn btn-secondary btn-sm" type="button">Next →</button>
          </div>
          <div id="peHint" style="font-size:0.8rem;color:var(--muted);">
            Tip: Click anywhere on the page to type text, or switch to <strong>Whiteout</strong> to cover old text first.
          </div>
          <button id="peNewFile" class="btn btn-secondary btn-sm" type="button">Open Another PDF</button>
        </div>

        <div style="overflow:auto;display:flex;justify-content:center;background:var(--surface-subtle);padding:18px;border-radius:10px;border:1px solid var(--border);">
          <div id="peCanvasWrap" style="position:relative;display:inline-block;box-shadow:0 8px 30px rgba(0,0,0,0.12);line-height:0;">
            <canvas id="peBaseCanvas" style="display:block;background:#fff;"></canvas>
            <canvas id="peOverlayCanvas" style="position:absolute;inset:0;cursor:text;touch-action:none;"></canvas>
            <input id="peInlineInput" type="text" class="hidden" placeholder="Type & press Enter..."
              style="position:absolute;z-index:10;min-width:160px;width:auto;padding:3px 6px;border:1.5px solid var(--accent);background:#fff;color:#111827;border-radius:4px;box-shadow:0 4px 12px rgba(0,0,0,0.15);" />
          </div>
        </div>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    const baseCanvas = el('peBaseCanvas');
    const overlayCanvas = el('peOverlayCanvas');
    const oCtx = overlayCanvas.getContext('2d');
    const inlineInput = el('peInlineInput');

    let pdfBytes = null;
    let pdfJsDoc = null;
    let baseName = 'edited_document';
    let currentPage = 1;
    let totalPages = 1;
    let activeTool = 'text';
    const RENDER_SCALE = 1.45;

    // Annotations stored per 1-based page number in normalized PDF-canvas coordinates
    // { type: 'text'|'whiteout'|'redact'|'highlight'|'draw'|'image', ... }
    let pageEdits = {};
    let isDragging = false;
    let startPt = null;
    let currentStroke = null;
    let pendingTextPt = null;

    function hexToRgb01(hex) {
      return {
        r: parseInt(hex.slice(1, 3), 16) / 255,
        g: parseInt(hex.slice(3, 5), 16) / 255,
        b: parseInt(hex.slice(5, 7), 16) / 255
      };
    }

    function getEdits(p) {
      if (!pageEdits[p]) pageEdits[p] = [];
      return pageEdits[p];
    }

    function setActiveTool(t) {
      activeTool = t;
      commitInlineText();
      root.querySelectorAll('.pe-tool').forEach((b) => {
        const isA = b.dataset.t === t;
        b.classList.toggle('active', isA);
        b.classList.toggle('btn-primary', isA);
        b.classList.toggle('btn-secondary', !isA);
      });
      overlayCanvas.style.cursor = t === 'text' ? 'text' : 'crosshair';
      const hints = {
        text: 'Click anywhere on the page to add text, then press Enter.',
        whiteout: 'Drag a white box over existing text to cover it cleanly.',
        redact: 'Drag a solid black box to permanently hide sensitive info.',
        highlight: 'Drag across text to add a yellow highlighter bar.',
        draw: 'Click and drag to draw freehand or sign directly on the page.'
      };
      el('peHint').textContent = hints[t] || '';
    }

    root.querySelectorAll('.pe-tool').forEach((b) => b.addEventListener('click', () => setActiveTool(b.dataset.t)));

    function redrawOverlay() {
      oCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
      const list = getEdits(currentPage);
      list.forEach((item) => {
        if (item.type === 'whiteout') {
          oCtx.fillStyle = '#ffffff';
          oCtx.fillRect(item.x, item.y, item.w, item.h);
          oCtx.strokeStyle = 'rgba(79, 70, 229, 0.35)';
          oCtx.setLineDash([4, 3]);
          oCtx.strokeRect(item.x, item.y, item.w, item.h);
          oCtx.setLineDash([]);
        } else if (item.type === 'redact') {
          oCtx.fillStyle = '#090a0e';
          oCtx.fillRect(item.x, item.y, item.w, item.h);
        } else if (item.type === 'highlight') {
          oCtx.fillStyle = 'rgba(250, 204, 21, 0.38)';
          oCtx.fillRect(item.x, item.y, item.w, item.h);
        } else if (item.type === 'text') {
          oCtx.fillStyle = item.color;
          oCtx.font = `600 ${item.size * RENDER_SCALE}px Helvetica, Arial, sans-serif`;
          oCtx.textBaseline = 'top';
          oCtx.fillText(item.text, item.x, item.y);
        } else if (item.type === 'draw' && item.points.length > 1) {
          oCtx.strokeStyle = item.color;
          oCtx.lineWidth = Math.max(2, item.size / 6);
          oCtx.lineCap = 'round';
          oCtx.lineJoin = 'round';
          oCtx.beginPath();
          oCtx.moveTo(item.points[0].x, item.points[0].y);
          for (let i = 1; i < item.points.length; i++) oCtx.lineTo(item.points[i].x, item.points[i].y);
          oCtx.stroke();
        } else if (item.type === 'image' && item.imgEl) {
          oCtx.drawImage(item.imgEl, item.x, item.y, item.w, item.h);
        }
      });
      el('peUndo').disabled = !list.length;
    }

    async function renderPage(num) {
      if (!pdfJsDoc) return;
      currentPage = Math.max(1, Math.min(num, totalPages));
      const page = await pdfJsDoc.getPage(currentPage);
      const vp = page.getViewport({ scale: RENDER_SCALE });
      baseCanvas.width = vp.width;
      baseCanvas.height = vp.height;
      overlayCanvas.width = vp.width;
      overlayCanvas.height = vp.height;
      await page.render({ canvasContext: baseCanvas.getContext('2d'), viewport: vp }).promise;
      el('pePageLabel').textContent = `Page ${currentPage} of ${totalPages}`;
      el('pePrev').disabled = currentPage <= 1;
      el('peNext').disabled = currentPage >= totalPages;
      redrawOverlay();
    }

    async function loadPdfBuffer(arrayBuf, name) {
      if (typeof pdfjsLib === 'undefined' || typeof PDFLib === 'undefined') {
        return toast('PDF engines are still loading — retry in 1 second.');
      }
      if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      }
      try {
        pdfBytes = arrayBuf.slice(0);
        pdfJsDoc = await pdfjsLib.getDocument({ data: arrayBuf.slice(0) }).promise;
        totalPages = pdfJsDoc.numPages;
        baseName = (name || 'document').replace(/\.pdf$/i, '');
        pageEdits = {};
        el('peUploadWrap').classList.add('hidden');
        el('peStageWrap').classList.remove('hidden');
        el('peExport').disabled = false;
        el('peAddImgBtn').disabled = false;
        await renderPage(1);
        toast(`Opened "${name}" (${totalPages} page${totalPages > 1 ? 's' : ''}) in Visual PDF Editor.`);
      } catch (e) {
        toast(`Could not open PDF: ${e.message}`);
      }
    }

    function getCanvasPt(e) {
      const r = overlayCanvas.getBoundingClientRect();
      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      const cy = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: ((cx - r.left) / r.width) * overlayCanvas.width,
        y: ((cy - r.top) / r.height) * overlayCanvas.height
      };
    }

    function commitInlineText() {
      if (inlineInput.classList.contains('hidden')) return;
      const txt = inlineInput.value.trim();
      if (txt && pendingTextPt) {
        getEdits(currentPage).push({
          type: 'text',
          x: pendingTextPt.x,
          y: pendingTextPt.y,
          text: txt,
          color: el('peColor').value,
          size: Math.max(8, Math.min(64, +el('peSize').value || 16))
        });
        redrawOverlay();
      }
      inlineInput.value = '';
      inlineInput.classList.add('hidden');
      pendingTextPt = null;
    }

    inlineInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); commitInlineText(); }
      else if (e.key === 'Escape') { inlineInput.value = ''; inlineInput.classList.add('hidden'); pendingTextPt = null; }
    });
    inlineInput.addEventListener('blur', commitInlineText);

    overlayCanvas.addEventListener('mousedown', (e) => {
      const pt = getCanvasPt(e);
      if (activeTool === 'text') {
        commitInlineText();
        pendingTextPt = pt;
        const r = overlayCanvas.getBoundingClientRect();
        const scaleX = r.width / overlayCanvas.width;
        const scaleY = r.height / overlayCanvas.height;
        inlineInput.style.left = `${pt.x * scaleX}px`;
        inlineInput.style.top = `${pt.y * scaleY}px`;
        inlineInput.style.fontSize = `${Math.max(12, (+el('peSize').value || 16) * RENDER_SCALE * scaleY)}px`;
        inlineInput.style.color = el('peColor').value;
        inlineInput.classList.remove('hidden');
        setTimeout(() => inlineInput.focus(), 0);
        return;
      }

      isDragging = true;
      startPt = pt;
      if (activeTool === 'draw') {
        currentStroke = { type: 'draw', color: el('peColor').value, size: +el('peSize').value || 16, points: [pt] };
        getEdits(currentPage).push(currentStroke);
      }
    });

    overlayCanvas.addEventListener('mousemove', (e) => {
      if (!isDragging || !startPt) return;
      const pt = getCanvasPt(e);
      if (activeTool === 'draw' && currentStroke) {
        currentStroke.points.push(pt);
        redrawOverlay();
        return;
      }
      redrawOverlay();
      const x = Math.min(startPt.x, pt.x), y = Math.min(startPt.y, pt.y);
      const w = Math.abs(pt.x - startPt.x), h = Math.abs(pt.y - startPt.y);
      oCtx.fillStyle = activeTool === 'whiteout' ? 'rgba(255,255,255,0.9)' : activeTool === 'redact' ? 'rgba(9,10,14,0.85)' : 'rgba(250,204,21,0.45)';
      oCtx.fillRect(x, y, w, h);
    });

    window.addEventListener('mouseup', (e) => {
      if (!isDragging || !startPt) return;
      isDragging = false;
      if (activeTool === 'draw') {
        currentStroke = null;
        redrawOverlay();
        return;
      }
      const pt = getCanvasPt(e);
      const x = Math.min(startPt.x, pt.x), y = Math.min(startPt.y, pt.y);
      const w = Math.abs(pt.x - startPt.x), h = Math.abs(pt.y - startPt.y);
      if (w > 4 && h > 4) {
        getEdits(currentPage).push({ type: activeTool, x, y, w, h });
      }
      startPt = null;
      redrawOverlay();
    });

    // Stamp Image onto current page
    el('peAddImgBtn').addEventListener('click', () => el('peImgInput').click());
    el('peImgInput').addEventListener('change', async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const url = URL.createObjectURL(f);
      const img = new Image();
      img.onload = async () => {
        const w = Math.min(180 * RENDER_SCALE, img.naturalWidth);
        const h = (img.naturalHeight / img.naturalWidth) * w;
        getEdits(currentPage).push({
          type: 'image',
          x: 40,
          y: 40,
          w,
          h,
          imgEl: img,
          mime: f.type,
          bytes: await f.arrayBuffer()
        });
        redrawOverlay();
        toast('Image stamped onto top-left of page!');
      };
      img.src = url;
      e.target.value = '';
    });

    el('peUndo').addEventListener('click', () => {
      const list = getEdits(currentPage);
      if (list.length) { list.pop(); redrawOverlay(); }
    });
    el('pePrev').addEventListener('click', () => { commitInlineText(); renderPage(currentPage - 1); });
    el('peNext').addEventListener('click', () => { commitInlineText(); renderPage(currentPage + 1); });
    el('peNewFile').addEventListener('click', () => el('peFile').click());

    bindDropZone(el('peDrop'), el('peFile'), async (fs) => {
      if (fs[0]) loadPdfBuffer(await fs[0].arrayBuffer(), fs[0].name);
    });

    // 1-Click Sample PDF Generator so anyone can test Visual PDF Editor immediately
    el('peSample').addEventListener('click', async () => {
      if (typeof PDFLib === 'undefined') return toast('PDF engine loading...');
      const doc = await PDFLib.PDFDocument.create();
      const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      const bold = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      const page = doc.addPage([595.28, 841.89]);
      page.drawText('SERVICE AGREEMENT (DRAFT)', { x: 50, y: 760, size: 20, font: bold });
      page.drawText('Date: December 31, 2026', { x: 50, y: 725, size: 12, font });
      page.drawText('Client Name:  [ Click here with Text tool to fill ]', { x: 50, y: 690, size: 12, font });
      page.drawText('Amount Due:   $1,500.00  (Try Whiteout to change this!)', { x: 50, y: 660, size: 12, font });
      page.drawText('Confidential Phone: +91 98765 43210  (Try Redact here!)', { x: 50, y: 630, size: 12, font });
      page.drawText('Authorized Signature: ___________________________', { x: 50, y: 540, size: 12, font });
      const bytes = await doc.save();
      loadPdfBuffer(bytes.buffer, 'sample_agreement.pdf');
    });

    // Export edited PDF via pdf-lib
    el('peExport').addEventListener('click', async () => {
      commitInlineText();
      if (!pdfBytes || typeof PDFLib === 'undefined') return;
      try {
        const doc = await PDFLib.PDFDocument.load(pdfBytes);
        const font = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
        const pages = doc.getPages();

        for (let pNum = 1; pNum <= pages.length; pNum++) {
          const edits = pageEdits[pNum];
          if (!edits || !edits.length) continue;
          const page = pages[pNum - 1];
          const { height } = page.getSize();
          const inv = 1 / RENDER_SCALE;

          for (const item of edits) {
            if (item.type === 'whiteout' || item.type === 'redact' || item.type === 'highlight') {
              const x = item.x * inv;
              const w = item.w * inv;
              const h = item.h * inv;
              const y = height - (item.y * inv) - h;
              const color = item.type === 'whiteout' ? PDFLib.rgb(1, 1, 1) : item.type === 'redact' ? PDFLib.rgb(0.04, 0.04, 0.05) : PDFLib.rgb(0.98, 0.8, 0.08);
              page.drawRectangle({ x, y, width: w, height: h, color, opacity: item.type === 'highlight' ? 0.35 : 1 });
            } else if (item.type === 'text') {
              const c = hexToRgb01(item.color);
              const safe = item.text.replace(/[^\x20-\x7E]/g, ' ');
              page.drawText(safe, {
                x: item.x * inv,
                y: height - (item.y * inv) - item.size,
                size: item.size,
                font,
                color: PDFLib.rgb(c.r, c.g, c.b)
              });
            } else if (item.type === 'draw' && item.points.length > 1) {
              const c = hexToRgb01(item.color);
              for (let i = 1; i < item.points.length; i++) {
                page.drawLine({
                  start: { x: item.points[i - 1].x * inv, y: height - item.points[i - 1].y * inv },
                  end: { x: item.points[i].x * inv, y: height - item.points[i].y * inv },
                  thickness: Math.max(1.5, item.size / 8),
                  color: PDFLib.rgb(c.r, c.g, c.b)
                });
              }
            } else if (item.type === 'image' && item.bytes) {
              const emb = item.mime === 'image/png' ? await doc.embedPng(item.bytes) : await doc.embedJpg(item.bytes);
              const w = item.w * inv, h = item.h * inv;
              page.drawImage(emb, { x: item.x * inv, y: height - item.y * inv - h, width: w, height: h });
            }
          }
        }

        const out = await doc.save();
        window.UnmessCore.downloadBlob(new Blob([out], { type: 'application/pdf' }), `${baseName}_edited.pdf`, 'application/pdf');
        toast(`Saved "${baseName}_edited.pdf" cleanly!`);
      } catch (e) {
        toast(`Export failed: ${e.message}`);
      }
    });
  }

  return { mountVisualPdfEditor };
})();
