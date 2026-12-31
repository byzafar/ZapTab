window.UnmessImagesPro = (() => {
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

  // ==================== 1. UPSCALE IMAGE (2x / 4x + SHARPEN) ====================
  function mountUpscale(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select Image</h3>
            <div id="upDrop" class="drop-zone" tabindex="0"><input id="upFile" type="file" accept="image/*" hidden /><div class="drop-icon">🔍</div><p class="drop-title" id="upLbl">Drop image to upscale</p></div>
          </section>
          <section class="card">
            <h3>2. Upscale Settings</h3>
            <div class="field-group" style="margin-top:0;">
              <label>Scale Factor</label>
              <select id="upScale"><option value="2">2× (Double Resolution)</option><option value="3">3× (Triple Resolution)</option><option value="4">4× (Ultra HD)</option></select>
            </div>
            <label class="rule-item" style="margin-top:8px;"><input type="checkbox" id="upSharp" checked /><div><strong>Apply Crisp Sharpening</strong><span>Enhances edges after upscaling</span></div></label>
            <button id="upDl" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>⬇ Download Upscaled PNG</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;">
            <div id="upMeta" class="stat-label" style="margin-bottom:8px;"></div>
            <canvas id="upCanvas" style="max-width:100%;max-height:420px;border-radius:8px;border:1px solid var(--border);display:none;"></canvas>
            <div id="upEmpty" class="empty-state"><div class="empty-icon">🔍</div><h3>Upscale &amp; sharpen low-res images locally</h3></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let srcImg = null, base = 'upscaled';

    function render() {
      if (!srcImg) return;
      const factor = +el('upScale').value;
      const w = Math.min(4800, srcImg.naturalWidth * factor);
      const h = Math.min(4800, srcImg.naturalHeight * factor);
      const c = el('upCanvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(srcImg, 0, 0, w, h);

      if (el('upSharp').checked && w * h <= 4500000) {
        const imgData = ctx.getImageData(0, 0, w, h);
        const src = new Uint8ClampedArray(imgData.data);
        const d = imgData.data;
        const amt = 0.35;
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const i = (y * w + x) * 4;
            for (let ch = 0; ch < 3; ch++) {
              const center = src[i + ch];
              const avg = (src[i - 4 + ch] + src[i + 4 + ch] + src[i - w * 4 + ch] + src[i + w * 4 + ch]) * 0.25;
              d[i + ch] = Math.min(255, Math.max(0, center + (center - avg) * amt));
            }
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }
      c.style.display = 'block';
      el('upEmpty').classList.add('hidden');
      el('upMeta').textContent = `${srcImg.naturalWidth}×${srcImg.naturalHeight} → ${w}×${h} px`;
    }

    bindDropZone(el('upDrop'), el('upFile'), async (fs) => {
      const { img } = await loadImg(fs[0]);
      srcImg = img;
      base = fs[0].name.replace(/\.[^.]+$/, '');
      el('upLbl').textContent = `✅ ${fs[0].name}`;
      el('upDl').disabled = false;
      render();
      toast('Image upscaled!');
    });
    el('upScale').addEventListener('change', render);
    el('upSharp').addEventListener('change', render);
    el('upDl').addEventListener('click', () => {
      el('upCanvas').toBlob((b) => { window.UnmessCore.downloadBlob(b, `${base}_${el('upScale').value}x.png`, 'image/png'); toast('Downloaded upscaled PNG!'); }, 'image/png');
    });
  }

  // ==================== 2. REMOVE SOLID / COLOR BACKGROUND ====================
  function mountRemoveBg(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select Image</h3>
            <div id="bgDrop" class="drop-zone" tabindex="0"><input id="bgFile" type="file" accept="image/*" hidden /><div class="drop-icon">🪄</div><p class="drop-title" id="bgLbl">Drop logo, signature, or product photo</p></div>
          </section>
          <section class="card">
            <h3>2. Background Color</h3>
            <p class="stat-label" style="margin-bottom:8px;">Auto-samples top-left corner, or click anywhere on the image to pick the background color to remove.</p>
            <div class="field-group" style="margin-top:0;"><label>Target Color</label><input id="bgCol" type="color" value="#ffffff" style="height:38px;" /></div>
            <div class="field-group"><label>Tolerance: <strong id="bgTolV">38</strong></label><input id="bgTol" type="range" min="5" max="140" value="38" /></div>
            <button id="bgDl" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>⬇ Download Transparent PNG</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;background-image:linear-gradient(45deg,#e5e7eb 25%,transparent 25%),linear-gradient(-45deg,#e5e7eb 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e5e7eb 75%),linear-gradient(-45deg,transparent 75%,#e5e7eb 75%);background-size:16px 16px;background-position:0 0,0 8px,8px -8px,-8px 0;">
            <canvas id="bgCanvas" style="max-width:100%;max-height:430px;cursor:crosshair;display:none;"></canvas>
            <div id="bgEmpty" class="empty-state" style="background:var(--surface);border-radius:12px;padding:32px;"><div class="empty-icon">🪄</div><h3>Remove solid backgrounds into transparent PNGs</h3><p>Ideal for logos, signatures, icons, and studio product shots.</p></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let srcImg = null, base = 'nobg';

    function hexToRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }

    function process() {
      if (!srcImg) return;
      const c = el('bgCanvas');
      c.width = srcImg.naturalWidth; c.height = srcImg.naturalHeight;
      const ctx = c.getContext('2d');
      ctx.drawImage(srcImg, 0, 0);
      const imgData = ctx.getImageData(0, 0, c.width, c.height);
      const d = imgData.data;
      const [tr, tg, tb] = hexToRgb(el('bgCol').value);
      const tol = +el('bgTol').value;
      el('bgTolV').textContent = String(tol);
      for (let i = 0; i < d.length; i += 4) {
        const dist = Math.sqrt((d[i] - tr) ** 2 + (d[i + 1] - tg) ** 2 + (d[i + 2] - tb) ** 2);
        if (dist <= tol) d[i + 3] = 0;
        else if (dist <= tol + 18) d[i + 3] = Math.round(((dist - tol) / 18) * 255);
      }
      ctx.putImageData(imgData, 0, 0);
      c.style.display = 'block';
      el('bgEmpty').classList.add('hidden');
    }

    bindDropZone(el('bgDrop'), el('bgFile'), async (fs) => {
      const { img } = await loadImg(fs[0]);
      srcImg = img;
      base = fs[0].name.replace(/\.[^.]+$/, '');
      // Auto-sample top-left pixel
      const tmp = document.createElement('canvas');
      tmp.width = 2; tmp.height = 2;
      tmp.getContext('2d').drawImage(img, 0, 0);
      const px = tmp.getContext('2d').getImageData(0, 0, 1, 1).data;
      el('bgCol').value = '#' + [px[0], px[1], px[2]].map((x) => x.toString(16).padStart(2, '0')).join('');
      el('bgLbl').textContent = `✅ ${fs[0].name}`;
      el('bgDl').disabled = false;
      process();
      toast('Background removed! Click image to sample another color.');
    });

    el('bgCanvas').addEventListener('click', (e) => {
      if (!srcImg) return;
      const c = el('bgCanvas'), r = c.getBoundingClientRect();
      const x = Math.floor(((e.clientX - r.left) / r.width) * srcImg.naturalWidth);
      const y = Math.floor(((e.clientY - r.top) / r.height) * srcImg.naturalHeight);
      const tmp = document.createElement('canvas');
      tmp.width = srcImg.naturalWidth; tmp.height = srcImg.naturalHeight;
      tmp.getContext('2d').drawImage(srcImg, 0, 0);
      const px = tmp.getContext('2d').getImageData(x, y, 1, 1).data;
      el('bgCol').value = '#' + [px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('');
      process();
    });

    el('bgCol').addEventListener('input', process);
    el('bgTol').addEventListener('input', process);
    el('bgDl').addEventListener('click', () => {
      el('bgCanvas').toBlob((b) => { window.UnmessCore.downloadBlob(b, `${base}_transparent.png`, 'image/png'); toast('Downloaded transparent PNG!'); }, 'image/png');
    });
  }

  // ==================== 3. MEME GENERATOR ====================
  function mountMeme(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Meme Image</h3>
            <div id="mmDrop" class="drop-zone" tabindex="0"><input id="mmFile" type="file" accept="image/*" hidden /><div class="drop-icon">😂</div><p class="drop-title" id="mmLbl">Drop any photo</p></div>
          </section>
          <section class="card">
            <h3>2. Captions</h3>
            <div class="field-group" style="margin-top:0;"><label>Top Text</label><input id="mmTop" type="text" placeholder="WHEN THE EXCEL FORMULA" /></div>
            <div class="field-group"><label>Bottom Text</label><input id="mmBot" type="text" placeholder="WORKS ON THE FIRST TRY" /></div>
            <div class="field-group"><label>Font Size: <strong id="mmSzV">48px</strong></label><input id="mmSz" type="range" min="20" max="110" value="48" /></div>
            <button id="mmDl" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>⬇ Download Meme PNG</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;">
            <canvas id="mmCanvas" style="max-width:100%;max-height:440px;border-radius:8px;border:1px solid var(--border);display:none;"></canvas>
            <div id="mmEmpty" class="empty-state"><div class="empty-icon">😂</div><h3>Create crisp memes with zero watermarks</h3></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let srcImg = null;

    function draw() {
      if (!srcImg) return;
      const c = el('mmCanvas');
      c.width = srcImg.naturalWidth; c.height = srcImg.naturalHeight;
      const ctx = c.getContext('2d');
      ctx.drawImage(srcImg, 0, 0);
      const sz = +el('mmSz').value * (c.width / 700);
      el('mmSzV').textContent = `${el('mmSz').value}px`;
      ctx.font = `900 ${Math.round(sz)}px Impact, "Arial Black", sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = Math.max(3, sz / 12);
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';

      const top = el('mmTop').value.toUpperCase();
      const bot = el('mmBot').value.toUpperCase();
      if (top) { ctx.textBaseline = 'top'; ctx.strokeText(top, c.width / 2, 18); ctx.fillText(top, c.width / 2, 18); }
      if (bot) { ctx.textBaseline = 'bottom'; ctx.strokeText(bot, c.width / 2, c.height - 18); ctx.fillText(bot, c.width / 2, c.height - 18); }
      c.style.display = 'block';
      el('mmEmpty').classList.add('hidden');
    }

    bindDropZone(el('mmDrop'), el('mmFile'), async (fs) => {
      const { img } = await loadImg(fs[0]);
      srcImg = img;
      el('mmLbl').textContent = `✅ ${fs[0].name}`;
      el('mmDl').disabled = false;
      draw();
    });
    ['mmTop', 'mmBot', 'mmSz'].forEach((id) => el(id).addEventListener('input', draw));
    el('mmDl').addEventListener('click', () => {
      el('mmCanvas').toBlob((b) => { window.UnmessCore.downloadBlob(b, 'unmesskit_meme.png', 'image/png'); toast('Downloaded meme!'); }, 'image/png');
    });
  }

  // ==================== 4. PHOTO EDITOR (FILTERS & ADJUSTMENTS) ====================
  function mountPhotoEditor(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select Photo</h3>
            <div id="edDrop" class="drop-zone" tabindex="0"><input id="edFile" type="file" accept="image/*" hidden /><div class="drop-icon">🎨</div><p class="drop-title" id="edLbl">Drop photo to edit</p></div>
          </section>
          <section class="card">
            <div class="card-header-row"><h3>2. Adjustments</h3><button id="edReset" class="btn-link" type="button">Reset</button></div>
            <div class="preset-chips" style="margin-bottom:10px;">
              <button class="preset-chip" data-p="vivid" type="button">Vivid</button>
              <button class="preset-chip" data-p="bw" type="button">B&amp;W</button>
              <button class="preset-chip" data-p="vintage" type="button">Vintage</button>
              <button class="preset-chip" data-p="warm" type="button">Warm</button>
            </div>
            <div class="field-group"><label>Brightness <strong id="edBV">100%</strong></label><input id="edB" type="range" min="30" max="200" value="100" /></div>
            <div class="field-group"><label>Contrast <strong id="edCV">100%</strong></label><input id="edC" type="range" min="30" max="200" value="100" /></div>
            <div class="field-group"><label>Saturation <strong id="edSV">100%</strong></label><input id="edS" type="range" min="0" max="250" value="100" /></div>
            <div class="field-group"><label>Sepia <strong id="edSepV">0%</strong></label><input id="edSep" type="range" min="0" max="100" value="0" /></div>
            <div class="field-group"><label>Blur <strong id="edBlV">0px</strong></label><input id="edBl" type="range" min="0" max="15" value="0" /></div>
            <button id="edDl" class="btn btn-primary btn-full" style="margin-top:14px;" type="button" disabled>⬇ Download Edited PNG</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;">
            <canvas id="edCanvas" style="max-width:100%;max-height:460px;border-radius:8px;border:1px solid var(--border);display:none;"></canvas>
            <div id="edEmpty" class="empty-state"><div class="empty-icon">🎨</div><h3>Adjust brightness, contrast, saturation &amp; filters live</h3></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let srcImg = null, base = 'edited';

    function draw() {
      if (!srcImg) return;
      const b = el('edB').value, co = el('edC').value, s = el('edS').value, sep = el('edSep').value, bl = el('edBl').value;
      el('edBV').textContent = `${b}%`; el('edCV').textContent = `${co}%`; el('edSV').textContent = `${s}%`; el('edSepV').textContent = `${sep}%`; el('edBlV').textContent = `${bl}px`;
      const c = el('edCanvas');
      c.width = srcImg.naturalWidth; c.height = srcImg.naturalHeight;
      const ctx = c.getContext('2d');
      ctx.filter = `brightness(${b}%) contrast(${co}%) saturate(${s}%) sepia(${sep}%) blur(${bl}px)`;
      ctx.drawImage(srcImg, 0, 0);
      c.style.display = 'block';
      el('edEmpty').classList.add('hidden');
    }

    bindDropZone(el('edDrop'), el('edFile'), async (fs) => {
      const { img } = await loadImg(fs[0]);
      srcImg = img;
      base = fs[0].name.replace(/\.[^.]+$/, '');
      el('edLbl').textContent = `✅ ${fs[0].name}`;
      el('edDl').disabled = false;
      draw();
    });

    ['edB', 'edC', 'edS', 'edSep', 'edBl'].forEach((id) => el(id).addEventListener('input', draw));
    el('edReset').addEventListener('click', () => { el('edB').value = 100; el('edC').value = 100; el('edS').value = 100; el('edSep').value = 0; el('edBl').value = 0; draw(); });
    root.querySelectorAll('[data-p]').forEach((btn) => btn.addEventListener('click', () => {
      const p = btn.dataset.p;
      el('edB').value = p === 'vivid' ? 108 : p === 'warm' ? 105 : 100;
      el('edC').value = p === 'vivid' ? 118 : p === 'bw' ? 120 : 105;
      el('edS').value = p === 'bw' ? 0 : p === 'vivid' ? 145 : p === 'vintage' ? 85 : 120;
      el('edSep').value = p === 'vintage' ? 45 : p === 'warm' ? 20 : 0;
      el('edBl').value = 0;
      draw();
    }));
    el('edDl').addEventListener('click', () => {
      el('edCanvas').toBlob((b) => { window.UnmessCore.downloadBlob(b, `${base}_edited.png`, 'image/png'); toast('Downloaded edited photo!'); }, 'image/png');
    });
  }

  // ==================== 5. HTML TO IMAGE (PNG) ====================
  function mountHtmlToImg(root, { toast }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>HTML / Card Code</h3>
            <div class="row-2" style="margin-bottom:8px;">
              <div class="field-group" style="margin-top:0;"><label>Width (px)</label><input id="hiW" type="number" value="800" min="200" max="2000" /></div>
              <div class="field-group" style="margin-top:0;"><label>Height (px)</label><input id="hiH" type="number" value="420" min="150" max="2000" /></div>
            </div>
            <textarea id="hiCode" class="mono" rows="10"><div style="font-family:sans-serif;padding:48px;background:linear-gradient(135deg,#4f46e5,#0f172a);color:#fff;height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;">
  <div style="font-size:14px;opacity:0.8;letter-spacing:2px;">UNMESSKIT</div>
  <h1 style="margin:10px 0;font-size:40px;">HTML to Crisp PNG</h1>
  <p style="margin:0;font-size:18px;opacity:0.9;">Edit the HTML on the left and export in 1 click.</p>
</div></textarea>
            <button id="hiDl" class="btn btn-primary btn-full" style="margin-top:12px;" type="button">⬇ Download PNG Image</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;">
            <div id="hiPrev" style="width:100%;overflow:auto;border:1px solid var(--border);border-radius:8px;"></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const renderPrev = () => {
      const w = +el('hiW').value || 800, h = +el('hiH').value || 420;
      el('hiPrev').innerHTML = `<div style="width:${w}px;height:${h}px;margin:0 auto;overflow:hidden;">${el('hiCode').value}</div>`;
    };
    ['hiW', 'hiH', 'hiCode'].forEach((id) => el(id).addEventListener('input', renderPrev));
    renderPrev();

    el('hiDl').addEventListener('click', () => {
      const w = +el('hiW').value || 800, h = +el('hiH').value || 420;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${w}px;height:${h}px;">${el('hiCode').value}</div></foreignObject></svg>`;
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0);
        c.toBlob((b) => { window.UnmessCore.downloadBlob(b, 'unmesskit_html.png', 'image/png'); toast('Exported HTML to PNG!'); }, 'image/png');
      };
      img.onerror = () => toast('Make sure HTML tags are valid XML (e.g. self-close <br/>).');
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }

  // ==================== 6. WATERMARK IMAGE ====================
  function mountWatermarkImg(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select Image</h3>
            <div id="wmDrop" class="drop-zone" tabindex="0"><input id="wmFile" type="file" accept="image/*" hidden /><div class="drop-icon">🏷️</div><p class="drop-title" id="wmLbl">Drop image to watermark</p></div>
          </section>
          <section class="card">
            <h3>2. Watermark Options</h3>
            <div class="field-group" style="margin-top:0;"><label>Watermark Text</label><input id="wmTxt" type="text" value="© SAMPLE" /></div>
            <div class="field-group"><label>Style</label><select id="wmStyle"><option value="diag">Tiled Diagonal Pattern</option><option value="br">Bottom Right Corner</option><option value="center">Large Center Stamp</option></select></div>
            <div class="row-2" style="margin-top:8px;">
              <div class="field-group" style="margin-top:0;"><label>Color</label><input id="wmCol" type="color" value="#ffffff" style="height:36px;" /></div>
              <div class="field-group" style="margin-top:0;"><label>Opacity <strong id="wmOpV">40%</strong></label><input id="wmOp" type="range" min="10" max="100" value="40" /></div>
            </div>
            <button id="wmDl" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>⬇ Download Watermarked PNG</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;">
            <canvas id="wmCanvas" style="max-width:100%;max-height:440px;border-radius:8px;border:1px solid var(--border);display:none;"></canvas>
            <div id="wmEmpty" class="empty-state"><div class="empty-icon">🏷️</div><h3>Protect your photos with custom watermarks</h3></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let srcImg = null, base = 'watermarked';

    function draw() {
      if (!srcImg) return;
      const c = el('wmCanvas');
      c.width = srcImg.naturalWidth; c.height = srcImg.naturalHeight;
      const ctx = c.getContext('2d');
      ctx.drawImage(srcImg, 0, 0);
      const txt = el('wmTxt').value || '';
      const op = +el('wmOp').value / 100;
      el('wmOpV').textContent = `${el('wmOp').value}%`;
      ctx.save();
      ctx.globalAlpha = op;
      ctx.fillStyle = el('wmCol').value;
      const sz = Math.max(18, Math.round(c.width / 18));
      ctx.font = `700 ${sz}px Inter, Arial, sans-serif`;

      const style = el('wmStyle').value;
      if (style === 'br') {
        ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
        ctx.fillText(txt, c.width - 24, c.height - 24);
      } else if (style === 'center') {
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.translate(c.width / 2, c.height / 2);
        ctx.rotate(-Math.PI / 6);
        ctx.font = `800 ${Math.round(sz * 1.8)}px Inter, Arial, sans-serif`;
        ctx.fillText(txt, 0, 0);
      } else {
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const stepX = Math.max(180, sz * 8), stepY = Math.max(120, sz * 4.5);
        for (let y = -c.height; y < c.height * 2; y += stepY) {
          for (let x = -c.width; x < c.width * 2; x += stepX) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(-Math.PI / 6);
            ctx.fillText(txt, 0, 0);
            ctx.restore();
          }
        }
      }
      ctx.restore();
      c.style.display = 'block';
      el('wmEmpty').classList.add('hidden');
    }

    bindDropZone(el('wmDrop'), el('wmFile'), async (fs) => {
      const { img } = await loadImg(fs[0]);
      srcImg = img;
      base = fs[0].name.replace(/\.[^.]+$/, '');
      el('wmLbl').textContent = `✅ ${fs[0].name}`;
      el('wmDl').disabled = false;
      draw();
    });
    ['wmTxt', 'wmStyle', 'wmCol', 'wmOp'].forEach((id) => el(id).addEventListener('input', draw));
    el('wmDl').addEventListener('click', () => {
      el('wmCanvas').toBlob((b) => { window.UnmessCore.downloadBlob(b, `${base}_watermarked.png`, 'image/png'); toast('Downloaded watermarked PNG!'); }, 'image/png');
    });
  }

  return { mountUpscale, mountRemoveBg, mountMeme, mountPhotoEditor, mountHtmlToImg, mountWatermarkImg };
})();
