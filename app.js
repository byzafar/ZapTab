(() => {
  'use strict';

  // ==================== SHARED CORE ====================
  const toastEl = document.getElementById('globalToast');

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
  }

  window.UnmessCore = { toast, downloadBlob, bindDropZone };

  // ==================== 18-TOOL REGISTRY (SEO / SEARCH KEYWORDS) ====================
  const TOOLS = [
    // DATA & EXCEL (6)
    {
      id: 'data-clean',
      category: 'data',
      catLabel: 'Data',
      icon: '✨',
      name: 'CSV & Excel Auto-Cleaner',
      desc: 'Trim spaces, fix mixed dates (YYYY-MM-DD), strip currency (₹, $, €), remove blank rows & duplicates.',
      keywords: 'clean csv excel spreadsheet fix dates remove spaces duplicates currency sheets',
      mount: (r, ctx) => window.UnmessData.mountCleaner(r, ctx)
    },
    {
      id: 'data-merge',
      category: 'data',
      catLabel: 'Data',
      icon: '🔗',
      name: 'Merge CSV & Excel Files',
      desc: 'Combine 2 to 50 monthly exports or regional sheets into one master file with auto-aligned columns.',
      keywords: 'merge csv combine excel sheets join spreadsheets append files',
      mount: (r, ctx) => window.UnmessData.mountMerge(r, ctx)
    },
    {
      id: 'data-compare',
      category: 'data',
      catLabel: 'Data',
      icon: '🔍',
      name: 'Compare Two Sheets (No VLOOKUP)',
      desc: 'Match two spreadsheets by ID or Email to find missing rows, new entries, and changed values.',
      keywords: 'compare excel csv diff vlookup alternative find missing rows reconciliation',
      mount: (r, ctx) => window.UnmessData.mountCompare(r, ctx)
    },
    {
      id: 'data-split',
      category: 'data',
      catLabel: 'Data',
      icon: '✂️',
      name: 'Split Sheet by Column',
      desc: 'Break one master spreadsheet by City, Status, or Rep into individual CSVs or a multi-tab Excel file.',
      keywords: 'split excel into tabs split csv by column group rows separate sheets',
      mount: (r, ctx) => window.UnmessData.mountSplit(r, ctx)
    },
    {
      id: 'data-convert',
      category: 'data',
      catLabel: 'Data',
      icon: '🔄',
      name: 'CSV ↔ Excel ↔ JSON Converter',
      desc: 'Convert seamlessly between CSV, XLSX, and JSON arrays right inside your browser.',
      keywords: 'csv to json json to excel xlsx to csv convert spreadsheet format',
      mount: (r, ctx) => window.UnmessData.mountConvert(r, ctx)
    },
    {
      id: 'data-json',
      category: 'data',
      catLabel: 'Data',
      icon: '{}',
      name: 'JSON Formatter & Validator',
      desc: 'Prettify, minify, sort keys, and validate JSON payloads with instant syntax feedback.',
      keywords: 'json formatter prettify validate minify json viewer lint',
      mount: (r, ctx) => window.UnmessData.mountJsonFmt(r, ctx)
    },

    // PDF TOOLS (6)
    {
      id: 'pdf-merge',
      category: 'pdf',
      catLabel: 'PDF',
      icon: '📎',
      name: 'Merge PDF',
      desc: 'Combine multiple PDF documents into one clean file in your exact order — zero uploads.',
      keywords: 'merge pdf combine pdf join pdf files free no upload',
      mount: (r, ctx) => window.UnmessPdf.mountMergePdf(r, ctx)
    },
    {
      id: 'pdf-split',
      category: 'pdf',
      catLabel: 'PDF',
      icon: '✂️',
      name: 'Split & Extract PDF Pages',
      desc: 'Extract specific page ranges (like 1-3, 5) or remove unwanted pages from any PDF.',
      keywords: 'split pdf extract pages cut pdf remove pdf pages separate',
      mount: (r, ctx) => window.UnmessPdf.mountSplitPdf(r, ctx)
    },
    {
      id: 'pdf-rotate',
      category: 'pdf',
      catLabel: 'PDF',
      icon: '↻',
      name: 'Rotate PDF Pages',
      desc: 'Rotate sideways or upside-down PDF scans 90°, 180°, or 270° cleanly.',
      keywords: 'rotate pdf turn pdf pages fix orientation 90 degrees',
      mount: (r, ctx) => window.UnmessPdf.mountRotatePdf(r, ctx)
    },
    {
      id: 'pdf-images',
      category: 'pdf',
      catLabel: 'PDF',
      icon: '🖼️',
      name: 'Images to PDF',
      desc: 'Turn JPG, PNG, or WebP photos, receipts, and ID scans into a clean multi-page PDF.',
      keywords: 'jpg to pdf png to pdf image to pdf photos to pdf scan to pdf',
      mount: (r, ctx) => window.UnmessPdf.mountImgToPdf(r, ctx)
    },
    {
      id: 'pdf-watermark',
      category: 'pdf',
      catLabel: 'PDF',
      icon: '🏷️',
      name: 'Watermark & Page Numbers',
      desc: 'Stamp diagonal watermarks (DRAFT, CONFIDENTIAL, PAID) and page numbers onto any PDF.',
      keywords: 'watermark pdf add page numbers stamp pdf confidential draft',
      mount: (r, ctx) => window.UnmessPdf.mountWatermarkPdf(r, ctx)
    },
    {
      id: 'pdf-optimize',
      category: 'pdf',
      catLabel: 'PDF',
      icon: '📉',
      name: 'Optimize & Clean PDF',
      desc: 'Strip hidden author metadata and compress PDF object streams privately in your browser.',
      keywords: 'compress pdf reduce pdf size shrink pdf strip pdf metadata optimize',
      mount: (r, ctx) => window.UnmessPdf.mountOptimizePdf(r, ctx)
    },

    // IMAGE TOOLS (6)
    {
      id: 'img-compress',
      category: 'images',
      catLabel: 'Images',
      icon: '🗜️',
      name: 'Bulk Image Compressor',
      desc: 'Shrink JPG, PNG, and WebP file sizes with a quality slider and live KB savings.',
      keywords: 'compress image reduce kb shrink photo optimize jpg png webp',
      mount: (r, ctx) => window.UnmessImages.mountCompressImg(r, ctx)
    },
    {
      id: 'img-convert',
      category: 'images',
      catLabel: 'Images',
      icon: '🔄',
      name: 'Image Format Converter',
      desc: 'Batch convert PNG ↔ JPG ↔ WebP with clean white-background handling for transparent PNGs.',
      keywords: 'png to jpg jpg to png webp converter image format convert',
      mount: (r, ctx) => window.UnmessImages.mountConvertImg(r, ctx)
    },
    {
      id: 'img-resize',
      category: 'images',
      catLabel: 'Images',
      icon: '📐',
      name: 'Bulk Image Resizer',
      desc: 'Resize images to exact pixels with presets for Instagram, YouTube, Shopify, and Passport photos.',
      keywords: 'resize image change pixels instagram youtube shopify passport photo size',
      mount: (r, ctx) => window.UnmessImages.mountResizeImg(r, ctx)
    },
    {
      id: 'img-transform',
      category: 'images',
      catLabel: 'Images',
      icon: '✂️',
      name: 'Rotate, Flip & Square Crop',
      desc: 'Quickly rotate 90°, mirror flip, center square-crop, or convert photos to grayscale.',
      keywords: 'crop image rotate photo flip image square crop grayscale black and white',
      mount: (r, ctx) => window.UnmessImages.mountTransformImg(r, ctx)
    },
    {
      id: 'img-exif',
      category: 'images',
      catLabel: 'Images',
      icon: '🛡️',
      name: 'Strip EXIF & GPS Metadata',
      desc: 'Scrub camera model, timestamps, and hidden GPS coordinates from photos before sharing.',
      keywords: 'strip exif remove metadata remove gps location from photo privacy',
      mount: (r, ctx) => window.UnmessImages.mountStripExif(r, ctx)
    },
    {
      id: 'img-base64',
      category: 'images',
      catLabel: 'Images',
      icon: '🧬',
      name: 'Image to Base64',
      desc: 'Convert any PNG, JPG, SVG, or WebP into a ready-to-paste Base64 Data URL.',
      keywords: 'image to base64 png to data url encode image html css',
      mount: (r, ctx) => window.UnmessImages.mountImgBase64(r, ctx)
    }
  ];

  // ==================== STATE & THEME ====================
  const htmlEl = document.documentElement;
  const themeBtn = document.getElementById('themeToggleBtn');
  const themeIcon = document.getElementById('themeIcon');
  const searchInput = document.getElementById('globalSearchInput');
  const homeView = document.getElementById('homeView');
  const workspaceView = document.getElementById('workspaceView');
  const toolsGrid = document.getElementById('toolsGrid');
  const searchMeta = document.getElementById('searchResultMeta');
  const toolMount = document.getElementById('toolMount');

  let activeCategory = 'all';
  let activeToolId = null;
  let favorites = new Set(JSON.parse(localStorage.getItem('unmesskit_favs') || '[]'));

  function applyTheme(theme) {
    htmlEl.setAttribute('data-theme', theme);
    themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
    localStorage.setItem('unmesskit_theme', theme);
  }

  const savedTheme = localStorage.getItem('unmesskit_theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(savedTheme);

  themeBtn.addEventListener('click', () => {
    applyTheme(htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });

  function saveFavs() {
    localStorage.setItem('unmesskit_favs', JSON.stringify([...favorites]));
    document.getElementById('cntFav').textContent = String(favorites.size);
  }

  function updateCounts() {
    document.getElementById('cntAll').textContent = String(TOOLS.length);
    document.getElementById('cntData').textContent = String(TOOLS.filter((t) => t.category === 'data').length);
    document.getElementById('cntPdf').textContent = String(TOOLS.filter((t) => t.category === 'pdf').length);
    document.getElementById('cntImages').textContent = String(TOOLS.filter((t) => t.category === 'images').length);
    document.getElementById('cntFav').textContent = String(favorites.size);
  }

  // ==================== DIRECTORY RENDER ====================
  function renderDirectory() {
    const q = searchInput.value.trim().toLowerCase();
    const list = TOOLS.filter((t) => {
      if (activeCategory === 'favorites' && !favorites.has(t.id)) return false;
      if (activeCategory !== 'all' && activeCategory !== 'favorites' && t.category !== activeCategory) return false;
      if (!q) return true;
      return `${t.name} ${t.desc} ${t.keywords} ${t.catLabel}`.toLowerCase().includes(q);
    });

    searchMeta.textContent = q ? `Showing ${list.length} tool(s) for "${searchInput.value.trim()}"` : `${list.length} tools ready`;

    if (!list.length) {
      toolsGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">⌕</div><h3>No matching tools found</h3><p>Try searching for "csv", "pdf", "compress", "merge", or "resize".</p></div>`;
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
          <span class="tool-icon">${t.icon}</span>
          <button class="tool-fav-btn ${isFav ? 'saved' : ''}" type="button" title="${isFav ? 'Remove from saved' : 'Save tool'}">${isFav ? '★' : '☆'}</button>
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
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openTool(t.id);
        }
      });
      toolsGrid.appendChild(card);
    });
  }

  // ==================== WORKSPACE ROUTING ====================
  function showHome() {
    activeToolId = null;
    workspaceView.classList.add('hidden');
    homeView.classList.remove('hidden');
    renderDirectory();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openTool(toolId) {
    const tool = TOOLS.find((t) => t.id === toolId);
    if (!tool) return;
    activeToolId = tool.id;
    homeView.classList.add('hidden');
    workspaceView.classList.remove('hidden');

    document.getElementById('wsCatBadge').textContent = `${tool.catLabel} · 100% Browser-Local`;
    document.getElementById('wsTitle').textContent = `${tool.icon} ${tool.name}`;
    document.getElementById('wsDesc').textContent = tool.desc;

    const favBtn = document.getElementById('wsFavBtn');
    const syncFavBtn = () => {
      const saved = favorites.has(tool.id);
      favBtn.textContent = saved ? '★ Saved' : '☆ Save';
    };
    syncFavBtn();
    favBtn.onclick = () => {
      if (favorites.has(tool.id)) favorites.delete(tool.id);
      else favorites.add(tool.id);
      saveFavs();
      syncFavBtn();
    };

    // Quick sibling switcher for same category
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

    toolMount.innerHTML = '';
    tool.mount(toolMount, window.UnmessCore);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ==================== EVENTS & SHORTCUTS ====================
  document.getElementById('brandHomeBtn').addEventListener('click', showHome);
  document.getElementById('backToAllBtn').addEventListener('click', showHome);

  document.querySelectorAll('.cat-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeCategory = tab.dataset.cat;
      document.querySelectorAll('.cat-tab').forEach((t) => t.classList.toggle('active', t === tab));
      renderDirectory();
    });
  });

  searchInput.addEventListener('input', () => {
    if (activeToolId) showHome();
    else renderDirectory();
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      searchInput.focus();
      searchInput.select();
    } else if (e.key === 'Escape' && activeToolId && document.activeElement !== searchInput) {
      showHome();
    }
  });

  // Smart File Auto-Detector on Home
  bindDropZone(document.getElementById('smartDropZone'), document.getElementById('smartFileInput'), (files) => {
    const f = files[0];
    const ext = f.name.split('.').pop().toLowerCase();
    let targetCat = 'data';
    if (ext === 'pdf') targetCat = 'pdf';
    else if (['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif', 'svg'].includes(ext)) targetCat = 'images';

    activeCategory = targetCat;
    document.querySelectorAll('.cat-tab').forEach((t) => t.classList.toggle('active', t.dataset.cat === targetCat));
    searchInput.value = '';
    renderDirectory();
    toast(`Detected ${ext.toUpperCase()} file — filtered ${targetCat.toUpperCase()} tools for "${f.name}".`);
  });

  // Init
  updateCounts();
  renderDirectory();
})();
