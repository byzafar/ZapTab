window.UnmessFiles = (() => {
  'use strict';

  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function buildZip(entries) {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let offset = 0;
    for (const { name, data } of entries) {
      const nb = enc.encode(name), crc = crc32(data), sz = data.length;
      const lh = new Uint8Array(30 + nb.length);
      const dv = new DataView(lh.buffer);
      dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true);
      dv.setUint32(14, crc, true); dv.setUint32(18, sz, true); dv.setUint32(22, sz, true);
      dv.setUint16(26, nb.length, true); lh.set(nb, 30);
      parts.push(lh, data);

      const ch = new Uint8Array(46 + nb.length);
      const cdv = new DataView(ch.buffer);
      cdv.setUint32(0, 0x02014b50, true); cdv.setUint16(4, 20, true); cdv.setUint16(6, 20, true);
      cdv.setUint32(16, crc, true); cdv.setUint32(20, sz, true); cdv.setUint32(24, sz, true);
      cdv.setUint16(28, nb.length, true); cdv.setUint32(42, offset, true); ch.set(nb, 46);
      central.push(ch);
      offset += lh.length + sz;
    }
    const cSize = central.reduce((s, a) => s + a.length, 0);
    const eocd = new Uint8Array(22);
    const edv = new DataView(eocd.buffer);
    edv.setUint32(0, 0x06054b50, true);
    edv.setUint16(8, entries.length, true); edv.setUint16(10, entries.length, true);
    edv.setUint32(12, cSize, true); edv.setUint32(16, offset, true);
    return new Blob([...parts, ...central, eocd], { type: 'application/zip' });
  }

  function detectMagic(u8) {
    const h = Array.from(u8.slice(0, 8)).map((b) => b.toString(16).padStart(2, '0')).join(' ').toUpperCase();
    if (h.startsWith('89 50 4E 47')) return 'PNG Image';
    if (h.startsWith('FF D8 FF')) return 'JPEG Image';
    if (h.startsWith('25 50 44 46')) return 'PDF Document';
    if (h.startsWith('50 4B 03 04')) return 'ZIP / Office Archive';
    if (h.startsWith('47 49 46 38')) return 'GIF Image';
    if (h.startsWith('52 49 46 46')) return 'RIFF (WebP / WAV / AVI)';
    if (h.startsWith('49 44 33') || h.startsWith('FF FB')) return 'MP3 Audio';
    return 'Text / Binary';
  }

  async function sha256(buf) {
    const h = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  // 1. File Inspector / Type Detector / Hex Viewer
  function mountInspector(root, { bindDropZone }, mode = 'inspect') {
    root.innerHTML = `
      <div class="card">
        <h3>${mode === 'hex' ? '🔢 Hex & ASCII Viewer' : mode === 'type' ? '🔬 File Type Detector (Magic Bytes)' : '🗂️ File Inspector'}</h3>
        <div id="fiDrop" class="drop-zone compact" style="margin:12px 0;" tabindex="0"><input id="fiFile" type="file" hidden /><p class="drop-title" id="fiLbl">Drop any file to inspect locally</p></div>
        <div id="fiStats" class="stats-bar hidden" style="margin-bottom:12px;"></div>
        <pre id="fiHex" class="mono hidden" style="padding:12px;border:1px solid var(--border);border-radius:8px;overflow:auto;max-height:360px;font-size:0.78rem;"></pre>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    bindDropZone(el('fiDrop'), el('fiFile'), async (fs) => {
      const f = fs[0], buf = await f.arrayBuffer(), u8 = new Uint8Array(buf);
      const hash = await sha256(buf);
      el('fiLbl').textContent = `✅ ${f.name}`;
      el('fiStats').innerHTML = `
        <div class="stat-card"><span class="stat-label">Detected Type</span><strong class="stat-value accent">${detectMagic(u8)}</strong></div>
        <div class="stat-card"><span class="stat-label">Size</span><strong class="stat-value">${f.size.toLocaleString()} B</strong></div>
        <div class="stat-card"><span class="stat-label">MIME</span><strong class="stat-value">${f.type || 'unknown'}</strong></div>
        <div class="stat-card"><span class="stat-label">SHA-256 (prefix)</span><strong class="stat-value">${hash.slice(0, 16)}…</strong></div>`;
      el('fiStats').classList.remove('hidden');
      const lines = [];
      for (let i = 0; i < Math.min(u8.length, 512); i += 16) {
        const sl = u8.slice(i, i + 16);
        const hex = Array.from(sl).map((b) => b.toString(16).padStart(2, '0')).join(' ').padEnd(47, ' ');
        const asc = Array.from(sl).map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.')).join('');
        lines.push(`${i.toString(16).padStart(6, '0')}  ${hex}  |${asc}|`);
      }
      el('fiHex').textContent = lines.join('\n');
      el('fiHex').classList.remove('hidden');
    });
  }

  // 2. ZIP Creator & Batch Rename
  function mountZipBatch(root, { toast, bindDropZone }, mode = 'zip') {
    root.innerHTML = `
      <div class="card">
        <h3>${mode === 'rename' ? '✏️ Batch Rename & Export ZIP' : '📦 ZIP Creator'}</h3>
        <div id="zbDrop" class="drop-zone compact" style="margin:12px 0;" tabindex="0"><input id="zbFile" type="file" multiple hidden /><p class="drop-title" id="zbLbl">Drop multiple files</p></div>
        ${mode === 'rename' ? '<div style="display:flex;gap:10px;margin-bottom:10px;"><input id="zbPref" type="text" placeholder="Prefix (e.g. doc_)" value="file_" /><input id="zbStart" type="number" value="1" min="1" style="width:90px;" /></div>' : ''}
        <button id="zbGo" class="btn btn-primary" type="button" disabled>⬇ Build &amp; Download .ZIP</button>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let files = [];
    bindDropZone(el('zbDrop'), el('zbFile'), (fs) => { files = [...fs]; el('zbLbl').textContent = `✅ ${files.length} file(s) ready`; el('zbGo').disabled = !files.length; });
    el('zbGo').addEventListener('click', async () => {
      const entries = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        const ext = f.name.includes('.') ? '.' + f.name.split('.').pop() : '';
        const name = mode === 'rename' ? `${el('zbPref').value}${(+el('zbStart').value || 1) + i}${ext}` : f.name;
        entries.push({ name, data: new Uint8Array(await f.arrayBuffer()) });
      }
      window.UnmessCore.downloadBlob(buildZip(entries), mode === 'rename' ? 'renamed_files.zip' : 'archive.zip', 'application/zip');
      toast('ZIP downloaded!');
    });
  }

  // 3. ZIP Extractor & Archive Browser
  function mountZipBrowser(root, { toast, bindDropZone }) {
    root.innerHTML = `
      <div class="card">
        <h3>📂 ZIP Extractor &amp; Archive Browser</h3>
        <div id="zxDrop" class="drop-zone compact" style="margin:12px 0;" tabindex="0"><input id="zxFile" type="file" accept=".zip" hidden /><p class="drop-title" id="zxLbl">Drop a .ZIP file to inspect contents</p></div>
        <div id="zxList" class="table-container hidden"></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    bindDropZone(el('zxDrop'), el('zxFile'), async (fs) => {
      const buf = await fs[0].arrayBuffer(), u8 = new Uint8Array(buf), dv = new DataView(buf);
      const rows = [];
      let p = 0;
      while (p + 30 <= u8.length && dv.getUint32(p, true) === 0x04034b50) {
        const method = dv.getUint16(p + 8, true);
        const compSz = dv.getUint32(p + 18, true), uncompSz = dv.getUint32(p + 22, true);
        const fnLen = dv.getUint16(p + 26, true), exLen = dv.getUint16(p + 28, true);
        const name = new TextDecoder().decode(u8.slice(p + 30, p + 30 + fnLen));
        const dataStart = p + 30 + fnLen + exLen;
        const payload = u8.slice(dataStart, dataStart + compSz);
        rows.push({ name, method, compSz, uncompSz, payload });
        p = dataStart + compSz;
      }
      el('zxLbl').textContent = `✅ ${fs[0].name} (${rows.length} entries)`;
      el('zxList').innerHTML = `<table><thead><tr><th>File</th><th>Size</th><th>Method</th><th>Extract</th></tr></thead><tbody>${rows.map((r, i) => `<tr><td>${r.name}</td><td>${r.uncompSz} B</td><td>${r.method === 0 ? 'Store' : 'Deflate'}</td><td><button class="btn btn-secondary btn-sm zx-dl" data-i="${i}" type="button">⬇</button></td></tr>`).join('')}</tbody></table>`;
      el('zxList').classList.remove('hidden');
      el('zxList').querySelectorAll('.zx-dl').forEach((btn) => btn.addEventListener('click', async () => {
        const r = rows[+btn.dataset.i];
        let out = r.payload;
        if (r.method === 8 && typeof DecompressionStream !== 'undefined') {
          const ds = new DecompressionStream('deflate-raw');
          const ab = await new Response(new Blob([r.payload]).stream().pipeThrough(ds)).arrayBuffer();
          out = new Uint8Array(ab);
        }
        window.UnmessCore.downloadBlob(new Blob([out]), r.name.split('/').pop() || 'file', 'application/octet-stream');
        toast(`Extracted ${r.name}`);
      }));
    });
  }

  // 4. Multi-file Analyzer (Size, Duplicate Finder, Compare, Folder Overview)
  function mountMultiFiles(root, { bindDropZone }, mode = 'size') {
    const TITLES = { size: 'File Size Analyzer', dupes: 'Duplicate File Finder (SHA-256)', compare: 'Byte-for-Byte File Compare', folder: 'Folder & Extension Overview' };
    root.innerHTML = `
      <div class="card">
        <h3>📊 ${TITLES[mode]}</h3>
        <div id="mfDrop" class="drop-zone compact" style="margin:12px 0;" tabindex="0"><input id="mfFile" type="file" multiple hidden /><p class="drop-title" id="mfLbl">Drop 2 or more files</p></div>
        <div id="mfOut" class="table-container hidden"></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    bindDropZone(el('mfDrop'), el('mfFile'), async (fs) => {
      const files = [...fs];
      el('mfLbl').textContent = `✅ ${files.length} file(s)`;
      if (mode === 'dupes' || mode === 'compare') {
        const items = await Promise.all(files.map(async (f) => ({ name: f.name, size: f.size, hash: await sha256(await f.arrayBuffer()) })));
        const map = new Map();
        items.forEach((it) => map.set(it.hash, [...(map.get(it.hash) || []), it.name]));
        const identical = mode === 'compare' && items.length >= 2 ? (items[0].hash === items[1].hash ? '✅ Identical (exact SHA-256 match)' : '❌ Different bytes') : '';
        el('mfOut').innerHTML = (identical ? `<p style="margin-bottom:8px;"><strong>${identical}</strong></p>` : '') +
          `<table><thead><tr><th>File</th><th>Size</th><th>SHA-256</th><th>Duplicates</th></tr></thead><tbody>${items.map((it) => `<tr><td>${it.name}</td><td>${it.size} B</td><td class="mono">${it.hash.slice(0, 14)}…</td><td>${map.get(it.hash).length > 1 ? `⚠️ ${map.get(it.hash).length}× match` : 'Unique'}</td></tr>`).join('')}</tbody></table>`;
      } else if (mode === 'folder') {
        const exts = new Map();
        files.forEach((f) => { const e = (f.name.split('.').pop() || 'none').toLowerCase(); exts.set(e, (exts.get(e) || 0) + 1); });
        el('mfOut').innerHTML = `<table><thead><tr><th>Extension</th><th>Count</th></tr></thead><tbody>${[...exts.entries()].map(([e, c]) => `<tr><td>.${e}</td><td>${c}</td></tr>`).join('')}</tbody></table>`;
      } else {
        const sorted = [...files].sort((a, b) => b.size - a.size);
        el('mfOut').innerHTML = `<table><thead><tr><th>File</th><th>Size (KB)</th></tr></thead><tbody>${sorted.map((f) => `<tr><td>${f.name}</td><td>${(f.size / 1024).toFixed(2)} KB</td></tr>`).join('')}</tbody></table>`;
      }
      el('mfOut').classList.remove('hidden');
    });
  }

  // 5. MIME Type Lookup
  function mountMimeLookup(root) {
    const MIMES = { '.pdf': 'application/pdf', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.csv': 'text/csv', '.json': 'application/json', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', '.zip': 'application/zip', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.wav': 'audio/wav', '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript', '.txt': 'text/plain' };
    root.innerHTML = `
      <div class="card">
        <h3>🏷️ MIME Type Lookup</h3>
        <input id="mtIn" type="search" placeholder="Search extension or MIME (e.g. .pdf, json, video)" style="margin:10px 0;" />
        <div id="mtTbl" class="table-container"></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    function render() {
      const q = el('mtIn').value.toLowerCase();
      const rows = Object.entries(MIMES).filter(([e, m]) => e.includes(q) || m.includes(q));
      el('mtTbl').innerHTML = `<table><thead><tr><th>Extension</th><th>MIME Type</th></tr></thead><tbody>${rows.map(([e, m]) => `<tr><td><strong>${e}</strong></td><td class="mono">${m}</td></tr>`).join('')}</tbody></table>`;
    }
    el('mtIn').addEventListener('input', render); render();
  }

  return { mountInspector, mountZipBatch, mountZipBrowser, mountMultiFiles, mountMimeLookup };
})();
