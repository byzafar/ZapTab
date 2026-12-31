window.UnmessDataAll = (() => {
  'use strict';

  const SAMPLE_CSV = `id,name,department,city,salary,score
1,Aarav Sharma,Engineering,Bengaluru,95000,92
2,Priya Nair,Product,Mumbai,88000,89
3,Rohan Verma,Engineering,Delhi,95000,95
4,Ananya Iyer,Design,Chennai,78000,84
5,Aarav Sharma,Engineering,Bengaluru,95000,92
6,Kabir Mehta,Sales,Pune,,76
7,Meera Joshi,Marketing,Hyderabad,72000,81
8,Vikram Rao,Engineering,Bengaluru,145000,98`;

  const SAMPLE_JSON = `{
  "store": {
    "name": "UnmessKit Books",
    "open": true,
    "book": [
      { "title": "Clean Data", "author": "A. Rao", "price": 12.5, "inStock": true },
      { "title": "Zero Uploads", "author": "S. Nair", "price": 18.0, "inStock": false },
      { "title": "Browser Craft", "author": "M. Khan", "price": 9.99, "inStock": true }
    ]
  }
}`;

  function parseCSV(text, delim) {
    const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const first = lines.split('\n').find((l) => l.trim()) || '';
    const d = delim || ((first.match(/\t/g) || []).length > (first.match(/,/g) || []).length ? '\t' : (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',');
    const rows = [];
    let row = [], cell = '', q = false;
    for (let i = 0; i < lines.length; i++) {
      const ch = lines[i], nx = lines[i + 1];
      if (q) {
        if (ch === '"' && nx === '"') { cell += '"'; i++; }
        else if (ch === '"') q = false;
        else cell += ch;
      } else {
        if (ch === '"') q = true;
        else if (ch === d) { row.push(cell); cell = ''; }
        else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
        else cell += ch;
      }
    }
    if (cell.length || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((c) => c !== ''));
  }

  function toCSV(rows, delim = ',') {
    return rows.map((r) => r.map((c) => {
      const s = String(c ?? '');
      return (s.includes(delim) || s.includes('"') || s.includes('\n')) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(delim)).join('\n');
  }

  function dl(content, name, mime, toast) {
    window.UnmessCore.downloadBlob(content, name, mime);
    toast(`Downloaded ${name}`);
  }

  function escHtml(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  // ==================== 1. CSV STUDIO ====================
  function mountCsvStudio(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="card" style="margin-bottom:12px;">
        <div class="card-header-row">
          <h3>📊 CSV Studio — Explore, Profile, Clean &amp; Export</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button id="csSample" class="btn btn-secondary btn-sm" type="button">Load Sample</button>
            <button id="csDedupe" class="btn btn-secondary btn-sm" type="button">Dedupe &amp; Trim</button>
            <button id="csDlCsv" class="btn btn-primary btn-sm" type="button">⬇ CSV</button>
            <button id="csDlJson" class="btn btn-secondary btn-sm" type="button">⬇ JSON</button>
          </div>
        </div>
        <div id="csDrop" class="drop-zone compact" style="margin-bottom:10px;" tabindex="0"><input id="csFile" type="file" accept=".csv,.tsv,.txt" hidden /><p class="drop-title" id="csLbl">Drop CSV/TSV or edit below</p></div>
        <textarea id="csIn" class="mono" rows="5">${SAMPLE_CSV}</textarea>
        <div class="stats-bar" id="csStats" style="margin-top:10px;"></div>
      </div>
      <div class="card"><div id="csTbl" class="table-container"></div></div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let rows = [];

    function render() {
      rows = parseCSV(el('csIn').value);
      if (!rows.length) { el('csTbl').innerHTML = '<p class="stat-label">No rows.</p>'; return; }
      const hdr = rows[0], body = rows.slice(1);
      el('csStats').innerHTML = `
        <div class="stat-card"><span class="stat-label">Rows</span><strong class="stat-value accent">${body.length}</strong></div>
        <div class="stat-card"><span class="stat-label">Columns</span><strong class="stat-value">${hdr.length}</strong></div>
        <div class="stat-card"><span class="stat-label">Empty Cells</span><strong class="stat-value">${body.flat().filter((x) => !x.trim()).length}</strong></div>`;
      el('csTbl').innerHTML = `<table><thead><tr>${hdr.map((h) => `<th>${escHtml(h)}</th>`).join('')}</tr></thead><tbody>${body.slice(0, 100).map((r) => `<tr>${hdr.map((_, i) => `<td>${escHtml(r[i] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    }

    bindDropZone(el('csDrop'), el('csFile'), async (fs) => {
      el('csIn').value = await fs[0].text();
      el('csLbl').textContent = `✅ ${fs[0].name}`;
      render();
    });
    el('csIn').addEventListener('input', render);
    el('csSample').addEventListener('click', () => { el('csIn').value = SAMPLE_CSV; render(); });
    el('csDedupe').addEventListener('click', () => {
      const seen = new Set();
      const cleaned = rows.map((r) => r.map((c) => c.trim())).filter((r, i) => {
        if (i === 0) return true;
        const k = JSON.stringify(r);
        if (seen.has(k)) return false;
        seen.add(k); return true;
      });
      el('csIn').value = toCSV(cleaned);
      render(); toast('Trimmed cells and removed duplicate rows!');
    });
    el('csDlCsv').addEventListener('click', () => dl(toCSV(rows), 'csv_studio.csv', 'text/csv', toast));
    el('csDlJson').addEventListener('click', () => {
      const hdr = rows[0] || [];
      const objs = rows.slice(1).map((r) => Object.fromEntries(hdr.map((h, i) => [h, r[i] ?? ''])));
      dl(JSON.stringify(objs, null, 2), 'csv_studio.json', 'application/json', toast);
    });
    render();
  }

  // ==================== 2. CSV ANALYZER / DUPES / MISSING / VALIDATOR ====================
  function mountCsvAnalyzer(root, { toast, bindDropZone }, mode = 'analyzer') {
    const TITLES = {
      analyzer: 'CSV Analyzer — Column Types, Stats & Outliers',
      dupes: 'Duplicate Row Finder & Remover',
      missing: 'Missing Value Analyzer',
      validator: 'CSV Validator — Ragged Rows & Header Check'
    };
    root.innerHTML = `
      <div class="card" style="margin-bottom:12px;">
        <div class="card-header-row">
          <h3>🔎 ${TITLES[mode]}</h3>
          ${mode === 'dupes' ? '<button id="caFix" class="btn btn-primary btn-sm" type="button">🧹 Remove Duplicates &amp; Download</button>' : ''}
        </div>
        <div id="caDrop" class="drop-zone compact" style="margin-bottom:10px;" tabindex="0"><input id="caFile" type="file" accept=".csv,.tsv,.txt" hidden /><p class="drop-title" id="caLbl">Drop CSV file or paste below</p></div>
        <textarea id="caIn" class="mono" rows="5">${SAMPLE_CSV}</textarea>
      </div>
      <div class="card" id="caOut"></div>`;
    const el = (id) => root.querySelector(`#${id}`);

    function analyze() {
      const rows = parseCSV(el('caIn').value);
      if (!rows.length) { el('caOut').innerHTML = '<p class="stat-label">Paste or drop a CSV.</p>'; return; }
      const hdr = rows[0], body = rows.slice(1);
      if (mode === 'dupes') {
        const counts = new Map();
        body.forEach((r) => { const k = JSON.stringify(r); counts.set(k, (counts.get(k) || 0) + 1); });
        const dupRows = [...counts.entries()].filter(([, c]) => c > 1);
        el('caOut').innerHTML = `<p><strong>${dupRows.length}</strong> duplicate group(s) found across ${body.length} data rows.</p>` +
          (dupRows.length ? `<div class="table-container" style="margin-top:10px;"><table><thead><tr><th>Count</th>${hdr.map((h) => `<th>${escHtml(h)}</th>`).join('')}</tr></thead><tbody>${dupRows.map(([k, c]) => `<tr><td><strong>${c}×</strong></td>${JSON.parse(k).map((v) => `<td>${escHtml(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="stat-label">No duplicate rows found!</p>');
      } else if (mode === 'missing') {
        const stats = hdr.map((h, ci) => {
          const empty = body.filter((r) => !(r[ci] || '').trim()).length;
          const pct = body.length ? ((empty / body.length) * 100).toFixed(1) : '0';
          return `<tr><td><strong>${escHtml(h)}</strong></td><td>${empty}</td><td>${body.length - empty}</td><td>${pct}%</td></tr>`;
        }).join('');
        el('caOut').innerHTML = `<div class="table-container"><table><thead><tr><th>Column</th><th>Missing</th><th>Filled</th><th>Missing %</th></tr></thead><tbody>${stats}</tbody></table></div>`;
      } else if (mode === 'validator') {
        const issues = [];
        const hSet = new Set();
        hdr.forEach((h) => { if (hSet.has(h)) issues.push(`Duplicate header: "${h}"`); hSet.add(h); });
        body.forEach((r, idx) => { if (r.length !== hdr.length) issues.push(`Row ${idx + 2}: expected ${hdr.length} cols, found ${r.length}`); });
        el('caOut').innerHTML = issues.length
          ? `<h4>⚠️ Found ${issues.length} issue(s)</h4><ul>${issues.map((x) => `<li>${escHtml(x)}</li>`).join('')}</ul>`
          : `<p>✅ <strong>Valid CSV!</strong> ${hdr.length} unique headers and ${body.length} consistent rows.</p>`;
      } else {
        const colRows = hdr.map((h, ci) => {
          const vals = body.map((r) => (r[ci] || '').trim()).filter(Boolean);
          const nums = vals.map(Number).filter((n) => !Number.isNaN(n));
          const isNum = nums.length === vals.length && vals.length > 0;
          const uniq = new Set(vals).size;
          const extra = isNum ? `Min: ${Math.min(...nums)}, Max: ${Math.max(...nums)}, Avg: ${(nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2)}` : `Top sample: ${escHtml(vals[0] || '—')}`;
          return `<tr><td><strong>${escHtml(h)}</strong></td><td>${isNum ? 'Number' : 'Text'}</td><td>${uniq}</td><td>${body.length - vals.length}</td><td>${extra}</td></tr>`;
        }).join('');
        el('caOut').innerHTML = `<div class="table-container"><table><thead><tr><th>Column</th><th>Type</th><th>Unique</th><th>Empty</th><th>Summary</th></tr></thead><tbody>${colRows}</tbody></table></div>`;
      }
    }

    bindDropZone(el('caDrop'), el('caFile'), async (fs) => { el('caIn').value = await fs[0].text(); el('caLbl').textContent = `✅ ${fs[0].name}`; analyze(); });
    el('caIn').addEventListener('input', analyze);
    if (el('caFix')) {
      el('caFix').addEventListener('click', () => {
        const rows = parseCSV(el('caIn').value), seen = new Set();
        const deduped = rows.filter((r, i) => { if (i === 0) return true; const k = JSON.stringify(r); if (seen.has(k)) return false; seen.add(k); return true; });
        dl(toCSV(deduped), 'deduped.csv', 'text/csv', toast);
      });
    }
    analyze();
  }

  // ==================== 3. CSV CHARTS ====================
  function mountCsvCharts(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <h3>1. CSV Data</h3>
            <div id="ccDrop" class="drop-zone compact" style="margin-bottom:8px;" tabindex="0"><input id="ccFile" type="file" accept=".csv" hidden /><p class="drop-title" id="ccLbl">Drop CSV</p></div>
            <textarea id="ccIn" class="mono" rows="5">${SAMPLE_CSV}</textarea>
          </section>
          <section class="card">
            <h3>2. Chart Setup</h3>
            <div class="field-group" style="margin-top:0;"><label>Chart Type</label><select id="ccType"><option value="bar">Bar Chart</option><option value="line">Line Chart</option><option value="pie">Pie Chart</option></select></div>
            <div class="field-group"><label>Label Column</label><select id="ccX"></select></div>
            <div class="field-group"><label>Value Column (Numeric)</label><select id="ccY"></select></div>
            <button id="ccDl" class="btn btn-primary btn-full" style="margin-top:10px;" type="button">⬇ Download Chart PNG</button>
          </section>
        </aside>
        <section class="workspace"><div class="card preview-card" style="align-items:center;justify-content:center;"><canvas id="ccCan" width="680" height="400" style="max-width:100%;border-radius:8px;"></canvas></div></section>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let rows = [];

    function syncCols() {
      rows = parseCSV(el('ccIn').value);
      const hdr = rows[0] || [];
      el('ccX').innerHTML = hdr.map((h, i) => `<option value="${i}" ${i === 1 ? 'selected' : ''}>${escHtml(h)}</option>`).join('');
      el('ccY').innerHTML = hdr.map((h, i) => `<option value="${i}" ${i === hdr.length - 1 ? 'selected' : ''}>${escHtml(h)}</option>`).join('');
      draw();
    }

    function draw() {
      if (rows.length < 2) return;
      const xi = +el('ccX').value || 0, yi = +el('ccY').value || 0, type = el('ccType').value;
      const data = rows.slice(1, 20).map((r) => ({ label: r[xi] || '—', val: parseFloat(r[yi]) || 0 }));
      const c = el('ccCan'), ctx = c.getContext('2d'), W = c.width, H = c.height;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
      const colors = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6', '#f43f5e'];
      const maxV = Math.max(1, ...data.map((d) => d.val));

      if (type === 'pie') {
        const total = data.reduce((s, d) => s + Math.max(0, d.val), 0) || 1;
        let ang = -Math.PI / 2;
        data.forEach((d, i) => {
          const slice = (Math.max(0, d.val) / total) * Math.PI * 2;
          ctx.beginPath(); ctx.moveTo(220, 200); ctx.arc(220, 200, 140, ang, ang + slice); ctx.closePath();
          ctx.fillStyle = colors[i % colors.length]; ctx.fill();
          ctx.fillRect(410, 40 + i * 24, 14, 14);
          ctx.fillStyle = '#1f2937'; ctx.font = '12px sans-serif';
          ctx.fillText(`${d.label.slice(0, 16)} (${d.val})`, 432, 52 + i * 24);
          ang += slice;
        });
      } else {
        const padL = 60, padB = 50, chartW = W - 90, chartH = H - 90;
        ctx.strokeStyle = '#e5e7eb'; ctx.beginPath(); ctx.moveTo(padL, 30); ctx.lineTo(padL, 30 + chartH); ctx.lineTo(padL + chartW, 30 + chartH); ctx.stroke();
        const step = chartW / data.length;
        if (type === 'line') { ctx.beginPath(); ctx.strokeStyle = '#4f46e5'; ctx.lineWidth = 3; }
        data.forEach((d, i) => {
          const x = padL + i * step + step * 0.15, bw = step * 0.7, bh = (d.val / maxV) * (chartH - 10), y = 30 + chartH - bh;
          if (type === 'bar') {
            ctx.fillStyle = colors[i % colors.length]; ctx.fillRect(x, y, bw, bh);
          } else {
            const cx = x + bw / 2;
            if (i === 0) ctx.moveTo(cx, y); else ctx.lineTo(cx, y);
          }
          ctx.fillStyle = '#4b5563'; ctx.font = '11px sans-serif';
          ctx.fillText(d.label.slice(0, 8), x, 30 + chartH + 18);
        });
        if (type === 'line') ctx.stroke();
      }
    }

    bindDropZone(el('ccDrop'), el('ccFile'), async (fs) => { el('ccIn').value = await fs[0].text(); el('ccLbl').textContent = `✅ ${fs[0].name}`; syncCols(); });
    el('ccIn').addEventListener('input', syncCols);
    ['ccType', 'ccX', 'ccY'].forEach((id) => el(id).addEventListener('change', draw));
    el('ccDl').addEventListener('click', () => el('ccCan').toBlob((b) => dl(b, 'csv_chart.png', 'image/png', toast)));
    syncCols();
  }

  // ==================== 4. COLUMN SPLITTER & COLUMN MERGER ====================
  function mountColSplitMerge(root, { toast, bindDropZone }, mode) {
    root.innerHTML = `
      <div class="card">
        <div class="card-header-row"><h3>${mode === 'split' ? '✂️ Column Splitter' : '🔗 Column Merger'}</h3><button id="cmRun" class="btn btn-primary btn-sm" type="button">⬇ Process &amp; Download CSV</button></div>
        <div id="cmDrop" class="drop-zone compact" style="margin-bottom:10px;" tabindex="0"><input id="cmFile" type="file" accept=".csv" hidden /><p class="drop-title" id="cmLbl">Drop CSV or edit below</p></div>
        <textarea id="cmIn" class="mono" rows="5">${SAMPLE_CSV}</textarea>
        <div style="display:flex;gap:12px;margin-top:10px;flex-wrap:wrap;">
          ${mode === 'split'
            ? '<div class="field-group" style="margin:0;flex:1;"><label>Column to Split</label><select id="cmC1"></select></div><div class="field-group" style="margin:0;flex:1;"><label>Delimiter</label><input id="cmSep" type="text" value=" " /></div>'
            : '<div class="field-group" style="margin:0;flex:1;"><label>First Column</label><select id="cmC1"></select></div><div class="field-group" style="margin:0;flex:1;"><label>Second Column</label><select id="cmC2"></select></div><div class="field-group" style="margin:0;flex:1;"><label>Join Separator</label><input id="cmSep" type="text" value=" - " /></div>'}
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let rows = [];
    function sync() {
      rows = parseCSV(el('cmIn').value);
      const opts = (rows[0] || []).map((h, i) => `<option value="${i}">${escHtml(h)}</option>`).join('');
      el('cmC1').innerHTML = opts;
      if (el('cmC2')) el('cmC2').innerHTML = opts;
    }
    bindDropZone(el('cmDrop'), el('cmFile'), async (fs) => { el('cmIn').value = await fs[0].text(); el('cmLbl').textContent = `✅ ${fs[0].name}`; sync(); });
    el('cmIn').addEventListener('input', sync);
    el('cmRun').addEventListener('click', () => {
      if (rows.length < 2) return;
      const c1 = +el('cmC1').value || 0, sep = el('cmSep').value;
      let out;
      if (mode === 'split') {
        out = rows.map((r, ri) => {
          const parts = ri === 0 ? [`${r[c1]}_1`, `${r[c1]}_2`] : String(r[c1] || '').split(sep);
          return [...r.slice(0, c1), parts[0] || '', parts.slice(1).join(sep) || '', ...r.slice(c1 + 1)];
        });
      } else {
        const c2 = +el('cmC2').value || 0;
        out = rows.map((r, ri) => [...r, ri === 0 ? `${r[c1]}_${r[c2]}` : `${r[c1] || ''}${sep}${r[c2] || ''}`]);
      }
      dl(toCSV(out), `${mode}_columns.csv`, 'text/csv', toast);
    });
    sync();
  }

  // ==================== 5. SORT & FILTER DATA ====================
  function mountSortFilter(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="card" style="margin-bottom:12px;">
        <div class="card-header-row"><h3>↕️ Sort &amp; Filter Data</h3><button id="sfDl" class="btn btn-primary btn-sm" type="button">⬇ Download Filtered CSV</button></div>
        <div id="sfDrop" class="drop-zone compact" style="margin-bottom:10px;" tabindex="0"><input id="sfFile" type="file" accept=".csv" hidden /><p class="drop-title" id="sfLbl">Drop CSV</p></div>
        <textarea id="sfIn" class="mono" rows="4">${SAMPLE_CSV}</textarea>
        <div style="display:flex;gap:10px;margin-top:10px;flex-wrap:wrap;">
          <select id="sfCol" style="flex:1;"></select>
          <select id="sfDir" style="flex:1;"><option value="asc">Sort A → Z / Low → High</option><option value="desc">Sort Z → A / High → Low</option></select>
          <input id="sfQ" type="search" placeholder="Filter rows..." style="flex:2;" />
        </div>
      </div>
      <div class="card"><div id="sfTbl" class="table-container"></div></div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let rows = [], filtered = [];
    function sync() {
      rows = parseCSV(el('sfIn').value);
      el('sfCol').innerHTML = (rows[0] || []).map((h, i) => `<option value="${i}">${escHtml(h)}</option>`).join('');
      run();
    }
    function run() {
      if (!rows.length) return;
      const hdr = rows[0], ci = +el('sfCol').value || 0, dir = el('sfDir').value === 'asc' ? 1 : -1, q = el('sfQ').value.toLowerCase();
      const body = rows.slice(1).filter((r) => !q || r.some((c) => c.toLowerCase().includes(q)));
      body.sort((a, b) => {
        const na = parseFloat(a[ci]), nb = parseFloat(b[ci]);
        if (!Number.isNaN(na) && !Number.isNaN(nb)) return (na - nb) * dir;
        return String(a[ci] || '').localeCompare(String(b[ci] || '')) * dir;
      });
      filtered = [hdr, ...body];
      el('sfTbl').innerHTML = `<table><thead><tr>${hdr.map((h) => `<th>${escHtml(h)}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${hdr.map((_, i) => `<td>${escHtml(r[i] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    }
    bindDropZone(el('sfDrop'), el('sfFile'), async (fs) => { el('sfIn').value = await fs[0].text(); el('sfLbl').textContent = `✅ ${fs[0].name}`; sync(); });
    el('sfIn').addEventListener('input', sync);
    ['sfCol', 'sfDir', 'sfQ'].forEach((id) => el(id).addEventListener('input', run));
    el('sfDl').addEventListener('click', () => dl(toCSV(filtered), 'sorted_filtered.csv', 'text/csv', toast));
    sync();
  }

  // ==================== 6. TSV/CSV & DELIMITER CONVERTER & FORMATTER ====================
  function mountDelimiterConv(root, { toast }, mode) {
    const TITLES = { tsv2csv: 'TSV to CSV Converter', csv2tsv: 'CSV to TSV Converter', delim: 'CSV Delimiter Converter', format: 'CSV Formatter (Normalize & Trim)' };
    root.innerHTML = `
      <div class="card">
        <div class="card-header-row"><h3>🔄 ${TITLES[mode]}</h3><button id="dcDl" class="btn btn-primary btn-sm" type="button">⬇ Download</button></div>
        ${mode === 'delim' ? '<div class="field-group" style="margin-top:0;"><label>Target Delimiter</label><select id="dcTarget"><option value=",">Comma (,)</option><option value=";">Semicolon (;)</option><option value="\t">Tab (TSV)</option><option value="|">Pipe (|)</option></select></div>' : ''}
        <div class="two-col" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <textarea id="dcIn" class="mono" rows="10">${mode === 'tsv2csv' ? SAMPLE_CSV.replace(/,/g, '\t') : SAMPLE_CSV}</textarea>
          <textarea id="dcOut" class="mono" rows="10" readonly></textarea>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    function run() {
      const rows = parseCSV(el('dcIn').value).map((r) => r.map((c) => c.trim()));
      const target = mode === 'csv2tsv' ? '\t' : mode === 'tsv2csv' || mode === 'format' ? ',' : el('dcTarget').value;
      el('dcOut').value = toCSV(rows, target);
    }
    el('dcIn').addEventListener('input', run);
    if (el('dcTarget')) el('dcTarget').addEventListener('change', run);
    el('dcDl').addEventListener('click', () => dl(el('dcOut').value, mode === 'csv2tsv' ? 'converted.tsv' : 'converted.csv', 'text/plain', toast));
    run();
  }

  // ==================== 7. STATISTICS / STDDEV / PERCENTILE CALCULATOR ====================
  function mountStatsCalc(root, { toast }, mode = 'stats') {
    const TITLES = { stats: 'Statistics Calculator', stddev: 'Standard Deviation & Variance Calculator', percentile: 'Percentile & Quartile (IQR) Calculator' };
    root.innerHTML = `
      <div class="card">
        <h3>Σ ${TITLES[mode]}</h3>
        <div class="field-group"><label>Numbers (comma, space, or newline separated)</label><textarea id="stIn" class="mono" rows="4">12, 15, 18, 22, 22, 25, 28, 30, 35, 42, 95</textarea></div>
        <div id="stOut" class="stats-bar" style="margin-top:12px;"></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const pct = (sorted, p) => {
      const idx = (sorted.length - 1) * p, lo = Math.floor(idx), hi = Math.ceil(idx);
      return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
    };
    function run() {
      const nums = el('stIn').value.split(/[\s,;]+/).map(Number).filter((n) => !Number.isNaN(n)).sort((a, b) => a - b);
      if (!nums.length) { el('stOut').innerHTML = ''; return; }
      const n = nums.length, sum = nums.reduce((a, b) => a + b, 0), mean = sum / n;
      const varPop = nums.reduce((s, x) => s + (x - mean) ** 2, 0) / n;
      const varSamp = n > 1 ? nums.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1) : 0;
      const q1 = pct(nums, 0.25), med = pct(nums, 0.5), q3 = pct(nums, 0.75), iqr = q3 - q1;
      const cards = mode === 'stddev'
        ? [['Count', n], ['Mean', mean.toFixed(4)], ['Pop. StdDev (σ)', Math.sqrt(varPop).toFixed(4)], ['Sample StdDev (s)', Math.sqrt(varSamp).toFixed(4)], ['Sample Variance', varSamp.toFixed(4)]]
        : mode === 'percentile'
          ? [['P10', pct(nums, 0.1).toFixed(2)], ['Q1 (P25)', q1.toFixed(2)], ['Median (P50)', med.toFixed(2)], ['Q3 (P75)', q3.toFixed(2)], ['IQR', iqr.toFixed(2)], ['P90', pct(nums, 0.9).toFixed(2)], ['P99', pct(nums, 0.99).toFixed(2)]]
          : [['Count', n], ['Mean', mean.toFixed(2)], ['Median', med.toFixed(2)], ['StdDev (s)', Math.sqrt(varSamp).toFixed(2)], ['Min / Max', `${nums[0]} / ${nums[n - 1]}`], ['IQR', iqr.toFixed(2)]];
      el('stOut').innerHTML = cards.map(([k, v]) => `<div class="stat-card"><span class="stat-label">${k}</span><strong class="stat-value accent">${v}</strong></div>`).join('');
    }
    el('stIn').addEventListener('input', run);
    run();
  }

  // ==================== 8. JSON STUDIO & TRANSFORMERS ====================
  function mountJsonSuite(root, { toast }, mode = 'studio') {
    const TITLES = {
      studio: 'JSON Studio — Format, Validate & Convert',
      validate: 'JSON Validator (Exact Syntax Line & Column)',
      tree: 'JSON Tree Viewer (Collapsible)',
      schema: 'JSON Schema Generator',
      minify: 'JSON Minifier',
      sort: 'JSON Sort Keys (Alphabetical)',
      flatten: 'JSON Flatten (Dot-Path Keys)',
      unflatten: 'JSON Unflatten (Restore Nested)',
      escape: 'JSON Escape String',
      unescape: 'JSON Unescape String',
      ts: 'JSON to TypeScript Interfaces',
      yaml: 'YAML ⇄ JSON Converter',
      j2c: 'JSON to CSV Converter',
      c2j: 'CSV to JSON Converter'
    };
    root.innerHTML = `
      <div class="card">
        <div class="card-header-row">
          <h3>{} ${TITLES[mode] || 'JSON Tool'}</h3>
          <div style="display:flex;gap:6px;">
            ${mode === 'yaml' ? '<select id="jsDir"><option value="j2y">JSON → YAML</option><option value="y2j">YAML → JSON</option></select>' : ''}
            <button id="jsCopy" class="btn btn-primary btn-sm" type="button">📋 Copy Output</button>
          </div>
        </div>
        <div id="jsStatus" class="stat-label" style="margin-bottom:8px;"></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <textarea id="jsIn" class="mono" rows="13">${mode === 'c2j' ? SAMPLE_CSV : mode === 'escape' ? 'Hello "UnmessKit"\nLine 2' : mode === 'unescape' ? '"Hello \\"UnmessKit\\"\\nLine 2"' : SAMPLE_JSON}</textarea>
          ${mode === 'tree' ? '<div id="jsTree" class="card" style="max-height:310px;overflow:auto;font-family:monospace;font-size:0.84rem;"></div>' : '<textarea id="jsOut" class="mono" rows="13" readonly></textarea>'}
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);

    function sortKeys(v) {
      if (Array.isArray(v)) return v.map(sortKeys);
      if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]));
      return v;
    }
    function flatten(obj, prefix = '', out = {}) {
      for (const [k, v] of Object.entries(obj || {})) {
        const p = prefix ? `${prefix}.${k}` : k;
        if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, p, out);
        else out[p] = v;
      }
      return out;
    }
    function unflatten(obj) {
      const res = {};
      for (const [k, v] of Object.entries(obj || {})) {
        const parts = k.split('.'); let cur = res;
        parts.forEach((p, idx) => {
          if (idx === parts.length - 1) cur[p] = v;
          else { cur[p] = cur[p] || {}; cur = cur[p]; }
        });
      }
      return res;
    }
    function inferSchema(v) {
      if (Array.isArray(v)) return { type: 'array', items: v.length ? inferSchema(v[0]) : {} };
      if (v === null) return { type: 'null' };
      if (typeof v === 'object') return { type: 'object', properties: Object.fromEntries(Object.entries(v).map(([k, val]) => [k, inferSchema(val)])) };
      return { type: typeof v };
    }
    function toTs(v, name = 'Root', defs = []) {
      if (Array.isArray(v)) return v.length ? `${toTs(v[0], name, defs)}[]` : 'any[]';
      if (v && typeof v === 'object') {
        const body = Object.entries(v).map(([k, val]) => `  ${k}: ${toTs(val, k.charAt(0).toUpperCase() + k.slice(1), defs)};`).join('\n');
        defs.push(`export interface ${name} {\n${body}\n}`);
        return name;
      }
      return v === null ? 'null' : typeof v;
    }
    function toYaml(v, ind = 0) {
      const sp = '  '.repeat(ind);
      if (Array.isArray(v)) return v.map((x) => `${sp}- ${typeof x === 'object' && x !== null ? '\n' + toYaml(x, ind + 1) : JSON.stringify(x)}`).join('\n');
      if (v && typeof v === 'object') return Object.entries(v).map(([k, val]) => `${sp}${k}:${typeof val === 'object' && val !== null ? '\n' + toYaml(val, ind + 1) : ' ' + String(val)}`).join('\n');
      return String(v);
    }
    function renderTree(v, label = 'root') {
      if (v && typeof v === 'object') {
        const entries = Array.isArray(v) ? v.map((x, i) => [i, x]) : Object.entries(v);
        return `<details open style="margin-left:12px;"><summary><strong>${escHtml(label)}</strong> (${entries.length})</summary>${entries.map(([k, val]) => renderTree(val, k)).join('')}</details>`;
      }
      return `<div style="margin-left:16px;"><strong>${escHtml(label)}:</strong> <span>${escHtml(JSON.stringify(v))}</span></div>`;
    }

    function run() {
      const raw = el('jsIn').value;
      try {
        if (mode === 'escape') { el('jsOut').value = JSON.stringify(raw); el('jsStatus').textContent = '✅ Escaped'; return; }
        if (mode === 'unescape') { el('jsOut').value = JSON.parse(raw); el('jsStatus').textContent = '✅ Unescaped'; return; }
        if (mode === 'c2j') {
          const rows = parseCSV(raw), hdr = rows[0] || [];
          el('jsOut').value = JSON.stringify(rows.slice(1).map((r) => Object.fromEntries(hdr.map((h, i) => [h, r[i] ?? '']))), null, 2);
          return;
        }
        if (mode === 'yaml' && el('jsDir').value === 'y2j') {
          const obj = {};
          raw.split('\n').forEach((l) => { const m = l.match(/^\s*([^:#]+):\s*(.+)$/); if (m) obj[m[1].trim()] = m[2].trim(); });
          el('jsOut').value = JSON.stringify(obj, null, 2); return;
        }
        const parsed = JSON.parse(raw);
        if (mode === 'tree') { el('jsTree').innerHTML = renderTree(parsed); el('jsStatus').textContent = '✅ Valid JSON'; return; }
        if (mode === 'minify') {
          const min = JSON.stringify(parsed);
          el('jsOut').value = min;
          el('jsStatus').textContent = `✅ Saved ${raw.length - min.length} chars (${(((raw.length - min.length) / Math.max(1, raw.length)) * 100).toFixed(1)}%)`;
        } else if (mode === 'sort') el('jsOut').value = JSON.stringify(sortKeys(parsed), null, 2);
        else if (mode === 'flatten') el('jsOut').value = JSON.stringify(flatten(parsed), null, 2);
        else if (mode === 'unflatten') el('jsOut').value = JSON.stringify(unflatten(parsed), null, 2);
        else if (mode === 'schema') el('jsOut').value = JSON.stringify({ $schema: 'http://json-schema.org/draft-07/schema#', ...inferSchema(parsed) }, null, 2);
        else if (mode === 'ts') { const defs = []; toTs(parsed, 'Root', defs); el('jsOut').value = defs.reverse().join('\n\n'); }
        else if (mode === 'yaml') el('jsOut').value = toYaml(parsed);
        else if (mode === 'j2c') {
          const arr = Array.isArray(parsed) ? parsed : (parsed.store?.book || [parsed]);
          const hdr = [...new Set(arr.flatMap((o) => Object.keys(o || {})))];
          el('jsOut').value = toCSV([hdr, ...arr.map((o) => hdr.map((h) => o[h] ?? ''))]);
        } else {
          el('jsOut').value = JSON.stringify(parsed, null, 2);
          el('jsStatus').textContent = '✅ Valid JSON';
        }
      } catch (err) {
        el('jsStatus').textContent = `❌ ${err.message}`;
        if (el('jsOut')) el('jsOut').value = err.message;
      }
    }
    el('jsIn').addEventListener('input', run);
    if (el('jsDir')) el('jsDir').addEventListener('change', run);
    el('jsCopy').addEventListener('click', () => { navigator.clipboard.writeText(el('jsOut') ? el('jsOut').value : el('jsIn').value); toast('Copied!'); });
    run();
  }

  // ==================== 9. JSON DIFF & JSONPATH ====================
  function mountJsonDiff(root) {
    root.innerHTML = `
      <div class="card">
        <h3>⚖️ JSON Diff (Key Order Ignored)</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px;">
          <textarea id="jdA" class="mono" rows="7">{"a":1,"b":"old","c":{"x":10}}</textarea>
          <textarea id="jdB" class="mono" rows="7">{"b":"new","a":1,"c":{"x":10,"y":20}}</textarea>
        </div>
        <pre id="jdOut" class="mono" style="padding:12px;border:1px solid var(--border);border-radius:8px;white-space:pre-wrap;"></pre>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    function diff(a, b, p = '$') {
      if (a === b) return [];
      if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return [`~ ${p}: ${JSON.stringify(a)} → ${JSON.stringify(b)}`];
      const keys = new Set([...Object.keys(a), ...Object.keys(b)]), out = [];
      keys.forEach((k) => {
        if (!(k in a)) out.push(`+ ${p}.${k}: ${JSON.stringify(b[k])}`);
        else if (!(k in b)) out.push(`- ${p}.${k}: ${JSON.stringify(a[k])}`);
        else out.push(...diff(a[k], b[k], `${p}.${k}`));
      });
      return out;
    }
    function run() {
      try {
        const res = diff(JSON.parse(el('jdA').value), JSON.parse(el('jdB').value));
        el('jdOut').textContent = res.length ? res.join('\n') : '✅ Both JSON objects are structurally identical.';
      } catch (e) { el('jdOut').textContent = `❌ ${e.message}`; }
    }
    el('jdA').addEventListener('input', run); el('jdB').addEventListener('input', run); run();
  }

  function mountJsonPath(root) {
    root.innerHTML = `
      <div class="card">
        <h3>🔍 JSONPath Tester</h3>
        <input id="jpExpr" type="text" value="$.store.book[*].title" style="margin-bottom:10px;" />
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <textarea id="jpIn" class="mono" rows="11">${SAMPLE_JSON}</textarea>
          <textarea id="jpOut" class="mono" rows="11" readonly></textarea>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    function run() {
      try {
        let cur = [JSON.parse(el('jpIn').value)];
        const segs = el('jpExpr').value.replace(/^\$\.?/, '').split(/\.|\[|\]/).filter(Boolean);
        for (const s of segs) {
          if (s === '*') cur = cur.flatMap((x) => (Array.isArray(x) ? x : Object.values(x || {})));
          else cur = cur.map((x) => (x && typeof x === 'object' ? x[s] : undefined)).filter((x) => x !== undefined);
        }
        el('jpOut').value = JSON.stringify(cur, null, 2);
      } catch (e) { el('jpOut').value = e.message; }
    }
    el('jpExpr').addEventListener('input', run); el('jpIn').addEventListener('input', run); run();
  }

  // ==================== 10. CSV/JSON TO SQL INSERT & MOCK GENERATORS ====================
  function mountToSql(root, { toast }, sourceType) {
    root.innerHTML = `
      <div class="card">
        <div class="card-header-row"><h3>🗄️ ${sourceType === 'csv' ? 'CSV to SQL INSERT' : 'JSON to SQL INSERT'}</h3><button id="sqCopy" class="btn btn-primary btn-sm" type="button">📋 Copy SQL</button></div>
        <input id="sqTbl" type="text" value="records" style="margin-bottom:10px;" />
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <textarea id="sqIn" class="mono" rows="11">${sourceType === 'csv' ? SAMPLE_CSV : '[{"id":1,"name":"Aarav","city":"Bengaluru"},{"id":2,"name":"Priya","city":"Mumbai"}]'}</textarea>
          <textarea id="sqOut" class="mono" rows="11" readonly></textarea>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    function run() {
      try {
        const tbl = el('sqTbl').value.trim() || 'records';
        let hdr, body;
        if (sourceType === 'csv') { const r = parseCSV(el('sqIn').value); hdr = r[0] || []; body = r.slice(1); }
        else { const arr = JSON.parse(el('sqIn').value); hdr = [...new Set(arr.flatMap((o) => Object.keys(o)))]; body = arr.map((o) => hdr.map((h) => o[h] ?? '')); }
        const create = `CREATE TABLE ${tbl} (\n  ${hdr.map((h) => `${h} TEXT`).join(',\n  ')}\n);\n\n`;
        const ins = body.map((r) => `INSERT INTO ${tbl} (${hdr.join(', ')}) VALUES (${r.map((v) => `'${String(v).replace(/'/g, "''")}'`).join(', ')});`).join('\n');
        el('sqOut').value = create + ins;
      } catch (e) { el('sqOut').value = e.message; }
    }
    el('sqTbl').addEventListener('input', run); el('sqIn').addEventListener('input', run);
    el('sqCopy').addEventListener('click', () => { navigator.clipboard.writeText(el('sqOut').value); toast('SQL copied!'); });
    run();
  }

  function mountMockGen(root, { toast }, mode = 'data') {
    root.innerHTML = `
      <div class="card">
        <div class="card-header-row"><h3>🎲 ${mode === 'csv' ? 'Mock CSV Generator' : 'Mock Data Generator'}</h3><button id="mgDl" class="btn btn-primary btn-sm" type="button">⬇ Download</button></div>
        <div style="display:flex;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
          <select id="mgPreset" style="flex:1;"><option value="users">Users (id, name, email, city, role)</option><option value="orders">Orders (order_id, customer, amount, status)</option></select>
          <input id="mgCount" type="number" value="10" min="1" max="500" style="width:100px;" />
          ${mode === 'data' ? '<select id="mgFmt" style="flex:1;"><option value="json">JSON</option><option value="csv">CSV</option><option value="sql">SQL INSERT</option><option value="ts">TypeScript</option></select>' : ''}
          <button id="mgGo" class="btn btn-secondary btn-sm" type="button">↻ Regenerate</button>
        </div>
        <textarea id="mgOut" class="mono" rows="12" readonly></textarea>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const names = ['Aarav', 'Priya', 'Rohan', 'Ananya', 'Kabir', 'Meera', 'Vikram', 'Neha'];
    const cities = ['Bengaluru', 'Mumbai', 'Delhi', 'Pune', 'Hyderabad', 'Chennai'];
    function gen() {
      const n = Math.min(500, Math.max(1, +el('mgCount').value || 10));
      const p = el('mgPreset').value;
      const fmt = el('mgFmt') ? el('mgFmt').value : 'csv';
      const rows = Array.from({ length: n }, (_, i) => p === 'users'
        ? { id: i + 1, name: names[i % names.length], email: `${names[i % names.length].toLowerCase()}${i + 1}@example.com`, city: cities[i % cities.length], role: i % 3 === 0 ? 'Admin' : 'Member' }
        : { order_id: `ORD-${1001 + i}`, customer: names[i % names.length], amount: (499 + i * 125), status: i % 4 === 0 ? 'Pending' : 'Paid' });
      const hdr = Object.keys(rows[0]);
      if (fmt === 'json') el('mgOut').value = JSON.stringify(rows, null, 2);
      else if (fmt === 'sql') el('mgOut').value = rows.map((r) => `INSERT INTO ${p} (${hdr.join(', ')}) VALUES (${hdr.map((h) => `'${r[h]}'`).join(', ')});`).join('\n');
      else if (fmt === 'ts') el('mgOut').value = `export const mock${p.toUpperCase()} = ${JSON.stringify(rows, null, 2)} as const;`;
      else el('mgOut').value = toCSV([hdr, ...rows.map((r) => hdr.map((h) => r[h]))]);
    }
    ['mgPreset', 'mgCount', 'mgFmt'].forEach((id) => el(id) && el(id).addEventListener('change', gen));
    el('mgGo').addEventListener('click', gen);
    el('mgDl').addEventListener('click', () => dl(el('mgOut').value, `mock_${el('mgPreset').value}.${el('mgFmt') ? el('mgFmt').value : 'csv'}`, 'text/plain', toast));
    gen();
  }

  return {
    mountCsvStudio, mountCsvAnalyzer, mountCsvCharts, mountColSplitMerge,
    mountSortFilter, mountDelimiterConv, mountStatsCalc, mountJsonSuite,
    mountJsonDiff, mountJsonPath, mountToSql, mountMockGen
  };
})();
