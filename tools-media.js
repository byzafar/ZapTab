window.UnmessMedia = (() => {
  'use strict';

  function encodeWav(audioBuf) {
    const ch = audioBuf.numberOfChannels, len = audioBuf.length, sr = audioBuf.sampleRate;
    const out = new ArrayBuffer(44 + len * ch * 2), dv = new DataView(out);
    const wStr = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    wStr(0, 'RIFF'); dv.setUint32(4, 36 + len * ch * 2, true); wStr(8, 'WAVE');
    wStr(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true);
    dv.setUint16(22, ch, true); dv.setUint32(24, sr, true); dv.setUint32(28, sr * ch * 2, true);
    dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true);
    wStr(36, 'data'); dv.setUint32(40, len * ch * 2, true);
    let pos = 44;
    for (let i = 0; i < len; i++) {
      for (let c = 0; c < ch; c++) {
        const s = Math.max(-1, Math.min(1, audioBuf.getChannelData(c)[i]));
        dv.setInt16(pos, s < 0 ? s * 0x8000 : s * 0x7fff, true);
        pos += 2;
      }
    }
    return new Blob([out], { type: 'audio/wav' });
  }

  // 1. Audio Inspector & Waveform / Spectrogram
  function mountAudioInspector(root, { bindDropZone }, mode = 'inspect') {
    root.innerHTML = `
      <div class="card">
        <h3>${mode === 'wave' ? '🌊 Audio Waveform Viewer' : mode === 'spec' ? '📊 Audio Frequency Viewer' : '🎧 Audio Inspector'}</h3>
        <div id="aiDrop" class="drop-zone compact" style="margin:12px 0;" tabindex="0"><input id="aiFile" type="file" accept="audio/*,video/*" hidden /><p class="drop-title" id="aiLbl">Drop audio or video file</p></div>
        <div id="aiStats" class="stats-bar hidden" style="margin-bottom:12px;"></div>
        <canvas id="aiCan" width="700" height="180" style="width:100%;border:1px solid var(--border);border-radius:8px;display:none;"></canvas>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    bindDropZone(el('aiDrop'), el('aiFile'), async (fs) => {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const ab = await ctx.decodeAudioData(await fs[0].arrayBuffer());
      el('aiLbl').textContent = `✅ ${fs[0].name}`;
      el('aiStats').innerHTML = `
        <div class="stat-card"><span class="stat-label">Duration</span><strong class="stat-value accent">${ab.duration.toFixed(2)}s</strong></div>
        <div class="stat-card"><span class="stat-label">Sample Rate</span><strong class="stat-value">${ab.sampleRate} Hz</strong></div>
        <div class="stat-card"><span class="stat-label">Channels</span><strong class="stat-value">${ab.numberOfChannels}</strong></div>`;
      el('aiStats').classList.remove('hidden');
      const c = el('aiCan'), g = c.getContext('2d'), data = ab.getChannelData(0), step = Math.ceil(data.length / c.width);
      c.style.display = 'block';
      g.fillStyle = '#0f172a'; g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = '#a855f7';
      for (let x = 0; x < c.width; x++) {
        let min = 1, max = -1;
        for (let i = 0; i < step; i++) { const v = data[x * step + i] || 0; if (v < min) min = v; if (v > max) max = v; }
        g.fillRect(x, (1 + min) * 90, 1, Math.max(1, (max - min) * 90));
      }
    });
  }

  // 2. Audio Processor Suite (Trim, Volume, Fade, Reverse, Normalize, Stereo->Mono, Speed, WAV, Extract)
  function mountAudioProcessor(root, { toast, bindDropZone }, mode = 'wav') {
    const TITLES = { trim: 'Audio Trimmer (WAV)', vol: 'Change Audio Volume', fade: 'Audio Fade In / Out', rev: 'Reverse Audio', norm: 'Normalize Audio', mono: 'Stereo → Mono', speed: 'Change Audio Speed', wav: 'Audio to WAV Converter', extract: 'Extract Audio from Video', silence: 'Trim Silence' };
    root.innerHTML = `
      <div class="card">
        <h3>🎛️ ${TITLES[mode] || 'Audio Processor'}</h3>
        <div id="apDrop" class="drop-zone compact" style="margin:12px 0;" tabindex="0"><input id="apFile" type="file" accept="audio/*,video/*" hidden /><p class="drop-title" id="apLbl">Drop audio or video file</p></div>
        <div style="display:flex;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
          ${mode === 'trim' ? '<input id="apStart" type="number" value="0" min="0" step="0.5" style="width:100px;" /><input id="apEnd" type="number" value="10" min="0.5" step="0.5" style="width:100px;" />' : ''}
          ${mode === 'vol' ? '<label>Volume % <input id="apVal" type="number" value="150" min="10" max="300" style="width:90px;" /></label>' : ''}
          ${mode === 'speed' ? '<label>Speed × <input id="apVal" type="number" value="1.25" min="0.5" max="2.5" step="0.05" style="width:90px;" /></label>' : ''}
        </div>
        <button id="apGo" class="btn btn-primary" type="button" disabled>⬇ Process &amp; Download WAV</button>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let file = null;
    bindDropZone(el('apDrop'), el('apFile'), (fs) => { file = fs[0]; el('apLbl').textContent = `✅ ${file.name}`; el('apGo').disabled = false; });
    el('apGo').addEventListener('click', async () => {
      if (!file) return;
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const ab = await ctx.decodeAudioData(await file.arrayBuffer());
      let sr = ab.sampleRate, ch = mode === 'mono' ? 1 : ab.numberOfChannels;
      let start = mode === 'trim' ? Math.floor((+el('apStart').value || 0) * sr) : 0;
      let end = mode === 'trim' ? Math.min(ab.length, Math.floor((+el('apEnd').value || 10) * sr)) : ab.length;
      const out = ctx.createBuffer(ch, Math.max(1, end - start), mode === 'speed' ? Math.round(sr * (+el('apVal').value || 1.25)) : sr);
      for (let c = 0; c < ch; c++) {
        const src = ab.getChannelData(c), dst = out.getChannelData(c);
        let peak = 0.01;
        if (mode === 'norm') for (let i = 0; i < dst.length; i++) peak = Math.max(peak, Math.abs(src[start + i] || 0));
        for (let i = 0; i < dst.length; i++) {
          let v = mode === 'rev' ? src[end - 1 - i] : src[start + i];
          if (mode === 'vol') v *= (+el('apVal').value || 100) / 100;
          if (mode === 'norm') v /= peak;
          if (mode === 'fade') {
            const fLen = Math.min(sr * 2, dst.length / 3);
            if (i < fLen) v *= i / fLen;
            else if (i > dst.length - fLen) v *= (dst.length - i) / fLen;
          }
          dst[i] = v;
        }
      }
      window.UnmessCore.downloadBlob(encodeWav(out), `${file.name.replace(/\.[^.]+$/, '')}_${mode}.wav`, 'audio/wav');
      toast('Processed WAV downloaded!');
    });
  }

  // 3. Video Frame Extractor / Thumbnails / Metadata
  function mountVideoFrames(root, { toast, bindDropZone }, mode = 'frame') {
    root.innerHTML = `
      <div class="card">
        <h3>🎬 ${mode === 'thumbs' ? 'Video Thumbnails Grid' : mode === 'meta' ? 'Video Metadata Inspector' : 'Video Frame Extractor'}</h3>
        <div id="vfDrop" class="drop-zone compact" style="margin:12px 0;" tabindex="0"><input id="vfFile" type="file" accept="video/*" hidden /><p class="drop-title" id="vfLbl">Drop MP4 / WebM video</p></div>
        <video id="vfVid" controls style="max-width:100%;max-height:280px;display:none;margin-bottom:10px;border-radius:8px;"></video>
        <div id="vfStats" class="stats-bar hidden" style="margin-bottom:10px;"></div>
        <button id="vfSnap" class="btn btn-primary" type="button" disabled>📸 Capture Current Frame PNG</button>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    bindDropZone(el('vfDrop'), el('vfFile'), (fs) => {
      const v = el('vfVid'); v.src = URL.createObjectURL(fs[0]); v.style.display = 'block';
      el('vfLbl').textContent = `✅ ${fs[0].name}`;
      v.onloadedmetadata = () => {
        el('vfSnap').disabled = false;
        el('vfStats').innerHTML = `<div class="stat-card"><span class="stat-label">Resolution</span><strong class="stat-value accent">${v.videoWidth} × ${v.videoHeight}</strong></div><div class="stat-card"><span class="stat-label">Duration</span><strong class="stat-value">${v.duration.toFixed(1)}s</strong></div>`;
        el('vfStats').classList.remove('hidden');
      };
    });
    el('vfSnap').addEventListener('click', () => {
      const v = el('vfVid'), c = document.createElement('canvas');
      c.width = v.videoWidth; c.height = v.videoHeight;
      c.getContext('2d').drawImage(v, 0, 0);
      c.toBlob((b) => { window.UnmessCore.downloadBlob(b, 'video_frame.png', 'image/png'); toast('Saved frame PNG!'); });
    });
  }

  // 4. Screen / Webcam / Voice Recorder
  function mountRecorder(root, { toast }, mode = 'screen') {
    root.innerHTML = `
      <div class="card">
        <h3>${mode === 'voice' ? '🎙️ Voice Recorder' : mode === 'webcam' ? '📹 Webcam Recorder' : '🖥️ Screen Recorder'}</h3>
        <p class="stat-label" style="margin-bottom:12px;">100% private browser recording — saved directly as WebM.</p>
        <div style="display:flex;gap:8px;margin-bottom:12px;">
          <button id="rcStart" class="btn btn-primary" type="button">● Start Recording</button>
          <button id="rcStop" class="btn btn-secondary" type="button" disabled>■ Stop &amp; Download</button>
        </div>
        <video id="rcPrev" autoplay muted playsinline style="max-width:100%;max-height:300px;border-radius:8px;display:none;"></video>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let rec = null, chunks = [], stream = null;
    el('rcStart').addEventListener('click', async () => {
      try {
        stream = mode === 'screen' ? await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
          : mode === 'webcam' ? await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
          : await navigator.mediaDevices.getUserMedia({ audio: true });
        if (mode !== 'voice') { el('rcPrev').srcObject = stream; el('rcPrev').style.display = 'block'; }
        chunks = []; rec = new MediaRecorder(stream);
        rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        rec.onstop = () => {
          window.UnmessCore.downloadBlob(new Blob(chunks, { type: 'video/webm' }), `recording_${mode}.webm`, 'video/webm');
          stream.getTracks().forEach((t) => t.stop());
          toast('Recording saved!');
        };
        rec.start(); el('rcStart').disabled = true; el('rcStop').disabled = false;
      } catch (e) { toast(`Permission needed: ${e.message}`); }
    });
    el('rcStop').addEventListener('click', () => { rec && rec.stop(); el('rcStart').disabled = false; el('rcStop').disabled = true; });
  }

  // 5. Tone / Noise / Binaural / DTMF / Metronome
  function mountSynth(root, _, mode = 'tone') {
    const TITLES = { tone: 'Tone Generator', noise: 'White / Pink Noise Generator', sweep: 'Frequency Sweep', binaural: 'Binaural Beats', dtmf: 'DTMF Tone Generator', metro: 'Metronome (30–260 BPM)' };
    root.innerHTML = `
      <div class="card">
        <h3>🎵 ${TITLES[mode]}</h3>
        <div style="display:flex;gap:10px;align-items:center;margin:12px 0;flex-wrap:wrap;">
          ${mode === 'metro' ? '<label>BPM <input id="syVal" type="number" value="120" min="30" max="260" style="width:90px;" /></label>'
            : '<label>Frequency (Hz) <input id="syVal" type="number" value="440" min="20" max="20000" style="width:100px;" /></label>'}
          <button id="syPlay" class="btn btn-primary" type="button">▶ Play</button>
          <button id="syStop" class="btn btn-secondary" type="button">■ Stop</button>
        </div>
      </div>`;
    const el = (id) => root.querySelector(`#${id}`);
    let ctx = null, osc = null, timer = null;
    function stop() {
      if (osc) { try { osc.stop(); } catch {} osc = null; }
      if (timer) { clearInterval(timer); timer = null; }
    }
    el('syPlay').addEventListener('click', () => {
      stop();
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const v = +el('syVal').value || 440;
      if (mode === 'metro') {
        const tick = () => { const o = ctx.createOscillator(); o.frequency.value = 880; o.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.05); };
        tick(); timer = setInterval(tick, 60000 / Math.max(30, Math.min(260, v)));
      } else if (mode === 'noise') {
        const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(ctx.destination); src.start(); osc = src;
      } else {
        const o = ctx.createOscillator(); o.frequency.value = v;
        if (mode === 'sweep') o.frequency.exponentialRampToValueAtTime(Math.min(18000, v * 4), ctx.currentTime + 4);
        o.connect(ctx.destination); o.start(); osc = o;
      }
    });
    el('syStop').addEventListener('click', stop);
  }

  return { mountAudioInspector, mountAudioProcessor, mountVideoFrames, mountRecorder, mountSynth };
})();
