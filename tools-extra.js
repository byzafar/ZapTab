window.UnmessExtra = (() => {
  'use strict';

  // ==================== DESIGN & COLOR ====================
  function mountColorPicker(root, { toast }) {
    root.innerHTML = `
      <div class="row-2">
        <div class="card">
          <h3>Pick Any Color</h3>
          <input id="cpIn" type="color" value="#4f46e5" style="width:100%;height:110px;border:none;border-radius:10px;cursor:pointer;" />
          <div class="field-group"><label>Or Enter HEX</label><input id="cpHex" type="text" value="#4F46E5" /></div>
        </div>
        <div class="card">
          <h3>Converted Values</h3>
          <div class="field-group" style="margin-top:0;"><label>RGB</label><input id="cpRgb" type="text" readonly /></div>
          <div class="field-group"><label>HSL</label><input id="cpHsl" type="text" readonly /></div>
          <div class="field-group"><label>CSS Variable</label><input id="cpCss" type="text" readonly /></div>
          <button id="cpCopy" class="btn btn-primary btn-sm" style="margin-top:12px;" type="button">📋 Copy HEX</button>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const update = (hex) => {
      if (!/^#[0-9a-f]{6}$/i.test(hex)) return;
      el('cpIn').value = hex;
      el('cpHex').value = hex.toUpperCase();
      const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
      el('cpRgb').value = `rgb(${r}, ${g}, ${b})`;
      const rn = r / 255, gn = g / 255, bn = b / 255;
      const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn), l = (max + min) / 2;
      let h = 0, s = 0;
      if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
        else if (max === gn) h = (bn - rn) / d + 2;
        else h = (rn - gn) / d + 4;
        h /= 6;
      }
      el('cpHsl').value = `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
      el('cpCss').value = `--brand-color: ${hex.toUpperCase()};`;
    };
    el('cpIn').addEventListener('input', () => update(el('cpIn').value));
    el('cpHex').addEventListener('input', () => update(el('cpHex').value.trim()));
    el('cpCopy').addEventListener('click', async () => { await navigator.clipboard.writeText(el('cpHex').value); toast('Copied HEX!'); });
    update('#4f46e5');
  }

  function mountGradient(root, { toast }) {
    root.innerHTML = `
      <div class="card">
        <div id="grPrev" style="height:150px;border-radius:12px;margin-bottom:16px;border:1px solid var(--border);"></div>
        <div class="row-2">
          <div class="field-group" style="margin-top:0;"><label>Color 1</label><input id="gr1" type="color" value="#4f46e5" style="height:40px;" /></div>
          <div class="field-group" style="margin-top:0;"><label>Color 2</label><input id="gr2" type="color" value="#e11d48" style="height:40px;" /></div>
        </div>
        <div class="field-group"><label>Angle: <strong id="grAngV">135°</strong></label><input id="grAng" type="range" min="0" max="360" value="135" /></div>
        <div class="field-group"><label>CSS Code</label><input id="grCss" class="mono" type="text" readonly /></div>
        <button id="grCopy" class="btn btn-primary btn-sm" style="margin-top:12px;" type="button">📋 Copy CSS</button>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const upd = () => {
      const css = `linear-gradient(${el('grAng').value}deg, ${el('gr1').value}, ${el('gr2').value})`;
      el('grPrev').style.background = css;
      el('grAngV').textContent = `${el('grAng').value}°`;
      el('grCss').value = `background: ${css};`;
    };
    ['gr1', 'gr2', 'grAng'].forEach((id) => el(id).addEventListener('input', upd));
    el('grCopy').addEventListener('click', async () => { await navigator.clipboard.writeText(el('grCss').value); toast('Copied CSS gradient!'); });
    upd();
  }

  function mountContrast(root) {
    root.innerHTML = `
      <div class="card">
        <div id="ctPrev" style="padding:26px;border-radius:12px;margin-bottom:14px;text-align:center;font-size:1.25rem;font-weight:700;border:1px solid var(--border);">Sample Heading Text — Check WCAG Readability</div>
        <div class="row-2">
          <div class="field-group" style="margin-top:0;"><label>Text Color</label><input id="ctFg" type="color" value="#13151a" style="height:40px;" /></div>
          <div class="field-group" style="margin-top:0;"><label>Background Color</label><input id="ctBg" type="color" value="#ffffff" style="height:40px;" /></div>
        </div>
        <div class="stats-bar" style="margin-top:14px;">
          <div class="stat-card"><span class="stat-label">Contrast Ratio</span><strong class="stat-value accent" id="ctRatio">—</strong></div>
          <div class="stat-card"><span class="stat-label">WCAG AA Normal</span><strong class="stat-value" id="ctAA">—</strong></div>
          <div class="stat-card"><span class="stat-label">WCAG AAA Normal</span><strong class="stat-value" id="ctAAA">—</strong></div>
          <div class="stat-card"><span class="stat-label">Large Text</span><strong class="stat-value" id="ctLg">—</strong></div>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const lum = (hex) => {
      const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
      return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    };
    const upd = () => {
      const fg = el('ctFg').value, bg = el('ctBg').value;
      el('ctPrev').style.color = fg;
      el('ctPrev').style.background = bg;
      const l1 = lum(fg), l2 = lum(bg);
      const r = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      el('ctRatio').textContent = `${r.toFixed(2)} : 1`;
      el('ctAA').textContent = r >= 4.5 ? '✅ PASS' : '❌ FAIL';
      el('ctAAA').textContent = r >= 7 ? '✅ PASS' : '❌ FAIL';
      el('ctLg').textContent = r >= 3 ? '✅ PASS' : '❌ FAIL';
    };
    el('ctFg').addEventListener('input', upd);
    el('ctBg').addEventListener('input', upd);
    upd();
  }

  // ==================== SECURITY & PRIVACY ====================
  function mountPassword(root, { toast }) {
    root.innerHTML = `
      <div class="card">
        <div style="display:flex;gap:8px;margin-bottom:14px;">
          <input id="pwOut" class="mono" type="text" readonly style="font-size:1.05rem;font-weight:700;" />
          <button id="pwCopy" class="btn btn-primary" type="button">📋 Copy</button>
          <button id="pwGen" class="btn btn-secondary" type="button">↻ New</button>
        </div>
        <div class="field-group"><label>Length: <strong id="pwLenV">18</strong></label><input id="pwLen" type="range" min="8" max="64" value="18" /></div>
        <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:12px;">
          <label><input type="checkbox" id="pwU" checked /> A-Z</label>
          <label><input type="checkbox" id="pwL" checked /> a-z</label>
          <label><input type="checkbox" id="pwN" checked /> 0-9</label>
          <label><input type="checkbox" id="pwS" checked /> Symbols</label>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const gen = () => {
      let chars = '';
      if (el('pwU').checked) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      if (el('pwL').checked) chars += 'abcdefghijklmnopqrstuvwxyz';
      if (el('pwN').checked) chars += '0123456789';
      if (el('pwS').checked) chars += '!@#$%^&*()-_=+[]{}';
      if (!chars) chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
      const len = +el('pwLen').value;
      el('pwLenV').textContent = String(len);
      const arr = new Uint32Array(len);
      crypto.getRandomValues(arr);
      el('pwOut').value = Array.from(arr, (x) => chars[x % chars.length]).join('');
    };
    ['pwLen', 'pwU', 'pwL', 'pwN', 'pwS'].forEach((id) => el(id).addEventListener('input', gen));
    el('pwGen').addEventListener('click', gen);
    el('pwCopy').addEventListener('click', async () => { await navigator.clipboard.writeText(el('pwOut').value); toast('Copied strong password!'); });
    gen();
  }

  function mountHash(root, { toast }) {
    root.innerHTML = `
      <div class="card">
        <h3>Generate Cryptographic Hashes (Web Crypto API)</h3>
        <textarea id="hsIn" class="mono" rows="5" placeholder="Type or paste any text to hash..."></textarea>
        <div class="field-group"><label>SHA-256</label><input id="hs256" class="mono" type="text" readonly /></div>
        <div class="field-group"><label>SHA-512</label><input id="hs512" class="mono" type="text" readonly /></div>
        <div class="field-group"><label>SHA-1</label><input id="hs1" class="mono" type="text" readonly /></div>
        <button id="hsCopy" class="btn btn-primary btn-sm" style="margin-top:12px;" type="button">📋 Copy SHA-256</button>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const digest = async (alg, str) => {
      const buf = await crypto.subtle.digest(alg, new TextEncoder().encode(str));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    };
    el('hsIn').addEventListener('input', async () => {
      const v = el('hsIn').value;
      el('hs256').value = await digest('SHA-256', v);
      el('hs512').value = await digest('SHA-512', v);
      el('hs1').value = await digest('SHA-1', v);
    });
    el('hsCopy').addEventListener('click', async () => { await navigator.clipboard.writeText(el('hs256').value); toast('Copied SHA-256!'); });
  }

  // ==================== BUSINESS & CALCULATORS ====================
  function mountInvoice(root) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>Invoice Details</h3>
            <div class="field-group" style="margin-top:0;"><label>Your Business / Name</label><input id="ivFrom" type="text" value="Acme Studio" /></div>
            <div class="field-group"><label>Bill To (Client)</label><input id="ivTo" type="text" value="Client Company Pvt Ltd" /></div>
            <div class="row-2">
              <div class="field-group"><label>Invoice #</label><input id="ivNo" type="text" value="INV-001" /></div>
              <div class="field-group"><label>Currency</label><select id="ivCur"><option value="₹">INR (₹)</option><option value="$">USD ($)</option><option value="€">EUR (€)</option></select></div>
            </div>
            <div class="field-group"><label>Tax / GST (%)</label><input id="ivTax" type="number" value="18" min="0" max="50" /></div>
            <div class="field-group"><label>Line Items (Name, Qty, Rate — 1 per line)</label><textarea id="ivItems" class="mono" rows="4">Consulting Service, 1, 25000\nAutomation Setup, 1, 15000</textarea></div>
            <button id="ivPrint" class="btn btn-primary btn-full" style="margin-top:12px;" type="button">🖨️ Print / Save Clean Invoice PDF</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card invoice-print-sheet" id="ivPreview" style="padding:28px;"></div>
        </section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const buildInvoiceHtml = () => {
      const cur = el('ivCur').value;
      const taxPct = +el('ivTax').value || 0;
      const rows = el('ivItems').value.split('\n').map((l) => l.split(',').map((x) => x.trim())).filter((r) => r[0]);
      let sub = 0;
      const trs = rows.map((r) => {
        const qty = +r[1] || 1, rate = +r[2] || 0, amt = qty * rate;
        sub += amt;
        return `<tr><td>${esc(r[0])}</td><td style="text-align:right;">${qty}</td><td style="text-align:right;">${esc(cur)}${rate.toLocaleString()}</td><td style="text-align:right;"><strong>${esc(cur)}${amt.toLocaleString()}</strong></td></tr>`;
      }).join('');
      const tax = sub * (taxPct / 100), total = sub + tax;
      return `
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px;border-bottom:2px solid #ebe5de;padding-bottom:16px;">
          <div><h2 style="margin:0 0 4px;font-size:1.5rem;">${esc(el('ivFrom').value)}</h2><span class="stat-label">INVOICE ${esc(el('ivNo').value)}</span></div>
          <div style="text-align:right;"><span class="stat-label">Date</span><br/><strong>${new Date().toISOString().slice(0, 10)}</strong></div>
        </div>
        <div style="margin-bottom:20px;"><span class="stat-label">Bill To</span><br/><strong>${esc(el('ivTo').value)}</strong></div>
        <table style="width:100%;border-collapse:collapse;"><thead><tr><th style="text-align:left;padding:10px;border-bottom:1px solid #d9cfc4;">Description</th><th style="text-align:right;padding:10px;border-bottom:1px solid #d9cfc4;">Qty</th><th style="text-align:right;padding:10px;border-bottom:1px solid #d9cfc4;">Rate</th><th style="text-align:right;padding:10px;border-bottom:1px solid #d9cfc4;">Amount</th></tr></thead><tbody>${trs}</tbody></table>
        <div style="margin-top:22px;text-align:right;font-size:0.95rem;line-height:1.8;">
          <div>Subtotal: ${esc(cur)}${sub.toLocaleString()}</div>
          <div>Tax (${taxPct}%): ${esc(cur)}${tax.toLocaleString()}</div>
          <div style="font-size:1.3rem;font-weight:800;margin-top:8px;padding-top:8px;border-top:2px solid #1b1624;">Total: ${esc(cur)}${total.toLocaleString()}</div>
        </div>`;
    };
    const render = () => { el('ivPreview').innerHTML = buildInvoiceHtml(); };
    ['ivFrom', 'ivTo', 'ivNo', 'ivCur', 'ivTax', 'ivItems'].forEach((id) => el(id).addEventListener('input', render));
    el('ivPrint').addEventListener('click', () => {
      const iframe = document.createElement('iframe');
      iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
      document.body.appendChild(iframe);
      const doc = iframe.contentWindow.document;
      doc.open();
      doc.write(`<!DOCTYPE html><html><head><title>Invoice ${esc(el('ivNo').value)}</title><style>body{font-family:system-ui,-apple-system,sans-serif;color:#1b1624;margin:36px;}table{width:100%;border-collapse:collapse;}td,th{padding:10px 8px;border-bottom:1px solid #e5e2d9;}.stat-label{font-size:12px;color:#5d556b;text-transform:uppercase;letter-spacing:0.04em;}@page{size:A4;margin:16mm;}</style></head><body>${buildInvoiceHtml()}</body></html>`);
      doc.close();
      iframe.contentWindow.focus();
      setTimeout(() => { iframe.contentWindow.print(); setTimeout(() => iframe.remove(), 1000); }, 150);
    });
    render();
  }

  function mountMarginCalc(root) {
    root.innerHTML = `
      <div class="card">
        <div class="row-2">
          <div class="field-group" style="margin-top:0;"><label>Cost Price</label><input id="mcCost" type="number" value="500" /></div>
          <div class="field-group" style="margin-top:0;"><label>Selling Price</label><input id="mcSell" type="number" value="850" /></div>
        </div>
        <div class="stats-bar" style="margin-top:16px;">
          <div class="stat-card"><span class="stat-label">Net Profit</span><strong class="stat-value accent" id="mcProf">—</strong></div>
          <div class="stat-card"><span class="stat-label">Profit Margin</span><strong class="stat-value" id="mcMarg">—</strong></div>
          <div class="stat-card"><span class="stat-label">Markup %</span><strong class="stat-value" id="mcMark">—</strong></div>
          <div class="stat-card"><span class="stat-label">ROI</span><strong class="stat-value" id="mcRoi">—</strong></div>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const upd = () => {
      const c = +el('mcCost').value || 0, s = +el('mcSell').value || 0, p = s - c;
      el('mcProf').textContent = p.toFixed(2);
      el('mcMarg').textContent = s ? `${((p / s) * 100).toFixed(1)}%` : '0%';
      el('mcMark').textContent = c ? `${((p / c) * 100).toFixed(1)}%` : '0%';
      el('mcRoi').textContent = c ? `${((p / c) * 100).toFixed(1)}%` : '0%';
    };
    el('mcCost').addEventListener('input', upd);
    el('mcSell').addEventListener('input', upd);
    upd();
  }

  function mountGstEmi(root) {
    root.innerHTML = `
      <div class="row-2">
        <div class="card">
          <h3>GST / Tax Calculator</h3>
          <div class="field-group" style="margin-top:0;"><label>Amount</label><input id="gAmt" type="number" value="10000" /></div>
          <div class="field-group"><label>GST Rate (%)</label><input id="gRate" type="number" value="18" /></div>
          <div id="gOut" style="margin-top:14px;font-size:0.9rem;"></div>
        </div>
        <div class="card">
          <h3>Loan / EMI Calculator</h3>
          <div class="field-group" style="margin-top:0;"><label>Loan Amount</label><input id="eP" type="number" value="500000" /></div>
          <div class="row-2">
            <div class="field-group"><label>Interest (% / yr)</label><input id="eR" type="number" value="9.5" step="0.1" /></div>
            <div class="field-group"><label>Tenure (Months)</label><input id="eN" type="number" value="60" /></div>
          </div>
          <div id="eOut" style="margin-top:14px;font-size:0.9rem;"></div>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const updG = () => {
      const a = +el('gAmt').value || 0, r = +el('gRate').value || 0, tax = a * (r / 100);
      el('gOut').innerHTML = `Tax Amount: <strong>${tax.toFixed(2)}</strong><br/>Total (Add GST): <strong style="color:var(--accent-text);">${(a + tax).toFixed(2)}</strong><br/>Base (Remove GST): <strong>${(a / (1 + r / 100)).toFixed(2)}</strong>`;
    };
    const updE = () => {
      const p = +el('eP').value || 0, r = (+el('eR').value || 0) / 1200, n = +el('eN').value || 1;
      const emi = r ? (p * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : p / n;
      el('eOut').innerHTML = `Monthly EMI: <strong style="color:var(--accent-text);font-size:1.1rem;">${emi.toFixed(0)}</strong><br/>Total Interest: <strong>${(emi * n - p).toFixed(0)}</strong><br/>Total Payable: <strong>${(emi * n).toFixed(0)}</strong>`;
    };
    ['gAmt', 'gRate'].forEach((id) => el(id).addEventListener('input', updG));
    ['eP', 'eR', 'eN'].forEach((id) => el(id).addEventListener('input', updE));
    updG(); updE();
  }

  return { mountColorPicker, mountGradient, mountContrast, mountPassword, mountHash, mountInvoice, mountMarginCalc, mountGstEmi };
})();
