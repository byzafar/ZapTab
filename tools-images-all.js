window.UnmessImagesAll = (() => {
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

  // ==================== 1. DEDICATED FORMAT CONVERTER (PRE-TARGETED) ====================
  function mountPresetConvert(root, { toast, bindDropZone }, targetMime, targetExt, titleText) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Drop Images</h3>
            <div id="pcDrop" class="drop-zone" tabindex="0"><input id="pcFile" type="file" accept="image/*" multiple hidden /><div class="drop-icon">🔄</div><p class="drop-title">Drop 1–50 images to convert to .${targetExt.toUpperCase()}</p></div>
          </section>
          <section class="card">
            <h3>2. Quality</h3>
            <div class="field-group" style="margin-top:0;"><label>Output Quality: <strong id="pcQV">90%</strong></label><input id="pcQ" type="range" min="30" max="100" value="90" /></div>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card">
            <div class="preview-toolbar"><strong>${titleText} (.${targetExt.toUpperCase()})</strong></div>
            <div id="pcGrid" class="media-results-grid"><div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">🔄</div><h3>Batch convert directly to .${targetExt.toUpperCase()} — 0 bytes uploaded</h3></div></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let files = [];

    async function run() {
      if (!files.length) return;
      const q = +el('pcQ').value / 100;
      el('pcQV').textContent = `${el('pcQ').value}%`;
      const grid = el('pcGrid'); grid.innerHTML = '';
      for (const f of files) {
        try {
          const { img } = await loadImg(f);
          const c = document.createElement('canvas');
          c.width = targetExt === 'ico' ? 64 : img.naturalWidth;
          c.height = targetExt === 'ico' ? 64 : img.naturalHeight;
          const ctx = c.getContext('2d');
          if (targetMime === 'image/jpeg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); }
          ctx.drawImage(img, 0, 0, c.width, c.height);
          const outMime = targetExt === 'ico' ? 'image/png' : targetMime;
          const blob = await new Promise((r) => c.toBlob(r, outMime, q));
          const base = f.name.replace(/\.[^.]+$/, '');
          const card = document.createElement('div');
          card.className = 'media-item-card';
          card.innerHTML = `<img class="media-thumb" src="${URL.createObjectURL(blob)}" /><strong class="file-chip-name">${base}.${targetExt}</strong><span class="stat-label">${(blob.size / 1024).toFixed(1)} KB</span><button class="btn btn-primary btn-sm dl">⬇ Download .${targetExt.toUpperCase()}</button>`;
          card.querySelector('.dl').addEventListener('click', () => window.UnmessCore.downloadBlob(blob, `${base}.${targetExt}`, outMime));
          grid.appendChild(card);
        } catch (e) { toast(e.message); }
      }
      toast(`Converted ${files.length} image(s) to .${targetExt.toUpperCase()}!`);
    }
    bindDropZone(el('pcDrop'), el('pcFile'), (fs) => { files = fs.filter((f) => f.type.startsWith('image/')); run(); });
    el('pcQ').addEventListener('change', run);
  }

  // ==================== 2. ADVANCED PIXEL / ART FILTER ENGINE ====================
  function mountArtFilter(root, { toast, bindDropZone }, mode) {
    const LABELS = {
      grayscale: 'Grayscale (Black & White)', sepia: 'Warm Sepia Tone', emboss: 'Emboss Relief Effect',
      edge: 'Sobel Edge Detection', sketch: 'Photo to Pencil Sketch', halftone: 'Halftone Dot Screen',
      colorize: 'Colorize / Tint Image', grain: 'Analog Film Grain', blur: 'Gaussian Blur Image',
      sharpen: 'Sharpen Image Detail', gamma: 'Gamma Correction', hue: 'Hue Shift Wheel', solarize: 'Solarize Effect'
    };
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select Image</h3>
            <div id="afDrop" class="drop-zone" tabindex="0"><input id="afFile" type="file" accept="image/*" hidden /><div class="drop-icon">🎨</div><p class="drop-title" id="afLbl">Drop photo</p></div>
          </section>
          <section class="card">
            <h3>2. ${LABELS[mode] || 'Filter'} Controls</h3>
            <div class="field-group" style="margin-top:0;"><label>Intensity / Value: <strong id="afValV">50</strong></label><input id="afVal" type="range" min="1" max="100" value="50" /></div>
            <div class="field-group ${mode === 'colorize' ? '' : 'hidden'}"><label>Tint Color</label><input id="afCol" type="color" value="#4f46e5" style="height:36px;" /></div>
            <button id="afDl" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>⬇ Download PNG</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;">
            <canvas id="afCanvas" style="max-width:100%;max-height:440px;border-radius:8px;border:1px solid var(--border);display:none;"></canvas>
            <div id="afEmpty" class="empty-state"><div class="empty-icon">🎨</div><h3>${LABELS[mode] || 'Image Filter'} — 100% browser-local</h3></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let srcImg = null, base = 'filtered';

    function draw() {
      if (!srcImg) return;
      const v = +el('afVal').value; el('afValV').textContent = String(v);
      const c = el('afCanvas');
      const maxDim = ['emboss', 'edge', 'sketch', 'halftone', 'sharpen'].includes(mode) ? 1400 : 2400;
      const sc = Math.min(1, maxDim / Math.max(srcImg.naturalWidth, srcImg.naturalHeight));
      const w = Math.max(1, Math.round(srcImg.naturalWidth * sc)), h = Math.max(1, Math.round(srcImg.naturalHeight * sc));
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');

      if (mode === 'grayscale') { ctx.filter = `grayscale(${v}%)`; ctx.drawImage(srcImg, 0, 0, w, h); }
      else if (mode === 'sepia') { ctx.filter = `sepia(${v}%)`; ctx.drawImage(srcImg, 0, 0, w, h); }
      else if (mode === 'blur') { ctx.filter = `blur(${(v / 5).toFixed(1)}px)`; ctx.drawImage(srcImg, 0, 0, w, h); }
      else if (mode === 'hue') { ctx.filter = `hue-rotate(${Math.round((v / 100) * 360)}deg)`; ctx.drawImage(srcImg, 0, 0, w, h); }
      else {
        ctx.drawImage(srcImg, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const src = new Uint8ClampedArray(imgData.data);
        const d = imgData.data;

        if (mode === 'grain') {
          const amt = v * 1.4;
          for (let i = 0; i < d.length; i += 4) {
            const n = (Math.random() - 0.5) * amt;
            d[i] = Math.min(255, Math.max(0, d[i] + n));
            d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + n));
            d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + n));
          }
        } else if (mode === 'gamma') {
          const gam = 0.25 + (v / 50) * 1.25;
          for (let i = 0; i < d.length; i += 4) {
            d[i] = 255 * Math.pow(d[i] / 255, 1 / gam);
            d[i + 1] = 255 * Math.pow(d[i + 1] / 255, 1 / gam);
            d[i + 2] = 255 * Math.pow(d[i + 2] / 255, 1 / gam);
          }
        } else if (mode === 'solarize') {
          const th = Math.round((v / 100) * 255);
          for (let i = 0; i < d.length; i += 4) {
            if (d[i] > th) d[i] = 255 - d[i];
            if (d[i + 1] > th) d[i + 1] = 255 - d[i + 1];
            if (d[i + 2] > th) d[i + 2] = 255 - d[i + 2];
          }
        } else if (mode === 'colorize') {
          const hex = el('afCol').value;
          const tr = parseInt(hex.slice(1, 3), 16), tg = parseInt(hex.slice(3, 5), 16), tb = parseInt(hex.slice(5, 7), 16);
          const a = v / 100;
          for (let i = 0; i < d.length; i += 4) {
            const g = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
            d[i] = g * (1 - a) + (g * tr / 255) * a * 1.6;
            d[i + 1] = g * (1 - a) + (g * tg / 255) * a * 1.6;
            d[i + 2] = g * (1 - a) + (g * tb / 255) * a * 1.6;
          }
        } else if (mode === 'halftone') {
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
          const step = Math.max(5, Math.round(4 + (v / 100) * 14));
          ctx.fillStyle = '#111827';
          for (let y = 0; y < h; y += step) {
            for (let x = 0; x < w; x += step) {
              const i = (y * w + x) * 4;
              const lum = (0.3 * src[i] + 0.59 * src[i + 1] + 0.11 * src[i + 2]) / 255;
              const r = (1 - lum) * (step * 0.52);
              if (r > 0.5) { ctx.beginPath(); ctx.arc(x + step / 2, y + step / 2, r, 0, Math.PI * 2); ctx.fill(); }
            }
          }
          c.style.display = 'block'; el('afEmpty').classList.add('hidden'); return;
        } else {
          // Convolution: emboss, edge, sketch, sharpen
          const amt = v / 50;
          for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
              const i = (y * w + x) * 4;
              const tl = ((y - 1) * w + (x - 1)) * 4;
              const br = ((y + 1) * w + (x + 1)) * 4;
              const l = (y * w + (x - 1)) * 4, r = (y * w + (x + 1)) * 4;
              const t = ((y - 1) * w + x) * 4, b = ((y + 1) * w + x) * 4;
              if (mode === 'emboss') {
                const diff = (src[br] - src[tl]) * amt + 128;
                d[i] = d[i + 1] = d[i + 2] = Math.min(255, Math.max(0, diff));
              } else if (mode === 'edge' || mode === 'sketch') {
                const gx = Math.abs(src[r] - src[l]) + Math.abs(src[r + 1] - src[l + 1]);
                const gy = Math.abs(src[b] - src[t]) + Math.abs(src[b + 1] - src[t + 1]);
                const mag = Math.min(255, (gx + gy) * amt);
                const val = mode === 'sketch' ? 255 - mag : mag;
                d[i] = d[i + 1] = d[i + 2] = val;
              } else if (mode === 'sharpen') {
                for (let ch = 0; ch < 3; ch++) {
                  const avg = (src[l + ch] + src[r + ch] + src[t + ch] + src[b + ch]) * 0.25;
                  d[i + ch] = Math.min(255, Math.max(0, src[i + ch] + (src[i + ch] - avg) * amt));
                }
              }
            }
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }
      c.style.display = 'block'; el('afEmpty').classList.add('hidden');
    }

    bindDropZone(el('afDrop'), el('afFile'), async (fs) => { srcImg = (await loadImg(fs[0])).img; base = fs[0].name.replace(/\.[^.]+$/, ''); el('afLbl').textContent = `✅ ${fs[0].name}`; el('afDl').disabled = false; draw(); });
    el('afVal').addEventListener('input', draw);
    el('afCol').addEventListener('input', draw);
    el('afDl').addEventListener('click', () => { el('afCanvas').toBlob((b) => { window.UnmessCore.downloadBlob(b, `${base}_${mode}.png`, 'image/png'); toast('Downloaded PNG!'); }, 'image/png'); });
  }

  // ==================== 3. DEVICE & WINDOW MOCKUP FRAMES ====================
  function mountDeviceMockup(root, { toast, bindDropZone }, deviceType) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Drop Screenshot</h3>
            <div id="dmDrop" class="drop-zone" tabindex="0"><input id="dmFile" type="file" accept="image/*" hidden /><div class="drop-icon">💻</div><p class="drop-title" id="dmLbl">Drop image for ${deviceType} mockup</p></div>
          </section>
          <section class="card">
            <h3>2. Background</h3>
            <input id="dmBg" type="color" value="#eef2ff" style="height:40px;" />
            <button id="dmDl" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>⬇ Download Mockup PNG</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;">
            <canvas id="dmCanvas" style="max-width:100%;max-height:440px;border-radius:8px;display:none;"></canvas>
            <div id="dmEmpty" class="empty-state"><div class="empty-icon">💻</div><h3>Wrap screenshots in a clean ${deviceType} frame</h3></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let srcImg = null, base = 'mockup';
    function draw() {
      if (!srcImg) return;
      const c = el('dmCanvas'), ctx = c.getContext('2d');
      const iw = srcImg.naturalWidth, ih = srcImg.naturalHeight, pad = 60;
      if (deviceType === 'Phone') {
        const bezel = 22;
        c.width = iw + (pad + bezel) * 2; c.height = ih + (pad + bezel) * 2 + 24;
        ctx.fillStyle = el('dmBg').value; ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.roundRect(pad, pad, iw + bezel * 2, ih + bezel * 2 + 24, 38); ctx.fill();
        ctx.fillStyle = '#374151'; ctx.beginPath(); ctx.roundRect(c.width / 2 - 40, pad + 10, 80, 10, 5); ctx.fill();
        ctx.drawImage(srcImg, pad + bezel, pad + bezel + 12);
      } else if (deviceType === 'Laptop') {
        const bezel = 20;
        c.width = iw + (pad + bezel) * 2 + 80; c.height = ih + (pad + bezel) * 2 + 44;
        ctx.fillStyle = el('dmBg').value; ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.roundRect(pad + 40, pad, iw + bezel * 2, ih + bezel * 2, 16); ctx.fill();
        ctx.drawImage(srcImg, pad + 40 + bezel, pad + bezel);
        ctx.fillStyle = '#9ca3af'; ctx.beginPath(); ctx.roundRect(pad, pad + ih + bezel * 2, iw + bezel * 2 + 80, 22, 8); ctx.fill();
      } else {
        const barH = 34;
        c.width = iw + pad * 2; c.height = ih + barH + pad * 2;
        ctx.fillStyle = el('dmBg').value; ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(pad, pad, iw, ih + barH);
        ctx.fillStyle = '#e5e7eb'; ctx.fillRect(pad, pad, iw, barH);
        ctx.fillStyle = '#374151'; ctx.font = '600 14px sans-serif'; ctx.fillText('—   □   ✕', pad + iw - 78, pad + 22);
        ctx.drawImage(srcImg, pad, pad + barH);
      }
      c.style.display = 'block'; el('dmEmpty').classList.add('hidden');
    }
    bindDropZone(el('dmDrop'), el('dmFile'), async (fs) => { srcImg = (await loadImg(fs[0])).img; base = fs[0].name.replace(/\.[^.]+$/, ''); el('dmLbl').textContent = `✅ ${fs[0].name}`; el('dmDl').disabled = false; draw(); });
    el('dmBg').addEventListener('input', draw);
    el('dmDl').addEventListener('click', () => { el('dmCanvas').toBlob((b) => { window.UnmessCore.downloadBlob(b, `${base}_${deviceType.toLowerCase()}.png`, 'image/png'); toast('Downloaded mockup!'); }, 'image/png'); });
  }

  // ==================== 4. ADD CAPTION / TEXT TO IMAGE ====================
  function mountCaptionText(root, { toast, bindDropZone }, mode = 'caption') {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select Image</h3>
            <div id="ctDrop" class="drop-zone" tabindex="0"><input id="ctFile" type="file" accept="image/*" hidden /><div class="drop-icon">📝</div><p class="drop-title" id="ctLbl">Drop photo</p></div>
          </section>
          <section class="card">
            <h3>2. Text Options</h3>
            <div class="field-group" style="margin-top:0;"><label>Text / Caption</label><input id="ctTxt" type="text" value="Your clean caption here" /></div>
            <div class="row-2" style="margin-top:8px;">
              <div class="field-group" style="margin-top:0;"><label>Text Color</label><input id="ctCol" type="color" value="#111827" style="height:36px;" /></div>
              <div class="field-group" style="margin-top:0;"><label>Bar BG</label><input id="ctBg" type="color" value="#ffffff" style="height:36px;" /></div>
            </div>
            <div class="field-group"><label>Position</label><select id="ctPos"><option value="below">Caption Bar Below Image</option><option value="above">Caption Bar Above Image</option><option value="overlay">Centered Text Overlay</option></select></div>
            <button id="ctDl" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>⬇ Download PNG</button>
          </section>
        </aside>
        <section class="workspace"><div class="card preview-card" style="align-items:center;justify-content:center;"><canvas id="ctCanvas" style="max-width:100%;max-height:440px;border-radius:8px;border:1px solid var(--border);display:none;"></canvas><div id="ctEmpty" class="empty-state"><div class="empty-icon">📝</div><h3>Add clean captions or text overlays to any photo</h3></div></div></section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    if (mode === 'text') el('ctPos').value = 'overlay';
    let srcImg = null, base = 'captioned';
    function draw() {
      if (!srcImg) return;
      const pos = el('ctPos').value, txt = el('ctTxt').value, col = el('ctCol').value, bg = el('ctBg').value;
      const c = el('ctCanvas'), ctx = c.getContext('2d');
      const barH = pos === 'overlay' ? 0 : Math.max(54, Math.round(srcImg.naturalHeight * 0.12));
      c.width = srcImg.naturalWidth; c.height = srcImg.naturalHeight + barH;
      ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(srcImg, 0, pos === 'above' ? barH : 0);
      ctx.fillStyle = col;
      ctx.font = `700 ${Math.max(20, Math.round(c.width / 24))}px Inter, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const ty = pos === 'above' ? barH / 2 : pos === 'below' ? srcImg.naturalHeight + barH / 2 : c.height / 2;
      ctx.fillText(txt, c.width / 2, ty);
      c.style.display = 'block'; el('ctEmpty').classList.add('hidden');
    }
    bindDropZone(el('ctDrop'), el('ctFile'), async (fs) => { srcImg = (await loadImg(fs[0])).img; base = fs[0].name.replace(/\.[^.]+$/, ''); el('ctLbl').textContent = `✅ ${fs[0].name}`; el('ctDl').disabled = false; draw(); });
    ['ctTxt', 'ctCol', 'ctBg', 'ctPos'].forEach((id) => el(id).addEventListener('input', draw));
    el('ctDl').addEventListener('click', () => { el('ctCanvas').toBlob((b) => { window.UnmessCore.downloadBlob(b, `${base}_text.png`, 'image/png'); toast('Downloaded PNG!'); }, 'image/png'); });
  }

  // ==================== 5. BATCH ROTATE & BATCH CROP TO RATIO ====================
  function mountBatchTransform(root, { toast, bindDropZone }, mode = 'ratio') {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Drop Multiple Images</h3>
            <div id="btDrop" class="drop-zone" tabindex="0"><input id="btFile" type="file" accept="image/*" multiple hidden /><div class="drop-icon">⚡</div><p class="drop-title">Drop 1–30 images</p></div>
          </section>
          <section class="card">
            <h3>2. Batch Action</h3>
            <select id="btOpt">
              ${mode === 'rotate'
                ? '<option value="90">Rotate 90° Clockwise</option><option value="180">Rotate 180°</option><option value="270">Rotate 90° Counter-Clockwise</option>'
                : '<option value="1:1">Square (1:1 Instagram)</option><option value="16:9">Widescreen (16:9 YouTube)</option><option value="4:3">Classic (4:3)</option><option value="9:16">Vertical Story (9:16)</option>'}
            </select>
          </section>
        </aside>
        <section class="workspace"><div class="card preview-card"><div class="preview-toolbar"><strong>Batch Results</strong></div><div id="btGrid" class="media-results-grid"><div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">⚡</div><h3>Process multiple images at once locally</h3></div></div></div></section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let files = [];
    async function run() {
      if (!files.length) return;
      const opt = el('btOpt').value, grid = el('btGrid'); grid.innerHTML = '';
      for (const f of files) {
        const { img } = await loadImg(f);
        const c = document.createElement('canvas'), ctx = c.getContext('2d');
        if (mode === 'rotate') {
          const deg = +opt, swap = deg % 180 !== 0;
          c.width = swap ? img.naturalHeight : img.naturalWidth;
          c.height = swap ? img.naturalWidth : img.naturalHeight;
          ctx.translate(c.width / 2, c.height / 2); ctx.rotate((deg * Math.PI) / 180);
          ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
        } else {
          const [rw, rh] = opt.split(':').map(Number), targetR = rw / rh, srcR = img.naturalWidth / img.naturalHeight;
          let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
          if (srcR > targetR) { sw = Math.round(sh * targetR); sx = (img.naturalWidth - sw) / 2; }
          else { sh = Math.round(sw / targetR); sy = (img.naturalHeight - sh) / 2; }
          c.width = sw; c.height = sh;
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        }
        const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
        const base = f.name.replace(/\.[^.]+$/, '');
        const card = document.createElement('div'); card.className = 'media-item-card';
        card.innerHTML = `<img class="media-thumb" src="${URL.createObjectURL(blob)}" /><strong class="file-chip-name">${base}.png</strong><span class="stat-label">${c.width}×${c.height}</span><button class="btn btn-primary btn-sm dl">⬇ PNG</button>`;
        card.querySelector('.dl').addEventListener('click', () => window.UnmessCore.downloadBlob(blob, `${base}_batch.png`, 'image/png'));
        grid.appendChild(card);
      }
      toast(`Processed ${files.length} image(s)!`);
    }
    bindDropZone(el('btDrop'), el('btFile'), (fs) => { files = fs.filter((f) => f.type.startsWith('image/')); run(); });
    el('btOpt').addEventListener('change', run);
  }

  // ==================== 6. NOISE TEXTURE & CSS PATTERN GENERATOR ====================
  function mountTexturePattern(root, { toast }, mode = 'noise') {
    root.innerHTML = `
      <div class="card">
        <div class="preview-toolbar" style="margin-bottom:12px;">
          <strong>${mode === 'css' ? 'CSS Pattern Generator' : 'Noise Texture Generator'}</strong>
          <div style="display:flex;gap:8px;">
            <input id="tpCol" type="color" value="#4f46e5" style="width:38px;height:34px;padding:0;" />
            <button id="tpCopy" class="btn btn-secondary btn-sm" type="button">📋 Copy CSS</button>
            <button id="tpDl" class="btn btn-primary btn-sm" type="button">⬇ Download PNG</button>
          </div>
        </div>
        <canvas id="tpCan" width="600" height="300" style="width:100%;max-height:300px;border-radius:10px;border:1px solid var(--border);"></canvas>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    function draw() {
      const c = el('tpCan'), ctx = c.getContext('2d'), col = el('tpCol').value;
      if (mode === 'noise') {
        const img = ctx.createImageData(c.width, c.height), d = img.data;
        for (let i = 0; i < d.length; i += 4) { const n = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = n; d[i + 3] = 55; }
        ctx.fillStyle = col; ctx.fillRect(0, 0, c.width, c.height);
        const tmp = document.createElement('canvas'); tmp.width = c.width; tmp.height = c.height;
        tmp.getContext('2d').putImageData(img, 0, 0);
        ctx.drawImage(tmp, 0, 0);
      } else {
        ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.strokeStyle = col; ctx.lineWidth = 1.5;
        for (let x = 0; x < c.width; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, c.height); ctx.stroke(); }
        for (let y = 0; y < c.height; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(c.width, y); ctx.stroke(); }
      }
    }
    el('tpCol').addEventListener('input', draw);
    el('tpCopy').addEventListener('click', async () => {
      const css = `background-color: #0f172a; background-image: radial-gradient(${el('tpCol').value} 1px, transparent 1px); background-size: 24px 24px;`;
      await navigator.clipboard.writeText(css); toast('Copied CSS pattern!');
    });
    el('tpDl').addEventListener('click', () => { el('tpCan').toBlob((b) => window.UnmessCore.downloadBlob(b, `unmesskit_${mode}.png`, 'image/png'), 'image/png'); });
    draw();
  }

  // ==================== 7. IMAGE VIEWER & SPRITE SHEET ====================
  function mountViewer(root, { bindDropZone }) {
    root.innerHTML = `
      <div class="card" style="text-align:center;">
        <div id="vwDrop" class="drop-zone compact" style="margin-bottom:12px;" tabindex="0"><input id="vwFile" type="file" accept="image/*" multiple hidden /><p class="drop-title">Drop multiple images to inspect &amp; flip through cleanly</p></div>
        <div id="vwNav" class="hidden" style="display:flex;gap:8px;justify-content:center;align-items:center;margin-bottom:10px;">
          <button id="vwPrev" class="btn btn-secondary btn-sm" type="button">← Prev</button>
          <strong id="vwMeta">1 / 1</strong>
          <button id="vwNext" class="btn btn-secondary btn-sm" type="button">Next →</button>
        </div>
        <img id="vwImg" style="max-width:100%;max-height:460px;border-radius:8px;border:1px solid var(--border);display:none;" />
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let urls = [], idx = 0;
    const show = () => {
      if (!urls.length) return;
      el('vwImg').src = urls[idx].url; el('vwImg').style.display = 'inline-block';
      el('vwMeta').textContent = `${idx + 1} / ${urls.length} — ${urls[idx].name}`;
      el('vwNav').classList.remove('hidden');
    };
    bindDropZone(el('vwDrop'), el('vwFile'), (fs) => {
      urls = fs.filter((f) => f.type.startsWith('image/')).map((f) => ({ name: f.name, url: URL.createObjectURL(f) }));
      idx = 0; show();
    });
    el('vwPrev').addEventListener('click', () => { if (urls.length) { idx = (idx - 1 + urls.length) % urls.length; show(); } });
    el('vwNext').addEventListener('click', () => { if (urls.length) { idx = (idx + 1) % urls.length; show(); } });
  }

  return { mountPresetConvert, mountArtFilter, mountDeviceMockup, mountCaptionText, mountBatchTransform, mountTexturePattern, mountViewer };
})();
