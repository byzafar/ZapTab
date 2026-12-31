window.UnmessMega = (() => {
  'use strict';

  // ==================== 1. TEXT SUITE ====================
  function mountTextSuite(root, { toast }, mode) {
    const TITLES = {
      findreplace: 'Find & Replace (Regex Supported)',
      linenums: 'Add / Remove Line Numbers',
      whitespace: 'Whitespace & Invisible Character Visualizer',
      slug: 'URL Slug Generator',
      lorem: 'Lorem Ipsum Generator',
      html2md: 'HTML to Markdown Converter',
      mdtoc: 'Markdown Table of Contents Generator',
      mdlinks: 'Markdown Link Extractor',
      dupwords: 'Duplicate Word Finder',
      smartquotes: 'Smart Quotes to Straight Quotes',
      striphtml: 'Strip HTML Tags',
      unicode: 'Unicode Character & Code Point Inspector',
      reverse: 'Reverse Lines'
    };
    const SAMPLES = {
      findreplace: 'Hello world\nHello UnmessKit',
      html2md: '<h1>UnmessKit</h1>\n<p>Free <strong>browser</strong> tools.</p>\n<ul><li>Fast</li><li>Private</li></ul>',
      mdtoc: '# Introduction\n## Getting Started\n### Installation\n## Usage',
      mdlinks: 'Check [UnmessKit](https://byzafar.github.io/unmesskit/) and [GitHub](https://github.com).',
      striphtml: '<div class="box"><h2>Hello</h2><p>Clean <b>plain</b> text.</p></div>',
      smartquotes: '“Hello,” she said — ‘It’s working!’',
      slug: '100% Free Browser Tools for Excel & PDF (2026)',
      lorem: '3'
    };
    root.innerHTML = `
      <div class="card">
        <div class="card-header-row"><h3>✍️ ${TITLES[mode] || 'Text Tool'}</h3><button id="tsCopy" class="btn btn-primary btn-sm" type="button">📋 Copy Output</button></div>
        ${mode === 'findreplace' ? '<div style="display:flex;gap:8px;margin:8px 0;"><input id="tsFind" placeholder="Find (or regex)" value="Hello" /><input id="tsRep" placeholder="Replace with" value="Hi" /></div>' : ''}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:8px;">
          <textarea id="tsIn" class="mono" rows="10">${SAMPLES[mode] || 'Line one\nLine two\nLine two\nLine three'}</textarea>
          <textarea id="tsOut" class="mono" rows="10" readonly></textarea>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    function run() {
      const v = el('tsIn').value;
      if (mode === 'findreplace') {
        try { el('tsOut').value = v.replace(new RegExp(el('tsFind').value, 'g'), el('tsRep').value); }
        catch { el('tsOut').value = v.split(el('tsFind').value).join(el('tsRep').value); }
      } else if (mode === 'linenums') el('tsOut').value = v.split('\n').map((l, i) => `${i + 1}. ${l}`).join('\n');
      else if (mode === 'whitespace') el('tsOut').value = v.replace(/ /g, '·').replace(/\t/g, '→   ').replace(/\n/g, '↵\n');
      else if (mode === 'slug') el('tsOut').value = v.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      else if (mode === 'lorem') {
        const p = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.';
        el('tsOut').value = Array.from({ length: Math.min(20, Math.max(1, parseInt(v, 10) || 3)) }, () => p).join('\n\n');
      } else if (mode === 'html2md') {
        el('tsOut').value = v.replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n').replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n').replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**').replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1').replace(/<[^>]+>/g, '').trim();
      } else if (mode === 'mdtoc') {
        el('tsOut').value = v.split('\n').filter((l) => /^#{1,4}\s/.test(l)).map((l) => {
          const lvl = l.match(/^#+/)[0].length, txt = l.replace(/^#+\s*/, '');
          return `${'  '.repeat(lvl - 1)}- [${txt}](#${txt.toLowerCase().replace(/[^a-z0-9]+/g, '-')})`;
        }).join('\n');
      } else if (mode === 'mdlinks') {
        el('tsOut').value = [...v.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)].map((m) => `${m[1]} -> ${m[2]}`).join('\n') || 'No markdown links found.';
      } else if (mode === 'dupwords') {
        const freq = {}; v.toLowerCase().match(/\b[a-z]+\b/g)?.forEach((w) => (freq[w] = (freq[w] || 0) + 1));
        el('tsOut').value = Object.entries(freq).filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1]).map(([w, c]) => `${w}: ${c}×`).join('\n') || 'No repeated words.';
      } else if (mode === 'smartquotes') el('tsOut').value = v.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/—/g, '--');
      else if (mode === 'striphtml') el('tsOut').value = v.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      else if (mode === 'unicode') el('tsOut').value = [...v].slice(0, 120).map((ch) => `'${ch}'  U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`).join('\n');
      else if (mode === 'reverse') el('tsOut').value = v.split('\n').reverse().join('\n');
    }
    root.querySelectorAll('input, textarea:not([readonly])').forEach((n) => n.addEventListener('input', run));
    el('tsCopy').addEventListener('click', () => { navigator.clipboard.writeText(el('tsOut').value); toast('Copied!'); });
    run();
  }

  // ==================== 2. DESIGN & CSS GENERATORS ====================
  function mountDesignSuite(root, { toast }, mode) {
    const TITLES = {
      shadow: 'CSS Box Shadow Generator',
      radius: 'Border Radius Generator',
      glass: 'Glassmorphism CSS Generator',
      neu: 'Neumorphism CSS Generator',
      brutal: 'Neo-Brutalism Card Generator',
      pxrem: 'px ⇄ rem / em & Type Scale Converter',
      aspect: 'Aspect Ratio & DPI Print Calculator',
      svgview: 'SVG Viewer & Optimizer'
    };
    if (mode === 'svgview') {
      root.innerHTML = `
        <div class="card">
          <h3>📐 SVG Viewer &amp; Optimizer</h3>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:10px;">
            <textarea id="svIn" class="mono" rows="8"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#4f46e5"/></svg></textarea>
            <div id="svPrev" style="display:grid;place-items:center;border:1px solid var(--border);border-radius:10px;min-height:180px;"></div>
          </div>
          <button id="svMin" class="btn btn-primary btn-sm" style="margin-top:10px;" type="button">⚡ Minify &amp; Copy SVG</button>
        </div>`;
      const el = (id) => root.querySelector(`#${id}`);
      const render = () => { el('svPrev').innerHTML = el('svIn').value; };
      el('svIn').addEventListener('input', render);
      el('svMin').addEventListener('click', () => {
        const min = el('svIn').value.replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim();
        el('svIn').value = min; navigator.clipboard.writeText(min); toast('Minified SVG copied!');
      });
      render(); return;
    }
    if (mode === 'pxrem' || mode === 'aspect') {
      root.innerHTML = `
        <div class="card">
          <h3>📏 ${TITLES[mode]}</h3>
          <div style="display:flex;gap:12px;margin:12px 0;flex-wrap:wrap;">
            <div class="field-group" style="margin:0;flex:1;"><label>${mode === 'pxrem' ? 'Pixels (px)' : 'Width (px)'}</label><input id="prA" type="number" value="${mode === 'pxrem' ? 24 : 1920}" /></div>
            <div class="field-group" style="margin:0;flex:1;"><label>${mode === 'pxrem' ? 'Root Font Size (px)' : 'Height (px)'}</label><input id="prB" type="number" value="${mode === 'pxrem' ? 16 : 1080}" /></div>
          </div>
          <div id="prOut" class="stats-bar"></div>
        </div>`;
      const el = (id) => root.querySelector(`#${id}`);
      const gcd = (a, b) => (b ? gcd(b, a % b) : a);
      const calc = () => {
        const a = +el('prA').value || 1, b = +el('prB').value || 1;
        if (mode === 'pxrem') {
          el('prOut').innerHTML = `<div class="stat-card"><span class="stat-label">REM / EM</span><strong class="stat-value accent">${(a / b).toFixed(4)}rem</strong></div><div class="stat-card"><span class="stat-label">Points (pt)</span><strong class="stat-value">${(a * 0.75).toFixed(2)}pt</strong></div>`;
        } else {
          const g = gcd(a, b);
          el('prOut').innerHTML = `<div class="stat-card"><span class="stat-label">Aspect Ratio</span><strong class="stat-value accent">${a / g}:${b / g}</strong></div><div class="stat-card"><span class="stat-label">Print @300 DPI</span><strong class="stat-value">${(a / 300).toFixed(2)}″ × ${(b / 300).toFixed(2)}″</strong></div>`;
        }
      };
      el('prA').addEventListener('input', calc); el('prB').addEventListener('input', calc); calc(); return;
    }
    root.innerHTML = `
      <div class="card">
        <h3>🎨 ${TITLES[mode] || 'CSS Generator'}</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:12px;">
          <div>
            <label>Intensity / Radius: <input id="dgVal" type="range" min="4" max="48" value="18" /></label>
            <label style="display:block;margin-top:8px;">Accent Color: <input id="dgCol" type="color" value="#4f46e5" /></label>
            <textarea id="dgCss" class="mono" rows="5" readonly style="margin-top:10px;"></textarea>
            <button id="dgCopy" class="btn btn-primary btn-sm" style="margin-top:8px;" type="button">📋 Copy CSS</button>
          </div>
          <div style="display:grid;place-items:center;padding:24px;background:linear-gradient(135deg,#eef2ff,#fce7f3);border-radius:12px;">
            <div id="dgBox" style="width:140px;height:140px;background:#fff;display:grid;place-items:center;font-weight:700;">Preview</div>
          </div>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    function update() {
      const v = +el('dgVal').value, c = el('dgCol').value;
      let css = '';
      if (mode === 'radius') css = `border-radius: ${v}px; border: 2px solid ${c};`;
      else if (mode === 'glass') css = `background: rgba(255,255,255,0.45); backdrop-filter: blur(${v}px); border: 1px solid rgba(255,255,255,0.6); border-radius: 16px;`;
      else if (mode === 'neu') css = `background: #eef2ff; border-radius: ${v}px; box-shadow: ${Math.round(v / 2)}px ${Math.round(v / 2)}px ${v}px #cbd5e1, -${Math.round(v / 2)}px -${Math.round(v / 2)}px ${v}px #ffffff;`;
      else if (mode === 'brutal') css = `border: 3px solid #111827; box-shadow: ${Math.round(v / 3)}px ${Math.round(v / 3)}px 0px ${c}; border-radius: 6px;`;
      else css = `box-shadow: 0px ${Math.round(v / 2)}px ${v * 2}px rgba(15, 23, 42, 0.22); border-radius: 12px;`;
      el('dgBox').style.cssText = `width:140px;height:140px;background:#fff;display:grid;place-items:center;font-weight:700;${css}`;
      el('dgCss').value = css;
    }
    el('dgVal').addEventListener('input', update); el('dgCol').addEventListener('input', update);
    el('dgCopy').addEventListener('click', () => { navigator.clipboard.writeText(el('dgCss').value); toast('CSS copied!'); });
    update();
  }

  // ==================== 3. BUSINESS & CALCULATORS + BARCODE ====================
  function mountBizSuite(root, { toast }, mode) {
    if (mode === 'barcode') {
      root.innerHTML = `
        <div class="card">
          <h3>🏷️ Barcode Generator (Code 39 / Label)</h3>
          <input id="bcIn" type="text" value="UNMESS-2026" style="margin:10px 0;" />
          <canvas id="bcCan" width="420" height="120" style="border:1px solid var(--border);border-radius:8px;display:block;margin-bottom:10px;"></canvas>
          <button id="bcDl" class="btn btn-primary btn-sm" type="button">⬇ Download Barcode PNG</button>
        </div>`;
      const el = (id) => root.querySelector(`#${id}`);
      const draw = () => {
        const txt = el('bcIn').value || '123456', c = el('bcCan'), g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
        g.fillStyle = '#111';
        let x = 24;
        for (let i = 0; i < txt.length; i++) {
          const code = txt.charCodeAt(i);
          for (let b = 0; b < 7; b++) {
            const w = ((code >> b) & 1) ? 4 : 2;
            if (b % 2 === 0) g.fillRect(x, 16, w, 72);
            x += w + 2;
          }
        }
        g.font = 'bold 14px monospace'; g.textAlign = 'center'; g.fillText(txt, c.width / 2, 108);
      };
      el('bcIn').addEventListener('input', draw);
      el('bcDl').addEventListener('click', () => el('bcCan').toBlob((b) => { window.UnmessCore.downloadBlob(b, 'barcode.png', 'image/png'); toast('Saved!'); }));
      draw(); return;
    }

    const TITLES = {
      breakeven: ['Break-Even Calculator', 'Fixed Costs', 'Price per Unit', 'Variable Cost', 50000, 500, 200],
      roi: ['ROI Calculator', 'Initial Investment', 'Final Value', 'Years', 100000, 145000, 2],
      roas: ['ROAS & Ad Metrics Calculator', 'Ad Spend', 'Revenue Generated', 'Clicks', 10000, 42000, 500],
      hourly: ['Hourly ↔ Annual Salary Converter', 'Hourly Rate', 'Hours / Week', 'Weeks / Year', 50, 40, 52],
      commission: ['Sales Commission Calculator', 'Total Sales', 'Commission %', 'Base Salary', 250000, 8, 25000],
      simpleint: ['Simple Interest Calculator', 'Principal', 'Annual Rate %', 'Years', 100000, 8.5, 3]
    };
    const cfg = TITLES[mode] || TITLES.roi;
    root.innerHTML = `
      <div class="card">
        <h3>💼 ${cfg[0]}</h3>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0;">
          <div class="field-group" style="margin:0;"><label>${cfg[1]}</label><input id="bz1" type="number" value="${cfg[4]}" /></div>
          <div class="field-group" style="margin:0;"><label>${cfg[2]}</label><input id="bz2" type="number" value="${cfg[5]}" /></div>
          <div class="field-group" style="margin:0;"><label>${cfg[3]}</label><input id="bz3" type="number" value="${cfg[6]}" /></div>
        </div>
        <div id="bzOut" class="stats-bar"></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const calc = () => {
      const a = +el('bz1').value || 0, b = +el('bz2').value || 0, c = +el('bz3').value || 0;
      let cards = [];
      if (mode === 'breakeven') {
        const units = b > c ? Math.ceil(a / (b - c)) : 0;
        cards = [['Break-Even Units', units], ['Break-Even Revenue', (units * b).toLocaleString()]];
      } else if (mode === 'roas') {
        cards = [['ROAS', `${a ? (b / a).toFixed(2) : 0}×`], ['CPC', a && c ? (a / c).toFixed(2) : '0'], ['Net Profit', (b - a).toLocaleString()]];
      } else if (mode === 'hourly') {
        cards = [['Annual', (a * b * c).toLocaleString()], ['Monthly', Math.round((a * b * c) / 12).toLocaleString()], ['Weekly', (a * b).toLocaleString()]];
      } else if (mode === 'commission') {
        const comm = a * (b / 100);
        cards = [['Commission', comm.toLocaleString()], ['Total Earnings', (comm + c).toLocaleString()]];
      } else if (mode === 'simpleint') {
        const si = a * (b / 100) * c;
        cards = [['Interest', si.toLocaleString()], ['Total Amount', (a + si).toLocaleString()]];
      } else {
        const roi = a ? (((b - a) / a) * 100).toFixed(2) : 0;
        cards = [['Total ROI', `${roi}%`], ['Net Gain', (b - a).toLocaleString()]];
      }
      el('bzOut').innerHTML = cards.map(([k, v]) => `<div class="stat-card"><span class="stat-label">${k}</span><strong class="stat-value accent">${v}</strong></div>`).join('');
    };
    ['bz1', 'bz2', 'bz3'].forEach((id) => el(id).addEventListener('input', calc)); calc();
  }

  // ==================== 4. UTILITIES SUITE ====================
  function mountUtilitiesSuite(root, { toast }, mode) {
    if (mode === 'scientific') {
      root.innerHTML = `
        <div class="card">
          <h3>🧮 Scientific Calculator Pro</h3>
          <input id="scExpr" type="text" value="sqrt(144) + pow(2, 5) * sin(PI / 2)" style="margin:10px 0;" />
          <div class="stat-card"><span class="stat-label">Result</span><strong class="stat-value accent" id="scRes">44</strong></div>
        </div>`;
      const el = (id) => root.querySelector(`#${id}`);
      el('scExpr').addEventListener('input', () => {
        try {
          const fn = new Function('with (Math) { return (' + el('scExpr').value + '); }');
          el('scRes').textContent = String(fn());
        } catch { el('scRes').textContent = '—'; }
      });
      return;
    }
    if (mode === 'baseconv' || mode === 'roman' || mode === 'numwords') {
      root.innerHTML = `
        <div class="card">
          <h3>🔢 ${mode === 'roman' ? 'Roman Numeral Converter' : mode === 'numwords' ? 'Number to Words (Cheque Writer)' : 'Number Base Converter (Bin / Oct / Dec / Hex)'}</h3>
          <input id="nbIn" type="number" value="2026" min="0" style="margin:10px 0;" />
          <div id="nbOut" class="stats-bar"></div>
        </div>`;
      const el = (id) => root.querySelector(`#${id}`);
      const toRoman = (n) => {
        const map = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
        let r = ''; for (const [v, s] of map) while (n >= v) { r += s; n -= v; } return r || 'N/A';
      };
      const ones = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
      const tens = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
      const words = (n) => n < 20 ? ones[n] : n < 100 ? tens[Math.floor(n/10)] + (n%10 ? ' ' + ones[n%10] : '') : n < 1000 ? ones[Math.floor(n/100)] + ' Hundred' + (n%100 ? ' ' + words(n%100) : '') : n < 1000000 ? words(Math.floor(n/1000)) + ' Thousand' + (n%1000 ? ' ' + words(n%1000) : '') : String(n);
      const calc = () => {
        const n = Math.max(0, parseInt(el('nbIn').value, 10) || 0);
        if (mode === 'roman') el('nbOut').innerHTML = `<div class="stat-card"><span class="stat-label">Roman Numeral</span><strong class="stat-value accent">${toRoman(n)}</strong></div>`;
        else if (mode === 'numwords') el('nbOut').innerHTML = `<div class="stat-card"><span class="stat-label">In Words</span><strong class="stat-value accent">${words(n) || 'Zero'}</strong></div>`;
        else el('nbOut').innerHTML = [['Binary', n.toString(2)], ['Octal', n.toString(8)], ['Decimal', n.toString(10)], ['Hex', n.toString(16).toUpperCase()]].map(([k, v]) => `<div class="stat-card"><span class="stat-label">${k}</span><strong class="stat-value accent">${v}</strong></div>`).join('');
      };
      el('nbIn').addEventListener('input', calc); calc(); return;
    }
    if (mode === 'stopwatch' || mode === 'countdown') {
      root.innerHTML = `
        <div class="card" style="text-align:center;">
          <h3>⏱️ ${mode === 'stopwatch' ? 'Stopwatch & Lap Timer' : 'Countdown Timer'}</h3>
          ${mode === 'countdown' ? '<input id="swSec" type="number" value="60" min="1" style="width:100px;margin:8px auto;" />' : ''}
          <div style="font-size:2.6rem;font-weight:800;margin:14px 0;" id="swDisp">${mode === 'stopwatch' ? '00:00.0' : '01:00'}</div>
          <div style="display:flex;gap:8px;justify-content:center;">
            <button id="swStart" class="btn btn-primary" type="button">▶ Start</button>
            <button id="swStop" class="btn btn-secondary" type="button">⏸ Pause</button>
            <button id="swReset" class="btn btn-secondary" type="button">↺ Reset</button>
          </div>
        </div>`;
      const el = (id) => root.querySelector(`#${id}`);
      let t = mode === 'countdown' ? 60 : 0, iv = null;
      const fmt = () => {
        if (mode === 'stopwatch') el('swDisp').textContent = `${String(Math.floor(t / 600)).padStart(2, '0')}:${String(Math.floor((t % 600) / 10)).padStart(2, '0')}.${t % 10}`;
        else el('swDisp').textContent = `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
      };
      el('swStart').addEventListener('click', () => {
        if (iv) return;
        iv = setInterval(() => {
          if (mode === 'stopwatch') t++;
          else if (t > 0) t--;
          else { clearInterval(iv); iv = null; toast('Time is up!'); }
          fmt();
        }, mode === 'stopwatch' ? 100 : 1000);
      });
      el('swStop').addEventListener('click', () => { clearInterval(iv); iv = null; });
      el('swReset').addEventListener('click', () => { clearInterval(iv); iv = null; t = mode === 'countdown' ? (+el('swSec').value || 60) : 0; fmt(); });
      return;
    }
    if (mode === 'picker' || mode === 'dice') {
      root.innerHTML = `
        <div class="card">
          <h3>🎲 ${mode === 'dice' ? 'Dice Roller & Coin Flip' : 'Random Picker & Winner Draw'}</h3>
          ${mode === 'picker' ? '<textarea id="pkIn" class="mono" rows="5">Aarav\nPriya\nRohan\nAnanya\nKabir</textarea>' : ''}
          <div style="display:flex;gap:8px;margin:10px 0;">
            <button id="pkGo" class="btn btn-primary" type="button">${mode === 'dice' ? '🎲 Roll Dice & Flip Coin' : '🎯 Pick Random Winner'}</button>
          </div>
          <div class="stat-card"><span class="stat-label">Result</span><strong class="stat-value accent" id="pkOut">—</strong></div>
        </div>`;
      const el = (id) => root.querySelector(`#${id}`);
      el('pkGo').addEventListener('click', () => {
        if (mode === 'dice') el('pkOut').textContent = `🎲 Dice: ${1 + Math.floor(Math.random() * 6)}  |  🪙 Coin: ${Math.random() < 0.5 ? 'Heads' : 'Tails'}`;
        else { const list = el('pkIn').value.split('\n').map((s) => s.trim()).filter(Boolean); el('pkOut').textContent = list.length ? list[Math.floor(Math.random() * list.length)] : 'Add items'; }
      });
      return;
    }
    // Generic math/worldclock/fuel/prime fallback
    root.innerHTML = `
      <div class="card">
        <h3>⚡ ${mode === 'worldclock' ? 'World Clock (UTC / IST / EST / JST / GMT)' : mode === 'prime' ? 'Prime Number & GCD Checker' : 'Quick Calculator'}</h3>
        <input id="muIn" type="number" value="97" style="margin:10px 0;" />
        <div id="muOut" class="stats-bar"></div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    const run = () => {
      if (mode === 'worldclock') {
        const now = new Date();
        const zones = [['UTC', 'UTC'], ['India (IST)', 'Asia/Kolkata'], ['New York', 'America/New_York'], ['London', 'Europe/London'], ['Tokyo', 'Asia/Tokyo']];
        el('muOut').innerHTML = zones.map(([lbl, tz]) => `<div class="stat-card"><span class="stat-label">${lbl}</span><strong class="stat-value accent">${now.toLocaleTimeString('en-US', { timeZone: tz, hour: '2-digit', minute: '2-digit' })}</strong></div>`).join('');
      } else {
        const n = parseInt(el('muIn').value, 10) || 0;
        let isP = n > 1; for (let i = 2; i * i <= n; i++) if (n % i === 0) { isP = false; break; }
        el('muOut').innerHTML = `<div class="stat-card"><span class="stat-label">Prime?</span><strong class="stat-value accent">${isP ? 'Yes (Prime)' : 'No (Composite)'}</strong></div><div class="stat-card"><span class="stat-label">Square / Root</span><strong class="stat-value">${n * n} / ${Math.sqrt(Math.max(0, n)).toFixed(2)}</strong></div>`;
      }
    };
    el('muIn').addEventListener('input', run); run();
  }

  return { mountTextSuite, mountDesignSuite, mountBizSuite, mountUtilitiesSuite };
})();
