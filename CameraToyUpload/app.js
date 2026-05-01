
const el = {
  start: document.getElementById('startBtn'),
  photo: document.getElementById('photoBtn'),
  rec: document.getElementById('recBtn'),
  stop: document.getElementById('stopBtn'),
  settingsBtn: document.getElementById('settingsBtn'),
  extraBtn: document.getElementById('extraBtn'),
  galleryBtn: document.getElementById('galleryBtn'),
  install: document.getElementById('installBtn'),
  refresh: document.getElementById('refreshBtn'),
  logBtn: document.getElementById('toggleLogBtn'),
  log: document.getElementById('logBox'),
  status: document.getElementById('statusText'),
  cam: document.getElementById('cameraSelect'),
  mic: document.getElementById('micSelect'),
  filter: document.getElementById('filterSelect'),
  lens: document.getElementById('lensSelect'),
  lensIntensity: document.getElementById('lensIntensity'),
  lensValue: document.getElementById('lensValue'),
  zoom: document.getElementById('zoom'),
  zoomValue: document.getElementById('zoomValue'),
  tint: document.getElementById('tint'),
  tintValue: document.getElementById('tintValue'),
  quality: document.getElementById('qualitySelect'),
  useMic: document.getElementById('useMic'),
  fps: document.getElementById('fpsSelect'),
  bitrate: document.getElementById('bitrateSelect'),
  video: document.getElementById('sourceVideo'),
  canvas: document.getElementById('previewCanvas'),
  list: document.getElementById('captureList'),
  settingsPanel: document.getElementById('settingsPanel'),
  extraPanel: document.getElementById('extraPanel'),
  capturePanel: document.getElementById('capturePanel')
};

const FILTERS = [
  ['normal','Normal'], ['noir','Noir'], ['sepia','Sepia'], ['vivid','Vivid'], ['posterize','Posterize'],
  ['pixelate','Pixelate'], ['duotone','Duotone'], ['vhs','VHS'], ['outline','Outline'], ['invert','Invert'],
  ['warm','Warm'], ['cool','Cool'], ['bloom','Bloom'], ['emboss','Emboss'], ['dream','Dream'], ['film','Film'],
  ['solar','Solar'], ['candy','Candy'], ['cyber','Cyber'], ['frozen','Frozen'], ['shadow','Shadow'], ['amber','Amber'],
  ['emerald','Emerald'], ['crimson','Crimson'], ['teal','Teal'], ['mono_soft','Mono Soft'], ['mono_hard','Mono Hard'],
  ['high_contrast','High Contrast'], ['low_fi','Low Fi'], ['glow_pop','Glow Pop'], ['sketch','Sketch'],
  ['cartoon','Cartoon'], ['infrared','Infrared'], ['night_vision','Night Vision'], ['heat_map','Heat Map'],
  ['ice_blue','Ice Blue'], ['copper','Copper'], ['matrix','Matrix'], ['xray','X-Ray'], ['ghost','Ghost'], ['neon','Neon']
];

const LENSES = [
  ['none','None'], ['mirror','Mirror'], ['flipv','Flip Vertical'], ['wide','Wide'],
  ['squeeze','Squeeze'], ['kaleido','Kaleidoscope'], ['quad','Quad Mirror']
];

const state = {
  ready: false,
  recording: false,
  camId: '',
  micId: '',
  stream: null,
  recorder: null,
  chunks: [],
  filter: 'normal',
  lens: 'none',
  lensIntensity: 1,
  zoom: 1,
  tint: 0,
  quality: '720p',
  useMic: true,
  fps: 30,
  bitrate: 4000000
};

const ctx = el.canvas.getContext('2d');
const work = document.createElement('canvas');
const wctx = work.getContext('2d');
const fx = document.createElement('canvas');
const fctx = fx.getContext('2d');

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function setPanel(panel, button, show) {
  if (!panel || !button) return;
  panel.hidden = !show;
  button.classList.toggle('active', show);
}

function toggleUtility(target) {
  const map = [
    [el.settingsPanel, el.settingsBtn],
    [el.extraPanel, el.extraBtn],
    [el.capturePanel, el.galleryBtn]
  ];

  for (const [panel, button] of map) {
    if (!panel || !button) continue;
    const open = panel === target ? panel.hidden : false;
    setPanel(panel, button, open);
  }
}

function log(msg) {
  const line = `[${new Date().toLocaleTimeString()}] ${msg}`;
  if (!el.log) return;
  el.log.textContent += (el.log.textContent ? '\n' : '') + line;
  el.log.scrollTop = el.log.scrollHeight;
}

function status(text) {
  if (el.status) {
    el.status.textContent = text;
  }
  log(text);
}

function addOptions(select, entries, selected) {
  for (const [value, label] of entries) {
    const opt = document.createElement('option');
    opt.value = value;
    opt.textContent = label;
    if (value === selected) opt.selected = true;
    select.append(opt);
  }
}

function cssFilter(id) {
  const map = {
    normal: 'none', noir: 'grayscale(1) contrast(1.4) brightness(0.9)', sepia: 'sepia(1) contrast(1.08)',
    vivid: 'saturate(1.9) contrast(1.2)', invert: 'invert(1) hue-rotate(180deg)', warm: 'sepia(0.45) saturate(1.2)',
    cool: 'hue-rotate(-22deg) saturate(1.3)', bloom: 'brightness(1.14) saturate(1.3)', dream: 'brightness(1.08) contrast(0.92)',
    film: 'grayscale(0.25) contrast(1.15)', candy: 'saturate(1.7) hue-rotate(24deg)', cyber: 'contrast(1.4) hue-rotate(130deg)',
    frozen: 'hue-rotate(-32deg) saturate(1.2)', shadow: 'brightness(0.75) contrast(1.4)', amber: 'sepia(0.55) hue-rotate(-18deg)',
    emerald: 'hue-rotate(70deg) saturate(1.6)', crimson: 'hue-rotate(-40deg) saturate(1.7)', teal: 'hue-rotate(120deg) saturate(1.45)',
    mono_soft: 'grayscale(1) contrast(0.92) brightness(1.08)', mono_hard: 'grayscale(1) contrast(1.7) brightness(0.9)',
    high_contrast: 'contrast(1.9)', low_fi: 'contrast(0.88) saturate(0.82) brightness(1.07)', glow_pop: 'brightness(1.1) saturate(1.6)',
    sketch: 'grayscale(1) contrast(1.35)', cartoon: 'saturate(1.45) contrast(1.2)', infrared: 'hue-rotate(-150deg) saturate(2.1)',
    night_vision: 'hue-rotate(72deg) saturate(1.7) contrast(1.38)', heat_map: 'grayscale(1) contrast(1.25)',
    ice_blue: 'hue-rotate(160deg) saturate(1.35)', copper: 'sepia(0.82) hue-rotate(-14deg)', matrix: 'hue-rotate(65deg) saturate(2) contrast(1.45) brightness(0.78)',
    xray: 'grayscale(1) invert(1) contrast(1.35)', ghost: 'grayscale(0.45) brightness(1.2) contrast(0.82)', neon: 'saturate(2.2) contrast(1.55) hue-rotate(18deg)',
    vhs: 'saturate(1.25) contrast(1.15)'
  };
  const base = map[id] || 'none';
  const tint = Math.abs(state.tint) > 0.1 ? ` hue-rotate(${state.tint}deg)` : '';
  return `${base}${tint}`.trim();
}
function resize() {
  const r = el.canvas.getBoundingClientRect();
  const w = Math.max(320, Math.floor(r.width));
  const h = Math.max(240, Math.floor(r.height));
  if (el.canvas.width === w && el.canvas.height === h) return;
  el.canvas.width = w;
  el.canvas.height = h;
  work.width = w;
  work.height = h;
  fx.width = w;
  fx.height = h;
}

function drawVideo() {
  const vw = el.video.videoWidth || 640;
  const vh = el.video.videoHeight || 480;
  const cw = work.width;
  const ch = work.height;
  const ca = cw / ch;
  const va = vw / vh;
  const z = state.zoom;

  let sw, sh;
  if (va > ca) {
    sh = vh / z;
    sw = sh * ca;
  } else {
    sw = vw / z;
    sh = sw / ca;
  }

  const sx = (vw - sw) * 0.5;
  const sy = (vh - sh) * 0.5;

  wctx.setTransform(1, 0, 0, 1, 0, 0);
  wctx.clearRect(0, 0, cw, ch);
  wctx.filter = cssFilter(state.filter);
  wctx.drawImage(el.video, sx, sy, sw, sh, 0, 0, cw, ch);
  wctx.filter = 'none';

  if (state.filter === 'pixelate') {
    const block = 10;
    const dw = Math.max(1, Math.floor(cw / block));
    const dh = Math.max(1, Math.floor(ch / block));
    fctx.imageSmoothingEnabled = false;
    fctx.clearRect(0, 0, cw, ch);
    fctx.drawImage(work, 0, 0, cw, ch, 0, 0, dw, dh);
    wctx.imageSmoothingEnabled = false;
    wctx.clearRect(0, 0, cw, ch);
    wctx.drawImage(fx, 0, 0, dw, dh, 0, 0, cw, ch);
    wctx.imageSmoothingEnabled = true;
  }

  if (state.filter === 'vhs') {
    wctx.save();
    wctx.globalAlpha = 0.14;
    wctx.fillStyle = '#000';
    for (let y = 0; y < ch; y += 3) wctx.fillRect(0, y, cw, 1);
    wctx.restore();
  }
}

function renderLens() {
  const w = el.canvas.width;
  const h = el.canvas.height;
  const i = clamp(state.lensIntensity, 0.4, 2.4);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, w, h);

  if (state.lens === 'kaleido' || state.lens === 'quad') {
    const hw = Math.floor(w * 0.5);
    const hh = Math.floor(h * 0.5);
    const sx = state.lens === 'kaleido' ? Math.floor((w - w / i) * 0.5) : 0;
    const sy = state.lens === 'kaleido' ? Math.floor((h - h / i) * 0.5) : 0;
    const sw = state.lens === 'kaleido' ? Math.floor(w / i) : w;
    const sh = state.lens === 'kaleido' ? Math.floor(h / i) : h;

    ctx.drawImage(work, sx, sy, sw, sh, 0, 0, hw, hh);
    ctx.save(); ctx.translate(w, 0); ctx.scale(-1, 1); ctx.drawImage(work, sx, sy, sw, sh, 0, 0, hw, hh); ctx.restore();
    ctx.save(); ctx.translate(0, h); ctx.scale(1, -1); ctx.drawImage(work, sx, sy, sw, sh, 0, 0, hw, hh); ctx.restore();
    ctx.save(); ctx.translate(w, h); ctx.scale(-1, -1); ctx.drawImage(work, sx, sy, sw, sh, 0, 0, hw, hh); ctx.restore();
    return;
  }

  if (state.lens === 'mirror') {
    ctx.setTransform(-1, 0, 0, 1, w, 0);
  } else if (state.lens === 'flipv') {
    ctx.setTransform(1, 0, 0, -1, 0, h);
  } else if (state.lens === 'wide') {
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(clamp(1 + 0.4 * i, 1, 2.1), clamp(1 - 0.15 * i, 0.45, 1));
    ctx.translate(-w * 0.5, -h * 0.5);
  } else if (state.lens === 'squeeze') {
    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(clamp(1 - 0.16 * i, 0.45, 1), clamp(1 + 0.3 * i, 1, 1.9));
    ctx.translate(-w * 0.5, -h * 0.5);
  }

  ctx.drawImage(work, 0, 0, w, h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function animate() {
  if (state.ready && el.video.readyState >= 2) {
    resize();
    drawVideo();
    renderLens();
  }
  requestAnimationFrame(animate);
}

function qualityConstraints() {
  if (state.quality === '480p') return { width: 854, height: 480 };
  if (state.quality === '1080p') return { width: 1920, height: 1080 };
  return { width: 1280, height: 720 };
}

async function refreshDevices() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  const cams = devices.filter((d) => d.kind === 'videoinput');
  const mics = devices.filter((d) => d.kind === 'audioinput');

  el.cam.innerHTML = '<option value="">Auto Camera</option>';
  el.mic.innerHTML = '<option value="">Auto Microphone</option>';

  cams.forEach((d, i) => {
    const o = document.createElement('option');
    o.value = d.deviceId || '';
    o.textContent = d.label || `Camera ${i + 1}`;
    if (o.value === state.camId) o.selected = true;
    el.cam.append(o);
  });

  mics.forEach((d, i) => {
    const o = document.createElement('option');
    o.value = d.deviceId || '';
    o.textContent = d.label || `Microphone ${i + 1}`;
    if (o.value === state.micId) o.selected = true;
    el.mic.append(o);
  });

  log(`device check: cameras=${cams.length}, mics=${mics.length}`);
}

async function startCamera() {
  if (!window.isSecureContext) {
    status('Use HTTPS or localhost for camera access.');
    return;
  }

  status('Starting camera...');

  try {
    await refreshDevices();
    const q = qualityConstraints();
    const videoConstraints = {
      width: { ideal: q.width },
      height: { ideal: q.height }
    };
    if (state.camId) videoConstraints.deviceId = { exact: state.camId };

    const stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints, audio: false });

    if (state.stream) {
      state.stream.getTracks().forEach((t) => t.stop());
    }

    state.stream = stream;
    el.video.srcObject = stream;
    await el.video.play();

    state.ready = true;
    el.start.textContent = 'Reopen Camera';
    el.photo.disabled = false;
    el.rec.disabled = false;
    el.stop.disabled = true;
    status('Camera ready.');
  } catch (err) {
    status(`Camera failed: ${err.message || String(err)}`);
  }
}
function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

function addCapture(blob, type) {
  const url = URL.createObjectURL(blob);
  const card = document.createElement('button');
  card.className = 'captureCard';
  card.type = 'button';

  if (type === 'photo') {
    const img = document.createElement('img');
    img.src = url;
    card.append(img);
  } else {
    const vid = document.createElement('video');
    vid.src = url;
    vid.muted = true;
    vid.loop = true;
    vid.autoplay = true;
    vid.playsInline = true;
    card.append(vid);
  }

  const ext = type === 'photo' ? '.jpg' : '.webm';
  const name = `${type}_${stamp()}${ext}`;
  const meta = document.createElement('div');
  meta.className = 'meta';
  meta.textContent = name;
  card.append(meta);

  card.addEventListener('click', () => download(blob, name));
  el.list.prepend(card);
  setPanel(el.capturePanel, el.galleryBtn, true);
}

async function takePhoto() {
  if (!state.ready) {
    status('Camera not ready.');
    return;
  }

  const blob = await new Promise((resolve) => el.canvas.toBlob(resolve, 'image/jpeg', 0.92));
  if (!blob) {
    status('Capture failed.');
    return;
  }

  addCapture(blob, 'photo');
  status('Photo captured.');
}

function recorderChoices(withAudio) {
  return withAudio
    ? ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm']
    : ['video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/webm'];
}

async function startRecording() {
  if (!state.ready || state.recording) return;

  let micStream = null;
  let mixed = null;

  try {
    const canvasStream = el.canvas.captureStream(state.fps);

    if (state.useMic) {
      const a = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
      if (state.micId) a.deviceId = { exact: state.micId };
      try {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: a, video: false });
      } catch {
        micStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      }
    }

    mixed = new MediaStream();
    canvasStream.getVideoTracks().forEach((t) => mixed.addTrack(t));
    if (micStream) micStream.getAudioTracks().forEach((t) => mixed.addTrack(t));

    const hasAudio = mixed.getAudioTracks().length > 0;
    let recorder = null;

    for (const mime of recorderChoices(hasAudio)) {
      if (!MediaRecorder.isTypeSupported(mime)) continue;
      try {
        recorder = new MediaRecorder(mixed, { mimeType: mime, videoBitsPerSecond: state.bitrate });
        break;
      } catch {}
    }

    if (!recorder) recorder = new MediaRecorder(mixed);

    state.chunks = [];
    state.recorder = recorder;
    state.recording = true;
    el.rec.disabled = true;
    el.stop.disabled = false;
    status(hasAudio ? 'Recording with microphone...' : 'Recording video only...');

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) state.chunks.push(e.data);
    };

    recorder.onstop = () => {
      state.recording = false;
      el.rec.disabled = false;
      el.stop.disabled = true;
      const blob = new Blob(state.chunks, { type: recorder.mimeType || 'video/webm' });
      if (blob.size) {
        addCapture(blob, 'video');
        status('Video captured.');
      } else {
        status('Recording empty.');
      }
      mixed.getTracks().forEach((t) => t.stop());
      if (micStream) micStream.getTracks().forEach((t) => t.stop());
    };

    recorder.onerror = (e) => status(`Recorder error: ${e?.error?.message || 'unknown'}`);
    recorder.start(1000);
  } catch (err) {
    if (mixed) mixed.getTracks().forEach((t) => t.stop());
    if (micStream) micStream.getTracks().forEach((t) => t.stop());
    status(`Record failed: ${err.message || String(err)}`);
  }
}

function stopRecording() {
  if (!state.recording || !state.recorder) return;
  state.recorder.stop();
}

function wire() {
  el.start.addEventListener('click', startCamera);
  el.photo.addEventListener('click', takePhoto);
  el.rec.addEventListener('click', startRecording);
  el.stop.addEventListener('click', stopRecording);
  el.settingsBtn.addEventListener('click', () => toggleUtility(el.settingsPanel));
  el.extraBtn.addEventListener('click', () => toggleUtility(el.extraPanel));
  el.galleryBtn.addEventListener('click', () => toggleUtility(el.capturePanel));

  el.refresh.addEventListener('click', () => refreshDevices().then(() => status('Device list refreshed.')));

  el.cam.addEventListener('change', () => { state.camId = el.cam.value || ''; startCamera(); });
  el.mic.addEventListener('change', () => { state.micId = el.mic.value || ''; });
  el.filter.addEventListener('change', () => { state.filter = el.filter.value || 'normal'; });
  el.lens.addEventListener('change', () => { state.lens = el.lens.value || 'none'; });
  el.lensIntensity.addEventListener('input', () => { state.lensIntensity = Number(el.lensIntensity.value); el.lensValue.textContent = `${state.lensIntensity.toFixed(2)}x`; });
  el.zoom.addEventListener('input', () => { state.zoom = Number(el.zoom.value); el.zoomValue.textContent = `${state.zoom.toFixed(1)}x`; });
  el.tint.addEventListener('input', () => { state.tint = Number(el.tint.value); el.tintValue.textContent = `${Math.round(state.tint)} deg`; });
  el.quality.addEventListener('change', () => { state.quality = el.quality.value; startCamera(); });
  el.useMic.addEventListener('change', () => { state.useMic = el.useMic.checked; });
  el.fps.addEventListener('change', () => { state.fps = Number(el.fps.value) || 30; });
  el.bitrate.addEventListener('change', () => { state.bitrate = Number(el.bitrate.value) || 4000000; });
  el.logBtn.addEventListener('click', () => { el.log.hidden = !el.log.hidden; });
}

function installPrompt() {
  let deferred = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    el.install.hidden = false;
  });

  el.install.addEventListener('click', async () => {
    if (!deferred) return;
    deferred.prompt();
    await deferred.userChoice;
    deferred = null;
    el.install.hidden = true;
  });
}

function init() {
  addOptions(el.filter, FILTERS, 'normal');
  addOptions(el.lens, LENSES, 'none');
  wire();
  installPrompt();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  resize();
  window.addEventListener('resize', resize);
  status('Launching camera...');
  startCamera();
  animate();
}

init();
