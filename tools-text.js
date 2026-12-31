window.UnmessText = (() => {
  'use strict';

  // 1. Word, Character & Social Limits Counter
  function mountWordCounter(root, { toast }) {
    root.innerHTML = `
      <div class="stats-bar" style="margin-bottom:14px;">
        <div class="stat-card"><span class="stat-label">Words</span><strong class="stat-value accent" id="wcW">0</strong></div>
        <div class="stat-card"><span class="stat-label">Characters</span><strong class="stat-value" id="wcC">0</strong></div>
        <div class="stat-card"><span class="stat-label">No Spaces</span><strong class="stat-value" id="wcNS">0</strong></div>
        <div class="stat-card"><span class="stat-label">Read Time</span><strong class="stat-value" id="wcRT">0s</strong></div>
      </div>
      <div class="card">
        <div class="preview-toolbar" style="margin-bottom:10px;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:0.78rem;color:var(--muted);">
            <span>X Post: <strong id="wcX">0/280</strong></span>
            <span>LinkedIn: <strong id="wcLi">0/3000</strong></span>
            <span>Meta Desc: <strong id="wcSeo">0/160</strong></span>
          </div>
          <div style="display:flex;gap:6px;">
            <button id="wcCopy" class="btn btn-secondary btn-sm" type="button">📋 Copy</button>
            <button id="wcClear" class="btn btn-secondary btn-sm" type="button">Clear</button>
          </div>
        </div>
        <textarea id="wcIn" rows="12" placeholder="Start typing or paste your article, post, or essay..."></textarea>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const update = () => {
      const t = el('wcIn').value;
      const words = t.trim() ? t.trim().split(/\s+/).length : 0;
      const chars = t.length;
      const ns = t.replace(/\s/g, '').length;
      const secs = Math.ceil((words / 220) * 60);
      el('wcW').textContent = String(words);
      el('wcC').textContent = String(chars);
      el('wcNS').textContent = String(ns);
      el('wcRT').textContent = secs >= 60 ? `${Math.floor(secs / 60)}m ${secs % 60}s` : `${secs}s`;
      el('wcX').textContent = `${chars}/280`;
      el('wcLi').textContent = `${chars}/3000`;
      el('wcSeo').textContent = `${chars}/160`;
    };
    el('wcIn').addEventListener('input', update);
    el('wcCopy').addEventListener('click', async () => { await navigator.clipboard.writeText(el('wcIn').value); toast('Copied text!'); });
    el('wcClear').addEventListener('click', () => { el('wcIn').value = ''; update(); });
  }

  // 2. Case Converter
  function mountCaseConv(root, { toast }) {
    root.innerHTML = `
      <div class="card">
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
          <button class="btn btn-secondary btn-sm" data-m="upper" type="button">UPPERCASE</button>
          <button class="btn btn-secondary btn-sm" data-m="lower" type="button">lowercase</button>
          <button class="btn btn-secondary btn-sm" data-m="title" type="button">Title Case</button>
          <button class="btn btn-secondary btn-sm" data-m="sentence" type="button">Sentence case</button>
          <button class="btn btn-secondary btn-sm" data-m="camel" type="button">camelCase</button>
          <button class="btn btn-secondary btn-sm" data-m="snake" type="button">snake_case</button>
          <button class="btn btn-secondary btn-sm" data-m="kebab" type="button">kebab-case</button>
          <button id="ccCopy" class="btn btn-primary btn-sm" type="button" style="margin-left:auto;">📋 Copy</button>
        </div>
        <textarea id="ccIn" rows="12" placeholder="Paste any text to convert its casing..."></textarea>
      </div>`;
    const ta = root.querySelector('#ccIn');
    root.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => {
      const v = ta.value;
      const m = b.dataset.m;
      if (m === 'upper') ta.value = v.toUpperCase();
      else if (m === 'lower') ta.value = v.toLowerCase();
      else if (m === 'title') ta.value = v.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
      else if (m === 'sentence') ta.value = v.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
      else if (m === 'camel') ta.value = v.toLowerCase().replace(/[^a-zA-Z0-9]+(.)/g, (_, c) => c.toUpperCase());
      else if (m === 'snake') ta.value = v.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
      else if (m === 'kebab') ta.value = v.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      toast(`Converted to ${b.textContent}`);
    }));
    root.querySelector('#ccCopy').addEventListener('click', async () => { await navigator.clipboard.writeText(ta.value); toast('Copied!'); });
  }

  // 3. Clean, Dedupe & Sort Lines
  function mountLineTools(root, { toast }) {
    root.innerHTML = `
      <div class="card">
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
          <button id="ltDedup" class="btn btn-primary btn-sm" type="button">Remove Duplicate Lines</button>
          <button id="ltBlank" class="btn btn-secondary btn-sm" type="button">Remove Empty Lines</button>
          <button id="ltSortAz" class="btn btn-secondary btn-sm" type="button">Sort A → Z</button>
          <button id="ltSortZa" class="btn btn-secondary btn-sm" type="button">Sort Z → A</button>
          <button id="ltTrim" class="btn btn-secondary btn-sm" type="button">Trim Spaces</button>
          <button id="ltCopy" class="btn btn-secondary btn-sm" type="button" style="margin-left:auto;">📋 Copy</button>
        </div>
        <textarea id="ltIn" class="mono" rows="13" placeholder="Paste a list (one item per line)..."></textarea>
      </div>`;
    const ta = root.querySelector('#ltIn');
    const lines = () => ta.value.split(/\r?\n/);
    root.querySelector('#ltDedup').addEventListener('click', () => {
      const seen = new Set();
      const out = lines().filter((l) => { const k = l.trim(); if (seen.has(k)) return false; seen.add(k); return true; });
      ta.value = out.join('\n');
      toast('Duplicate lines removed!');
    });
    root.querySelector('#ltBlank').addEventListener('click', () => { ta.value = lines().filter((l) => l.trim() !== '').join('\n'); toast('Empty lines removed!'); });
    root.querySelector('#ltSortAz').addEventListener('click', () => { ta.value = lines().sort((a, b) => a.localeCompare(b)).join('\n'); toast('Sorted A → Z'); });
    root.querySelector('#ltSortZa').addEventListener('click', () => { ta.value = lines().sort((a, b) => b.localeCompare(a)).join('\n'); toast('Sorted Z → A'); });
    root.querySelector('#ltTrim').addEventListener('click', () => { ta.value = lines().map((l) => l.replace(/\s+/g, ' ').trim()).join('\n'); toast('Trimmed spaces!'); });
    root.querySelector('#ltCopy').addEventListener('click', async () => { await navigator.clipboard.writeText(ta.value); toast('Copied!'); });
  }

  // 4. Text Diff Checker
  function mountTextDiff(root) {
    root.innerHTML = `
      <div class="row-2" style="margin-bottom:14px;">
        <div class="card"><h3>Original Text</h3><textarea id="tdA" class="mono" rows="8" placeholder="Paste original text..."></textarea></div>
        <div class="card"><h3>Modified Text</h3><textarea id="tdB" class="mono" rows="8" placeholder="Paste updated text..."></textarea></div>
      </div>
      <div class="card">
        <div class="preview-toolbar" style="margin-bottom:10px;">
          <strong>Line-by-Line Comparison</strong>
          <button id="tdRun" class="btn btn-primary btn-sm" type="button">Compare Texts</button>
        </div>
        <div id="tdOut" class="mono" style="font-size:0.8rem;white-space:pre-wrap;max-height:360px;overflow:auto;"></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    el('tdRun').addEventListener('click', () => {
      const a = el('tdA').value.split(/\r?\n/);
      const b = el('tdB').value.split(/\r?\n/);
      const max = Math.max(a.length, b.length);
      const html = [];
      for (let i = 0; i < max; i++) {
        const la = a[i] ?? '';
        const lb = b[i] ?? '';
        const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
        if (la === lb) html.push(`<div style="padding:2px 6px;color:var(--muted);">  ${esc(la)}</div>`);
        else {
          if (la !== '') html.push(`<div style="padding:2px 6px;background:var(--danger-bg);color:var(--danger-text);">- ${esc(la)}</div>`);
          if (lb !== '') html.push(`<div style="padding:2px 6px;background:var(--ok-bg);color:var(--ok-text);">+ ${esc(lb)}</div>`);
        }
      }
      el('tdOut').innerHTML = html.join('');
    });
  }

  // 5. Extract Emails & URLs
  function mountExtractor(root, { toast }) {
    root.innerHTML = `
      <div class="row-2">
        <div class="card">
          <h3>Paste Messy Text</h3>
          <textarea id="exIn" rows="12" placeholder="Paste any emails, web pages, notes, or logs..."></textarea>
          <div style="display:flex;gap:8px;margin-top:10px;">
            <button id="exEmail" class="btn btn-primary btn-sm" type="button">Extract Emails</button>
            <button id="exUrl" class="btn btn-secondary btn-sm" type="button">Extract URLs</button>
            <button id="exPhone" class="btn btn-secondary btn-sm" type="button">Extract Numbers</button>
          </div>
        </div>
        <div class="card">
          <div class="card-header-row"><h3 id="exTitle">Extracted Results</h3><button id="exCopy" class="btn btn-secondary btn-sm" type="button">📋 Copy</button></div>
          <textarea id="exOut" class="mono" rows="12" readonly></textarea>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const run = (rx, label) => {
      const m = el('exIn').value.match(rx) || [];
      const uniq = [...new Set(m)];
      el('exOut').value = uniq.join('\n');
      el('exTitle').textContent = `${uniq.length} Unique ${label}`;
      toast(`Found ${uniq.length} unique ${label.toLowerCase()}.`);
    };
    el('exEmail').addEventListener('click', () => run(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, 'Emails'));
    el('exUrl').addEventListener('click', () => run(/https?:\/\/[^\s"'<>)]+/g, 'URLs'));
    el('exPhone').addEventListener('click', () => run(/(?:\+?\d[\d\s\-()]{7,}\d)/g, 'Phone Numbers'));
    el('exCopy').addEventListener('click', async () => { await navigator.clipboard.writeText(el('exOut').value); toast('Copied!'); });
  }

  // 6. Markdown Live Previewer
  function mountMarkdown(root, { toast }) {
    root.innerHTML = `
      <div class="row-2">
        <div class="card">
          <div class="card-header-row"><h3>Markdown Input</h3><button id="mdSample" class="btn btn-secondary btn-sm" type="button">Sample</button></div>
          <textarea id="mdIn" class="mono" rows="14" placeholder="# Hello World\n\nWrite **bold**, *italic*, or ` + '`code`' + `..."></textarea>
        </div>
        <div class="card">
          <div class="card-header-row"><h3>Live Preview</h3><button id="mdCopyHtml" class="btn btn-primary btn-sm" type="button">📋 Copy HTML</button></div>
          <div id="mdOut" style="min-height:280px;font-size:0.9rem;overflow:auto;"></div>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const render = () => {
      const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
      let h = esc(el('mdIn').value)
        .replace(/^### (.*)$/gm, '<h3>$1</h3>')
        .replace(/^## (.*)$/gm, '<h2>$1</h2>')
        .replace(/^# (.*)$/gm, '<h1>$1</h1>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/`([^`]+)`/g, '<code style="background:var(--surface-subtle);padding:2px 5px;border-radius:4px;">$1</code>')
        .replace(/^- (.*)$/gm, '• $1<br/>')
        .replace(/\n/g, '<br/>');
      el('mdOut').innerHTML = h;
    };
    el('mdIn').addEventListener('input', render);
    el('mdSample').addEventListener('click', () => {
      el('mdIn').value = '# UnmessKit Notes\n\n## Quick Checklist\n- **Zero uploads** in browser\n- *Fast* live preview\n- Clean `HTML` export';
      render();
    });
    el('mdCopyHtml').addEventListener('click', async () => { await navigator.clipboard.writeText(el('mdOut').innerHTML); toast('Copied HTML!'); });
  }

  return { mountWordCounter, mountCaseConv, mountLineTools, mountTextDiff, mountExtractor, mountMarkdown };
})();
