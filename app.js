(() => {
  'use strict';

  // ==================== SHARED CORE ====================
  const toastEl = document.getElementById('globalToast');
  let pendingHandoffFiles = null;

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toastEl.classList.add('hidden'), 3200);
  }

  function downloadBlob(content, filename, mimeType) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function bindDropZone(zoneEl, inputEl, onFiles) {
    zoneEl.addEventListener('click', () => inputEl.click());
    zoneEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputEl.click(); }
    });
    zoneEl.addEventListener('dragover', (e) => { e.preventDefault(); zoneEl.classList.add('drag-over'); });
    zoneEl.addEventListener('dragleave', () => zoneEl.classList.remove('drag-over'));
    zoneEl.addEventListener('drop', (e) => {
      e.preventDefault();
      zoneEl.classList.remove('drag-over');
      if (e.dataTransfer.files && e.dataTransfer.files.length) onFiles(Array.from(e.dataTransfer.files));
    });
    inputEl.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length) { onFiles(Array.from(e.target.files)); inputEl.value = ''; }
    });

    if (pendingHandoffFiles && pendingHandoffFiles.length) {
      const filesToPass = pendingHandoffFiles;
      pendingHandoffFiles = null;
      setTimeout(() => onFiles(filesToPass), 0);
    }
  }

  window.UnmessCore = { toast, downloadBlob, bindDropZone };

  // ==================== 39-TOOL REGISTRY ACROSS 8 HUBS ====================
  const TOOLS = [
    // DATA & EXCEL (6)
    { id: 'data-clean', category: 'data', catLabel: 'Data', icon: '✨', name: 'CSV & Excel Auto-Cleaner', desc: 'Trim spaces, fix mixed dates (YYYY-MM-DD), strip currency (₹, $, €), remove blanks & duplicates.', keywords: 'clean csv excel spreadsheet fix dates remove spaces duplicates currency sheets', mount: (r, c) => window.UnmessData.mountCleaner(r, c) },
    { id: 'data-merge', category: 'data', catLabel: 'Data', icon: '🔗', name: 'Merge CSV & Excel Files', desc: 'Combine 2 to 50 monthly exports or regional sheets into one master file with auto-aligned columns.', keywords: 'merge csv combine excel sheets join spreadsheets append files', mount: (r, c) => window.UnmessData.mountMerge(r, c) },
    { id: 'data-compare', category: 'data', catLabel: 'Data', icon: '🔍', name: 'Compare Two Sheets (No VLOOKUP)', desc: 'Match two spreadsheets by ID or Email to find missing rows, new entries, and changed values.', keywords: 'compare excel csv diff vlookup alternative find missing rows reconciliation', mount: (r, c) => window.UnmessData.mountCompare(r, c) },
    { id: 'data-split', category: 'data', catLabel: 'Data', icon: '✂️', name: 'Split Sheet by Column', desc: 'Break one master spreadsheet by City, Status, or Rep into CSVs or a multi-tab Excel file.', keywords: 'split excel into tabs split csv by column group rows separate sheets', mount: (r, c) => window.UnmessData.mountSplit(r, c) },
    { id: 'data-convert', category: 'data', catLabel: 'Data', icon: '🔄', name: 'CSV ↔ Excel ↔ JSON Converter', desc: 'Convert seamlessly between CSV, XLSX, and JSON arrays right inside your browser.', keywords: 'csv to json json to excel xlsx to csv convert spreadsheet format', mount: (r, c) => window.UnmessData.mountConvert(r, c) },
    { id: 'data-json', category: 'data', catLabel: 'Data', icon: '{}', name: 'JSON Formatter & Validator', desc: 'Prettify, minify, sort keys, and validate JSON payloads with instant syntax feedback.', keywords: 'json formatter prettify validate minify json viewer lint', mount: (r, c) => window.UnmessData.mountJsonFmt(r, c) },
    { id: 'data-csv-studio', category: 'data', catLabel: 'Data', icon: '📊', name: 'CSV Studio', desc: 'Explore, profile, clean, dedupe, and export tabular CSV/TSV data in one workspace.', keywords: 'csv studio explore profile clean export tabular data', mount: (r, c) => window.UnmessDataAll.mountCsvStudio(r, c) },
    { id: 'data-json-studio', category: 'data', catLabel: 'Data', icon: '{}', name: 'JSON Studio', desc: 'Format, validate, explore, and convert JSON documents locally.', keywords: 'json studio format validate convert', mount: (r, c) => window.UnmessDataAll.mountJsonSuite(r, c, 'studio') },
    { id: 'data-csv-analyzer', category: 'data', catLabel: 'Data', icon: 'Σ', name: 'CSV Analyzer', desc: 'Inspect column types, unique counts, min/max statistics, and empty cells.', keywords: 'csv analyzer column types statistics distributions outliers', mount: (r, c) => window.UnmessDataAll.mountCsvAnalyzer(r, c, 'analyzer') },
    { id: 'data-csv-charts', category: 'data', catLabel: 'Data', icon: '📈', name: 'CSV Charts (Bar / Line / Pie)', desc: 'Build downloadable Bar, Line, and Pie charts directly from any CSV.', keywords: 'csv charts bar line histogram scatter pie chart graph', mount: (r, c) => window.UnmessDataAll.mountCsvCharts(r, c) },
    { id: 'data-dupe-rows', category: 'data', catLabel: 'Data', icon: '🔁', name: 'Duplicate Row Finder', desc: 'Count, inspect, and remove exact duplicate rows from CSV datasets.', keywords: 'duplicate row finder count remove exact duplicates csv', mount: (r, c) => window.UnmessDataAll.mountCsvAnalyzer(r, c, 'dupes') },
    { id: 'data-missing-vals', category: 'data', catLabel: 'Data', icon: '🕳️', name: 'Missing Value Analyzer', desc: 'Find empty cells and missing percentages per column at a glance.', keywords: 'missing value analyzer empty cells null blanks csv', mount: (r, c) => window.UnmessDataAll.mountCsvAnalyzer(r, c, 'missing') },
    { id: 'data-col-split', category: 'data', catLabel: 'Data', icon: '✂️', name: 'Column Splitter', desc: 'Split one CSV column into multiple columns by any delimiter.', keywords: 'column splitter split csv column by delimiter', mount: (r, c) => window.UnmessDataAll.mountColSplitMerge(r, c, 'split') },
    { id: 'data-col-merge', category: 'data', catLabel: 'Data', icon: '🔗', name: 'Column Merger', desc: 'Join two CSV columns together into a new column with a custom separator.', keywords: 'column merger join columns separator csv', mount: (r, c) => window.UnmessDataAll.mountColSplitMerge(r, c, 'merge') },
    { id: 'data-sort-filter', category: 'data', catLabel: 'Data', icon: '↕️', name: 'Sort & Filter Data', desc: 'Sort CSV rows by any column (A–Z / numeric) and filter matching rows live.', keywords: 'sort filter data csv sort column search rows', mount: (r, c) => window.UnmessDataAll.mountSortFilter(r, c) },
    { id: 'data-csv-to-json', category: 'data', catLabel: 'Data', icon: '🔄', name: 'CSV to JSON', desc: 'Turn CSV rows cleanly into a formatted JSON array of objects.', keywords: 'csv to json convert rows array objects', mount: (r, c) => window.UnmessDataAll.mountJsonSuite(r, c, 'c2j') },
    { id: 'data-json-to-csv', category: 'data', catLabel: 'Data', icon: '🔄', name: 'JSON to CSV', desc: 'Flatten JSON arrays into a clean CSV spreadsheet.', keywords: 'json to csv flatten json array spreadsheet', mount: (r, c) => window.UnmessDataAll.mountJsonSuite(r, c, 'j2c') },
    { id: 'data-json-validate', category: 'data', catLabel: 'Data', icon: '✅', name: 'JSON Validator', desc: 'Find JSON syntax errors with exact error messages.', keywords: 'json validator syntax check lint error line', mount: (r, c) => window.UnmessDataAll.mountJsonSuite(r, c, 'validate') },
    { id: 'data-json-viewer', category: 'data', catLabel: 'Data', icon: '🌲', name: 'JSON Viewer (Collapsible Tree)', desc: 'Explore nested JSON documents in an interactive collapsible tree view.', keywords: 'json viewer collapsible tree view inspect', mount: (r, c) => window.UnmessDataAll.mountJsonSuite(r, c, 'tree') },
    { id: 'data-json-schema', category: 'data', catLabel: 'Data', icon: '📐', name: 'JSON Schema Generator', desc: 'Infer a Draft-07 JSON Schema automatically from sample JSON data.', keywords: 'json schema generator infer schema draft 07', mount: (r, c) => window.UnmessDataAll.mountJsonSuite(r, c, 'schema') },
    { id: 'data-json-diff', category: 'data', catLabel: 'Data', icon: '⚖️', name: 'JSON Diff', desc: 'Compare two JSON documents structurally with key order ignored.', keywords: 'json diff compare two json objects structural', mount: (r, c) => window.UnmessDataAll.mountJsonDiff(r, c) },
    { id: 'data-tsv-to-csv', category: 'data', catLabel: 'Data', icon: '⇄', name: 'TSV to CSV', desc: 'Convert tab-separated values to comma-separated CSV with proper quoting.', keywords: 'tsv to csv tab separated comma separated', mount: (r, c) => window.UnmessDataAll.mountDelimiterConv(r, c, 'tsv2csv') },
    { id: 'data-csv-to-tsv', category: 'data', catLabel: 'Data', icon: '⇄', name: 'CSV to TSV', desc: 'Convert comma-separated CSV into tab-separated TSV.', keywords: 'csv to tsv comma to tab separated', mount: (r, c) => window.UnmessDataAll.mountDelimiterConv(r, c, 'csv2tsv') },
    { id: 'data-csv-delim', category: 'data', catLabel: 'Data', icon: '🔣', name: 'CSV Delimiter Converter', desc: 'Switch CSV files between comma, semicolon, tab, and pipe delimiters.', keywords: 'csv delimiter converter comma semicolon tab pipe', mount: (r, c) => window.UnmessDataAll.mountDelimiterConv(r, c, 'delim') },
    { id: 'data-csv-validate', category: 'data', catLabel: 'Data', icon: '🛡️', name: 'CSV Validator', desc: 'Detect ragged rows, duplicate headers, and column count mismatches.', keywords: 'csv validator ragged rows duplicate headers parse errors', mount: (r, c) => window.UnmessDataAll.mountCsvAnalyzer(r, c, 'validator') },
    { id: 'data-csv-format', category: 'data', catLabel: 'Data', icon: '🧹', name: 'CSV Formatter', desc: 'Normalize CSV quoting, trim cells, and standardize line endings.', keywords: 'csv formatter normalize quoting trim cells', mount: (r, c) => window.UnmessDataAll.mountDelimiterConv(r, c, 'format') },
    { id: 'data-stats-calc', category: 'data', catLabel: 'Data', icon: 'Σ', name: 'Statistics Calculator', desc: 'Compute count, mean, median, standard deviation, min/max, and IQR.', keywords: 'statistics calculator mean median mode stddev percentiles', mount: (r, c) => window.UnmessDataAll.mountStatsCalc(r, c, 'stats') },
    { id: 'data-stddev-calc', category: 'data', catLabel: 'Data', icon: 'σ', name: 'Standard Deviation Calculator', desc: 'Calculate sample and population standard deviation and variance.', keywords: 'standard deviation calculator sample population variance', mount: (r, c) => window.UnmessDataAll.mountStatsCalc(r, c, 'stddev') },
    { id: 'data-percentile-calc', category: 'data', catLabel: 'Data', icon: '📊', name: 'Percentile Calculator (IQR)', desc: 'Compute Q1, Median, Q3, IQR, and P10–P99 percentiles.', keywords: 'percentile calculator quartiles iqr p10 p99', mount: (r, c) => window.UnmessDataAll.mountStatsCalc(r, c, 'percentile') },
    { id: 'data-yaml-json', category: 'data', catLabel: 'Data', icon: '⇄', name: 'YAML ⇄ JSON Converter', desc: 'Convert between YAML and JSON cleanly in both directions.', keywords: 'yaml to json json to yaml converter', mount: (r, c) => window.UnmessDataAll.mountJsonSuite(r, c, 'yaml') },
    { id: 'data-json-minify', category: 'data', catLabel: 'Data', icon: '🗜️', name: 'JSON Minifier', desc: 'Strip whitespace from JSON and see exact character/byte savings.', keywords: 'json minifier compress whitespace size saved', mount: (r, c) => window.UnmessDataAll.mountJsonSuite(r, c, 'minify') },
    { id: 'data-json-sort', category: 'data', catLabel: 'Data', icon: '🔤', name: 'JSON Sort Keys', desc: 'Alphabetize JSON object keys recursively at every nesting level.', keywords: 'json sort keys alphabetize recursive', mount: (r, c) => window.UnmessDataAll.mountJsonSuite(r, c, 'sort') },
    { id: 'data-json-flatten', category: 'data', catLabel: 'Data', icon: '📏', name: 'JSON Flatten', desc: 'Flatten nested JSON objects into dot-path keys (a.b.c).', keywords: 'json flatten nested objects dot path keys', mount: (r, c) => window.UnmessDataAll.mountJsonSuite(r, c, 'flatten') },
    { id: 'data-json-unflatten', category: 'data', catLabel: 'Data', icon: '📦', name: 'JSON Unflatten', desc: 'Expand dot-path keys back into nested JSON objects.', keywords: 'json unflatten dot path nested json', mount: (r, c) => window.UnmessDataAll.mountJsonSuite(r, c, 'unflatten') },
    { id: 'data-json-escape', category: 'data', catLabel: 'Data', icon: '💬', name: 'JSON Escape', desc: 'Turn plain text or multiline strings into a valid JSON string literal.', keywords: 'json escape string literal quotes newlines', mount: (r, c) => window.UnmessDataAll.mountJsonSuite(r, c, 'escape') },
    { id: 'data-json-unescape', category: 'data', catLabel: 'Data', icon: '💬', name: 'JSON Unescape', desc: 'Decode an escaped JSON string literal back into readable text.', keywords: 'json unescape string literal decode', mount: (r, c) => window.UnmessDataAll.mountJsonSuite(r, c, 'unescape') },
    { id: 'data-jsonpath', category: 'data', catLabel: 'Data', icon: '🔍', name: 'JSONPath Tester', desc: 'Query JSON documents with expressions like $.store.book[*].title.', keywords: 'jsonpath tester query json filter', mount: (r, c) => window.UnmessDataAll.mountJsonPath(r, c) },
    { id: 'data-json-ts', category: 'data', catLabel: 'Data', icon: 'TS', name: 'JSON to TypeScript', desc: 'Generate clean TypeScript interfaces automatically from any JSON sample.', keywords: 'json to typescript interfaces types generator', mount: (r, c) => window.UnmessDataAll.mountJsonSuite(r, c, 'ts') },
    { id: 'data-csv-sql', category: 'data', catLabel: 'Data', icon: '🗄️', name: 'CSV to SQL INSERT', desc: 'Generate CREATE TABLE and SQL INSERT statements from any CSV.', keywords: 'csv to sql insert create table database', mount: (r, c) => window.UnmessDataAll.mountToSql(r, c, 'csv') },
    { id: 'data-json-sql', category: 'data', catLabel: 'Data', icon: '🗄️', name: 'JSON to SQL INSERT', desc: 'Generate SQL INSERT statements from an array of JSON objects.', keywords: 'json to sql insert statements database', mount: (r, c) => window.UnmessDataAll.mountToSql(r, c, 'json') },
    { id: 'data-mock-gen', category: 'data', catLabel: 'Data', icon: '🎲', name: 'Mock Data Generator', desc: 'Generate synthetic users or orders in JSON, CSV, SQL, or TypeScript.', keywords: 'mock data generator synthetic users orders json csv sql ts', mount: (r, c) => window.UnmessDataAll.mountMockGen(r, c, 'data') },
    { id: 'data-mock-csv', category: 'data', catLabel: 'Data', icon: '📋', name: 'Mock CSV Generator', desc: 'Generate clean synthetic CSV datasets for testing and spreadsheets.', keywords: 'mock csv generator synthetic dataset test csv', mount: (r, c) => window.UnmessDataAll.mountMockGen(r, c, 'csv') },

    // PDF STUDIO (19)
    { id: 'pdf-edit', category: 'pdf', catLabel: 'PDF', icon: '✏️', name: 'Edit PDF (Visual Editor)', desc: 'Add text, whiteout typos, redact sensitive info, highlight, draw signatures & stamp images directly on PDF pages.', keywords: 'edit pdf sejda whiteout pdf type on pdf annotate pdf redact pdf fill form', mount: (r, c) => window.UnmessPdfEditor.mountVisualPdfEditor(r, c) },
    { id: 'pdf-merge', category: 'pdf', catLabel: 'PDF', icon: '📎', name: 'Merge PDF', desc: 'Combine multiple PDF documents into one clean file in your exact order — zero uploads.', keywords: 'merge pdf combine pdf join pdf files free no upload ilovepdf smallpdf', mount: (r, c) => window.UnmessPdf.mountMergePdf(r, c) },
    { id: 'pdf-split', category: 'pdf', catLabel: 'PDF', icon: '✂️', name: 'Split & Extract PDF Pages', desc: 'Extract specific page ranges (like 1-3, 5) into a clean new PDF.', keywords: 'split pdf extract pages cut pdf separate pages', mount: (r, c) => window.UnmessPdf.mountSplitPdf(r, c) },
    { id: 'pdf-remove', category: 'pdf', catLabel: 'PDF', icon: '🗑️', name: 'Remove PDF Pages', desc: 'Delete specific unwanted pages (e.g. 2, 4-5) from any PDF cleanly.', keywords: 'remove pdf pages delete pages from pdf trim pdf', mount: (r, c) => window.UnmessPdfPro.mountRemovePages(r, c) },
    { id: 'pdf-organize', category: 'pdf', catLabel: 'PDF', icon: '📑', name: 'Organize & Reorder PDF', desc: 'Rearrange, reverse, or duplicate pages in any custom order.', keywords: 'organize pdf reorder pdf pages reverse pdf sort pages', mount: (r, c) => window.UnmessPdfPro.mountOrganizePdf(r, c) },
    { id: 'pdf-optimize', category: 'pdf', catLabel: 'PDF', icon: '📉', name: 'Compress & Optimize PDF', desc: 'Strip hidden author metadata and compress PDF object streams privately.', keywords: 'compress pdf reduce pdf size shrink pdf strip pdf metadata optimize', mount: (r, c) => window.UnmessPdf.mountOptimizePdf(r, c) },
    { id: 'pdf-repair', category: 'pdf', catLabel: 'PDF', icon: '🔧', name: 'Repair PDF', desc: 'Rebuild broken cross-reference tables and recover readable pages into a valid PDF.', keywords: 'repair pdf fix corrupted pdf recover damaged pdf', mount: (r, c) => window.UnmessPdfPro.mountRepairPdf(r, c) },
    { id: 'pdf-images', category: 'pdf', catLabel: 'PDF', icon: '🖼️', name: 'JPG / Images to PDF', desc: 'Turn JPG, PNG, or WebP photos, receipts, and ID scans into a clean multi-page PDF.', keywords: 'jpg to pdf png to pdf image to pdf photos to pdf scan to pdf', mount: (r, c) => window.UnmessPdf.mountImgToPdf(r, c) },
    { id: 'pdf-from-excel', category: 'pdf', catLabel: 'PDF', icon: '📊', name: 'Excel & CSV to PDF', desc: 'Convert .XLSX and .CSV spreadsheets into clean A4 landscape or portrait PDF tables.', keywords: 'excel to pdf csv to pdf xlsx to pdf spreadsheet to pdf', mount: (r, c) => window.UnmessPdfPro.mountExcelToPdf(r, c) },
    { id: 'pdf-from-html', category: 'pdf', catLabel: 'PDF', icon: '🌐', name: 'HTML & Text to PDF', desc: 'Convert HTML snippets, notes, or plain text into a clean A4 PDF document.', keywords: 'html to pdf text to pdf notes to pdf create pdf', mount: (r, c) => window.UnmessPdfPro.mountHtmlToPdf(r, c) },
    { id: 'pdf-to-img', category: 'pdf', catLabel: 'PDF', icon: '🎞️', name: 'PDF to JPG / PNG', desc: 'Render every PDF page as crisp high-DPI JPG or PNG images in your browser.', keywords: 'pdf to jpg pdf to png pdf to image convert pdf pages', mount: (r, c) => window.UnmessPdfPro.mountPdfToImg(r, c) },
    { id: 'pdf-to-word', category: 'pdf', catLabel: 'PDF', icon: '📘', name: 'PDF to Word (.doc)', desc: 'Extract readable paragraphs from any PDF into an editable Word-compatible .doc file.', keywords: 'pdf to word pdf to doc convert pdf to word editable', mount: (r, c) => window.UnmessPdfPro.mountPdfToWord(r, c) },
    { id: 'pdf-to-excel', category: 'pdf', catLabel: 'PDF', icon: '📗', name: 'PDF to Excel / CSV', desc: 'Pull structured text rows from PDFs directly into .XLSX or .CSV spreadsheets.', keywords: 'pdf to excel pdf to csv extract table from pdf', mount: (r, c) => window.UnmessPdfPro.mountPdfToExcel(r, c) },
    { id: 'pdf-to-md', category: 'pdf', catLabel: 'PDF', icon: '📝', name: 'PDF to Markdown / Text', desc: 'Extract clean page-by-page Markdown & plain text from PDFs for notes and AI prompts.', keywords: 'pdf to markdown pdf to text extract text from pdf llm', mount: (r, c) => window.UnmessPdfPro.mountPdfToMd(r, c) },
    { id: 'pdf-rotate', category: 'pdf', catLabel: 'PDF', icon: '↻', name: 'Rotate PDF Pages', desc: 'Rotate sideways or upside-down PDF scans 90°, 180°, or 270° cleanly.', keywords: 'rotate pdf turn pdf pages fix orientation 90 degrees', mount: (r, c) => window.UnmessPdf.mountRotatePdf(r, c) },
    { id: 'pdf-watermark', category: 'pdf', catLabel: 'PDF', icon: '🏷️', name: 'Add Watermark & Page Numbers', desc: 'Stamp diagonal watermarks (DRAFT, CONFIDENTIAL, PAID) and page numbers onto any PDF.', keywords: 'watermark pdf add page numbers stamp pdf confidential draft', mount: (r, c) => window.UnmessPdf.mountWatermarkPdf(r, c) },
    { id: 'pdf-crop', category: 'pdf', catLabel: 'PDF', icon: '📐', name: 'Crop PDF Margins', desc: 'Trim extra white margins from top, bottom, left, or right across every PDF page.', keywords: 'crop pdf trim pdf margins resize pdf page', mount: (r, c) => window.UnmessPdfPro.mountCropPdf(r, c) },
    { id: 'pdf-sign', category: 'pdf', catLabel: 'PDF', icon: '✍️', name: 'Sign PDF', desc: 'Draw your signature on a smooth canvas and embed it directly onto any PDF page.', keywords: 'sign pdf electronic signature esign pdf draw signature', mount: (r, c) => window.UnmessPdfPro.mountSignPdf(r, c) },
    { id: 'pdf-compare', category: 'pdf', catLabel: 'PDF', icon: '⚖️', name: 'Compare Two PDFs', desc: 'Spot added and removed lines between two versions of a PDF contract or document.', keywords: 'compare pdf diff pdf find changes between two pdfs', mount: (r, c) => window.UnmessPdfPro.mountComparePdf(r, c) },
    { id: 'pdf-alternate', category: 'pdf', catLabel: 'PDF', icon: '🔀', name: 'Alternate & Mix PDFs', desc: 'Interleave odd and even pages from two PDFs (with optional reverse-even for simplex scanners).', keywords: 'alternate mix pdf interleave odd even pages scanner combine', mount: (r, c) => window.UnmessPdfSejda.mountAlternateMix(r, c) },
    { id: 'pdf-split-half', category: 'pdf', catLabel: 'PDF', icon: '📖', name: 'Split PDF in Half', desc: 'Cut double-page book scans (A3 spreads) vertically or horizontally into single pages.', keywords: 'split pdf in half book spread a3 to a4 divide page', mount: (r, c) => window.UnmessPdfSejda.mountSplitHalf(r, c) },
    { id: 'pdf-flatten', category: 'pdf', catLabel: 'PDF', icon: '📋', name: 'Flatten PDF Forms', desc: 'Make fillable PDF form fields permanently read-only so answers cannot be altered.', keywords: 'flatten pdf lock pdf form read only acroform', mount: (r, c) => window.UnmessPdfSejda.mountFlattenPdf(r, c) },
    { id: 'pdf-metadata', category: 'pdf', catLabel: 'PDF', icon: '🏷️', name: 'Edit PDF Metadata', desc: 'Inspect, update, or completely wipe PDF Title, Author, Subject, and Keywords.', keywords: 'edit pdf metadata remove author pdf properties title', mount: (r, c) => window.UnmessPdfSejda.mountEditMetadata(r, c) },
    { id: 'pdf-bates', category: 'pdf', catLabel: 'PDF', icon: '🏛️', name: 'Bates Numbering & Header/Footer', desc: 'Add sequential legal Bates numbers (DOC-0001) plus custom headers and footers.', keywords: 'bates numbering pdf header footer legal numbering stamp', mount: (r, c) => window.UnmessPdfSejda.mountBatesHeader(r, c) },
    { id: 'pdf-grayscale', category: 'pdf', catLabel: 'PDF', icon: '⬛', name: 'Grayscale PDF', desc: 'Convert color PDFs into crisp black-and-white grayscale for ink-saving printing.', keywords: 'grayscale pdf black and white pdf convert color pdf print', mount: (r, c) => window.UnmessPdfSejda.mountGrayscalePdf(r, c) },
    { id: 'pdf-resize', category: 'pdf', catLabel: 'PDF', icon: '📏', name: 'Resize PDF Pages', desc: 'Standardize mixed page sizes to A4 or US Letter and add clean white print margins.', keywords: 'resize pdf page size a4 letter add margins padding', mount: (r, c) => window.UnmessPdfSejda.mountResizePdf(r, c) },
    { id: 'pdf-nup', category: 'pdf', catLabel: 'PDF', icon: '⊞', name: 'N-Up PDF (2-up / 4-up)', desc: 'Place 2 or 4 PDF pages onto a single sheet for compact handouts and paper savings.', keywords: 'n-up pdf 2-up 4-up multiple pages per sheet print handout', mount: (r, c) => window.UnmessPdfSejda.mountNupPdf(r, c) },
    { id: 'pdf-rm-annots', category: 'pdf', catLabel: 'PDF', icon: '🧹', name: 'Remove PDF Annotations', desc: 'Strip all reviewer comments, sticky notes, highlights, and strikeouts from a PDF.', keywords: 'remove pdf annotations delete comments highlights notes', mount: (r, c) => window.UnmessPdfSejda.mountRemoveAnnots(r, c) },
    { id: 'pdf-flip', category: 'pdf', catLabel: 'PDF', icon: '↔️', name: 'Flip / Mirror PDF', desc: 'Mirror every PDF page horizontally or vertically for transfers and reverse prints.', keywords: 'flip pdf mirror pdf horizontal vertical reverse', mount: (r, c) => window.UnmessPdfSejda.mountFlipPdf(r, c) },
    { id: 'pdf-studio', category: 'pdf', catLabel: 'PDF', icon: '🎨', name: 'PDF Studio (All-in-One)', desc: 'Full interactive canvas to edit text, annotate, whiteout, draw, highlight, and sign PDFs.', keywords: 'pdf studio all in one editor annotate draw sign', mount: (r, c) => window.UnmessPdfEditor.mountVisualPdfEditor(r, c) },
    { id: 'pdf-viewer', category: 'pdf', catLabel: 'PDF', icon: '👁️', name: 'PDF Viewer', desc: 'Fast, private in-browser PDF reader with zoom and page navigation — zero uploads.', keywords: 'pdf viewer open pdf read pdf browser private', mount: (r, c) => window.UnmessPdfAll.mountViewer(r, c, false) },
    { id: 'pdf-present', category: 'pdf', catLabel: 'PDF', icon: '📽️', name: 'PDF Presentation Mode', desc: 'Present any PDF deck in clean fullscreen slide mode directly from your browser.', keywords: 'pdf presentation mode fullscreen slides deck viewer', mount: (r, c) => window.UnmessPdfAll.mountViewer(r, c, true) },
    { id: 'pdf-extract', category: 'pdf', catLabel: 'PDF', icon: '📤', name: 'Extract PDF Pages', desc: 'Pull out specific pages or page ranges into a standalone new PDF file.', keywords: 'extract pages from pdf pull pages save subset', mount: (r, c) => window.UnmessPdf.mountSplitPdf(r, c) },
    { id: 'pdf-delete', category: 'pdf', catLabel: 'PDF', icon: '❌', name: 'Delete PDF Pages', desc: 'Permanently delete unwanted or blank pages from any PDF locally.', keywords: 'delete pdf pages remove blank pages drop page', mount: (r, c) => window.UnmessPdfPro.mountRemovePages(r, c) },
    { id: 'pdf-reorder', category: 'pdf', catLabel: 'PDF', icon: '🔀', name: 'Reorder PDF Pages', desc: 'Arrange PDF pages in any custom sequence and save a clean reordered file.', keywords: 'reorder pdf pages rearrange sequence sort', mount: (r, c) => window.UnmessPdfPro.mountOrganizePdf(r, c) },
    { id: 'pdf-organizer', category: 'pdf', catLabel: 'PDF', icon: '🗂️', name: 'PDF Page Organizer', desc: 'Organize, sort, duplicate, and reorder pages across multi-page PDF documents.', keywords: 'pdf page organizer manage pages sort reorder', mount: (r, c) => window.UnmessPdfPro.mountOrganizePdf(r, c) },
    { id: 'pdf-duplicate', category: 'pdf', catLabel: 'PDF', icon: '👯', name: 'Duplicate PDF Pages', desc: 'Clone specific pages inside a PDF (e.g. repeat a cover, template, or form page).', keywords: 'duplicate pdf pages clone copy repeat page', mount: (r, c) => window.UnmessPdfAll.mountPageOps(r, c, 'duplicate') },
    { id: 'pdf-reverse', category: 'pdf', catLabel: 'PDF', icon: '🔁', name: 'Reverse PDF Page Order', desc: 'Flip the entire page order from Last → First in 1 click (ideal for upside-down scans).', keywords: 'reverse pdf pages invert order last to first scanner', mount: (r, c) => window.UnmessPdfAll.mountPageOps(r, c, 'reverse') },
    { id: 'pdf-oddeven', category: 'pdf', catLabel: 'PDF', icon: '🔢', name: 'Extract Odd or Even Pages', desc: 'Split out only odd (1, 3, 5...) or only even (2, 4, 6...) pages from any PDF.', keywords: 'extract odd even pdf pages duplex print filter', mount: (r, c) => window.UnmessPdfAll.mountPageOps(r, c, 'oddeven') },
    { id: 'pdf-booklet', category: 'pdf', catLabel: 'PDF', icon: '📚', name: 'PDF Booklet Maker', desc: 'Impose pages 2-up in saddle-stitch booklet order on A4 Landscape sheets ready to fold.', keywords: 'pdf booklet maker saddle stitch impose 2-up print fold', mount: (r, c) => window.UnmessPdfAll.mountPageOps(r, c, 'booklet') },
    { id: 'pdf-annotator', category: 'pdf', catLabel: 'PDF', icon: '🖍️', name: 'PDF Annotator', desc: 'Highlight key clauses, add margin notes, and draw callouts on any PDF page.', keywords: 'pdf annotator highlight markup comments notes', mount: (r, c) => window.UnmessPdfEditor.mountVisualPdfEditor(r, c) },
    { id: 'pdf-redact', category: 'pdf', catLabel: 'PDF', icon: '⬛', name: 'Redact PDF (Blackout)', desc: 'Black out sensitive names, account numbers, and private data before sharing PDFs.', keywords: 'redact pdf blackout censor hide sensitive text privacy', mount: (r, c) => window.UnmessPdfEditor.mountVisualPdfEditor(r, c) },
    { id: 'pdf-to-text', category: 'pdf', catLabel: 'PDF', icon: '📃', name: 'PDF to Text (.txt)', desc: 'Extract clean plain text from every page of a PDF for copying or analysis.', keywords: 'pdf to text extract txt copy text from pdf', mount: (r, c) => window.UnmessPdfPro.mountPdfToMd(r, c) },
    { id: 'pdf-to-html', category: 'pdf', catLabel: 'PDF', icon: '🌐', name: 'PDF to HTML', desc: 'Convert PDF page content into clean, semantic standalone .HTML markup.', keywords: 'pdf to html convert pdf web page markup', mount: (r, c) => window.UnmessPdfAll.mountPdfToHtml(r, c) },
    { id: 'pdf-to-jpg', category: 'pdf', catLabel: 'PDF', icon: '🖼️', name: 'PDF to JPG', desc: 'Export every page of a PDF as crisp high-resolution JPG images locally.', keywords: 'pdf to jpg pdf to jpeg convert pdf pages images', mount: (r, c) => window.UnmessPdfPro.mountPdfToImg(r, c) },
    { id: 'pdf-to-png', category: 'pdf', catLabel: 'PDF', icon: '🖼️', name: 'PDF to PNG', desc: 'Render PDF pages into lossless high-DPI PNG images right in your browser.', keywords: 'pdf to png lossless convert pdf pages png', mount: (r, c) => window.UnmessPdfPro.mountPdfToImg(r, c) },
    { id: 'pdf-to-webp', category: 'pdf', catLabel: 'PDF', icon: '🖼️', name: 'PDF to WebP', desc: 'Convert PDF pages into lightweight modern WebP images for fast web publishing.', keywords: 'pdf to webp lightweight convert pdf image', mount: (r, c) => window.UnmessPdfPro.mountPdfToImg(r, c) },
    { id: 'pdf-screenshot', category: 'pdf', catLabel: 'PDF', icon: '📸', name: 'PDF Screenshot (Retina PNG)', desc: 'Capture any single PDF page as a sharp 2.2× retina PNG snapshot.', keywords: 'pdf screenshot capture pdf page snapshot png', mount: (r, c) => window.UnmessPdfAll.mountPdfScreenshot(r, c) },
    { id: 'pdf-rm-meta', category: 'pdf', catLabel: 'PDF', icon: '🛡️', name: 'Remove PDF Metadata', desc: '1-click scrub of Author, Title, Subject, Keywords, Creator & Producer tags.', keywords: 'remove pdf metadata scrub author privacy clean properties', mount: (r, c) => window.UnmessPdfAll.mountRemoveMetaQuick(r, c) },
    { id: 'pdf-size-analyze', category: 'pdf', catLabel: 'PDF', icon: '📊', name: 'PDF Size Analyzer', desc: 'Inspect total file size, average KB per page, and page dimensions across a PDF.', keywords: 'pdf size analyzer file size kb per page audit', mount: (r, c) => window.UnmessPdfAll.mountInspector(r, c, 'analyzer') },
    { id: 'pdf-structure', category: 'pdf', catLabel: 'PDF', icon: '🔬', name: 'PDF Structure Inspector', desc: 'Inspect PDF header version, page count, point/mm dimensions, and paper standards.', keywords: 'pdf structure inspector analyze properties specs', mount: (r, c) => window.UnmessPdfAll.mountInspector(r, c, 'structure') },
    { id: 'pdf-page-count', category: 'pdf', catLabel: 'PDF', icon: '🔢', name: 'PDF Page Counter', desc: 'Instantly count total pages and inspect page breakdown of any PDF locally.', keywords: 'pdf page counter count pages in pdf', mount: (r, c) => window.UnmessPdfAll.mountInspector(r, c, 'pages') },
    { id: 'pdf-page-size', category: 'pdf', catLabel: 'PDF', icon: '📐', name: 'PDF Page Size & Orientation', desc: 'Check exact width, height (pt & mm), A4/Letter match, and Portrait/Landscape per page.', keywords: 'pdf page size orientation a4 letter dimensions check', mount: (r, c) => window.UnmessPdfAll.mountInspector(r, c, 'sizes') },
    { id: 'pdf-version', category: 'pdf', catLabel: 'PDF', icon: '🏷️', name: 'PDF Version Checker', desc: 'Check the exact PDF specification version (1.4, 1.7, 2.0) and page layout.', keywords: 'pdf version checker pdf 1.7 1.4 2.0 spec', mount: (r, c) => window.UnmessPdfAll.mountInspector(r, c, 'structure') },
    { id: 'pdf-fonts', category: 'pdf', catLabel: 'PDF', icon: '🔤', name: 'PDF Font Inspector', desc: 'List all text font families detected inside a PDF document privately.', keywords: 'pdf font inspector list embedded fonts detect typography', mount: (r, c) => window.UnmessPdfAll.mountInspector(r, c, 'fonts') },
    { id: 'pdf-word-count', category: 'pdf', catLabel: 'PDF', icon: '📝', name: 'PDF Word Counter', desc: 'Count total words, characters, per-page word breakdown, and estimated reading time.', keywords: 'pdf word counter count words characters reading time pdf', mount: (r, c) => window.UnmessPdfAll.mountInspector(r, c, 'words') },
    { id: 'pdf-add-wm', category: 'pdf', catLabel: 'PDF', icon: '💧', name: 'Add Watermark to PDF', desc: 'Stamp custom diagonal text watermarks (DRAFT, CONFIDENTIAL, SAMPLE) across every page.', keywords: 'add watermark to pdf stamp text confidential draft', mount: (r, c) => window.UnmessPdf.mountWatermarkPdf(r, c) },
    { id: 'pdf-add-nums', category: 'pdf', catLabel: 'PDF', icon: '#️⃣', name: 'Add Page Numbers to PDF', desc: 'Stamp clean sequential page numbers onto every page of your PDF report.', keywords: 'add page numbers to pdf number pdf pages footer', mount: (r, c) => window.UnmessPdf.mountWatermarkPdf(r, c) },
    { id: 'pdf-header-footer', category: 'pdf', catLabel: 'PDF', icon: '📄', name: 'PDF Header & Footer', desc: 'Add custom top headers and bottom footers to every page of a PDF document.', keywords: 'pdf header footer add running header footer stamp', mount: (r, c) => window.UnmessPdfSejda.mountBatesHeader(r, c) },
    { id: 'pdf-add-date', category: 'pdf', catLabel: 'PDF', icon: '📅', name: 'Add Date to PDF', desc: 'Stamp today’s date or any custom date onto the top or bottom corner of every PDF page.', keywords: 'add date to pdf timestamp date stamp pdf pages', mount: (r, c) => window.UnmessPdfAll.mountAddDate(r, c) },
    { id: 'pdf-rm-range', category: 'pdf', catLabel: 'PDF', icon: '✂️', name: 'Remove Pages by Range', desc: 'Delete entire page ranges (e.g. 1-3, 8-12) from large PDFs in seconds.', keywords: 'remove pages by range delete page range trim pdf', mount: (r, c) => window.UnmessPdfPro.mountRemovePages(r, c) },
    { id: 'pdf-text-to-pdf', category: 'pdf', catLabel: 'PDF', icon: '📝', name: 'Text to PDF', desc: 'Turn plain text notes, meeting minutes, or code snippets into a clean A4 PDF.', keywords: 'text to pdf txt to pdf convert plain text to pdf', mount: (r, c) => window.UnmessPdfPro.mountHtmlToPdf(r, c) },
    { id: 'pdf-md-to-pdf', category: 'pdf', catLabel: 'PDF', icon: 'M↓', name: 'Markdown to PDF', desc: 'Convert Markdown notes and READMEs cleanly into printable A4 PDF documents.', keywords: 'markdown to pdf md to pdf convert readme to pdf', mount: (r, c) => window.UnmessPdfPro.mountHtmlToPdf(r, c) },
    { id: 'pdf-add-margins', category: 'pdf', catLabel: 'PDF', icon: '⬜', name: 'Add Margins to PDF', desc: 'Add clean white binding or note-taking margins around every PDF page.', keywords: 'add margins to pdf padding border binding space resize', mount: (r, c) => window.UnmessPdfSejda.mountResizePdf(r, c) },

    // IMAGE LAB (13)
    { id: 'img-compress', category: 'images', catLabel: 'Images', icon: '🗜️', name: 'Bulk Image Compressor', desc: 'Shrink JPG, PNG, and WebP file sizes with a quality slider and live KB savings.', keywords: 'compress image reduce kb shrink photo optimize jpg png webp tinypng', mount: (r, c) => window.UnmessImages.mountCompressImg(r, c) },
    { id: 'img-upscale', category: 'images', catLabel: 'Images', icon: '🔍', name: 'Upscale Image (2× / 4×)', desc: 'Enlarge low-resolution photos up to 4× with crisp edge sharpening right in your browser.', keywords: 'upscale image enlarge photo hd sharpener increase resolution 2x 4x', mount: (r, c) => window.UnmessImagesPro.mountUpscale(r, c) },
    { id: 'img-remove-bg', category: 'images', catLabel: 'Images', icon: '🪄', name: 'Remove Background', desc: 'Remove solid or studio backgrounds into clean transparent PNGs with color & tolerance controls.', keywords: 'remove background transparent png cutout logo signature bg remover', mount: (r, c) => window.UnmessImagesPro.mountRemoveBg(r, c) },
    { id: 'img-editor', category: 'images', catLabel: 'Images', icon: '🎨', name: 'Photo Editor & Filters', desc: 'Adjust brightness, contrast, saturation, sepia, blur, or apply 1-click presets (Vivid, B&W, Vintage).', keywords: 'photo editor image filters brightness contrast saturation vintage bw', mount: (r, c) => window.UnmessImagesPro.mountPhotoEditor(r, c) },
    { id: 'img-meme', category: 'images', catLabel: 'Images', icon: '😂', name: 'Meme Generator', desc: 'Add bold Impact-style top and bottom captions to any image with zero watermarks.', keywords: 'meme generator create meme funny caption image text maker', mount: (r, c) => window.UnmessImagesPro.mountMeme(r, c) },
    { id: 'img-convert', category: 'images', catLabel: 'Images', icon: '🔄', name: 'Image Format Converter', desc: 'Batch convert PNG ↔ JPG ↔ WebP with clean white-background handling for transparent PNGs.', keywords: 'png to jpg jpg to png convert to jpg convert from jpg webp converter image format', mount: (r, c) => window.UnmessImages.mountConvertImg(r, c) },
    { id: 'img-resize', category: 'images', catLabel: 'Images', icon: '📐', name: 'Bulk Image Resizer', desc: 'Resize images to exact pixels with presets for Instagram, YouTube, Shopify, and Passport photos.', keywords: 'resize image change pixels instagram youtube shopify passport photo size', mount: (r, c) => window.UnmessImages.mountResizeImg(r, c) },
    { id: 'img-transform', category: 'images', catLabel: 'Images', icon: '✂️', name: 'Rotate, Flip & Square Crop', desc: 'Quickly rotate 90°, mirror flip, center square-crop, or convert photos to grayscale.', keywords: 'crop image rotate photo flip image square crop grayscale black and white', mount: (r, c) => window.UnmessImages.mountTransformImg(r, c) },
    { id: 'img-html', category: 'images', catLabel: 'Images', icon: '🌐', name: 'HTML to Image (PNG)', desc: 'Render custom HTML/CSS cards, banners, or code snippets directly into crisp PNG images.', keywords: 'html to image html to png css card generator screenshot', mount: (r, c) => window.UnmessImagesPro.mountHtmlToImg(r, c) },
    { id: 'img-watermark', category: 'images', catLabel: 'Images', icon: '🏷️', name: 'Watermark Image', desc: 'Stamp diagonal tiled or corner text watermarks with custom opacity and color onto your photos.', keywords: 'watermark image protect photo add copyright text stamp', mount: (r, c) => window.UnmessImagesPro.mountWatermarkImg(r, c) },
    { id: 'img-blur', category: 'images', catLabel: 'Images', icon: '🕶️', name: 'Blur Face & Privacy Redact', desc: 'Pixelate or blackout faces and sensitive info (emails, phone numbers, IDs) before sharing.', keywords: 'blur face blur image redact screenshot hide sensitive info pixelate censor photo', mount: (r, c) => window.UnmessImages.mountBlurRedact(r, c) },
    { id: 'img-exif', category: 'images', catLabel: 'Images', icon: '🛡️', name: 'Strip EXIF & GPS Metadata', desc: 'Scrub camera model, timestamps, and hidden GPS coordinates from photos before sharing.', keywords: 'strip exif remove metadata remove gps location from photo privacy', mount: (r, c) => window.UnmessImages.mountStripExif(r, c) },
    { id: 'img-base64', category: 'images', catLabel: 'Images', icon: '🧬', name: 'Image to Base64', desc: 'Convert any PNG, JPG, SVG, or WebP into a ready-to-paste Base64 Data URL.', keywords: 'image to base64 png to data url encode image html css', mount: (r, c) => window.UnmessImages.mountImgBase64(r, c) },
    { id: 'img-screenshot', category: 'images', catLabel: 'Images', icon: '✨', name: 'Screenshot Studio & Mockup', desc: 'Frame screenshots inside macOS windows or browser mockups with smooth gradients and shadows.', keywords: 'screenshot studio macos window mockup browser frame twitter post image', mount: (r, c) => window.UnmessImagesStudio.mountScreenshotStudio(r, c) },
    { id: 'img-split', category: 'images', catLabel: 'Images', icon: '⊞', name: 'Image Splitter (Grid Slicer)', desc: 'Slice any image into a 2×2, 3×3 Instagram grid, or custom rows × columns tiles.', keywords: 'image splitter grid slicer instagram 3x3 grid cut photo into tiles', mount: (r, c) => window.UnmessImagesStudio.mountSplitter(r, c) },
    { id: 'img-stitch-v', category: 'images', catLabel: 'Images', icon: '🧩', name: 'Stitch Screenshots (Vertical)', desc: 'Combine multiple tall screenshots into one clean scrolling vertical PNG.', keywords: 'stitch screenshots vertical combine images join photos vertically', mount: (r, c) => window.UnmessImagesStudio.mountStitch(r, c, 'vertical') },
    { id: 'img-stitch-h', category: 'images', catLabel: 'Images', icon: '↔️', name: 'Combine Images (Side by Side)', desc: 'Join 2 or more images horizontally side-by-side into one wide comparison image.', keywords: 'combine images side by side horizontal merge photos', mount: (r, c) => window.UnmessImagesStudio.mountStitch(r, c, 'horizontal') },
    { id: 'img-contact', category: 'images', catLabel: 'Images', icon: '🎞️', name: 'Contact Sheet Maker', desc: 'Arrange multiple photos neatly into a clean 2-column grid contact sheet.', keywords: 'contact sheet photo grid collage maker', mount: (r, c) => window.UnmessImagesStudio.mountStitch(r, c, 'grid') },
    { id: 'img-circle', category: 'images', catLabel: 'Images', icon: '⭕', name: 'Circle Crop (Avatar Maker)', desc: 'Crop any photo into a crisp transparent circular profile picture or avatar PNG.', keywords: 'circle crop round avatar profile picture transparent circle png', mount: (r, c) => window.UnmessImagesStudio.mountShapeFrame(r, c, 'circle') },
    { id: 'img-rounded', category: 'images', catLabel: 'Images', icon: '▢', name: 'Rounded Corners PNG', desc: 'Round the corners of any image with a custom radius and transparent background.', keywords: 'rounded corners image transparent png smooth edges', mount: (r, c) => window.UnmessImagesStudio.mountShapeFrame(r, c, 'rounded') },
    { id: 'img-border', category: 'images', catLabel: 'Images', icon: '🖼️', name: 'Add Border & Photo Frame', desc: 'Add clean white, black, or custom-colored padding borders around any photo.', keywords: 'add border photo frame padding polaroid white border', mount: (r, c) => window.UnmessImagesStudio.mountShapeFrame(r, c, 'border') },
    { id: 'img-palette', category: 'images', catLabel: 'Images', icon: '🎨', name: 'Color Palette from Image', desc: 'Extract dominant HEX colors from any photo with 1-click copy and CSS variables.', keywords: 'color palette from image extract dominant colors color extractor hex', mount: (r, c) => window.UnmessImagesStudio.mountColorPalette(r, c) },
    { id: 'img-compare', category: 'images', catLabel: 'Images', icon: '⚖️', name: 'Image Compare Slider', desc: 'Compare two images side-by-side with an interactive before/after split slider.', keywords: 'image compare before after slider diff photos', mount: (r, c) => window.UnmessImagesStudio.mountImageCompare(r, c) },
    { id: 'img-inspect', category: 'images', catLabel: 'Images', icon: '📐', name: 'Image Dimensions & Inspector', desc: 'Check exact width, height, aspect ratio, megapixels, and file size instantly.', keywords: 'image dimensions metadata inspector width height aspect ratio megapixels', mount: (r, c) => window.UnmessImagesStudio.mountInspector(r, c) },
    { id: 'img-duotone', category: 'images', catLabel: 'Images', icon: '🌗', name: 'Duotone & Creative Effects', desc: 'Apply Duotone, Posterize, B&W Threshold, and artistic color treatments locally.', keywords: 'duotone image effects posterize threshold artistic filter', mount: (r, c) => window.UnmessImagesStudio.mountEffects(r, c, 'duotone') },
    { id: 'img-invert', category: 'images', catLabel: 'Images', icon: '🎞️', name: 'Invert Colors (Negative)', desc: 'Create a clean photographic negative by inverting every RGB pixel.', keywords: 'invert colors negative photo reverse image colors', mount: (r, c) => window.UnmessImagesStudio.mountEffects(r, c, 'invert') },
    { id: 'img-pixelate', category: 'images', catLabel: 'Images', icon: '👾', name: 'Pixelate Image (8-Bit)', desc: 'Give any photo a retro blocky pixel-art look with one click.', keywords: 'pixelate image 8bit pixel art mosaic photo', mount: (r, c) => window.UnmessImagesStudio.mountEffects(r, c, 'pixelate') },
    { id: 'img-vignette', category: 'images', catLabel: 'Images', icon: '🌑', name: 'Vignette Photo Effect', desc: 'Darken photo edges subtly to pull focus toward the center subject.', keywords: 'vignette image darken edges cinema photo effect', mount: (r, c) => window.UnmessImagesStudio.mountEffects(r, c, 'vignette') },
    { id: 'img-colorblind', category: 'images', catLabel: 'Images', icon: '👁️', name: 'Color Blindness Simulator', desc: 'Preview how your UI, charts, or photos appear under Deuteranopia color vision.', keywords: 'color blindness simulator accessibility deuteranopia check image', mount: (r, c) => window.UnmessImagesStudio.mountEffects(r, c, 'colorblind') },
    { id: 'img-favicon', category: 'images', catLabel: 'Images', icon: '🎯', name: 'Favicon & App Icon Generator', desc: 'Generate 32px, 64px, Apple Touch 180px, and PWA 512px icons from any logo or emoji.', keywords: 'favicon generator app icon emoji favicon apple touch icon pwa', mount: (r, c) => window.UnmessImagesStudio.mountFaviconGen(r, c) },
    { id: 'img-sig-extract', category: 'images', catLabel: 'Images', icon: '✍️', name: 'Signature Extractor', desc: 'Lift a handwritten signature off white paper into a crisp transparent PNG.', keywords: 'signature extractor handwritten signature transparent png remove paper', mount: (r, c) => window.UnmessImagesStudio.mountSignatureExtractor(r, c) },
    { id: 'img-ascii', category: 'images', catLabel: 'Images', icon: '🔤', name: 'Image to ASCII Art', desc: 'Convert any photo or logo into crisp copyable plain-text ASCII art.', keywords: 'image to ascii art text art generator', mount: (r, c) => window.UnmessImagesStudio.mountAscii(r, c) },
    { id: 'img-svg-png', category: 'images', catLabel: 'Images', icon: '🖼️', name: 'SVG to PNG Converter', desc: 'Rasterize any .SVG file or raw SVG code into crisp 1×, 2×, or 4× PNGs.', keywords: 'svg to png rasterize svg vector to png retina', mount: (r, c) => window.UnmessImagesStudio.mountSvgToPng(r, c) },
    { id: 'img-placeholder', category: 'images', catLabel: 'Images', icon: '📦', name: 'Placeholder Image Generator', desc: 'Generate clean dummy PNG banners at any exact pixel size and color.', keywords: 'placeholder image generator dummy png banner size', mount: (r, c) => window.UnmessImagesStudio.mountPlaceholderBg(r, c, 'placeholder') },
    { id: 'img-mesh-bg', category: 'images', catLabel: 'Images', icon: '🌈', name: 'Mesh Gradient & Pattern Maker', desc: 'Export custom high-res mesh gradients and minimal dot-grid PNG wallpapers.', keywords: 'mesh gradient generator background pattern wallpaper dot grid png', mount: (r, c) => window.UnmessImagesStudio.mountPlaceholderBg(r, c, 'mesh') },
    { id: 'img-webcam', category: 'images', catLabel: 'Images', icon: '📷', name: 'Webcam Photo Capture', desc: 'Snap and download a quick photo directly from your webcam with zero uploads.', keywords: 'webcam photo take picture camera capture online', mount: (r, c) => window.UnmessImagesStudio.mountWebcam(r, c) },
    { id: 'img-jpg-png', category: 'images', catLabel: 'Images', icon: '🔁', name: 'JPG to PNG / PNG to JPG', desc: 'Fast dedicated batch converter for JPG, PNG, and WebP formats.', keywords: 'jpg to png png to jpg webp to png webp to jpg avif bmp gif', mount: (r, c) => window.UnmessImages.mountConvertImg(r, c) },
    { id: 'img-greenscreen', category: 'images', catLabel: 'Images', icon: '🟩', name: 'Green Screen / White BG Remover', desc: 'Chroma-key out green screen or white backgrounds into transparent PNGs.', keywords: 'green screen remover remove white background chroma key transparent', mount: (r, c) => window.UnmessImagesPro.mountRemoveBg(r, c) },
    { id: 'img-exact-kb', category: 'images', catLabel: 'Images', icon: '🎯', name: 'Compress Image to Exact KB (20/50/100KB)', desc: 'Hit strict 20KB, 50KB, or 100KB limits for SSC, UPSC, NEET, PAN & KYC portals automatically.', keywords: 'compress image to 20kb 50kb 100kb reduce photo size kb ssc upsc pan exam', mount: (r, c) => window.UnmessTrending.mountExactKb(r, c) },
    { id: 'img-passport', category: 'images', catLabel: 'Images', icon: '🪪', name: 'Passport Photo Maker & A4 Sheet', desc: 'Crop to 35×45mm India Passport, PAN, or US Visa and build printable A4 / 4×6 sheets.', keywords: 'passport size photo maker a4 sheet 35x45mm pan card photo visa print sheet', mount: (r, c) => window.UnmessTrending.mountPassportPhoto(r, c) },
    { id: 'img-id-merge', category: 'images', catLabel: 'Images', icon: '🆔', name: 'ID Card / Aadhaar Front-Back Merger', desc: 'Place front and back ID card photos cleanly onto one printable A4 page — 0 bytes uploaded.', keywords: 'aadhaar front back merge id card merger pan card print single page', mount: (r, c) => window.UnmessTrending.mountIdMerger(r, c) },
    { id: 'img-optimizer', category: 'images', catLabel: 'Images', icon: '⚡', name: 'Image Optimizer (WebP)', desc: 'One-click WebP optimization for fast web loading and Core Web Vitals.', keywords: 'image optimizer webp optimize web image', mount: (r, c) => window.UnmessImagesAll.mountPresetConvert(r, c, 'image/webp', 'webp', 'WebP Optimizer') },
    { id: 'img-batch-resize', category: 'images', catLabel: 'Images', icon: '📐', name: 'Batch Resize Images', desc: 'Resize dozens of images to uniform pixel dimensions at once.', keywords: 'batch resize multiple images bulk resize', mount: (r, c) => window.UnmessImages.mountResizeImg(r, c) },
    { id: 'img-batch-convert', category: 'images', catLabel: 'Images', icon: '🔄', name: 'Batch Image Converter', desc: 'Convert dozens of images into PNG, JPG, or WebP in one pass.', keywords: 'batch converter bulk convert images format', mount: (r, c) => window.UnmessImages.mountConvertImg(r, c) },
    { id: 'img-batch-compress', category: 'images', catLabel: 'Images', icon: '🗜️', name: 'Batch Image Compressor', desc: 'Compress a whole folder of photos locally with live KB savings.', keywords: 'batch compress bulk shrink photos folder', mount: (r, c) => window.UnmessImages.mountCompressImg(r, c) },
    { id: 'img-cropper', category: 'images', catLabel: 'Images', icon: '✂️', name: 'Image Cropper', desc: 'Crop photos cleanly to 1:1, 16:9, 4:3, or 9:16 aspect ratios.', keywords: 'image cropper crop photo aspect ratio', mount: (r, c) => window.UnmessImagesAll.mountBatchTransform(r, c, 'ratio') },
    { id: 'img-rotator', category: 'images', catLabel: 'Images', icon: '↻', name: 'Image Rotator', desc: 'Rotate sideways or upside-down images 90°, 180°, or 270°.', keywords: 'image rotator rotate photo 90 degrees', mount: (r, c) => window.UnmessImagesAll.mountBatchTransform(r, c, 'rotate') },
    { id: 'img-flipper', category: 'images', catLabel: 'Images', icon: '⇄', name: 'Image Flipper (Mirror)', desc: 'Mirror any image horizontally or flip vertically in 1 click.', keywords: 'image flipper mirror photo flip horizontal vertical', mount: (r, c) => window.UnmessImages.mountTransformImg(r, c) },
    { id: 'img-batch-rotate', category: 'images', catLabel: 'Images', icon: '🔁', name: 'Batch Rotate Images', desc: 'Rotate dozens of photos by 90°, 180°, or 270° all at once.', keywords: 'batch rotate multiple photos', mount: (r, c) => window.UnmessImagesAll.mountBatchTransform(r, c, 'rotate') },
    { id: 'img-batch-ratio', category: 'images', catLabel: 'Images', icon: '🔲', name: 'Batch Crop to Ratio', desc: 'Batch crop multiple photos to 1:1, 16:9, 4:3, or 9:16.', keywords: 'batch crop aspect ratio instagram youtube', mount: (r, c) => window.UnmessImagesAll.mountBatchTransform(r, c, 'ratio') },
    { id: 'img-viewer', category: 'images', catLabel: 'Images', icon: '🖼️', name: 'Private Image Viewer', desc: 'Open and flip through local photos cleanly without leaving your browser.', keywords: 'image viewer gallery inspect local photos', mount: (r, c) => window.UnmessImagesAll.mountViewer(r, c) },
    { id: 'img-metadata-view', category: 'images', catLabel: 'Images', icon: '🔎', name: 'Image Metadata Inspector', desc: 'Inspect image dimensions, aspect ratio, megapixels, and file type.', keywords: 'image metadata exif inspector dimensions', mount: (r, c) => window.UnmessImagesStudio.mountInspector(r, c) },
    { id: 'img-rm-meta', category: 'images', catLabel: 'Images', icon: '🧹', name: 'Remove Metadata (EXIF)', desc: 'Losslessly scrub camera, timestamp, and GPS metadata from JPG/PNG/WebP.', keywords: 'remove metadata exif gps privacy', mount: (r, c) => window.UnmessImages.mountStripExif(r, c) },
    { id: 'img-pixelate-area', category: 'images', catLabel: 'Images', icon: '🟦', name: 'Pixelate Selected Area', desc: 'Drag to pixelate specific faces, license plates, or text on a photo.', keywords: 'pixelate area censor mosaic redact', mount: (r, c) => window.UnmessImages.mountBlurRedact(r, c) },
    { id: 'img-color-extract', category: 'images', catLabel: 'Images', icon: '💧', name: 'Color Extractor', desc: 'Pull the most dominant HEX colors out of any image.', keywords: 'color extractor dominant color picker image', mount: (r, c) => window.UnmessImagesStudio.mountColorPalette(r, c) },
    { id: 'img-grayscale', category: 'images', catLabel: 'Images', icon: '⚫', name: 'Grayscale Image', desc: 'Convert any color photo cleanly into black-and-white grayscale.', keywords: 'grayscale image black and white photo', mount: (r, c) => window.UnmessImagesAll.mountArtFilter(r, c, 'grayscale') },
    { id: 'img-sepia', category: 'images', catLabel: 'Images', icon: '🟤', name: 'Sepia Filter', desc: 'Give any photo a warm vintage brown sepia tone.', keywords: 'sepia filter vintage brown photo', mount: (r, c) => window.UnmessImagesAll.mountArtFilter(r, c, 'sepia') },
    { id: 'img-posterize', category: 'images', catLabel: 'Images', icon: '🎭', name: 'Posterize Image', desc: 'Reduce an image to bold 4-level poster art colors.', keywords: 'posterize image pop art effect', mount: (r, c) => window.UnmessImagesStudio.mountEffects(r, c, 'posterize') },
    { id: 'img-threshold', category: 'images', catLabel: 'Images', icon: '◑', name: 'Black & White Threshold', desc: 'Pure high-contrast black and white silhouette cutoff.', keywords: 'black and white threshold stencil silhouette', mount: (r, c) => window.UnmessImagesStudio.mountEffects(r, c, 'threshold') },
    { id: 'img-emboss', category: 'images', catLabel: 'Images', icon: '🗿', name: 'Emboss Effect', desc: 'Apply a 3D raised stone relief emboss filter to any photo.', keywords: 'emboss effect relief 3d image filter', mount: (r, c) => window.UnmessImagesAll.mountArtFilter(r, c, 'emboss') },
    { id: 'img-edge', category: 'images', catLabel: 'Images', icon: '📐', name: 'Edge Detection (Sobel)', desc: 'Extract crisp Sobel edge outlines from any image.', keywords: 'edge detection sobel outlines contour image', mount: (r, c) => window.UnmessImagesAll.mountArtFilter(r, c, 'edge') },
    { id: 'img-sketch', category: 'images', catLabel: 'Images', icon: '✏️', name: 'Photo to Pencil Sketch', desc: 'Turn any photograph into a clean hand-drawn pencil sketch.', keywords: 'photo to pencil sketch drawing filter line art', mount: (r, c) => window.UnmessImagesAll.mountArtFilter(r, c, 'sketch') },
    { id: 'img-halftone', category: 'images', catLabel: 'Images', icon: '🔘', name: 'Halftone Generator', desc: 'Convert photos into classic comic-style halftone dot screens.', keywords: 'halftone generator comic dots pop art screen', mount: (r, c) => window.UnmessImagesAll.mountArtFilter(r, c, 'halftone') },
    { id: 'img-colorize', category: 'images', catLabel: 'Images', icon: '🖌️', name: 'Colorize / Tint Image', desc: 'Tint an entire image cleanly with any custom brand color.', keywords: 'colorize image tint photo monochrome color', mount: (r, c) => window.UnmessImagesAll.mountArtFilter(r, c, 'colorize') },
    { id: 'img-grain', category: 'images', catLabel: 'Images', icon: '🎞️', name: 'Film Grain Effect', desc: 'Add authentic analog 35mm film grain texture to digital photos.', keywords: 'film grain analog noise vintage photo', mount: (r, c) => window.UnmessImagesAll.mountArtFilter(r, c, 'grain') },
    { id: 'img-blur-whole', category: 'images', catLabel: 'Images', icon: '🌫️', name: 'Blur Image (Gaussian)', desc: 'Apply smooth Gaussian blur to create soft background images.', keywords: 'blur image gaussian blur background', mount: (r, c) => window.UnmessImagesAll.mountArtFilter(r, c, 'blur') },
    { id: 'img-sharpen', category: 'images', catLabel: 'Images', icon: '🔪', name: 'Sharpen Image', desc: 'Enhance crispness and fine edge detail on slightly soft photos.', keywords: 'sharpen image unblur crisp detail', mount: (r, c) => window.UnmessImagesAll.mountArtFilter(r, c, 'sharpen') },
    { id: 'img-gamma', category: 'images', catLabel: 'Images', icon: '☀️', name: 'Gamma Correction', desc: 'Brighten or darken photo midtones smoothly without clipping highlights.', keywords: 'gamma correction midtones exposure image', mount: (r, c) => window.UnmessImagesAll.mountArtFilter(r, c, 'gamma') },
    { id: 'img-hue', category: 'images', catLabel: 'Images', icon: '🎡', name: 'Hue Shift', desc: 'Rotate every color in an image smoothly around the 360° color wheel.', keywords: 'hue shift rotate colors color wheel image', mount: (r, c) => window.UnmessImagesAll.mountArtFilter(r, c, 'hue') },
    { id: 'img-solarize', category: 'images', catLabel: 'Images', icon: '⚡', name: 'Solarize Image', desc: 'Apply a surreal darkroom partial-inversion solarize effect.', keywords: 'solarize image darkroom surreal filter', mount: (r, c) => window.UnmessImagesAll.mountArtFilter(r, c, 'solarize') },
    { id: 'img-macos-frame', category: 'images', catLabel: 'Images', icon: '🖥️', name: 'macOS Window Frame', desc: 'Wrap any screenshot in a sleek macOS window with traffic lights.', keywords: 'macos window frame screenshot mockup apple', mount: (r, c) => window.UnmessImagesStudio.mountScreenshotStudio(r, c) },
    { id: 'img-browser-frame', category: 'images', catLabel: 'Images', icon: '🌐', name: 'Browser Mockup Frame', desc: 'Place any web screenshot inside a clean minimalist browser window.', keywords: 'browser mockup frame website screenshot', mount: (r, c) => window.UnmessImagesStudio.mountScreenshotStudio(r, c) },
    { id: 'img-win-frame', category: 'images', catLabel: 'Images', icon: '🪟', name: 'Windows Window Frame', desc: 'Wrap screenshots inside a clean Windows-style title bar frame.', keywords: 'windows window frame screenshot mockup', mount: (r, c) => window.UnmessImagesAll.mountDeviceMockup(r, c, 'Windows') },
    { id: 'img-phone-frame', category: 'images', catLabel: 'Images', icon: '📱', name: 'Phone Mockup Frame', desc: 'Frame mobile app screenshots cleanly inside a modern phone bezel.', keywords: 'phone mockup mobile frame iphone android screenshot', mount: (r, c) => window.UnmessImagesAll.mountDeviceMockup(r, c, 'Phone') },
    { id: 'img-laptop-frame', category: 'images', catLabel: 'Images', icon: '💻', name: 'Laptop Mockup Frame', desc: 'Place desktop app or website screenshots inside a sleek laptop screen.', keywords: 'laptop mockup macbook screen frame', mount: (r, c) => window.UnmessImagesAll.mountDeviceMockup(r, c, 'Laptop') },
    { id: 'img-conv-jpg-png', category: 'images', catLabel: 'Images', icon: '🔄', name: 'JPG to PNG', desc: 'Convert JPG / JPEG photos to lossless PNG images in bulk.', keywords: 'jpg to png jpeg to png converter', mount: (r, c) => window.UnmessImagesAll.mountPresetConvert(r, c, 'image/png', 'png', 'JPG to PNG') },
    { id: 'img-conv-png-jpg', category: 'images', catLabel: 'Images', icon: '🔄', name: 'PNG to JPG', desc: 'Convert heavy PNGs into lightweight JPGs with clean white fill.', keywords: 'png to jpg png to jpeg converter', mount: (r, c) => window.UnmessImagesAll.mountPresetConvert(r, c, 'image/jpeg', 'jpg', 'PNG to JPG') },
    { id: 'img-conv-jpg-webp', category: 'images', catLabel: 'Images', icon: '🔄', name: 'JPG to WebP', desc: 'Convert JPG photos into ultra-fast modern WebP images.', keywords: 'jpg to webp jpeg to webp', mount: (r, c) => window.UnmessImagesAll.mountPresetConvert(r, c, 'image/webp', 'webp', 'JPG to WebP') },
    { id: 'img-conv-png-webp', category: 'images', catLabel: 'Images', icon: '🔄', name: 'PNG to WebP', desc: 'Convert transparent PNGs into lightweight WebP images.', keywords: 'png to webp transparent webp', mount: (r, c) => window.UnmessImagesAll.mountPresetConvert(r, c, 'image/webp', 'webp', 'PNG to WebP') },
    { id: 'img-conv-webp-jpg', category: 'images', catLabel: 'Images', icon: '🔄', name: 'WebP to JPG', desc: 'Convert WebP images into universally compatible JPGs.', keywords: 'webp to jpg webp to jpeg', mount: (r, c) => window.UnmessImagesAll.mountPresetConvert(r, c, 'image/jpeg', 'jpg', 'WebP to JPG') },
    { id: 'img-conv-webp-png', category: 'images', catLabel: 'Images', icon: '🔄', name: 'WebP to PNG', desc: 'Convert WebP images into crisp lossless PNG files.', keywords: 'webp to png converter', mount: (r, c) => window.UnmessImagesAll.mountPresetConvert(r, c, 'image/png', 'png', 'WebP to PNG') },
    { id: 'img-conv-avif-jpg', category: 'images', catLabel: 'Images', icon: '🔄', name: 'AVIF to JPG', desc: 'Convert AVIF images directly into standard JPGs in your browser.', keywords: 'avif to jpg avif converter', mount: (r, c) => window.UnmessImagesAll.mountPresetConvert(r, c, 'image/jpeg', 'jpg', 'AVIF to JPG') },
    { id: 'img-conv-avif-png', category: 'images', catLabel: 'Images', icon: '🔄', name: 'AVIF to PNG', desc: 'Convert AVIF images directly into lossless PNGs.', keywords: 'avif to png converter', mount: (r, c) => window.UnmessImagesAll.mountPresetConvert(r, c, 'image/png', 'png', 'AVIF to PNG') },
    { id: 'img-conv-bmp-png', category: 'images', catLabel: 'Images', icon: '🔄', name: 'BMP to PNG', desc: 'Convert uncompressed BMP bitmaps into compact PNGs.', keywords: 'bmp to png bitmap converter', mount: (r, c) => window.UnmessImagesAll.mountPresetConvert(r, c, 'image/png', 'png', 'BMP to PNG') },
    { id: 'img-conv-gif-png', category: 'images', catLabel: 'Images', icon: '🔄', name: 'GIF to PNG', desc: 'Extract a crisp static PNG frame from any GIF image.', keywords: 'gif to png static frame', mount: (r, c) => window.UnmessImagesAll.mountPresetConvert(r, c, 'image/png', 'png', 'GIF to PNG') },
    { id: 'img-to-ico', category: 'images', catLabel: 'Images', icon: '🎯', name: 'Image to ICO (Favicon)', desc: 'Convert any PNG, JPG, or SVG logo into a 64×64 .ICO favicon.', keywords: 'image to ico png to ico favicon converter', mount: (r, c) => window.UnmessImagesAll.mountPresetConvert(r, c, 'image/png', 'ico', 'Image to ICO') },
    { id: 'img-emoji-fav', category: 'images', catLabel: 'Images', icon: '😀', name: 'Letter / Emoji Favicon', desc: 'Generate crisp website favicons from any letter or emoji instantly.', keywords: 'emoji favicon letter favicon generator', mount: (r, c) => window.UnmessImagesStudio.mountFaviconGen(r, c) },
    { id: 'img-app-icons', category: 'images', catLabel: 'Images', icon: '📲', name: 'App Icon Generator', desc: 'Generate iOS, Android, and PWA icon sizes from one master logo.', keywords: 'app icon generator ios android pwa icons', mount: (r, c) => window.UnmessImagesStudio.mountFaviconGen(r, c) },
    { id: 'img-rm-white', category: 'images', catLabel: 'Images', icon: '⬜', name: 'Remove White Background', desc: 'Turn white pixels transparent cleanly for logos and icons.', keywords: 'remove white background transparent logo', mount: (r, c) => window.UnmessImagesPro.mountRemoveBg(r, c) },
    { id: 'img-add-caption', category: 'images', catLabel: 'Images', icon: '💬', name: 'Add Caption to Image', desc: 'Attach a clean caption bar above or below any photograph.', keywords: 'add caption to image photo subtitle bar', mount: (r, c) => window.UnmessImagesAll.mountCaptionText(r, c, 'caption') },
    { id: 'img-add-text', category: 'images', catLabel: 'Images', icon: '🔤', name: 'Add Text to Image', desc: 'Place clean custom text overlays directly onto any image.', keywords: 'add text to image write on photo overlay', mount: (r, c) => window.UnmessImagesAll.mountCaptionText(r, c, 'text') },
    { id: 'img-sprite', category: 'images', catLabel: 'Images', icon: '🎮', name: 'Sprite Sheet Generator', desc: 'Pack multiple game icons or frames cleanly into a single PNG sprite sheet.', keywords: 'sprite sheet generator pack frames game icons png', mount: (r, c) => window.UnmessImagesStudio.mountStitch(r, c, 'horizontal') },
    { id: 'img-batch-proc', category: 'images', catLabel: 'Images', icon: '⚙️', name: 'Batch Image Processor', desc: 'Optimize and convert multiple images in one fast local batch.', keywords: 'batch image processor bulk optimize', mount: (r, c) => window.UnmessImages.mountCompressImg(r, c) },
    { id: 'img-noise-tex', category: 'images', catLabel: 'Images', icon: '🌫️', name: 'Noise Texture Generator', desc: 'Generate downloadable subtle grain & noise texture PNGs.', keywords: 'noise texture generator grain background png', mount: (r, c) => window.UnmessImagesAll.mountTexturePattern(r, c, 'noise') },
    { id: 'img-css-pattern', category: 'images', catLabel: 'Images', icon: '🏁', name: 'CSS Pattern Generator', desc: 'Generate crisp grid/dot backgrounds with 1-click CSS copy & PNG export.', keywords: 'css pattern generator grid background dots', mount: (r, c) => window.UnmessImagesAll.mountTexturePattern(r, c, 'css') },
    { id: 'img-pattern-gen', category: 'images', catLabel: 'Images', icon: '💠', name: 'Dot & Grid Pattern Maker', desc: 'Create minimal geometric dot-grid wallpapers at any resolution.', keywords: 'pattern generator dot grid wallpaper png', mount: (r, c) => window.UnmessImagesStudio.mountPlaceholderBg(r, c, 'dots') },
    { id: 'img-bg-gen', category: 'images', catLabel: 'Images', icon: '🌅', name: 'Background Generator', desc: 'Create clean solid, mesh, or gradient wallpapers for slides & posts.', keywords: 'background generator wallpaper maker gradient', mount: (r, c) => window.UnmessImagesStudio.mountPlaceholderBg(r, c, 'mesh') },
    { id: 'img-filters-hub', category: 'images', catLabel: 'Images', icon: '🎞️', name: 'Image Filters (Noir / Warm / Vivid)', desc: 'Apply 1-click cinematic color presets to any photo.', keywords: 'image filters noir warm vivid vintage preset', mount: (r, c) => window.UnmessImagesPro.mountPhotoEditor(r, c) },
    { id: 'img-effects-hub', category: 'images', catLabel: 'Images', icon: '✨', name: 'Image Effects Studio', desc: 'Explore Duotone, Posterize, Vignette, Negative, and Pixelate effects.', keywords: 'image effects studio duotone negative pixelate', mount: (r, c) => window.UnmessImagesStudio.mountEffects(r, c, 'duotone') },
    { id: 'img-cb-check', category: 'images', catLabel: 'Images', icon: '👓', name: 'Color Blindness Check', desc: 'Verify accessibility of charts and UI graphics for color-blind readers.', keywords: 'color blindness check accessibility wcag image', mount: (r, c) => window.UnmessImagesStudio.mountEffects(r, c, 'colorblind') },
    { id: 'img-batch-edit', category: 'images', catLabel: 'Images', icon: '🪄', name: 'Rotate, Flip & Crop (Batch)', desc: 'Batch crop or rotate multiple photos cleanly in one workflow.', keywords: 'rotate flip crop batch images', mount: (r, c) => window.UnmessImagesAll.mountBatchTransform(r, c, 'ratio') },

    // TEXT & WRITING (22)
    { id: 'text-count', category: 'text', catLabel: 'Text', icon: '📝', name: 'Word & Character Counter', desc: 'Count words, characters, reading time, and live limits for X, LinkedIn, and SEO meta descriptions.', keywords: 'word counter character counter reading time twitter linkedin limit', mount: (r, c) => window.UnmessText.mountWordCounter(r, c) },
    { id: 'text-case', category: 'text', catLabel: 'Text', icon: 'Aa', name: 'Case Converter', desc: 'Convert text between UPPERCASE, lowercase, Title Case, Sentence case, camelCase, snake_case & kebab-case.', keywords: 'case converter uppercase lowercase title case camelcase snakecase', mount: (r, c) => window.UnmessText.mountCaseConv(r, c) },
    { id: 'text-lines', category: 'text', catLabel: 'Text', icon: '🧹', name: 'Clean, Dedupe & Sort Lines', desc: 'Remove duplicate lines, strip empty lines, trim extra spaces, and sort lists A–Z or Z–A.', keywords: 'remove duplicate lines sort list alphabetically remove blank lines text cleaner', mount: (r, c) => window.UnmessText.mountLineTools(r, c) },
    { id: 'text-diff', category: 'text', catLabel: 'Text', icon: '⚖️', name: 'Text Diff Checker', desc: 'Compare two pieces of text or code line-by-line to spot additions and removals instantly.', keywords: 'text diff compare text find differences code diff checker', mount: (r, c) => window.UnmessText.mountTextDiff(r, c) },
    { id: 'text-extract', category: 'text', catLabel: 'Text', icon: '🧲', name: 'Extract Emails, URLs & Numbers', desc: 'Pull every unique email address, link, or phone number out of messy notes or web text.', keywords: 'extract emails extract urls phone number extractor scrape text', mount: (r, c) => window.UnmessText.mountExtractor(r, c) },
    { id: 'text-md', category: 'text', catLabel: 'Text', icon: 'M↓', name: 'Markdown Live Editor', desc: 'Write Markdown with an instant formatted preview and 1-click HTML export.', keywords: 'markdown editor preview markdown to html converter', mount: (r, c) => window.UnmessText.mountMarkdown(r, c) },
    { id: 'text-find-rep', category: 'text', catLabel: 'Text', icon: '🔎', name: 'Find & Replace (Regex)', desc: 'Search and replace across large text blocks using plain text or regular expressions.', keywords: 'find replace regex text search', mount: (r, c) => window.UnmessMega.mountTextSuite(r, c, 'findreplace') },
    { id: 'text-line-nums', category: 'text', catLabel: 'Text', icon: '🔢', name: 'Line Numbers Tool', desc: 'Prepend clean sequential line numbers to lists, logs, or code snippets.', keywords: 'line numbers add numbers text lines', mount: (r, c) => window.UnmessMega.mountTextSuite(r, c, 'linenums') },
    { id: 'text-whitespace', category: 'text', catLabel: 'Text', icon: '👁️', name: 'Whitespace Visualizer', desc: 'Reveal hidden spaces, tabs, and line breaks in pasted text.', keywords: 'whitespace visualizer invisible characters tabs spaces', mount: (r, c) => window.UnmessMega.mountTextSuite(r, c, 'whitespace') },
    { id: 'text-slug', category: 'text', catLabel: 'Text', icon: '🔗', name: 'URL Slug Generator', desc: 'Turn article titles and headings into clean SEO-friendly URL slugs.', keywords: 'slug generator url seo friendly title', mount: (r, c) => window.UnmessMega.mountTextSuite(r, c, 'slug') },
    { id: 'text-lorem', category: 'text', catLabel: 'Text', icon: '¶', name: 'Lorem Ipsum Generator', desc: 'Generate clean placeholder paragraphs for UI mockups and layouts.', keywords: 'lorem ipsum placeholder text generator', mount: (r, c) => window.UnmessMega.mountTextSuite(r, c, 'lorem') },
    { id: 'text-html-md', category: 'text', catLabel: 'Text', icon: '⇄', name: 'HTML to Markdown', desc: 'Convert clean HTML snippets into readable Markdown syntax.', keywords: 'html to markdown converter', mount: (r, c) => window.UnmessMega.mountTextSuite(r, c, 'html2md') },
    { id: 'text-md-toc', category: 'text', catLabel: 'Text', icon: '📑', name: 'Markdown TOC Generator', desc: 'Generate a clickable GitHub-style Table of Contents from Markdown headings.', keywords: 'markdown toc table of contents generator', mount: (r, c) => window.UnmessMega.mountTextSuite(r, c, 'mdtoc') },
    { id: 'text-md-links', category: 'text', catLabel: 'Text', icon: '🧲', name: 'Markdown Link Extractor', desc: 'Extract every URL and link label from Markdown documents.', keywords: 'markdown link extractor urls', mount: (r, c) => window.UnmessMega.mountTextSuite(r, c, 'mdlinks') },
    { id: 'text-dup-words', category: 'text', catLabel: 'Text', icon: '🔁', name: 'Duplicate Word Finder', desc: 'Spot overused or repeated words in essays, blogs, and reports.', keywords: 'duplicate word finder repeated words frequency', mount: (r, c) => window.UnmessMega.mountTextSuite(r, c, 'dupwords') },
    { id: 'text-smart-quotes', category: 'text', catLabel: 'Text', icon: '❝', name: 'Smart Quotes to Straight', desc: 'Replace curly typographic quotes and em-dashes with clean ASCII characters.', keywords: 'smart quotes straight quotes ascii clean text', mount: (r, c) => window.UnmessMega.mountTextSuite(r, c, 'smartquotes') },
    { id: 'text-strip-html', category: 'text', catLabel: 'Text', icon: '✂️', name: 'Strip HTML Tags', desc: 'Extract clean plain text from raw HTML markup.', keywords: 'strip html tags plain text cleaner', mount: (r, c) => window.UnmessMega.mountTextSuite(r, c, 'striphtml') },
    { id: 'text-unicode', category: 'text', catLabel: 'Text', icon: '🔤', name: 'Unicode Character Inspector', desc: 'Inspect exact U+ code points for every character and emoji.', keywords: 'unicode inspector code point utf8 character', mount: (r, c) => window.UnmessMega.mountTextSuite(r, c, 'unicode') },
    { id: 'text-reverse', category: 'text', catLabel: 'Text', icon: '↕️', name: 'Reverse Lines', desc: 'Flip the order of lines from bottom to top in 1 click.', keywords: 'reverse lines flip order list', mount: (r, c) => window.UnmessMega.mountTextSuite(r, c, 'reverse') },

    // DEVELOPER (6)
    { id: 'dev-b64', category: 'dev', catLabel: 'Developer', icon: '🔐', name: 'Base64 Encoder & Decoder', desc: 'Encode plain text to Base64 or decode Base64 strings cleanly with UTF-8 support.', keywords: 'base64 encode decode converter string', mount: (r, c) => window.UnmessDev.mountBase64(r, c) },
    { id: 'dev-url', category: 'dev', catLabel: 'Developer', icon: '🌐', name: 'URL Encoder & Decoder', desc: 'Percent-encode query strings and URLs or decode messy encoded links.', keywords: 'url encode decode percent encoding query string', mount: (r, c) => window.UnmessDev.mountUrlEnc(r, c) },
    { id: 'dev-jwt', category: 'dev', catLabel: 'Developer', icon: '🪪', name: 'JWT Decoder', desc: 'Inspect JSON Web Token headers and payloads locally without sending tokens to any server.', keywords: 'jwt decoder json web token inspect payload header', mount: (r, c) => window.UnmessDev.mountJwt(r, c) },
    { id: 'dev-regex', category: 'dev', catLabel: 'Developer', icon: '/.*/', name: 'Regex Tester', desc: 'Test JavaScript regular expressions against sample text with live match extraction.', keywords: 'regex tester regular expression match pattern', mount: (r, c) => window.UnmessDev.mountRegex(r, c) },
    { id: 'dev-uuid', category: 'dev', catLabel: 'Developer', icon: '🆔', name: 'Bulk UUID v4 Generator', desc: 'Generate 1 to 500 cryptographically random UUID v4 identifiers in 1 click.', keywords: 'uuid generator guid random id v4 bulk', mount: (r, c) => window.UnmessDev.mountUuid(r, c) },
    { id: 'dev-ts', category: 'dev', catLabel: 'Developer', icon: '⏱️', name: 'Unix Timestamp Converter', desc: 'Convert epoch seconds/milliseconds to local, UTC, and ISO-8601 dates and back.', keywords: 'unix timestamp converter epoch time iso date', mount: (r, c) => window.UnmessDev.mountTimestamp(r, c) },

    // DESIGN & COLOR (11)
    { id: 'des-color', category: 'design', catLabel: 'Design', icon: '🎨', name: 'Color Picker & Converter', desc: 'Pick any color and convert cleanly between HEX, RGB, HSL, and CSS variables.', keywords: 'color picker hex to rgb hsl css color converter', mount: (r, c) => window.UnmessExtra.mountColorPicker(r, c) },
    { id: 'des-grad', category: 'design', catLabel: 'Design', icon: '🌈', name: 'CSS Gradient Generator', desc: 'Build smooth linear gradients with angle control and 1-click CSS copy.', keywords: 'css gradient generator linear gradient background maker', mount: (r, c) => window.UnmessExtra.mountGradient(r, c) },
    { id: 'des-contrast', category: 'design', catLabel: 'Design', icon: '◐', name: 'WCAG Contrast Checker', desc: 'Check text-to-background accessibility ratios for WCAG AA and AAA compliance.', keywords: 'contrast checker wcag accessibility color ratio aa aaa', mount: (r, c) => window.UnmessExtra.mountContrast(r, c) },
    { id: 'des-shadow', category: 'design', catLabel: 'Design', icon: '☁️', name: 'CSS Box Shadow Generator', desc: 'Design soft layered CSS box-shadows with live preview and 1-click copy.', keywords: 'box shadow generator css shadow ui', mount: (r, c) => window.UnmessMega.mountDesignSuite(r, c, 'shadow') },
    { id: 'des-radius', category: 'design', catLabel: 'Design', icon: '▢', name: 'Border Radius Generator', desc: 'Tune corner rounding visually and copy clean border-radius CSS.', keywords: 'border radius generator css rounded corners', mount: (r, c) => window.UnmessMega.mountDesignSuite(r, c, 'radius') },
    { id: 'des-glass', category: 'design', catLabel: 'Design', icon: '🪟', name: 'Glassmorphism CSS Generator', desc: 'Build frosted-glass cards with backdrop-filter blur and transparency.', keywords: 'glassmorphism generator frosted glass css', mount: (r, c) => window.UnmessMega.mountDesignSuite(r, c, 'glass') },
    { id: 'des-neu', category: 'design', catLabel: 'Design', icon: '🔘', name: 'Neumorphism CSS Generator', desc: 'Generate soft extruded UI surfaces with dual light/dark shadows.', keywords: 'neumorphism generator soft ui css', mount: (r, c) => window.UnmessMega.mountDesignSuite(r, c, 'neu') },
    { id: 'des-brutal', category: 'design', catLabel: 'Design', icon: '🧱', name: 'Neo-Brutalism Card Generator', desc: 'Create bold thick-bordered cards with crisp offset hard shadows.', keywords: 'neo brutalism css card generator bold', mount: (r, c) => window.UnmessMega.mountDesignSuite(r, c, 'brutal') },
    { id: 'des-pxrem', category: 'design', catLabel: 'Design', icon: '📏', name: 'px ⇄ rem / em Converter', desc: 'Convert pixels to rem, em, and print points for responsive CSS.', keywords: 'px to rem em converter css font size', mount: (r, c) => window.UnmessMega.mountDesignSuite(r, c, 'pxrem') },
    { id: 'des-aspect', category: 'design', catLabel: 'Design', icon: '📐', name: 'Aspect Ratio & DPI Calculator', desc: 'Calculate simplified aspect ratios and 300-DPI print dimensions.', keywords: 'aspect ratio calculator dpi print size pixels', mount: (r, c) => window.UnmessMega.mountDesignSuite(r, c, 'aspect') },
    { id: 'des-svg-opt', category: 'design', catLabel: 'Design', icon: '✨', name: 'SVG Viewer & Optimizer', desc: 'Preview SVG markup live and minify whitespace in 1 click.', keywords: 'svg viewer optimizer minify vector', mount: (r, c) => window.UnmessMega.mountDesignSuite(r, c, 'svgview') },

    // FILES & ZIP (11)
    { id: 'file-inspect', category: 'files', catLabel: 'Files', icon: '🗂️', name: 'File Inspector', desc: 'Inspect magic-byte file type, size, MIME type, SHA-256 hash, and hex header.', keywords: 'file inspector magic bytes metadata hash hex', mount: (r, c) => window.UnmessFiles.mountInspector(r, c, 'inspect') },
    { id: 'file-zip-extract', category: 'files', catLabel: 'Files', icon: '📂', name: 'ZIP Extractor & Browser', desc: 'Browse inside .ZIP archives and extract individual files locally.', keywords: 'zip extractor unzip archive browser', mount: (r, c) => window.UnmessFiles.mountZipBrowser(r, c) },
    { id: 'file-zip-create', category: 'files', catLabel: 'Files', icon: '📦', name: 'ZIP Creator', desc: 'Bundle multiple files into a downloadable .ZIP archive in your browser.', keywords: 'zip creator compress archive bundle files', mount: (r, c) => window.UnmessFiles.mountZipBatch(r, c, 'zip') },
    { id: 'file-type-detect', category: 'files', catLabel: 'Files', icon: '🔬', name: 'File Type Detector', desc: 'Identify a file by its binary magic signature, not just its extension.', keywords: 'file type detector magic bytes signature', mount: (r, c) => window.UnmessFiles.mountInspector(r, c, 'type') },
    { id: 'file-size-analyze', category: 'files', catLabel: 'Files', icon: '📊', name: 'File Size Analyzer', desc: 'Drop a batch of files to rank them by size and spot storage hogs.', keywords: 'file size analyzer largest files folder', mount: (r, c) => window.UnmessFiles.mountMultiFiles(r, c, 'size') },
    { id: 'file-batch-rename', category: 'files', catLabel: 'Files', icon: '✏️', name: 'Batch Rename & ZIP', desc: 'Rename dozens of files sequentially with a custom prefix and download as ZIP.', keywords: 'batch rename files prefix zip', mount: (r, c) => window.UnmessFiles.mountZipBatch(r, c, 'rename') },
    { id: 'file-dupes', category: 'files', catLabel: 'Files', icon: '🔁', name: 'Duplicate File Finder', desc: 'Find byte-identical duplicate files using local SHA-256 hashing.', keywords: 'duplicate file finder sha256 identical files', mount: (r, c) => window.UnmessFiles.mountMultiFiles(r, c, 'dupes') },
    { id: 'file-compare', category: 'files', catLabel: 'Files', icon: '⚖️', name: 'Byte-for-Byte File Compare', desc: 'Verify whether two files are 100% identical down to the last byte.', keywords: 'file compare diff sha256 identical', mount: (r, c) => window.UnmessFiles.mountMultiFiles(r, c, 'compare') },
    { id: 'file-folder', category: 'files', catLabel: 'Files', icon: '📁', name: 'Folder & Extension Overview', desc: 'Count files by extension across a dropped batch of files.', keywords: 'folder overview extension count', mount: (r, c) => window.UnmessFiles.mountMultiFiles(r, c, 'folder') },
    { id: 'file-hex', category: 'files', catLabel: 'Files', icon: '🔢', name: 'Hex & ASCII Viewer', desc: 'Inspect raw bytes of any file in hex and ASCII side-by-side.', keywords: 'hex viewer ascii binary inspector', mount: (r, c) => window.UnmessFiles.mountInspector(r, c, 'hex') },
    { id: 'file-mime', category: 'files', catLabel: 'Files', icon: '🏷️', name: 'MIME Type Lookup', desc: 'Search standard MIME types for file extensions and vice versa.', keywords: 'mime type lookup content type extension', mount: (r, c) => window.UnmessFiles.mountMimeLookup(r) },

    // PRIVACY & SECURITY (12)
    { id: 'sec-pass', category: 'security', catLabel: 'Security', icon: '🔑', name: 'Strong Password Generator', desc: 'Generate cryptographically secure random passwords locally using Web Crypto API.', keywords: 'password generator strong random password secure', mount: (r, c) => window.UnmessExtra.mountPassword(r, c) },
    { id: 'sec-hash', category: 'security', catLabel: 'Security', icon: '#️⃣', name: 'SHA-256 / SHA-512 Hash Generator', desc: 'Compute SHA-256, SHA-512, and SHA-1 cryptographic digests directly in your browser.', keywords: 'hash generator sha256 sha512 sha1 checksum crypto', mount: (r, c) => window.UnmessExtra.mountHash(r, c) },
    { id: 'sec-passphrase', category: 'security', catLabel: 'Security', icon: '🗣️', name: 'Passphrase Generator', desc: 'Create memorable multi-word passphrases using Web Crypto randomness.', keywords: 'passphrase generator diceware words password', mount: (r, c) => window.UnmessSecSocial.mountRandomSec(r, c, 'passphrase') },
    { id: 'sec-rand-str', category: 'security', catLabel: 'Security', icon: '🔤', name: 'Random String & Secret Key Gen', desc: 'Generate 256-bit random strings, hex keys, and Base64 tokens.', keywords: 'random string secret key 256 bit token generator', mount: (r, c) => window.UnmessSecSocial.mountRandomSec(r, c, 'secret') },
    { id: 'sec-rand-hex', category: 'security', catLabel: 'Security', icon: '0x', name: 'Random Hex Generator', desc: 'Generate cryptographically random hexadecimal strings.', keywords: 'random hex generator bytes', mount: (r, c) => window.UnmessSecSocial.mountRandomSec(r, c, 'hex') },
    { id: 'sec-pin', category: 'security', catLabel: 'Security', icon: '🔢', name: 'PIN Generator', desc: 'Generate random 6-digit numeric PINs locally.', keywords: 'pin generator random digits', mount: (r, c) => window.UnmessSecSocial.mountRandomSec(r, c, 'pin') },
    { id: 'sec-enc-file', category: 'security', catLabel: 'Security', icon: '🔐', name: 'Encrypt File (AES-256-GCM)', desc: 'Lock any file with a password into an encrypted .enc file using Web Crypto.', keywords: 'encrypt file aes 256 gcm password lock', mount: (r, c) => window.UnmessSecSocial.mountAesFile(r, c, 'encrypt') },
    { id: 'sec-dec-file', category: 'security', catLabel: 'Security', icon: '🔓', name: 'Decrypt File (.enc)', desc: 'Unlock .enc files encrypted with ZapTab Encrypt File.', keywords: 'decrypt file aes 256 enc unlock', mount: (r, c) => window.UnmessSecSocial.mountAesFile(r, c, 'decrypt') },
    { id: 'sec-enc-text', category: 'security', catLabel: 'Security', icon: '🔒', name: 'Encrypt Text (AES-GCM)', desc: 'Turn sensitive notes into password-protected encrypted Base64 text.', keywords: 'encrypt text aes gcm secret note', mount: (r, c) => window.UnmessSecSocial.mountAesText(r, c, 'encrypt') },
    { id: 'sec-dec-text', category: 'security', catLabel: 'Security', icon: '🔓', name: 'Decrypt Text (AES-GCM)', desc: 'Decrypt password-protected Base64 messages locally.', keywords: 'decrypt text aes gcm secret', mount: (r, c) => window.UnmessSecSocial.mountAesText(r, c, 'decrypt') },
    { id: 'sec-url-clean', category: 'security', catLabel: 'Security', icon: '🧹', name: 'URL Tracking Cleaner', desc: 'Strip utm_*, fbclid, gclid, and tracking parameters from shared links.', keywords: 'url cleaner remove utm fbclid gclid tracking', mount: (r, c) => window.UnmessSecSocial.mountUrlCleaner(r, c) },
    { id: 'sec-keypair', category: 'security', catLabel: 'Security', icon: '🗝️', name: 'ECDSA Key Pair Generator', desc: 'Generate public/private ECDSA P-256 JWK key pairs in your browser.', keywords: 'key pair generator ecdsa jwk public private', mount: (r, c) => window.UnmessSecSocial.mountKeyPairGen(r, c) },
    { id: 'sec-redact-txt', category: 'security', catLabel: 'Security', icon: '⬛', name: 'Text Redactor', desc: 'Automatically redact emails and phone numbers from text before sharing.', keywords: 'text redactor hide email phone privacy', mount: (r, c) => window.UnmessSecSocial.mountTextRedactor(r, c) },

    // SOCIAL MEDIA (15)
    { id: 'soc-ig-post', category: 'social', catLabel: 'Social', icon: '📸', name: 'Instagram Post (1080×1080)', desc: 'Fit and crop any photo cleanly into a square 1080×1080 Instagram post.', keywords: 'instagram post 1080x1080 square social image', mount: (r, c) => window.UnmessSecSocial.mountSocialImage(r, c, 1080, 1080, 'Instagram Post') },
    { id: 'soc-ig-story', category: 'social', catLabel: 'Social', icon: '📱', name: 'Instagram Story / Reel (1080×1920)', desc: 'Resize photos to 9:16 vertical 1080×1920 for Stories and Reels covers.', keywords: 'instagram story reels 1080x1920 vertical', mount: (r, c) => window.UnmessSecSocial.mountSocialImage(r, c, 1080, 1920, 'Instagram Story') },
    { id: 'soc-x-post', category: 'social', catLabel: 'Social', icon: '🐦', name: 'X / Twitter Post (1600×900)', desc: 'Create crisp 16:9 in-feed images for X / Twitter.', keywords: 'twitter x post 1600x900 social image', mount: (r, c) => window.UnmessSecSocial.mountSocialImage(r, c, 1600, 900, 'X / Twitter Post') },
    { id: 'soc-x-header', category: 'social', catLabel: 'Social', icon: '🖼️', name: 'X / Twitter Header (1500×500)', desc: 'Build a clean 1500×500 profile banner for X / Twitter.', keywords: 'twitter x header banner 1500x500', mount: (r, c) => window.UnmessSecSocial.mountSocialImage(r, c, 1500, 500, 'X / Twitter Header') },
    { id: 'soc-li-post', category: 'social', catLabel: 'Social', icon: '💼', name: 'LinkedIn Post (1200×627)', desc: 'Resize visuals for LinkedIn feed posts and article covers.', keywords: 'linkedin post 1200x627 social image', mount: (r, c) => window.UnmessSecSocial.mountSocialImage(r, c, 1200, 627, 'LinkedIn Post') },
    { id: 'soc-li-banner', category: 'social', catLabel: 'Social', icon: '🏢', name: 'LinkedIn Banner (1584×396)', desc: 'Create crisp 1584×396 LinkedIn profile background banners.', keywords: 'linkedin banner 1584x396 cover', mount: (r, c) => window.UnmessSecSocial.mountSocialImage(r, c, 1584, 396, 'LinkedIn Banner') },
    { id: 'soc-yt-thumb', category: 'social', catLabel: 'Social', icon: '▶️', name: 'YouTube Thumbnail (1280×720)', desc: 'Frame sharp 1280×720 HD YouTube video thumbnails.', keywords: 'youtube thumbnail 1280x720 hd', mount: (r, c) => window.UnmessSecSocial.mountSocialImage(r, c, 1280, 720, 'YouTube Thumbnail') },
    { id: 'soc-yt-banner', category: 'social', catLabel: 'Social', icon: '📺', name: 'YouTube Banner (2560×1440)', desc: 'Export high-res 2560×1440 YouTube channel art.', keywords: 'youtube banner channel art 2560x1440', mount: (r, c) => window.UnmessSecSocial.mountSocialImage(r, c, 2560, 1440, 'YouTube Banner') },
    { id: 'soc-og-img', category: 'social', catLabel: 'Social', icon: '🌐', name: 'Open Graph Image (1200×630)', desc: 'Create 1200×630 link-preview images for websites and blogs.', keywords: 'open graph og image 1200x630 blog preview', mount: (r, c) => window.UnmessSecSocial.mountSocialImage(r, c, 1200, 630, 'Open Graph Image') },
    { id: 'soc-caption', category: 'social', catLabel: 'Social', icon: '💬', name: 'Caption & Line Break Formatter', desc: 'Preserve clean blank lines in Instagram and LinkedIn captions.', keywords: 'caption formatter instagram line breaks', mount: (r, c) => window.UnmessSecSocial.mountSocialText(r, c, 'caption') },
    { id: 'soc-hashtag', category: 'social', catLabel: 'Social', icon: '#️⃣', name: 'Hashtag Formatter', desc: 'Turn comma-separated topics into clean #CamelCase hashtags.', keywords: 'hashtag formatter camelcase instagram', mount: (r, c) => window.UnmessSecSocial.mountSocialText(r, c, 'hashtag') },
    { id: 'soc-thread', category: 'social', catLabel: 'Social', icon: '🧵', name: 'Thread Splitter (X / Threads)', desc: 'Split long posts into numbered 280-character thread chunks.', keywords: 'thread splitter twitter x threads 280', mount: (r, c) => window.UnmessSecSocial.mountSocialText(r, c, 'thread') },
    { id: 'soc-utm', category: 'social', catLabel: 'Social', icon: '📣', name: 'UTM Link Builder', desc: 'Build clean campaign tracking URLs with utm_source, medium & campaign.', keywords: 'utm link builder campaign url marketing', mount: (r, c) => window.UnmessSecSocial.mountSocialText(r, c, 'utm') },
    { id: 'soc-fancy', category: 'social', catLabel: 'Social', icon: '✨', name: 'Fancy / Bold / Italic Text Gen', desc: 'Generate Unicode Bold, Italic, and Small Caps text for bios and posts.', keywords: 'fancy text bold italic unicode bio', mount: (r, c) => window.UnmessSecSocial.mountSocialText(r, c, 'fancy') },

    // MEDIA & AUDIO (20)
    { id: 'med-audio-insp', category: 'media', catLabel: 'Media', icon: '🎧', name: 'Audio Inspector & Waveform', desc: 'Inspect audio duration, sample rate, channels, and render a Canvas waveform.', keywords: 'audio inspector waveform duration sample rate', mount: (r, c) => window.UnmessMedia.mountAudioInspector(r, c, 'wave') },
    { id: 'med-audio-trim', category: 'media', catLabel: 'Media', icon: '✂️', name: 'Audio Trimmer (WAV)', desc: 'Cut a section of audio by start/end seconds and export as WAV.', keywords: 'audio trimmer cut audio wav', mount: (r, c) => window.UnmessMedia.mountAudioProcessor(r, c, 'trim') },
    { id: 'med-audio-vol', category: 'media', catLabel: 'Media', icon: '🔊', name: 'Change Audio Volume', desc: 'Boost quiet audio or lower loud clips and export as WAV.', keywords: 'change audio volume louder quieter wav', mount: (r, c) => window.UnmessMedia.mountAudioProcessor(r, c, 'vol') },
    { id: 'med-audio-fade', category: 'media', catLabel: 'Media', icon: '📉', name: 'Audio Fade In / Out', desc: 'Apply smooth fade-in and fade-out ramps to audio clips.', keywords: 'audio fade in out smooth', mount: (r, c) => window.UnmessMedia.mountAudioProcessor(r, c, 'fade') },
    { id: 'med-audio-rev', category: 'media', catLabel: 'Media', icon: '⏪', name: 'Reverse Audio', desc: 'Play and export any audio recording backwards as WAV.', keywords: 'reverse audio backwards wav', mount: (r, c) => window.UnmessMedia.mountAudioProcessor(r, c, 'rev') },
    { id: 'med-audio-norm', category: 'media', catLabel: 'Media', icon: '🎚️', name: 'Normalize Audio', desc: 'Raise audio peak level cleanly to 0 dBFS without clipping.', keywords: 'normalize audio peak volume', mount: (r, c) => window.UnmessMedia.mountAudioProcessor(r, c, 'norm') },
    { id: 'med-audio-mono', category: 'media', catLabel: 'Media', icon: '🔈', name: 'Stereo to Mono Converter', desc: 'Downmix stereo audio into a clean single-channel mono WAV.', keywords: 'stereo to mono audio converter', mount: (r, c) => window.UnmessMedia.mountAudioProcessor(r, c, 'mono') },
    { id: 'med-audio-speed', category: 'media', catLabel: 'Media', icon: '⏩', name: 'Change Audio Speed', desc: 'Speed up or slow down audio playback and export WAV.', keywords: 'audio speed tempo faster slower', mount: (r, c) => window.UnmessMedia.mountAudioProcessor(r, c, 'speed') },
    { id: 'med-audio-wav', category: 'media', catLabel: 'Media', icon: '🎵', name: 'Audio to WAV Converter', desc: 'Convert MP3, M4A, Ogg, or WebM audio into uncompressed PCM WAV.', keywords: 'audio to wav mp3 m4a converter', mount: (r, c) => window.UnmessMedia.mountAudioProcessor(r, c, 'wav') },
    { id: 'med-vid-extract-aud', category: 'media', catLabel: 'Media', icon: '🎶', name: 'Extract Audio from Video', desc: 'Pull the soundtrack from any MP4/WebM video and save as WAV.', keywords: 'extract audio from video mp4 to wav', mount: (r, c) => window.UnmessMedia.mountAudioProcessor(r, c, 'extract') },
    { id: 'med-vid-frames', category: 'media', catLabel: 'Media', icon: '🎞️', name: 'Video Frame Extractor', desc: 'Scrub any video and capture crisp full-resolution PNG frames.', keywords: 'video frame extractor screenshot png', mount: (r, c) => window.UnmessMedia.mountVideoFrames(r, c, 'frame') },
    { id: 'med-vid-meta', category: 'media', catLabel: 'Media', icon: '🎬', name: 'Video Metadata Inspector', desc: 'Inspect video resolution and duration locally without uploading.', keywords: 'video metadata resolution duration', mount: (r, c) => window.UnmessMedia.mountVideoFrames(r, c, 'meta') },
    { id: 'med-rec-screen', category: 'media', catLabel: 'Media', icon: '🖥️', name: 'Screen Recorder', desc: 'Record your screen, window, or browser tab privately as WebM.', keywords: 'screen recorder capture video webm', mount: (r, c) => window.UnmessMedia.mountRecorder(r, c, 'screen') },
    { id: 'med-rec-webcam', category: 'media', catLabel: 'Media', icon: '📹', name: 'Webcam Recorder', desc: 'Record video from your camera and microphone directly to WebM.', keywords: 'webcam recorder camera video', mount: (r, c) => window.UnmessMedia.mountRecorder(r, c, 'webcam') },
    { id: 'med-rec-voice', category: 'media', catLabel: 'Media', icon: '🎙️', name: 'Voice Recorder', desc: 'Record clean microphone voice memos locally in your browser.', keywords: 'voice recorder microphone audio', mount: (r, c) => window.UnmessMedia.mountRecorder(r, c, 'voice') },
    { id: 'med-tone', category: 'media', catLabel: 'Media', icon: '〰️', name: 'Tone Generator (Hz)', desc: 'Generate pure sine wave audio tones at any frequency (20–20,000 Hz).', keywords: 'tone generator frequency hz audio test', mount: (r, c) => window.UnmessMedia.mountSynth(r, c, 'tone') },
    { id: 'med-noise', category: 'media', catLabel: 'Media', icon: '🌊', name: 'White Noise Generator', desc: 'Play continuous white noise for focus, sleep, or acoustic masking.', keywords: 'white noise generator focus sleep', mount: (r, c) => window.UnmessMedia.mountSynth(r, c, 'noise') },
    { id: 'med-sweep', category: 'media', catLabel: 'Media', icon: '📈', name: 'Frequency Sweep Generator', desc: 'Test speakers and headphones with a smooth rising frequency sweep.', keywords: 'frequency sweep speaker test audio', mount: (r, c) => window.UnmessMedia.mountSynth(r, c, 'sweep') },
    { id: 'med-metronome', category: 'media', catLabel: 'Media', icon: '⏱️', name: 'Metronome (30–260 BPM)', desc: 'Accurate Web Audio metronome click track from 30 to 260 BPM.', keywords: 'metronome bpm rhythm music', mount: (r, c) => window.UnmessMedia.mountSynth(r, c, 'metro') },

    // BUSINESS & CALCULATORS (16)
    { id: 'biz-invoice', category: 'business', catLabel: 'Business', icon: '🧾', name: 'Free Invoice Generator', desc: 'Create clean, printable PDF invoices with INR ₹ / USD $ / EUR € and automatic GST/Tax calculation.', keywords: 'invoice generator free pdf bill maker gst tax receipt', mount: (r, c) => window.UnmessExtra.mountInvoice(r, c) },
    { id: 'biz-margin', category: 'business', catLabel: 'Business', icon: '📈', name: 'Profit Margin & Markup Calculator', desc: 'Calculate net profit, gross margin %, markup %, and ROI instantly.', keywords: 'profit margin calculator markup roi pricing business', mount: (r, c) => window.UnmessExtra.mountMarginCalc(r, c) },
    { id: 'biz-gst-emi', category: 'business', catLabel: 'Business', icon: '🧮', name: 'GST & Loan EMI Calculator', desc: 'Add or remove GST/tax and calculate monthly loan EMIs with total interest breakdown.', keywords: 'gst calculator emi calculator loan interest tax india', mount: (r, c) => window.UnmessExtra.mountGstEmi(r, c) },
    { id: 'biz-sip', category: 'business', catLabel: 'Business', icon: '💹', name: 'SIP & Step-Up SIP Calculator', desc: 'Calculate mutual fund SIP returns, annual step-up wealth growth, and total gain.', keywords: 'sip calculator step up sip mutual fund return wealth india', mount: (r, c) => window.UnmessTrending.mountSip(r, c) },
    { id: 'biz-compound', category: 'business', catLabel: 'Business', icon: '🏦', name: 'FD / PPF & Compound Interest', desc: 'Compute Fixed Deposit, PPF, and Lumpsum compound interest maturity amounts.', keywords: 'fd calculator ppf calculator compound interest lumpsum cagr', mount: (r, c) => window.UnmessTrending.mountCompound(r, c) },
    { id: 'biz-salary', category: 'business', catLabel: 'Business', icon: '💼', name: 'CTC to In-Hand Salary Calculator', desc: 'Estimate monthly take-home salary under India New Tax Regime with PF & standard deduction.', keywords: 'ctc to in hand salary calculator india tax regime take home pay', mount: (r, c) => window.UnmessTrending.mountSalary(r, c) },
    { id: 'biz-age', category: 'business', catLabel: 'Business', icon: '🎂', name: 'Age & Date Difference Calculator', desc: 'Calculate exact age in years, months, days, and next birthday or exam eligibility.', keywords: 'age calculator date difference birthday countdown exam eligibility', mount: (r, c) => window.UnmessTrending.mountAgeCalc(r, c) },
    { id: 'biz-bmi', category: 'business', catLabel: 'Business', icon: '⚖️', name: 'BMI & Daily Calorie (BMR) Calc', desc: 'Check Body Mass Index category plus resting BMR and daily maintenance calories.', keywords: 'bmi calculator bmr calorie calculator health weight height', mount: (r, c) => window.UnmessTrending.mountBmi(r, c) },
    { id: 'biz-percent', category: 'business', catLabel: 'Business', icon: '💯', name: 'Percentage & Discount Calculator', desc: 'Quickly find X% of Y and final sale prices after shopping discounts.', keywords: 'percentage calculator discount calculator sale price math', mount: (r, c) => window.UnmessTrending.mountPercentage(r, c) },
    { id: 'biz-breakeven', category: 'business', catLabel: 'Business', icon: '⚖️', name: 'Break-Even Calculator', desc: 'Find exact units and revenue required to cover fixed and variable costs.', keywords: 'break even calculator units revenue business', mount: (r, c) => window.UnmessMega.mountBizSuite(r, c, 'breakeven') },
    { id: 'biz-roi', category: 'business', catLabel: 'Business', icon: '💰', name: 'ROI Calculator', desc: 'Calculate Return on Investment % and net gain.', keywords: 'roi calculator return on investment', mount: (r, c) => window.UnmessMega.mountBizSuite(r, c, 'roi') },
    { id: 'biz-roas', category: 'business', catLabel: 'Business', icon: '📣', name: 'ROAS / CPC Ad Calculator', desc: 'Compute Return on Ad Spend, Cost Per Click, and net ad profit.', keywords: 'roas cpc ctr cpm ad spend calculator marketing', mount: (r, c) => window.UnmessMega.mountBizSuite(r, c, 'roas') },
    { id: 'biz-hourly', category: 'business', catLabel: 'Business', icon: '💵', name: 'Hourly ↔ Annual Salary', desc: 'Convert hourly freelance/contract rates into weekly, monthly, and annual pay.', keywords: 'hourly annual salary converter freelance rate', mount: (r, c) => window.UnmessMega.mountBizSuite(r, c, 'hourly') },
    { id: 'biz-commission', category: 'business', catLabel: 'Business', icon: '🤝', name: 'Sales Commission Calculator', desc: 'Compute sales commission plus base pay from total deal volume.', keywords: 'commission calculator sales earnings', mount: (r, c) => window.UnmessMega.mountBizSuite(r, c, 'commission') },
    { id: 'biz-simpleint', category: 'business', catLabel: 'Business', icon: '🏛️', name: 'Simple Interest Calculator', desc: 'Calculate simple interest without compounding.', keywords: 'simple interest calculator loan', mount: (r, c) => window.UnmessMega.mountBizSuite(r, c, 'simpleint') },
    { id: 'biz-barcode', category: 'business', catLabel: 'Business', icon: '🏷️', name: 'Barcode Generator', desc: 'Generate downloadable PNG barcodes for SKUs, inventory, and labels.', keywords: 'barcode generator sku inventory label png', mount: (r, c) => window.UnmessMega.mountBizSuite(r, c, 'barcode') },

    // EVERYDAY UTILITIES (13)
    { id: 'util-qr', category: 'utilities', catLabel: 'Utilities', icon: '📱', name: 'QR Code Generator (URL / UPI / Wi-Fi)', desc: 'Generate crisp downloadable PNG QR codes for websites, India UPI payments, and Wi-Fi.', keywords: 'qr code generator upi qr code wifi qr maker free png', mount: (r, c) => window.UnmessTrending.mountQrGen(r, c) },
    { id: 'util-unit', category: 'utilities', catLabel: 'Utilities', icon: '📏', name: 'All-in-One Unit Converter', desc: 'Convert Length, Weight, Temperature (°C/°F), Pressure, Area, and Data Storage.', keywords: 'unit converter length weight temperature pressure area mb to gb', mount: (r, c) => window.UnmessTrending.mountUnitConv(r, c) },
    { id: 'util-wa', category: 'utilities', catLabel: 'Utilities', icon: '💬', name: 'WhatsApp Link Generator', desc: 'Create click-to-chat wa.me links with a pre-filled message for your bio or website.', keywords: 'whatsapp link generator wa.me click to chat direct message link', mount: (r, c) => window.UnmessTrending.mountWhatsappLink(r, c) },
    { id: 'util-typing', category: 'utilities', catLabel: 'Utilities', icon: '⌨️', name: 'Typing Speed Test (WPM)', desc: 'Test your live Words Per Minute (WPM) and accuracy with a 60-second typing challenge.', keywords: 'typing speed test wpm test typing accuracy ssc cpct practice', mount: (r, c) => window.UnmessTrending.mountTypingTest(r, c) },
    { id: 'util-pomodoro', category: 'utilities', catLabel: 'Utilities', icon: '🍅', name: 'Pomodoro Focus Timer', desc: 'Clean 25/5/15-minute deep work timer right in your browser tab.', keywords: 'pomodoro timer focus timer study clock 25 minute countdown', mount: (r, c) => window.UnmessTrending.mountPomodoro(r, c) },
    { id: 'util-sci', category: 'utilities', catLabel: 'Utilities', icon: '🧮', name: 'Scientific Calculator Pro', desc: 'Evaluate trigonometric, logarithmic, power, and root math expressions.', keywords: 'scientific calculator sin cos sqrt pow math', mount: (r, c) => window.UnmessMega.mountUtilitiesSuite(r, c, 'scientific') },
    { id: 'util-baseconv', category: 'utilities', catLabel: 'Utilities', icon: '01', name: 'Number Base Converter (Bin/Oct/Hex)', desc: 'Convert numbers instantly between Binary, Octal, Decimal, and Hexadecimal.', keywords: 'number base converter binary octal decimal hex', mount: (r, c) => window.UnmessMega.mountUtilitiesSuite(r, c, 'baseconv') },
    { id: 'util-roman', category: 'utilities', catLabel: 'Utilities', icon: 'Ⅻ', name: 'Roman Numeral Converter', desc: 'Convert any integer into classic Roman numerals.', keywords: 'roman numeral converter numbers', mount: (r, c) => window.UnmessMega.mountUtilitiesSuite(r, c, 'roman') },
    { id: 'util-numwords', category: 'utilities', catLabel: 'Utilities', icon: '✍️', name: 'Amount in Words (Cheque Writer)', desc: 'Write out numbers in English words for cheques and invoices.', keywords: 'number to words amount in words cheque writer', mount: (r, c) => window.UnmessMega.mountUtilitiesSuite(r, c, 'numwords') },
    { id: 'util-stopwatch', category: 'utilities', catLabel: 'Utilities', icon: '⏱️', name: 'Stopwatch Timer', desc: 'Precise tenths-of-a-second stopwatch right in your browser.', keywords: 'stopwatch timer lap clock', mount: (r, c) => window.UnmessMega.mountUtilitiesSuite(r, c, 'stopwatch') },
    { id: 'util-countdown', category: 'utilities', catLabel: 'Utilities', icon: '⏳', name: 'Countdown Timer', desc: 'Custom seconds countdown timer with completion alert.', keywords: 'countdown timer alarm clock', mount: (r, c) => window.UnmessMega.mountUtilitiesSuite(r, c, 'countdown') },
    { id: 'util-picker', category: 'utilities', catLabel: 'Utilities', icon: '🎯', name: 'Random Picker & Winner Draw', desc: 'Pick a random winner or item fairly from any pasted list.', keywords: 'random picker raffle winner draw', mount: (r, c) => window.UnmessMega.mountUtilitiesSuite(r, c, 'picker') },
    { id: 'util-dice', category: 'utilities', catLabel: 'Utilities', icon: '🎲', name: 'Dice Roller & Coin Flip', desc: 'Roll a 6-sided die and flip a fair coin in 1 click.', keywords: 'dice roller coin flip random', mount: (r, c) => window.UnmessMega.mountUtilitiesSuite(r, c, 'dice') },
    { id: 'util-worldclock', category: 'utilities', catLabel: 'Utilities', icon: '🌍', name: 'World Clock (UTC / IST / EST / JST)', desc: 'View live current time across major global time zones.', keywords: 'world clock time zone utc ist est london tokyo', mount: (r, c) => window.UnmessMega.mountUtilitiesSuite(r, c, 'worldclock') },
    { id: 'util-prime', category: 'utilities', catLabel: 'Utilities', icon: '#️⃣', name: 'Prime Number Checker', desc: 'Check whether any integer is prime and compute square & square root.', keywords: 'prime number checker math', mount: (r, c) => window.UnmessMega.mountUtilitiesSuite(r, c, 'prime') }
  ];

  // ==================== STATIC PAGES (ABOUT / PRIVACY / TERMS) ====================
  const PAGES = {
    about: {
      title: 'About ZapTab',
      html: `
        <h1>About ZapTab</h1>
        <p><strong>ZapTab</strong> is a calm, fast, privacy-first browser toolbox built to replace dozens of ad-heavy, paywalled single-purpose websites.</p>
        <h2>Why we built it</h2>
        <p>Every day, millions of people search for simple utilities—cleaning an Excel export, merging two PDFs, compressing a photo to 50KB, generating an invoice, or formatting JSON—only to hit 3-task daily limits, forced sign-ups, or risky cloud uploads.</p>
        <h2>How ZapTab is different</h2>
        <ul>
          <li><strong>0 Bytes Uploaded:</strong> Every spreadsheet, PDF, photo, and token is processed strictly inside your own browser tab using local JavaScript, HTML5 Canvas, and Web Crypto APIs.</li>
          <li><strong>Zero Friction:</strong> No accounts, no watermarks, no daily limits, and no sponsor ad clutter.</li>
          <li><strong>Built for Speed:</strong> Press <code>⌘K</code> / <code>Ctrl+K</code> anywhere to jump between all 331 tools, or drop a file directly onto the home screen to pre-load it into the right tool.</li>
        </ul>
        <p style="margin-top:20px;"><a class="coffee-pill" href="https://buymeacoffee.com/zafarspective" target="_blank" rel="noopener noreferrer">☕ Support ZapTab with a Coffee</a></p>`
    },
    privacy: {
      title: 'Privacy Policy',
      html: `
        <h1>Privacy Policy</h1>
        <p><em>Last updated: December 31, 2026</em></p>
        <h2>1. Your Files Never Leave Your Device</h2>
        <p>ZapTab is a <strong>100% client-side web application</strong>. When you open a CSV, Excel file, PDF, image, or text document on ZapTab, it is read directly into your browser's local memory and processed on your own computer or phone. <strong>We do not upload, store, log, or view your files on any server.</strong></p>
        <h2>2. Local Browser Storage</h2>
        <p>We use your browser's <code>localStorage</code> solely to remember your optional preferences: Light/Dark theme, Saved favorite tools, and Recent tool shortcuts. You can clear these anytime in your browser settings.</p>
        <h2>3. Zero Tracking &amp; Zero Accounts</h2>
        <p>ZapTab does not require sign-up, does not sell personal data, and does not inject third-party advertising trackers.</p>`
    },
    terms: {
      title: 'Terms of Use',
      html: `
        <h1>Terms of Use</h1>
        <p><em>Last updated: December 31, 2026</em></p>
        <h2>1. Free Use</h2>
        <p>ZapTab is provided free of charge for both personal and commercial productivity tasks, with no daily usage limits.</p>
        <h2>2. Client-Side Responsibility</h2>
        <p>Because all processing happens locally on your device, you retain 100% ownership and responsibility for the files you process and export. Always keep backups of critical original documents.</p>
        <h2>3. No Warranty</h2>
        <p>ZapTab is provided "as is" without warranties of any kind. While we test every tool carefully, please verify exported financial spreadsheets, invoices, and legal PDFs before official submission.</p>`
    },
    settings: {
      title: 'Settings',
      html: `
        <h1>⚙️ Settings</h1>
        <div class="settings-row">
          <div class="settings-row-info">
            <h3>Theme</h3>
            <p>Light is the default. Dark keeps the same crisp borders and colors. System follows your device.</p>
          </div>
          <div class="theme-choice-grid">
            <button class="theme-choice-btn" data-set-theme="light" type="button">☀️ Light</button>
            <button class="theme-choice-btn" data-set-theme="dark" type="button">🌙 Dark</button>
            <button class="theme-choice-btn" data-set-theme="system" type="button">💻 System</button>
          </div>
        </div>
        <div class="settings-row">
          <div class="settings-row-info">
            <h3>Recently Used Tools</h3>
            <p>The list of tools you opened recently in the left sidebar.</p>
          </div>
          <button id="setClearRecents" class="btn btn-secondary btn-sm" type="button">🗑️ Clear tool history</button>
        </div>
        <div class="settings-row">
          <div class="settings-row-info">
            <h3>Local Data</h3>
            <p id="setStorageInfo">Stored locally in your browser (favorites, history, theme, language).</p>
          </div>
          <button id="setEraseAll" class="btn btn-secondary btn-sm" style="color:#b91c1c;border-color:#fca5a5;" type="button">⚠️ Erase all local data</button>
        </div>
        <div class="settings-row">
          <div class="settings-row-info">
            <h3>Support ZapTab</h3>
            <p>ZapTab is free, with no accounts and zero uploads. If it saves you time, you can buy me a coffee.</p>
          </div>
          <a class="coffee-pill" href="https://buymeacoffee.com/zafarspective" target="_blank" rel="noopener noreferrer">☕ Buy me a coffee</a>
        </div>`
    },
    blog: {
      title: 'Blog & Guides',
      html: `<div id="blogMount"></div>`
    }
  };

  // ==================== ELEMENTS & STATE ====================
  const htmlEl = document.documentElement;
  const sidebarRail = document.getElementById('sidebarRail');
  const themeBtn = document.getElementById('themeToggleBtn');
  const themeIcon = document.getElementById('themeIcon');
  const searchInput = document.getElementById('globalSearchInput');
  const breadcrumb = document.getElementById('breadcrumb');
  const homeView = document.getElementById('homeView');
  const workspaceView = document.getElementById('workspaceView');
  const pageView = document.getElementById('pageView');
  const pageContent = document.getElementById('pageContent');
  const toolsGrid = document.getElementById('toolsGrid');
  const searchMeta = document.getElementById('searchResultMeta');
  const toolMount = document.getElementById('toolMount');

  const handoffBar = document.getElementById('handoffBar');
  const handoffType = document.getElementById('handoffType');
  const handoffFileName = document.getElementById('handoffFileName');
  const handoffActions = document.getElementById('handoffActions');
  let stagedFiles = null;

  const paletteBackdrop = document.getElementById('paletteBackdrop');
  const paletteInput = document.getElementById('paletteInput');
  const paletteResults = document.getElementById('paletteResults');
  let paletteIndex = 0;
  let paletteFiltered = [];

  let activeCategory = 'all';
  let activeToolId = null;
  let activePageId = null;
  let favorites = new Set(JSON.parse(localStorage.getItem('zaptab_favs') || '[]'));
  let recents = JSON.parse(localStorage.getItem('zaptab_recents') || '[]');

  // ==================== THEME ====================
  function applyTheme(theme) {
    htmlEl.setAttribute('data-theme', theme);
    themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
    localStorage.setItem('zaptab_theme', theme);
  }
  applyTheme(localStorage.getItem('zaptab_theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  themeBtn.addEventListener('click', () => applyTheme(htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));

  function saveFavs() {
    localStorage.setItem('zaptab_favs', JSON.stringify([...favorites]));
    document.getElementById('cntFav').textContent = String(favorites.size);
  }

  function recordRecent(id) {
    recents = [id, ...recents.filter((x) => x !== id)].slice(0, 4);
    localStorage.setItem('zaptab_recents', JSON.stringify(recents));
    renderRecents();
  }

  function renderRecents() {
    const wrap = document.getElementById('railRecentWrap');
    const list = document.getElementById('railRecentList');
    const items = recents.map((id) => TOOLS.find((t) => t.id === id)).filter(Boolean);
    wrap.classList.toggle('hidden', !items.length);
    list.innerHTML = '';
    items.forEach((t) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rail-recent-btn';
      b.textContent = `${t.icon} ${t.name}`;
      b.addEventListener('click', () => openTool(t.id));
      list.appendChild(b);
    });
  }

  // ==================== CURATED BY-USE-CASE COLLECTIONS ====================
  const USE_CASES = {
    'use-students': [
      'img-exact-kb', 'img-passport', 'img-sig-extract', 'pdf-merge', 'pdf-optimize',
      'pdf-images', 'pdf-to-word', 'pdf-to-md', 'pdf-split', 'biz-age',
      'util-typing', 'util-pomodoro', 'text-count', 'biz-percent', 'util-unit'
    ],
    'use-corporate': [
      'data-clean', 'data-merge', 'data-compare', 'data-split', 'data-convert',
      'pdf-edit', 'pdf-sign', 'pdf-flatten', 'pdf-compare', 'pdf-from-excel',
      'pdf-to-excel', 'biz-invoice', 'biz-margin', 'biz-gst-emi', 'biz-salary',
      'img-screenshot', 'img-blur', 'util-qr'
    ],
    'use-engineering': [
      'util-unit', 'img-stitch-h', 'img-stitch-v', 'img-contact', 'img-watermark',
      'img-exif', 'img-compress', 'pdf-images', 'pdf-edit', 'pdf-merge',
      'pdf-rotate', 'pdf-crop', 'pdf-resize', 'pdf-split-half', 'data-clean',
      'data-merge', 'data-compare', 'pdf-from-excel'
    ],
    'use-govt': [
      'img-exact-kb', 'img-passport', 'img-id-merge', 'img-sig-extract', 'pdf-sign',
      'pdf-flatten', 'pdf-bates', 'pdf-merge', 'pdf-split', 'pdf-remove',
      'pdf-optimize', 'pdf-metadata', 'pdf-rm-annots', 'pdf-grayscale', 'biz-age', 'util-qr'
    ]
  };

  function updateCounts() {
    document.getElementById('cntAll').textContent = String(TOOLS.length);
    const heroCnt = document.getElementById('heroCountText');
    if (heroCnt) heroCnt.textContent = String(TOOLS.length);
    ['images', 'pdf', 'data', 'dev', 'text', 'design', 'files', 'utilities', 'business', 'social', 'security', 'media'].forEach((c) => {
      const el = document.getElementById(`cnt${c.charAt(0).toUpperCase() + c.slice(1)}`);
      if (el) el.textContent = String(TOOLS.filter((t) => t.category === c).length);
    });
    const ucMap = { 'use-students': 'cntUseStudents', 'use-corporate': 'cntUseCorporate', 'use-engineering': 'cntUseEngineering', 'use-govt': 'cntUseGovt' };
    Object.entries(ucMap).forEach(([k, id]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(USE_CASES[k].length);
    });
    document.getElementById('cntFav').textContent = String(favorites.size);
  }

  function syncRailActive() {
    document.querySelectorAll('.rail-item').forEach((btn) => {
      btn.classList.toggle('active', !activeToolId && !activePageId && btn.dataset.nav === activeCategory);
    });
    document.querySelectorAll('.usecase-card').forEach((card) => {
      card.classList.toggle('active', !activeToolId && !activePageId && card.dataset.use === activeCategory);
    });
  }

  const CAT_NAMES = {
    all: 'All Tools', favorites: 'Saved Tools', data: 'Data & Excel', pdf: 'PDF Studio',
    images: 'Image Lab', text: 'Text & Writing', dev: 'Developer', design: 'Design & Color',
    files: 'Files & ZIP', utilities: 'Utilities', business: 'Business & Calc',
    social: 'Social Media', security: 'Privacy & Security', media: 'Media & Audio',
    'use-students': 'For Students', 'use-corporate': 'For Corporate & Office',
    'use-engineering': 'Field / Petrochemical / Civil Engineering', 'use-govt': 'For Govt & Official Uses'
  };

  const CAT_META = {
    images: { icon: '🖼️', desc: 'Compress, convert, crop, mockups, filters, passport photos & exact-KB tools — 100% in your browser.' },
    pdf: { icon: '📄', desc: 'Edit, merge, split, compress, sign, inspect, redact & convert PDFs locally with zero uploads.' },
    data: { icon: '📊', desc: 'Clean Excel/CSV exports, chart tables, compare sheets, format JSON, SQL & mock data locally.' },
    dev: { icon: '{}', desc: 'Base64, URL encoding, JWT decoder, Regex tester, UUID v4 & Unix timestamps in-tab.' },
    text: { icon: '✍️', desc: 'Word counters, case converters, Markdown editor, diff checker, regex find/replace & cleaners.' },
    design: { icon: '🎨', desc: 'Color pickers, gradients, WCAG contrast, CSS shadows, glassmorphism, SVG & unit tools.' },
    files: { icon: '🗂️', desc: 'Inspect magic bytes, create & extract ZIP archives, batch rename, compare & hash files.' },
    utilities: { icon: '🧮', desc: 'QR codes, scientific calculator, unit converter, timers, world clock & everyday helpers.' },
    business: { icon: '💼', desc: 'Free PDF invoices, GST/EMI, SIP/compound interest, salary, ROI, ROAS & barcodes.' },
    social: { icon: '📣', desc: 'Exact-size resizers for Instagram, X, LinkedIn, YouTube, caption formatters, hashtags & UTMs.' },
    security: { icon: '🛡️', desc: 'AES-256-GCM file & text encryption, passphrases, key pairs, URL cleaner & text redaction.' },
    media: { icon: '🎧', desc: 'Audio waveform, WAV trimmer/normalizer, video frame extractor, screen/voice recorder & tones.' }
  };

  function renderDirectory() {
    const q = searchInput.value.trim().toLowerCase();
    const useSet = USE_CASES[activeCategory] ? new Set(USE_CASES[activeCategory]) : null;
    const list = TOOLS.filter((t) => {
      if (activeCategory === 'favorites' && !favorites.has(t.id)) return false;
      if (useSet) {
        if (!useSet.has(t.id)) return false;
      } else if (activeCategory !== 'all' && activeCategory !== 'favorites' && t.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return `${t.name} ${t.desc} ${t.keywords} ${t.catLabel}`.toLowerCase().includes(q);
    });

    const pack = window.UnmessI18n ? window.UnmessI18n.getPack(localStorage.getItem('zaptab_lang') || 'en') : { toolsReady: 'tools ready', openLabel: 'Open →', localLabel: 'Local' };
    searchMeta.textContent = q ? `${list.length} match(es) for "${searchInput.value.trim()}"` : `${list.length} ${pack.toolsReady}`;
    breadcrumb.innerHTML = `<button class="crumb-link" id="crumbHome" type="button">ZapTab</button> / <strong>${CAT_NAMES[activeCategory] || pack.all || 'All Tools'}</strong>`;
    breadcrumb.querySelector('#crumbHome')?.addEventListener('click', () => showHome('all'));

    // Update whole-page category color theme & banner
    htmlEl.dataset.cat = activeCategory;
    homeView.dataset.cat = activeCategory;
    const heroBand = document.getElementById('heroBand');
    const catBanner = document.getElementById('categoryBanner');
    const meta = CAT_META[activeCategory];
    if (meta && heroBand && catBanner) {
      heroBand.classList.add('hidden');
      catBanner.classList.remove('hidden');
      catBanner.dataset.cat = activeCategory;
      document.getElementById('cbIcon').textContent = meta.icon;
      document.getElementById('cbTitle').textContent = CAT_NAMES[activeCategory];
      document.getElementById('cbDesc').textContent = meta.desc;
      document.getElementById('cbCount').textContent = `${list.length} ${pack.toolsReady}`;
    } else if (heroBand && catBanner) {
      heroBand.classList.remove('hidden');
      catBanner.classList.add('hidden');
    }

    if (!list.length) {
      toolsGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">⌕</div><h3>No tools matched</h3><p>Try "pdf", "csv", "invoice", "jwt", "compress", or "blur".</p></div>`;
      return;
    }

    toolsGrid.innerHTML = '';
    list.forEach((t, idx) => {
      const isFav = favorites.has(t.id);
      const card = document.createElement('article');
      card.className = `tool-card card-${t.category} flood-${idx % 4}`;
      card.tabIndex = 0;
      card.innerHTML = `
        <div class="tool-card-top">
          <span class="tool-icon cat-${t.category}">${t.icon}</span>
          <button class="tool-fav-btn ${isFav ? 'saved' : ''}" type="button" title="${isFav ? 'Remove saved' : 'Save tool'}">${isFav ? '★' : '☆'}</button>
        </div>
        <h3>${t.name}</h3>
        <p>${t.desc}</p>
        <div class="tool-card-foot">
          <span class="tool-cat-tag cat-${t.category}">${t.catLabel} · ${pack.localLabel}</span>
          <span class="tool-open-label">${pack.openLabel}</span>
        </div>`;
      card.querySelector('.tool-fav-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        if (favorites.has(t.id)) favorites.delete(t.id);
        else favorites.add(t.id);
        saveFavs();
        renderDirectory();
      });
      card.addEventListener('click', () => openTool(t.id));
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openTool(t.id); } });
      toolsGrid.appendChild(card);
    });
  }

  // ==================== CLEAN PATH ROUTING + BLOG ====================
  const PATH_CATS = ['images', 'pdf', 'data', 'dev', 'text', 'design', 'files', 'utilities', 'business', 'social', 'security', 'media'];
  const PATH_PAGES = ['blog', 'about', 'privacy', 'terms', 'settings'];
  const BASE_PATH = (() => {
    const baseEl = document.querySelector('base');
    if (baseEl) return new URL('./', document.baseURI).pathname.replace(/\/?$/, '/');
    let p = location.pathname.replace(/index\.html$/i, '');
    const segs = p.split('/').filter(Boolean);
    if (segs.length && (PATH_CATS.includes(segs[segs.length - 1]) || PATH_PAGES.includes(segs[segs.length - 1]))) {
      segs.pop();
    }
    return segs.length ? `/${segs.join('/')}/` : '/';
  })();

  function setCleanUrl(segment, hash = '') {
    try {
      const target = `${BASE_PATH}${segment || ''}${hash || ''}`;
      if (location.pathname + location.hash !== target) {
        history.pushState(null, '', target);
      }
    } catch {}
  }

  function renderBlog(slug = null) {
    const posts = (window.ZapTabBlog && window.ZapTabBlog.POSTS) || [];
    if (slug) {
      const post = posts.find((p) => p.slug === slug);
      if (post) {
        pageContent.innerHTML = `
          <div class="blog-article">
            <button id="blogBackList" class="btn btn-secondary btn-sm" type="button" style="margin-bottom:14px;">← All Blog Articles</button>
            <div class="blog-meta"><span class="blog-tag">${post.tag}</span><span>${post.date}</span><span>· ${post.readTime}</span></div>
            <h1 style="margin:10px 0 14px;">${post.title}</h1>
            ${post.body}
          </div>`;
        pageContent.querySelector('#blogBackList')?.addEventListener('click', () => {
          setCleanUrl('blog');
          renderBlog(null);
        });
        pageContent.querySelectorAll('[data-open-cat]').forEach((b) => b.addEventListener('click', () => showHome(b.dataset.openCat)));
        pageContent.querySelectorAll('[data-open-tool]').forEach((b) => b.addEventListener('click', () => openTool(b.dataset.openTool)));
        breadcrumb.innerHTML = `<button class="crumb-link" id="crumbHome" type="button">ZapTab</button> / <button class="crumb-link" id="crumbBlog" type="button">Blog</button> / <strong>${post.title}</strong>`;
        breadcrumb.querySelector('#crumbHome')?.addEventListener('click', () => showHome('all'));
        breadcrumb.querySelector('#crumbBlog')?.addEventListener('click', () => { setCleanUrl('blog'); renderBlog(null); });
        return;
      }
    }
    pageContent.innerHTML = `
      <span class="hero-lead">Guides, privacy deep dives &amp; honest comparisons</span>
      <h1 class="stacked-heading" style="margin-bottom:10px !important;">ZapTab Blog</h1>
      <p style="color:var(--muted);margin-top:0;">10 practical guides comparing 0-upload browser tools against iLovePDF, Smallpdf, iLoveIMG, Sejda &amp; Jellykit.</p>
      <div class="blog-grid">
        ${posts.map((post) => `
          <article class="blog-card" data-slug="${post.slug}" tabindex="0">
            <div class="blog-meta"><span class="blog-tag">${post.tag}</span><span>${post.readTime}</span></div>
            <h3>${post.title}</h3>
            <p>${post.excerpt}</p>
            <span class="tool-open-label">Read article →</span>
          </article>`).join('')}
      </div>`;
    pageContent.querySelectorAll('.blog-card').forEach((card) => {
      const go = () => { setCleanUrl('blog', `#${card.dataset.slug}`); renderBlog(card.dataset.slug); window.scrollTo({ top: 0, behavior: 'smooth' }); };
      card.addEventListener('click', go);
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
  }

  function showHome(cat, updateUrl = true) {
    if (cat) activeCategory = cat;
    activeToolId = null;
    activePageId = null;
    sidebarRail.classList.remove('open');
    workspaceView.classList.add('hidden');
    pageView.classList.add('hidden');
    homeView.classList.remove('hidden');
    if (updateUrl) {
      setCleanUrl(PATH_CATS.includes(activeCategory) ? activeCategory : '');
    }
    syncRailActive();
    renderDirectory();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openPage(pageId, updateUrl = true, blogSlug = null) {
    const p = PAGES[pageId];
    if (!p) return;
    activeToolId = null;
    activePageId = pageId;
    sidebarRail.classList.remove('open');
    homeView.classList.add('hidden');
    workspaceView.classList.add('hidden');
    pageView.classList.remove('hidden');
    pageContent.innerHTML = p.html;
    if (pageId === 'blog') {
      renderBlog(blogSlug);
    } else if (pageId === 'settings') {
      const curPref = localStorage.getItem('zaptab_theme_pref') || localStorage.getItem('zaptab_theme') || 'light';
      pageContent.querySelectorAll('[data-set-theme]').forEach((b) => {
        b.classList.toggle('active', b.dataset.setTheme === curPref);
        b.addEventListener('click', () => {
          const pref = b.dataset.setTheme;
          localStorage.setItem('zaptab_theme_pref', pref);
          const resolved = pref === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : pref;
          applyTheme(resolved);
          openPage('settings', false);
        });
      });
      const bytes = Object.keys(localStorage).reduce((s, k) => s + (k.startsWith('zaptab_') ? (localStorage.getItem(k) || '').length : 0), 0);
      const infoEl = pageContent.querySelector('#setStorageInfo');
      if (infoEl) infoEl.textContent = `${(bytes / 1024).toFixed(2)} KB stored locally in your browser (favorites, history, theme, language).`;
      pageContent.querySelector('#setClearRecents')?.addEventListener('click', () => {
        recents = []; localStorage.removeItem('zaptab_recents'); renderRecents(); toast('Tool history cleared!');
      });
      pageContent.querySelector('#setEraseAll')?.addEventListener('click', () => {
        Object.keys(localStorage).filter((k) => k.startsWith('zaptab_')).forEach((k) => localStorage.removeItem(k));
        favorites.clear(); recents = []; saveFavs(); renderRecents(); toast('All local data erased.'); openPage('settings', false);
      });
    }
    if (!blogSlug) {
      breadcrumb.innerHTML = `<button class="crumb-link" id="crumbHome" type="button">ZapTab</button> / <strong>${p.title}</strong>`;
      breadcrumb.querySelector('#crumbHome')?.addEventListener('click', () => showHome('all'));
    }
    htmlEl.dataset.cat = 'all';
    if (updateUrl) setCleanUrl(pageId, blogSlug ? `#${blogSlug}` : '');
    syncRailActive();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openTool(toolId, handoffFiles = null, updateUrl = true) {
    const tool = TOOLS.find((t) => t.id === toolId);
    if (!tool) return;
    activeToolId = tool.id;
    activePageId = null;
    sidebarRail.classList.remove('open');
    homeView.classList.add('hidden');
    pageView.classList.add('hidden');
    workspaceView.classList.remove('hidden');
    htmlEl.dataset.cat = tool.category;
    workspaceView.dataset.cat = tool.category;
    if (updateUrl) setCleanUrl('', `#tool/${tool.id}`);
    syncRailActive();
    recordRecent(tool.id);

    breadcrumb.innerHTML = `<button class="crumb-link" id="crumbHome" type="button">ZapTab</button> / <button class="crumb-link" id="crumbCat" type="button">${CAT_NAMES[tool.category]}</button> / <strong>${tool.name}</strong>`;
    breadcrumb.querySelector('#crumbHome')?.addEventListener('click', () => showHome('all'));
    breadcrumb.querySelector('#crumbCat')?.addEventListener('click', () => showHome(tool.category));
    document.getElementById('wsCatBadge').textContent = `${tool.catLabel} · 0 Bytes Uploaded`;
    document.getElementById('wsTitle').textContent = `${tool.icon} ${tool.name}`;
    document.getElementById('wsDesc').textContent = tool.desc;

    const favBtn = document.getElementById('wsFavBtn');
    const syncFav = () => { favBtn.textContent = favorites.has(tool.id) ? '★ Saved' : '☆ Save'; };
    syncFav();
    favBtn.onclick = () => {
      if (favorites.has(tool.id)) favorites.delete(tool.id);
      else favorites.add(tool.id);
      saveFavs();
      syncFav();
    };

    pendingHandoffFiles = handoffFiles;
    const mountRoot = document.createElement('div');
    mountRoot.className = 'tool-instance';
    toolMount.replaceChildren(mountRoot);
    tool.mount(mountRoot, window.UnmessCore);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ==================== CMD+K COMMAND PALETTE ====================
  function openPalette() {
    paletteBackdrop.classList.remove('hidden');
    paletteInput.value = '';
    paletteIndex = 0;
    renderPalette();
    setTimeout(() => paletteInput.focus(), 10);
  }
  function closePalette() { paletteBackdrop.classList.add('hidden'); }

  function renderPalette() {
    const q = paletteInput.value.trim().toLowerCase();
    paletteFiltered = TOOLS.filter((t) => !q || `${t.name} ${t.desc} ${t.keywords} ${t.catLabel}`.toLowerCase().includes(q));
    if (paletteIndex >= paletteFiltered.length) paletteIndex = 0;
    if (!paletteFiltered.length) {
      paletteResults.innerHTML = `<div class="empty-state" style="padding:28px;"><p>No matching tools for "${paletteInput.value}"</p></div>`;
      return;
    }
    paletteResults.innerHTML = '';
    paletteFiltered.forEach((t, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `palette-item ${idx === paletteIndex ? 'selected' : ''}`;
      btn.innerHTML = `<div class="palette-item-left"><span class="tool-icon cat-${t.category}" style="width:30px;height:30px;font-size:0.95rem;">${t.icon}</span><div><span class="palette-item-title">${t.name}</span><span class="palette-item-sub">${t.desc}</span></div></div><span class="palette-item-cat">${t.catLabel}</span>`;
      btn.addEventListener('click', () => { closePalette(); openTool(t.id); });
      paletteResults.appendChild(btn);
    });
  }

  paletteInput.addEventListener('input', () => { paletteIndex = 0; renderPalette(); });
  paletteInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); paletteIndex = (paletteIndex + 1) % Math.max(1, paletteFiltered.length); renderPalette(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); paletteIndex = (paletteIndex - 1 + Math.max(1, paletteFiltered.length)) % Math.max(1, paletteFiltered.length); renderPalette(); }
    else if (e.key === 'Enter' && paletteFiltered[paletteIndex]) { e.preventDefault(); closePalette(); openTool(paletteFiltered[paletteIndex].id); }
    else if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
  });
  paletteBackdrop.addEventListener('click', (e) => { if (e.target === paletteBackdrop) closePalette(); });
  document.getElementById('openPaletteBtn').addEventListener('click', openPalette);
  document.getElementById('topbarSearchBtn').addEventListener('click', openPalette);

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (paletteBackdrop.classList.contains('hidden')) openPalette(); else closePalette();
    } else if (e.key === 'Escape' && !paletteBackdrop.classList.contains('hidden')) {
      closePalette();
    }
  });

  // ==================== UNIVERSAL DROP HANDOFF ====================
  bindDropZone(document.getElementById('smartDropZone'), document.getElementById('smartFileInput'), (files) => {
    stagedFiles = files;
    const f = files[0];
    const ext = f.name.split('.').pop().toLowerCase();
    let cat = 'data';
    if (ext === 'pdf') cat = 'pdf';
    else if (['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif', 'svg'].includes(ext)) cat = 'images';

    handoffType.textContent = ext.toUpperCase();
    handoffFileName.textContent = files.length > 1 ? `${f.name} (+${files.length - 1} more)` : f.name;
    handoffActions.innerHTML = '';

    TOOLS.filter((t) => t.category === cat).slice(0, 4).forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-primary btn-sm';
      btn.textContent = `${t.icon} ${t.name}`;
      btn.addEventListener('click', () => {
        const toPass = stagedFiles;
        handoffBar.classList.add('hidden');
        stagedFiles = null;
        openTool(t.id, toPass);
      });
      handoffActions.appendChild(btn);
    });

    handoffBar.classList.remove('hidden');
    activeCategory = cat;
    syncRailActive();
    renderDirectory();
    toast(`Detected ${ext.toUpperCase()} — pick any tool above to open it pre-loaded!`);
  });

  document.getElementById('handoffClear').addEventListener('click', () => { stagedFiles = null; handoffBar.classList.add('hidden'); });

  // ==================== NAV & HASH ROUTING ====================
  document.getElementById('brandHomeBtn').addEventListener('click', () => showHome('all'));
  document.getElementById('backToAllBtn').addEventListener('click', () => showHome());
  document.getElementById('pageBackBtn').addEventListener('click', () => showHome());
  document.getElementById('mobileNavOpen').addEventListener('click', () => sidebarRail.classList.add('open'));
  document.getElementById('mobileNavClose').addEventListener('click', () => sidebarRail.classList.remove('open'));
  document.querySelectorAll('.rail-item').forEach((btn) => btn.addEventListener('click', () => showHome(btn.dataset.nav)));
  document.querySelectorAll('.usecase-card').forEach((card) => card.addEventListener('click', () => {
    const next = activeCategory === card.dataset.use ? 'all' : card.dataset.use;
    showHome(next);
  }));
  document.querySelectorAll('[data-page]').forEach((btn) => btn.addEventListener('click', () => openPage(btn.dataset.page)));
  searchInput.addEventListener('input', renderDirectory);

  let initialRouteUsed = false;
  function handleRoute() {
    // Support 404.html SPA redirect if present
    try {
      const savedPath = sessionStorage.getItem('zaptab_redirect_path');
      if (savedPath) {
        sessionStorage.removeItem('zaptab_redirect_path');
        history.replaceState(null, '', savedPath);
      }
    } catch {}

    const h = location.hash.replace(/^#/, '');
    let rel = location.pathname;
    if (rel.startsWith(BASE_PATH)) rel = rel.slice(BASE_PATH.length);
    else if (BASE_PATH.endsWith('/') && rel === BASE_PATH.slice(0, -1)) rel = '';
    rel = rel.replace(/index\.html$/i, '').replace(/^\/+|\/+$/g, '');
    const seg = rel.split('/')[0] || (!initialRouteUsed && window.__INITIAL_ROUTE__ ? window.__INITIAL_ROUTE__ : '');
    initialRouteUsed = true;

    if (h.startsWith('tool/')) {
      openTool(h.slice(5), null, false);
    } else if (seg === 'blog') {
      openPage('blog', false, h || null);
    } else if (PAGES[seg]) {
      openPage(seg, false);
    } else if (PATH_CATS.includes(seg)) {
      showHome(seg, false);
    } else if (PAGES[h]) {
      openPage(h, false);
    } else if (USE_CASES[h]) {
      showHome(h, false);
    } else {
      showHome('all', false);
    }
  }
  window.addEventListener('popstate', handleRoute);
  window.addEventListener('hashchange', handleRoute);

  // ==================== LANGUAGE SWITCHER ====================
  function applyLang(code) {
    if (!window.UnmessI18n) return;
    const langObj = window.UnmessI18n.LANGS.find((l) => l.code === code) || window.UnmessI18n.LANGS[0];
    const pack = window.UnmessI18n.getPack(langObj.code);
    localStorage.setItem('zaptab_lang', langObj.code);
    document.getElementById('langCode').textContent = langObj.short;
    htmlEl.setAttribute('lang', langObj.code);
    htmlEl.setAttribute('dir', langObj.rtl ? 'rtl' : 'ltr');
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.dataset.i18n;
      if (pack[k]) el.textContent = pack[k];
    });
    if (searchInput) searchInput.placeholder = pack.search || `Search ${TOOLS.length} tools...`;
    document.querySelectorAll('.lang-option').forEach((b) => b.classList.toggle('active', b.dataset.lang === langObj.code));
    if (!activeToolId && !activePageId) renderDirectory();
  }

  function initLanguage() {
    if (!window.UnmessI18n) return;
    const list = document.getElementById('langList');
    const menu = document.getElementById('langMenu');
    const btn = document.getElementById('langBtn');
    if (!list || !menu || !btn) return;
    list.innerHTML = window.UnmessI18n.LANGS.map((l) => `<button class="lang-option" data-lang="${l.code}" type="button"><span>${l.name}</span><span class="lang-code">${l.short}</span></button>`).join('');
    list.querySelectorAll('.lang-option').forEach((opt) => opt.addEventListener('click', () => {
      applyLang(opt.dataset.lang);
      menu.classList.add('hidden');
      btn.setAttribute('aria-expanded', 'false');
    }));
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = menu.classList.toggle('hidden');
      btn.setAttribute('aria-expanded', String(!open));
    });
    document.addEventListener('click', (e) => {
      if (!menu.contains(e.target) && e.target !== btn) { menu.classList.add('hidden'); btn.setAttribute('aria-expanded', 'false'); }
    });
    applyLang(localStorage.getItem('zaptab_lang') || 'en');
  }

  updateCounts();
  initLanguage();
  renderRecents();
  handleRoute();
})();
