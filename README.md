# ⚡ SheetClean — Free Instant CSV & Excel Cleaner

**Stop wasting 30 minutes fixing messy spreadsheets before you can even start your real work.**

I built **SheetClean** because I kept seeing the same daily headache: broken CSV exports, mixed date formats (`31/12/2026` vs `Dec 28 2026`), extra spaces, duplicate rows, and currency symbols (`₹`, `$`, `€`) that break Excel formulas.

So I made a **100% free, zero-signup tool** that cleans your entire file in **one click**—and runs completely inside your browser so **your financial or client data never leaves your device**.

👉 **[Use SheetClean Free Live](https://zafarspective.github.io/sheetclean/)** *(No login. No file limits. Click **"Load Messy Sample"** to see it work in 2 seconds.)*

---

## Why Use SheetClean?

- **🔒 Zero-Risk Privacy:** Unlike random online converters, nothing is uploaded to any server. Everything runs locally in your browser.
- **⚡ 5-Second Cleanup:** Drop a `.csv`, `.tsv`, `.xlsx`, or `.xls` file—or paste messy text directly—and get clean data immediately.
- **👀 See Every Fix Before You Export:** Fixed cells are highlighted in green in a Before/After view so you never have to guess what changed.
- **📋 Built for Real Excel & Google Sheets Workflows:** Copy straight to your clipboard and paste cleanly into Google Sheets/Excel, or download a fresh `.CSV` or `.XLSX`.

---

## What It Fixes Automatically

| Messy Input | Clean Output |
| :--- | :--- |
| `  rahul   sharma  ` | `rahul sharma` *(or `Rahul Sharma` with Title Case)* |
| `31/12/2026`, `Dec 28 2026` | `2026-12-31`, `2026-12-28` *(Standard `YYYY-MM-DD`)* |
| `₹ 1,450.00`, `$2,300.50`, `Rs. 890` | `1450.00`, `2300.50`, `890` *(Ready for `SUM()`)* |
| `RAHUL.SHARMA@GMAIL.COM` | `rahul.sharma@gmail.com` |
| Blank separator rows & duplicate entries | Automatically removed *(deduplicate by full row or ID/Email)* |

---

## 🎁 Free Bonus: Google Sheets Automation Scripts (`/apps-script`)

If you live inside Google Sheets, I also included two free, copy-paste scripts you can add to any sheet in 60 seconds (no coding required):

1. **[Auto-Clean Inside Google Sheets](./apps-script/auto_clean_sheet.gs)** — Adds a `⚡ SheetClean` button right in your Google Sheets menu to trim spaces, clean currency, and highlight duplicate rows in red.
2. **[8 AM Daily Summary Email](./apps-script/daily_summary_email.gs)** — Emails you a clean morning digest of your sheet's total rows and revenue/amount column automatically.

*How to use:* Open your Google Sheet → **Extensions → Apps Script** → paste the script → **Save**.

---

## 💻 Want to Run It Offline on Your Own Computer?

You don't need to install anything:
1. Download or clone this repo (`git clone https://github.com/zafarspective/sheetclean.git`).
2. Double-click `index.html` to open it in Chrome, Brave, Edge, or Safari—it works offline too.

---

## 🗺️ What I'm Building Next

- [ ] **AI Invoice / PDF-to-Excel Extractor** — Drop messy PDF bills and get a clean, categorized spreadsheet.
- [ ] **Plug-and-Play n8n & Make Templates** — Automate weekly report cleanup on autopilot.
- [ ] **Saved Cleanup Presets** — Save your custom rules for recurring weekly exports.

---

### 💬 Help Me Make This Better
If SheetClean saved you time today, **give this repo a ⭐** so others can find it—and **[open an issue](https://github.com/zafarspective/sheetclean/issues)** to tell me the most annoying spreadsheet cleanup task you deal with. I read every single one.
