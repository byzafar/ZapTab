/**
 * SheetClean — Auto-Clean Active Google Sheet Tab
 *
 * How to install (no coding needed):
 * 1. Open your Google Sheet -> Extensions -> Apps Script
 * 2. Delete any existing code and paste this entire script
 * 3. Click Save (Ctrl+S), then reload your Google Sheet
 * 4. You will see a new "⚡ SheetClean" menu at the top!
 */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('⚡ SheetClean')
    .addItem('Auto-Clean Active Sheet', 'autoCleanActiveSheet')
    .addItem('Highlight Duplicate Rows', 'highlightDuplicateRows')
    .addToUi();
}

function autoCleanActiveSheet() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const range = sheet.getDataRange();
  const values = range.getValues();

  if (values.length <= 1) {
    SpreadsheetApp.getUi().alert('SheetClean: Not enough data to clean.');
    return;
  }

  let fixedCells = 0;
  let removedEmpty = 0;
  let removedDups = 0;

  const seen = new Set();
  const cleaned = [];

  for (let r = 0; r < values.length; r++) {
    const row = values[r];
    let hasContent = false;

    const newRow = row.map((cell) => {
      if (cell instanceof Date) {
        hasContent = true;
        return cell;
      }
      const orig = String(cell);
      let val = orig.replace(/\s+/g, ' ').trim();

      // Normalize email
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
        val = val.toLowerCase();
      }

      // Clean currency symbols (₹, $, €, Rs.)
      if (/^(?:[₹$€£]|Rs\.?)\s*-?\d/.test(val)) {
        const numStr = val.replace(/[₹$€£,\s]|Rs\.?/gi, '');
        if (/^-?\d+(\.\d+)?$/.test(numStr)) {
          val = Number(numStr);
        }
      }

      if (String(val) !== orig) fixedCells++;
      if (String(val).trim() !== '') hasContent = true;
      return val;
    });

    if (r > 0 && !hasContent) {
      removedEmpty++;
      continue;
    }

    if (r > 0) {
      const key = newRow.map((c) => String(c).toLowerCase()).join('|');
      if (seen.has(key)) {
        removedDups++;
        continue;
      }
      seen.add(key);
    }

    cleaned.push(newRow);
  }

  range.clearContent();
  sheet.getRange(1, 1, cleaned.length, cleaned[0].length).setValues(cleaned);

  SpreadsheetApp.getUi().alert(
    `⚡ SheetClean Complete!\n\n` +
    `• Cells fixed: ${fixedCells}\n` +
    `• Empty rows removed: ${removedEmpty}\n` +
    `• Duplicate rows removed: ${removedDups}`
  );
}

function highlightDuplicateRows() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const range = sheet.getDataRange();
  const values = range.getValues();
  const seen = new Set();
  let dupCount = 0;

  range.setBackground(null);

  for (let r = 1; r < values.length; r++) {
    const key = values[r].map((c) => String(c).trim().toLowerCase()).join('|');
    if (!key.replace(/\|/g, '')) continue;

    if (seen.has(key)) {
      sheet.getRange(r + 1, 1, 1, values[0].length).setBackground('#fee2e2');
      dupCount++;
    } else {
      seen.add(key);
    }
  }

  SpreadsheetApp.getUi().alert(`Highlighted ${dupCount} duplicate row(s) in light red.`);
}
