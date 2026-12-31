window.UnmessPdfSejda = (() => {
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

  // ==================== 1. ALTERNATE & MIX PDFs ====================
  function mountAlternateMix(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="row-2" style="margin-bottom:14px;">
        <div class="card"><h3>Odd Pages PDF (File A)</h3><div id="amDropA" class="drop-zone compact" tabindex="0"><input id="amFileA" type="file" accept=".pdf" hidden /><p class="drop-title" id="amLblA">📄 Drop PDF A (Pages 1, 3, 5...)</p></div></div>
        <div class="card"><h3>Even Pages PDF (File B)</h3><div id="amDropB" class="drop-zone compact" tabindex="0"><input id="amFileB" type="file" accept=".pdf" hidden /><p class="drop-title" id="amLblB">📄 Drop PDF B (Pages 2, 4, 6...)</p></div></div>
      </div>
      <div class="card">
        <div class="preview-toolbar">
          <label class="rule-item" style="margin:0;"><input type="checkbox" id="amRevB" /><div><strong>Reverse File B Order</strong><span>Enable if your scanner scanned even pages backwards</span></div></label>
          <button id="amRun" class="btn btn-primary" type="button" disabled>🔀 Alternate &amp; Download PDF</button>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let bufA = null, bufB = null;
    const sync = () => { el('amRun').disabled = !(bufA && bufB); };
    bindDropZone(el('amDropA'), el('amFileA'), async (fs) => { bufA = await fs[0].arrayBuffer(); el('amLblA').textContent = `✅ ${fs[0].name}`; sync(); });
    bindDropZone(el('amDropB'), el('amFileB'), async (fs) => { bufB = await fs[0].arrayBuffer(); el('amLblB').textContent = `✅ ${fs[0].name}`; sync(); });
    el('amRun').addEventListener('click', async () => {
      if (!needPdfLib(toast)) return;
      const docA = await PDFLib.PDFDocument.load(bufA);
      const docB = await PDFLib.PDFDocument.load(bufB);
      const out = await PDFLib.PDFDocument.create();
      const idxA = docA.getPageIndices();
      const idxB = docB.getPageIndices();
      if (el('amRevB').checked) idxB.reverse();
      const pA = await out.copyPages(docA, idxA);
      const pB = await out.copyPages(docB, idxB);
      const max = Math.max(pA.length, pB.length);
      for (let i = 0; i < max; i++) {
        if (i < pA.length) out.addPage(pA[i]);
        if (i < pB.length) out.addPage(pB[i]);
      }
      dlPdf(await out.save(), 'unmesskit_alternated.pdf', toast);
    });
  }

  // ==================== 2. SPLIT PDF IN HALF (BOOK SPREADS) ====================
  function mountSplitHalf(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select Spread PDF</h3>
            <div id="shDrop" class="drop-zone" tabindex="0"><input id="shFile" type="file" accept=".pdf" hidden /><div class="drop-icon">📖</div><p class="drop-title" id="shLbl">Drop 2-page spread PDF</p></div>
          </section>
          <section class="card">
            <h3>2. Split Direction</h3>
            <select id="shDir">
              <option value="v">Vertical Split (Left &amp; Right halves — A3 → 2× A4)</option>
              <option value="h">Horizontal Split (Top &amp; Bottom halves)</option>
            </select>
            <button id="shRun" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>✂️ Split in Half &amp; Download</button>
          </section>
        </aside>
        <section class="workspace"><div class="card preview-card"><div class="empty-state" id="shInfo"><div class="empty-icon">📖</div><h3>Split double-page book scans into single pages</h3><p>Turns every 2-up spread into 2 clean individual pages cleanly.</p></div></div></section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let buf = null, base = 'split_half';
    bindDropZone(el('shDrop'), el('shFile'), async (fs) => {
      buf = await fs[0].arrayBuffer();
      base = fs[0].name.replace(/\.pdf$/i, '');
      el('shLbl').textContent = `✅ ${fs[0].name}`;
      el('shRun').disabled = false;
      el('shInfo').innerHTML = `<div class="empty-icon">✅</div><h3>${fs[0].name} ready to split in half</h3>`;
    });
    el('shRun').addEventListener('click', async () => {
      if (!buf || !needPdfLib(toast)) return;
      const src = await PDFLib.PDFDocument.load(buf);
      const out = await PDFLib.PDFDocument.create();
      const vertical = el('shDir').value === 'v';
      for (const i of src.getPageIndices()) {
        const [p1] = await out.copyPages(src, [i]);
        const [p2] = await out.copyPages(src, [i]);
        const { width, height } = p1.getSize();
        if (vertical) {
          p1.setCropBox(0, 0, width / 2, height);
          p2.setCropBox(width / 2, 0, width / 2, height);
        } else {
          p1.setCropBox(0, height / 2, width, height / 2);
          p2.setCropBox(0, 0, width, height / 2);
        }
        out.addPage(p1);
        out.addPage(p2);
      }
      dlPdf(await out.save(), `${base}_split_halves.pdf`, toast);
    });
  }

  // ==================== 3. FLATTEN PDF (MAKE READ-ONLY) ====================
  function mountFlattenPdf(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="card">
        <h3>📋 Flatten PDF (Make Fillable Forms Read-Only)</h3>
        <p class="stat-label" style="margin-bottom:14px;">Locks form fields permanently so recipients cannot edit your filled answers.</p>
        <div id="flDrop" class="drop-zone" tabindex="0"><input id="flFile" type="file" accept=".pdf" hidden /><div class="drop-icon">📋</div><p class="drop-title" id="flLbl">Drop a fillable PDF to flatten</p></div>
        <div id="flStatus" class="stat-label" style="margin-top:12px;"></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    bindDropZone(el('flDrop'), el('flFile'), async (fs) => {
      if (!needPdfLib(toast)) return;
      try {
        const doc = await PDFLib.PDFDocument.load(await fs[0].arrayBuffer());
        try { doc.getForm().flatten(); } catch { /* PDF has no AcroForm */ }
        el('flLbl').textContent = `✅ Flattened ${fs[0].name}`;
        el('flStatus').textContent = 'Form fields flattened cleanly into static page content.';
        dlPdf(await doc.save(), `${fs[0].name.replace(/\.pdf$/i, '')}_flattened.pdf`, toast);
      } catch (e) { toast(e.message); }
    });
  }

  // ==================== 4. EDIT PDF METADATA ====================
  function mountEditMetadata(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select PDF</h3>
            <div id="mdDrop" class="drop-zone" tabindex="0"><input id="mdFile" type="file" accept=".pdf" hidden /><div class="drop-icon">🏷️</div><p class="drop-title" id="mdLbl">Drop PDF to inspect metadata</p></div>
          </section>
        </aside>
        <section class="workspace">
          <div class="card">
            <div class="card-header-row"><h3>PDF Metadata Fields</h3><button id="mdWipe" class="btn btn-secondary btn-sm" type="button" disabled>🧹 Wipe All</button></div>
            <div class="row-2">
              <div class="field-group" style="margin-top:0;"><label>Title</label><input id="mdT" type="text" disabled /></div>
              <div class="field-group" style="margin-top:0;"><label>Author</label><input id="mdA" type="text" disabled /></div>
              <div class="field-group"><label>Subject</label><input id="mdS" type="text" disabled /></div>
              <div class="field-group"><label>Keywords (comma-separated)</label><input id="mdK" type="text" disabled /></div>
            </div>
            <button id="mdSave" class="btn btn-primary" style="margin-top:14px;" type="button" disabled>⬇ Save Metadata &amp; Download PDF</button>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let buf = null, base = 'document';
    bindDropZone(el('mdDrop'), el('mdFile'), async (fs) => {
      if (!needPdfLib(toast)) return;
      buf = await fs[0].arrayBuffer();
      base = fs[0].name.replace(/\.pdf$/i, '');
      const doc = await PDFLib.PDFDocument.load(buf);
      el('mdLbl').textContent = `✅ ${fs[0].name}`;
      el('mdT').value = doc.getTitle() || '';
      el('mdA').value = doc.getAuthor() || '';
      el('mdS').value = doc.getSubject() || '';
      el('mdK').value = doc.getKeywords() || '';
      ['mdT', 'mdA', 'mdS', 'mdK', 'mdWipe', 'mdSave'].forEach((id) => (el(id).disabled = false));
    });
    el('mdWipe').addEventListener('click', () => { ['mdT', 'mdA', 'mdS', 'mdK'].forEach((id) => (el(id).value = '')); });
    el('mdSave').addEventListener('click', async () => {
      const doc = await PDFLib.PDFDocument.load(buf);
      doc.setTitle(el('mdT').value);
      doc.setAuthor(el('mdA').value);
      doc.setSubject(el('mdS').value);
      doc.setKeywords(el('mdK').value.split(',').map((s) => s.trim()).filter(Boolean));
      dlPdf(await doc.save(), `${base}_metadata.pdf`, toast);
    });
  }

  // ==================== 5. BATES NUMBERING & HEADER / FOOTER ====================
  function mountBatesHeader(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select PDF</h3>
            <div id="bhDrop" class="drop-zone" tabindex="0"><input id="bhFile" type="file" accept=".pdf" hidden /><div class="drop-icon">⚖️</div><p class="drop-title" id="bhLbl">Drop PDF file</p></div>
          </section>
        </aside>
        <section class="workspace">
          <div class="card">
            <h3>Header, Footer &amp; Bates Numbering</h3>
            <div class="row-2">
              <div class="field-group" style="margin-top:0;"><label>Header Text (Top Center)</label><input id="bhHead" type="text" placeholder="e.g. CONFIDENTIAL — CASE #2026" /></div>
              <div class="field-group" style="margin-top:0;"><label>Footer Text (Bottom Left)</label><input id="bhFoot" type="text" placeholder="e.g. Internal Review Copy" /></div>
              <div class="field-group"><label>Bates Prefix (Bottom Right)</label><input id="bhPref" type="text" value="DOC-" /></div>
              <div class="field-group"><label>Start Number</label><input id="bhStart" type="number" value="1" min="0" /></div>
            </div>
            <button id="bhRun" class="btn btn-primary" style="margin-top:14px;" type="button" disabled>⬇ Apply &amp; Download PDF</button>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let buf = null, base = 'bates';
    bindDropZone(el('bhDrop'), el('bhFile'), async (fs) => {
      buf = await fs[0].arrayBuffer();
      base = fs[0].name.replace(/\.pdf$/i, '');
      el('bhLbl').textContent = `✅ ${fs[0].name}`;
      el('bhRun').disabled = false;
    });
    el('bhRun').addEventListener('click', async () => {
      if (!buf || !needPdfLib(toast)) return;
      const doc = await PDFLib.PDFDocument.load(buf);
      const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
      const head = el('bhHead').value.trim();
      const foot = el('bhFoot').value.trim();
      const pref = el('bhPref').value;
      const start = +el('bhStart').value || 1;
      doc.getPages().forEach((p, idx) => {
        const { width, height } = p.getSize();
        if (head) p.drawText(head, { x: Math.max(36, (width - head.length * 5.2) / 2), y: height - 24, size: 9.5, font, color: PDFLib.rgb(0.3, 0.3, 0.3) });
        if (foot) p.drawText(foot, { x: 36, y: 18, size: 9.5, font, color: PDFLib.rgb(0.3, 0.3, 0.3) });
        if (pref !== '') {
          const bates = `${pref}${String(start + idx).padStart(4, '0')}`;
          p.drawText(bates, { x: width - bates.length * 6 - 36, y: 18, size: 9.5, font, color: PDFLib.rgb(0.2, 0.2, 0.25) });
        }
      });
      dlPdf(await doc.save(), `${base}_numbered.pdf`, toast);
    });
  }

  // ==================== 6. GRAYSCALE PDF ====================
  function mountGrayscalePdf(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="card">
        <h3>⬛ Convert PDF to Grayscale (Black &amp; White)</h3>
        <p class="stat-label" style="margin-bottom:14px;">Converts every page cleanly into black-and-white grayscale for ink-saving printing.</p>
        <div id="gsDrop" class="drop-zone" tabindex="0"><input id="gsFile" type="file" accept=".pdf" hidden /><div class="drop-icon">⬛</div><p class="drop-title" id="gsLbl">Drop a color PDF to convert to Grayscale</p></div>
        <div id="gsProg" class="stat-label" style="margin-top:12px;"></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    bindDropZone(el('gsDrop'), el('gsFile'), async (fs) => {
      if (!needPdfJs(toast) || !needPdfLib(toast)) return;
      const f = fs[0];
      const base = f.name.replace(/\.pdf$/i, '');
      const pdf = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
      const out = await PDFLib.PDFDocument.create();
      el('gsProg').textContent = `Converting ${pdf.numPages} page(s) to grayscale...`;
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale: 1.5 });
        const c = document.createElement('canvas');
        c.width = vp.width; c.height = vp.height;
        const ctx = c.getContext('2d');
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        const imgData = ctx.getImageData(0, 0, c.width, c.height);
        const d = imgData.data;
        for (let k = 0; k < d.length; k += 4) {
          const g = 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2];
          d[k] = d[k + 1] = d[k + 2] = g;
        }
        ctx.putImageData(imgData, 0, 0);
        const jpg = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88));
        const emb = await out.embedJpg(await jpg.arrayBuffer());
        const np = out.addPage([vp.width / 1.5, vp.height / 1.5]);
        np.drawImage(emb, { x: 0, y: 0, width: vp.width / 1.5, height: vp.height / 1.5 });
      }
      el('gsLbl').textContent = `✅ Converted ${f.name} (${pdf.numPages} pages)`;
      el('gsProg').textContent = 'Done!';
      dlPdf(await out.save(), `${base}_grayscale.pdf`, toast);
    });
  }

  // ==================== 7. RESIZE PDF PAGES (A4 / LETTER / PADDING) ====================
  function mountResizePdf(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select PDF</h3>
            <div id="rzDrop" class="drop-zone" tabindex="0"><input id="rzFile" type="file" accept=".pdf" hidden /><div class="drop-icon">📐</div><p class="drop-title" id="rzLbl">Drop PDF to resize</p></div>
          </section>
          <section class="card">
            <h3>2. Target Page Size</h3>
            <select id="rzSize">
              <option value="a4">A4 Portrait (595 × 842 pt)</option>
              <option value="letter">US Letter (612 × 792 pt)</option>
              <option value="a4l">A4 Landscape (842 × 595 pt)</option>
            </select>
            <div class="field-group"><label>Extra White Margin (pt)</label><input id="rzPad" type="number" value="20" min="0" max="150" /></div>
            <button id="rzRun" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>📐 Resize &amp; Download PDF</button>
          </section>
        </aside>
        <section class="workspace"><div class="card preview-card"><div class="empty-state" id="rzInfo"><div class="empty-icon">📐</div><h3>Standardize mixed page sizes to A4 or US Letter</h3></div></div></section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let buf = null, base = 'resized';
    bindDropZone(el('rzDrop'), el('rzFile'), async (fs) => {
      buf = await fs[0].arrayBuffer();
      base = fs[0].name.replace(/\.pdf$/i, '');
      el('rzLbl').textContent = `✅ ${fs[0].name}`;
      el('rzRun').disabled = false;
      el('rzInfo').innerHTML = `<div class="empty-icon">✅</div><h3>${fs[0].name} ready to resize</h3>`;
    });
    el('rzRun').addEventListener('click', async () => {
      if (!buf || !needPdfLib(toast)) return;
      const sizes = { a4: [595.28, 841.89], letter: [612, 792], a4l: [841.89, 595.28] };
      const [W, H] = sizes[el('rzSize').value];
      const pad = +el('rzPad').value || 0;
      const src = await PDFLib.PDFDocument.load(buf);
      const out = await PDFLib.PDFDocument.create();
      const embedded = await out.embedPages(src.getPages());
      embedded.forEach((ep) => {
        const p = out.addPage([W, H]);
        const scale = Math.min((W - pad * 2) / ep.width, (H - pad * 2) / ep.height);
        const w = ep.width * scale, h = ep.height * scale;
        p.drawPage(ep, { x: (W - w) / 2, y: (H - h) / 2, width: w, height: h });
      });
      dlPdf(await out.save(), `${base}_${el('rzSize').value}.pdf`, toast);
    });
  }

  // ==================== 8. N-UP PDF (2-UP / 4-UP PER SHEET) ====================
  function mountNupPdf(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select PDF</h3>
            <div id="nuDrop" class="drop-zone" tabindex="0"><input id="nuFile" type="file" accept=".pdf" hidden /><div class="drop-icon">⊞</div><p class="drop-title" id="nuLbl">Drop PDF for N-Up layout</p></div>
          </section>
          <section class="card">
            <h3>2. Pages Per Sheet</h3>
            <select id="nuMode">
              <option value="2">2-Up (2 pages side-by-side on A4 Landscape)</option>
              <option value="4">4-Up (2×2 grid on A4 Portrait)</option>
            </select>
            <button id="nuRun" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>⊞ Create N-Up PDF</button>
          </section>
        </aside>
        <section class="workspace"><div class="card preview-card"><div class="empty-state" id="nuInfo"><div class="empty-icon">⊞</div><h3>Print 2 or 4 PDF pages per sheet to save paper</h3></div></div></section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let buf = null, base = 'nup';
    bindDropZone(el('nuDrop'), el('nuFile'), async (fs) => {
      buf = await fs[0].arrayBuffer();
      base = fs[0].name.replace(/\.pdf$/i, '');
      el('nuLbl').textContent = `✅ ${fs[0].name}`;
      el('nuRun').disabled = false;
      el('nuInfo').innerHTML = `<div class="empty-icon">✅</div><h3>${fs[0].name} ready for N-Up layout</h3>`;
    });
    el('nuRun').addEventListener('click', async () => {
      if (!buf || !needPdfLib(toast)) return;
      const mode = +el('nuMode').value;
      const src = await PDFLib.PDFDocument.load(buf);
      const out = await PDFLib.PDFDocument.create();
      const embedded = await out.embedPages(src.getPages());
      const cols = 2, rows = mode === 4 ? 2 : 1;
      const W = mode === 2 ? 841.89 : 595.28, H = mode === 2 ? 595.28 : 841.89;
      const cellW = (W - 36) / cols, cellH = (H - 36) / rows;
      for (let i = 0; i < embedded.length; i += mode) {
        const p = out.addPage([W, H]);
        for (let k = 0; k < mode && i + k < embedded.length; k++) {
          const ep = embedded[i + k];
          const c = k % cols, r = Math.floor(k / cols);
          const scale = Math.min((cellW - 12) / ep.width, (cellH - 12) / ep.height);
          const w = ep.width * scale, h = ep.height * scale;
          const x = 18 + c * cellW + (cellW - w) / 2;
          const y = H - 18 - (r + 1) * cellH + (cellH - h) / 2;
          p.drawPage(ep, { x, y, width: w, height: h });
        }
      }
      dlPdf(await out.save(), `${base}_${mode}up.pdf`, toast);
    });
  }

  // ==================== 9. REMOVE PDF ANNOTATIONS ====================
  function mountRemoveAnnots(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="card">
        <h3>🧹 Remove All PDF Comments, Highlights &amp; Annotations</h3>
        <p class="stat-label" style="margin-bottom:14px;">Strips sticky notes, reviewer highlights, strikeouts, and embedded links from every page cleanly.</p>
        <div id="raDrop" class="drop-zone" tabindex="0"><input id="raFile" type="file" accept=".pdf" hidden /><div class="drop-icon">🧹</div><p class="drop-title" id="raLbl">Drop an annotated PDF to scrub comments</p></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    bindDropZone(el('raDrop'), el('raFile'), async (fs) => {
      if (!needPdfLib(toast)) return;
      const doc = await PDFLib.PDFDocument.load(await fs[0].arrayBuffer());
      doc.getPages().forEach((p) => {
        p.node.delete(PDFLib.PDFName.of('Annots'));
      });
      el('raLbl').textContent = `✅ Scrubbed annotations from ${fs[0].name}`;
      dlPdf(await doc.save(), `${fs[0].name.replace(/\.pdf$/i, '')}_clean_annots.pdf`, toast);
    });
  }

  // ==================== 10. FLIP / MIRROR PDF PAGES ====================
  function mountFlipPdf(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select PDF</h3>
            <div id="fpDrop" class="drop-zone" tabindex="0"><input id="fpFile" type="file" accept=".pdf" hidden /><div class="drop-icon">↔️</div><p class="drop-title" id="fpLbl">Drop PDF to flip/mirror</p></div>
          </section>
          <section class="card">
            <h3>2. Flip Direction</h3>
            <select id="fpDir">
              <option value="h">Mirror Horizontally (Left ↔ Right)</option>
              <option value="v">Flip Vertically (Top ↕ Bottom)</option>
            </select>
            <button id="fpRun" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>↔️ Flip &amp; Download PDF</button>
          </section>
        </aside>
        <section class="workspace"><div class="card preview-card"><div class="empty-state" id="fpInfo"><div class="empty-icon">↔️</div><h3>Mirror PDF pages horizontally or vertically</h3></div></div></section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let buf = null, base = 'flipped';
    bindDropZone(el('fpDrop'), el('fpFile'), async (fs) => {
      buf = await fs[0].arrayBuffer();
      base = fs[0].name.replace(/\.pdf$/i, '');
      el('fpLbl').textContent = `✅ ${fs[0].name}`;
      el('fpRun').disabled = false;
      el('fpInfo').innerHTML = `<div class="empty-icon">✅</div><h3>${fs[0].name} ready to flip</h3>`;
    });
    el('fpRun').addEventListener('click', async () => {
      if (!buf || !needPdfJs(toast) || !needPdfLib(toast)) return;
      const pdf = await pdfjsLib.getDocument({ data: buf.slice(0) }).promise;
      const out = await PDFLib.PDFDocument.create();
      const horiz = el('fpDir').value === 'h';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale: 1.5 });
        const srcC = document.createElement('canvas');
        srcC.width = vp.width; srcC.height = vp.height;
        await page.render({ canvasContext: srcC.getContext('2d'), viewport: vp }).promise;
        const dstC = document.createElement('canvas');
        dstC.width = vp.width; dstC.height = vp.height;
        const dCtx = dstC.getContext('2d');
        dCtx.translate(horiz ? vp.width : 0, horiz ? 0 : vp.height);
        dCtx.scale(horiz ? -1 : 1, horiz ? 1 : -1);
        dCtx.drawImage(srcC, 0, 0);
        const jpg = await new Promise((r) => dstC.toBlob(r, 'image/jpeg', 0.9));
        const emb = await out.embedJpg(await jpg.arrayBuffer());
        const np = out.addPage([vp.width / 1.5, vp.height / 1.5]);
        np.drawImage(emb, { x: 0, y: 0, width: vp.width / 1.5, height: vp.height / 1.5 });
      }
      dlPdf(await out.save(), `${base}_flipped.pdf`, toast);
    });
  }

  return {
    mountAlternateMix, mountSplitHalf, mountFlattenPdf, mountEditMetadata, mountBatesHeader,
    mountGrayscalePdf, mountResizePdf, mountNupPdf, mountRemoveAnnots, mountFlipPdf
  };
})();
