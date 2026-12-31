window.UnmessData = (() => {
  'use strict';

  function detectDelimiter(text) {
    const firstLine = text.split(/\r?\n/).find((l) => l.trim().length > 0) || '';
    const tabs = (firstLine.match(/\t/g) || []).length;
    const commas = (firstLine.match(/,/g) || []).length;
    const semis = (firstLine.match(/;/g) || []).length;
    if (tabs >= commas && tabs >= semis && tabs > 0) return '\t';
    if (semis > commas && semis > 0) return ';';
    return ',';
  }

  function parseDelimited(text) {
    const delimiter = detectDelimiter(text);
    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const next = text[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') {
          cell += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cell += ch;
        }
      } else {
        if (ch === '"') inQuotes = true;
        else if (ch === delimiter) {
          row.push(cell);
          cell = '';
        } else if (ch === '\r' && next === '\n') {
          row.push(cell);
          rows.push(row);
          row = [];
          cell = '';
          i++;
        } else if (ch === '\n' || ch === '\r') {
          row.push(cell);
          rows.push(row);
          row = [];
          cell = '';
        } else {
          cell += ch;
        }
      }
    }
    if (cell.length > 0 || row.length > 0) {
      row.push(cell);
      rows.push(row);
    }
    const maxCols = rows.reduce((max, r) => Math.max(max, r.length), 0);
    return rows.map((r) => {
      const copy = r.slice();
      while (copy.length < maxCols) copy.push('');
      return copy;
    });
  }

  function jsonTextToRows(text) {
    const parsed = JSON.parse(text);
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    if (!arr.length || typeof arr[0] !== 'object' || arr[0] === null) {
      throw new Error('JSON must be an array of objects.');
    }
    const headers = [];
    const seen = new Set();
    arr.forEach((item) => {
      if (item && typeof item === 'object') {
        Object.keys(item).forEach((k) => {
          if (!seen.has(k)) {
            seen.add(k);
            headers.push(k);
          }
        });
      }
    });
    const rows = [headers];
    arr.forEach((item) => {
      rows.push(
        headers.map((h) => {
          const v = item && item[h] !== undefined && item[h] !== null ? item[h] : '';
          return typeof v === 'object' ? JSON.stringify(v) : String(v);
        })
      );
    });
    return rows;
  }

  function rowsToObjects(rows) {
    if (!rows.length) return [];
    const headers = rows[0].map((h, i) => String(h || '').trim() || `Column_${i + 1}`);
    return rows.slice(1).map((row) => {
      const obj = {};
      headers.forEach((h, i) => {
        obj[h] = row[i] == null ? '' : String(row[i]);
      });
      return obj;
    });
  }

  function parseFileToRows(file) {
    return new Promise((resolve, reject) => {
      const ext = file.name.split('.').pop().toLowerCase();
      if (ext === 'xlsx' || ext === 'xls') {
        if (typeof XLSX === 'undefined') return reject(new Error('Excel engine loading — retry in 1s.'));
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const wb = XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
            const ws = wb.Sheets[wb.SheetNames[0]];
            resolve(XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' }));
          } catch (err) {
            reject(err);
          }
        };
        reader.readAsArrayBuffer(file);
      } else if (ext === 'json') {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            resolve(jsonTextToRows(e.target.result));
          } catch (err) {
            reject(err);
          }
        };
        reader.readAsText(file);
      } else {
        const reader = new FileReader();
        reader.onload = (e) => resolve(parseDelimited(e.target.result));
        reader.readAsText(file);
      }
    });
  }

  function toCsvString(rows) {
    return rows
      .map((row) =>
        row
          .map((cell) => {
            const s = cell == null ? '' : String(cell);
            return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
          })
          .join(',')
      )
      .join('\r\n');
  }

  function renderTable(container, rows, opts = {}) {
    const { fixedMap = null, badgeColIndex = -1, emptyHtml = '' } = opts;
    if (!rows || !rows.length) {
      container.innerHTML = emptyHtml;
      return;
    }
    const headers = rows[0] || [];
    const body = rows.slice(1);
    const table = document.createElement('table');
    const thead = document.createElement('thead');
    const headTr = document.createElement('tr');
    const numTh = document.createElement('th');
    numTh.className = 'row-num';
    numTh.textContent = '#';
    headTr.appendChild(numTh);
    headers.forEach((h) => {
      const th = document.createElement('th');
      th.textContent = h || '(blank)';
      headTr.appendChild(th);
    });
    thead.appendChild(headTr);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    const limit = Math.min(body.length, 500);
    for (let i = 0; i < limit; i++) {
      const tr = document.createElement('tr');
      const numTd = document.createElement('td');
      numTd.className = 'row-num';
      numTd.textContent = String(i + 1);
      tr.appendChild(numTd);
      const row = body[i];
      for (let c = 0; c < headers.length; c++) {
        const td = document.createElement('td');
        const val = row[c] == null ? '' : String(row[c]);
        if (c === badgeColIndex) {
          const span = document.createElement('span');
          const lc = val.toLowerCase();
          let cls = 'badge badge-same';
          if (lc.includes('only in a') || lc.includes('missing')) cls = 'badge badge-missing';
          else if (lc.includes('only in b') || lc.includes('new')) cls = 'badge badge-new';
          else if (lc.includes('changed')) cls = 'badge badge-changed';
          span.className = cls;
          span.textContent = val;
          td.appendChild(span);
        } else {
          td.textContent = val;
          td.title = val;
        }
        if (fixedMap && fixedMap.has(`${i + 1}:${c}`)) td.className = 'cell-fixed';
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    container.innerHTML = '';
    container.appendChild(table);
  }

  function downloadCsv(rows, name, toast) {
    window.UnmessCore.downloadBlob(toCsvString(rows), `${name}.csv`, 'text/csv;charset=utf-8;');
    toast(`Downloaded ${name}.csv`);
  }

  function downloadXlsx(rows, name, sheetName, toast) {
    if (typeof XLSX === 'undefined') {
      toast('Excel engine offline — downloaded .CSV instead.');
      return downloadCsv(rows, name, toast);
    }
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), (sheetName || 'Data').slice(0, 31));
    XLSX.writeFile(wb, `${name}.xlsx`);
    toast(`Downloaded ${name}.xlsx`);
  }

  async function copyForSheets(rows, toast) {
    const tsv = rows.map((r) => r.map((c) => String(c == null ? '' : c).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\n');
    try {
      await navigator.clipboard.writeText(tsv);
      toast('Copied! Paste directly into Excel or Google Sheets (Ctrl+V).');
    } catch {
      toast('Clipboard blocked — use .CSV or .XLSX download.');
    }
  }

  // ==================== 1. CSV & EXCEL AUTO-CLEANER ====================
  function mountCleaner(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <div class="card-header-row">
              <h3>1. Input Data</h3>
              <button id="dcSample" class="btn btn-secondary btn-sm" type="button">Load Sample</button>
            </div>
            <div id="dcDrop" class="drop-zone" tabindex="0" role="button">
              <input id="dcFile" type="file" accept=".csv,.tsv,.txt,.xlsx,.xls" hidden />
              <div class="drop-icon">📄</div>
              <p class="drop-title">Drop CSV, TSV, or Excel</p>
              <p class="drop-sub">or <span class="link-text">browse files</span></p>
            </div>
            <div class="field-group">
              <label for="dcPaste">Or paste raw CSV / table text:</label>
              <textarea id="dcPaste" class="mono" rows="4" placeholder="Name, Date, Amount, Email"></textarea>
              <button id="dcParseBtn" class="btn btn-secondary btn-full" type="button">Load Pasted Data</button>
            </div>
          </section>
          <section class="card">
            <h3>2. Cleanup Rules</h3>
            <div class="rules-list">
              <label class="rule-item"><input type="checkbox" id="dcTrim" checked /><div><strong>Trim Extra Spaces</strong><span>Fix leading, trailing & double spaces</span></div></label>
              <label class="rule-item"><input type="checkbox" id="dcEmpty" checked /><div><strong>Remove Empty Rows &amp; Cols</strong><span>Drop blank lines & unused columns</span></div></label>
              <label class="rule-item"><input type="checkbox" id="dcDedup" checked /><div><strong>Remove Duplicate Rows</strong><span>Keep first occurrence only</span></div></label>
              <div class="field-group" style="margin:0 0 6px 24px;">
                <select id="dcDedupCol"><option value="__ALL__">Deduplicate by: Entire Row</option></select>
              </div>
              <label class="rule-item"><input type="checkbox" id="dcDates" checked /><div><strong>Standardize Dates (YYYY-MM-DD)</strong><span>Fix DD/MM/YYYY, Dec 28 2026</span></div></label>
              <label class="rule-item"><input type="checkbox" id="dcCurrency" checked /><div><strong>Clean Currency &amp; Numbers</strong><span>Strip ₹, $, €, Rs., commas</span></div></label>
              <label class="rule-item"><input type="checkbox" id="dcEmail" checked /><div><strong>Normalize Emails</strong><span>Lowercase & trim email addresses</span></div></label>
              <label class="rule-item"><input type="checkbox" id="dcTitle" /><div><strong>Title Case Text</strong><span>"rahul sharma" → "Rahul Sharma"</span></div></label>
            </div>
          </section>
        </aside>
        <section class="workspace">
          <div class="stats-bar">
            <div class="stat-card"><span class="stat-label">Rows</span><strong class="stat-value" id="dcStatRows">—</strong></div>
            <div class="stat-card"><span class="stat-label">Duplicates Removed</span><strong class="stat-value" id="dcStatDups">—</strong></div>
            <div class="stat-card"><span class="stat-label">Empty Rows Dropped</span><strong class="stat-value" id="dcStatEmpty">—</strong></div>
            <div class="stat-card"><span class="stat-label">Cells Fixed</span><strong class="stat-value accent" id="dcStatFixed">—</strong></div>
          </div>
          <div class="card preview-card">
            <div class="preview-toolbar">
              <div class="tabs">
                <button id="dcTabClean" class="tab active" type="button">Cleaned Output</button>
                <button id="dcTabOrig" class="tab" type="button">Original Input</button>
              </div>
              <div class="export-actions">
                <button id="dcCopy" class="btn btn-secondary btn-sm" type="button" disabled>📋 Copy</button>
                <button id="dcCsv" class="btn btn-secondary btn-sm" type="button" disabled>⬇ .CSV</button>
                <button id="dcXlsx" class="btn btn-primary btn-sm" type="button" disabled>⬇ .XLSX</button>
              </div>
            </div>
            <div id="dcTable" class="table-container">
              <div class="empty-state"><div class="empty-icon">✨</div><h3>Drop a spreadsheet or click Load Sample</h3><p>Green cells highlight every value fixed automatically.</p></div>
            </div>
          </div>
        </section>
      </div>`;

    let raw = [];
    let cleaned = [];
    let fixedMap = new Set();
    let activeTab = 'clean';
    let baseName = 'unmesskit_cleaned';

    const SAMPLE = [
      'Invoice ID, Client Name , Date, Amount , Email , Status',
      'INV-1001,  rahul sharma  , 31/12/2026, " ₹ 1,450.00 " , RAHUL.SHARMA@GMAIL.COM , Paid',
      'INV-1002,   priya   patel, Dec 28 2026, "$2,300.50",  Priya@Company.IN , Pending',
      ',,,,,',
      'INV-1001,  rahul sharma  , 31/12/2026, " ₹ 1,450.00 " , RAHUL.SHARMA@GMAIL.COM , Paid',
      'INV-1003, amit verma, 2026-12-25, Rs. 890, amit.v@outlook.com,  paid ',
      'INV-1004, NEHA GUPTA, 15-12-2026, € 420.75, neha.gupta@work.co , Overdue',
      '   ,   ,   ,   ,   ,   ',
      'INV-1005,   vikram   singh, 12/05/2026, "₹12,500", VIKRAM@DOMAIN.COM, Pending'
    ].join('\n');

    const el = (id) => root.querySelector(`#${id}`);

    function fixDate(v) {
      const s = v.trim();
      if (!s || s.length < 6 || s.length > 32) return v;
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
      let m = s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
      if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
      m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
      if (m) {
        let d = +m[1], mo = +m[2];
        if (mo > 12 && d <= 12) { [mo, d] = [d, mo]; }
        if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) return `${m[3]}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
      if (/[a-zA-Z]{3,}/.test(s) && /\d{4}/.test(s)) {
        const dt = new Date(s);
        if (!Number.isNaN(dt.getTime()) && dt.getFullYear() >= 1900 && dt.getFullYear() <= 2100) {
          return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
        }
      }
      return v;
    }

    function fixCurrency(v) {
      const s = v.trim();
      if (!s) return v;
      const rx = /^(?:[₹$€£]|Rs\.?|INR|USD|EUR)?\s*-?\s*\d{1,3}(?:,\d{3})*(?:\.\d+)?\s*(?:INR|USD|EUR)?$/i;
      if (((/[₹$€£]|Rs\.?|INR|USD|EUR/i.test(s) && /\d/.test(s) && rx.test(s)) || /^-?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(s))) {
        const c = s.replace(/[₹$€£,\s]|Rs\.?|INR|USD|EUR/gi, '');
        if (/^-?\d+(\.\d+)?$/.test(c)) return c;
      }
      return v;
    }

    function run() {
      if (!raw.length) return;
      let emptyRemoved = 0, dupsRemoved = 0, cellsFixed = 0;
      fixedMap = new Set();

      const s1 = raw.map((row) =>
        row.map((cell) => {
          const orig = cell == null ? '' : String(cell);
          let val = orig;
          if (el('dcTrim').checked) val = val.replace(/\s+/g, ' ').trim();
          if (el('dcEmail').checked && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim())) val = val.trim().toLowerCase();
          if (el('dcDates').checked) val = fixDate(val);
          if (el('dcCurrency').checked) val = fixCurrency(val);
          if (el('dcTitle').checked && val && !/@|https?:\/\/|^\d[\d.\-]*$|^[A-Z0-9\-_]+$/.test(val)) {
            val = val.toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase());
          }
          return { val, changed: val !== orig };
        })
      );

      let s2 = s1;
      if (el('dcEmpty').checked) {
        s2 = s1.filter((r, i) => {
          if (i === 0) return true;
          const ok = r.some((c) => c.val.trim() !== '');
          if (!ok) emptyRemoved++;
          return ok;
        });
      }

      let cols = s2[0] ? s2[0].map((_, i) => i) : [];
      if (el('dcEmpty').checked && s2.length) {
        const ne = cols.filter((ci) => s2.some((r) => r[ci] && r[ci].val.trim() !== ''));
        if (ne.length) cols = ne;
      }
      const s3 = s2.map((r) => cols.map((ci) => r[ci]));

      const seen = new Set();
      const s4 = [];
      const dedupCol = el('dcDedupCol').value;
      s3.forEach((r, i) => {
        if (i === 0 || !el('dcDedup').checked) return s4.push(r);
        let key;
        if (dedupCol === '__ALL__') key = r.map((c) => c.val.toLowerCase()).join('\u0001');
        else {
          const mi = cols.indexOf(+dedupCol);
          key = mi >= 0 && r[mi] ? r[mi].val.toLowerCase() : r.map((c) => c.val).join('\u0001');
        }
        if (seen.has(key)) dupsRemoved++;
        else {
          seen.add(key);
          s4.push(r);
        }
      });

      cleaned = s4.map((r, ri) =>
        r.map((c, ci) => {
          if (c.changed) {
            cellsFixed++;
            fixedMap.add(`${ri}:${ci}`);
          }
          return c.val;
        })
      );

      el('dcStatRows').textContent = `${Math.max(0, raw.length - 1)} → ${Math.max(0, cleaned.length - 1)}`;
      el('dcStatDups').textContent = String(dupsRemoved);
      el('dcStatEmpty').textContent = String(emptyRemoved);
      el('dcStatFixed').textContent = String(cellsFixed);
      render();
    }

    function render() {
      renderTable(el('dcTable'), activeTab === 'clean' ? cleaned : raw, {
        fixedMap: activeTab === 'clean' ? fixedMap : null
      });
    }

    function load(rows, name) {
      if (!rows.length) return;
      raw = rows;
      baseName = (name || 'unmesskit_cleaned').replace(/\.[^.]+$/, '');
      const sel = el('dcDedupCol');
      sel.innerHTML = '<option value="__ALL__">Deduplicate by: Entire Row</option>';
      (raw[0] || []).forEach((h, i) => {
        const o = document.createElement('option');
        o.value = String(i);
        o.textContent = `Deduplicate by: ${(h || '').trim() || `Col ${i + 1}`}`;
        sel.appendChild(o);
      });
      ['dcCopy', 'dcCsv', 'dcXlsx'].forEach((id) => (el(id).disabled = false));
      run();
      toast(`Auto-cleaned ${Math.max(0, raw.length - 1)} rows!`);
    }

    bindDropZone(el('dcDrop'), el('dcFile'), async (files) => {
      try { load(await parseFileToRows(files[0]), files[0].name); } catch (e) { toast(e.message); }
    });
    el('dcParseBtn').addEventListener('click', () => {
      const t = el('dcPaste').value.trim();
      if (t) load(parseDelimited(t), 'pasted_data');
    });
    el('dcSample').addEventListener('click', () => {
      el('dcPaste').value = SAMPLE;
      load(parseDelimited(SAMPLE), 'sample_invoices');
    });
    ['dcTrim', 'dcEmpty', 'dcDedup', 'dcDates', 'dcCurrency', 'dcEmail', 'dcTitle', 'dcDedupCol'].forEach((id) =>
      el(id).addEventListener('change', () => raw.length && run())
    );
    el('dcTabClean').addEventListener('click', () => {
      activeTab = 'clean';
      el('dcTabClean').classList.add('active');
      el('dcTabOrig').classList.remove('active');
      render();
    });
    el('dcTabOrig').addEventListener('click', () => {
      activeTab = 'orig';
      el('dcTabOrig').classList.add('active');
      el('dcTabClean').classList.remove('active');
      render();
    });
    el('dcCopy').addEventListener('click', () => copyForSheets(cleaned, toast));
    el('dcCsv').addEventListener('click', () => downloadCsv(cleaned, `${baseName}_cleaned`, toast));
    el('dcXlsx').addEventListener('click', () => downloadXlsx(cleaned, `${baseName}_cleaned`, 'Cleaned', toast));
  }

  // ==================== 2. MERGE SHEETS ====================
  function mountMerge(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <div class="card-header-row">
              <h3>1. Add Spreadsheets</h3>
              <button id="dmSample" class="btn btn-secondary btn-sm" type="button">Load 2 Samples</button>
            </div>
            <div id="dmDrop" class="drop-zone" tabindex="0" role="button">
              <input id="dmFile" type="file" accept=".csv,.tsv,.txt,.xlsx,.xls" multiple hidden />
              <div class="drop-icon">📚</div>
              <p class="drop-title">Drop 2–50 CSV or Excel files</p>
              <p class="drop-sub">or <span class="link-text">select multiple</span></p>
            </div>
            <ul id="dmList" class="file-chip-list"></ul>
            <button id="dmClear" class="btn btn-secondary btn-full" type="button" disabled>Clear Files</button>
          </section>
          <section class="card">
            <h3>2. Merge Options</h3>
            <div class="rules-list">
              <label class="rule-item"><input type="checkbox" id="dmSource" checked /><div><strong>Add "Source File" Column</strong><span>Track which file each row came from</span></div></label>
              <label class="rule-item"><input type="checkbox" id="dmDedup" /><div><strong>Remove Duplicate Rows</strong><span>Drop exact duplicates across files</span></div></label>
            </div>
          </section>
        </aside>
        <section class="workspace">
          <div class="stats-bar">
            <div class="stat-card"><span class="stat-label">Files Merged</span><strong class="stat-value" id="dmStatFiles">0</strong></div>
            <div class="stat-card"><span class="stat-label">Columns</span><strong class="stat-value" id="dmStatCols">—</strong></div>
            <div class="stat-card"><span class="stat-label">Total Rows</span><strong class="stat-value accent" id="dmStatRows">—</strong></div>
            <div class="stat-card"><span class="stat-label">Dups Dropped</span><strong class="stat-value" id="dmStatDups">—</strong></div>
          </div>
          <div class="card preview-card">
            <div class="preview-toolbar">
              <strong>Merged Master Preview</strong>
              <div class="export-actions">
                <button id="dmCopy" class="btn btn-secondary btn-sm" type="button" disabled>📋 Copy</button>
                <button id="dmCsv" class="btn btn-secondary btn-sm" type="button" disabled>⬇ .CSV</button>
                <button id="dmXlsx" class="btn btn-primary btn-sm" type="button" disabled>⬇ .XLSX</button>
              </div>
            </div>
            <div id="dmTable" class="table-container">
              <div class="empty-state"><div class="empty-icon">🔗</div><h3>Add 2 or more sheets to combine</h3><p>Columns in different orders are automatically aligned.</p></div>
            </div>
          </div>
        </section>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    let loaded = [];
    let merged = [];

    function rebuild() {
      el('dmList').innerHTML = loaded.map((f) => `<li class="file-chip"><span class="file-chip-name">${f.name}</span><span class="file-chip-meta">${Math.max(0, f.rows.length - 1)} rows</span></li>`).join('');
      const has = loaded.length > 0;
      ['dmClear', 'dmCopy', 'dmCsv', 'dmXlsx'].forEach((id) => (el(id).disabled = !has));
      if (!has) {
        merged = [];
        el('dmStatFiles').textContent = '0';
        el('dmStatCols').textContent = '—';
        el('dmStatRows').textContent = '—';
        el('dmStatDups').textContent = '—';
        el('dmTable').innerHTML = `<div class="empty-state"><div class="empty-icon">🔗</div><h3>Add 2 or more sheets to combine</h3></div>`;
        return;
      }

      const headers = [];
      const hSet = new Set();
      loaded.forEach((f) => (f.rows[0] || []).forEach((h) => {
        const c = String(h || '').trim();
        if (c && !hSet.has(c.toLowerCase())) { hSet.add(c.toLowerCase()); headers.push(c); }
      }));

      const incSrc = el('dmSource').checked;
      const finalH = incSrc ? ['Source File', ...headers] : [...headers];
      const out = [finalH];
      const seen = new Set();
      let dups = 0;

      loaded.forEach((f) => {
        const fh = (f.rows[0] || []).map((h) => String(h || '').trim().toLowerCase());
        for (let r = 1; r < f.rows.length; r++) {
          const row = f.rows[r];
          if (!row.some((c) => String(c || '').trim() !== '')) continue;
          const mapped = headers.map((mh) => {
            const idx = fh.indexOf(mh.toLowerCase());
            return idx >= 0 && row[idx] != null ? String(row[idx]).trim() : '';
          });
          if (el('dmDedup').checked) {
            const k = mapped.map((v) => v.toLowerCase()).join('\u0001');
            if (seen.has(k)) { dups++; continue; }
            seen.add(k);
          }
          out.push(incSrc ? [f.name, ...mapped] : mapped);
        }
      });

      merged = out;
      el('dmStatFiles').textContent = String(loaded.length);
      el('dmStatCols').textContent = String(finalH.length);
      el('dmStatRows').textContent = String(Math.max(0, out.length - 1));
      el('dmStatDups').textContent = String(dups);
      renderTable(el('dmTable'), merged);
    }

    bindDropZone(el('dmDrop'), el('dmFile'), async (files) => {
      for (const f of files) {
        try { const rows = await parseFileToRows(f); if (rows.length) loaded.push({ name: f.name, rows }); } catch (e) { toast(e.message); }
      }
      rebuild();
      toast(`Merged ${loaded.length} file(s)!`);
    });

    el('dmSample').addEventListener('click', () => {
      loaded = [
        { name: 'sales_north.csv', rows: parseDelimited('Order ID,Customer,Region,Amount\nORD-101,Aarav Mehta,North,12500\nORD-102,Diya Kapoor,North,8400') },
        { name: 'sales_south.csv', rows: parseDelimited('Order ID,Amount,Customer,Region,Channel\nORD-201,19200,Ananya Nair,South,Online\nORD-102,8400,Diya Kapoor,North,Online') }
      ];
      rebuild();
      toast('Loaded 2 sample sheets with auto-aligned columns.');
    });
    el('dmClear').addEventListener('click', () => { loaded = []; rebuild(); });
    el('dmSource').addEventListener('change', rebuild);
    el('dmDedup').addEventListener('change', rebuild);
    el('dmCopy').addEventListener('click', () => copyForSheets(merged, toast));
    el('dmCsv').addEventListener('click', () => downloadCsv(merged, 'unmesskit_merged', toast));
    el('dmXlsx').addEventListener('click', () => downloadXlsx(merged, 'unmesskit_merged', 'Merged', toast));
  }

  // ==================== 3. COMPARE TWO SHEETS ====================
  function mountCompare(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div style="display:flex; justify-content:flex-end; margin-bottom:12px;">
        <button id="cmSample" class="btn btn-secondary btn-sm" type="button">Load Sample Comparison</button>
      </div>
      <div class="compare-upload-row">
        <div class="card"><h3>Sheet A (Original)</h3><div id="cmDropA" class="drop-zone compact" tabindex="0"><input id="cmFileA" type="file" accept=".csv,.tsv,.txt,.xlsx,.xls" hidden /><p class="drop-title" id="cmLabelA">📄 Drop Sheet A</p></div></div>
        <div class="card"><h3>Sheet B (Updated)</h3><div id="cmDropB" class="drop-zone compact" tabindex="0"><input id="cmFileB" type="file" accept=".csv,.tsv,.txt,.xlsx,.xls" hidden /><p class="drop-title" id="cmLabelB">📄 Drop Sheet B</p></div></div>
        <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
          <h3>Match Key Column</h3>
          <select id="cmKey" disabled><option value="">Load both sheets first...</option></select>
          <button id="cmRun" class="btn btn-primary btn-full" type="button" disabled>🔍 Compare Sheets</button>
        </div>
      </div>
      <div class="stats-bar" style="margin-top:14px;">
        <div class="stat-card"><span class="stat-label">Only in A (Missing)</span><strong class="stat-value danger" id="cmMiss">—</strong></div>
        <div class="stat-card"><span class="stat-label">Only in B (New)</span><strong class="stat-value accent" id="cmNew">—</strong></div>
        <div class="stat-card"><span class="stat-label">Changed Values</span><strong class="stat-value warn" id="cmChg">—</strong></div>
        <div class="stat-card"><span class="stat-label">Matched</span><strong class="stat-value" id="cmSame">—</strong></div>
      </div>
      <div class="card preview-card" style="margin-top:14px;">
        <div class="preview-toolbar">
          <div class="tabs" id="cmTabs">
            <button class="tab active" data-f="all" type="button">All Diffs</button>
            <button class="tab" data-f="missing" type="button">Only in A</button>
            <button class="tab" data-f="new" type="button">Only in B</button>
            <button class="tab" data-f="changed" type="button">Changed</button>
            <button class="tab" data-f="same" type="button">Matched</button>
          </div>
          <div class="export-actions">
            <button id="cmCsv" class="btn btn-secondary btn-sm" type="button" disabled>⬇ .CSV</button>
            <button id="cmXlsx" class="btn btn-primary btn-sm" type="button" disabled>⬇ .XLSX</button>
          </div>
        </div>
        <div id="cmTable" class="table-container"><div class="empty-state"><div class="empty-icon">🔍</div><h3>Upload Sheet A &amp; Sheet B</h3><p>Or click Load Sample Comparison to see missing, new, and changed rows.</p></div></div>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    let rowsA = [], rowsB = [], report = [], filter = 'all';

    function updateKeys() {
      if (!rowsA.length || !rowsB.length) return;
      const hA = rowsA[0].map((h) => String(h || '').trim());
      const hBSet = new Set(rowsB[0].map((h) => String(h || '').trim().toLowerCase()));
      const common = hA.filter((h) => h && hBSet.has(h.toLowerCase()));
      const list = common.length ? common : hA.filter(Boolean);
      el('cmKey').innerHTML = list.map((h) => `<option value="${h}">${h}</option>`).join('');
      el('cmKey').disabled = !list.length;
      el('cmRun').disabled = !list.length;
    }

    function render() {
      if (!report.length) return;
      const body = report.slice(1).filter((r) => {
        const st = r[0].toLowerCase();
        if (filter === 'all') return !st.includes('matched');
        if (filter === 'missing') return st.includes('only in a');
        if (filter === 'new') return st.includes('only in b');
        if (filter === 'changed') return st.includes('changed');
        return st.includes('matched');
      });
      renderTable(el('cmTable'), [report[0], ...body], { badgeColIndex: 0 });
    }

    function compare() {
      const key = el('cmKey').value;
      const hA = rowsA[0].map((h) => String(h || '').trim());
      const hB = rowsB[0].map((h) => String(h || '').trim());
      const iA = hA.findIndex((h) => h.toLowerCase() === key.toLowerCase());
      const iB = hB.findIndex((h) => h.toLowerCase() === key.toLowerCase());
      if (iA < 0 || iB < 0) return toast('Key column missing in one sheet.');

      const mA = new Map(), mB = new Map();
      rowsA.slice(1).forEach((r) => { const k = String(r[iA] || '').trim(); if (k) mA.set(k.toLowerCase(), { raw: k, row: r }); });
      rowsB.slice(1).forEach((r) => { const k = String(r[iB] || '').trim(); if (k) mB.set(k.toLowerCase(), { raw: k, row: r }); });
      const cols = hA.filter((h) => h && h.toLowerCase() !== key.toLowerCase() && hB.some((b) => b.toLowerCase() === h.toLowerCase()));
      const out = [['Diff Status', key, 'Changed Fields', ...cols]];
      let miss = 0, nw = 0, chg = 0, same = 0;

      mA.forEach((a, k) => {
        if (!mB.has(k)) {
          miss++;
          out.push(['Only in A (Missing)', a.raw, 'Removed in Sheet B', ...cols.map((c) => String(a.row[hA.findIndex((h) => h.toLowerCase() === c.toLowerCase())] || ''))]);
        } else {
          const b = mB.get(k), diffs = [];
          const vals = cols.map((c) => {
            const vA = String(a.row[hA.findIndex((h) => h.toLowerCase() === c.toLowerCase())] || '').trim();
            const vB = String(b.row[hB.findIndex((h) => h.toLowerCase() === c.toLowerCase())] || '').trim();
            if (vA !== vB) { diffs.push(`${c}: "${vA}" → "${vB}"`); return `${vA} → ${vB}`; }
            return vB;
          });
          if (diffs.length) { chg++; out.push(['Changed', a.raw, diffs.join(' | '), ...vals]); }
          else { same++; out.push(['Matched', a.raw, '—', ...vals]); }
        }
      });
      mB.forEach((b, k) => {
        if (!mA.has(k)) {
          nw++;
          out.push(['Only in B (New)', b.raw, 'Added in Sheet B', ...cols.map((c) => String(b.row[hB.findIndex((h) => h.toLowerCase() === c.toLowerCase())] || ''))]);
        }
      });

      report = out;
      el('cmMiss').textContent = String(miss);
      el('cmNew').textContent = String(nw);
      el('cmChg').textContent = String(chg);
      el('cmSame').textContent = String(same);
      el('cmCsv').disabled = false;
      el('cmXlsx').disabled = false;
      render();
      toast(`Found ${miss} missing, ${nw} new, ${chg} changed.`);
    }

    bindDropZone(el('cmDropA'), el('cmFileA'), async (f) => { rowsA = await parseFileToRows(f[0]); el('cmLabelA').textContent = `✅ ${f[0].name}`; updateKeys(); });
    bindDropZone(el('cmDropB'), el('cmFileB'), async (f) => { rowsB = await parseFileToRows(f[0]); el('cmLabelB').textContent = `✅ ${f[0].name}`; updateKeys(); });
    el('cmSample').addEventListener('click', () => {
      rowsA = parseDelimited('Invoice ID,Client,Amount,Status\nINV-01,Apex Traders,15000,Pending\nINV-02,BlueSky Studio,8500,Paid\nINV-03,Crest Logistics,22000,Pending\nINV-04,Delta Foods,4100,Paid');
      rowsB = parseDelimited('Invoice ID,Client,Amount,Status\nINV-01,Apex Traders,15000,Paid\nINV-02,BlueSky Studio,8500,Paid\nINV-04,Delta Foods,4600,Paid\nINV-05,Echo Retail,11800,Pending');
      el('cmLabelA').textContent = '✅ invoices_nov.csv (4 rows)';
      el('cmLabelB').textContent = '✅ invoices_dec.csv (4 rows)';
      updateKeys();
      compare();
    });
    el('cmRun').addEventListener('click', compare);
    el('cmTabs').querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => {
      filter = t.dataset.f;
      el('cmTabs').querySelectorAll('.tab').forEach((x) => x.classList.toggle('active', x === t));
      render();
    }));
    el('cmCsv').addEventListener('click', () => downloadCsv(report, 'unmesskit_diff', toast));
    el('cmXlsx').addEventListener('click', () => downloadXlsx(report, 'unmesskit_diff', 'Diff Report', toast));
  }

  // ==================== 4. SPLIT SHEET BY COLUMN ====================
  function mountSplit(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <div class="card-header-row">
              <h3>1. Master Sheet</h3>
              <button id="dsSample" class="btn btn-secondary btn-sm" type="button">Load Sample</button>
            </div>
            <div id="dsDrop" class="drop-zone" tabindex="0"><input id="dsFile" type="file" accept=".csv,.tsv,.txt,.xlsx,.xls" hidden /><div class="drop-icon">✂️</div><p class="drop-title">Drop CSV or Excel</p></div>
          </section>
          <section class="card">
            <h3>2. Split Column</h3>
            <select id="dsCol" disabled><option value="">Upload a sheet first...</option></select>
            <button id="dsWb" class="btn btn-primary btn-full" type="button" style="margin-top:12px;" disabled>⬇ Download Multi-Tab .XLSX</button>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card">
            <div class="preview-toolbar"><strong id="dsTitle">Split Groups</strong></div>
            <div id="dsGrid" class="split-groups-grid">
              <div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">✂️</div><h3>Split 1 master sheet into tabs or CSVs</h3></div>
            </div>
          </div>
        </section>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    let rows = [], groups = new Map();

    function compute() {
      const ci = +el('dsCol').value;
      const headers = rows[0];
      groups = new Map();
      rows.slice(1).forEach((r) => {
        if (!r.some((c) => String(c || '').trim() !== '')) return;
        const val = String(r[ci] || '').trim() || '(Blank)';
        if (!groups.has(val)) groups.set(val, [headers]);
        groups.get(val).push(r);
      });
      el('dsTitle').textContent = `${groups.size} Group(s) by "${headers[ci]}"`;
      el('dsWb').disabled = !groups.size;
      const grid = el('dsGrid');
      grid.innerHTML = '';
      groups.forEach((gRows, name) => {
        const card = document.createElement('div');
        card.className = 'split-group-card';
        const safe = name.replace(/[^a-z0-9_-]+/gi, '_').toLowerCase();
        card.innerHTML = `<strong>${name}</strong><span class="stat-label">${gRows.length - 1} row(s)</span><div style="display:flex;gap:6px;"><button class="btn btn-secondary btn-sm c">⬇ .CSV</button><button class="btn btn-primary btn-sm x">⬇ .XLSX</button></div>`;
        card.querySelector('.c').addEventListener('click', () => downloadCsv(gRows, `split_${safe}`, toast));
        card.querySelector('.x').addEventListener('click', () => downloadXlsx(gRows, `split_${safe}`, name, toast));
        grid.appendChild(card);
      });
    }

    function load(r) {
      if (!r.length) return;
      rows = r;
      const sel = el('dsCol');
      sel.innerHTML = r[0].map((h, i) => `<option value="${i}">${String(h || '').trim() || `Col ${i + 1}`}</option>`).join('');
      const pref = r[0].findIndex((h) => /city|region|status|dept|rep|category/i.test(String(h)));
      if (pref >= 0) sel.value = String(pref);
      sel.disabled = false;
      compute();
    }

    bindDropZone(el('dsDrop'), el('dsFile'), async (f) => { load(await parseFileToRows(f[0])); toast(`Split ${f[0].name}!`); });
    el('dsSample').addEventListener('click', () => {
      load(parseDelimited('Lead ID,Name,City,Status,Value\nL-01,Riya Sen,Mumbai,Won,45000\nL-02,Arjun Nair,Bengaluru,Follow-Up,28000\nL-03,Kabir Shah,Mumbai,Pending,19000\nL-04,Meera Iyer,Delhi,Won,62000\nL-05,Dev Patel,Bengaluru,Won,31000'));
      toast('Loaded sample sheet — split by City!');
    });
    el('dsCol').addEventListener('change', compute);
    el('dsWb').addEventListener('click', () => {
      if (typeof XLSX === 'undefined') return toast('Excel engine unavailable.');
      const wb = XLSX.utils.book_new();
      const used = new Set();
      groups.forEach((gRows, name) => {
        let t = name.replace(/[\\/*?:[\]]/g, '').trim().slice(0, 28) || 'Group';
        let n = 2;
        while (used.has(t.toLowerCase())) t = `${t.slice(0, 25)}_${n++}`;
        used.add(t.toLowerCase());
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(gRows), t);
      });
      XLSX.writeFile(wb, 'unmesskit_split_workbook.xlsx');
      toast(`Downloaded ${groups.size}-tab Excel workbook!`);
    });
  }

  // ==================== 5. CSV / EXCEL / JSON CONVERTER ====================
  function mountConvert(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="main-grid">
        <aside class="sidebar">
          <section class="card">
            <div class="card-header-row">
              <h3>1. Input File or Text</h3>
              <button id="cvSample" class="btn btn-secondary btn-sm" type="button">Load Sample JSON</button>
            </div>
            <div id="cvDrop" class="drop-zone" tabindex="0"><input id="cvFile" type="file" accept=".csv,.tsv,.xlsx,.xls,.json,.txt" hidden /><div class="drop-icon">🔄</div><p class="drop-title">Drop CSV, Excel, or JSON</p></div>
            <div class="field-group">
              <label for="cvPaste">Or paste CSV / JSON array:</label>
              <textarea id="cvPaste" class="mono" rows="5" placeholder='[{"product":"Mouse","price":799}]'></textarea>
              <button id="cvParse" class="btn btn-secondary btn-full" type="button">Load Pasted Data</button>
            </div>
          </section>
        </aside>
        <section class="workspace">
          <div class="card preview-card">
            <div class="preview-toolbar">
              <strong id="cvTitle">Converted Preview</strong>
              <div class="export-actions">
                <button id="cvCopyJ" class="btn btn-secondary btn-sm" type="button" disabled>📋 Copy JSON</button>
                <button id="cvCsv" class="btn btn-secondary btn-sm" type="button" disabled>⬇ .CSV</button>
                <button id="cvJson" class="btn btn-secondary btn-sm" type="button" disabled>⬇ .JSON</button>
                <button id="cvXlsx" class="btn btn-primary btn-sm" type="button" disabled>⬇ .XLSX</button>
              </div>
            </div>
            <div id="cvTable" class="table-container"><div class="empty-state"><div class="empty-icon">🔄</div><h3>Convert CSV ↔ Excel ↔ JSON instantly</h3></div></div>
          </div>
        </section>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    let rows = [], base = 'unmesskit_converted';

    function load(r, name) {
      if (!r.length) return;
      rows = r;
      base = (name || 'unmesskit_converted').replace(/\.[^.]+$/, '');
      el('cvTitle').textContent = `${Math.max(0, r.length - 1)} rows × ${r[0].length} columns`;
      ['cvCopyJ', 'cvCsv', 'cvJson', 'cvXlsx'].forEach((id) => (el(id).disabled = false));
      renderTable(el('cvTable'), rows);
    }

    bindDropZone(el('cvDrop'), el('cvFile'), async (f) => {
      try { load(await parseFileToRows(f[0]), f[0].name); toast(`Loaded ${f[0].name}`); } catch (e) { toast(e.message); }
    });
    el('cvParse').addEventListener('click', () => {
      const t = el('cvPaste').value.trim();
      if (!t) return;
      try { load(t.startsWith('[') || t.startsWith('{') ? jsonTextToRows(t) : parseDelimited(t), 'converted'); } catch (e) { toast(e.message); }
    });
    el('cvSample').addEventListener('click', () => {
      const j = JSON.stringify([{ product: 'Wireless Mouse', sku: 'WM-101', stock: 42, price: 799 }, { product: 'USB-C Hub', sku: 'UH-309', stock: 65, price: 1299 }], null, 2);
      el('cvPaste').value = j;
      load(jsonTextToRows(j), 'inventory');
      toast('Loaded sample JSON — export as Excel or CSV!');
    });
    el('cvCopyJ').addEventListener('click', async () => {
      await navigator.clipboard.writeText(JSON.stringify(rowsToObjects(rows), null, 2));
      toast('Copied JSON to clipboard!');
    });
    el('cvCsv').addEventListener('click', () => downloadCsv(rows, base, toast));
    el('cvJson').addEventListener('click', () => {
      window.UnmessCore.downloadBlob(JSON.stringify(rowsToObjects(rows), null, 2), `${base}.json`, 'application/json');
      toast(`Downloaded ${base}.json`);
    });
    el('cvXlsx').addEventListener('click', () => downloadXlsx(rows, base, 'Data', toast));
  }

  // ==================== 6. JSON FORMATTER & VALIDATOR ====================
  function mountJsonFmt(root, { toast }) {
    root.innerHTML = `
      <div class="card">
        <div class="preview-toolbar" style="margin-bottom:12px;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="jfPretty" class="btn btn-primary btn-sm" type="button">✨ Format (2 spaces)</button>
            <button id="jfMinify" class="btn btn-secondary btn-sm" type="button">🗜️ Minify</button>
            <button id="jfSort" class="btn btn-secondary btn-sm" type="button">🔤 Sort Keys</button>
            <button id="jfSample" class="btn btn-secondary btn-sm" type="button">Load Sample</button>
          </div>
          <div style="display:flex;gap:8px;">
            <button id="jfCopy" class="btn btn-secondary btn-sm" type="button">📋 Copy</button>
            <button id="jfDl" class="btn btn-secondary btn-sm" type="button">⬇ .JSON</button>
          </div>
        </div>
        <div id="jfStatus" class="stat-label" style="margin-bottom:8px;">Paste any JSON below to validate and format.</div>
        <textarea id="jfText" class="mono" rows="16" placeholder='{"hello":"world","items":[1,2,3]}'></textarea>
      </div>`;

    const el = (id) => root.querySelector(`#${id}`);
    function sortObj(o) {
      if (Array.isArray(o)) return o.map(sortObj);
      if (o && typeof o === 'object') {
        return Object.keys(o).sort().reduce((acc, k) => { acc[k] = sortObj(o[k]); return acc; }, {});
      }
      return o;
    }
    function process(mode) {
      try {
        let obj = JSON.parse(el('jfText').value);
        if (mode === 'sort') obj = sortObj(obj);
        el('jfText').value = mode === 'min' ? JSON.stringify(obj) : JSON.stringify(obj, null, 2);
        el('jfStatus').textContent = '✅ Valid JSON';
        el('jfStatus').style.color = 'var(--ok-text)';
      } catch (e) {
        el('jfStatus').textContent = `❌ Invalid JSON: ${e.message}`;
        el('jfStatus').style.color = 'var(--danger-text)';
      }
    }
    el('jfPretty').addEventListener('click', () => process('pretty'));
    el('jfMinify').addEventListener('click', () => process('min'));
    el('jfSort').addEventListener('click', () => process('sort'));
    el('jfSample').addEventListener('click', () => {
      el('jfText').value = '{"z_key":true,"app":"UnmessKit","features":["Data","PDF","Images"],"meta":{"private":true,"free":true}}';
      process('pretty');
    });
    el('jfCopy').addEventListener('click', async () => { await navigator.clipboard.writeText(el('jfText').value); toast('Copied JSON!'); });
    el('jfDl').addEventListener('click', () => {
      window.UnmessCore.downloadBlob(el('jfText').value, 'formatted.json', 'application/json');
      toast('Downloaded formatted.json');
    });
  }

  return { mountCleaner, mountMerge, mountCompare, mountSplit, mountConvert, mountJsonFmt };
})();
