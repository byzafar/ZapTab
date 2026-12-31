# ⚡ SheetClean

**Turn messy CSVs, bank statements, and spreadsheets into clean, ready-to-use Excel & Google Sheets in 1 click.**

Built for operations, finance, and productivity workflows — **100% private** (runs entirely in your browser, no files ever leave your device).

---

## ✨ Features

- **Drag & Drop or Paste:** Supports `.csv`, `.tsv`, `.xlsx`, `.xls`, or raw pasted table text.
- **One-Click Auto-Clean:**
  - Trim leading, trailing, and double spaces
  - Remove blank separator rows and empty columns
  - Remove duplicate rows (by full row or by a specific key column like Invoice ID / Email)
  - Standardize mixed date formats (`31/12/2026`, `Dec 28 2026`, `2026/12/25`) → `YYYY-MM-DD`
  - Clean currency strings (`₹ 1,450.00`, `$2,300.50`, `Rs. 890`) → pure numbers
  - Normalize email casing (`RAHUL@GMAIL.COM` → `rahul@gmail.com`)
  - Optional Title Case formatting for names
- **Before vs. After Diff View:** Fixed cells are highlighted in green so you can verify every change.
- **1-Click Export:** Download clean `.CSV`, `.XLSX`, or **Copy for Google Sheets / Excel** directly to your clipboard.

---

## 🛠️ Bonus: Google Apps Scripts (`/apps-script`)

No-code, copy-paste scripts you can drop into **Google Sheets → Extensions → Apps Script**:

1. [`auto_clean_sheet.gs`](./apps-script/auto_clean_sheet.gs) — Adds a `⚡ SheetClean` menu inside Google Sheets to trim spaces, remove duplicates, clean currency, and highlight duplicate rows.
2. [`daily_summary_email.gs`](./apps-script/daily_summary_email.gs) — Sends an automated 8 AM daily summary email with record counts and totals.

---

## 🚀 Run Locally or Host Free on GitHub Pages

1. **GitHub Pages:** Go to **Settings → Pages → Deploy from branch (`main` / `/root`)**. Your app will be live at `https://zafarspective.github.io/sheetclean/`.
2. **Local:** Open `index.html` in any modern browser (or run `python3 -m http.server 8080`).

---

## 🗺️ Roadmap (V2)

- [ ] AI PDF / Invoice-to-Sheet extractor (upload messy PDF bills → clean Excel)
- [ ] Exportable n8n & Make.com automation templates
- [ ] Saved cleanup presets for recurring weekly reports
