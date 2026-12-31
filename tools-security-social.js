window.UnmessSecSocial = (() => {
  'use strict';

  const randHex = (bytes) => Array.from(crypto.getRandomValues(new Uint8Array(bytes))).map((b) => b.toString(16).padStart(2, '0')).join('');
  const randB64 = (bytes) => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(bytes))));

  // ==================== SECURITY TOOLS ====================
  function mountRandomSec(root, { toast }, mode = 'passphrase') {
    const TITLES = { passphrase: 'Passphrase Generator', randstr: 'Random String Generator', secret: 'Secret Key Generator (256-bit)', hex: 'Random Hex Generator', b64: 'Random Base64 Key Generator', pin: 'PIN Generator' };
    root.innerHTML = `
      <div class="card">
        <div class="card-header-row"><h3>🔐 ${TITLES[mode]}</h3><button id="rsGen" class="btn btn-primary btn-sm" type="button">↻ Generate</button></div>
        <textarea id="rsOut" class="mono" rows="6" readonly style="margin-top:10px;"></textarea>
        <button id="rsCopy" class="btn btn-secondary btn-sm" style="margin-top:10px;" type="button">📋 Copy</button>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const words = ['amber', 'atlas', 'breeze', 'cedar', 'cloud', 'coral', 'delta', 'ember', 'flora', 'frost', 'glacier', 'harbor', 'ivory', 'jasper', 'lunar', 'maple', 'oasis', 'pearl', 'quartz', 'river', 'solar', 'timber', 'velvet', 'zenith'];
    function gen() {
      const r = new Uint32Array(8); crypto.getRandomValues(r);
      if (mode === 'passphrase') el('rsOut').value = Array.from({ length: 4 }, () => Array.from(r.slice(0, 5), (n) => words[n % words.length]).join('-')).join('\n');
      else if (mode === 'pin') el('rsOut').value = Array.from({ length: 8 }, () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0')).join('\n');
      else if (mode === 'hex' || mode === 'secret') el('rsOut').value = Array.from({ length: 5 }, () => randHex(32)).join('\n');
      else if (mode === 'b64') el('rsOut').value = Array.from({ length: 5 }, () => randB64(32)).join('\n');
      else {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
        el('rsOut').value = Array.from({ length: 5 }, () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => chars[b % chars.length]).join('')).join('\n');
      }
    }
    el('rsGen').addEventListener('click', gen);
    el('rsCopy').addEventListener('click', () => { navigator.clipboard.writeText(el('rsOut').value); toast('Copied!'); });
    gen();
  }

  async function deriveAesKey(pass, salt) {
    const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  function mountAesText(root, { toast }, mode = 'encrypt') {
    root.innerHTML = `
      <div class="card">
        <h3>${mode === 'encrypt' ? '🔒 Encrypt Text (AES-256-GCM)' : '🔓 Decrypt Text (AES-256-GCM)'}</h3>
        <input id="atPass" type="password" placeholder="Passphrase" style="margin:10px 0;" />
        <textarea id="atIn" class="mono" rows="5" placeholder="${mode === 'encrypt' ? 'Plain text...' : 'Base64 encrypted payload...'}"></textarea>
        <button id="atGo" class="btn btn-primary" style="margin:10px 0;" type="button">${mode === 'encrypt' ? '🔒 Encrypt' : '🔓 Decrypt'}</button>
        <textarea id="atOut" class="mono" rows="5" readonly></textarea>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    el('atGo').addEventListener('click', async () => {
      try {
        const pass = el('atPass').value;
        if (!pass) return toast('Enter a passphrase.');
        if (mode === 'encrypt') {
          const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
          const key = await deriveAesKey(pass, salt);
          const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(el('atIn').value)));
          const pack = new Uint8Array(28 + ct.length); pack.set(salt, 0); pack.set(iv, 16); pack.set(ct, 28);
          el('atOut').value = btoa(String.fromCharCode(...pack));
        } else {
          const raw = Uint8Array.from(atob(el('atIn').value.trim()), (c) => c.charCodeAt(0));
          const key = await deriveAesKey(pass, raw.slice(0, 16));
          const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(16, 28) }, key, raw.slice(28));
          el('atOut').value = new TextDecoder().decode(pt);
        }
      } catch { toast('Decryption failed — check passphrase or payload.'); }
    });
  }

  function mountAesFile(root, { toast, bindDropZone }, mode = 'encrypt') {
    root.innerHTML = `
      <div class="card">
        <h3>${mode === 'encrypt' ? '🔐 Encrypt File (AES-256-GCM)' : '🔓 Decrypt .ENC File'}</h3>
        <div id="afDrop" class="drop-zone compact" style="margin:10px 0;" tabindex="0"><input id="afFile" type="file" hidden /><p class="drop-title" id="afLbl">Drop file</p></div>
        <input id="afPass" type="password" placeholder="Encryption passphrase" style="margin-bottom:10px;" />
        <button id="afGo" class="btn btn-primary" type="button" disabled>${mode === 'encrypt' ? '🔒 Encrypt & Download .enc' : '🔓 Decrypt & Download'}</button>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let file = null;
    bindDropZone(el('afDrop'), el('afFile'), (fs) => { file = fs[0]; el('afLbl').textContent = `✅ ${file.name}`; el('afGo').disabled = false; });
    el('afGo').addEventListener('click', async () => {
      try {
        const pass = el('afPass').value; if (!pass || !file) return toast('Enter passphrase.');
        const buf = new Uint8Array(await file.arrayBuffer());
        if (mode === 'encrypt') {
          const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
          const key = await deriveAesKey(pass, salt);
          const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, buf));
          window.UnmessCore.downloadBlob(new Blob([salt, iv, ct]), `${file.name}.enc`, 'application/octet-stream');
        } else {
          const key = await deriveAesKey(pass, buf.slice(0, 16));
          const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(16, 28) }, key, buf.slice(28));
          window.UnmessCore.downloadBlob(new Blob([pt]), file.name.replace(/\.enc$/i, '') || 'decrypted', 'application/octet-stream');
        }
        toast('Done!');
      } catch { toast('Wrong passphrase or invalid .enc file.'); }
    });
  }

  function mountUrlCleaner(root, { toast }) {
    root.innerHTML = `
      <div class="card">
        <h3>🧹 URL Tracking Cleaner</h3>
        <p class="stat-label" style="margin-bottom:8px;">Removes utm_*, fbclid, gclid, mc_cid, ref, and igshid parameters locally.</p>
        <input id="ucIn" type="text" value="https://example.com/product?id=42&utm_source=twitter&utm_medium=social&fbclid=12345" style="margin-bottom:10px;" />
        <input id="ucOut" type="text" readonly style="margin-bottom:10px;" />
        <button id="ucCopy" class="btn btn-primary btn-sm" type="button">📋 Copy Clean URL</button>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    function clean() {
      try {
        const u = new URL(el('ucIn').value.trim());
        [...u.searchParams.keys()].forEach((k) => {
          if (k.startsWith('utm_') || ['fbclid', 'gclid', 'mc_cid', 'mc_eid', 'igshid'].includes(k)) u.searchParams.delete(k);
        });
        el('ucOut').value = u.toString();
      } catch { el('ucOut').value = 'Enter a valid URL'; }
    }
    el('ucIn').addEventListener('input', clean);
    el('ucCopy').addEventListener('click', () => { navigator.clipboard.writeText(el('ucOut').value); toast('Clean URL copied!'); });
    clean();
  }

  function mountKeyPairGen(root, { toast }) {
    root.innerHTML = `
      <div class="card">
        <div class="card-header-row"><h3>🗝️ ECDSA / RSA Key Pair Generator</h3><button id="kpGo" class="btn btn-primary btn-sm" type="button">Generate New Key Pair</button></div>
        <textarea id="kpOut" class="mono" rows="12" readonly style="margin-top:10px;"></textarea>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    async function gen() {
      const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
      const pub = await crypto.subtle.exportKey('jwk', kp.publicKey);
      const priv = await crypto.subtle.exportKey('jwk', kp.privateKey);
      el('kpOut').value = `// PUBLIC KEY (JWK)\n${JSON.stringify(pub, null, 2)}\n\n// PRIVATE KEY (JWK - Keep Secret)\n${JSON.stringify(priv, null, 2)}`;
      toast('Generated ECDSA P-256 key pair!');
    }
    el('kpGo').addEventListener('click', gen); gen();
  }

  function mountTextRedactor(root, { toast }) {
    root.innerHTML = `
      <div class="card">
        <h3>⬛ Text Redactor (Emails, Phones &amp; Cards)</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:10px;">
          <textarea id="trIn" class="mono" rows="8">Contact: aarav@example.com
Phone: +91 98765 43210
Card: 4532 1234 5678 9010</textarea>
          <textarea id="trOut" class="mono" rows="8" readonly></textarea>
        </div>
        <button id="trCopy" class="btn btn-primary btn-sm" style="margin-top:10px;" type="button">📋 Copy Redacted</button>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    function run() {
      el('trOut').value = el('trIn').value
        .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[EMAIL REDACTED]')
        .replace(/(\+?\d[\d\s-]{8,}\d)/g, '[NUMBER REDACTED]');
    }
    el('trIn').addEventListener('input', run);
    el('trCopy').addEventListener('click', () => { navigator.clipboard.writeText(el('trOut').value); toast('Copied!'); });
    run();
  }

  // ==================== SOCIAL MEDIA TOOLS ====================
  function mountSocialText(root, { toast }, mode = 'caption') {
    const TITLES = { caption: 'Instagram Caption & Line Break Formatter', hashtag: 'Hashtag Formatter (#CamelCase)', thread: 'X / Threads Splitter (280 chars)', utm: 'UTM Campaign Link Builder', fancy: 'Fancy / Bold / Italic Unicode Text Generator' };
    root.innerHTML = `
      <div class="card">
        <h3>📣 ${TITLES[mode]}</h3>
        ${mode === 'utm'
          ? '<input id="smUrl" type="text" value="https://byzafar.github.io/unmesskit/" placeholder="Base URL" style="margin:8px 0;" /><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px;"><input id="smSrc" placeholder="utm_source" value="linkedin" /><input id="smMed" placeholder="utm_medium" value="social" /><input id="smCmp" placeholder="utm_campaign" value="launch" /></div>'
          : `<textarea id="smIn" class="mono" rows="5" style="margin:8px 0;">${mode === 'hashtag' ? 'productivity, browser tools, excel tips, pdf editor' : 'Build once. Ship fast.\n\nKeep your data 100% private in your browser.'}</textarea>`}
        <textarea id="smOut" class="mono" rows="7" readonly></textarea>
        <button id="smCopy" class="btn btn-primary btn-sm" style="margin-top:10px;" type="button">📋 Copy Output</button>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const toBold = (s) => s.replace(/[A-Za-z]/g, (c) => {
      const code = c.charCodeAt(0);
      return String.fromCodePoint(code >= 97 ? 0x1d41a + (code - 97) : 0x1d400 + (code - 65));
    });
    const toItalic = (s) => s.replace(/[A-Za-z]/g, (c) => {
      const code = c.charCodeAt(0);
      return String.fromCodePoint(code >= 97 ? 0x1d44e + (code - 97) : 0x1d434 + (code - 65));
    });
    function run() {
      if (mode === 'utm') {
        try {
          const u = new URL(el('smUrl').value.trim());
          if (el('smSrc').value) u.searchParams.set('utm_source', el('smSrc').value);
          if (el('smMed').value) u.searchParams.set('utm_medium', el('smMed').value);
          if (el('smCmp').value) u.searchParams.set('utm_campaign', el('smCmp').value);
          el('smOut').value = u.toString();
        } catch { el('smOut').value = 'Enter valid URL'; }
      } else if (mode === 'hashtag') {
        const tags = el('smIn').value.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean).map((s) => '#' + s.split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(''));
        el('smOut').value = [...new Set(tags)].join(' ');
      } else if (mode === 'thread') {
        const words = el('smIn').value.split(/\s+/), chunks = [];
        let cur = '';
        words.forEach((w) => {
          if ((cur + ' ' + w).trim().length > 265) { chunks.push(cur.trim()); cur = w; }
          else cur += ' ' + w;
        });
        if (cur.trim()) chunks.push(cur.trim());
        el('smOut').value = chunks.map((c, i) => `${i + 1}/${chunks.length} ${c}`).join('\n\n---\n\n');
      } else if (mode === 'fancy') {
        const t = el('smIn').value;
        el('smOut').value = `BOLD:\n${toBold(t)}\n\nITALIC:\n${toItalic(t)}\n\nSMALL CAPS:\n${t.toUpperCase()}`;
      } else {
        el('smOut').value = el('smIn').value.replace(/\n\n/g, '\n⠀\n');
      }
    }
    root.querySelectorAll('input, textarea:not([readonly])').forEach((n) => n.addEventListener('input', run));
    el('smCopy').addEventListener('click', () => { navigator.clipboard.writeText(el('smOut').value); toast('Copied!'); });
    run();
  }

  function mountSocialImage(root, { toast, bindDropZone }, presetW = 1080, presetH = 1080, title = 'Social Image Maker') {
    root.innerHTML = `
      <div class="card">
        <h3>🖼️ ${title} (${presetW} × ${presetH})</h3>
        <div id="siDrop" class="drop-zone compact" style="margin:10px 0;" tabindex="0"><input id="siFile" type="file" accept="image/*" hidden /><p class="drop-title" id="siLbl">Drop photo to fit ${presetW}×${presetH}</p></div>
        <canvas id="siCan" width="${presetW}" height="${presetH}" style="max-width:100%;max-height:360px;border:1px solid var(--border);border-radius:8px;display:block;margin-bottom:10px;"></canvas>
        <button id="siDl" class="btn btn-primary" type="button">⬇ Download ${presetW}×${presetH} PNG</button>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const c = el('siCan'), g = c.getContext('2d');
    g.fillStyle = '#4f46e5'; g.fillRect(0, 0, presetW, presetH);
    g.fillStyle = '#ffffff'; g.font = `bold ${Math.round(presetH * 0.07)}px sans-serif`; g.textAlign = 'center';
    g.fillText(`${presetW} × ${presetH}`, presetW / 2, presetH / 2);
    bindDropZone(el('siDrop'), el('siFile'), (fs) => {
      const img = new Image();
      img.onload = () => {
        const sc = Math.max(presetW / img.width, presetH / img.height);
        const w = img.width * sc, h = img.height * sc;
        g.drawImage(img, (presetW - w) / 2, (presetH - h) / 2, w, h);
        el('siLbl').textContent = `✅ ${fs[0].name}`;
      };
      img.src = URL.createObjectURL(fs[0]);
    });
    el('siDl').addEventListener('click', () => c.toBlob((b) => { window.UnmessCore.downloadBlob(b, `social_${presetW}x${presetH}.png`, 'image/png'); toast('Saved!'); }));
  }

  return { mountRandomSec, mountAesText, mountAesFile, mountUrlCleaner, mountKeyPairGen, mountTextRedactor, mountSocialText, mountSocialImage };
})();
