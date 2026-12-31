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

    // Seamless Universal Drop handoff: pre-load dropped file into the opened tool!
    if (pendingHandoffFiles && pendingHandoffFiles.length) {
      const filesToPass = pendingHandoffFiles;
      pendingHandoffFiles = null;
      setTimeout(() => onFiles(filesToPass), 0);
    }
  }

  window.UnmessCore = { toast, downloadBlob, bindDropZone };

  // ==================== 18-TOOL REGISTRY ====================
  const TOOLS = [
    // DATA & EXCEL (6)
    { id: 'data-clean', category: 'data', catLabel: 'Data', icon: '✨', name: 'CSV & Excel Auto-Cleaner', desc: 'Trim spaces, fix mixed dates (YYYY-MM-DD), strip currency (₹, $, €), remove blanks & duplicates.', keywords: 'clean csv excel spreadsheet fix dates remove spaces duplicates currency sheets', mount: (r, c) => window.UnmessData.mountCleaner(r, c) },
    { id: 'data-merge', category: 'data', catLabel: 'Data', icon: '🔗', name: 'Merge CSV & Excel Files', desc: 'Combine 2 to 50 monthly exports or regional sheets into one master file with auto-aligned columns.', keywords: 'merge csv combine excel sheets join spreadsheets append files', mount: (r, c) => window.UnmessData.mountMerge(r, c) },
    { id: 'data-compare', category: 'data', catLabel: 'Data', icon: '🔍', name: 'Compare Two Sheets (No VLOOKUP)', desc: 'Match two spreadsheets by ID or Email to find missing rows, new entries, and changed values.', keywords: 'compare excel csv diff vlookup alternative find missing rows reconciliation', mount: (r, c) => window.UnmessData.mountCompare(r, c) },
    { id: 'data-split', category: 'data', catLabel: 'Data', icon: '✂️', name: 'Split Sheet by Column', desc: 'Break one master spreadsheet by City, Status, or Rep into CSVs or a multi-tab Excel file.', keywords: 'split excel into tabs split csv by column group rows separate sheets', mount: (r, c) => window.UnmessData.mountSplit(r, c) },
    { id: 'data-convert', category: 'data', catLabel: 'Data', icon: '🔄', name: 'CSV ↔ Excel ↔ JSON Converter', desc: 'Convert seamlessly between CSV, XLSX, and JSON arrays right inside your browser.', keywords: 'csv to json json to excel xlsx to csv convert spreadsheet format', mount: (r, c) => window.UnmessData.mountConvert(r, c) },
    { id: 'data-json', category: 'data', catLabel: 'Data', icon: '{}', name: 'JSON Formatter & Validator', desc: 'Prettify, minify, sort keys, and validate JSON payloads with instant syntax feedback.', keywords: 'json formatter prettify validate minify json viewer lint', mount: (r, c) => window.UnmessData.mountJsonFmt(r, c) },

    // PDF STUDIO (6)
    { id: 'pdf-merge', category: 'pdf', catLabel: 'PDF', icon: '📎', name: 'Merge PDF', desc: 'Combine multiple PDF documents into one clean file in your exact order — zero uploads.', keywords: 'merge pdf combine pdf join pdf files free no upload ilovepdf smallpdf', mount: (r, c) => window.UnmessPdf.mountMergePdf(r, c) },
    { id: 'pdf-split', category: 'pdf', catLabel: 'PDF', icon: '✂️', name: 'Split & Extract PDF Pages', desc: 'Extract specific page ranges (like 1-3, 5) or remove unwanted pages from any PDF.', keywords: 'split pdf extract pages cut pdf remove pdf pages separate', mount: (r, c) => window.UnmessPdf.mountSplitPdf(r, c) },
    { id: 'pdf-rotate', category: 'pdf', catLabel: 'PDF', icon: '↻', name: 'Rotate PDF Pages', desc: 'Rotate sideways or upside-down PDF scans 90°, 180°, or 270° cleanly.', keywords: 'rotate pdf turn pdf pages fix orientation 90 degrees', mount: (r, c) => window.UnmessPdf.mountRotatePdf(r, c) },
    { id: 'pdf-images', category: 'pdf', catLabel: 'PDF', icon: '🖼️', name: 'Images to PDF', desc: 'Turn JPG, PNG, or WebP photos, receipts, and ID scans into a clean multi-page PDF.', keywords: 'jpg to pdf png to pdf image to pdf photos to pdf scan to pdf', mount: (r, c) => window.UnmessPdf.mountImgToPdf(r, c) },
    { id: 'pdf-watermark', category: 'pdf', catLabel: 'PDF', icon: '🏷️', name: 'Watermark & Page Numbers', desc: 'Stamp diagonal watermarks (DRAFT, CONFIDENTIAL, PAID) and page numbers onto any PDF.', keywords: 'watermark pdf add page numbers stamp pdf confidential draft', mount: (r, c) => window.UnmessPdf.mountWatermarkPdf(r, c) },
    { id: 'pdf-optimize', category: 'pdf', catLabel: 'PDF', icon: '📉', name: 'Optimize & Clean PDF', desc: 'Strip hidden author metadata and compress PDF object streams privately in your browser.', keywords: 'compress pdf reduce pdf size shrink pdf strip pdf metadata optimize', mount: (r, c) => window.UnmessPdf.mountOptimizePdf(r, c) },

    // IMAGE LAB (6)
    { id: 'img-compress', category: 'images', catLabel: 'Images', icon: '🗜️', name: 'Bulk Image Compressor', desc: 'Shrink JPG, PNG, and WebP file sizes with a quality slider and live KB savings.', keywords: 'compress image reduce kb shrink photo optimize jpg png webp tinypng', mount: (r, c) => window.UnmessImages.mountCompressImg(r, c) },
    { id: 'img-convert', category: 'images', catLabel: 'Images', icon: '🔄', name: 'Image Format Converter', desc: 'Batch convert PNG ↔ JPG ↔ WebP with clean white-background handling for transparent PNGs.', keywords: 'png to jpg jpg to png webp converter image format convert', mount: (r, c) => window.UnmessImages.mountConvertImg(r, c) },
    { id: 'img-resize', category: 'images', catLabel: 'Images', icon: '📐', name: 'Bulk Image Resizer', desc: 'Resize images to exact pixels with presets for Instagram, YouTube, Shopify, and Passport photos.', keywords: 'resize image change pixels instagram youtube shopify passport photo size', mount: (r, c) => window.UnmessImages.mountResizeImg(r, c) },
    { id: 'img-transform', category: 'images', catLabel: 'Images', icon: '✂️', name: 'Rotate, Flip & Square Crop', desc: 'Quickly rotate 90°, mirror flip, center square-crop, or convert photos to grayscale.', keywords: 'crop image rotate photo flip image square crop grayscale black and white', mount: (r, c) => window.UnmessImages.mountTransformImg(r, c) },
    { id: 'img-exif', category: 'images', catLabel: 'Images', icon: '🛡️', name: 'Strip EXIF & GPS Metadata', desc: 'Scrub camera model, timestamps, and hidden GPS coordinates from photos before sharing.', keywords: 'strip exif remove metadata remove gps location from photo privacy', mount: (r, c) => window.UnmessImages.mountStripExif(r, c) },
    { id: 'img-base64', category: 'images', catLabel: 'Images', icon: '🧬', name: 'Image to Base64', desc: 'Convert any PNG, JPG, SVG, or WebP into a ready-to-paste Base64 Data URL.', keywords: 'image to base64 png to data url encode image html css', mount: (r, c) => window.UnmessImages.mountImgBase64(r, c) }
  ];

  // ==================== ELEMENTS & STATE ====================
  const htmlEl = document.documentElement;
  const sidebarRail = document.getElementById('sidebarRail');
  const themeBtn = document.getElementById('themeToggleBtn');
  const themeIcon = document.getElementById('themeIcon');
  const searchInput = document.getElementById('globalSearchInput');
  const breadcrumb = document.getElementById('breadcrumb');
  const homeView = document.getElementById('homeView');
  const workspaceView = document.getElementById('workspaceView');
  const toolsGrid = document.getElementById('toolsGrid');
  const searchMeta = document.getElementById('searchResultMeta');
  const toolMount = document.getElementById('toolMount');

  // Handoff elements
  const handoffBar = document.getElementById('handoffBar');
  const handoffType = document.getElementById('handoffType');
  const handoffFileName = document.getElementById('handoffFileName');
  const handoffActions = document.getElementById('handoffActions');
  let stagedFiles = null;

  // Palette elements
  const paletteBackdrop = document.getElementById('paletteBackdrop');
  const paletteInput = document.getElementById('paletteInput');
  const paletteResults = document.getElementById('paletteResults');
  let paletteIndex = 0;
  let paletteFiltered = [];

  let activeCategory = 'all';
  let activeToolId = null;
  let favorites = new Set(JSON.parse(localStorage.getItem('unmesskit_favs') || '[]'));
  let recents = JSON.parse(localStorage.getItem('unmesskit_recents') || '[]');

  // ==================== THEME ====================
  function applyTheme(theme) {
    htmlEl.setAttribute('data-theme', theme);
    themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
    localStorage.setItem('unmesskit_theme', theme);
  }
  const savedTheme = localStorage.getItem('unmesskit_theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(savedTheme);
  themeBtn.addEventListener('click', () => applyTheme(htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));

  // ==================== RECENTS & FAVORITES ====================
  function saveFavs() {
    localStorage.setItem('unmesskit_favs', JSON.stringify([...favorites]));
    document.getElementById('cntFav').textContent = String(favorites.size);
  }

  function recordRecent(id) {
    recents = [id, ...recents.filter((x) => x !== id)].slice(0, 4);
    localStorage.setItem('unmesskit_recents', JSON.stringify(recents));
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

  function updateCounts() {
    document.getElementById('cntAll').textContent = String(TOOLS.length);
    document.getElementById('cntData').textContent = String(TOOLS.filter((t) => t.category === 'data').length);
    document.getElementById('cntPdf').textContent = String(TOOLS.filter((t) => t.category === 'pdf').length);
    document.getElementById('cntImages').textContent = String(TOOLS.filter((t) => t.category === 'images').length);
    document.getElementById('cntFav').textContent = String(favorites.size);
  }

  function syncRailActive() {
    document.querySelectorAll('.rail-item').forEach((btn) => {
      btn.classList.toggle('active', !activeToolId && btn.dataset.nav === activeCategory);
    });
  }

  function catDisplayName(cat) {
    if (cat === 'data') return 'Data & Excel';
    if (cat === 'pdf') return 'PDF Studio';
    if (cat === 'images') return 'Image Lab';
    if (cat === 'favorites') return 'Saved Tools';
    return 'All Tools';
  }

  // ==================== DIRECTORY ====================
  function renderDirectory() {
    const q = searchInput.value.trim().toLowerCase();
    const list = TOOLS.filter((t) => {
      if (activeCategory === 'favorites' && !favorites.has(t.id)) return false;
      if (activeCategory !== 'all' && activeCategory !== 'favorites' && t.category !== activeCategory) return false;
      if (!q) return true;
      return `${t.name} ${t.desc} ${t.keywords} ${t.catLabel}`.toLowerCase().includes(q);
    });

    searchMeta.textContent = q ? `${list.length} match(es) for "${searchInput.value.trim()}"` : `${list.length} tools ready`;
    breadcrumb.innerHTML = `UnmessKit / <strong>${catDisplayName(activeCategory)}</strong>`;

    if (!list.length) {
      toolsGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">⌕</div><h3>No tools matched</h3><p>Try "pdf", "csv", "vlookup", "compress", or "resize".</p></div>`;
      return;
    }

    toolsGrid.innerHTML = '';
    list.forEach((t) => {
      const isFav = favorites.has(t.id);
      const card = document.createElement('article');
      card.className = 'tool-card';
      card.tabIndex = 0;
      card.innerHTML = `
        <div class="tool-card-top">
          <span class="tool-icon cat-${t.category}">${t.icon}</span>
          <button class="tool-fav-btn ${isFav ? 'saved' : ''}" type="button" title="${isFav ? 'Remove saved' : 'Save tool'}">${isFav ? '★' : '☆'}</button>
        </div>
        <h3>${t.name}</h3>
        <p>${t.desc}</p>
        <div class="tool-card-foot">
          <span class="tool-cat-tag">${t.catLabel} · Local</span>
          <span class="tool-open-label">Open →</span>
        </div>`;

      card.querySelector('.tool-fav-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        if (favorites.has(t.id)) favorites.delete(t.id);
        else favorites.add(t.id);
        saveFavs();
        renderDirectory();
      });

      card.addEventListener('click', () => openTool(t.id));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openTool(t.id); }
      });
      toolsGrid.appendChild(card);
    });
  }

  // ==================== ROUTING ====================
  function showHome(cat) {
    if (cat) activeCategory = cat;
    activeToolId = null;
    sidebarRail.classList.remove('open');
    workspaceView.classList.add('hidden');
    homeView.classList.remove('hidden');
    syncRailActive();
    renderDirectory();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openTool(toolId, handoffFiles = null) {
    const tool = TOOLS.find((t) => t.id === toolId);
    if (!tool) return;
    activeToolId = tool.id;
    sidebarRail.classList.remove('open');
    homeView.classList.add('hidden');
    workspaceView.classList.remove('hidden');
    syncRailActive();
    recordRecent(tool.id);

    breadcrumb.innerHTML = `UnmessKit / ${catDisplayName(tool.category)} / <strong>${tool.name}</strong>`;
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

    const switcher = document.getElementById('wsQuickSwitcher');
    switcher.innerHTML = '';
    TOOLS.filter((t) => t.category === tool.category).forEach((sib) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `ws-pill ${sib.id === tool.id ? 'active' : ''}`;
      b.textContent = `${sib.icon} ${sib.name}`;
      b.addEventListener('click', () => openTool(sib.id));
      switcher.appendChild(b);
    });

    pendingHandoffFiles = handoffFiles;
    toolMount.innerHTML = '';
    tool.mount(toolMount, window.UnmessCore);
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

  function closePalette() {
    paletteBackdrop.classList.add('hidden');
  }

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
      btn.innerHTML = `
        <div class="palette-item-left">
          <span class="tool-icon cat-${t.category}" style="width:30px;height:30px;font-size:0.95rem;">${t.icon}</span>
          <div>
            <span class="palette-item-title">${t.name}</span>
            <span class="palette-item-sub">${t.desc}</span>
          </div>
        </div>
        <span class="palette-item-cat">${t.catLabel}</span>`;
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
      if (paletteBackdrop.classList.contains('hidden')) openPalette();
      else closePalette();
    } else if (e.key === 'Escape' && !paletteBackdrop.classList.contains('hidden')) {
      closePalette();
    }
  });

  // ==================== UNIVERSAL DROP WITH TRUE FILE HANDOFF ====================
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

    const suggested = TOOLS.filter((t) => t.category === cat).slice(0, 4);
    suggested.forEach((t) => {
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
    toast(`Detected ${ext.toUpperCase()} — pick any action above to open it pre-loaded!`);
  });

  document.getElementById('handoffClear').addEventListener('click', () => {
    stagedFiles = null;
    handoffBar.classList.add('hidden');
  });

  // ==================== NAV EVENTS ====================
  document.getElementById('brandHomeBtn').addEventListener('click', () => showHome('all'));
  document.getElementById('backToAllBtn').addEventListener('click', () => showHome());
  document.getElementById('mobileNavOpen').addEventListener('click', () => sidebarRail.classList.add('open'));
  document.getElementById('mobileNavClose').addEventListener('click', () => sidebarRail.classList.remove('open'));

  document.querySelectorAll('.rail-item').forEach((btn) => {
    btn.addEventListener('click', () => showHome(btn.dataset.nav));
  });

  searchInput.addEventListener('input', renderDirectory);

  // Init
  updateCounts();
  renderRecents();
  renderDirectory();
})();
