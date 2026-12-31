window.UnmessTrending = (() => {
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

  // ==================== 1. EXACT-KB IMAGE COMPRESSOR (20KB / 50KB / 100KB) ====================
  function mountExactKb(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Select Photo / Signature</h3>
            <div id="kbDrop" class="drop-zone" tabindex="0"><input id="kbFile" type="file" accept="image/*" hidden /><div class="drop-icon">🎯</div><p class="drop-title" id="kbLbl">Drop JPG, PNG, or WebP</p></div>
          </section>
          <section class="card">
            <h3>2. Target File Size (KB)</h3>
            <div class="preset-chips" style="margin-bottom:10px;">
              <button class="preset-chip" data-kb="20" type="button">20 KB (Signature)</button>
              <button class="preset-chip" data-kb="50" type="button">50 KB (Exam Photo)</button>
              <button class="preset-chip" data-kb="100" type="button">100 KB (KYC / ID)</button>
              <button class="preset-chip" data-kb="200" type="button">200 KB (Portal)</button>
            </div>
            <div class="field-group" style="margin-top:0;"><label>Custom Max Size (KB)</label><input id="kbTarget" type="number" value="50" min="5" max="2000" /></div>
            <button id="kbRun" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>🎯 Compress to Exact KB</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;">
            <div id="kbMeta" class="stat-label" style="margin-bottom:10px;"></div>
            <img id="kbPrev" style="max-width:100%;max-height:380px;border-radius:8px;border:1px solid var(--border);display:none;" alt="Compressed preview" />
            <button id="kbDl" class="btn btn-primary hidden" style="margin-top:12px;" type="button">⬇ Download Compressed JPG</button>
            <div id="kbEmpty" class="empty-state"><div class="empty-icon">🎯</div><h3>Hit exact 20KB, 50KB, or 100KB limits for SSC, UPSC, NEET &amp; PAN forms</h3><p>Uses smart binary search to keep maximum sharpness under your KB ceiling.</p></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let srcFile = null, srcImg = null, outBlob = null, base = 'photo';

    async function compressToKb() {
      if (!srcImg) return;
      const targetBytes = Math.max(4096, (+el('kbTarget').value || 50) * 1024 * 0.96);
      let scale = 1.0, best = null;

      for (let pass = 0; pass < 5; pass++) {
        const w = Math.max(80, Math.round(srcImg.naturalWidth * scale));
        const h = Math.max(80, Math.round(srcImg.naturalHeight * scale));
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(srcImg, 0, 0, w, h);

        let lo = 0.08, hi = 0.95;
        for (let iter = 0; iter < 7; iter++) {
          const mid = (lo + hi) / 2;
          const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', mid));
          if (b.size <= targetBytes) { best = b; lo = mid; }
          else hi = mid;
        }
        if (best && best.size <= targetBytes) break;
        scale *= 0.72;
      }

      if (!best) {
        const c = document.createElement('canvas'); c.width = 200; c.height = 200;
        c.getContext('2d').drawImage(srcImg, 0, 0, 200, 200);
        best = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.5));
      }
      outBlob = best;
      el('kbPrev').src = URL.createObjectURL(best);
      el('kbPrev').style.display = 'block';
      el('kbEmpty').classList.add('hidden');
      el('kbDl').classList.remove('hidden');
      el('kbMeta').innerHTML = `Original: <strong>${(srcFile.size / 1024).toFixed(1)} KB</strong> → Output: <strong style="color:var(--ok-text);">${(best.size / 1024).toFixed(1)} KB</strong> (Target ≤ ${el('kbTarget').value} KB)`;
      toast(`Compressed cleanly to ${(best.size / 1024).toFixed(1)} KB!`);
    }

    root.querySelectorAll('[data-kb]').forEach((b) => b.addEventListener('click', () => { el('kbTarget').value = b.dataset.kb; if (srcImg) compressToKb(); }));
    bindDropZone(el('kbDrop'), el('kbFile'), async (fs) => {
      srcFile = fs[0]; srcImg = (await loadImg(srcFile)).img; base = srcFile.name.replace(/\.[^.]+$/, '');
      el('kbLbl').textContent = `✅ ${srcFile.name} (${(srcFile.size / 1024).toFixed(0)} KB)`;
      el('kbRun').disabled = false;
      compressToKb();
    });
    el('kbRun').addEventListener('click', compressToKb);
    el('kbDl').addEventListener('click', () => outBlob && window.UnmessCore.downloadBlob(outBlob, `${base}_${el('kbTarget').value}kb.jpg`, 'image/jpeg'));
  }

  // ==================== 2. PASSPORT SIZE PHOTO MAKER + A4 PRINT SHEET ====================
  function mountPassportPhoto(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. Upload Portrait</h3>
            <div id="ppDrop" class="drop-zone" tabindex="0"><input id="ppFile" type="file" accept="image/*" hidden /><div class="drop-icon">🪪</div><p class="drop-title" id="ppLbl">Drop front-facing photo</p></div>
          </section>
          <section class="card">
            <h3>2. Photo &amp; Sheet Size</h3>
            <div class="field-group" style="margin-top:0;"><label>Standard Size</label>
              <select id="ppSize">
                <option value="35x45">India Passport / Visa (35 × 45 mm)</option>
                <option value="25x35">PAN Card Photo (25 × 35 mm)</option>
                <option value="51x51">US / OCI Visa (2 × 2 inch)</option>
              </select>
            </div>
            <div class="field-group"><label>Output Layout</label>
              <select id="ppSheet">
                <option value="single">Single Photo (300 DPI JPG)</option>
                <option value="4x6">4×6 Inch Print Sheet (6–8 Copies)</option>
                <option value="a4">A4 Print Sheet (Multiple Copies)</option>
              </select>
            </div>
            <button id="ppDl" class="btn btn-primary btn-full" style="margin-top:12px;" type="button" disabled>⬇ Download JPG</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;">
            <canvas id="ppCanvas" style="max-width:100%;max-height:440px;border-radius:8px;border:1px solid var(--border);display:none;"></canvas>
            <div id="ppEmpty" class="empty-state"><div class="empty-icon">🪪</div><h3>Create official passport photos &amp; printable cut sheets at home</h3></div>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let srcImg = null;
    const DIMS = { '35x45': [413, 531], '25x35': [295, 413], '51x51': [600, 600] };

    function draw() {
      if (!srcImg) return;
      const [pw, ph] = DIMS[el('ppSize').value];
      const layout = el('ppSheet').value;
      const single = document.createElement('canvas'); single.width = pw; single.height = ph;
      const sCtx = single.getContext('2d');
      sCtx.fillStyle = '#ffffff'; sCtx.fillRect(0, 0, pw, ph);
      const scale = Math.max(pw / srcImg.naturalWidth, ph / srcImg.naturalHeight);
      const dw = srcImg.naturalWidth * scale, dh = srcImg.naturalHeight * scale;
      sCtx.drawImage(srcImg, (pw - dw) / 2, (ph - dh) / 3, dw, dh);

      const c = el('ppCanvas'), ctx = c.getContext('2d');
      if (layout === 'single') {
        c.width = pw; c.height = ph;
        ctx.drawImage(single, 0, 0);
      } else {
        const sw = layout === '4x6' ? 1800 : 2480, sh = layout === '4x6' ? 1200 : 3508;
        c.width = sw; c.height = sh;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, sw, sh);
        const gap = 28;
        const cols = Math.floor((sw - gap) / (pw + gap));
        const rows = Math.floor((sh - gap) / (ph + gap));
        const startX = (sw - (cols * pw + (cols - 1) * gap)) / 2;
        const startY = (sh - (rows * ph + (rows - 1) * gap)) / 2;
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
        for (let r = 0; r < rows; r++) {
          for (let col = 0; col < cols; col++) {
            const x = startX + col * (pw + gap), y = startY + r * (ph + gap);
            ctx.drawImage(single, x, y);
            ctx.strokeRect(x, y, pw, ph);
          }
        }
      }
      c.style.display = 'block'; el('ppEmpty').classList.add('hidden');
    }

    bindDropZone(el('ppDrop'), el('ppFile'), async (fs) => { srcImg = (await loadImg(fs[0])).img; el('ppLbl').textContent = `✅ ${fs[0].name}`; el('ppDl').disabled = false; draw(); });
    el('ppSize').addEventListener('change', draw);
    el('ppSheet').addEventListener('change', draw);
    el('ppDl').addEventListener('click', () => { el('ppCanvas').toBlob((b) => { window.UnmessCore.downloadBlob(b, `passport_${el('ppSize').value}_${el('ppSheet').value}.jpg`, 'image/jpeg'); toast('Downloaded passport photo!'); }, 'image/jpeg', 0.94); });
  }

  // ==================== 3. ID CARD / AADHAAR FRONT-BACK MERGER ====================
  function mountIdMerger(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="row-2" style="margin-bottom:14px;">
        <div class="card"><h3>Front Side of ID</h3><div id="idDropA" class="drop-zone compact" tabindex="0"><input id="idFileA" type="file" accept="image/*" hidden /><p class="drop-title" id="idLblA">🪪 Drop Front Side</p></div></div>
        <div class="card"><h3>Back Side of ID</h3><div id="idDropB" class="drop-zone compact" tabindex="0"><input id="idFileB" type="file" accept="image/*" hidden /><p class="drop-title" id="idLblB">🪪 Drop Back Side</p></div></div>
      </div>
      <div class="card" style="text-align:center;">
        <div class="preview-toolbar" style="margin-bottom:12px;">
          <select id="idLayout" style="width:220px;"><option value="stack">Stacked on A4 Page (Print Ready)</option><option value="side">Side-by-Side on A4 Page</option></select>
          <button id="idDl" class="btn btn-primary btn-sm" type="button" disabled>⬇ Download Printable JPG</button>
        </div>
        <canvas id="idCanvas" style="max-width:100%;max-height:420px;border-radius:8px;border:1px solid var(--border);display:none;"></canvas>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let imgA = null, imgB = null;
    function draw() {
      if (!imgA || !imgB) return;
      const c = el('idCanvas'), ctx = c.getContext('2d');
      c.width = 1240; c.height = 1754; // A4 @ 150 DPI
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
      const cw = 520, ch = 330;
      const drawFit = (img, x, y, w, h) => {
        const s = Math.min(w / img.naturalWidth, h / img.naturalHeight);
        const dw = img.naturalWidth * s, dh = img.naturalHeight * s;
        ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
        ctx.strokeStyle = '#cbd5e1'; ctx.strokeRect(x, y, w, h);
      };
      if (el('idLayout').value === 'stack') {
        drawFit(imgA, (c.width - cw) / 2, 160, cw, ch);
        drawFit(imgB, (c.width - cw) / 2, 560, cw, ch);
      } else {
        drawFit(imgA, 80, 220, cw, ch);
        drawFit(imgB, 640, 220, cw, ch);
      }
      c.style.display = 'inline-block'; el('idDl').disabled = false;
    }
    bindDropZone(el('idDropA'), el('idFileA'), async (fs) => { imgA = (await loadImg(fs[0])).img; el('idLblA').textContent = `✅ ${fs[0].name}`; draw(); });
    bindDropZone(el('idDropB'), el('idFileB'), async (fs) => { imgB = (await loadImg(fs[0])).img; el('idLblB').textContent = `✅ ${fs[0].name}`; draw(); });
    el('idLayout').addEventListener('change', draw);
    el('idDl').addEventListener('click', () => { el('idCanvas').toBlob((b) => { window.UnmessCore.downloadBlob(b, 'id_front_back_a4.jpg', 'image/jpeg'); toast('Downloaded printable ID page!'); }, 'image/jpeg', 0.94); });
  }

  // ==================== 4. SIP & STEP-UP SIP CALCULATOR ====================
  function mountSip(root) {
    root.innerHTML = `
      <div class="card">
        <div class="row-2">
          <div class="field-group" style="margin-top:0;"><label>Monthly SIP (₹)</label><input id="sipM" type="number" value="10000" min="100" /></div>
          <div class="field-group" style="margin-top:0;"><label>Expected Return (% p.a.)</label><input id="sipR" type="number" value="12" step="0.5" /></div>
          <div class="field-group"><label>Time Period (Years)</label><input id="sipY" type="number" value="10" min="1" max="45" /></div>
          <div class="field-group"><label>Annual Step-Up (%)</label><input id="sipS" type="number" value="10" min="0" max="50" /></div>
        </div>
        <div class="stats-bar" style="margin-top:18px;">
          <div class="stat-card"><span class="stat-label">Total Invested</span><strong class="stat-value" id="sipInv">—</strong></div>
          <div class="stat-card"><span class="stat-label">Est. Returns</span><strong class="stat-value" style="color:var(--ok-text);" id="sipRet">—</strong></div>
          <div class="stat-card"><span class="stat-label">Total Value</span><strong class="stat-value accent" id="sipTot">—</strong></div>
          <div class="stat-card"><span class="stat-label">Wealth Gain</span><strong class="stat-value" id="sipX">—</strong></div>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const fmt = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
    const calc = () => {
      let m = +el('sipM').value || 0, r = (+el('sipR').value || 0) / 1200, y = +el('sipY').value || 1, step = (+el('sipS').value || 0) / 100;
      let val = 0, inv = 0;
      for (let yr = 0; yr < y; yr++) {
        for (let mo = 0; mo < 12; mo++) {
          inv += m;
          val = (val + m) * (1 + r);
        }
        m *= (1 + step);
      }
      el('sipInv').textContent = fmt(inv);
      el('sipRet').textContent = fmt(val - inv);
      el('sipTot').textContent = fmt(val);
      el('sipX').textContent = inv ? `${(val / inv).toFixed(2)}×` : '—';
    };
    ['sipM', 'sipR', 'sipY', 'sipS'].forEach((id) => el(id).addEventListener('input', calc));
    calc();
  }

  // ==================== 5. FD / PPF / COMPOUND INTEREST & CAGR ====================
  function mountCompound(root) {
    root.innerHTML = `
      <div class="card">
        <div class="row-2">
          <div class="field-group" style="margin-top:0;"><label>Principal / Lumpsum Amount</label><input id="ciP" type="number" value="100000" /></div>
          <div class="field-group" style="margin-top:0;"><label>Annual Interest Rate (%)</label><input id="ciR" type="number" value="7.5" step="0.1" /></div>
          <div class="field-group"><label>Years</label><input id="ciT" type="number" value="5" min="1" max="50" /></div>
          <div class="field-group"><label>Compounding</label><select id="ciN"><option value="4">Quarterly (FD Standard)</option><option value="1">Yearly (PPF Standard)</option><option value="12">Monthly</option></select></div>
        </div>
        <div class="stats-bar" style="margin-top:18px;">
          <div class="stat-card"><span class="stat-label">Principal</span><strong class="stat-value" id="ciOutP">—</strong></div>
          <div class="stat-card"><span class="stat-label">Interest Earned</span><strong class="stat-value" style="color:var(--ok-text);" id="ciOutI">—</strong></div>
          <div class="stat-card"><span class="stat-label">Maturity Amount</span><strong class="stat-value accent" id="ciOutM">—</strong></div>
          <div class="stat-card"><span class="stat-label">Effective Yield</span><strong class="stat-value" id="ciOutE">—</strong></div>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const fmt = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
    const calc = () => {
      const p = +el('ciP').value || 0, r = (+el('ciR').value || 0) / 100, t = +el('ciT').value || 1, n = +el('ciN').value || 4;
      const a = p * Math.pow(1 + r / n, n * t);
      el('ciOutP').textContent = fmt(p);
      el('ciOutI').textContent = fmt(a - p);
      el('ciOutM').textContent = fmt(a);
      el('ciOutE').textContent = `${((Math.pow(1 + r / n, n) - 1) * 100).toFixed(2)}%`;
    };
    ['ciP', 'ciR', 'ciT', 'ciN'].forEach((id) => el(id).addEventListener('input', calc));
    calc();
  }

  // ==================== 6. CTC TO IN-HAND SALARY CALCULATOR (INDIA) ====================
  function mountSalary(root) {
    root.innerHTML = `
      <div class="card">
        <div class="row-2">
          <div class="field-group" style="margin-top:0;"><label>Annual CTC (₹)</label><input id="slCtc" type="number" value="1200000" step="50000" /></div>
          <div class="field-group" style="margin-top:0;"><label>Annual Bonus / Variable (₹)</label><input id="slBon" type="number" value="0" /></div>
          <div class="field-group"><label>Monthly Employee PF (₹)</label><input id="slPf" type="number" value="1800" /></div>
          <div class="field-group"><label>Professional Tax (₹ / mo)</label><input id="slPt" type="number" value="200" /></div>
        </div>
        <div class="stats-bar" style="margin-top:18px;">
          <div class="stat-card"><span class="stat-label">Monthly In-Hand</span><strong class="stat-value accent" id="slMo">—</strong></div>
          <div class="stat-card"><span class="stat-label">Annual Take-Home</span><strong class="stat-value" id="slYr">—</strong></div>
          <div class="stat-card"><span class="stat-label">Est. Income Tax / yr</span><strong class="stat-value warn" id="slTax">—</strong></div>
          <div class="stat-card"><span class="stat-label">Annual PF + PT</span><strong class="stat-value" id="slDed">—</strong></div>
        </div>
        <p class="stat-label" style="margin-top:12px;">Estimate based on India New Tax Regime (₹75,000 standard deduction &amp; ₹12L rebate threshold).</p>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const fmt = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
    const calc = () => {
      const ctc = +el('slCtc').value || 0, bon = +el('slBon').value || 0, pf = (+el('slPf').value || 0) * 12, pt = (+el('slPt').value || 0) * 12;
      const taxable = Math.max(0, ctc - 75000);
      let tax = 0;
      if (taxable > 1200000) {
        const slabs = [[400000, 0], [400000, 0.05], [400000, 0.1], [400000, 0.15], [400000, 0.2], [400000, 0.25], [Infinity, 0.3]];
        let rem = taxable;
        for (const [lim, rate] of slabs) { const amt = Math.min(rem, lim); tax += amt * rate; rem -= amt; if (rem <= 0) break; }
        tax *= 1.04; // 4% cess
      }
      const inHandYr = Math.max(0, ctc - bon - pf * 2 - pt - tax);
      el('slMo').textContent = fmt(inHandYr / 12);
      el('slYr').textContent = fmt(inHandYr);
      el('slTax').textContent = fmt(tax);
      el('slDed').textContent = fmt(pf + pt);
    };
    ['slCtc', 'slBon', 'slPf', 'slPt'].forEach((id) => el(id).addEventListener('input', calc));
    calc();
  }

  // ==================== 7. AGE & DATE DIFFERENCE CALCULATOR ====================
  function mountAgeCalc(root) {
    root.innerHTML = `
      <div class="card">
        <div class="row-2">
          <div class="field-group" style="margin-top:0;"><label>Date of Birth / Start Date</label><input id="agDob" type="date" value="1998-06-15" /></div>
          <div class="field-group" style="margin-top:0;"><label>Calculate Age / Diff As Of</label><input id="agAs" type="date" /></div>
        </div>
        <div class="stats-bar" style="margin-top:18px;">
          <div class="stat-card"><span class="stat-label">Exact Age</span><strong class="stat-value accent" id="agExact">—</strong></div>
          <div class="stat-card"><span class="stat-label">Total Months</span><strong class="stat-value" id="agMo">—</strong></div>
          <div class="stat-card"><span class="stat-label">Total Days</span><strong class="stat-value" id="agDays">—</strong></div>
          <div class="stat-card"><span class="stat-label">Next Birthday</span><strong class="stat-value" id="agNext">—</strong></div>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    el('agAs').value = new Date().toISOString().slice(0, 10);
    const calc = () => {
      const d1 = new Date(el('agDob').value), d2 = new Date(el('agAs').value);
      if (Number.isNaN(d1) || Number.isNaN(d2) || d2 < d1) return;
      let y = d2.getFullYear() - d1.getFullYear(), m = d2.getMonth() - d1.getMonth(), d = d2.getDate() - d1.getDate();
      if (d < 0) { m--; d += new Date(d2.getFullYear(), d2.getMonth(), 0).getDate(); }
      if (m < 0) { y--; m += 12; }
      const totalDays = Math.floor((d2 - d1) / 86400000);
      const nextB = new Date(d2.getFullYear(), d1.getMonth(), d1.getDate());
      if (nextB < d2) nextB.setFullYear(nextB.getFullYear() + 1);
      const until = Math.ceil((nextB - d2) / 86400000);
      el('agExact').textContent = `${y}y ${m}m ${d}d`;
      el('agMo').textContent = `${y * 12 + m} mos`;
      el('agDays').textContent = totalDays.toLocaleString();
      el('agNext').textContent = until === 0 ? '🎉 Today!' : `${until} days`;
    };
    el('agDob').addEventListener('input', calc);
    el('agAs').addEventListener('input', calc);
    calc();
  }

  // ==================== 8. BMI & DAILY CALORIE (BMR) CALCULATOR ====================
  function mountBmi(root) {
    root.innerHTML = `
      <div class="card">
        <div class="row-2">
          <div class="field-group" style="margin-top:0;"><label>Weight (kg)</label><input id="bmW" type="number" value="70" /></div>
          <div class="field-group" style="margin-top:0;"><label>Height (cm)</label><input id="bmH" type="number" value="172" /></div>
          <div class="field-group"><label>Age (years)</label><input id="bmA" type="number" value="27" /></div>
          <div class="field-group"><label>Gender</label><select id="bmG"><option value="m">Male</option><option value="f">Female</option></select></div>
        </div>
        <div class="stats-bar" style="margin-top:18px;">
          <div class="stat-card"><span class="stat-label">BMI Score</span><strong class="stat-value accent" id="bmVal">—</strong></div>
          <div class="stat-card"><span class="stat-label">Category</span><strong class="stat-value" id="bmCat">—</strong></div>
          <div class="stat-card"><span class="stat-label">BMR (Resting)</span><strong class="stat-value" id="bmBmr">—</strong></div>
          <div class="stat-card"><span class="stat-label">Daily Maintain</span><strong class="stat-value" id="bmTdee">—</strong></div>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const calc = () => {
      const w = +el('bmW').value || 0, h = +el('bmH').value || 1, a = +el('bmA').value || 25, m = el('bmG').value === 'm';
      const bmi = w / ((h / 100) ** 2);
      const cat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal ✅' : bmi < 30 ? 'Overweight' : 'Obese';
      const bmr = 10 * w + 6.25 * h - 5 * a + (m ? 5 : -161);
      el('bmVal').textContent = bmi.toFixed(1);
      el('bmCat').textContent = cat;
      el('bmBmr').textContent = `${Math.round(bmr)} kcal`;
      el('bmTdee').textContent = `${Math.round(bmr * 1.45)} kcal`;
    };
    ['bmW', 'bmH', 'bmA', 'bmG'].forEach((id) => el(id).addEventListener('input', calc));
    calc();
  }

  // ==================== 9. PERCENTAGE & DISCOUNT CALCULATOR ====================
  function mountPercentage(root) {
    root.innerHTML = `
      <div class="row-2">
        <div class="card">
          <h3>Percentage Calculator</h3>
          <div class="row-2">
            <div class="field-group" style="margin-top:0;"><label>What is (%)</label><input id="pcP" type="number" value="18" /></div>
            <div class="field-group" style="margin-top:0;"><label>of Number</label><input id="pcN" type="number" value="2500" /></div>
          </div>
          <div id="pcOut" style="margin-top:14px;font-size:1.15rem;font-weight:800;color:var(--accent-text);"></div>
        </div>
        <div class="card">
          <h3>Shopping Discount Calculator</h3>
          <div class="row-2">
            <div class="field-group" style="margin-top:0;"><label>Original Price</label><input id="dcP" type="number" value="1999" /></div>
            <div class="field-group" style="margin-top:0;"><label>Discount (%)</label><input id="dcD" type="number" value="25" /></div>
          </div>
          <div id="dcOut" style="margin-top:14px;font-size:0.95rem;"></div>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const u1 = () => { const p = +el('pcP').value || 0, n = +el('pcN').value || 0; el('pcOut').textContent = `= ${((p / 100) * n).toFixed(2)}`; };
    const u2 = () => {
      const p = +el('dcP').value || 0, d = +el('dcD').value || 0, save = p * (d / 100);
      el('dcOut').innerHTML = `You Save: <strong style="color:var(--ok-text);">${save.toFixed(2)}</strong><br/>Final Price: <strong style="font-size:1.15rem;color:var(--accent-text);">${(p - save).toFixed(2)}</strong>`;
    };
    ['pcP', 'pcN'].forEach((id) => el(id).addEventListener('input', u1));
    ['dcP', 'dcD'].forEach((id) => el(id).addEventListener('input', u2));
    u1(); u2();
  }

  // ==================== 10. QR CODE GENERATOR (URL / UPI / WI-FI / TEXT) ====================
  function mountQrGen(root, { toast }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>QR Code Content</h3>
            <div class="field-group" style="margin-top:0;"><label>Type</label>
              <select id="qrType"><option value="text">URL / Plain Text</option><option value="upi">UPI Payment QR (India)</option><option value="wifi">Wi-Fi Login QR</option></select>
            </div>
            <div id="qrFields"></div>
            <button id="qrDl" class="btn btn-primary btn-full" style="margin-top:14px;" type="button">⬇ Download QR PNG</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card" style="align-items:center;justify-content:center;">
            <div id="qrBox" style="background:#fff;padding:20px;border-radius:12px;border:1px solid var(--border);"></div>
            <p class="stat-label" style="margin-top:10px;">Scan with any camera or UPI app — generated 100% locally.</p>
          </div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);

    function renderFields() {
      const t = el('qrType').value;
      if (t === 'upi') {
        el('qrFields').innerHTML = `<div class="field-group"><label>UPI ID</label><input id="qUpi" type="text" value="name@upi" /></div><div class="field-group"><label>Payee Name</label><input id="qName" type="text" value="UnmessKit" /></div><div class="field-group"><label>Amount (Optional ₹)</label><input id="qAmt" type="number" placeholder="500" /></div>`;
      } else if (t === 'wifi') {
        el('qrFields').innerHTML = `<div class="field-group"><label>Wi-Fi Name (SSID)</label><input id="qSsid" type="text" value="MyWiFi" /></div><div class="field-group"><label>Password</label><input id="qPass" type="text" value="secret123" /></div>`;
      } else {
        el('qrFields').innerHTML = `<div class="field-group"><label>Link or Text</label><textarea id="qTxt" rows="4">https://byzafar.github.io/unmesskit/</textarea></div>`;
      }
      el('qrFields').querySelectorAll('input,textarea').forEach((inp) => inp.addEventListener('input', drawQr));
      drawQr();
    }

    function getPayload() {
      const t = el('qrType').value;
      if (t === 'upi') {
        const pa = encodeURIComponent(el('qUpi').value.trim());
        const pn = encodeURIComponent(el('qName').value.trim());
        const am = el('qAmt').value ? `&am=${encodeURIComponent(el('qAmt').value)}` : '';
        return `upi://pay?pa=${pa}&pn=${pn}${am}&cu=INR`;
      }
      if (t === 'wifi') return `WIFI:T:WPA;S:${el('qSsid').value};P:${el('qPass').value};;`;
      return el('qTxt').value || 'https://byzafar.github.io/unmesskit/';
    }

    function drawQr() {
      const box = el('qrBox');
      box.innerHTML = '';
      if (typeof QRCode === 'undefined') { box.textContent = 'QR engine loading...'; return; }
      new QRCode(box, { text: getPayload(), width: 240, height: 240, colorDark: '#111827', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
    }

    el('qrType').addEventListener('change', renderFields);
    el('qrDl').addEventListener('click', () => {
      const canvas = el('qrBox').querySelector('canvas');
      if (!canvas) return toast('QR still generating.');
      canvas.toBlob((b) => { window.UnmessCore.downloadBlob(b, 'unmesskit_qrcode.png', 'image/png'); toast('Downloaded QR PNG!'); }, 'image/png');
    });
    renderFields();
  }

  // ==================== 11. ALL-IN-ONE UNIT CONVERTER ====================
  function mountUnitConv(root) {
    root.innerHTML = `
      <div class="card">
        <div class="field-group" style="margin-top:0;max-width:320px;"><label>Category</label>
          <select id="ucCat">
            <option value="len">Length (m, km, ft, in, cm, mm)</option>
            <option value="wt">Weight / Mass (kg, g, lb, oz, tonne)</option>
            <option value="press">Pressure — Plant/Field (bar, psi, kPa, MPa, atm)</option>
            <option value="area">Area — Civil/Land (sq.m, sq.ft, acre, hectare)</option>
            <option value="tmp">Temperature (°C, °F, K)</option>
            <option value="data">Data Storage (KB, MB, GB, TB)</option>
          </select>
        </div>
        <div class="row-2" style="margin-top:12px;">
          <div class="field-group" style="margin-top:0;"><label>Value</label><input id="ucVal" type="number" value="1" /><select id="ucFrom" style="margin-top:6px;"></select></div>
          <div class="field-group" style="margin-top:0;"><label>Converted Result</label><input id="ucOut" type="text" readonly style="font-weight:700;color:var(--accent-text);" /><select id="ucTo" style="margin-top:6px;"></select></div>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const UNITS = {
      len: { m: 1, km: 1000, cm: 0.01, mm: 0.001, ft: 0.3048, in: 0.0254, mi: 1609.344 },
      wt: { kg: 1, g: 0.001, mg: 0.000001, tonne: 1000, lb: 0.453592, oz: 0.0283495 },
      press: { bar: 100000, psi: 6894.757, kPa: 1000, MPa: 1000000, atm: 101325, Pa: 1 },
      area: { 'sq.m': 1, 'sq.ft': 0.092903, 'sq.yd': 0.836127, acre: 4046.856, hectare: 10000 },
      data: { KB: 1, MB: 1024, GB: 1048576, TB: 1073741824, Bytes: 1 / 1024 },
      tmp: { Celsius: 1, Fahrenheit: 2, Kelvin: 3 }
    };
    function populate() {
      const keys = Object.keys(UNITS[el('ucCat').value]);
      el('ucFrom').innerHTML = keys.map((k) => `<option value="${k}">${k}</option>`).join('');
      el('ucTo').innerHTML = keys.map((k) => `<option value="${k}">${k}</option>`).join('');
      if (keys.length > 1) el('ucTo').selectedIndex = 1;
      calc();
    }
    function calc() {
      const cat = el('ucCat').value, v = +el('ucVal').value || 0, f = el('ucFrom').value, t = el('ucTo').value;
      let res = v;
      if (cat === 'tmp') {
        let c = f === 'Celsius' ? v : f === 'Fahrenheit' ? (v - 32) * (5 / 9) : v - 273.15;
        res = t === 'Celsius' ? c : t === 'Fahrenheit' ? c * (9 / 5) + 32 : c + 273.15;
      } else {
        res = (v * UNITS[cat][f]) / UNITS[cat][t];
      }
      el('ucOut').value = `${Number(res.toFixed(6))} ${t}`;
    }
    el('ucCat').addEventListener('change', populate);
    ['ucVal', 'ucFrom', 'ucTo'].forEach((id) => el(id).addEventListener('input', calc));
    populate();
  }

  // ==================== 12. WHATSAPP CLICK-TO-CHAT LINK GENERATOR ====================
  function mountWhatsappLink(root, { toast }) {
    root.innerHTML = `
      <div class="card">
        <div class="row-2">
          <div class="field-group" style="margin-top:0;"><label>Phone Number (with Country Code, no +)</label><input id="waNum" type="text" value="919876543210" placeholder="e.g. 919876543210" /></div>
          <div class="field-group" style="margin-top:0;"><label>Pre-filled Message (Optional)</label><input id="waMsg" type="text" value="Hi! I saw your link and wanted to connect." /></div>
        </div>
        <div class="field-group" style="margin-top:14px;"><label>Generated WhatsApp Link</label><input id="waOut" class="mono" type="text" readonly /></div>
        <div style="display:flex;gap:8px;margin-top:12px;">
          <button id="waCopy" class="btn btn-primary btn-sm" type="button">📋 Copy Link</button>
          <a id="waOpen" class="btn btn-secondary btn-sm" href="#" target="_blank" rel="noopener noreferrer">↗ Test in WhatsApp</a>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const upd = () => {
      const num = el('waNum').value.replace(/\D/g, '');
      const msg = el('waMsg').value.trim();
      const url = `https://wa.me/${num}${msg ? `?text=${encodeURIComponent(msg)}` : ''}`;
      el('waOut').value = url;
      el('waOpen').href = url;
    };
    el('waNum').addEventListener('input', upd);
    el('waMsg').addEventListener('input', upd);
    el('waCopy').addEventListener('click', async () => { await navigator.clipboard.writeText(el('waOut').value); toast('Copied WhatsApp link!'); });
    upd();
  }

  // ==================== 13. TYPING SPEED TEST (WPM) ====================
  function mountTypingTest(root) {
    const SAMPLES = [
      'The quickest way to build real momentum is to ship small useful tools every week and listen carefully to how people actually use them.',
      'Good software feels calm and invisible. When a tool runs locally inside your browser without logins or popups, work finishes in half the time.',
      'Practice accuracy before raw speed. Consistent rhythm across common English words naturally lifts your typing pace past seventy words per minute.'
    ];
    root.innerHTML = `
      <div class="stats-bar" style="margin-bottom:14px;">
        <div class="stat-card"><span class="stat-label">Speed</span><strong class="stat-value accent" id="tyWpm">0 WPM</strong></div>
        <div class="stat-card"><span class="stat-label">Accuracy</span><strong class="stat-value" id="tyAcc">100%</strong></div>
        <div class="stat-card"><span class="stat-label">Time Left</span><strong class="stat-value" id="tyTime">60s</strong></div>
        <div class="stat-card"><span class="stat-label">Characters</span><strong class="stat-value" id="tyCh">0</strong></div>
      </div>
      <div class="card">
        <div id="tyPrompt" style="font-size:1.05rem;line-height:1.7;padding:14px;background:var(--surface-subtle);border-radius:10px;margin-bottom:12px;"></div>
        <textarea id="tyIn" rows="4" placeholder="Start typing the paragraph above to begin the 60-second test..."></textarea>
        <button id="tyReset" class="btn btn-secondary btn-sm" style="margin-top:10px;" type="button">↻ New Paragraph &amp; Reset</button>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let target = '', startTime = null, timer = null, idx = 0;

    function reset() {
      clearInterval(timer); startTime = null;
      target = SAMPLES[idx++ % SAMPLES.length];
      el('tyPrompt').textContent = target;
      el('tyIn').value = ''; el('tyIn').disabled = false;
      el('tyWpm').textContent = '0 WPM'; el('tyAcc').textContent = '100%'; el('tyTime').textContent = '60s'; el('tyCh').textContent = '0';
    }

    el('tyIn').addEventListener('input', () => {
      if (!startTime) {
        startTime = Date.now();
        timer = setInterval(() => {
          const left = Math.max(0, 60 - Math.floor((Date.now() - startTime) / 1000));
          el('tyTime').textContent = `${left}s`;
          if (left <= 0) { clearInterval(timer); el('tyIn').disabled = true; }
        }, 500);
      }
      const typed = el('tyIn').value;
      const mins = Math.max(1 / 60, (Date.now() - startTime) / 60000);
      let correct = 0;
      for (let i = 0; i < typed.length; i++) if (typed[i] === target[i]) correct++;
      el('tyWpm').textContent = `${Math.round((correct / 5) / mins)} WPM`;
      el('tyAcc').textContent = typed.length ? `${Math.round((correct / typed.length) * 100)}%` : '100%';
      el('tyCh').textContent = String(typed.length);
      if (typed === target) { clearInterval(timer); el('tyIn').disabled = true; }
    });
    el('tyReset').addEventListener('click', reset);
    reset();
  }

  // ==================== 14. POMODORO FOCUS TIMER ====================
  function mountPomodoro(root, { toast }) {
    root.innerHTML = `
      <div class="card" style="text-align:center;max-width:520px;margin:0 auto;padding:32px;">
        <div class="tabs" style="margin-bottom:18px;">
          <button class="tab active" data-min="25" type="button">Focus (25m)</button>
          <button class="tab" data-min="5" type="button">Short Break (5m)</button>
          <button class="tab" data-min="15" type="button">Long Break (15m)</button>
        </div>
        <div id="pmDisp" class="mono" style="font-size:4rem;font-weight:800;letter-spacing:-0.04em;margin:14px 0;">25:00</div>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button id="pmStart" class="btn btn-primary" type="button">▶ Start</button>
          <button id="pmPause" class="btn btn-secondary" type="button">⏸ Pause</button>
          <button id="pmReset" class="btn btn-secondary" type="button">↺ Reset</button>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let totalSec = 25 * 60, rem = totalSec, intv = null;
    const show = () => { el('pmDisp').textContent = `${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(rem % 60).padStart(2, '0')}`; };
    root.querySelectorAll('[data-min]').forEach((b) => b.addEventListener('click', () => {
      clearInterval(intv); intv = null;
      root.querySelectorAll('[data-min]').forEach((x) => x.classList.toggle('active', x === b));
      totalSec = +b.dataset.min * 60; rem = totalSec; show();
    }));
    el('pmStart').addEventListener('click', () => {
      if (intv) return;
      intv = setInterval(() => {
        rem--; show();
        if (rem <= 0) { clearInterval(intv); intv = null; toast('⏰ Pomodoro session complete!'); }
      }, 1000);
    });
    el('pmPause').addEventListener('click', () => { clearInterval(intv); intv = null; });
    el('pmReset').addEventListener('click', () => { clearInterval(intv); intv = null; rem = totalSec; show(); });
  }

  return {
    mountExactKb, mountPassportPhoto, mountIdMerger, mountSip, mountCompound, mountSalary,
    mountAgeCalc, mountBmi, mountPercentage, mountQrGen, mountUnitConv, mountWhatsappLink,
    mountTypingTest, mountPomodoro
  };
})();
