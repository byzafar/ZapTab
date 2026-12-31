window.UnmessPdfPro = (() => {
  'use strict';

  function needPdfLib(toast) {
    if (typeof PDFLib === 'undefined') {
      toast('PDF engine loading — retry in 1 second.');
      return false;
    }
    return true;
  }

  function needPdfJs(toast) {
    if (typeof pdfjsLib === 'undefined') {
      toast('PDF reader engine loading — retry in 1 second.');
      return false;
    }
    if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }
    return true;
  }

  function dlPdf(bytes, name, toast) {
    window.UnmessCore.downloadBlob(new Blob([bytes], { type: 'application/pdf' }), name, 'application/pdf');
    toast(`Downloaded ${name} (${(bytes.length / 1024).toFixed(1)} KB)`);
  }

  function parseRanges(str, max) {
    const set = new Set();
    str.split(',').forEach((p) => {
      const s = p.trim();
      const m = s.match(/^(\d+)\s*-\s*(\d+)$/);
      if (m) {
        const a = Math.max(1, Math.min(+m[1], max));
        const b = Math.max(1, Math.min(+m[2], max));
        for (let i = Math.min(a, b); i <= Math.max(a, b); i++) set.add(i - 1);
      } else if (/^\d+$/.test(s)) {
        const n = +s;
        if (n >= 1 && n <= max) set.add(n - 1);
      }
    });
    return set;
  }

  async function extractPdfTextPages(arrayBuf) {
    const pdf = await pdfjsLib.getDocument({ data: arrayBuf }).promise;
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const tc = await page.getTextContent();
      // Group items by approximate Y coordinate to preserve lines
      const linesMap = new Map();
      tc.items.forEach((it) => {
        const y = Math.round((it.transform[5] || 0) / 4) * 4;
        if (!linesMap.has(y)) linesMap.set(y, []);
        linesMap.get(y).push({ x: it.transform[4] || 0, str: it.str });
      });
      const sortedYs = [...linesMap.keys()].sort((a, b) => b - a);
      const lines = sortedYs.map((y) =>
        linesMap.get(y).sort((a, b) => a.x - b.x).map((o) => o.str).join(' ').replace(/\s+/g, ' ').trim()
      ).filter(Boolean);
      pages.push({ pageNum: i, lines });
    }
    return pages;
  }

  // ==================== 1. REMOVE PDF PAGES ====================
  function mountRemovePages(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select PDF</h3>
            <div id="rmDrop" class="drop-zone" tabindex="0"><input id="rmFile" type="file" accept=".pdf" hidden /><div class="drop-icon">🗑️</div><p class="drop-title" id="rmLbl">Drop a PDF file</p></div>
          </section>
          <section class="card">
            <h3>2. Pages to Delete</h3>
            <div class="field-group" style="margin-top:0;"><label>Pages to remove (e.g. 2, 4-5):</label><input id="rmIn" type="text" placeholder="e.g. 1, 3" disabled /></div>
            <button id="rmRun" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>🗑️ Remove Pages &amp; Download</button>
          </section>
        </aside>
        <section class="workspace"><div class="card preview-card"><div class="empty-state" id="rmInfo"><div class="empty-icon">🗑️</div><h3>Delete unwanted pages from any PDF</h3><p>Everything stays in your browser.</p></div></div></section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let bytes = null, count = 0, base = 'cleaned';
    bindDropZone(el('rmDrop'), el('rmFile'), async (fs) => {
      if (!needPdfLib(toast)) return;
      bytes = await fs[0].arrayBuffer();
      const doc = await PDFLib.PDFDocument.load(bytes);
      count = doc.getPageCount();
      base = fs[0].name.replace(/\.pdf$/i, '');
      el('rmLbl').textContent = `✅ ${fs[0].name} (${count} pages)`;
      el('rmIn').disabled = false;
      el('rmRun').disabled = false;
      el('rmInfo').innerHTML = `<div class="empty-icon">📄</div><h3>${fs[0].name}</h3><p>Has <strong>${count}</strong> pages. Enter page numbers to delete.</p>`;
    });
    el('rmRun').addEventListener('click', async () => {
      if (!bytes || !needPdfLib(toast)) return;
      const toDrop = parseRanges(el('rmIn').value, count);
      const keep = [];
      for (let i = 0; i < count; i++) if (!toDrop.has(i)) keep.push(i);
      if (!keep.length) return toast('You cannot delete every page.');
      const src = await PDFLib.PDFDocument.load(bytes);
      const out = await PDFLib.PDFDocument.create();
      (await out.copyPages(src, keep)).forEach((p) => out.addPage(p));
      dlPdf(await out.save(), `${base}_trimmed.pdf`, toast);
    });
  }

  // ==================== 2. ORGANIZE / REORDER PDF ====================
  function mountOrganizePdf(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select PDF</h3>
            <div id="ogDrop" class="drop-zone" tabindex="0"><input id="ogFile" type="file" accept=".pdf" hidden /><div class="drop-icon">📑</div><p class="drop-title" id="ogLbl">Drop a PDF file</p></div>
          </section>
          <section class="card">
            <h3>2. New Page Order</h3>
            <div class="field-group" style="margin-top:0;"><label>Comma-separated page order:</label><input id="ogOrder" type="text" placeholder="e.g. 3, 1, 2" disabled /></div>
            <div style="display:flex;gap:6px;margin-top:10px;">
              <button id="ogRev" class="btn btn-secondary btn-sm" type="button" disabled>⇅ Reverse All</button>
              <button id="ogRun" class="btn btn-primary btn-sm" style="flex:1;" type="button" disabled>⬇ Save New Order</button>
            </div>
          </section>
        </aside>
        <section class="workspace"><div class="card preview-card"><div class="empty-state" id="ogInfo"><div class="empty-icon">📑</div><h3>Reorder, duplicate, or reverse PDF pages</h3><p>Example: enter <code>3, 1, 2, 1</code> to move page 3 first and duplicate page 1.</p></div></div></section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let bytes = null, count = 0, base = 'organized';
    bindDropZone(el('ogDrop'), el('ogFile'), async (fs) => {
      if (!needPdfLib(toast)) return;
      bytes = await fs[0].arrayBuffer();
      const doc = await PDFLib.PDFDocument.load(bytes);
      count = doc.getPageCount();
      base = fs[0].name.replace(/\.pdf$/i, '');
      el('ogLbl').textContent = `✅ ${fs[0].name} (${count} pages)`;
      el('ogOrder').value = Array.from({ length: count }, (_, i) => i + 1).join(', ');
      el('ogOrder').disabled = false;
      el('ogRev').disabled = false;
      el('ogRun').disabled = false;
      el('ogInfo').innerHTML = `<div class="empty-icon">✅</div><h3>${fs[0].name} (${count} pages)</h3><p>Edit the page order on the left or click Reverse All.</p>`;
    });
    el('ogRev').addEventListener('click', () => {
      el('ogOrder').value = Array.from({ length: count }, (_, i) => count - i).join(', ');
    });
    el('ogRun').addEventListener('click', async () => {
      if (!bytes || !needPdfLib(toast)) return;
      const idx = el('ogOrder').value.split(',').map((x) => parseInt(x.trim(), 10) - 1).filter((n) => !Number.isNaN(n) && n >= 0 && n < count);
      if (!idx.length) return toast('Enter valid page numbers.');
      const src = await PDFLib.PDFDocument.load(bytes);
      const out = await PDFLib.PDFDocument.create();
      (await out.copyPages(src, idx)).forEach((p) => out.addPage(p));
      dlPdf(await out.save(), `${base}_reordered.pdf`, toast);
    });
  }

  // ==================== 3. REPAIR / REBUILD PDF ====================
  function mountRepairPdf(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="card">
        <h3>🔧 Repair &amp; Rebuild Corrupted PDF</h3>
        <p class="stat-label" style="margin-bottom:14px;">Re-parses broken cross-reference tables and copies all recoverable pages into a clean, standards-compliant PDF.</p>
        <div id="rpDrop" class="drop-zone" tabindex="0"><input id="rpFile" type="file" accept=".pdf" hidden /><div class="drop-icon">🔧</div><p class="drop-title" id="rpLbl">Drop a damaged or non-standard PDF</p></div>
        <div id="rpOut" style="margin-top:14px;font-size:0.86rem;color:var(--muted);"></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    bindDropZone(el('rpDrop'), el('rpFile'), async (fs) => {
      if (!needPdfLib(toast)) return;
      try {
        const src = await PDFLib.PDFDocument.load(await fs[0].arrayBuffer(), { ignoreEncryption: true, throwOnInvalidObject: false });
        const out = await PDFLib.PDFDocument.create();
        const pages = await out.copyPages(src, src.getPageIndices());
        pages.forEach((p) => out.addPage(p));
        const saved = await out.save({ useObjectStreams: true });
        el('rpOut').innerHTML = `✅ Recovered <strong>${pages.length}</strong> page(s) cleanly!`;
        dlPdf(saved, `${fs[0].name.replace(/\.pdf$/i, '')}_repaired.pdf`, toast);
      } catch (e) {
        el('rpOut').textContent = `❌ File could not be recovered: ${e.message}`;
      }
    });
  }

  // ==================== 4. EXCEL / CSV TO PDF ====================
  function mountExcelToPdf(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select Excel or CSV</h3>
            <div id="epDrop" class="drop-zone" tabindex="0"><input id="epFile" type="file" accept=".csv,.xlsx,.xls" hidden /><div class="drop-icon">📊</div><p class="drop-title" id="epLbl">Drop .XLSX or .CSV</p></div>
          </section>
          <section class="card">
            <h3>2. Page Layout</h3>
            <select id="epOrient"><option value="landscape">A4 Landscape (Best for wide tables)</option><option value="portrait">A4 Portrait</option></select>
            <button id="epRun" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>⬇ Convert &amp; Download PDF</button>
          </section>
        </aside>
        <section class="workspace"><div class="card preview-card"><div class="empty-state" id="epInfo"><div class="empty-icon">📊</div><h3>Turn Excel &amp; CSV tables into clean PDF reports</h3></div></div></section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let tableRows = [], base = 'spreadsheet';

    bindDropZone(el('epDrop'), el('epFile'), async (fs) => {
      const f = fs[0];
      base = f.name.replace(/\.[^.]+$/, '');
      if (f.name.toLowerCase().endsWith('.csv')) {
        tableRows = (await f.text()).split(/\r?\n/).filter(Boolean).map((l) => l.split(','));
      } else if (typeof XLSX !== 'undefined') {
        const wb = XLSX.read(new Uint8Array(await f.arrayBuffer()), { type: 'array' });
        tableRows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' });
      }
      el('epLbl').textContent = `✅ ${f.name} (${tableRows.length} rows)`;
      el('epRun').disabled = !tableRows.length;
      el('epInfo').innerHTML = `<div class="empty-icon">✅</div><h3>${f.name}</h3><p>Loaded <strong>${tableRows.length}</strong> rows ready to export as PDF.</p>`;
    });

    el('epRun').addEventListener('click', async () => {
      if (!tableRows.length || !needPdfLib(toast)) return;
      const doc = await PDFLib.PDFDocument.create();
      const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      const bold = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      const landscape = el('epOrient').value === 'landscape';
      const W = landscape ? 841.89 : 595.28, H = landscape ? 595.28 : 841.89;
      const margin = 32, rowH = 18;
      const cols = Math.max(1, (tableRows[0] || []).length);
      const colW = (W - margin * 2) / cols;

      let page = doc.addPage([W, H]);
      let y = H - margin;

      const sanitize = (s) => String(s == null ? '' : s).replace(/[^\x20-\x7E]/g, ' ').slice(0, Math.max(8, Math.floor(colW / 5)));

      tableRows.forEach((row, rIdx) => {
        if (y < margin + rowH) {
          page = doc.addPage([W, H]);
          y = H - margin;
        }
        const fnt = rIdx === 0 ? bold : font;
        if (rIdx === 0) {
          page.drawRectangle({ x: margin, y: y - 4, width: W - margin * 2, height: rowH, color: PDFLib.rgb(0.93, 0.94, 0.96) });
        }
        for (let c = 0; c < cols; c++) {
          page.drawText(sanitize(row[c]), { x: margin + c * colW + 4, y, size: 8.5, font: fnt, color: PDFLib.rgb(0.1, 0.1, 0.12) });
        }
        y -= rowH;
      });
      dlPdf(await doc.save(), `${base}.pdf`, toast);
    });
  }

  // ==================== 5. HTML / TEXT TO PDF ====================
  function mountHtmlToPdf(root, { toast }) {
    root.innerHTML = `
      <div class="card">
        <div class="card-header-row">
          <h3>📝 Text / HTML to PDF</h3>
          <button id="hpRun" class="btn btn-primary btn-sm" type="button">⬇ Generate PDF</button>
        </div>
        <div class="field-group" style="margin-top:0;"><label>Document Title</label><input id="hpTitle" type="text" value="Document" /></div>
        <div class="field-group"><label>Paste Text or HTML (tags auto-stripped cleanly for PDF text)</label><textarea id="hpBody" rows="12" placeholder="Paste your notes, article, or HTML content here..."></textarea></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    el('hpRun').addEventListener('click', async () => {
      if (!needPdfLib(toast)) return;
      const tmp = document.createElement('div');
      tmp.innerHTML = el('hpBody').value || 'Empty document';
      const plain = (tmp.textContent || tmp.innerText || '').replace(/[^\x20-\x7E\n]/g, ' ');
      const doc = await PDFLib.PDFDocument.create();
      const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      const bold = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      let page = doc.addPage([595.28, 841.89]);
      let y = 795;
      page.drawText((el('hpTitle').value || 'Document').replace(/[^\x20-\x7E]/g, ''), { x: 45, y, size: 16, font: bold });
      y -= 28;
      plain.split('\n').forEach((para) => {
        const words = para.split(' ');
        let line = '';
        words.forEach((w) => {
          if ((line + ' ' + w).length > 82) {
            if (y < 50) { page = doc.addPage([595.28, 841.89]); y = 795; }
            page.drawText(line.trim(), { x: 45, y, size: 10.5, font });
            y -= 15;
            line = w;
          } else line += ' ' + w;
        });
        if (line.trim()) {
          if (y < 50) { page = doc.addPage([595.28, 841.89]); y = 795; }
          page.drawText(line.trim(), { x: 45, y, size: 10.5, font });
          y -= 18;
        } else y -= 10;
      });
      dlPdf(await doc.save(), `${(el('hpTitle').value || 'document').toLowerCase().replace(/[^a-z0-9]+/g, '_')}.pdf`, toast);
    });
  }

  // ==================== 6. PDF TO JPG / PNG ====================
  function mountPdfToImg(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select PDF</h3>
            <div id="p2iDrop" class="drop-zone" tabindex="0"><input id="p2iFile" type="file" accept=".pdf" hidden /><div class="drop-icon">🖼️</div><p class="drop-title" id="p2iLbl">Drop a PDF file</p></div>
          </section>
          <section class="card">
            <h3>2. Image Format</h3>
            <select id="p2iFmt"><option value="image/jpeg">JPG (Smaller)</option><option value="image/png">PNG (Sharpest)</option></select>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card">
            <div class="preview-toolbar"><strong id="p2iMeta">Rendered Pages</strong></div>
            <div id="p2iGrid" class="media-results-grid"><div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">🖼️</div><h3>Convert every PDF page to crisp JPG or PNG images</h3></div></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    bindDropZone(el('p2iDrop'), el('p2iFile'), async (fs) => {
      if (!needPdfJs(toast)) return;
      try {
        const f = fs[0];
        const base = f.name.replace(/\.pdf$/i, '');
        const pdf = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
        const mime = el('p2iFmt').value;
        const ext = mime === 'image/png' ? 'png' : 'jpg';
        el('p2iLbl').textContent = `✅ ${f.name} (${pdf.numPages} pages)`;
        el('p2iMeta').textContent = `Rendered ${pdf.numPages} page(s)`;
        const grid = el('p2iGrid');
        grid.innerHTML = '';

        for (let i = 1; i <= Math.min(pdf.numPages, 30); i++) {
          const page = await pdf.getPage(i);
          const vp = page.getViewport({ scale: 1.8 });
          const canvas = document.createElement('canvas');
          canvas.width = vp.width;
          canvas.height = vp.height;
          await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
          const blob = await new Promise((r) => canvas.toBlob(r, mime, 0.92));
          const card = document.createElement('div');
          card.className = 'media-item-card';
          card.innerHTML = `<img class="media-thumb" src="${URL.createObjectURL(blob)}" alt="Page ${i}" /><strong>Page ${i}</strong><button class="btn btn-primary btn-sm dl">⬇ Download .${ext.toUpperCase()}</button>`;
          card.querySelector('.dl').addEventListener('click', () => window.UnmessCore.downloadBlob(blob, `${base}_page_${i}.${ext}`, mime));
          grid.appendChild(card);
        }
        toast(`Converted ${pdf.numPages} PDF page(s) to ${ext.toUpperCase()}!`);
      } catch (e) {
        toast(`Error rendering PDF: ${e.message}`);
      }
    });
  }

  // ==================== 7. PDF TO MARKDOWN / TEXT ====================
  function mountPdfToMd(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select PDF</h3>
            <div id="pm2Drop" class="drop-zone" tabindex="0"><input id="pm2File" type="file" accept=".pdf" hidden /><div class="drop-icon">📝</div><p class="drop-title" id="pm2Lbl">Drop a PDF file</p></div>
          </section>
        </aside>
        <section class="workspace">
          <div class="card">
            <div class="preview-toolbar" style="margin-bottom:10px;">
              <strong>Extracted Markdown / Text</strong>
              <div style="display:flex;gap:6px;">
                <button id="pm2Copy" class="btn btn-secondary btn-sm" type="button" disabled>📋 Copy</button>
                <button id="pm2Dl" class="btn btn-primary btn-sm" type="button" disabled>⬇ .MD</button>
              </div>
            </div>
            <textarea id="pm2Out" class="mono" rows="15" readonly placeholder="Drop a PDF to extract clean Markdown text for notes or LLMs..."></textarea>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let base = 'extracted';
    bindDropZone(el('pm2Drop'), el('pm2File'), async (fs) => {
      if (!needPdfJs(toast)) return;
      try {
        base = fs[0].name.replace(/\.pdf$/i, '');
        const pages = await extractPdfTextPages(await fs[0].arrayBuffer());
        el('pm2Out').value = pages.map((p) => `## Page ${p.pageNum}\n\n${p.lines.join('\n')}`).join('\n\n---\n\n');
        el('pm2Lbl').textContent = `✅ ${fs[0].name} (${pages.length} pages)`;
        el('pm2Copy').disabled = false;
        el('pm2Dl').disabled = false;
        toast(`Extracted text from ${pages.length} page(s)!`);
      } catch (e) { toast(e.message); }
    });
    el('pm2Copy').addEventListener('click', async () => { await navigator.clipboard.writeText(el('pm2Out').value); toast('Copied Markdown!'); });
    el('pm2Dl').addEventListener('click', () => { window.UnmessCore.downloadBlob(el('pm2Out').value, `${base}.md`, 'text/markdown'); toast(`Downloaded ${base}.md`); });
  }

  // ==================== 8. PDF TO EXCEL / CSV ====================
  function mountPdfToExcel(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="card">
        <div class="card-header-row">
          <h3>📊 Extract PDF Tables to Excel / CSV</h3>
          <div style="display:flex;gap:6px;">
            <button id="pxCsv" class="btn btn-secondary btn-sm" type="button" disabled>⬇ .CSV</button>
            <button id="pxXlsx" class="btn btn-primary btn-sm" type="button" disabled>⬇ .XLSX</button>
          </div>
        </div>
        <div id="pxDrop" class="drop-zone compact" tabindex="0"><input id="pxFile" type="file" accept=".pdf" hidden /><p class="drop-title" id="pxLbl">📄 Drop a text-based PDF (invoice, statement, report)</p></div>
        <div id="pxInfo" class="stat-label" style="margin-top:12px;">Extracts text lines into structured spreadsheet rows locally in your browser.</div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let rows = [], base = 'pdf_tables';
    bindDropZone(el('pxDrop'), el('pxFile'), async (fs) => {
      if (!needPdfJs(toast)) return;
      base = fs[0].name.replace(/\.pdf$/i, '');
      const pages = await extractPdfTextPages(await fs[0].arrayBuffer());
      rows = [['Page', 'Line Content']];
      pages.forEach((p) => p.lines.forEach((l) => rows.push([String(p.pageNum), ...l.split(/\s{2,}/)])));
      el('pxLbl').textContent = `✅ ${fs[0].name} (${rows.length - 1} rows extracted)`;
      el('pxCsv').disabled = false;
      el('pxXlsx').disabled = false;
      el('pxInfo').textContent = `Extracted ${rows.length - 1} rows across ${pages.length} page(s). Ready to download!`;
    });
    el('pxCsv').addEventListener('click', () => {
      const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
      window.UnmessCore.downloadBlob(csv, `${base}.csv`, 'text/csv');
      toast(`Downloaded ${base}.csv`);
    });
    el('pxXlsx').addEventListener('click', () => {
      if (typeof XLSX === 'undefined') return toast('Excel engine unavailable.');
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'PDF Data');
      XLSX.writeFile(wb, `${base}.xlsx`);
      toast(`Downloaded ${base}.xlsx`);
    });
  }

  // ==================== 9. PDF TO WORD (.DOC) ====================
  function mountPdfToWord(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="card">
        <h3>📘 Convert PDF to Editable Word (.doc)</h3>
        <p class="stat-label" style="margin-bottom:14px;">Extracts text and paragraphs locally in your browser and saves a Word-compatible <code>.doc</code> document.</p>
        <div id="p2wDrop" class="drop-zone" tabindex="0"><input id="p2wFile" type="file" accept=".pdf" hidden /><div class="drop-icon">📘</div><p class="drop-title" id="p2wLbl">Drop a PDF file to convert to Word</p></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    bindDropZone(el('p2wDrop'), el('p2wFile'), async (fs) => {
      if (!needPdfJs(toast)) return;
      const base = fs[0].name.replace(/\.pdf$/i, '');
      const pages = await extractPdfTextPages(await fs[0].arrayBuffer());
      const body = pages.map((p) => p.lines.map((l) => `<p>${l.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</p>`).join('')).join('<hr/>');
      const html = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word'><head><meta charset='utf-8'></head><body>${body}</body></html>`;
      el('p2wLbl').textContent = `✅ Converted ${fs[0].name} (${pages.length} pages)`;
      window.UnmessCore.downloadBlob(html, `${base}.doc`, 'application/msword');
      toast(`Downloaded ${base}.doc`);
    });
  }

  // ==================== 10. CROP PDF MARGINS ====================
  function mountCropPdf(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select PDF</h3>
            <div id="cp2Drop" class="drop-zone" tabindex="0"><input id="cp2File" type="file" accept=".pdf" hidden /><div class="drop-icon">✂️</div><p class="drop-title" id="cp2Lbl">Drop a PDF file</p></div>
          </section>
          <section class="card">
            <h3>2. Trim Margins (points)</h3>
            <div class="row-2">
              <div class="field-group" style="margin-top:0;"><label>Top</label><input id="cpT" type="number" value="36" min="0" /></div>
              <div class="field-group" style="margin-top:0;"><label>Bottom</label><input id="cpB" type="number" value="36" min="0" /></div>
              <div class="field-group"><label>Left</label><input id="cpL" type="number" value="36" min="0" /></div>
              <div class="field-group"><label>Right</label><input id="cpR" type="number" value="36" min="0" /></div>
            </div>
            <button id="cp2Run" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>✂️ Crop &amp; Download PDF</button>
          </section>
        </aside>
        <section class="workspace"><div class="card preview-card"><div class="empty-state" id="cp2Info"><div class="empty-icon">✂️</div><h3>Trim extra white margins across every PDF page</h3><p>72 points = 1 inch.</p></div></div></section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let bytes = null, base = 'cropped';
    bindDropZone(el('cp2Drop'), el('cp2File'), async (fs) => {
      if (!needPdfLib(toast)) return;
      bytes = await fs[0].arrayBuffer();
      base = fs[0].name.replace(/\.pdf$/i, '');
      const doc = await PDFLib.PDFDocument.load(bytes);
      el('cp2Lbl').textContent = `✅ ${fs[0].name} (${doc.getPageCount()} pages)`;
      el('cp2Run').disabled = false;
      el('cp2Info').innerHTML = `<div class="empty-icon">✅</div><h3>${fs[0].name} ready to crop</h3>`;
    });
    el('cp2Run').addEventListener('click', async () => {
      if (!bytes || !needPdfLib(toast)) return;
      const t = +el('cpT').value || 0, b = +el('cpB').value || 0, l = +el('cpL').value || 0, r = +el('cpR').value || 0;
      const doc = await PDFLib.PDFDocument.load(bytes);
      doc.getPages().forEach((p) => {
        const { width, height } = p.getSize();
        p.setCropBox(l, b, Math.max(50, width - l - r), Math.max(50, height - t - b));
      });
      dlPdf(await doc.save(), `${base}_cropped.pdf`, toast);
    });
  }

  // ==================== 11. SIGN PDF (SIGNATURE PAD) ====================
  function mountSignPdf(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select PDF</h3>
            <div id="sgDrop" class="drop-zone" tabindex="0"><input id="sgFile" type="file" accept=".pdf" hidden /><div class="drop-icon">✍️</div><p class="drop-title" id="sgLbl">Drop PDF to sign</p></div>
          </section>
          <section class="card">
            <h3>2. Placement</h3>
            <div class="field-group" style="margin-top:0;"><label>Page Number (0 = Last Page)</label><input id="sgPage" type="number" value="0" min="0" /></div>
            <div class="field-group"><label>Position</label><select id="sgPos"><option value="br">Bottom Right</option><option value="bl">Bottom Left</option><option value="bc">Bottom Center</option></select></div>
            <button id="sgRun" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>✍️ Sign &amp; Download PDF</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card">
            <div class="card-header-row"><h3>Draw Your Signature Below</h3><button id="sgClr" class="btn btn-secondary btn-sm" type="button">Clear Pad</button></div>
            <canvas id="sgPad" width="560" height="190" style="width:100%;height:190px;background:#fff;border:1.5px dashed var(--border-strong);border-radius:10px;cursor:crosshair;touch-action:none;"></canvas>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const pad = el('sgPad'), ctx = pad.getContext('2d');
    ctx.strokeStyle = '#111827'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    let drawing = false, bytes = null, base = 'signed';

    const pos = (e) => {
      const r = pad.getBoundingClientRect();
      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      const cy = e.touches ? e.touches[0].clientY : e.clientY;
      return { x: ((cx - r.left) / r.width) * pad.width, y: ((cy - r.top) / r.height) * pad.height };
    };
    const start = (e) => { drawing = true; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
    const move = (e) => { if (!drawing) return; e.preventDefault(); const p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); };
    const end = () => { drawing = false; };
    pad.addEventListener('mousedown', start); pad.addEventListener('mousemove', move); window.addEventListener('mouseup', end);
    pad.addEventListener('touchstart', start); pad.addEventListener('touchmove', move); window.addEventListener('touchend', end);
    el('sgClr').addEventListener('click', () => ctx.clearRect(0, 0, pad.width, pad.height));

    bindDropZone(el('sgDrop'), el('sgFile'), async (fs) => {
      bytes = await fs[0].arrayBuffer();
      base = fs[0].name.replace(/\.pdf$/i, '');
      el('sgLbl').textContent = `✅ ${fs[0].name}`;
      el('sgRun').disabled = false;
    });

    el('sgRun').addEventListener('click', async () => {
      if (!bytes || !needPdfLib(toast)) return;
      const doc = await PDFLib.PDFDocument.load(bytes);
      const pngBlob = await new Promise((r) => pad.toBlob(r, 'image/png'));
      const sigImg = await doc.embedPng(await pngBlob.arrayBuffer());
      const pages = doc.getPages();
      const reqP = +el('sgPage').value;
      const page = reqP > 0 && reqP <= pages.length ? pages[reqP - 1] : pages[pages.length - 1];
      const { width } = page.getSize();
      const sigW = 150, sigH = 52;
      const p = el('sgPos').value;
      const x = p === 'bl' ? 48 : p === 'bc' ? (width - sigW) / 2 : width - sigW - 48;
      page.drawImage(sigImg, { x, y: 42, width: sigW, height: sigH });
      dlPdf(await doc.save(), `${base}_signed.pdf`, toast);
    });
  }

  // ==================== 12. COMPARE TWO PDFS ====================
  function mountComparePdf(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="row-2" style="margin-bottom:14px;">
        <div class="card"><h3>PDF A (Original)</h3><div id="cpDropA" class="drop-zone compact" tabindex="0"><input id="cpFileA" type="file" accept=".pdf" hidden /><p class="drop-title" id="cpLblA">📄 Drop PDF A</p></div></div>
        <div class="card"><h3>PDF B (Updated)</h3><div id="cpDropB" class="drop-zone compact" tabindex="0"><input id="cpFileB" type="file" accept=".pdf" hidden /><p class="drop-title" id="cpLblB">📄 Drop PDF B</p></div></div>
      </div>
      <div class="card">
        <div class="preview-toolbar" style="margin-bottom:10px;"><strong>Text Differences</strong><button id="cpBtn" class="btn btn-primary btn-sm" type="button" disabled>Compare PDFs</button></div>
        <div id="cpOut" class="mono" style="font-size:0.8rem;white-space:pre-wrap;max-height:380px;overflow:auto;">Upload two PDFs to compare their text line by line.</div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let bufA = null, bufB = null;
    const sync = () => { el('cpBtn').disabled = !(bufA && bufB); };
    bindDropZone(el('cpDropA'), el('cpFileA'), async (fs) => { bufA = await fs[0].arrayBuffer(); el('cpLblA').textContent = `✅ ${fs[0].name}`; sync(); });
    bindDropZone(el('cpDropB'), el('cpFileB'), async (fs) => { bufB = await fs[0].arrayBuffer(); el('cpLblB').textContent = `✅ ${fs[0].name}`; sync(); });
    el('cpBtn').addEventListener('click', async () => {
      if (!needPdfJs(toast)) return;
      const a = (await extractPdfTextPages(bufA.slice(0))).flatMap((p) => p.lines);
      const b = (await extractPdfTextPages(bufB.slice(0))).flatMap((p) => p.lines);
      const max = Math.max(a.length, b.length), out = [];
      const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
      for (let i = 0; i < max; i++) {
        if ((a[i] || '') === (b[i] || '')) out.push(`<div style="color:var(--muted);">  ${esc(a[i] || '')}</div>`);
        else {
          if (a[i]) out.push(`<div style="background:var(--danger-bg);color:var(--danger-text);">- ${esc(a[i])}</div>`);
          if (b[i]) out.push(`<div style="background:var(--ok-bg);color:var(--ok-text);">+ ${esc(b[i])}</div>`);
        }
      }
      el('cpOut').innerHTML = out.join('');
      toast('Comparison complete!');
    });
  }

  return {
    mountRemovePages, mountOrganizePdf, mountRepairPdf, mountExcelToPdf, mountHtmlToPdf,
    mountPdfToImg, mountPdfToMd, mountPdfToExcel, mountPdfToWord, mountCropPdf, mountSignPdf, mountComparePdf
  };
})();
