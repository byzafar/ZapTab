window.UnmessPdfAll = (() => {
  'use strict';

  function needPdfLib(toast) {
    if (typeof PDFLib === 'undefined') { toast('PDF engine loading — retry in 1s.'); return false; }
    return true;
  }

  function needPdfJs(toast) {
    if (typeof pdfjsLib === 'undefined') { toast('PDF reader loading — retry in 1s.'); return false; }
    if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }
    return true;
  }

  function dlPdf(bytes, name, toast) {
    window.UnmessCore.downloadBlob(new Blob([bytes], { type: 'application/pdf' }), name, 'application/pdf');
    toast(`Downloaded ${name} (${(bytes.length / 1024).toFixed(1)} KB)`);
  }

  // ==================== 1. PDF VIEWER & PRESENTATION MODE ====================
  function mountViewer(root, { toast, bindDropZone }, presentation = false) {
    root.innerHTML = `
      <div class="card" style="margin-bottom:12px;padding:12px 16px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div id="pvDrop" class="drop-zone compact" style="padding:8px 14px;" tabindex="0"><input id="pvFile" type="file" accept=".pdf" hidden /><span id="pvLbl">📂 Open PDF file</span></div>
          <div style="display:flex;gap:6px;align-items:center;">
            <button id="pvPrev" class="btn btn-secondary btn-sm" type="button" disabled>← Prev</button>
            <strong id="pvPage" style="font-size:0.84rem;">0 / 0</strong>
            <button id="pvNext" class="btn btn-secondary btn-sm" type="button" disabled>Next →</button>
            <button id="pvZoomOut" class="btn btn-secondary btn-sm" type="button" disabled>−</button>
            <button id="pvZoomIn" class="btn btn-secondary btn-sm" type="button" disabled>+</button>
            <button id="pvFull" class="btn btn-primary btn-sm" type="button" disabled>⛶ Fullscreen</button>
          </div>
        </div>
      </div>
      <div id="pvStage" class="card" style="text-align:center;min-height:420px;display:flex;align-items:center;justify-content:center;overflow:auto;">
        <canvas id="pvCan" style="max-width:100%;border-radius:6px;box-shadow:0 6px 24px rgba(0,0,0,0.12);display:none;"></canvas>
        <div id="pvEmpty" class="empty-state"><div class="empty-icon">${presentation ? '📽️' : '👁️'}</div><h3>${presentation ? 'Present any PDF in clean fullscreen mode' : 'Fast, private browser PDF viewer'}</h3><p>Use arrow keys or buttons to flip slides. 0 bytes uploaded.</p></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let doc = null, cur = 1, scale = 1.4;

    async function render() {
      if (!doc) return;
      const p = await doc.getPage(cur);
      const vp = p.getViewport({ scale });
      const c = el('pvCan'); c.width = vp.width; c.height = vp.height;
      await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      c.style.display = 'inline-block'; el('pvEmpty').classList.add('hidden');
      el('pvPage').textContent = `${cur} / ${doc.numPages}`;
      el('pvPrev').disabled = cur <= 1;
      el('pvNext').disabled = cur >= doc.numPages;
    }

    bindDropZone(el('pvDrop'), el('pvFile'), async (fs) => {
      if (!needPdfJs(toast)) return;
      doc = await pdfjsLib.getDocument({ data: await fs[0].arrayBuffer() }).promise;
      cur = 1; el('pvLbl').textContent = `✅ ${fs[0].name}`;
      ['pvZoomOut', 'pvZoomIn', 'pvFull'].forEach((id) => (el(id).disabled = false));
      render();
    });
    el('pvPrev').addEventListener('click', () => { if (cur > 1) { cur--; render(); } });
    el('pvNext').addEventListener('click', () => { if (doc && cur < doc.numPages) { cur++; render(); } });
    el('pvZoomIn').addEventListener('click', () => { scale = Math.min(3, scale + 0.25); render(); });
    el('pvZoomOut').addEventListener('click', () => { scale = Math.max(0.6, scale - 0.25); render(); });
    el('pvFull').addEventListener('click', () => el('pvStage').requestFullscreen && el('pvStage').requestFullscreen());
  }

  // ==================== 2. PDF INSPECTOR SUITE (PAGES, SIZES, VERSION, STRUCTURE, FONTS, WORDS) ====================
  function mountInspector(root, { toast, bindDropZone }, focus = 'structure') {
    const TITLES = {
      structure: 'PDF Structure & Version Inspector',
      pages: 'PDF Page Counter',
      sizes: 'PDF Page Size & Orientation',
      analyzer: 'PDF Size Analyzer',
      fonts: 'PDF Font Inspector',
      words: 'PDF Word & Reading Time Counter'
    };
    root.innerHTML = `
      <div class="card">
        <h3>🔍 ${TITLES[focus] || 'PDF Inspector'}</h3>
        <div id="piDrop" class="drop-zone compact" style="margin-bottom:14px;" tabindex="0"><input id="piFile" type="file" accept=".pdf" hidden /><p class="drop-title" id="piLbl">Drop any PDF to inspect locally</p></div>
        <div id="piStats" class="stats-bar hidden" style="margin-bottom:14px;">
          <div class="stat-card"><span class="stat-label">Pages</span><strong class="stat-value accent" id="piP">—</strong></div>
          <div class="stat-card"><span class="stat-label">File Size</span><strong class="stat-value" id="piS">—</strong></div>
          <div class="stat-card"><span class="stat-label" id="piL3">PDF Version</span><strong class="stat-value" id="piV">—</strong></div>
          <div class="stat-card"><span class="stat-label" id="piL4">Avg / Page</span><strong class="stat-value" id="piA">—</strong></div>
        </div>
        <div id="piDetail" class="table-container hidden"></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);

    bindDropZone(el('piDrop'), el('piFile'), async (fs) => {
      if (!needPdfLib(toast)) return;
      const f = fs[0], buf = await f.arrayBuffer();
      const headStr = new TextDecoder().decode(new Uint8Array(buf.slice(0, 16)));
      const ver = (headStr.match(/%PDF-([\d.]+)/) || ['', 'Unknown'])[1];
      const doc = await PDFLib.PDFDocument.load(buf, { ignoreEncryption: true });
      const pages = doc.getPages();
      el('piLbl').textContent = `✅ ${f.name}`;
      el('piP').textContent = String(pages.length);
      el('piS').textContent = `${(f.size / 1024).toFixed(1)} KB`;
      el('piV').textContent = `PDF ${ver}`;
      el('piA').textContent = `${(f.size / 1024 / Math.max(1, pages.length)).toFixed(1)} KB`;
      el('piStats').classList.remove('hidden');

      let html = '';
      if (focus === 'words' || focus === 'fonts') {
        if (!needPdfJs(toast)) return;
        const pjs = await pdfjsLib.getDocument({ data: buf.slice(0) }).promise;
        let totalWords = 0, totalChars = 0;
        const fontSet = new Set();
        const rows = [];
        for (let i = 1; i <= pjs.numPages; i++) {
          const pg = await pjs.getPage(i);
          const tc = await pg.getTextContent();
          const txt = tc.items.map((x) => x.str).join(' ');
          const w = txt.trim() ? txt.trim().split(/\s+/).length : 0;
          totalWords += w; totalChars += txt.length;
          Object.values(tc.styles || {}).forEach((st) => st.fontFamily && fontSet.add(st.fontFamily));
          rows.push(`<tr><td class="row-num">${i}</td><td>${w} words</td><td>${txt.length} chars</td></tr>`);
        }
        if (focus === 'words') {
          el('piL3').textContent = 'Total Words'; el('piV').textContent = totalWords.toLocaleString();
          el('piL4').textContent = 'Read Time'; el('piA').textContent = `${Math.max(1, Math.ceil(totalWords / 220))} min`;
          html = `<table><thead><tr><th class="row-num">Page</th><th>Words</th><th>Characters</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
        } else {
          el('piL3').textContent = 'Font Families'; el('piV').textContent = String(fontSet.size);
          html = `<table><thead><tr><th>Detected Font Family</th></tr></thead><tbody>${[...fontSet].map((fn) => `<tr><td>${fn}</td></tr>`).join('') || '<tr><td>No text fonts detected (scanned image PDF)</td></tr>'}</tbody></table>`;
        }
      } else {
        const rows = pages.map((p, i) => {
          const { width, height } = p.getSize();
          const mmW = (width * 0.35278).toFixed(0), mmH = (height * 0.35278).toFixed(0);
          const orient = width > height ? 'Landscape' : 'Portrait';
          const std = (Math.abs(mmW - 210) < 5 && Math.abs(mmH - 297) < 5) ? 'A4' : (Math.abs(mmW - 216) < 5 && Math.abs(mmH - 279) < 5) ? 'US Letter' : 'Custom';
          return `<tr><td class="row-num">${i + 1}</td><td>${Math.round(width)} × ${Math.round(height)} pt</td><td>${mmW} × ${mmH} mm</td><td>${std}</td><td>${orient}</td></tr>`;
        });
        html = `<table><thead><tr><th class="row-num">Page</th><th>Points</th><th>Millimeters</th><th>Paper</th><th>Orientation</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
      }
      el('piDetail').innerHTML = html;
      el('piDetail').classList.remove('hidden');
      toast('Inspection complete!');
    });
  }

  // ==================== 3. DUPLICATE / REVERSE / ODD-EVEN PAGES ====================
  function mountPageOps(root, { toast, bindDropZone }, mode) {
    const TITLES = {
      duplicate: 'Duplicate PDF Pages',
      reverse: 'Reverse PDF Page Order',
      oddeven: 'Extract Odd or Even Pages',
      booklet: 'PDF Booklet Maker (Saddle-Stitch)'
    };
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select PDF</h3>
            <div id="poDrop" class="drop-zone" tabindex="0"><input id="poFile" type="file" accept=".pdf" hidden /><div class="drop-icon">📄</div><p class="drop-title" id="poLbl">Drop PDF file</p></div>
          </section>
          <section class="card">
            <h3>2. Options</h3>
            ${mode === 'duplicate' ? '<div class="field-group" style="margin-top:0;"><label>Pages to duplicate (e.g. 1, 3)</label><input id="poIn" type="text" value="1" /></div>' : ''}
            ${mode === 'oddeven' ? '<select id="poOe"><option value="odd">Odd Pages Only (1, 3, 5...)</option><option value="even">Even Pages Only (2, 4, 6...)</option></select>' : ''}
            ${mode === 'reverse' ? '<p class="stat-label">Reverses page order from Last → First in 1 click.</p>' : ''}
            ${mode === 'booklet' ? '<p class="stat-label">Arranges pages 2-up in booklet printing order on A4 Landscape sheets.</p>' : ''}
            <button id="poRun" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>⬇ Process &amp; Download PDF</button>
          </section>
        </aside>
        <section class="workspace"><div class="card preview-card"><div class="empty-state" id="poInfo"><div class="empty-icon">📑</div><h3>${TITLES[mode]}</h3><p>100% browser-local PDF processing.</p></div></div></section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let buf = null, count = 0, base = 'output';

    bindDropZone(el('poDrop'), el('poFile'), async (fs) => {
      if (!needPdfLib(toast)) return;
      buf = await fs[0].arrayBuffer(); base = fs[0].name.replace(/\.pdf$/i, '');
      const doc = await PDFLib.PDFDocument.load(buf);
      count = doc.getPageCount();
      el('poLbl').textContent = `✅ ${fs[0].name} (${count} pages)`;
      el('poRun').disabled = false;
      el('poInfo').innerHTML = `<div class="empty-icon">✅</div><h3>${fs[0].name} (${count} pages) ready</h3>`;
    });

    el('poRun').addEventListener('click', async () => {
      if (!buf || !needPdfLib(toast)) return;
      const src = await PDFLib.PDFDocument.load(buf);
      const out = await PDFLib.PDFDocument.create();
      if (mode === 'reverse') {
        const idx = src.getPageIndices().reverse();
        (await out.copyPages(src, idx)).forEach((p) => out.addPage(p));
      } else if (mode === 'oddeven') {
        const wantOdd = el('poOe').value === 'odd';
        const idx = src.getPageIndices().filter((i) => (wantOdd ? i % 2 === 0 : i % 2 === 1));
        if (!idx.length) return toast('No matching pages found.');
        (await out.copyPages(src, idx)).forEach((p) => out.addPage(p));
      } else if (mode === 'duplicate') {
        const dupSet = new Set(el('poIn').value.split(',').map((x) => parseInt(x.trim(), 10) - 1).filter((n) => !Number.isNaN(n)));
        const idx = [];
        for (let i = 0; i < count; i++) { idx.push(i); if (dupSet.has(i)) idx.push(i); }
        (await out.copyPages(src, idx)).forEach((p) => out.addPage(p));
      } else if (mode === 'booklet') {
        const emb = await out.embedPages(src.getPages());
        const padded = [...emb];
        while (padded.length % 4 !== 0) padded.push(null);
        const W = 841.89, H = 595.28, halfW = W / 2;
        for (let i = 0; i < padded.length / 2; i++) {
          const left = i % 2 === 0 ? padded[padded.length - 1 - i] : padded[i];
          const right = i % 2 === 0 ? padded[i] : padded[padded.length - 1 - i];
          const p = out.addPage([W, H]);
          const place = (ep, ox) => {
            if (!ep) return;
            const sc = Math.min((halfW - 24) / ep.width, (H - 24) / ep.height);
            const w = ep.width * sc, h = ep.height * sc;
            p.drawPage(ep, { x: ox + (halfW - w) / 2, y: (H - h) / 2, width: w, height: h });
          };
          place(left, 0); place(right, halfW);
        }
      }
      dlPdf(await out.save(), `${base}_${mode}.pdf`, toast);
    });
  }

  // ==================== 4. ADD DATE TO PDF ====================
  function mountAddDate(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select PDF</h3>
            <div id="adDrop" class="drop-zone" tabindex="0"><input id="adFile" type="file" accept=".pdf" hidden /><div class="drop-icon">📅</div><p class="drop-title" id="adLbl">Drop PDF file</p></div>
          </section>
          <section class="card">
            <h3>2. Date Stamp</h3>
            <div class="field-group" style="margin-top:0;"><label>Date Text</label><input id="adTxt" type="text" value="${new Date().toISOString().slice(0, 10)}" /></div>
            <div class="field-group"><label>Corner</label><select id="adPos"><option value="tr">Top Right</option><option value="br">Bottom Right</option><option value="bl">Bottom Left</option></select></div>
            <button id="adRun" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>📅 Stamp Date &amp; Download</button>
          </section>
        </aside>
        <section class="workspace"><div class="card preview-card"><div class="empty-state" id="adInfo"><div class="empty-icon">📅</div><h3>Stamp today's or any custom date onto every PDF page</h3></div></div></section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let buf = null, base = 'dated';
    bindDropZone(el('adDrop'), el('adFile'), async (fs) => {
      buf = await fs[0].arrayBuffer(); base = fs[0].name.replace(/\.pdf$/i, '');
      el('adLbl').textContent = `✅ ${fs[0].name}`; el('adRun').disabled = false;
      el('adInfo').innerHTML = `<div class="empty-icon">✅</div><h3>${fs[0].name} ready to date-stamp</h3>`;
    });
    el('adRun').addEventListener('click', async () => {
      if (!buf || !needPdfLib(toast)) return;
      const doc = await PDFLib.PDFDocument.load(buf);
      const font = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      const txt = el('adTxt').value.trim() || new Date().toISOString().slice(0, 10);
      const pos = el('adPos').value;
      doc.getPages().forEach((p) => {
        const { width, height } = p.getSize();
        const x = pos === 'bl' ? 36 : width - txt.length * 6.2 - 36;
        const y = pos === 'tr' ? height - 26 : 20;
        p.drawText(txt, { x, y, size: 10, font, color: PDFLib.rgb(0.25, 0.25, 0.3) });
      });
      dlPdf(await doc.save(), `${base}_dated.pdf`, toast);
    });
  }

  // ==================== 5. PDF TO HTML & PDF SCREENSHOT & PDF TO WEBP/JPG/PNG ====================
  function mountPdfToHtml(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="card">
        <div class="card-header-row"><h3>🌐 Convert PDF to Clean Semantic HTML</h3><button id="phDl" class="btn btn-primary btn-sm" type="button" disabled>⬇ Download .HTML</button></div>
        <div id="phDrop" class="drop-zone compact" style="margin-bottom:12px;" tabindex="0"><input id="phFile" type="file" accept=".pdf" hidden /><p class="drop-title" id="phLbl">Drop PDF file</p></div>
        <textarea id="phOut" class="mono" rows="12" readonly placeholder="Extracted HTML will appear here..."></textarea>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let base = 'document';
    bindDropZone(el('phDrop'), el('phFile'), async (fs) => {
      if (!needPdfJs(toast)) return;
      base = fs[0].name.replace(/\.pdf$/i, '');
      const pdf = await pdfjsLib.getDocument({ data: await fs[0].arrayBuffer() }).promise;
      const sections = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        const pg = await pdf.getPage(i);
        const tc = await pg.getTextContent();
        const text = tc.items.map((x) => x.str).join(' ').replace(/\s+/g, ' ').trim();
        sections.push(`<section data-page="${i}">\n  <h2>Page ${i}</h2>\n  <p>${text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</p>\n</section>`);
      }
      el('phOut').value = `<!DOCTYPE html>\n<html lang="en">\n<head><meta charset="utf-8"><title>${base}</title></head>\n<body>\n${sections.join('\n')}\n</body>\n</html>`;
      el('phLbl').textContent = `✅ ${fs[0].name} (${pdf.numPages} pages)`;
      el('phDl').disabled = false;
    });
    el('phDl').addEventListener('click', () => { window.UnmessCore.downloadBlob(el('phOut').value, `${base}.html`, 'text/html'); toast(`Downloaded ${base}.html`); });
  }

  function mountPdfScreenshot(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select PDF</h3>
            <div id="scDrop" class="drop-zone" tabindex="0"><input id="scFile" type="file" accept=".pdf" hidden /><div class="drop-icon">📸</div><p class="drop-title" id="scLbl">Drop PDF file</p></div>
          </section>
          <section class="card">
            <h3>2. Page Number</h3>
            <input id="scNum" type="number" value="1" min="1" disabled />
            <button id="scDl" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>⬇ Download Crisp PNG</button>
          </section>
        </aside>
        <section class="workspace"><div class="card preview-card" style="align-items:center;justify-content:center;"><canvas id="scCan" style="max-width:100%;max-height:440px;border-radius:8px;border:1px solid var(--border);display:none;"></canvas><div id="scEmpty" class="empty-state"><div class="empty-icon">📸</div><h3>Capture any PDF page as a crisp 2.5× retina PNG</h3></div></div></section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let doc = null, base = 'page';
    async function render() {
      if (!doc) return;
      const n = Math.max(1, Math.min(doc.numPages, +el('scNum').value || 1));
      const p = await doc.getPage(n), vp = p.getViewport({ scale: 2.2 });
      const c = el('scCan'); c.width = vp.width; c.height = vp.height;
      await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      c.style.display = 'block'; el('scEmpty').classList.add('hidden');
    }
    bindDropZone(el('scDrop'), el('scFile'), async (fs) => {
      if (!needPdfJs(toast)) return;
      base = fs[0].name.replace(/\.pdf$/i, '');
      doc = await pdfjsLib.getDocument({ data: await fs[0].arrayBuffer() }).promise;
      el('scLbl').textContent = `✅ ${fs[0].name} (${doc.numPages} pages)`;
      el('scNum').max = doc.numPages; el('scNum').disabled = false; el('scDl').disabled = false;
      render();
    });
    el('scNum').addEventListener('change', render);
    el('scDl').addEventListener('click', () => { el('scCan').toBlob((b) => { window.UnmessCore.downloadBlob(b, `${base}_p${el('scNum').value}.png`, 'image/png'); toast('Saved PDF screenshot!'); }, 'image/png'); });
  }

  function mountRemoveMetaQuick(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="card">
        <h3>🛡️ Remove All PDF Metadata (1-Click Scrub)</h3>
        <p class="stat-label" style="margin-bottom:14px;">Instantly strips Title, Author, Subject, Keywords, Creator, and Producer tags before sharing.</p>
        <div id="rmmDrop" class="drop-zone" tabindex="0"><input id="rmmFile" type="file" accept=".pdf" hidden /><div class="drop-icon">🛡️</div><p class="drop-title" id="rmmLbl">Drop PDF to scrub metadata</p></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    bindDropZone(el('rmmDrop'), el('rmmFile'), async (fs) => {
      if (!needPdfLib(toast)) return;
      const doc = await PDFLib.PDFDocument.load(await fs[0].arrayBuffer());
      doc.setTitle(''); doc.setAuthor(''); doc.setSubject(''); doc.setKeywords([]); doc.setCreator(''); doc.setProducer('');
      el('rmmLbl').textContent = `✅ Metadata scrubbed from ${fs[0].name}`;
      dlPdf(await doc.save(), `${fs[0].name.replace(/\.pdf$/i, '')}_clean_meta.pdf`, toast);
    });
  }

  return { mountViewer, mountInspector, mountPageOps, mountAddDate, mountPdfToHtml, mountPdfScreenshot, mountRemoveMetaQuick };
})();
