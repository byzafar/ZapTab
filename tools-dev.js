window.UnmessDev = (() => {
  'use strict';

  // 1. Base64 Encoder / Decoder
  function mountBase64(root, { toast }) {
    root.innerHTML = `
      <div class="row-2">
        <div class="card"><h3>Plain Text</h3><textarea id="b64Plain" class="mono" rows="10" placeholder="Enter text to encode..."></textarea><button id="b64Enc" class="btn btn-primary btn-sm" style="margin-top:8px;" type="button">Encode →</button></div>
        <div class="card"><h3>Base64 Output</h3><textarea id="b64Out" class="mono" rows="10" placeholder="Paste Base64 to decode..."></textarea><div style="display:flex;gap:8px;margin-top:8px;"><button id="b64Dec" class="btn btn-secondary btn-sm" type="button">← Decode</button><button id="b64Copy" class="btn btn-secondary btn-sm" type="button">📋 Copy</button></div></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    el('b64Enc').addEventListener('click', () => {
      try { el('b64Out').value = btoa(unescape(encodeURIComponent(el('b64Plain').value))); toast('Encoded!'); } catch (e) { toast(e.message); }
    });
    el('b64Dec').addEventListener('click', () => {
      try { el('b64Plain').value = decodeURIComponent(escape(atob(el('b64Out').value.trim()))); toast('Decoded!'); } catch { toast('Invalid Base64 string.'); }
    });
    el('b64Copy').addEventListener('click', async () => { await navigator.clipboard.writeText(el('b64Out').value); toast('Copied!'); });
  }

  // 2. URL Encoder / Decoder
  function mountUrlEnc(root, { toast }) {
    root.innerHTML = `
      <div class="row-2">
        <div class="card"><h3>Decoded URL / Text</h3><textarea id="uPlain" class="mono" rows="9" placeholder="https://example.com/?q=hello world&a=1"></textarea><button id="uEnc" class="btn btn-primary btn-sm" style="margin-top:8px;" type="button">Encode →</button></div>
        <div class="card"><h3>URL-Encoded</h3><textarea id="uOut" class="mono" rows="9"></textarea><div style="display:flex;gap:8px;margin-top:8px;"><button id="uDec" class="btn btn-secondary btn-sm" type="button">← Decode</button><button id="uCopy" class="btn btn-secondary btn-sm" type="button">📋 Copy</button></div></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    el('uEnc').addEventListener('click', () => { el('uOut').value = encodeURIComponent(el('uPlain').value); });
    el('uDec').addEventListener('click', () => { try { el('uPlain').value = decodeURIComponent(el('uOut').value); } catch { toast('Invalid encoded URL.'); } });
    el('uCopy').addEventListener('click', async () => { await navigator.clipboard.writeText(el('uOut').value); toast('Copied!'); });
  }

  // 3. JWT Decoder
  function mountJwt(root, { toast }) {
    root.innerHTML = `
      <div class="card" style="margin-bottom:14px;">
        <h3>Paste JWT Token (Decoded Locally — Never Sent Anywhere)</h3>
        <textarea id="jwtIn" class="mono" rows="4" placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."></textarea>
      </div>
      <div class="row-2">
        <div class="card"><h3>Header</h3><textarea id="jwtH" class="mono" rows="8" readonly></textarea></div>
        <div class="card"><h3>Payload</h3><textarea id="jwtP" class="mono" rows="8" readonly></textarea></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const dec = (s) => JSON.stringify(JSON.parse(atob(s.replace(/-/g, '+').replace(/_/g, '/'))), null, 2);
    el('jwtIn').addEventListener('input', () => {
      const parts = el('jwtIn').value.trim().split('.');
      if (parts.length < 2) { el('jwtH').value = ''; el('jwtP').value = ''; return; }
      try { el('jwtH').value = dec(parts[0]); el('jwtP').value = dec(parts[1]); } catch { toast('Invalid JWT format.'); }
    });
  }

  // 4. Regex Tester
  function mountRegex(root) {
    root.innerHTML = `
      <div class="card">
        <div class="row-2" style="margin-bottom:10px;">
          <div class="field-group" style="margin-top:0;"><label>Pattern</label><input id="rxP" type="text" value="\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Z|a-z]{2,}\\b" /></div>
          <div class="field-group" style="margin-top:0;"><label>Flags</label><input id="rxF" type="text" value="g" /></div>
        </div>
        <div class="field-group"><label>Test String</label><textarea id="rxT" class="mono" rows="6">Contact team@unmesskit.com or support@example.org for help.</textarea></div>
        <div class="field-group"><label id="rxCount">Matches</label><textarea id="rxOut" class="mono" rows="5" readonly></textarea></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const run = () => {
      try {
        const rx = new RegExp(el('rxP').value, el('rxF').value);
        const matches = [...el('rxT').value.matchAll(new RegExp(rx.source, rx.flags.includes('g') ? rx.flags : rx.flags + 'g'))].map((m) => m[0]);
        el('rxCount').textContent = `${matches.length} Match(es)`;
        el('rxOut').value = matches.join('\n');
      } catch (e) {
        el('rxCount').textContent = `Regex Error: ${e.message}`;
        el('rxOut').value = '';
      }
    };
    ['rxP', 'rxF', 'rxT'].forEach((id) => el(id).addEventListener('input', run));
    run();
  }

  // 5. Bulk UUID v4 Generator
  function mountUuid(root, { toast }) {
    root.innerHTML = `
      <div class="card">
        <div class="preview-toolbar" style="margin-bottom:12px;">
          <div style="display:flex;gap:8px;align-items:center;">
            <label style="font-size:0.82rem;color:var(--muted);">Count:</label>
            <input id="uuN" type="number" value="10" min="1" max="500" style="width:90px;" />
            <button id="uuGen" class="btn btn-primary btn-sm" type="button">Generate UUIDs</button>
          </div>
          <button id="uuCopy" class="btn btn-secondary btn-sm" type="button">📋 Copy All</button>
        </div>
        <textarea id="uuOut" class="mono" rows="12" readonly></textarea>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const gen = () => {
      const n = Math.min(500, Math.max(1, +el('uuN').value || 10));
      const out = Array.from({ length: n }, () => crypto.randomUUID());
      el('uuOut').value = out.join('\n');
    };
    el('uuGen').addEventListener('click', gen);
    el('uuCopy').addEventListener('click', async () => { await navigator.clipboard.writeText(el('uuOut').value); toast('Copied UUIDs!'); });
    gen();
  }

  // 6. Unix Timestamp Converter
  function mountTimestamp(root, { toast }) {
    root.innerHTML = `
      <div class="row-2">
        <div class="card">
          <h3>Unix Timestamp → Date</h3>
          <div class="field-group" style="margin-top:0;"><label>Unix Seconds or Milliseconds</label><input id="tsIn" type="number" /></div>
          <button id="tsNow" class="btn btn-secondary btn-sm" style="margin-top:10px;" type="button">Use Current Time</button>
          <div id="tsRes" class="mono" style="margin-top:12px;font-size:0.82rem;color:var(--accent-text);"></div>
        </div>
        <div class="card">
          <h3>Date / Time → Unix</h3>
          <div class="field-group" style="margin-top:0;"><label>ISO / Readable Date</label><input id="dtIn" type="text" placeholder="2026-12-31 12:00:00" /></div>
          <button id="dtConv" class="btn btn-primary btn-sm" style="margin-top:10px;" type="button">Convert</button>
          <div id="dtRes" class="mono" style="margin-top:12px;font-size:0.82rem;color:var(--accent-text);"></div>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const fromTs = () => {
      let v = Number(el('tsIn').value);
      if (!v) return;
      if (v < 1e12) v *= 1000;
      const d = new Date(v);
      el('tsRes').innerHTML = `Local: ${d.toLocaleString()}<br/>UTC: ${d.toUTCString()}<br/>ISO: ${d.toISOString()}`;
    };
    el('tsIn').addEventListener('input', fromTs);
    el('tsNow').addEventListener('click', () => { el('tsIn').value = Math.floor(Date.now() / 1000); fromTs(); });
    el('dtConv').addEventListener('click', () => {
      const d = new Date(el('dtIn').value);
      if (Number.isNaN(d.getTime())) return toast('Invalid date format.');
      el('dtRes').innerHTML = `Seconds: ${Math.floor(d.getTime() / 1000)}<br/>Milliseconds: ${d.getTime()}`;
    });
    el('tsNow').click();
  }

  return { mountBase64, mountUrlEnc, mountJwt, mountRegex, mountUuid, mountTimestamp };
})();
