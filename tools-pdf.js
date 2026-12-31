window.UnmessPdf = (() => {
  'use strict';

  function needPdfLib(toast) {
    if (typeof PDFLib === 'undefined') {
      toast('PDF engine is still loading — please try again in 1 second.');
      return false;
    }
    return true;
  }

  function downloadPdfBytes(bytes, filename, toast) {
    window.UnmessCore.downloadBlob(new Blob([bytes], { type: 'application/pdf' }), filename, 'application/pdf');
    toast(`Downloaded ${filename} (${(bytes.length / 1024).toFixed(1)} KB)`);
  }

  function parsePageRanges(str, maxPage) {
    const out = [];
    const seen = new Set();
    str.split(',').forEach((part) => {
      const p = part.trim();
      if (!p) return;
      const m = p.match(/^(\d+)\s*-\s*(\d+)$/);
      if (m) {
        const start = Math.max(1, Math.min(+m[1], maxPage));
        const end = Math.max(1, Math.min(+m[2], maxPage));
        const step = start <= end ? 1 : -1;
        for (let i = start; step > 0 ? i <= end : i >= end; i += step) {
          if (!seen.has(i)) { seen.add(i); out.push(i - 1); }
        }
      } else if (/^\d+$/.test(p)) {
        const n = +p;
        if (n >= 1 && n <= maxPage && !seen.has(n)) { seen.add(n); out.push(n - 1); }
      }
    });
    return out;
  }

  // ==================== 1. MERGE PDF ====================
  function mountMergePdf(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Add PDF Files</h3>
            <div id="pmDrop" class="drop-zone" tabindex="0"><input id="pmFile" type="file" accept=".pdf" multiple hidden /><div class="drop-icon">📎</div><p class="drop-title">Drop 2+ PDF files</p><p class="drop-sub">or <span class="link-text">browse PDFs</span></p></div>
            <button id="pmClear" class="btn btn-secondary btn-full" type="button" style="margin-top:10px;" disabled>Clear List</button>
          </section>
          <section class="card">
            <h3>2. Export</h3>
            <button id="pmRun" class="btn btn-primary btn-full" type="button" disabled>⬇ Merge &amp; Download PDF</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card">
            <div class="preview-toolbar"><strong id="pmCount">0 PDFs queued</strong><span class="stat-label">Use ↑ / ↓ to reorder pages</span></div>
            <ul id="pmList" class="file-chip-list"></ul>
            <div id="pmEmpty" class="empty-state"><div class="empty-icon">📎</div><h3>Combine multiple PDFs without uploading</h3><p>Pages are copied directly in your browser without re-encoding.</p></div>
          </div>
        </section>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    let files = [];

    function render() {
      el('pmCount').textContent = `${files.length} PDF(s) queued`;
      el('pmClear').disabled = !files.length;
      el('pmRun').disabled = files.length < 2;
      el('pmEmpty').classList.toggle('hidden', files.length > 0);
      const list = el('pmList');
      list.innerHTML = '';
      files.forEach((f, idx) => {
        const li = document.createElement('li');
        li.className = 'file-chip';
        li.innerHTML = `<span class="file-chip-name">${idx + 1}. ${f.name}</span><div style="display:flex;gap:4px;align-items:center;"><span class="file-chip-meta">${(f.size / 1024).toFixed(0)} KB</span><button class="btn btn-secondary btn-sm up" ${idx === 0 ? 'disabled' : ''}>↑</button><button class="btn btn-secondary btn-sm dn" ${idx === files.length - 1 ? 'disabled' : ''}>↓</button><button class="btn btn-secondary btn-sm rm">✕</button></div>`;
        li.querySelector('.up').addEventListener('click', () => { [files[idx - 1], files[idx]] = [files[idx], files[idx - 1]]; render(); });
        li.querySelector('.dn').addEventListener('click', () => { [files[idx + 1], files[idx]] = [files[idx], files[idx + 1]]; render(); });
        li.querySelector('.rm').addEventListener('click', () => { files.splice(idx, 1); render(); });
        list.appendChild(li);
      });
    }

    bindDropZone(el('pmDrop'), el('pmFile'), (fs) => {
      files.push(...fs.filter((f) => f.name.toLowerCase().endsWith('.pdf')));
      render();
    });
    el('pmClear').addEventListener('click', () => { files = []; render(); });
    el('pmRun').addEventListener('click', async () => {
      if (!needPdfLib(toast)) return;
      try {
        const merged = await PDFLib.PDFDocument.create();
        for (const f of files) {
          const doc = await PDFLib.PDFDocument.load(await f.arrayBuffer());
          const pages = await merged.copyPages(doc, doc.getPageIndices());
          pages.forEach((p) => merged.addPage(p));
        }
        downloadPdfBytes(await merged.save(), 'unmesskit_merged.pdf', toast);
      } catch (e) {
        toast(`Could not merge PDF: ${e.message}`);
      }
    });
  }

  // ==================== 2. SPLIT / EXTRACT PDF PAGES ====================
  function mountSplitPdf(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select PDF</h3>
            <div id="psDrop" class="drop-zone" tabindex="0"><input id="psFile" type="file" accept=".pdf" hidden /><div class="drop-icon">✂️</div><p class="drop-title" id="psLabel">Drop a PDF file</p></div>
          </section>
          <section class="card">
            <h3>2. Pages to Extract</h3>
            <div class="field-group" style="margin-top:0;">
              <label for="psRange">Page range (e.g. 1-3, 5, 7-9):</label>
              <input id="psRange" type="text" placeholder="1-2" disabled />
            </div>
            <button id="psRun" class="btn btn-primary btn-full" type="button" style="margin-top:12px;" disabled>✂️ Extract &amp; Download PDF</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card">
            <div class="empty-state" id="psInfo"><div class="empty-icon">✂️</div><h3>Extract exact pages from any PDF</h3><p>Drop a PDF on the left to see its page count and pick pages to keep.</p></div>
          </div>
        </section>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    let pdfBytes = null, pageCount = 0, fileName = 'document';

    bindDropZone(el('psDrop'), el('psFile'), async (fs) => {
      if (!needPdfLib(toast)) return;
      try {
        const f = fs[0];
        pdfBytes = await f.arrayBuffer();
        const doc = await PDFLib.PDFDocument.load(pdfBytes);
        pageCount = doc.getPageCount();
        fileName = f.name.replace(/\.pdf$/i, '');
        el('psLabel').textContent = `✅ ${f.name} (${pageCount} pages)`;
        el('psRange').disabled = false;
        el('psRange').value = pageCount > 1 ? `1-${Math.min(2, pageCount)}` : '1';
        el('psRun').disabled = false;
        el('psInfo').innerHTML = `<div class="empty-icon">📄</div><h3>${f.name}</h3><p>Loaded <strong>${pageCount}</strong> page(s). Enter a range like <code>1-3, 5</code> to extract only those pages.</p>`;
      } catch (e) {
        toast(`Failed to load PDF: ${e.message}`);
      }
    });

    el('psRun').addEventListener('click', async () => {
      if (!pdfBytes || !needPdfLib(toast)) return;
      const indices = parsePageRanges(el('psRange').value, pageCount);
      if (!indices.length) return toast(`Enter valid page numbers between 1 and ${pageCount}.`);
      try {
        const src = await PDFLib.PDFDocument.load(pdfBytes);
        const out = await PDFLib.PDFDocument.create();
        const copied = await out.copyPages(src, indices);
        copied.forEach((p) => out.addPage(p));
        downloadPdfBytes(await out.save(), `${fileName}_extracted.pdf`, toast);
      } catch (e) {
        toast(e.message);
      }
    });
  }

  // ==================== 3. ROTATE PDF PAGES ====================
  function mountRotatePdf(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select PDF</h3>
            <div id="prDrop" class="drop-zone" tabindex="0"><input id="prFile" type="file" accept=".pdf" hidden /><div class="drop-icon">↻</div><p class="drop-title" id="prLabel">Drop a PDF file</p></div>
          </section>
          <section class="card">
            <h3>2. Rotation Angle</h3>
            <select id="prAngle">
              <option value="90">90° Clockwise</option>
              <option value="180">180° (Upside Down)</option>
              <option value="270">90° Counter-Clockwise (270°)</option>
            </select>
            <button id="prRun" class="btn btn-primary btn-full" type="button" style="margin-top:12px;" disabled>↻ Rotate &amp; Download PDF</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card">
            <div class="empty-state" id="prInfo"><div class="empty-icon">↻</div><h3>Fix sideways or upside-down scans</h3><p>Rotates every page cleanly inside your browser with zero quality loss.</p></div>
          </div>
        </section>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    let pdfBytes = null, fileName = 'rotated';

    bindDropZone(el('prDrop'), el('prFile'), async (fs) => {
      if (!needPdfLib(toast)) return;
      const f = fs[0];
      pdfBytes = await f.arrayBuffer();
      const doc = await PDFLib.PDFDocument.load(pdfBytes);
      fileName = f.name.replace(/\.pdf$/i, '');
      el('prLabel').textContent = `✅ ${f.name} (${doc.getPageCount()} pages)`;
      el('prRun').disabled = false;
      el('prInfo').innerHTML = `<div class="empty-icon">✅</div><h3>${f.name}</h3><p>${doc.getPageCount()} page(s) ready to rotate.</p>`;
    });

    el('prRun').addEventListener('click', async () => {
      if (!pdfBytes || !needPdfLib(toast)) return;
      const deg = +el('prAngle').value;
      const doc = await PDFLib.PDFDocument.load(pdfBytes);
      doc.getPages().forEach((p) => {
        const cur = p.getRotation().angle;
        p.setRotation(PDFLib.degrees((cur + deg) % 360));
      });
      downloadPdfBytes(await doc.save(), `${fileName}_rotated.pdf`, toast);
    });
  }

  // ==================== 4. IMAGES TO PDF ====================
  function mountImgToPdf(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Add Photos / Scans</h3>
            <div id="piDrop" class="drop-zone" tabindex="0"><input id="piFile" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden /><div class="drop-icon">🖼️</div><p class="drop-title">Drop JPG, PNG, or WebP</p></div>
            <button id="piClear" class="btn btn-secondary btn-full" type="button" style="margin-top:10px;" disabled>Clear Images</button>
          </section>
          <section class="card">
            <h3>2. Page Size</h3>
            <select id="piSize">
              <option value="fit">Fit to Image Size</option>
              <option value="a4">A4 Portrait (Standard)</option>
            </select>
            <button id="piRun" class="btn btn-primary btn-full" type="button" style="margin-top:12px;" disabled>⬇ Create &amp; Download PDF</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card">
            <div class="preview-toolbar"><strong id="piCount">0 images selected</strong></div>
            <div id="piGrid" class="media-results-grid">
              <div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">🖼️</div><h3>Turn receipts, IDs, or photos into 1 clean PDF</h3></div>
            </div>
          </div>
        </section>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    let items = [];

    function render() {
      el('piCount').textContent = `${items.length} image(s) selected`;
      el('piClear').disabled = !items.length;
      el('piRun').disabled = !items.length;
      const grid = el('piGrid');
      if (!items.length) {
        grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">🖼️</div><h3>Turn receipts, IDs, or photos into 1 clean PDF</h3></div>`;
        return;
      }
      grid.innerHTML = '';
      items.forEach((it, i) => {
        const c = document.createElement('div');
        c.className = 'media-item-card';
        c.innerHTML = `<img class="media-thumb" src="${it.url}" alt="${it.file.name}" /><span class="file-chip-name">${i + 1}. ${it.file.name}</span>`;
        grid.appendChild(c);
      });
    }

    bindDropZone(el('piDrop'), el('piFile'), (fs) => {
      fs.filter((f) => f.type.startsWith('image/')).forEach((f) => items.push({ file: f, url: URL.createObjectURL(f) }));
      render();
    });
    el('piClear').addEventListener('click', () => { items = []; render(); });

    el('piRun').addEventListener('click', async () => {
      if (!needPdfLib(toast)) return;
      try {
        const doc = await PDFLib.PDFDocument.create();
        const mode = el('piSize').value;
        for (const it of items) {
          // Convert any image (including WebP) cleanly to JPEG/PNG via canvas if needed
          let img;
          if (it.file.type === 'image/png') {
            img = await doc.embedPng(await it.file.arrayBuffer());
          } else if (it.file.type === 'image/jpeg') {
            img = await doc.embedJpg(await it.file.arrayBuffer());
          } else {
            const bmp = await createImageBitmap(it.file);
            const canvas = document.createElement('canvas');
            canvas.width = bmp.width;
            canvas.height = bmp.height;
            canvas.getContext('2d').drawImage(bmp, 0, 0);
            const jpgBlob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
            img = await doc.embedJpg(await jpgBlob.arrayBuffer());
          }
          if (mode === 'a4') {
            const page = doc.addPage([595.28, 841.89]);
            const scale = Math.min((595.28 - 40) / img.width, (841.89 - 40) / img.height, 1);
            const w = img.width * scale, h = img.height * scale;
            page.drawImage(img, { x: (595.28 - w) / 2, y: (841.89 - h) / 2, width: w, height: h });
          } else {
            const page = doc.addPage([img.width, img.height]);
            page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
          }
        }
        downloadPdfBytes(await doc.save(), 'unmesskit_images.pdf', toast);
      } catch (e) {
        toast(`Failed to create PDF: ${e.message}`);
      }
    });
  }

  // ==================== 5. WATERMARK & PAGE NUMBERS ====================
  function mountWatermarkPdf(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select PDF</h3>
            <div id="pwDrop" class="drop-zone" tabindex="0"><input id="pwFile" type="file" accept=".pdf" hidden /><div class="drop-icon">🏷️</div><p class="drop-title" id="pwLabel">Drop a PDF file</p></div>
          </section>
          <section class="card">
            <h3>2. Stamp Options</h3>
            <div class="field-group" style="margin-top:0;">
              <label for="pwText">Watermark Text (optional):</label>
              <input id="pwText" type="text" value="CONFIDENTIAL" placeholder="e.g. DRAFT or PAID" />
            </div>
            <label class="rule-item" style="margin-top:8px;"><input type="checkbox" id="pwNum" checked /><div><strong>Add Page Numbers</strong><span>Bottom right: "Page 1 of N"</span></div></label>
            <button id="pwRun" class="btn btn-primary btn-full" type="button" style="margin-top:12px;" disabled>⬇ Apply &amp; Download PDF</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card">
            <div class="empty-state" id="pwInfo"><div class="empty-icon">🏷️</div><h3>Add diagonal watermarks &amp; page numbers</h3><p>Great for client proposals, draft contracts, and invoices.</p></div>
          </div>
        </section>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    let pdfBytes = null, fileName = 'stamped';

    bindDropZone(el('pwDrop'), el('pwFile'), async (fs) => {
      if (!needPdfLib(toast)) return;
      const f = fs[0];
      pdfBytes = await f.arrayBuffer();
      const doc = await PDFLib.PDFDocument.load(pdfBytes);
      fileName = f.name.replace(/\.pdf$/i, '');
      el('pwLabel').textContent = `✅ ${f.name} (${doc.getPageCount()} pages)`;
      el('pwRun').disabled = false;
      el('pwInfo').innerHTML = `<div class="empty-icon">✅</div><h3>${f.name}</h3><p>Ready to stamp ${doc.getPageCount()} page(s).</p>`;
    });

    el('pwRun').addEventListener('click', async () => {
      if (!pdfBytes || !needPdfLib(toast)) return;
      const doc = await PDFLib.PDFDocument.load(pdfBytes);
      const font = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
      const wm = el('pwText').value.trim();
      const addNum = el('pwNum').checked;
      const pages = doc.getPages();
      pages.forEach((p, idx) => {
        const { width, height } = p.getSize();
        if (wm) {
          p.drawText(wm, {
            x: width * 0.22,
            y: height * 0.45,
            size: Math.min(48, width / 10),
            font,
            color: PDFLib.rgb(0.6, 0.6, 0.6),
            opacity: 0.25,
            rotate: PDFLib.degrees(35)
          });
        }
        if (addNum) {
          p.drawText(`Page ${idx + 1} of ${pages.length}`, {
            x: width - 95,
            y: 18,
            size: 10,
            font,
            color: PDFLib.rgb(0.35, 0.35, 0.35)
          });
        }
      });
      downloadPdfBytes(await doc.save(), `${fileName}_stamped.pdf`, toast);
    });
  }

  // ==================== 6. OPTIMIZE / COMPRESS PDF ====================
  function mountOptimizePdf(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select PDF</h3>
            <div id="poDrop" class="drop-zone" tabindex="0"><input id="poFile" type="file" accept=".pdf" hidden /><div class="drop-icon">📉</div><p class="drop-title" id="poLabel">Drop a PDF file</p></div>
          </section>
          <section class="card">
            <h3>2. Optimize</h3>
            <label class="rule-item"><input type="checkbox" id="poStrip" checked /><div><strong>Strip Metadata &amp; Unused Objects</strong><span>Removes author/creator tags &amp; compresses object streams</span></div></label>
            <button id="poRun" class="btn btn-primary btn-full" type="button" style="margin-top:12px;" disabled>📉 Optimize &amp; Download PDF</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card">
            <div class="empty-state" id="poInfo"><div class="empty-icon">📉</div><h3>Shrink &amp; clean PDF structure privately</h3><p>Strips hidden metadata and re-packs object streams cleanly inside your browser.</p></div>
          </div>
        </section>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    let pdfBytes = null, origSize = 0, fileName = 'optimized';

    bindDropZone(el('poDrop'), el('poFile'), async (fs) => {
      if (!needPdfLib(toast)) return;
      const f = fs[0];
      pdfBytes = await f.arrayBuffer();
      origSize = f.size;
      fileName = f.name.replace(/\.pdf$/i, '');
      el('poLabel').textContent = `✅ ${f.name} (${(origSize / 1024).toFixed(1)} KB)`;
      el('poRun').disabled = false;
      el('poInfo').innerHTML = `<div class="empty-icon">📄</div><h3>${f.name}</h3><p>Original size: <strong>${(origSize / 1024).toFixed(1)} KB</strong></p>`;
    });

    el('poRun').addEventListener('click', async () => {
      if (!pdfBytes || !needPdfLib(toast)) return;
      const doc = await PDFLib.PDFDocument.load(pdfBytes);
      if (el('poStrip').checked) {
        doc.setTitle('');
        doc.setAuthor('');
        doc.setSubject('');
        doc.setCreator('');
        doc.setProducer('UnmessKit');
      }
      const outBytes = await doc.save({ useObjectStreams: true });
      const savedPct = Math.max(0, ((1 - outBytes.length / origSize) * 100)).toFixed(1);
      el('poInfo').innerHTML = `<div class="empty-icon">✅</div><h3>Optimized!</h3><p>${(origSize / 1024).toFixed(1)} KB → <strong>${(outBytes.length / 1024).toFixed(1)} KB</strong> (${savedPct}% smaller)</p>`;
      downloadPdfBytes(outBytes, `${fileName}_optimized.pdf`, toast);
    });
  }

  return { mountMergePdf, mountSplitPdf, mountRotatePdf, mountImgToPdf, mountWatermarkPdf, mountOptimizePdf };
})();
