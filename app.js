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

    // TEXT & WRITING (6)
    { id: 'text-count', category: 'text', catLabel: 'Text', icon: '📝', name: 'Word & Character Counter', desc: 'Count words, characters, reading time, and live limits for X, LinkedIn, and SEO meta descriptions.', keywords: 'word counter character counter reading time twitter linkedin limit', mount: (r, c) => window.UnmessText.mountWordCounter(r, c) },
    { id: 'text-case', category: 'text', catLabel: 'Text', icon: 'Aa', name: 'Case Converter', desc: 'Convert text between UPPERCASE, lowercase, Title Case, Sentence case, camelCase, snake_case & kebab-case.', keywords: 'case converter uppercase lowercase title case camelcase snakecase', mount: (r, c) => window.UnmessText.mountCaseConv(r, c) },
    { id: 'text-lines', category: 'text', catLabel: 'Text', icon: '🧹', name: 'Clean, Dedupe & Sort Lines', desc: 'Remove duplicate lines, strip empty lines, trim extra spaces, and sort lists A–Z or Z–A.', keywords: 'remove duplicate lines sort list alphabetically remove blank lines text cleaner', mount: (r, c) => window.UnmessText.mountLineTools(r, c) },
    { id: 'text-diff', category: 'text', catLabel: 'Text', icon: '⚖️', name: 'Text Diff Checker', desc: 'Compare two pieces of text or code line-by-line to spot additions and removals instantly.', keywords: 'text diff compare text find differences code diff checker', mount: (r, c) => window.UnmessText.mountTextDiff(r, c) },
    { id: 'text-extract', category: 'text', catLabel: 'Text', icon: '🧲', name: 'Extract Emails, URLs & Numbers', desc: 'Pull every unique email address, link, or phone number out of messy notes or web text.', keywords: 'extract emails extract urls phone number extractor scrape text', mount: (r, c) => window.UnmessText.mountExtractor(r, c) },
    { id: 'text-md', category: 'text', catLabel: 'Text', icon: 'M↓', name: 'Markdown Live Editor', desc: 'Write Markdown with an instant formatted preview and 1-click HTML export.', keywords: 'markdown editor preview markdown to html converter', mount: (r, c) => window.UnmessText.mountMarkdown(r, c) },

    // DEVELOPER (6)
    { id: 'dev-b64', category: 'dev', catLabel: 'Developer', icon: '🔐', name: 'Base64 Encoder & Decoder', desc: 'Encode plain text to Base64 or decode Base64 strings cleanly with UTF-8 support.', keywords: 'base64 encode decode converter string', mount: (r, c) => window.UnmessDev.mountBase64(r, c) },
    { id: 'dev-url', category: 'dev', catLabel: 'Developer', icon: '🌐', name: 'URL Encoder & Decoder', desc: 'Percent-encode query strings and URLs or decode messy encoded links.', keywords: 'url encode decode percent encoding query string', mount: (r, c) => window.UnmessDev.mountUrlEnc(r, c) },
    { id: 'dev-jwt', category: 'dev', catLabel: 'Developer', icon: '🪪', name: 'JWT Decoder', desc: 'Inspect JSON Web Token headers and payloads locally without sending tokens to any server.', keywords: 'jwt decoder json web token inspect payload header', mount: (r, c) => window.UnmessDev.mountJwt(r, c) },
    { id: 'dev-regex', category: 'dev', catLabel: 'Developer', icon: '/.*/', name: 'Regex Tester', desc: 'Test JavaScript regular expressions against sample text with live match extraction.', keywords: 'regex tester regular expression match pattern', mount: (r, c) => window.UnmessDev.mountRegex(r, c) },
    { id: 'dev-uuid', category: 'dev', catLabel: 'Developer', icon: '🆔', name: 'Bulk UUID v4 Generator', desc: 'Generate 1 to 500 cryptographically random UUID v4 identifiers in 1 click.', keywords: 'uuid generator guid random id v4 bulk', mount: (r, c) => window.UnmessDev.mountUuid(r, c) },
    { id: 'dev-ts', category: 'dev', catLabel: 'Developer', icon: '⏱️', name: 'Unix Timestamp Converter', desc: 'Convert epoch seconds/milliseconds to local, UTC, and ISO-8601 dates and back.', keywords: 'unix timestamp converter epoch time iso date', mount: (r, c) => window.UnmessDev.mountTimestamp(r, c) },

    // DESIGN & COLOR (3)
    { id: 'des-color', category: 'design', catLabel: 'Design', icon: '🎨', name: 'Color Picker & Converter', desc: 'Pick any color and convert cleanly between HEX, RGB, HSL, and CSS variables.', keywords: 'color picker hex to rgb hsl css color converter', mount: (r, c) => window.UnmessExtra.mountColorPicker(r, c) },
    { id: 'des-grad', category: 'design', catLabel: 'Design', icon: '🌈', name: 'CSS Gradient Generator', desc: 'Build smooth linear gradients with angle control and 1-click CSS copy.', keywords: 'css gradient generator linear gradient background maker', mount: (r, c) => window.UnmessExtra.mountGradient(r, c) },
    { id: 'des-contrast', category: 'design', catLabel: 'Design', icon: '◐', name: 'WCAG Contrast Checker', desc: 'Check text-to-background accessibility ratios for WCAG AA and AAA compliance.', keywords: 'contrast checker wcag accessibility color ratio aa aaa', mount: (r, c) => window.UnmessExtra.mountContrast(r, c) },

    // SECURITY & PRIVACY (2)
    { id: 'sec-pass', category: 'security', catLabel: 'Security', icon: '🔑', name: 'Strong Password Generator', desc: 'Generate cryptographically secure random passwords locally using Web Crypto API.', keywords: 'password generator strong random password secure', mount: (r, c) => window.UnmessExtra.mountPassword(r, c) },
    { id: 'sec-hash', category: 'security', catLabel: 'Security', icon: '#️⃣', name: 'SHA-256 / SHA-512 Hash Generator', desc: 'Compute SHA-256, SHA-512, and SHA-1 cryptographic digests directly in your browser.', keywords: 'hash generator sha256 sha512 sha1 checksum crypto', mount: (r, c) => window.UnmessExtra.mountHash(r, c) },

    // BUSINESS & CALCULATORS (9)
    { id: 'biz-invoice', category: 'business', catLabel: 'Business', icon: '🧾', name: 'Free Invoice Generator', desc: 'Create clean, printable PDF invoices with INR ₹ / USD $ / EUR € and automatic GST/Tax calculation.', keywords: 'invoice generator free pdf bill maker gst tax receipt', mount: (r, c) => window.UnmessExtra.mountInvoice(r, c) },
    { id: 'biz-margin', category: 'business', catLabel: 'Business', icon: '📈', name: 'Profit Margin & Markup Calculator', desc: 'Calculate net profit, gross margin %, markup %, and ROI instantly.', keywords: 'profit margin calculator markup roi pricing business', mount: (r, c) => window.UnmessExtra.mountMarginCalc(r, c) },
    { id: 'biz-gst-emi', category: 'business', catLabel: 'Business', icon: '🧮', name: 'GST & Loan EMI Calculator', desc: 'Add or remove GST/tax and calculate monthly loan EMIs with total interest breakdown.', keywords: 'gst calculator emi calculator loan interest tax india', mount: (r, c) => window.UnmessExtra.mountGstEmi(r, c) },
    { id: 'biz-sip', category: 'business', catLabel: 'Business', icon: '💹', name: 'SIP & Step-Up SIP Calculator', desc: 'Calculate mutual fund SIP returns, annual step-up wealth growth, and total gain.', keywords: 'sip calculator step up sip mutual fund return wealth india', mount: (r, c) => window.UnmessTrending.mountSip(r, c) },
    { id: 'biz-compound', category: 'business', catLabel: 'Business', icon: '🏦', name: 'FD / PPF & Compound Interest', desc: 'Compute Fixed Deposit, PPF, and Lumpsum compound interest maturity amounts.', keywords: 'fd calculator ppf calculator compound interest lumpsum cagr', mount: (r, c) => window.UnmessTrending.mountCompound(r, c) },
    { id: 'biz-salary', category: 'business', catLabel: 'Business', icon: '💼', name: 'CTC to In-Hand Salary Calculator', desc: 'Estimate monthly take-home salary under India New Tax Regime with PF & standard deduction.', keywords: 'ctc to in hand salary calculator india tax regime take home pay', mount: (r, c) => window.UnmessTrending.mountSalary(r, c) },
    { id: 'biz-age', category: 'business', catLabel: 'Business', icon: '🎂', name: 'Age & Date Difference Calculator', desc: 'Calculate exact age in years, months, days, and next birthday or exam eligibility.', keywords: 'age calculator date difference birthday countdown exam eligibility', mount: (r, c) => window.UnmessTrending.mountAgeCalc(r, c) },
    { id: 'biz-bmi', category: 'business', catLabel: 'Business', icon: '⚖️', name: 'BMI & Daily Calorie (BMR) Calc', desc: 'Check Body Mass Index category plus resting BMR and daily maintenance calories.', keywords: 'bmi calculator bmr calorie calculator health weight height', mount: (r, c) => window.UnmessTrending.mountBmi(r, c) },
    { id: 'biz-percent', category: 'business', catLabel: 'Business', icon: '💯', name: 'Percentage & Discount Calculator', desc: 'Quickly find X% of Y and final sale prices after shopping discounts.', keywords: 'percentage calculator discount calculator sale price math', mount: (r, c) => window.UnmessTrending.mountPercentage(r, c) },

    // EVERYDAY UTILITIES (5)
    { id: 'util-qr', category: 'utilities', catLabel: 'Utilities', icon: '📱', name: 'QR Code Generator (URL / UPI / Wi-Fi)', desc: 'Generate crisp downloadable PNG QR codes for websites, India UPI payments, and Wi-Fi.', keywords: 'qr code generator upi qr code wifi qr maker free png', mount: (r, c) => window.UnmessTrending.mountQrGen(r, c) },
    { id: 'util-unit', category: 'utilities', catLabel: 'Utilities', icon: '📏', name: 'All-in-One Unit Converter', desc: 'Convert Length, Weight, Temperature (°C/°F), and Data Storage (KB/MB/GB/TB) instantly.', keywords: 'unit converter length weight temperature mb to gb cm to feet', mount: (r, c) => window.UnmessTrending.mountUnitConv(r, c) },
    { id: 'util-wa', category: 'utilities', catLabel: 'Utilities', icon: '💬', name: 'WhatsApp Link Generator', desc: 'Create click-to-chat wa.me links with a pre-filled message for your bio or website.', keywords: 'whatsapp link generator wa.me click to chat direct message link', mount: (r, c) => window.UnmessTrending.mountWhatsappLink(r, c) },
    { id: 'util-typing', category: 'utilities', catLabel: 'Utilities', icon: '⌨️', name: 'Typing Speed Test (WPM)', desc: 'Test your live Words Per Minute (WPM) and accuracy with a 60-second typing challenge.', keywords: 'typing speed test wpm test typing accuracy ssc cpct practice', mount: (r, c) => window.UnmessTrending.mountTypingTest(r, c) },
    { id: 'util-pomodoro', category: 'utilities', catLabel: 'Utilities', icon: '🍅', name: 'Pomodoro Focus Timer', desc: 'Clean 25/5/15-minute deep work timer right in your browser tab.', keywords: 'pomodoro timer focus timer study clock 25 minute countdown', mount: (r, c) => window.UnmessTrending.mountPomodoro(r, c) }
  ];

  // ==================== STATIC PAGES (ABOUT / PRIVACY / TERMS) ====================
  const PAGES = {
    about: {
      title: 'About UnmessKit',
      html: `
        <h1>About UnmessKit</h1>
        <p><strong>UnmessKit</strong> is a calm, fast, privacy-first browser toolbox built to replace dozens of ad-heavy, paywalled single-purpose websites.</p>
        <h2>Why we built it</h2>
        <p>Every day, millions of people search for simple utilities—cleaning an Excel export, merging two PDFs, compressing a photo to 50KB, generating an invoice, or formatting JSON—only to hit 3-task daily limits, forced sign-ups, or risky cloud uploads.</p>
        <h2>How UnmessKit is different</h2>
        <ul>
          <li><strong>0 Bytes Uploaded:</strong> Every spreadsheet, PDF, photo, and token is processed strictly inside your own browser tab using local JavaScript, HTML5 Canvas, and Web Crypto APIs.</li>
          <li><strong>Zero Friction:</strong> No accounts, no watermarks, no daily limits, and no sponsor ad clutter.</li>
          <li><strong>Built for Speed:</strong> Press <code>⌘K</code> / <code>Ctrl+K</code> anywhere to jump between all 107 tools, or drop a file directly onto the home screen to pre-load it into the right tool.</li>
        </ul>
        <p style="margin-top:20px;"><a class="coffee-pill" href="https://buymeacoffee.com/zafarspective" target="_blank" rel="noopener noreferrer">☕ Support UnmessKit with a Coffee</a></p>`
    },
    privacy: {
      title: 'Privacy Policy',
      html: `
        <h1>Privacy Policy</h1>
        <p><em>Last updated: December 31, 2026</em></p>
        <h2>1. Your Files Never Leave Your Device</h2>
        <p>UnmessKit is a <strong>100% client-side web application</strong>. When you open a CSV, Excel file, PDF, image, or text document on UnmessKit, it is read directly into your browser's local memory and processed on your own computer or phone. <strong>We do not upload, store, log, or view your files on any server.</strong></p>
        <h2>2. Local Browser Storage</h2>
        <p>We use your browser's <code>localStorage</code> solely to remember your optional preferences: Light/Dark theme, Saved favorite tools, and Recent tool shortcuts. You can clear these anytime in your browser settings.</p>
        <h2>3. Zero Tracking &amp; Zero Accounts</h2>
        <p>UnmessKit does not require sign-up, does not sell personal data, and does not inject third-party advertising trackers.</p>`
    },
    terms: {
      title: 'Terms of Use',
      html: `
        <h1>Terms of Use</h1>
        <p><em>Last updated: December 31, 2026</em></p>
        <h2>1. Free Use</h2>
        <p>UnmessKit is provided free of charge for both personal and commercial productivity tasks, with no daily usage limits.</p>
        <h2>2. Client-Side Responsibility</h2>
        <p>Because all processing happens locally on your device, you retain 100% ownership and responsibility for the files you process and export. Always keep backups of critical original documents.</p>
        <h2>3. No Warranty</h2>
        <p>UnmessKit is provided "as is" without warranties of any kind. While we test every tool carefully, please verify exported financial spreadsheets, invoices, and legal PDFs before official submission.</p>`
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
  let favorites = new Set(JSON.parse(localStorage.getItem('unmesskit_favs') || '[]'));
  let recents = JSON.parse(localStorage.getItem('unmesskit_recents') || '[]');

  // ==================== THEME ====================
  function applyTheme(theme) {
    htmlEl.setAttribute('data-theme', theme);
    themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
    localStorage.setItem('unmesskit_theme', theme);
  }
  applyTheme(localStorage.getItem('unmesskit_theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  themeBtn.addEventListener('click', () => applyTheme(htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));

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
    ['data', 'pdf', 'images', 'text', 'dev', 'design', 'security', 'business', 'utilities'].forEach((c) => {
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
    security: 'Security', business: 'Business & Calc', utilities: 'Everyday Utilities',
    'use-students': 'For Students', 'use-corporate': 'For Corporate & Office',
    'use-engineering': 'Field / Petrochemical / Civil Engineering', 'use-govt': 'For Govt & Official Uses'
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

    searchMeta.textContent = q ? `${list.length} match(es) for "${searchInput.value.trim()}"` : `${list.length} tools ready`;
    breadcrumb.innerHTML = `UnmessKit / <strong>${CAT_NAMES[activeCategory] || 'All Tools'}</strong>`;

    if (!list.length) {
      toolsGrid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><div class="empty-icon">⌕</div><h3>No tools matched</h3><p>Try "pdf", "csv", "invoice", "jwt", "compress", or "blur".</p></div>`;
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
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openTool(t.id); } });
      toolsGrid.appendChild(card);
    });
  }

  // ==================== ROUTING ====================
  function showHome(cat, updateHash = true) {
    if (cat) activeCategory = cat;
    activeToolId = null;
    activePageId = null;
    sidebarRail.classList.remove('open');
    workspaceView.classList.add('hidden');
    pageView.classList.add('hidden');
    homeView.classList.remove('hidden');
    if (updateHash && location.hash) history.replaceState(null, '', location.pathname);
    syncRailActive();
    renderDirectory();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openPage(pageId, updateHash = true) {
    const p = PAGES[pageId];
    if (!p) return;
    activeToolId = null;
    activePageId = pageId;
    sidebarRail.classList.remove('open');
    homeView.classList.add('hidden');
    workspaceView.classList.add('hidden');
    pageView.classList.remove('hidden');
    pageContent.innerHTML = p.html;
    breadcrumb.innerHTML = `UnmessKit / <strong>${p.title}</strong>`;
    if (updateHash) history.replaceState(null, '', `#${pageId}`);
    syncRailActive();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openTool(toolId, handoffFiles = null, updateHash = true) {
    const tool = TOOLS.find((t) => t.id === toolId);
    if (!tool) return;
    activeToolId = tool.id;
    activePageId = null;
    sidebarRail.classList.remove('open');
    homeView.classList.add('hidden');
    pageView.classList.add('hidden');
    workspaceView.classList.remove('hidden');
    if (updateHash) history.replaceState(null, '', `#tool/${tool.id}`);
    syncRailActive();
    recordRecent(tool.id);

    breadcrumb.innerHTML = `UnmessKit / ${CAT_NAMES[tool.category]} / <strong>${tool.name}</strong>`;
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

  function handleHash() {
    const h = location.hash.replace(/^#/, '');
    if (h.startsWith('tool/')) openTool(h.slice(5), null, false);
    else if (PAGES[h]) openPage(h, false);
    else if (USE_CASES[h]) showHome(h, false);
    else showHome(activeCategory, false);
  }
  window.addEventListener('hashchange', handleHash);

  updateCounts();
  renderRecents();
  handleHash();
})();
