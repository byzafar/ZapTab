(() => {
  'use strict';

  // ==================== SHARED UTILITIES ====================
  const globalToast = document.getElementById('globalToast');

  function showToast(msg) {
    globalToast.textContent = msg;
    globalToast.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      globalToast.classList.add('hidden');
    }, 3400);
  }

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
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === delimiter) {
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

  function parseFileToRows(file) {
    return new Promise((resolve, reject) => {
      const ext = file.name.split('.').pop().toLowerCase();
      if (ext === 'xlsx' || ext === 'xls') {
        if (typeof XLSX === 'undefined') {
          reject(new Error('Excel parser still loading — try again in a second.'));
          return;
        }
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const data = new Uint8Array(e.target.result);
            const wb = XLSX.read(data, { type: 'array' });
            const firstSheet = wb.Sheets[wb.SheetNames[0]];
            const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, raw: false, defval: '' });
            resolve(rows);
          } catch (err) {
            reject(err);
          }
        };
        reader.onerror = () => reject(new Error('Failed to read Excel file.'));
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
        reader.onerror = () => reject(new Error('Failed to read JSON file.'));
        reader.readAsText(file);
      } else {
        const reader = new FileReader();
        reader.onload = (e) => resolve(parseDelimited(e.target.result));
        reader.onerror = () => reject(new Error('Failed to read CSV file.'));
        reader.readAsText(file);
      }
    });
  }

  function jsonTextToRows(text) {
    const parsed = JSON.parse(text);
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    if (!arr.length || typeof arr[0] !== 'object' || arr[0] === null) {
      throw new Error('JSON must be an array of objects (e.g. [{"name":"A","amount":100}]).');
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
    const headers = rows[0].map((h, i) => (String(h || '').trim() || `Column_${i + 1}`));
    return rows.slice(1).map((row) => {
      const obj = {};
      headers.forEach((h, i) => {
        obj[h] = row[i] == null ? '' : String(row[i]);
      });
      return obj;
    });
  }

  function toCsvString(rows) {
    return rows
      .map((row) =>
        row
          .map((cell) => {
            const s = cell == null ? '' : String(cell);
            if (/[",\n\r]/.test(s)) {
              return `"${s.replace(/"/g, '""')}"`;
            }
            return s;
          })
          .join(',')
      )
      .join('\r\n');
  }

  function downloadBlob(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function downloadCsv(rows, baseName) {
    downloadBlob(toCsvString(rows), `${baseName}.csv`, 'text/csv;charset=utf-8;');
    showToast(`Downloaded ${baseName}.csv`);
  }

  function downloadXlsx(rows, baseName, sheetName = 'Sheet1') {
    if (typeof XLSX === 'undefined') {
      showToast('Excel exporter unavailable — downloading .CSV instead.');
      downloadCsv(rows, baseName);
      return;
    }
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
    XLSX.writeFile(wb, `${baseName}.xlsx`);
    showToast(`Downloaded ${baseName}.xlsx`);
  }

  async function copyRowsForSheets(rows) {
    const tsv = rows
      .map((row) => row.map((c) => String(c == null ? '' : c).replace(/[\t\r\n]+/g, ' ')).join('\t'))
      .join('\n');
    try {
      await navigator.clipboard.writeText(tsv);
      showToast('Copied! Open Google Sheets or Excel and press Ctrl+V / Cmd+V.');
    } catch {
      showToast('Clipboard blocked — use .CSV or .XLSX download instead.');
    }
  }

  function bindDropZone(zoneEl, inputEl, onFiles) {
    zoneEl.addEventListener('click', () => inputEl.click());
    zoneEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        inputEl.click();
      }
    });
    zoneEl.addEventListener('dragover', (e) => {
      e.preventDefault();
      zoneEl.classList.add('drag-over');
    });
    zoneEl.addEventListener('dragleave', () => zoneEl.classList.remove('drag-over'));
    zoneEl.addEventListener('drop', (e) => {
      e.preventDefault();
      zoneEl.classList.remove('drag-over');
      if (e.dataTransfer.files && e.dataTransfer.files.length) {
        onFiles(Array.from(e.dataTransfer.files));
      }
    });
    inputEl.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length) {
        onFiles(Array.from(e.target.files));
        inputEl.value = '';
      }
    });
  }

  function renderSimpleTable(container, rows, options = {}) {
    const { fixedMap = null, badgeColIndex = -1, emptyHtml = '' } = options;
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
    const maxPreview = Math.min(body.length, 500);
    for (let i = 0; i < maxPreview; i++) {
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
        if (fixedMap && fixedMap.has(`${i + 1}:${c}`)) {
          td.className = 'cell-fixed';
        }
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }

    table.appendChild(tbody);
    container.innerHTML = '';
    container.appendChild(table);
  }

  // ==================== NAVIGATION ====================
  document.querySelectorAll('.cat-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.category;
      document.querySelectorAll('.cat-btn').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.category-panel').forEach((p) => {
        p.classList.toggle('active', p.id === `category-${target}`);
      });
    });
  });

  document.querySelectorAll('.tool-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      const target = pill.dataset.tool;
      document.querySelectorAll('.tool-pill').forEach((p) => {
        const active = p === pill;
        p.classList.toggle('active', active);
        p.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll('.tool-panel').forEach((panel) => {
        panel.classList.toggle('active', panel.id === `tool-${target}`);
      });
    });
  });

  // ==================== TOOL 1: AUTO-CLEANER ====================
  (() => {
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const pasteInput = document.getElementById('pasteInput');
    const parsePasteBtn = document.getElementById('parsePasteBtn');
    const loadSampleBtn = document.getElementById('loadSampleBtn');
    const cleanBtn = document.getElementById('cleanBtn');
    const selectAllRulesBtn = document.getElementById('selectAllRulesBtn');

    const ruleTrim = document.getElementById('ruleTrim');
    const ruleEmpty = document.getElementById('ruleEmpty');
    const ruleDedup = document.getElementById('ruleDedup');
    const dedupColWrap = document.getElementById('dedupColWrap');
    const dedupColSelect = document.getElementById('dedupColSelect');
    const ruleDates = document.getElementById('ruleDates');
    const ruleCurrency = document.getElementById('ruleCurrency');
    const ruleEmail = document.getElementById('ruleEmail');
    const ruleTitleCase = document.getElementById('ruleTitleCase');

    const statRows = document.getElementById('statRows');
    const statDups = document.getElementById('statDups');
    const statEmpty = document.getElementById('statEmpty');
    const statFixed = document.getElementById('statFixed');

    const tabCleaned = document.getElementById('tabCleaned');
    const tabOriginal = document.getElementById('tabOriginal');
    const copySheetsBtn = document.getElementById('copySheetsBtn');
    const downloadCsvBtn = document.getElementById('downloadCsvBtn');
    const downloadXlsxBtn = document.getElementById('downloadXlsxBtn');
    const tableContainer = document.getElementById('tableContainer');

    let rawRows = [];
    let cleanedRows = [];
    let fixedMap = new Set();
    let activeTab = 'cleaned';
    let currentFileName = 'unmesskit_cleaned';

    const SAMPLE_CSV = [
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

    function tryStandardizeDate(val) {
      const s = val.trim();
      if (!s || s.length < 6 || s.length > 32) return val;
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

      let m = s.match(/^(\d{4})[\/](\d{1,2})[\/](\d{1,2})$/);
      if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;

      m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
      if (m) {
        const p1 = parseInt(m[1], 10);
        const p2 = parseInt(m[2], 10);
        let day = p1;
        let month = p2;
        if (p2 > 12 && p1 <= 12) {
          month = p1;
          day = p2;
        }
        if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
          return `${m[3]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        }
      }

      if (/[a-zA-Z]{3,}/.test(s) && /\d{4}/.test(s)) {
        const parsed = new Date(s);
        if (!Number.isNaN(parsed.getTime())) {
          const y = parsed.getFullYear();
          if (y >= 1900 && y <= 2100) {
            return `${y}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
          }
        }
      }
      return val;
    }

    function tryCleanCurrency(val) {
      const s = val.trim();
      if (!s) return val;
      const currencyRegex = /^(?:[₹$€£]|Rs\.?|INR|USD|EUR)?\s*-?\s*\d{1,3}(?:,\d{3})*(?:\.\d+)?\s*(?:INR|USD|EUR)?$/i;
      const plainCurrencySymbol = /[₹$€£]|Rs\.?|INR|USD|EUR/i;
      const commaNumber = /^-?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/;
      if ((plainCurrencySymbol.test(s) && /\d/.test(s) && currencyRegex.test(s)) || commaNumber.test(s)) {
        const cleaned = s.replace(/[₹$€£,\s]|Rs\.?|INR|USD|EUR/gi, '');
        if (/^-?\d+(\.\d+)?$/.test(cleaned)) return cleaned;
      }
      return val;
    }

    function tryNormalizeEmail(val) {
      const s = val.trim();
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s.toLowerCase() : val;
    }

    function toTitleCase(val) {
      const s = val.trim();
      if (!s || /@|https?:\/\/|^\d[\d.\-]*$|^[A-Z0-9\-_]+$/.test(s)) return val;
      return s.toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase());
    }

    function populateDedupColumns(headers) {
      const prev = dedupColSelect.value;
      dedupColSelect.innerHTML = '<option value="__ALL__">Entire Row (Exact Match)</option>';
      headers.forEach((h, idx) => {
        const opt = document.createElement('option');
        opt.value = String(idx);
        opt.textContent = `Column: ${(h || '').trim() || `Column ${idx + 1}`}`;
        dedupColSelect.appendChild(opt);
      });
      if ([...dedupColSelect.options].some((o) => o.value === prev)) dedupColSelect.value = prev;
    }

    function render() {
      const rows = activeTab === 'cleaned' ? cleanedRows : rawRows;
      renderSimpleTable(tableContainer, rows, {
        fixedMap: activeTab === 'cleaned' ? fixedMap : null,
        emptyHtml: `<div class="empty-state"><div class="empty-icon">🧹</div><h3>Drop a file or load a sample</h3><p>Green cells show every value automatically fixed by your rules.</p></div>`
      });
    }

    function runClean() {
      if (!rawRows.length) return;
      let emptyRemoved = 0;
      let dupsRemoved = 0;
      let cellsFixed = 0;
      fixedMap = new Set();

      const step1 = rawRows.map((row) =>
        row.map((origCell) => {
          const orig = origCell == null ? '' : String(origCell);
          let val = orig;
          if (ruleTrim.checked) val = val.replace(/\s+/g, ' ').trim();
          if (ruleEmail.checked) val = tryNormalizeEmail(val);
          if (ruleDates.checked) val = tryStandardizeDate(val);
          if (ruleCurrency.checked) val = tryCleanCurrency(val);
          if (ruleTitleCase.checked) val = toTitleCase(val);
          return { orig, val, changed: val !== orig };
        })
      );

      let step2 = step1;
      if (ruleEmpty.checked) {
        step2 = step1.filter((row, idx) => {
          if (idx === 0) return true;
          const has = row.some((c) => c.val.trim() !== '');
          if (!has) emptyRemoved++;
          return has;
        });
      }

      let keptColIndices = step2[0] ? step2[0].map((_, i) => i) : [];
      if (ruleEmpty.checked && step2.length > 0) {
        const nonEmpty = keptColIndices.filter((colIdx) =>
          step2.some((row) => row[colIdx] && row[colIdx].val.trim() !== '')
        );
        if (nonEmpty.length > 0) keptColIndices = nonEmpty;
      }

      const step3 = step2.map((row) => keptColIndices.map((idx) => row[idx]));
      const seen = new Set();
      const step4 = [];
      const dedupCol = dedupColSelect.value;

      step3.forEach((row, idx) => {
        if (idx === 0 || !ruleDedup.checked) {
          step4.push(row);
          return;
        }
        let key;
        if (dedupCol === '__ALL__') {
          key = row.map((c) => c.val.toLowerCase()).join('\u0001');
        } else {
          const mapped = keptColIndices.indexOf(parseInt(dedupCol, 10));
          key = mapped >= 0 && row[mapped] ? row[mapped].val.toLowerCase() : row.map((c) => c.val).join('\u0001');
        }
        if (seen.has(key)) dupsRemoved++;
        else {
          seen.add(key);
          step4.push(row);
        }
      });

      cleanedRows = step4.map((row, rIdx) =>
        row.map((cell, cIdx) => {
          if (cell.changed) {
            cellsFixed++;
            fixedMap.add(`${rIdx}:${cIdx}`);
          }
          return cell.val;
        })
      );

      statRows.textContent = `${Math.max(0, rawRows.length - 1)} → ${Math.max(0, cleanedRows.length - 1)}`;
      statDups.textContent = String(dupsRemoved);
      statEmpty.textContent = String(emptyRemoved);
      statFixed.textContent = String(cellsFixed);
      render();
    }

    function loadRows(rows, filename) {
      if (!rows || !rows.length) {
        showToast('No rows found in that input.');
        return;
      }
      rawRows = rows;
      currentFileName = (filename || 'unmesskit_cleaned').replace(/\.[^.]+$/, '');
      populateDedupColumns(rawRows[0] || []);
      cleanBtn.disabled = false;
      copySheetsBtn.disabled = false;
      downloadCsvBtn.disabled = false;
      downloadXlsxBtn.disabled = false;
      runClean();
      showToast(`Loaded ${Math.max(0, rawRows.length - 1)} rows and auto-cleaned!`);
    }

    bindDropZone(dropZone, fileInput, async (files) => {
      try {
        const rows = await parseFileToRows(files[0]);
        loadRows(rows, files[0].name);
      } catch (err) {
        showToast(err.message);
      }
    });

    parsePasteBtn.addEventListener('click', () => {
      const text = pasteInput.value.trim();
      if (!text) return showToast('Paste some CSV or table text first.');
      loadRows(parseDelimited(text), 'pasted_data');
    });

    loadSampleBtn.addEventListener('click', () => {
      pasteInput.value = SAMPLE_CSV;
      loadRows(parseDelimited(SAMPLE_CSV), 'sample_messy_invoices');
    });

    cleanBtn.addEventListener('click', () => {
      runClean();
      showToast('Re-cleaned data with updated rules.');
    });

    [ruleTrim, ruleEmpty, ruleDedup, ruleDates, ruleCurrency, ruleEmail, ruleTitleCase, dedupColSelect].forEach((el) => {
      el.addEventListener('change', () => {
        dedupColWrap.style.display = ruleDedup.checked ? 'flex' : 'none';
        if (rawRows.length) runClean();
      });
    });

    selectAllRulesBtn.addEventListener('click', () => {
      ruleTrim.checked = true;
      ruleEmpty.checked = true;
      ruleDedup.checked = true;
      ruleDates.checked = true;
      ruleCurrency.checked = true;
      ruleEmail.checked = true;
      ruleTitleCase.checked = false;
      dedupColSelect.value = '__ALL__';
      dedupColWrap.style.display = 'flex';
      if (rawRows.length) runClean();
    });

    tabCleaned.addEventListener('click', () => {
      activeTab = 'cleaned';
      tabCleaned.classList.add('active');
      tabCleaned.setAttribute('aria-selected', 'true');
      tabOriginal.classList.remove('active');
      tabOriginal.setAttribute('aria-selected', 'false');
      render();
    });

    tabOriginal.addEventListener('click', () => {
      activeTab = 'original';
      tabOriginal.classList.add('active');
      tabOriginal.setAttribute('aria-selected', 'true');
      tabCleaned.classList.remove('active');
      tabCleaned.setAttribute('aria-selected', 'false');
      render();
    });

    copySheetsBtn.addEventListener('click', () => copyRowsForSheets(cleanedRows));
    downloadCsvBtn.addEventListener('click', () => downloadCsv(cleanedRows, `${currentFileName}_cleaned`));
    downloadXlsxBtn.addEventListener('click', () => downloadXlsx(cleanedRows, `${currentFileName}_cleaned`, 'Cleaned'));
  })();

  // ==================== TOOL 2: MERGE SHEETS ====================
  (() => {
    const dropZone = document.getElementById('mergeDropZone');
    const fileInput = document.getElementById('mergeFileInput');
    const fileListEl = document.getElementById('mergeFileList');
    const clearBtn = document.getElementById('mergeClearBtn');
    const sampleBtn = document.getElementById('mergeSampleBtn');
    const addSourceCb = document.getElementById('mergeAddSource');
    const dedupCb = document.getElementById('mergeDedup');

    const statFiles = document.getElementById('mergeStatFiles');
    const statCols = document.getElementById('mergeStatCols');
    const statRows = document.getElementById('mergeStatRows');
    const statDups = document.getElementById('mergeStatDups');

    const copyBtn = document.getElementById('mergeCopyBtn');
    const csvBtn = document.getElementById('mergeCsvBtn');
    const xlsxBtn = document.getElementById('mergeXlsxBtn');
    const tableContainer = document.getElementById('mergeTableContainer');

    let loadedFiles = []; // { name, rows }
    let mergedRows = [];

    function rebuildMerge() {
      fileListEl.innerHTML = '';
      loadedFiles.forEach((f) => {
        const li = document.createElement('li');
        li.className = 'file-chip';
        li.innerHTML = `<span class="file-chip-name">${f.name}</span><span class="file-chip-meta">${Math.max(0, f.rows.length - 1)} rows</span>`;
        fileListEl.appendChild(li);
      });

      const hasFiles = loadedFiles.length > 0;
      clearBtn.disabled = !hasFiles;
      copyBtn.disabled = !hasFiles;
      csvBtn.disabled = !hasFiles;
      xlsxBtn.disabled = !hasFiles;

      if (!hasFiles) {
        mergedRows = [];
        statFiles.textContent = '0';
        statCols.textContent = '—';
        statRows.textContent = '—';
        statDups.textContent = '—';
        renderSimpleTable(tableContainer, [], {
          emptyHtml: `<div class="empty-state"><div class="empty-icon">🔗</div><h3>No files added yet</h3><p>Drop multiple CSV/Excel files on the left or click <strong>Load 2 Sample Sheets</strong>.</p></div>`
        });
        return;
      }

      // Union all headers in order of appearance
      const masterHeaders = [];
      const headerSet = new Set();
      loadedFiles.forEach((f) => {
        (f.rows[0] || []).forEach((h) => {
          const cleanH = String(h || '').trim();
          if (cleanH && !headerSet.has(cleanH.toLowerCase())) {
            headerSet.add(cleanH.toLowerCase());
            masterHeaders.push(cleanH);
          }
        });
      });

      const includeSource = addSourceCb.checked;
      const finalHeaders = includeSource ? ['Source File', ...masterHeaders] : [...masterHeaders];
      const out = [finalHeaders];
      const seen = new Set();
      let dupsDropped = 0;

      loadedFiles.forEach((f) => {
        const fHeaders = (f.rows[0] || []).map((h) => String(h || '').trim().toLowerCase());
        for (let r = 1; r < f.rows.length; r++) {
          const row = f.rows[r];
          if (!row.some((c) => String(c || '').trim() !== '')) continue;

          const mapped = masterHeaders.map((mh) => {
            const idx = fHeaders.indexOf(mh.toLowerCase());
            return idx >= 0 && row[idx] != null ? String(row[idx]).trim() : '';
          });

          if (dedupCb.checked) {
            const key = mapped.map((v) => v.toLowerCase()).join('\u0001');
            if (seen.has(key)) {
              dupsDropped++;
              continue;
            }
            seen.add(key);
          }

          out.push(includeSource ? [f.name, ...mapped] : mapped);
        }
      });

      mergedRows = out;
      statFiles.textContent = String(loadedFiles.length);
      statCols.textContent = String(finalHeaders.length);
      statRows.textContent = String(Math.max(0, out.length - 1));
      statDups.textContent = String(dupsDropped);
      renderSimpleTable(tableContainer, mergedRows);
    }

    bindDropZone(dropZone, fileInput, async (files) => {
      for (const file of files) {
        try {
          const rows = await parseFileToRows(file);
          if (rows.length) loadedFiles.push({ name: file.name, rows });
        } catch (err) {
          showToast(`Error reading ${file.name}: ${err.message}`);
        }
      }
      rebuildMerge();
      showToast(`Merged ${loadedFiles.length} file(s) into ${Math.max(0, mergedRows.length - 1)} rows.`);
    });

    sampleBtn.addEventListener('click', () => {
      loadedFiles = [
        {
          name: 'sales_north_jan.csv',
          rows: parseDelimited(
            'Order ID,Customer,Region,Amount\nORD-101,Aarav Mehta,North,12500\nORD-102,Diya Kapoor,North,8400\nORD-103,Rohan Verma,North,5200'
          )
        },
        {
          name: 'sales_south_jan.csv',
          rows: parseDelimited(
            'Order ID,Amount,Customer,Region,Channel\nORD-201,19200,Ananya Nair,South,Online\nORD-202,7600,Karthik Rao,South,Direct\nORD-102,8400,Diya Kapoor,North,Online'
          )
        }
      ];
      rebuildMerge();
      showToast('Loaded 2 sample sheets (notice columns were in different orders — auto-aligned!).');
    });

    clearBtn.addEventListener('click', () => {
      loadedFiles = [];
      rebuildMerge();
    });

    addSourceCb.addEventListener('change', rebuildMerge);
    dedupCb.addEventListener('change', rebuildMerge);
    copyBtn.addEventListener('click', () => copyRowsForSheets(mergedRows));
    csvBtn.addEventListener('click', () => downloadCsv(mergedRows, 'unmesskit_merged'));
    xlsxBtn.addEventListener('click', () => downloadXlsx(mergedRows, 'unmesskit_merged', 'Merged'));
  })();

  // ==================== TOOL 3: COMPARE TWO SHEETS ====================
  (() => {
    const dropA = document.getElementById('compareDropA');
    const fileA = document.getElementById('compareFileA');
    const labelA = document.getElementById('compareLabelA');
    const dropB = document.getElementById('compareDropB');
    const fileB = document.getElementById('compareFileB');
    const labelB = document.getElementById('compareLabelB');
    const keySelect = document.getElementById('compareKeySelect');
    const runBtn = document.getElementById('runCompareBtn');
    const sampleBtn = document.getElementById('compareSampleBtn');

    const statMissing = document.getElementById('cmpStatMissing');
    const statNew = document.getElementById('cmpStatNew');
    const statChanged = document.getElementById('cmpStatChanged');
    const statSame = document.getElementById('cmpStatSame');

    const filterTabs = document.getElementById('compareFilterTabs');
    const csvBtn = document.getElementById('cmpCsvBtn');
    const xlsxBtn = document.getElementById('cmpXlsxBtn');
    const tableContainer = document.getElementById('compareTableContainer');

    let rowsA = [];
    let rowsB = [];
    let reportRows = [];
    let currentFilter = 'all';

    function updateKeyOptions() {
      if (!rowsA.length || !rowsB.length) return;
      const headersA = rowsA[0].map((h) => String(h || '').trim());
      const headersBSet = new Set(rowsB[0].map((h) => String(h || '').trim().toLowerCase()));
      const common = headersA.filter((h) => h && headersBSet.has(h.toLowerCase()));

      keySelect.innerHTML = '';
      const list = common.length ? common : headersA.filter(Boolean);
      list.forEach((h) => {
        const opt = document.createElement('option');
        opt.value = h;
        opt.textContent = h;
        keySelect.appendChild(opt);
      });
      keySelect.disabled = !list.length;
      runBtn.disabled = !list.length;
    }

    function renderFiltered() {
      if (!reportRows.length) return;
      const header = reportRows[0];
      const filtered = reportRows.slice(1).filter((r) => {
        const st = r[0].toLowerCase();
        if (currentFilter === 'all') return !st.includes('matched');
        if (currentFilter === 'missing') return st.includes('only in a');
        if (currentFilter === 'new') return st.includes('only in b');
        if (currentFilter === 'changed') return st.includes('changed');
        if (currentFilter === 'same') return st.includes('matched');
        return true;
      });

      renderSimpleTable(tableContainer, [header, ...filtered], {
        badgeColIndex: 0,
        emptyHtml: `<div class="empty-state"><div class="empty-icon">✅</div><h3>No rows in this filter</h3></div>`
      });
    }

    function runCompare() {
      if (!rowsA.length || !rowsB.length) return;
      const keyName = keySelect.value;
      const hA = rowsA[0].map((h) => String(h || '').trim());
      const hB = rowsB[0].map((h) => String(h || '').trim());
      const idxA = hA.findIndex((h) => h.toLowerCase() === keyName.toLowerCase());
      const idxB = hB.findIndex((h) => h.toLowerCase() === keyName.toLowerCase());
      if (idxA < 0 || idxB < 0) {
        showToast(`Column "${keyName}" not found in both sheets.`);
        return;
      }

      const mapA = new Map();
      rowsA.slice(1).forEach((r) => {
        const k = String(r[idxA] || '').trim();
        if (k) mapA.set(k.toLowerCase(), { rawKey: k, row: r });
      });

      const mapB = new Map();
      rowsB.slice(1).forEach((r) => {
        const k = String(r[idxB] || '').trim();
        if (k) mapB.set(k.toLowerCase(), { rawKey: k, row: r });
      });

      const commonCols = hA.filter((h) => h && h.toLowerCase() !== keyName.toLowerCase() && hB.some((hb) => hb.toLowerCase() === h.toLowerCase()));
      const out = [['Diff Status', keyName, 'Changed Fields', ...commonCols]];

      let cMissing = 0;
      let cNew = 0;
      let cChanged = 0;
      let cSame = 0;

      mapA.forEach((itemA, k) => {
        if (!mapB.has(k)) {
          cMissing++;
          const vals = commonCols.map((col) => {
            const ci = hA.findIndex((h) => h.toLowerCase() === col.toLowerCase());
            return ci >= 0 ? String(itemA.row[ci] || '').trim() : '';
          });
          out.push(['Only in A (Missing)', itemA.rawKey, 'Removed in Sheet B', ...vals]);
        } else {
          const itemB = mapB.get(k);
          const diffs = [];
          const vals = commonCols.map((col) => {
            const ciA = hA.findIndex((h) => h.toLowerCase() === col.toLowerCase());
            const ciB = hB.findIndex((h) => h.toLowerCase() === col.toLowerCase());
            const vA = ciA >= 0 ? String(itemA.row[ciA] || '').trim() : '';
            const vB = ciB >= 0 ? String(itemB.row[ciB] || '').trim() : '';
            if (vA !== vB) {
              diffs.push(`${col}: "${vA}" → "${vB}"`);
              return `${vA} → ${vB}`;
            }
            return vB;
          });
          if (diffs.length) {
            cChanged++;
            out.push(['Changed', itemA.rawKey, diffs.join(' | '), ...vals]);
          } else {
            cSame++;
            out.push(['Matched', itemA.rawKey, '—', ...vals]);
          }
        }
      });

      mapB.forEach((itemB, k) => {
        if (!mapA.has(k)) {
          cNew++;
          const vals = commonCols.map((col) => {
            const ci = hB.findIndex((h) => h.toLowerCase() === col.toLowerCase());
            return ci >= 0 ? String(itemB.row[ci] || '').trim() : '';
          });
          out.push(['Only in B (New)', itemB.rawKey, 'Added in Sheet B', ...vals]);
        }
      });

      reportRows = out;
      statMissing.textContent = String(cMissing);
      statNew.textContent = String(cNew);
      statChanged.textContent = String(cChanged);
      statSame.textContent = String(cSame);

      csvBtn.disabled = false;
      xlsxBtn.disabled = false;
      renderFiltered();
      showToast(`Compared by "${keyName}": ${cMissing} missing, ${cNew} new, ${cChanged} changed.`);
    }

    bindDropZone(dropA, fileA, async (files) => {
      try {
        rowsA = await parseFileToRows(files[0]);
        labelA.textContent = `✅ ${files[0].name} (${Math.max(0, rowsA.length - 1)} rows)`;
        updateKeyOptions();
      } catch (err) {
        showToast(err.message);
      }
    });

    bindDropZone(dropB, fileB, async (files) => {
      try {
        rowsB = await parseFileToRows(files[0]);
        labelB.textContent = `✅ ${files[0].name} (${Math.max(0, rowsB.length - 1)} rows)`;
        updateKeyOptions();
      } catch (err) {
        showToast(err.message);
      }
    });

    sampleBtn.addEventListener('click', () => {
      rowsA = parseDelimited(
        'Invoice ID,Client,Amount,Status\nINV-01,Apex Traders,15000,Pending\nINV-02,BlueSky Studio,8500,Paid\nINV-03,Crest Logistics,22000,Pending\nINV-04,Delta Foods,4100,Paid'
      );
      rowsB = parseDelimited(
        'Invoice ID,Client,Amount,Status\nINV-01,Apex Traders,15000,Paid\nINV-02,BlueSky Studio,8500,Paid\nINV-04,Delta Foods,4600,Paid\nINV-05,Echo Retail,11800,Pending'
      );
      labelA.textContent = '✅ invoices_november.csv (4 rows)';
      labelB.textContent = '✅ invoices_december.csv (4 rows)';
      updateKeyOptions();
      runCompare();
    });

    runBtn.addEventListener('click', runCompare);

    filterTabs.querySelectorAll('.tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        currentFilter = tab.dataset.filter;
        filterTabs.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t === tab));
        renderFiltered();
      });
    });

    csvBtn.addEventListener('click', () => downloadCsv(reportRows, 'unmesskit_compare_report'));
    xlsxBtn.addEventListener('click', () => downloadXlsx(reportRows, 'unmesskit_compare_report', 'Diff Report'));
  })();

  // ==================== TOOL 4: SPLIT SHEET BY COLUMN ====================
  (() => {
    const dropZone = document.getElementById('splitDropZone');
    const fileInput = document.getElementById('splitFileInput');
    const sampleBtn = document.getElementById('splitSampleBtn');
    const colSelect = document.getElementById('splitColSelect');
    const exportWbBtn = document.getElementById('splitExportWorkbookBtn');
    const summaryTitle = document.getElementById('splitSummaryTitle');
    const groupsContainer = document.getElementById('splitGroupsContainer');

    let sourceRows = [];
    let groupsMap = new Map();

    function computeGroups() {
      if (!sourceRows.length) return;
      const colIdx = parseInt(colSelect.value, 10);
      const headers = sourceRows[0];
      groupsMap = new Map();

      sourceRows.slice(1).forEach((row) => {
        if (!row.some((c) => String(c || '').trim() !== '')) return;
        const val = String(row[colIdx] || '').trim() || '(Blank)';
        if (!groupsMap.has(val)) groupsMap.set(val, [headers]);
        groupsMap.get(val).push(row);
      });

      summaryTitle.textContent = `Split into ${groupsMap.size} Group(s) by "${headers[colIdx]}"`;
      exportWbBtn.disabled = groupsMap.size === 0;
      groupsContainer.innerHTML = '';

      groupsMap.forEach((rows, groupName) => {
        const card = document.createElement('div');
        card.className = 'split-group-card';
        const safeName = groupName.replace(/[^a-z0-9_\-]+/gi, '_').toLowerCase();
        card.innerHTML = `
          <div class="split-group-title">${groupName}</div>
          <div class="split-group-count">${rows.length - 1} row(s)</div>
          <div style="display:flex; gap:6px; margin-top:4px;">
            <button class="btn btn-secondary btn-sm dl-csv" type="button">⬇ .CSV</button>
            <button class="btn btn-primary btn-sm dl-xlsx" type="button">⬇ .XLSX</button>
          </div>
        `;
        card.querySelector('.dl-csv').addEventListener('click', () => downloadCsv(rows, `split_${safeName}`));
        card.querySelector('.dl-xlsx').addEventListener('click', () => downloadXlsx(rows, `split_${safeName}`, groupName));
        groupsContainer.appendChild(card);
      });
    }

    function loadMaster(rows) {
      if (!rows.length) return;
      sourceRows = rows;
      colSelect.innerHTML = '';
      rows[0].forEach((h, i) => {
        const opt = document.createElement('option');
        opt.value = String(i);
        opt.textContent = String(h || '').trim() || `Column ${i + 1}`;
        colSelect.appendChild(opt);
      });
      // Auto-pick a sensible grouping column if present (e.g. Region, City, Status)
      const preferredIdx = rows[0].findIndex((h) => /region|city|status|dept|department|rep|category/i.test(String(h)));
      if (preferredIdx >= 0) colSelect.value = String(preferredIdx);
      colSelect.disabled = false;
      computeGroups();
    }

    bindDropZone(dropZone, fileInput, async (files) => {
      try {
        const rows = await parseFileToRows(files[0]);
        loadMaster(rows);
        showToast(`Loaded ${files[0].name} and split into ${groupsMap.size} groups.`);
      } catch (err) {
        showToast(err.message);
      }
    });

    sampleBtn.addEventListener('click', () => {
      const sample = parseDelimited(
        'Lead ID,Name,City,Status,Deal Value\nL-01,Riya Sen,Mumbai,Won,45000\nL-02,Arjun Nair,Bengaluru,Follow-Up,28000\nL-03,Kabir Shah,Mumbai,Pending,19000\nL-04,Meera Iyer,Delhi,Won,62000\nL-05,Dev Patel,Bengaluru,Won,31000\nL-06,Sana Khan,Delhi,Follow-Up,24000'
      );
      loadMaster(sample);
      showToast('Loaded sample master sheet — try changing the split column!');
    });

    colSelect.addEventListener('change', computeGroups);

    exportWbBtn.addEventListener('click', () => {
      if (!groupsMap.size) return;
      if (typeof XLSX === 'undefined') {
        showToast('Excel exporter unavailable — download individual CSVs instead.');
        return;
      }
      const wb = XLSX.utils.book_new();
      const usedNames = new Set();
      groupsMap.forEach((rows, groupName) => {
        let tabName = groupName.replace(/[\\/*?:[\]]/g, '').trim().slice(0, 28) || 'Group';
        let counter = 2;
        while (usedNames.has(tabName.toLowerCase())) {
          tabName = `${tabName.slice(0, 25)}_${counter++}`;
        }
        usedNames.add(tabName.toLowerCase());
        const ws = XLSX.utils.aoa_to_sheet(rows);
        XLSX.utils.book_append_sheet(wb, ws, tabName);
      });
      XLSX.writeFile(wb, 'unmesskit_split_workbook.xlsx');
      showToast(`Downloaded multi-tab Excel workbook with ${groupsMap.size} sheets!`);
    });
  })();

  // ==================== TOOL 5: FORMAT CONVERTER ====================
  (() => {
    const dropZone = document.getElementById('convertDropZone');
    const fileInput = document.getElementById('convertFileInput');
    const pasteInput = document.getElementById('convertPasteInput');
    const parseBtn = document.getElementById('convertParseBtn');
    const sampleBtn = document.getElementById('convertSampleBtn');
    const statusTitle = document.getElementById('convertStatusTitle');
    const copyJsonBtn = document.getElementById('convCopyJsonBtn');
    const csvBtn = document.getElementById('convCsvBtn');
    const jsonBtn = document.getElementById('convJsonBtn');
    const xlsxBtn = document.getElementById('convXlsxBtn');
    const tableContainer = document.getElementById('convertTableContainer');

    let convRows = [];
    let convBaseName = 'unmesskit_converted';

    function loadConverted(rows, name) {
      if (!rows.length) return;
      convRows = rows;
      convBaseName = (name || 'unmesskit_converted').replace(/\.[^.]+$/, '');
      statusTitle.textContent = `Ready to Export (${Math.max(0, rows.length - 1)} rows × ${rows[0].length} columns)`;
      copyJsonBtn.disabled = false;
      csvBtn.disabled = false;
      jsonBtn.disabled = false;
      xlsxBtn.disabled = false;
      renderSimpleTable(tableContainer, convRows);
    }

    bindDropZone(dropZone, fileInput, async (files) => {
      try {
        const rows = await parseFileToRows(files[0]);
        loadConverted(rows, files[0].name);
        showToast(`Loaded ${files[0].name} — ready to export as CSV, Excel, or JSON!`);
      } catch (err) {
        showToast(err.message);
      }
    });

    parseBtn.addEventListener('click', () => {
      const text = pasteInput.value.trim();
      if (!text) return showToast('Paste CSV or JSON text first.');
      try {
        const rows = text.startsWith('[') || text.startsWith('{') ? jsonTextToRows(text) : parseDelimited(text);
        loadConverted(rows, 'pasted_converted');
        showToast('Parsed data — pick any export format on the right!');
      } catch (err) {
        showToast(err.message);
      }
    });

    sampleBtn.addEventListener('click', () => {
      const sampleJson = JSON.stringify(
        [
          { product: 'Wireless Mouse', sku: 'WM-101', stock: 42, price_inr: 799 },
          { product: 'Mechanical Keyboard', sku: 'MK-204', stock: 18, price_inr: 3499 },
          { product: 'USB-C Hub', sku: 'UH-309', stock: 65, price_inr: 1299 }
        ],
        null,
        2
      );
      pasteInput.value = sampleJson;
      loadConverted(jsonTextToRows(sampleJson), 'sample_inventory');
      showToast('Loaded sample JSON — export as .XLSX or .CSV in 1 click!');
    });

    copyJsonBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(JSON.stringify(rowsToObjects(convRows), null, 2));
        showToast('Copied clean JSON to clipboard!');
      } catch {
        showToast('Clipboard blocked — use Download .JSON instead.');
      }
    });

    csvBtn.addEventListener('click', () => downloadCsv(convRows, convBaseName));
    jsonBtn.addEventListener('click', () => {
      const jsonStr = JSON.stringify(rowsToObjects(convRows), null, 2);
      downloadBlob(jsonStr, `${convBaseName}.json`, 'application/json;charset=utf-8;');
      showToast(`Downloaded ${convBaseName}.json`);
    });
    xlsxBtn.addEventListener('click', () => downloadXlsx(convRows, convBaseName, 'Data'));
  })();
})();
