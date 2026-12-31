window.UnmessImagesStudio = (() => {
  'use strict';

  function loadImg(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve({ img, url });
      img.onerror = () => reject(new Error(`Could not load ${file.name}`));
      img.src = url;
    });
  }

  // ==================== 1. SCREENSHOT STUDIO (MOCKUPS + BACKGROUNDS) ====================
  function mountScreenshotStudio(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Drop Screenshot</h3>
            <div id="ssDrop" class="drop-zone" tabindex="0"><input id="ssFile" type="file" accept="image/*" hidden /><div class="drop-icon">✨</div><p class="drop-title" id="ssLbl">Drop any screenshot</p></div>
          </section>
          <section class="card">
            <h3>2. Frame &amp; Background</h3>
            <div class="field-group" style="margin-top:0;"><label>Window Frame</label>
              <select id="ssFrame"><option value="mac">macOS Window (Traffic Lights)</option><option value="browser">Minimal Browser Bar</option><option value="none">Clean Rounded Card</option></select>
            </div>
            <div class="field-group"><label>Background Theme</label>
              <select id="ssBg">
                <option value="indigo">Indigo Velvet</option>
                <option value="sunset">Warm Sunset</option>
                <option value="emerald">Mint Emerald</option>
                <option value="slate">Dark Obsidian</option>
                <option value="light">Soft Paper</option>
              </select>
            </div>
            <div class="field-group"><label>Padding: <strong id="ssPadV">64px</strong></label><input id="ssPad" type="range" min="20" max="140" value="64" /></div>
            <div class="field-group"><label>Corner Radius: <strong id="ssRadV">14px</strong></label><input id="ssRad" type="range" min="0" max="32" value="14" /></div>
            <button id="ssDl" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>⬇ Download Framed PNG</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;">
            <canvas id="ssCanvas" style="max-width:100%;max-height:460px;border-radius:8px;display:none;"></canvas>
            <div id="ssEmpty" class="empty-state"><div class="empty-icon">✨</div><h3>Turn plain screenshots into sleek social mockups</h3></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let srcImg = null, base = 'screenshot';
    const BGS = {
      indigo: ['#4f46e5', '#7c3aed'],
      sunset: ['#f97316', '#e11d48'],
      emerald: ['#059669', '#0d9488'],
      slate: ['#0f172a', '#1e293b'],
      light: ['#f1f5f9', '#e2e8f0']
    };

    function roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }

    function draw() {
      if (!srcImg) return;
      const pad = +el('ssPad').value, rad = +el('ssRad').value, frame = el('ssFrame').value;
      el('ssPadV').textContent = `${pad}px`; el('ssRadV').textContent = `${rad}px`;
      const barH = frame === 'none' ? 0 : 34;
      const iw = srcImg.naturalWidth, ih = srcImg.naturalHeight;
      const c = el('ssCanvas');
      c.width = iw + pad * 2; c.height = ih + barH + pad * 2;
      const ctx = c.getContext('2d');
      const [c1, c2] = BGS[el('ssBg').value];
      const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
      grad.addColorStop(0, c1); grad.addColorStop(1, c2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, c.width, c.height);

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.32)';
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 18;
      roundRect(ctx, pad, pad, iw, ih + barH, rad);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();

      ctx.save();
      roundRect(ctx, pad, pad, iw, ih + barH, rad);
      ctx.clip();
      if (barH) {
        ctx.fillStyle = '#f3f4f6';
        ctx.fillRect(pad, pad, iw, barH);
        const dots = ['#ef4444', '#f59e0b', '#22c55e'];
        dots.forEach((col, i) => {
          ctx.beginPath(); ctx.fillStyle = col; ctx.arc(pad + 18 + i * 18, pad + barH / 2, 5.5, 0, Math.PI * 2); ctx.fill();
        });
        if (frame === 'browser') {
          ctx.fillStyle = '#e5e7eb';
          roundRect(ctx, pad + 80, pad + 7, Math.min(360, iw - 120), 20, 6);
          ctx.fill();
        }
      }
      ctx.drawImage(srcImg, pad, pad + barH);
      ctx.restore();

      c.style.display = 'block';
      el('ssEmpty').classList.add('hidden');
    }

    bindDropZone(el('ssDrop'), el('ssFile'), async (fs) => {
      const { img } = await loadImg(fs[0]);
      srcImg = img; base = fs[0].name.replace(/\.[^.]+$/, '');
      el('ssLbl').textContent = `✅ ${fs[0].name}`;
      el('ssDl').disabled = false;
      draw();
    });
    ['ssFrame', 'ssBg', 'ssPad', 'ssRad'].forEach((id) => el(id).addEventListener('input', draw));
    el('ssDl').addEventListener('click', () => {
      el('ssCanvas').toBlob((b) => { window.UnmessCore.downloadBlob(b, `${base}_framed.png`, 'image/png'); toast('Downloaded framed screenshot!'); }, 'image/png');
    });
  }

  // ==================== 2. IMAGE SPLITTER (GRID SLICER) ====================
  function mountSplitter(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select Image</h3>
            <div id="spDrop" class="drop-zone" tabindex="0"><input id="spFile" type="file" accept="image/*" hidden /><div class="drop-icon">⊞</div><p class="drop-title" id="spLbl">Drop image to slice into tiles</p></div>
          </section>
          <section class="card">
            <h3>2. Grid Size</h3>
            <div class="row-2">
              <div class="field-group" style="margin-top:0;"><label>Columns</label><input id="spCols" type="number" value="3" min="1" max="8" /></div>
              <div class="field-group" style="margin-top:0;"><label>Rows</label><input id="spRows" type="number" value="3" min="1" max="8" /></div>
            </div>
            <button id="spRun" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>✂️ Slice Into Grid</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card">
            <div class="preview-toolbar"><strong id="spTitle">Sliced Tiles</strong></div>
            <div id="spGrid" class="media-results-grid"><div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">⊞</div><h3>Slice 1 photo into a 3×3 Instagram grid or custom tiles</h3></div></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let srcImg = null, base = 'tile';

    async function slice() {
      if (!srcImg) return;
      const cols = Math.max(1, Math.min(8, +el('spCols').value || 3));
      const rows = Math.max(1, Math.min(8, +el('spRows').value || 3));
      const tw = Math.floor(srcImg.naturalWidth / cols), th = Math.floor(srcImg.naturalHeight / rows);
      const grid = el('spGrid'); grid.innerHTML = '';
      el('spTitle').textContent = `${cols * rows} Tiles (${tw}×${th} px each)`;
      let n = 1;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const canvas = document.createElement('canvas');
          canvas.width = tw; canvas.height = th;
          canvas.getContext('2d').drawImage(srcImg, c * tw, r * th, tw, th, 0, 0, tw, th);
          const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
          const idx = n++;
          const card = document.createElement('div');
          card.className = 'media-item-card';
          card.innerHTML = `<img class="media-thumb" src="${URL.createObjectURL(blob)}" alt="Tile ${idx}" /><strong>Tile ${idx} (R${r + 1}C${c + 1})</strong><button class="btn btn-primary btn-sm dl">⬇ PNG</button>`;
          card.querySelector('.dl').addEventListener('click', () => window.UnmessCore.downloadBlob(blob, `${base}_r${r + 1}c${c + 1}.png`, 'image/png'));
          grid.appendChild(card);
        }
      }
      toast(`Sliced into ${cols * rows} tiles!`);
    }

    bindDropZone(el('spDrop'), el('spFile'), async (fs) => {
      const { img } = await loadImg(fs[0]);
      srcImg = img; base = fs[0].name.replace(/\.[^.]+$/, '');
      el('spLbl').textContent = `✅ ${fs[0].name}`; el('spRun').disabled = false;
      slice();
    });
    el('spRun').addEventListener('click', slice);
  }

  // ==================== 3. STITCH / COMBINE IMAGES & CONTACT SHEET ====================
  function mountStitch(root, { toast, bindDropZone }, defaultMode = 'vertical') {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Add Images (2+)</h3>
            <div id="stDrop" class="drop-zone" tabindex="0"><input id="stFile" type="file" accept="image/*" multiple hidden /><div class="drop-icon">🧩</div><p class="drop-title" id="stLbl">Drop 2 or more images</p></div>
            <button id="stClr" class="btn btn-secondary btn-full" style="margin-top:8px;" type="button" disabled>Clear Images</button>
          </section>
          <section class="card">
            <h3>2. Layout</h3>
            <select id="stMode">
              <option value="vertical">Vertical Stack (Stitch Screenshots)</option>
              <option value="horizontal">Side-by-Side (Horizontal)</option>
              <option value="grid">Contact Sheet (2-Column Grid)</option>
            </select>
            <div class="field-group"><label>Gap (px)</label><input id="stGap" type="number" value="12" min="0" max="100" /></div>
            <button id="stDl" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>⬇ Download Combined PNG</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;">
            <canvas id="stCanvas" style="max-width:100%;max-height:460px;border-radius:8px;border:1px solid var(--border);display:none;"></canvas>
            <div id="stEmpty" class="empty-state"><div class="empty-icon">🧩</div><h3>Combine screenshots vertically, side-by-side, or into a contact sheet</h3></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    el('stMode').value = defaultMode;
    let imgs = [];

    function draw() {
      if (!imgs.length) return;
      const mode = el('stMode').value, gap = +el('stGap').value || 0;
      const c = el('stCanvas'), ctx = c.getContext('2d');
      if (mode === 'vertical') {
        const W = Math.max(...imgs.map((i) => i.naturalWidth));
        const H = imgs.reduce((s, i) => s + i.naturalHeight, 0) + gap * (imgs.length - 1);
        c.width = W; c.height = H;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
        let y = 0;
        imgs.forEach((i) => { ctx.drawImage(i, (W - i.naturalWidth) / 2, y); y += i.naturalHeight + gap; });
      } else if (mode === 'horizontal') {
        const W = imgs.reduce((s, i) => s + i.naturalWidth, 0) + gap * (imgs.length - 1);
        const H = Math.max(...imgs.map((i) => i.naturalHeight));
        c.width = W; c.height = H;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
        let x = 0;
        imgs.forEach((i) => { ctx.drawImage(i, x, (H - i.naturalHeight) / 2); x += i.naturalWidth + gap; });
      } else {
        const cols = 2, rows = Math.ceil(imgs.length / cols), cell = 480;
        c.width = cols * cell + gap * (cols + 1); c.height = rows * cell + gap * (rows + 1);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
        imgs.forEach((img, idx) => {
          const r = Math.floor(idx / cols), col = idx % cols;
          const sc = Math.min(cell / img.naturalWidth, cell / img.naturalHeight);
          const w = img.naturalWidth * sc, h = img.naturalHeight * sc;
          ctx.drawImage(img, gap + col * (cell + gap) + (cell - w) / 2, gap + r * (cell + gap) + (cell - h) / 2, w, h);
        });
      }
      c.style.display = 'block'; el('stEmpty').classList.add('hidden');
      el('stDl').disabled = false; el('stClr').disabled = false;
    }

    bindDropZone(el('stDrop'), el('stFile'), async (fs) => {
      for (const f of fs.filter((x) => x.type.startsWith('image/'))) imgs.push((await loadImg(f)).img);
      el('stLbl').textContent = `✅ ${imgs.length} image(s) queued`;
      draw();
    });
    el('stMode').addEventListener('change', draw);
    el('stGap').addEventListener('input', draw);
    el('stClr').addEventListener('click', () => { imgs = []; el('stCanvas').style.display = 'none'; el('stEmpty').classList.remove('hidden'); el('stDl').disabled = true; el('stClr').disabled = true; el('stLbl').textContent = 'Drop 2 or more images'; });
    el('stDl').addEventListener('click', () => { el('stCanvas').toBlob((b) => { window.UnmessCore.downloadBlob(b, 'unmesskit_combined.png', 'image/png'); toast('Downloaded combined PNG!'); }, 'image/png'); });
  }

  // ==================== 4. CIRCLE CROP, ROUNDED CORNERS & BORDER ====================
  function mountShapeFrame(root, { toast, bindDropZone }, defaultShape = 'circle') {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select Image</h3>
            <div id="sfDrop" class="drop-zone" tabindex="0"><input id="sfFile" type="file" accept="image/*" hidden /><div class="drop-icon">⭕</div><p class="drop-title" id="sfLbl">Drop photo or avatar</p></div>
          </section>
          <section class="card">
            <h3>2. Shape &amp; Border</h3>
            <select id="sfMode">
              <option value="circle">Circle Crop (Avatar PNG)</option>
              <option value="rounded">Rounded Corners (Transparent PNG)</option>
              <option value="border">Add Colored Border / Frame</option>
            </select>
            <div class="field-group"><label>Radius / Border Size: <strong id="sfValV">40px</strong></label><input id="sfVal" type="range" min="0" max="200" value="40" /></div>
            <div class="field-group"><label>Border Color</label><input id="sfCol" type="color" value="#ffffff" style="height:36px;" /></div>
            <button id="sfDl" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>⬇ Download PNG</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;">
            <canvas id="sfCanvas" style="max-width:100%;max-height:430px;display:none;"></canvas>
            <div id="sfEmpty" class="empty-state"><div class="empty-icon">⭕</div><h3>Circle avatars, rounded corners &amp; custom photo borders</h3></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    el('sfMode').value = defaultShape;
    let srcImg = null, base = 'shaped';

    function draw() {
      if (!srcImg) return;
      const mode = el('sfMode').value, v = +el('sfVal').value, col = el('sfCol').value;
      el('sfValV').textContent = `${v}px`;
      const c = el('sfCanvas'), ctx = c.getContext('2d');
      if (mode === 'circle') {
        const s = Math.min(srcImg.naturalWidth, srcImg.naturalHeight);
        c.width = s; c.height = s;
        ctx.clearRect(0, 0, s, s);
        ctx.save();
        ctx.beginPath(); ctx.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2); ctx.clip();
        ctx.drawImage(srcImg, (srcImg.naturalWidth - s) / 2, (srcImg.naturalHeight - s) / 2, s, s, 0, 0, s, s);
        ctx.restore();
      } else if (mode === 'rounded') {
        const w = srcImg.naturalWidth, h = srcImg.naturalHeight;
        c.width = w; c.height = h;
        const r = Math.min(v * 2, w / 2, h / 2);
        ctx.clearRect(0, 0, w, h);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(r, 0); ctx.arcTo(w, 0, w, h, r); ctx.arcTo(w, h, 0, h, r); ctx.arcTo(0, h, 0, 0, r); ctx.arcTo(0, 0, w, 0, r); ctx.closePath();
        ctx.clip();
        ctx.drawImage(srcImg, 0, 0);
        ctx.restore();
      } else {
        const pad = v;
        c.width = srcImg.naturalWidth + pad * 2; c.height = srcImg.naturalHeight + pad * 2;
        ctx.fillStyle = col; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(srcImg, pad, pad);
      }
      c.style.display = 'block'; el('sfEmpty').classList.add('hidden');
    }

    bindDropZone(el('sfDrop'), el('sfFile'), async (fs) => {
      srcImg = (await loadImg(fs[0])).img; base = fs[0].name.replace(/\.[^.]+$/, '');
      el('sfLbl').textContent = `✅ ${fs[0].name}`; el('sfDl').disabled = false; draw();
    });
    ['sfMode', 'sfVal', 'sfCol'].forEach((id) => el(id).addEventListener('input', draw));
    el('sfDl').addEventListener('click', () => { el('sfCanvas').toBlob((b) => { window.UnmessCore.downloadBlob(b, `${base}_${el('sfMode').value}.png`, 'image/png'); toast('Downloaded PNG!'); }, 'image/png'); });
  }

  // ==================== 5. EXTRACT COLOR PALETTE FROM IMAGE ====================
  function mountColorPalette(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Drop Image</h3>
            <div id="cpDrop" class="drop-zone" tabindex="0"><input id="cpFile" type="file" accept="image/*" hidden /><div class="drop-icon">🎨</div><p class="drop-title" id="cpLbl">Drop photo to extract palette</p></div>
          </section>
        </aside>
        <section class="workspace">
          <div class="card">
            <div class="preview-toolbar" style="margin-bottom:12px;"><strong>Dominant Colors (Click any swatch to copy HEX)</strong><button id="cpCopyCss" class="btn btn-secondary btn-sm" type="button" disabled>📋 Copy CSS Vars</button></div>
            <div id="cpSwatches" class="media-results-grid"><div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">🎨</div><h3>Pull a ready-to-use color palette from any photo</h3></div></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let hexList = [];
    bindDropZone(el('cpDrop'), el('cpFile'), async (fs) => {
      const { img } = await loadImg(fs[0]);
      el('cpLbl').textContent = `✅ ${fs[0].name}`;
      const c = document.createElement('canvas'); c.width = 64; c.height = 64;
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, 64, 64);
      const d = ctx.getImageData(0, 0, 64, 64).data;
      const buckets = new Map();
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 128) continue;
        const r = Math.round(d[i] / 24) * 24, g = Math.round(d[i + 1] / 24) * 24, b = Math.round(d[i + 2] / 24) * 24;
        const hex = '#' + [r, g, b].map((v) => Math.min(255, v).toString(16).padStart(2, '0')).join('').toUpperCase();
        buckets.set(hex, (buckets.get(hex) || 0) + 1);
      }
      hexList = [...buckets.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map((x) => x[0]);
      const box = el('cpSwatches'); box.innerHTML = '';
      hexList.forEach((hex) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'media-item-card';
        card.style.cursor = 'pointer';
        card.innerHTML = `<div style="height:72px;border-radius:8px;background:${hex};border:1px solid var(--border);"></div><strong class="mono">${hex}</strong>`;
        card.addEventListener('click', async () => { await navigator.clipboard.writeText(hex); toast(`Copied ${hex}`); });
        box.appendChild(card);
      });
      el('cpCopyCss').disabled = false;
    });
    el('cpCopyCss').addEventListener('click', async () => {
      await navigator.clipboard.writeText(`:root {\n${hexList.map((h, i) => `  --palette-${i + 1}: ${h};`).join('\n')}\n}`);
      toast('Copied CSS palette variables!');
    });
  }

  // ==================== 6. IMAGE COMPARE SLIDER ====================
  function mountImageCompare(root, { bindDropZone }) {
    root.innerHTML = `
      <div class="row-2" style="margin-bottom:14px;">
        <div class="card"><h3>Before Image</h3><div id="icDropA" class="drop-zone compact" tabindex="0"><input id="icFileA" type="file" accept="image/*" hidden /><p class="drop-title" id="icLblA">Drop Before Image</p></div></div>
        <div class="card"><h3>After Image</h3><div id="icDropB" class="drop-zone compact" tabindex="0"><input id="icFileB" type="file" accept="image/*" hidden /><p class="drop-title" id="icLblB">Drop After Image</p></div></div>
      </div>
      <div class="card">
        <div class="field-group" style="margin-top:0;margin-bottom:12px;"><label>Split Position: <strong id="icPct">50%</strong></label><input id="icRange" type="range" min="0" max="100" value="50" /></div>
        <div style="text-align:center;"><canvas id="icCanvas" style="max-width:100%;max-height:440px;border-radius:8px;border:1px solid var(--border);display:none;"></canvas></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let imgA = null, imgB = null;
    function draw() {
      if (!imgA || !imgB) return;
      const pct = +el('icRange').value / 100;
      el('icPct').textContent = `${el('icRange').value}%`;
      const c = el('icCanvas'), w = imgA.naturalWidth, h = imgA.naturalHeight;
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.drawImage(imgB, 0, 0, w, h);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w * pct, h); ctx.clip();
      ctx.drawImage(imgA, 0, 0, w, h); ctx.restore();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(w * pct - 2, 0, 4, h);
      c.style.display = 'inline-block';
    }
    bindDropZone(el('icDropA'), el('icFileA'), async (fs) => { imgA = (await loadImg(fs[0])).img; el('icLblA').textContent = `✅ ${fs[0].name}`; draw(); });
    bindDropZone(el('icDropB'), el('icFileB'), async (fs) => { imgB = (await loadImg(fs[0])).img; el('icLblB').textContent = `✅ ${fs[0].name}`; draw(); });
    el('icRange').addEventListener('input', draw);
  }

  // ==================== 7. IMAGE DIMENSIONS & INSPECTOR ====================
  function mountInspector(root, { bindDropZone }) {
    root.innerHTML = `
      <div class="card">
        <h3>📐 Image Dimensions &amp; File Inspector</h3>
        <div id="inDrop" class="drop-zone compact" tabindex="0"><input id="inFile" type="file" accept="image/*" hidden /><p class="drop-title">Drop any image to inspect exact dimensions, aspect ratio &amp; megapixels</p></div>
        <div id="inStats" class="stats-bar hidden" style="margin-top:14px;">
          <div class="stat-card"><span class="stat-label">Dimensions</span><strong class="stat-value accent" id="inDim">—</strong></div>
          <div class="stat-card"><span class="stat-label">Aspect Ratio</span><strong class="stat-value" id="inRat">—</strong></div>
          <div class="stat-card"><span class="stat-label">Megapixels</span><strong class="stat-value" id="inMp">—</strong></div>
          <div class="stat-card"><span class="stat-label">File Size</span><strong class="stat-value" id="inSz">—</strong></div>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    bindDropZone(el('inDrop'), el('inFile'), async (fs) => {
      const f = fs[0], { img } = await loadImg(f);
      const w = img.naturalWidth, h = img.naturalHeight, g = gcd(w, h);
      el('inDim').textContent = `${w} × ${h} px`;
      el('inRat').textContent = `${w / g}:${h / g}`;
      el('inMp').textContent = `${((w * h) / 1e6).toFixed(2)} MP`;
      el('inSz').textContent = `${(f.size / 1024).toFixed(1)} KB (${f.type.split('/')[1] || 'img'})`;
      el('inStats').classList.remove('hidden');
    });
  }

  // ==================== 8. CREATIVE IMAGE EFFECTS (INVERT, DUOTONE, PIXELATE, VIGNETTE, B&W) ====================
  function mountEffects(root, { toast, bindDropZone }, defaultFx = 'duotone') {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select Image</h3>
            <div id="fxDrop" class="drop-zone" tabindex="0"><input id="fxFile" type="file" accept="image/*" hidden /><div class="drop-icon">🎭</div><p class="drop-title" id="fxLbl">Drop photo</p></div>
          </section>
          <section class="card">
            <h3>2. Effect</h3>
            <select id="fxType">
              <option value="duotone">Duotone (Indigo + Rose)</option>
              <option value="invert">Invert Colors (Negative)</option>
              <option value="pixelate">Pixelate Whole Image</option>
              <option value="threshold">Black &amp; White Threshold</option>
              <option value="posterize">Posterize (4-Level Art)</option>
              <option value="vignette">Cinema Vignette</option>
              <option value="colorblind">Color Blindness (Deuteranopia)</option>
            </select>
            <button id="fxDl" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>⬇ Download PNG</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;">
            <canvas id="fxCanvas" style="max-width:100%;max-height:440px;border-radius:8px;border:1px solid var(--border);display:none;"></canvas>
            <div id="fxEmpty" class="empty-state"><div class="empty-icon">🎭</div><h3>Apply Duotone, Negative, Pixelate, Vignette &amp; Accessibility checks</h3></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    el('fxType').value = defaultFx;
    let srcImg = null, base = 'fx';

    function draw() {
      if (!srcImg) return;
      const fx = el('fxType').value, c = el('fxCanvas');
      c.width = srcImg.naturalWidth; c.height = srcImg.naturalHeight;
      const ctx = c.getContext('2d');
      ctx.drawImage(srcImg, 0, 0);

      if (fx === 'pixelate') {
        const sc = Math.max(8, Math.round(Math.min(c.width, c.height) / 40));
        const tmp = document.createElement('canvas'); tmp.width = Math.max(1, Math.floor(c.width / sc)); tmp.height = Math.max(1, Math.floor(c.height / sc));
        tmp.getContext('2d').drawImage(srcImg, 0, 0, tmp.width, tmp.height);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(tmp, 0, 0, c.width, c.height);
      } else if (fx === 'vignette') {
        const g = ctx.createRadialGradient(c.width / 2, c.height / 2, c.width * 0.25, c.width / 2, c.height / 2, Math.max(c.width, c.height) * 0.65);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.72)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, c.width, c.height);
      } else {
        const imgData = ctx.getImageData(0, 0, c.width, c.height);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i], g = d[i + 1], b = d[i + 2];
          if (fx === 'invert') { d[i] = 255 - r; d[i + 1] = 255 - g; d[i + 2] = 255 - b; }
          else if (fx === 'threshold') { const v = (0.3 * r + 0.59 * g + 0.11 * b) > 128 ? 255 : 0; d[i] = d[i + 1] = d[i + 2] = v; }
          else if (fx === 'posterize') { d[i] = Math.round(r / 85) * 85; d[i + 1] = Math.round(g / 85) * 85; d[i + 2] = Math.round(b / 85) * 85; }
          else if (fx === 'duotone') {
            const t = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
            d[i] = 30 + t * 215; d[i + 1] = 27 + t * 40; d[i + 2] = 110 + (1 - t) * 115;
          } else if (fx === 'colorblind') {
            d[i] = Math.min(255, 0.625 * r + 0.375 * g); d[i + 1] = Math.min(255, 0.7 * r + 0.3 * g); d[i + 2] = Math.min(255, 0.3 * g + 0.7 * b);
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }
      c.style.display = 'block'; el('fxEmpty').classList.add('hidden');
    }

    bindDropZone(el('fxDrop'), el('fxFile'), async (fs) => { srcImg = (await loadImg(fs[0])).img; base = fs[0].name.replace(/\.[^.]+$/, ''); el('fxLbl').textContent = `✅ ${fs[0].name}`; el('fxDl').disabled = false; draw(); });
    el('fxType').addEventListener('change', draw);
    el('fxDl').addEventListener('click', () => { el('fxCanvas').toBlob((b) => { window.UnmessCore.downloadBlob(b, `${base}_${el('fxType').value}.png`, 'image/png'); toast('Downloaded effect PNG!'); }, 'image/png'); });
  }

  // ==================== 9. FAVICON & APP ICON GENERATOR ====================
  function mountFaviconGen(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Emoji / Letter OR Logo</h3>
            <div class="row-2">
              <div class="field-group" style="margin-top:0;"><label>Emoji / Text</label><input id="fvTxt" type="text" value="⚡" maxlength="3" /></div>
              <div class="field-group" style="margin-top:0;"><label>Background</label><input id="fvBg" type="color" value="#4f46e5" style="height:36px;" /></div>
            </div>
            <div id="fvDrop" class="drop-zone compact" style="margin-top:10px;" tabindex="0"><input id="fvFile" type="file" accept="image/*" hidden /><p class="drop-title" id="fvLbl">Or drop a logo image</p></div>
          </section>
        </aside>
        <section class="workspace">
          <div class="card">
            <h3>Generated Icon Sizes (Click to Download)</h3>
            <div id="fvGrid" class="media-results-grid"></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let logoImg = null;

    async function render() {
      const sizes = [
        { s: 32, label: 'favicon-32x32.png' },
        { s: 64, label: 'favicon-64x64.png' },
        { s: 180, label: 'apple-touch-icon.png' },
        { s: 512, label: 'pwa-icon-512.png' }
      ];
      const grid = el('fvGrid'); grid.innerHTML = '';
      for (const item of sizes) {
        const c = document.createElement('canvas'); c.width = item.s; c.height = item.s;
        const ctx = c.getContext('2d');
        if (logoImg) {
          ctx.drawImage(logoImg, 0, 0, item.s, item.s);
        } else {
          ctx.fillStyle = el('fvBg').value;
          ctx.beginPath(); ctx.roundRect(0, 0, item.s, item.s, item.s * 0.22); ctx.fill();
          ctx.fillStyle = '#ffffff'; ctx.font = `700 ${Math.round(item.s * 0.56)}px Inter, sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(el('fvTxt').value || '⚡', item.s / 2, item.s / 2 + item.s * 0.04);
        }
        const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
        const card = document.createElement('div');
        card.className = 'media-item-card';
        card.innerHTML = `<img src="${URL.createObjectURL(blob)}" style="width:64px;height:64px;margin:0 auto;border-radius:10px;border:1px solid var(--border);" /><strong>${item.s}×${item.s}</strong><span class="stat-label">${item.label}</span><button class="btn btn-primary btn-sm dl">⬇ Download</button>`;
        card.querySelector('.dl').addEventListener('click', () => { window.UnmessCore.downloadBlob(blob, item.label, 'image/png'); toast(`Downloaded ${item.label}`); });
        grid.appendChild(card);
      }
    }

    ['fvTxt', 'fvBg'].forEach((id) => el(id).addEventListener('input', () => { logoImg = null; render(); }));
    bindDropZone(el('fvDrop'), el('fvFile'), async (fs) => { logoImg = (await loadImg(fs[0])).img; el('fvLbl').textContent = `✅ ${fs[0].name}`; render(); });
    render();
  }

  // ==================== 10. SIGNATURE EXTRACTOR ====================
  function mountSignatureExtractor(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Photo of Signature</h3>
            <div id="sgDrop" class="drop-zone" tabindex="0"><input id="sgFile" type="file" accept="image/*" hidden /><div class="drop-icon">✍️</div><p class="drop-title" id="sgLbl">Drop photo of signature on paper</p></div>
          </section>
          <section class="card">
            <h3>2. Ink Threshold</h3>
            <div class="field-group" style="margin-top:0;"><label>Sensitivity: <strong id="sgTV">175</strong></label><input id="sgT" type="range" min="60" max="240" value="175" /></div>
            <button id="sgDl" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>⬇ Download Transparent PNG</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;">
            <canvas id="sgCanvas" style="max-width:100%;max-height:380px;display:none;"></canvas>
            <div id="sgEmpty" class="empty-state"><div class="empty-icon">✍️</div><h3>Lift handwritten ink off paper into a transparent PNG signature</h3></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let srcImg = null;
    function run() {
      if (!srcImg) return;
      const th = +el('sgT').value; el('sgTV').textContent = String(th);
      const c = el('sgCanvas'); c.width = srcImg.naturalWidth; c.height = srcImg.naturalHeight;
      const ctx = c.getContext('2d'); ctx.drawImage(srcImg, 0, 0);
      const imgData = ctx.getImageData(0, 0, c.width, c.height), d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        if (lum > th) d[i + 3] = 0;
        else { d[i] = 17; d[i + 1] = 24; d[i + 2] = 39; d[i + 3] = 255; }
      }
      ctx.putImageData(imgData, 0, 0);
      c.style.display = 'block'; el('sgEmpty').classList.add('hidden');
    }
    bindDropZone(el('sgDrop'), el('sgFile'), async (fs) => { srcImg = (await loadImg(fs[0])).img; el('sgLbl').textContent = `✅ ${fs[0].name}`; el('sgDl').disabled = false; run(); });
    el('sgT').addEventListener('input', run);
    el('sgDl').addEventListener('click', () => { el('sgCanvas').toBlob((b) => { window.UnmessCore.downloadBlob(b, 'signature_transparent.png', 'image/png'); toast('Downloaded transparent signature!'); }, 'image/png'); });
  }

  // ==================== 11. IMAGE TO ASCII ART ====================
  function mountAscii(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="card">
        <div class="preview-toolbar" style="margin-bottom:12px;">
          <div id="asDrop" class="drop-zone compact" style="padding:8px 14px;" tabindex="0"><input id="asFile" type="file" accept="image/*" hidden /><span id="asLbl">📂 Drop image to convert to ASCII art</span></div>
          <button id="asCopy" class="btn btn-primary btn-sm" type="button" disabled>📋 Copy ASCII</button>
        </div>
        <pre id="asOut" class="mono" style="font-size:8px;line-height:8px;overflow:auto;max-height:420px;background:var(--surface-subtle);padding:12px;border-radius:8px;">Drop any image above to generate ASCII art...</pre>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const chars = '@%#*+=-:. ';
    bindDropZone(el('asDrop'), el('asFile'), async (fs) => {
      const { img } = await loadImg(fs[0]);
      const w = 90, h = Math.max(10, Math.round((img.naturalHeight / img.naturalWidth) * w * 0.5));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, w, h);
      const d = ctx.getImageData(0, 0, w, h).data;
      let out = '';
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
          out += chars[Math.min(chars.length - 1, Math.floor(lum * chars.length))];
        }
        out += '\n';
      }
      el('asOut').textContent = out;
      el('asLbl').textContent = `✅ ${fs[0].name}`;
      el('asCopy').disabled = false;
    });
    el('asCopy').addEventListener('click', async () => { await navigator.clipboard.writeText(el('asOut').textContent); toast('Copied ASCII art!'); });
  }

  // ==================== 12. SVG TO PNG RASTERIZER ====================
  function mountSvgToPng(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="card">
        <div class="preview-toolbar" style="margin-bottom:12px;">
          <div id="svDrop" class="drop-zone compact" style="padding:8px 14px;" tabindex="0"><input id="svFile" type="file" accept=".svg,image/svg+xml" hidden /><span id="svLbl">📂 Drop .SVG file</span></div>
          <div style="display:flex;gap:8px;align-items:center;">
            <select id="svScale" style="width:110px;"><option value="1">1× Size</option><option value="2" selected>2× Retina</option><option value="4">4× Ultra</option></select>
            <button id="svDl" class="btn btn-primary btn-sm" type="button" disabled>⬇ Download PNG</button>
          </div>
        </div>
        <textarea id="svCode" class="mono" rows="6" placeholder="Or paste raw <svg>...</svg> code here"></textarea>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let base = 'vector';
    const enable = () => { el('svDl').disabled = !el('svCode').value.trim(); };
    el('svCode').addEventListener('input', enable);
    bindDropZone(el('svDrop'), el('svFile'), async (fs) => {
      base = fs[0].name.replace(/\.svg$/i, '');
      el('svCode').value = await fs[0].text();
      el('svLbl').textContent = `✅ ${fs[0].name}`;
      enable();
    });
    el('svDl').addEventListener('click', () => {
      const svgText = el('svCode').value.trim();
      const img = new Image();
      img.onload = () => {
        const sc = +el('svScale').value || 2;
        const c = document.createElement('canvas');
        c.width = (img.naturalWidth || 512) * sc; c.height = (img.naturalHeight || 512) * sc;
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob((b) => { window.UnmessCore.downloadBlob(b, `${base}_${sc}x.png`, 'image/png'); toast('Converted SVG to PNG!'); }, 'image/png');
      };
      img.onerror = () => toast('Invalid SVG markup.');
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
    });
  }

  // ==================== 13. PLACEHOLDER & BACKGROUND PATTERN GENERATOR ====================
  function mountPlaceholderBg(root, { toast }, mode = 'placeholder') {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>Settings</h3>
            <div class="row-2">
              <div class="field-group" style="margin-top:0;"><label>Width</label><input id="pgW" type="number" value="1200" min="64" max="3840" /></div>
              <div class="field-group" style="margin-top:0;"><label>Height</label><input id="pgH" type="number" value="630" min="64" max="2160" /></div>
            </div>
            <div class="field-group"><label>Style</label>
              <select id="pgStyle">
                <option value="placeholder">Clean Placeholder Banner</option>
                <option value="mesh">Mesh Gradient Wallpaper</option>
                <option value="dots">Minimal Dot Grid Pattern</option>
              </select>
            </div>
            <div class="row-2" style="margin-top:8px;">
              <div class="field-group" style="margin-top:0;"><label>Color 1</label><input id="pgC1" type="color" value="#4f46e5" style="height:36px;" /></div>
              <div class="field-group" style="margin-top:0;"><label>Color 2</label><input id="pgC2" type="color" value="#0f172a" style="height:36px;" /></div>
            </div>
            <div class="field-group"><label>Center Label (optional)</label><input id="pgTxt" type="text" value="1200 × 630" /></div>
            <button id="pgDl" class="btn btn-primary btn-full" style="margin-top:12px;" type="button">⬇ Download PNG</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;">
            <canvas id="pgCanvas" style="max-width:100%;max-height:420px;border-radius:8px;border:1px solid var(--border);"></canvas>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    el('pgStyle').value = mode;
    function draw() {
      const w = Math.min(3840, +el('pgW').value || 1200), h = Math.min(2160, +el('pgH').value || 630);
      const st = el('pgStyle').value, c1 = el('pgC1').value, c2 = el('pgC2').value;
      const c = el('pgCanvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      if (st === 'mesh') {
        const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, c1); g.addColorStop(1, c2);
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        const r1 = ctx.createRadialGradient(w * 0.25, h * 0.3, 10, w * 0.25, h * 0.3, w * 0.5);
        r1.addColorStop(0, 'rgba(255,255,255,0.28)'); r1.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = r1; ctx.fillRect(0, 0, w, h);
      } else if (st === 'dots') {
        ctx.fillStyle = c2; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = c1;
        for (let y = 20; y < h; y += 36) for (let x = 20; x < w; x += 36) { ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); }
      } else {
        ctx.fillStyle = c1; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#ffffff'; ctx.font = `700 ${Math.round(Math.min(w, h) / 10)}px Inter, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(el('pgTxt').value || `${w} × ${h}`, w / 2, h / 2);
      }
    }
    ['pgW', 'pgH', 'pgStyle', 'pgC1', 'pgC2', 'pgTxt'].forEach((id) => el(id).addEventListener('input', draw));
    el('pgDl').addEventListener('click', () => { el('pgCanvas').toBlob((b) => { window.UnmessCore.downloadBlob(b, `unmesskit_${el('pgStyle').value}.png`, 'image/png'); toast('Downloaded PNG!'); }, 'image/png'); });
    draw();
  }

  // ==================== 14. WEBCAM PHOTO CAPTURE ====================
  function mountWebcam(root, { toast }) {
    root.innerHTML = `
      <div class="card" style="text-align:center;">
        <h3>📷 Instant Webcam Photo (100% Local)</h3>
        <div style="display:flex;gap:8px;justify-content:center;margin-bottom:14px;">
          <button id="wcStart" class="btn btn-primary btn-sm" type="button">Start Camera</button>
          <button id="wcSnap" class="btn btn-secondary btn-sm" type="button" disabled>📸 Capture Photo</button>
          <button id="wcDl" class="btn btn-primary btn-sm" type="button" disabled>⬇ Download PNG</button>
        </div>
        <video id="wcVid" autoplay playsinline style="max-width:100%;max-height:360px;border-radius:10px;border:1px solid var(--border);display:none;"></video>
        <canvas id="wcCan" style="max-width:100%;max-height:360px;border-radius:10px;border:1px solid var(--border);display:none;margin-top:10px;"></canvas>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    el('wcStart').addEventListener('click', async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        el('wcVid').srcObject = stream; el('wcVid').style.display = 'inline-block'; el('wcSnap').disabled = false;
      } catch (e) { toast(`Camera access denied: ${e.message}`); }
    });
    el('wcSnap').addEventListener('click', () => {
      const v = el('wcVid'), c = el('wcCan');
      c.width = v.videoWidth; c.height = v.videoHeight;
      c.getContext('2d').drawImage(v, 0, 0);
      c.style.display = 'inline-block'; el('wcDl').disabled = false;
      toast('Photo captured!');
    });
    el('wcDl').addEventListener('click', () => { el('wcCan').toBlob((b) => window.UnmessCore.downloadBlob(b, 'webcam_photo.png', 'image/png'), 'image/png'); });
  }

  return {
    mountScreenshotStudio, mountSplitter, mountStitch, mountShapeFrame, mountColorPalette,
    mountImageCompare, mountInspector, mountEffects, mountFaviconGen, mountSignatureExtractor,
    mountAscii, mountSvgToPng, mountPlaceholderBg, mountWebcam
  };
})();
