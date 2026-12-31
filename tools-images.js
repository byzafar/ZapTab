window.UnmessImages = (() => {
  'use strict';

  function loadImageFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve({ img, url });
      img.onerror = () => reject(new Error(`Could not decode ${file.name}`));
      img.src = url;
    });
  }

  function formatKb(bytes) {
    return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(2)} MB` : `${(bytes / 1024).toFixed(1)} KB`;
  }

  // ==================== 1. BULK IMAGE COMPRESSOR ====================
  function mountCompressImg(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Drop Images</h3>
            <div id="icDrop" class="drop-zone" tabindex="0"><input id="icFile" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden /><div class="drop-icon">🗜️</div><p class="drop-title">Drop JPG, PNG, or WebP</p><p class="drop-sub">Batch compress multiple files</p></div>
          </section>
          <section class="card">
            <h3>2. Compression Quality</h3>
            <div class="field-group" style="margin-top:0;">
              <label for="icQ">Quality: <strong id="icQVal">75%</strong></label>
              <input id="icQ" type="range" min="15" max="95" value="75" />
            </div>
            <div class="field-group">
              <label for="icFmt">Output Format:</label>
              <select id="icFmt">
                <option value="image/webp">WebP (Smallest size)</option>
                <option value="image/jpeg">JPEG (Universal)</option>
              </select>
            </div>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card">
            <div class="preview-toolbar"><strong id="icSummary">Compressed Results</strong></div>
            <div id="icGrid" class="media-results-grid">
              <div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">🗜️</div><h3>Shrink image file sizes in seconds</h3><p>See exact before/after KB savings. Zero uploads.</p></div>
            </div>
          </div>
        </section>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    let sourceFiles = [];

    async function runAll() {
      if (!sourceFiles.length) return;
      const q = +el('icQ').value / 100;
      const fmt = el('icFmt').value;
      const ext = fmt === 'image/webp' ? 'webp' : 'jpg';
      const grid = el('icGrid');
      grid.innerHTML = '';
      let origTotal = 0, newTotal = 0;

      for (const f of sourceFiles) {
        try {
          const { img } = await loadImageFile(f);
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d');
          if (fmt === 'image/jpeg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.drawImage(img, 0, 0);
          const blob = await new Promise((r) => canvas.toBlob(r, fmt, q));
          origTotal += f.size;
          newTotal += blob.size;
          const pct = Math.max(0, (1 - blob.size / f.size) * 100).toFixed(0);
          const outUrl = URL.createObjectURL(blob);
          const base = f.name.replace(/\.[^.]+$/, '');

          const card = document.createElement('div');
          card.className = 'media-item-card';
          card.innerHTML = `
            <img class="media-thumb" src="${outUrl}" alt="${f.name}" />
            <strong class="file-chip-name">${base}.${ext}</strong>
            <span class="stat-label">${formatKb(f.size)} → <strong style="color:var(--ok-text);">${formatKb(blob.size)}</strong> (-${pct}%)</span>
            <button class="btn btn-primary btn-sm dl" type="button">⬇ Download</button>`;
          card.querySelector('.dl').addEventListener('click', () => {
            window.UnmessCore.downloadBlob(blob, `${base}_compressed.${ext}`, fmt);
          });
          grid.appendChild(card);
        } catch (e) {
          toast(e.message);
        }
      }
      const totalSaved = Math.max(0, (1 - newTotal / origTotal) * 100).toFixed(0);
      el('icSummary').textContent = `${sourceFiles.length} image(s): ${formatKb(origTotal)} → ${formatKb(newTotal)} (${totalSaved}% saved)`;
    }

    bindDropZone(el('icDrop'), el('icFile'), (fs) => {
      sourceFiles = fs.filter((f) => f.type.startsWith('image/'));
      runAll();
    });
    el('icQ').addEventListener('input', () => { el('icQVal').textContent = `${el('icQ').value}%`; });
    el('icQ').addEventListener('change', runAll);
    el('icFmt').addEventListener('change', runAll);
  }

  // ==================== 2. IMAGE FORMAT CONVERTER ====================
  function mountConvertImg(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Drop Images</h3>
            <div id="ifDrop" class="drop-zone" tabindex="0"><input id="ifFile" type="file" accept="image/*" multiple hidden /><div class="drop-icon">🔄</div><p class="drop-title">Drop PNG, JPG, WebP, BMP</p></div>
          </section>
          <section class="card">
            <h3>2. Target Format</h3>
            <select id="ifTarget">
              <option value="image/png">PNG (Lossless / Transparent)</option>
              <option value="image/jpeg">JPG (Small / Photos)</option>
              <option value="image/webp">WebP (Modern Web)</option>
            </select>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card">
            <div class="preview-toolbar"><strong>Converted Images</strong></div>
            <div id="ifGrid" class="media-results-grid">
              <div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">🔄</div><h3>Convert PNG ↔ JPG ↔ WebP in batch</h3></div>
            </div>
          </div>
        </section>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    let files = [];

    async function convertAll() {
      if (!files.length) return;
      const mime = el('ifTarget').value;
      const ext = mime.split('/')[1].replace('jpeg', 'jpg');
      const grid = el('ifGrid');
      grid.innerHTML = '';

      for (const f of files) {
        try {
          const { img } = await loadImageFile(f);
          const c = document.createElement('canvas');
          c.width = img.naturalWidth;
          c.height = img.naturalHeight;
          const ctx = c.getContext('2d');
          if (mime === 'image/jpeg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, c.width, c.height);
          }
          ctx.drawImage(img, 0, 0);
          const blob = await new Promise((r) => c.toBlob(r, mime, 0.92));
          const base = f.name.replace(/\.[^.]+$/, '');
          const card = document.createElement('div');
          card.className = 'media-item-card';
          card.innerHTML = `<img class="media-thumb" src="${URL.createObjectURL(blob)}" alt="${f.name}" /><strong class="file-chip-name">${base}.${ext}</strong><span class="stat-label">${img.naturalWidth}×${img.naturalHeight} · ${formatKb(blob.size)}</span><button class="btn btn-primary btn-sm dl">⬇ Download .${ext.toUpperCase()}</button>`;
          card.querySelector('.dl').addEventListener('click', () => window.UnmessCore.downloadBlob(blob, `${base}.${ext}`, mime));
          grid.appendChild(card);
        } catch (e) {
          toast(e.message);
        }
      }
      toast(`Converted ${files.length} image(s) to ${ext.toUpperCase()}!`);
    }

    bindDropZone(el('ifDrop'), el('ifFile'), (fs) => { files = fs.filter((f) => f.type.startsWith('image/')); convertAll(); });
    el('ifTarget').addEventListener('change', convertAll);
  }

  // ==================== 3. BULK IMAGE RESIZER ====================
  function mountResizeImg(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Drop Images</h3>
            <div id="irDrop" class="drop-zone" tabindex="0"><input id="irFile" type="file" accept="image/*" multiple hidden /><div class="drop-icon">📐</div><p class="drop-title">Drop 1 or more images</p></div>
          </section>
          <section class="card">
            <h3>2. Target Dimensions</h3>
            <div class="row-2">
              <div class="field-group" style="margin-top:0;"><label for="irW">Width (px)</label><input id="irW" type="number" value="1080" min="16" max="8000" /></div>
              <div class="field-group" style="margin-top:0;"><label for="irH">Height (px)</label><input id="irH" type="number" value="1080" min="16" max="8000" /></div>
            </div>
            <label class="rule-item" style="margin-top:8px;"><input type="checkbox" id="irLock" checked /><div><strong>Keep Aspect Ratio</strong><span>Fit cleanly inside width × height</span></div></label>
            <div class="preset-chips">
              <button class="preset-chip" data-w="1080" data-h="1080" type="button">Instagram 1080²</button>
              <button class="preset-chip" data-w="1280" data-h="720" type="button">YouTube 1280×720</button>
              <button class="preset-chip" data-w="2000" data-h="2000" type="button">Shopify 2000²</button>
              <button class="preset-chip" data-w="600" data-h="600" type="button">Passport 600²</button>
            </div>
            <button id="irRun" class="btn btn-primary btn-full" type="button" style="margin-top:12px;" disabled>📐 Resize Images</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card">
            <div class="preview-toolbar"><strong>Resized Output</strong></div>
            <div id="irGrid" class="media-results-grid">
              <div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">📐</div><h3>Exact pixel dimensions for socials, stores &amp; forms</h3></div>
            </div>
          </div>
        </section>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    let files = [];

    async function run() {
      if (!files.length) return;
      const targetW = Math.max(16, +el('irW').value || 1080);
      const targetH = Math.max(16, +el('irH').value || 1080);
      const lock = el('irLock').checked;
      const grid = el('irGrid');
      grid.innerHTML = '';

      for (const f of files) {
        const { img } = await loadImageFile(f);
        let w = targetW, h = targetH;
        if (lock) {
          const ratio = Math.min(targetW / img.naturalWidth, targetH / img.naturalHeight);
          w = Math.max(1, Math.round(img.naturalWidth * ratio));
          h = Math.max(1, Math.round(img.naturalHeight * ratio));
        }
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
        const base = f.name.replace(/\.[^.]+$/, '');
        const card = document.createElement('div');
        card.className = 'media-item-card';
        card.innerHTML = `<img class="media-thumb" src="${URL.createObjectURL(blob)}" alt="${f.name}" /><strong class="file-chip-name">${base}_${w}x${h}.png</strong><span class="stat-label">${img.naturalWidth}×${img.naturalHeight} → <strong>${w}×${h}</strong></span><button class="btn btn-primary btn-sm dl">⬇ Download</button>`;
        card.querySelector('.dl').addEventListener('click', () => window.UnmessCore.downloadBlob(blob, `${base}_${w}x${h}.png`, 'image/png'));
        grid.appendChild(card);
      }
      toast(`Resized ${files.length} image(s)!`);
    }

    root.querySelectorAll('.preset-chip').forEach((b) => b.addEventListener('click', () => {
      el('irW').value = b.dataset.w;
      el('irH').value = b.dataset.h;
      if (files.length) run();
    }));
    bindDropZone(el('irDrop'), el('irFile'), (fs) => {
      files = fs.filter((f) => f.type.startsWith('image/'));
      el('irRun').disabled = !files.length;
      run();
    });
    el('irRun').addEventListener('click', run);
  }

  // ==================== 4. ROTATE, FLIP & SQUARE CROP ====================
  function mountTransformImg(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select Image</h3>
            <div id="itDrop" class="drop-zone" tabindex="0"><input id="itFile" type="file" accept="image/*" hidden /><div class="drop-icon">✂️</div><p class="drop-title" id="itLabel">Drop an image</p></div>
          </section>
          <section class="card">
            <h3>2. Quick Edits</h3>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
              <button id="itRot" class="btn btn-secondary btn-sm" type="button" disabled>↻ Rotate 90°</button>
              <button id="itFlipH" class="btn btn-secondary btn-sm" type="button" disabled>⇄ Flip H</button>
              <button id="itFlipV" class="btn btn-secondary btn-sm" type="button" disabled>⇅ Flip V</button>
              <button id="itSq" class="btn btn-secondary btn-sm" type="button" disabled>⬜ Center Square</button>
              <button id="itGray" class="btn btn-secondary btn-sm" type="button" disabled>◐ Grayscale</button>
            </div>
            <button id="itDl" class="btn btn-primary btn-full" type="button" disabled>⬇ Download Edited PNG</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;">
            <canvas id="itCanvas" style="max-width:100%;max-height:420px;border-radius:8px;border:1px solid var(--border);display:none;"></canvas>
            <div id="itEmpty" class="empty-state"><div class="empty-icon">✂️</div><h3>Rotate, flip, square-crop, or grayscale instantly</h3></div>
          </div>
        </section>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    let imgObj = null, fileName = 'edited', rot = 0, flipH = 1, flipV = 1, square = false, gray = false;

    function draw() {
      if (!imgObj) return;
      const c = el('itCanvas');
      const ctx = c.getContext('2d');
      let sw = imgObj.naturalWidth, sh = imgObj.naturalHeight, sx = 0, sy = 0;
      if (square) {
        const s = Math.min(sw, sh);
        sx = (sw - s) / 2;
        sy = (sh - s) / 2;
        sw = sh = s;
      }
      const swap = rot % 180 !== 0;
      c.width = swap ? sh : sw;
      c.height = swap ? sw : sh;
      ctx.save();
      ctx.filter = gray ? 'grayscale(100%)' : 'none';
      ctx.translate(c.width / 2, c.height / 2);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.scale(flipH, flipV);
      ctx.drawImage(imgObj, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
      ctx.restore();
      c.style.display = 'block';
      el('itEmpty').classList.add('hidden');
    }

    bindDropZone(el('itDrop'), el('itFile'), async (fs) => {
      const { img } = await loadImageFile(fs[0]);
      imgObj = img;
      fileName = fs[0].name.replace(/\.[^.]+$/, '');
      rot = 0; flipH = 1; flipV = 1; square = false; gray = false;
      el('itLabel').textContent = `✅ ${fs[0].name}`;
      ['itRot', 'itFlipH', 'itFlipV', 'itSq', 'itGray', 'itDl'].forEach((id) => (el(id).disabled = false));
      draw();
    });

    el('itRot').addEventListener('click', () => { rot = (rot + 90) % 360; draw(); });
    el('itFlipH').addEventListener('click', () => { flipH *= -1; draw(); });
    el('itFlipV').addEventListener('click', () => { flipV *= -1; draw(); });
    el('itSq').addEventListener('click', () => { square = !square; draw(); });
    el('itGray').addEventListener('click', () => { gray = !gray; draw(); });
    el('itDl').addEventListener('click', () => {
      el('itCanvas').toBlob((blob) => {
        window.UnmessCore.downloadBlob(blob, `${fileName}_edited.png`, 'image/png');
        toast('Downloaded edited PNG!');
      }, 'image/png');
    });
  }

  // ==================== 5. STRIP EXIF METADATA ====================
  function mountStripExif(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="card">
        <h3>🧹 Strip Camera, GPS &amp; EXIF Metadata</h3>
        <p class="stat-label" style="margin-bottom:14px;">Re-encodes your photos cleanly in the browser so location coordinates, device model, and timestamps are completely wiped before sharing.</p>
        <div id="ieDrop" class="drop-zone" tabindex="0"><input id="ieFile" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden /><div class="drop-icon">🛡️</div><p class="drop-title">Drop photos to scrub all metadata</p></div>
        <div id="ieGrid" class="media-results-grid"></div>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    bindDropZone(el('ieDrop'), el('ieFile'), async (fs) => {
      const grid = el('ieGrid');
      grid.innerHTML = '';
      for (const f of fs.filter((x) => x.type.startsWith('image/'))) {
        const { img } = await loadImageFile(f);
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        c.getContext('2d').drawImage(img, 0, 0);
        const mime = f.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const ext = mime === 'image/png' ? 'png' : 'jpg';
        const blob = await new Promise((r) => c.toBlob(r, mime, 0.94));
        const base = f.name.replace(/\.[^.]+$/, '');
        const card = document.createElement('div');
        card.className = 'media-item-card';
        card.innerHTML = `<img class="media-thumb" src="${URL.createObjectURL(blob)}" alt="${f.name}" /><strong class="file-chip-name">✅ Clean: ${base}.${ext}</strong><span class="stat-label">EXIF &amp; GPS stripped · ${formatKb(blob.size)}</span><button class="btn btn-primary btn-sm dl">⬇ Download Clean Photo</button>`;
        card.querySelector('.dl').addEventListener('click', () => window.UnmessCore.downloadBlob(blob, `${base}_clean.${ext}`, mime));
        grid.appendChild(card);
      }
      toast('Metadata stripped cleanly!');
    });
  }

  // ==================== 6. IMAGE TO BASE64 ====================
  function mountImgBase64(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select Image</h3>
            <div id="ibDrop" class="drop-zone" tabindex="0"><input id="ibFile" type="file" accept="image/*" hidden /><div class="drop-icon">🧬</div><p class="drop-title" id="ibLabel">Drop PNG, JPG, SVG, or WebP</p></div>
          </section>
        </aside>
        <section class="workspace">
          <div class="card">
            <div class="preview-toolbar" style="margin-bottom:10px;">
              <strong id="ibMeta">Base64 Data URL</strong>
              <button id="ibCopy" class="btn btn-primary btn-sm" type="button" disabled>📋 Copy Data URL</button>
            </div>
            <textarea id="ibOut" class="mono" rows="10" readonly placeholder="Drop an image to generate its Base64 data URI..."></textarea>
          </div>
        </section>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    bindDropZone(el('ibDrop'), el('ibFile'), (fs) => {
      const f = fs[0];
      const reader = new FileReader();
      reader.onload = (e) => {
        el('ibLabel').textContent = `✅ ${f.name}`;
        el('ibOut').value = e.target.result;
        el('ibMeta').textContent = `${f.name} (${e.target.result.length.toLocaleString()} chars)`;
        el('ibCopy').disabled = false;
      };
      reader.readAsDataURL(f);
    });
    el('ibCopy').addEventListener('click', async () => {
      await navigator.clipboard.writeText(el('ibOut').value);
      toast('Copied Base64 Data URL!');
    });
  }

  // ==================== 7. PRIVACY BLUR & REDACT ====================
  function mountBlurRedact(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select Screenshot / Photo</h3>
            <div id="brDrop" class="drop-zone" tabindex="0"><input id="brFile" type="file" accept="image/*" hidden /><div class="drop-icon">🕶️</div><p class="drop-title" id="brLabel">Drop image to redact</p></div>
          </section>
          <section class="card">
            <h3>2. Redaction Mode</h3>
            <p class="stat-label" style="margin-bottom:10px;">Drag across any sensitive area (emails, phone numbers, IDs) on the image to permanently cover it.</p>
            <select id="brMode">
              <option value="pixel">Pixelate / Mosaic</option>
              <option value="black">Solid Black Box</option>
            </select>
            <div style="display:flex;gap:8px;margin-top:12px;">
              <button id="brReset" class="btn btn-secondary btn-sm" type="button" disabled>↺ Reset</button>
              <button id="brDl" class="btn btn-primary btn-sm" style="flex:1;" type="button" disabled>⬇ Download PNG</button>
            </div>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;">
            <canvas id="brCanvas" style="max-width:100%;max-height:460px;border-radius:8px;border:1px solid var(--border);cursor:crosshair;display:none;"></canvas>
            <div id="brEmpty" class="empty-state"><div class="empty-icon">🕶️</div><h3>Blur or blackout sensitive info before sharing</h3></div>
          </div>
        </section>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    let origImg = null, baseName = 'redacted', dragging = false, sx = 0, sy = 0;

    function resetCanvas() {
      if (!origImg) return;
      const c = el('brCanvas');
      c.width = origImg.naturalWidth;
      c.height = origImg.naturalHeight;
      c.getContext('2d').drawImage(origImg, 0, 0);
    }

    function getPos(e) {
      const c = el('brCanvas');
      const r = c.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
    }

    bindDropZone(el('brDrop'), el('brFile'), async (fs) => {
      const { img } = await loadImageFile(fs[0]);
      origImg = img;
      baseName = fs[0].name.replace(/\.[^.]+$/, '');
      el('brLabel').textContent = `✅ ${fs[0].name}`;
      el('brCanvas').style.display = 'block';
      el('brEmpty').classList.add('hidden');
      el('brReset').disabled = false;
      el('brDl').disabled = false;
      resetCanvas();
      toast('Drag on the image to redact sensitive areas!');
    });

    el('brCanvas').addEventListener('mousedown', (e) => { dragging = true; const p = getPos(e); sx = p.x; sy = p.y; });
    window.addEventListener('mouseup', (e) => {
      if (!dragging || !origImg) return;
      dragging = false;
      const p = getPos(e);
      const x = Math.min(sx, p.x), y = Math.min(sy, p.y), w = Math.abs(p.x - sx), h = Math.abs(p.y - sy);
      if (w < 4 || h < 4) return;
      const c = el('brCanvas'), ctx = c.getContext('2d');
      if (el('brMode').value === 'black') {
        ctx.fillStyle = '#090a0e';
        ctx.fillRect(x, y, w, h);
      } else {
        const block = Math.max(8, Math.round(Math.min(c.width, c.height) / 45));
        for (let py = y; py < y + h; py += block) {
          for (let px = x; px < x + w; px += block) {
            const d = ctx.getImageData(Math.min(c.width - 1, Math.floor(px)), Math.min(c.height - 1, Math.floor(py)), 1, 1).data;
            ctx.fillStyle = `rgb(${d[0]},${d[1]},${d[2]})`;
            ctx.fillRect(px, py, block, block);
          }
        }
      }
    });

    el('brReset').addEventListener('click', resetCanvas);
    el('brDl').addEventListener('click', () => {
      el('brCanvas').toBlob((blob) => {
        window.UnmessCore.downloadBlob(blob, `${baseName}_redacted.png`, 'image/png');
        toast('Downloaded redacted image!');
      }, 'image/png');
    });
  }

  return { mountCompressImg, mountConvertImg, mountResizeImg, mountTransformImg, mountStripExif, mountImgBase64, mountBlurRedact };
})();
