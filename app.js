(() => {
  'use strict';

  // DOM elements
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
  const statusToast = document.getElementById('statusToast');
  const tableContainer = document.getElementById('tableContainer');

  // State
  let rawRows = [];
  let cleanedRows = [];
  let fixedMap = new Set(); // "rowIndex:colIndex" in cleanedRows
  let activeTab = 'cleaned';
  let currentFileName = 'sheetclean_output';

  const SAMPLE_CSV = [
    'Invoice ID, Client Name , Date, Amount , Email , Status',
    'INV-1001,  rahul sharma  , 31/12/2026, ₹ 1,450.00 , RAHUL.SHARMA@GMAIL.COM , Paid',
    'INV-1002,   priya   patel, Dec 28 2026, $2,300.50,  Priya@Company.IN , Pending',
    ',,,,,',
    'INV-1001,  rahul sharma  , 31/12/2026, ₹ 1,450.00 , RAHUL.SHARMA@GMAIL.COM , Paid',
    'INV-1003, amit verma, 2026-12-25, Rs. 890, amit.v@outlook.com,  paid ',
    'INV-1004, NEHA GUPTA, 15-12-2026, € 420.75, neha.gupta@work.co , Overdue',
    '   ,   ,   ,   ,   ,   ',
    'INV-1005,   vikram   singh, 12/05/2026, ₹12,500, VIKRAM@DOMAIN.COM, Pending'
  ].join('\n');

  // Utilities
  function showToast(msg) {
    statusToast.textContent = msg;
    statusToast.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      statusToast.classList.add('hidden');
    }, 3200);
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

    // Normalize column count across all rows
    const maxCols = rows.reduce((max, r) => Math.max(max, r.length), 0);
    return rows.map((r) => {
      const copy = r.slice();
      while (copy.length < maxCols) copy.push('');
      return copy;
    });
  }

  function tryStandardizeDate(val) {
    const s = val.trim();
    if (!s || s.length < 6 || s.length > 32) return val;

    // Already YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

    // YYYY/MM/DD
    let m = s.match(/^(\d{4})[\/](\d{1,2})[\/](\d{1,2})$/);
    if (m) {
      return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    }

    // DD/MM/YYYY or DD-MM-YYYY (default to DMY when first part > 12 or standard)
    m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (m) {
      const p1 = parseInt(m[1], 10);
      const p2 = parseInt(m[2], 10);
      const year = m[3];
      let day, month;
      if (p1 > 12 && p2 <= 12) {
        day = p1;
        month = p2;
      } else if (p2 > 12 && p1 <= 12) {
        month = p1;
        day = p2;
      } else {
        // Default DD/MM/YYYY
        day = p1;
        month = p2;
      }
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      }
    }

    // Named month formats e.g. "Dec 28 2026", "28 Dec 2026", "December 28, 2026"
    if (/[a-zA-Z]{3,}/.test(s) && /\d{4}/.test(s)) {
      const parsed = new Date(s);
      if (!Number.isNaN(parsed.getTime())) {
        const y = parsed.getFullYear();
        const mo = String(parsed.getMonth() + 1).padStart(2, '0');
        const da = String(parsed.getDate()).padStart(2, '0');
        if (y >= 1900 && y <= 2100) {
          return `${y}-${mo}-${da}`;
        }
      }
    }

    return val;
  }

  function tryCleanCurrency(val) {
    const s = val.trim();
    if (!s) return val;
    // Match currency prefix/suffix with digits and optional commas/decimals
    const currencyRegex = /^(?:[₹$€£]|Rs\.?|INR|USD|EUR)?\s*-?\s*\d{1,3}(?:,\d{3})*(?:\.\d+)?\s*(?:INR|USD|EUR)?$/i;
    const plainCurrencySymbol = /[₹$€£]|Rs\.?|INR|USD|EUR/i;
    const commaNumber = /^-?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/;

    if ((plainCurrencySymbol.test(s) && /\d/.test(s) && currencyRegex.test(s)) || commaNumber.test(s)) {
      const cleaned = s.replace(/[₹$€£,\s]|Rs\.?|INR|USD|EUR/gi, '');
      if (/^-?\d+(\.\d+)?$/.test(cleaned)) {
        return cleaned;
      }
    }
    return val;
  }

  function tryNormalizeEmail(val) {
    const s = val.trim();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) {
      return s.toLowerCase();
    }
    return val;
  }

  function toTitleCase(val) {
    const s = val.trim();
    if (!s) return val;
    // Skip emails, URLs, pure numbers, dates, or IDs with hyphens/digits like INV-1001
    if (/@|https?:\/\/|^\d[\d.\-]*$|^[A-Z0-9\-_]+$/.test(s)) return val;
    return s
      .toLowerCase()
      .replace(/\b([a-z])/g, (m) => m.toUpperCase());
  }

  function populateDedupColumns(headers) {
    const prev = dedupColSelect.value;
    dedupColSelect.innerHTML = '<option value="__ALL__">Entire Row (Exact Match)</option>';
    headers.forEach((h, idx) => {
      const label = (h || '').trim() || `Column ${idx + 1}`;
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = `Column: ${label}`;
      dedupColSelect.appendChild(opt);
    });
    if ([...dedupColSelect.options].some((o) => o.value === prev)) {
      dedupColSelect.value = prev;
    }
  }

  function runClean() {
    if (!rawRows.length) return;

    const doTrim = ruleTrim.checked;
    const doEmpty = ruleEmpty.checked;
    const doDedup = ruleDedup.checked;
    const doDates = ruleDates.checked;
    const doCurrency = ruleCurrency.checked;
    const doEmail = ruleEmail.checked;
    const doTitle = ruleTitleCase.checked;
    const dedupCol = dedupColSelect.value;

    let emptyRemoved = 0;
    let dupsRemoved = 0;
    let cellsFixed = 0;
    fixedMap = new Set();

    // Step 1: Cell-level cleaning
    const step1 = rawRows.map((row) =>
      row.map((origCell) => {
        const orig = origCell == null ? '' : String(origCell);
        let val = orig;

        if (doTrim) {
          val = val.replace(/\s+/g, ' ').trim();
        }
        if (doEmail) {
          val = tryNormalizeEmail(val);
        }
        if (doDates) {
          val = tryStandardizeDate(val);
        }
        if (doCurrency) {
          val = tryCleanCurrency(val);
        }
        if (doTitle) {
          val = toTitleCase(val);
        }

        return { orig, val, changed: val !== orig };
      })
    );

    // Step 2: Remove empty rows
    let step2 = step1;
    if (doEmpty) {
      step2 = step1.filter((row, idx) => {
        if (idx === 0) return true;
        const hasContent = row.some((c) => c.val.trim() !== '');
        if (!hasContent) emptyRemoved++;
        return hasContent;
      });
    }

    // Step 3: Remove empty columns (except if all columns are empty)
    let keptColIndices = step2[0] ? step2[0].map((_, i) => i) : [];
    if (doEmpty && step2.length > 0) {
      const nonEmptyCols = keptColIndices.filter((colIdx) =>
        step2.some((row) => row[colIdx] && row[colIdx].val.trim() !== '')
      );
      if (nonEmptyCols.length > 0) {
        keptColIndices = nonEmptyCols;
      }
    }

    const step3 = step2.map((row) => keptColIndices.map((idx) => row[idx]));

    // Step 4: Deduplicate rows (keep header row 0)
    const seen = new Set();
    const step4 = [];
    step3.forEach((row, idx) => {
      if (idx === 0 || !doDedup) {
        step4.push(row);
        return;
      }
      let key;
      if (dedupCol === '__ALL__') {
        key = row.map((c) => c.val.toLowerCase()).join('\u0001');
      } else {
        const colIndex = parseInt(dedupCol, 10);
        const mappedIndex = keptColIndices.indexOf(colIndex);
        key = mappedIndex >= 0 && row[mappedIndex] ? row[mappedIndex].val.toLowerCase() : row.map((c) => c.val).join('\u0001');
      }

      if (seen.has(key)) {
        dupsRemoved++;
      } else {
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

    // Update stats
    const origDataRows = Math.max(0, rawRows.length - 1);
    const cleanDataRows = Math.max(0, cleanedRows.length - 1);
    statRows.textContent = `${origDataRows} → ${cleanDataRows}`;
    statDups.textContent = String(dupsRemoved);
    statEmpty.textContent = String(emptyRemoved);
    statFixed.textContent = String(cellsFixed);

    renderTable();
  }

  function renderTable() {
    const rows = activeTab === 'cleaned' ? cleanedRows : rawRows;
    if (!rows.length) {
      tableContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🧹</div>
          <h3>No data loaded yet</h3>
          <p>Drop a messy CSV/Excel file on the left, paste table data, or click <strong>Load Messy Sample</strong> to test it in 2 seconds.</p>
        </div>`;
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
        td.textContent = val;
        td.title = val;
        if (activeTab === 'cleaned' && fixedMap.has(`${i + 1}:${c}`)) {
          td.className = 'cell-fixed';
        }
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }

    table.appendChild(tbody);
    tableContainer.innerHTML = '';
    tableContainer.appendChild(table);
  }

  function loadRows(rows, filename) {
    if (!rows || !rows.length) {
      showToast('No rows found in that input.');
      return;
    }
    rawRows = rows;
    currentFileName = (filename || 'sheetclean_output').replace(/\.[^.]+$/, '');
    populateDedupColumns(rawRows[0] || []);

    cleanBtn.disabled = false;
    copySheetsBtn.disabled = false;
    downloadCsvBtn.disabled = false;
    downloadXlsxBtn.disabled = false;

    runClean();
    showToast(`Loaded ${Math.max(0, rawRows.length - 1)} data rows and auto-cleaned!`);
  }

  function handleFile(file) {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();

    if (ext === 'xlsx' || ext === 'xls') {
      if (typeof XLSX === 'undefined') {
        showToast('Excel parser still loading or offline — please export as CSV or try again.');
        return;
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const data = new Uint8Array(e.target.result);
        const wb = XLSX.read(data, { type: 'array' });
        const firstSheet = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, raw: false, defval: '' });
        loadRows(rows, file.name);
      };
      reader.readAsArrayBuffer(file);
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        const rows = parseDelimited(e.target.result);
        loadRows(rows, file.name);
      };
      reader.readAsText(file);
    }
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

  // Event Listeners
  dropZone.addEventListener('click', () => fileInput.click());
  dropZone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInput.click();
    }
  });

  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
  });

  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
      fileInput.value = '';
    }
  });

  parsePasteBtn.addEventListener('click', () => {
    const text = pasteInput.value.trim();
    if (!text) {
      showToast('Paste some CSV or spreadsheet text first.');
      return;
    }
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
    tabOriginal.classList.remove('active');
    renderTable();
  });

  tabOriginal.addEventListener('click', () => {
    activeTab = 'original';
    tabOriginal.classList.add('active');
    tabCleaned.classList.remove('active');
    renderTable();
  });

  copySheetsBtn.addEventListener('click', async () => {
    if (!cleanedRows.length) return;
    const tsv = cleanedRows
      .map((row) => row.map((c) => String(c == null ? '' : c).replace(/[\t\r\n]+/g, ' ')).join('\t'))
      .join('\n');
    try {
      await navigator.clipboard.writeText(tsv);
      showToast('Copied! Open Google Sheets or Excel and press Ctrl+V / Cmd+V.');
    } catch {
      showToast('Clipboard blocked — use .CSV or .XLSX download instead.');
    }
  });

  downloadCsvBtn.addEventListener('click', () => {
    if (!cleanedRows.length) return;
    const csv = toCsvString(cleanedRows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentFileName}_cleaned.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded clean .CSV file.');
  });

  downloadXlsxBtn.addEventListener('click', () => {
    if (!cleanedRows.length) return;
    if (typeof XLSX === 'undefined') {
      showToast('Excel exporter unavailable offline — downloading .CSV instead.');
      downloadCsvBtn.click();
      return;
    }
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(cleanedRows);
    XLSX.utils.book_append_sheet(wb, ws, 'Cleaned Data');
    XLSX.writeFile(wb, `${currentFileName}_cleaned.xlsx`);
    showToast('Downloaded clean .XLSX file.');
  });
})();
