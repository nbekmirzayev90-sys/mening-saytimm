(() => {
'use strict';
const $ = i => document.getElementById(i);
const cv = $('c'), g = cv.getContext('2d');
const W = 960, H = 540, HY = 190, K = H - HY, GY = 432;
let D = 2400, CH = 4, camX = 0; const R = 8;
const QS = [0.6, 0.8, 1];
const CAMS = [{ n: 'Orqadan', ch: 4, dx: 0, ts: 1 }, { n: 'Past orqadan', ch: 3, dx: 0, ts: 1.12 },
  { n: 'Yuqoridan', ch: 7, dx: 0, ts: 0.8 }, { n: 'Kabina ichidan', ch: 2.5, dx: -0.9, ts: 0, cab: true }];
const applyQ = () => { const sc = QS[S.opt.q]; cv.width = Math.round(W * sc); cv.height = Math.round(H * sc); };

/* ================= Ma'lumotlar ================= */
const TRUCKS = [
  { name: 'Arslon 1',   power: 1.0,  max: 110, fuel: 200, cost: 0 },
  { name: 'Burgut 2',   power: 1.35, max: 130, fuel: 260, cost: 15000 },
  { name: "Yo'lbars 3", power: 1.7,  max: 150, fuel: 320, cost: 40000 }
];
const COLORS = ['#d9582b', '#2b78d9', '#2fa866', '#e3b505', '#8a5cf0', '#dfe2e6'];
const CARGO = [
  { n: 'Mebel', pk: 14 }, { n: 'Oziq-ovqat mahsulotlari', pk: 17 },
  { n: 'Qurilish materiallari', pk: 21 }, { n: "Yoqilg'i sisternasi", pk: 27 }
];
const ZN = ["Qishloq yo'li", 'Shahar markazi', "Cho'l yo'li"];
const ZC = [
  { ga: '#3f8e3f', gb: '#398739', ka: '#d33', kb: '#f0f0f0', ra: '#4b4e54', rb: '#45484e' },
  { ga: '#7d8086', gb: '#777a80', ka: '#b9bcc2', kb: '#a4a8ae', ra: '#3d4046', rb: '#383b41' },
  { ga: '#d2ac6e', gb: '#caa467', ka: '#d33', kb: '#f0f0f0', ra: '#585a5e', rb: '#525458' }
];
const BCOL = ['#7d8794', '#a39a8c', '#5f6f86', '#8c7b73', '#6d7d78', '#b0b4ba', '#4f5966'];
const TIPS = ["Burilishda tezlikni pasaytiring", "Shoxobchada E tugmasi bilan mashinadan tushasiz", "Yoqilg'i va holatni kuzating", "Kechasi faralarni yoqing (L)"];
const KB0 = { gas: 'ArrowUp', brake: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', hand: 'Space', horn: 'KeyH', lights: 'KeyL',
  cam: 'KeyC', act: 'KeyE', pause: 'KeyP', radio: 'KeyR', next: 'KeyT', stn: 'KeyY' };
const OPT0 = { q: 2, fog: 1, vig: 1, dist: 1500, fps: 0, sfx: 0.8, mus: 0.6, radio: 1, unit: 'kmh', sens: 1 };
let S = { money: 2000, owned: [1, 0, 0], sel: 0, cargo: 0, col: 0, city: 0, xp: 0, nick: 'Haydovchi', cam: 0, opt: {}, kb: {} };
try { Object.assign(S, JSON.parse(localStorage.getItem('yoluz_save') || '{}')); } catch (e) {}
S.opt = Object.assign({}, OPT0, S.opt); S.kb = Object.assign({}, KB0, S.kb);
const save = () => { try { localStorage.setItem('yoluz_save', JSON.stringify(S)); } catch (e) {} };

/* ================= Yordamchilar ================= */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerpC = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = a => `rgb(${a[0] | 0},${a[1] | 0},${a[2] | 0})`;
const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
const curve = z => (0.0015 * Math.sin(z / 800) + 0.001 * Math.sin(z / 2100 + 1.3) + 0.0004 * Math.sin(z / 290)) * clamp(z / 600, 0, 1);
const zoneAt = z => Math.floor((z + 3000) / 3000) % 3;
const OWN = [1.9, 5.6], OPP = [-1.9, -5.6];
const fmtT = s => { s = Math.max(0, s | 0); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); };
const tc = () => COLORS[S.col || 0];
const money = v => '$' + Math.round(v).toLocaleString('en-US');

/* ================= Holat ================= */
let mode = 'intro', G, T = TRUCKS[0], paused = false, muted = false, tr = null, ST = null, ready = false;
const newGame = () => ({ pos: 0, x: 1.9, speed: 0, st: 0, fuel: 100, dmg: 0, t: 2.95, time: 0, limit: 0, goal: 0, cars: [],
  lights: true, run: false, bg: 0, shake: 0, cool: 0, cargo: CARGO[0], zone: -1, lock: false });
const demo = () => { G = newGame(); T = TRUCKS[S.sel]; G.pos = 100; };
demo();
const go = cb => { if (!tr) tr = { t: 0, cb, done: false }; };
const updTr = dt => { if (!tr) return; tr.t += dt / 0.45; if (tr.t >= 1 && !tr.done) { tr.done = true; tr.cb(); } if (tr.t >= 2) tr = null; };

/* ================= Boshqaruv ================= */
const key = {}, touch = {}; let rebind = null;
const ALT = { gas: 'KeyW', brake: 'KeyS', left: 'KeyA', right: 'KeyD' };
const dn = n => !!(key[S.kb[n]] || (ALT[n] && key[ALT[n]]) || touch[n]);
const inL = () => (dn('right') ? 1 : 0) - (dn('left') ? 1 : 0);
const nextCam = () => { S.cam = (S.cam + 1) % CAMS.length; save(); toast('Kamera: ' + CAMS[S.cam].n); };
addEventListener('keydown', e => {
  const c = e.code, kb = S.kb;
  if (rebind) { e.preventDefault(); if (c !== 'Escape') { S.kb[rebind] = c; save(); } rebind = null; hub(curTab, inGame); return; }
  if (mode === 'intro') { startMenu(); return; }
  key[c] = 1;
  if ([kb.gas, kb.brake, kb.left, kb.right, kb.hand, 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(c)) e.preventDefault();
  if (c === kb.pause || c === 'Escape') { if (mode === 'road' && G.run) openPause(); else if (mode === 'hub' && inGame) closePause(); return; }
  if (c === kb.horn) horn();
  if (c === kb.lights && mode === 'road') G.lights = !G.lights;
  if (c === kb.act) act();
  if (c === kb.cam && mode === 'road') nextCam();
  if (c === kb.radio) radioToggle();
  if (c === kb.next) radioNext();
  if (c === kb.stn) radioStation();
  if (c === 'KeyM') { muted = !muted; setMusVol(); }
});
addEventListener('keyup', e => key[e.code] = 0);
document.querySelectorAll('#touch [data-k]').forEach(b => {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', e => { e.preventDefault(); touch[k] = 1; });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => touch[k] = 0));
});
document.querySelectorAll('#touch [data-a]').forEach(b => b.addEventListener('pointerdown', e => {
  e.preventDefault(); const a = b.dataset.a;
  if (a === 'horn') horn(); else if (a === 'act') act(); else if (a === 'cam') { if (mode === 'road') nextCam(); }
  else if (a === 'radio') radioNext(); else if (mode === 'road') G.lights = !G.lights;
}));
$('pauseBtn').addEventListener('click', () => { if (mode === 'road' && G.run) openPause(); });

/* ================= Ovoz ================= */
let ac, osc, og;
function initAudio() {
  if (ac) return;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    osc = ac.createOscillator(); osc.type = 'sawtooth';
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
    og = ac.createGain(); og.gain.value = 0;
    osc.connect(f); f.connect(og); og.connect(ac.destination); osc.start();
  } catch (e) { ac = null; }
}
function horn() {
  if (!ac || muted) return;
  [330, 415].forEach(fr => {
    const o = ac.createOscillator(), v = ac.createGain();
    o.type = 'square'; o.frequency.value = fr; v.gain.value = 0.05;
    o.connect(v); v.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.5);
  });
}
function engineSound(th) {
  if (!ac) return;
  const gear = Math.min(8, 1 + Math.floor(G.speed / (T.max / 8)));
  const part = (G.speed % (T.max / 8)) / (T.max / 8);
  osc.frequency.value = 38 + part * 40 + gear * 4 + th * 12;
  og.gain.value = (muted || paused || !G.run || mode !== 'road') ? 0 : (0.05 + th * 0.04) * S.opt.sfx;
}
function crashSound() {
  if (!ac || muted) return;
  const o = ac.createOscillator(), v = ac.createGain();
  o.type = 'sawtooth'; o.frequency.setValueAtTime(120, ac.currentTime);
  o.frequency.exponentialRampToValueAtTime(30, ac.currentTime + 0.3);
  v.gain.setValueAtTime(0.15, ac.currentTime); v.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.3);
  o.connect(v); v.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.3);
}

/* ================= Musiqa va radio ================= */
const radio = { st: 0, tr: 0, files: [], introFile: null, audio: null, synth: null, name: '' };
const SYN = [
  { n: "Tun yo'li", bpm: 92, root: 45, sc: [0, 3, 5, 7, 10], k: 'x..x..x...x.x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.xx', b: [0, 0, 3, 0, 5, 3, 0, 7], l: [4, 2, 3, 1, 4, 2, 0, 1] },
  { n: 'Shahar chiroqlari', bpm: 112, root: 50, sc: [0, 2, 4, 7, 9], k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', b: [0, 0, 4, 4, 3, 3, 2, 2], l: [4, 3, 2, 3, 4, 2, 0, 2] },
  { n: "Cho'l shamoli", bpm: 78, root: 43, sc: [0, 3, 5, 7, 10], k: 'x.......x.......', s: '........x.......', h: 'x...x...x...x...', b: [0, 0, 0, 0, 3, 3, 2, 2], l: [2, 4, 3, 1, 0, 1, 3, 2] },
  { n: 'Karvon', bpm: 124, root: 47, sc: [0, 2, 3, 5, 7], k: 'x...x...x...x...', s: '....x.......x...', h: '.x.x.x.x.x.x.x.x', b: [0, 0, 0, 3, 0, 0, 4, 3], l: [4, 4, 2, 2, 3, 3, 1, 1] }
];
let noiseBuf;
const mf = m => 440 * Math.pow(2, (m - 69) / 12);
const musVol = () => muted ? 0 : S.opt.mus;
function setMusVol() {
  if (radio.audio) radio.audio.volume = musVol();
  if (radio.synth) radio.synth.mg.gain.value = musVol() * 0.5;
}
function stopMusic() {
  if (radio.audio) { radio.audio.onended = null; radio.audio.pause(); radio.audio = null; }
  if (radio.synth) { clearInterval(radio.synth.id); try { radio.synth.mg.disconnect(); } catch (e) {} radio.synth = null; }
}
function tone(type, f0, f1, t, dur, vol, out) {
  const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(v); v.connect(out); o.start(t); o.stop(t + dur + 0.02);
}
function noise(t, dur, vol, freq, type, out) {
  if (!noiseBuf) { noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const sr = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
  sr.buffer = noiseBuf; f.type = type; f.frequency.value = freq; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.001, t + dur);
  sr.connect(f); f.connect(v); v.connect(out); sr.start(t); sr.stop(t + dur);
}
function synthStart(i) {
  stopMusic(); if (!ac) return;
  const t = SYN[i % SYN.length], mg = ac.createGain(); mg.gain.value = musVol() * 0.5; mg.connect(ac.destination);
  let step = 0, next = ac.currentTime + 0.08; const spb = 60 / t.bpm / 4;
  const id = setInterval(() => {
    while (next < ac.currentTime + 0.2) {
      const k = step % 16, n = t.sc.length;
      if (t.k[k] === 'x') tone('sine', 150, 42, next, 0.18, 0.9, mg);
      if (t.s[k] === 'x') noise(next, 0.14, 0.5, 1800, 'bandpass', mg);
      if (t.h[k] === 'x') noise(next, 0.04, 0.22, 7000, 'highpass', mg);
      if (step % 2 === 0) { const f = mf(t.root + t.sc[t.b[(step >> 1) % t.b.length] % n]); tone('triangle', f, f, next, spb * 1.8, 0.5, mg); }
      if (step % 4 === 0) { const f = mf(t.root + 24 + t.sc[t.l[(step >> 2) % t.l.length] % n]); tone('square', f, f, next, spb * 3, 0.1, mg); }
      next += spb; step++;
    }
  }, 40);
  radio.synth = { id, mg }; radio.name = t.n; showNow('Original FM — ' + t.n);
}
function fileStart(f, loop) {
  stopMusic();
  const a = new Audio(URL.createObjectURL(f)); a.volume = musVol();
  a.onended = () => loop ? radioNext() : synthStart(0);
  a.play().catch(() => {}); radio.audio = a; radio.name = f.name.replace(/\.[^.]+$/, '');
  showNow((loop ? 'Mening musiqam — ' : 'Kirish — ') + radio.name);
}
function showNow(t) {
  const el = $('radio'); el.textContent = '♪ ' + t; el.classList.add('show');
  clearTimeout(showNow.t); showNow.t = setTimeout(() => el.classList.remove('show'), 4200);
}
function radioPlay() {
  if (!ac || !S.opt.radio) { stopMusic(); return; }
  if (radio.st === 1 && radio.files.length) fileStart(radio.files[radio.tr % radio.files.length], true);
  else { radio.st = 0; synthStart(radio.tr); }
}
const radioNext = () => { if (!ac || !S.opt.radio) return; radio.tr++; radioPlay(); };
function radioStation() {
  if (!radio.files.length) { showNow("Mening musiqam bo'sh. Sozlamalardan qo'shiq qo'shing"); return; }
  radio.st = radio.st ? 0 : 1; radio.tr = 0; radioPlay();
}
function radioToggle() {
  S.opt.radio = S.opt.radio ? 0 : 1; save();
  if (S.opt.radio) radioPlay(); else { stopMusic(); showNow("Radio o'chiq"); }
}
function introMusic() {
  if (!ac || !S.opt.radio) return;
  if (radio.introFile) fileStart(radio.introFile, false); else synthStart(0);
}
const idb = () => new Promise((ok, no) => { const r = indexedDB.open('yoluz', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = no; });
const idbSet = async (k, v) => { try { const d = await idb(); d.transaction('f', 'readwrite').objectStore('f').put(v, k); } catch (e) {} };
const idbGet = k => idb().then(d => new Promise(ok => { const q = d.transaction('f').objectStore('f').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(); })).catch(() => undefined);
function introLabel() { $('introMusic').textContent = radio.introFile ? "♪ Kirish musiqasi: " + radio.introFile.name.replace(/\.[^.]+$/, '') : "♪ Kirish musiqasi: original (o'z qo'shig'ingizni tanlang)"; }
$('introMusic').onclick = e => { e.stopPropagation(); $('fileIntro').click(); };
$('fileIntro').onchange = e => { const f = e.target.files[0]; if (!f) return; radio.introFile = f; idbSet('intro', f); introLabel(); if (hubOpen) hub(curTab, inGame); };
$('fileMusic').onchange = e => {
  const fs = [...e.target.files]; if (!fs.length) return;
  radio.files = radio.files.concat(fs); idbSet('tracks', radio.files); radio.st = 1;
  toast(`${fs.length} ta qo'shiq qo'shildi`); if (hubOpen) hub(curTab, inGame);
};
idbGet('tracks').then(a => { if (a && a.length) { radio.files = a; radio.st = 1; } });
idbGet('intro').then(f => { if (f) { radio.introFile = f; introLabel(); } });

/* ================= Kirish ================= */
let toastTimer;
function toast(t) {
  const el = $('toast'); el.textContent = t; el.classList.toggle('show', !!t);
  clearTimeout(toastTimer); if (t) toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
}
(function loading() {
  let p = 0; const bar = $('ldBar'), tip = $('ldTip');
  (function tick() {
    p = Math.min(100, p + 4 + Math.random() * 9); bar.style.width = p + '%';
    if (p < 100) { tip.textContent = TIPS[(p / 26) | 0] || TIPS[0]; setTimeout(tick, 170); }
    else { ready = true; tip.textContent = 'Davom etish uchun bosing'; tip.classList.add('ready'); }
  })();
  $('intro').addEventListener('pointerdown', () => { if (mode === 'intro') startMenu(); });
})();
function startMenu() {
  if (!ready) return;
  initAudio(); if (ac && ac.state === 'suspended') ac.resume();
  go(() => { $('intro').classList.add('hidden'); introMusic(); hub('nav', false); });
}

/* ================= Xarita, garaj, sozlamalar ================= */
let curTab = 'nav', inGame = false, hubOpen = false, job = { to: 1, cargo: 0 };
const CITIES = [
  { n: 'Toshkent', la: 41.31, lo: 69.24 }, { n: 'Samarqand', la: 39.65, lo: 66.96 }, { n: 'Buxoro', la: 39.77, lo: 64.42 },
  { n: 'Xiva', la: 41.38, lo: 60.36 }, { n: 'Nukus', la: 42.46, lo: 59.6 }, { n: 'Andijon', la: 40.78, lo: 72.34 },
  { n: "Farg'ona", la: 40.38, lo: 71.78 }, { n: 'Namangan', la: 41.0, lo: 71.67 }, { n: 'Navoiy', la: 40.1, lo: 65.37 },
  { n: 'Qarshi', la: 38.86, lo: 65.79 }, { n: 'Termiz', la: 37.22, lo: 67.28 }, { n: 'Jizzax', la: 40.12, lo: 67.84 }
];
const OUT = [[43, 56], [45.5, 58.5], [44.3, 61.5], [43.2, 64.5], [42.3, 66.5], [43.2, 68.5], [43.4, 71], [42, 72.2], [41.2, 73], [40.3, 73.1], [39.6, 71], [39.9, 69], [38.5, 68.2], [37.3, 67.8], [37.2, 66.5], [37.6, 65.5], [38.8, 64.2], [39.6, 63.3], [40.6, 62.4], [41.2, 60], [41.7, 57.5], [41, 56]];
const proj = c => [(c.lo - 55.5) / 18 * 760 + 20, (46.2 - c.la) / 9.4 * 470 + 25];
const hav = (a, b) => { const r = Math.PI / 180, dl = (b.la - a.la) * r, dg = (b.lo - a.lo) * r, x = Math.sin(dl / 2) ** 2 + Math.cos(a.la * r) * Math.cos(b.la * r) * Math.sin(dg / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
function jobInfo() {
  if (job.to === S.city) job.to = (S.city + 1) % CITIES.length;
  const a = CITIES[S.city], b = CITIES[job.to], c = CARGO[job.cargo], km = Math.max(20, Math.round(hav(a, b) * 1.25));
  return { from: a, to: b, ti: job.to, cargo: c, km, goal: clamp(Math.round(km * 12 / 100) * 100, 3000, 10000), reward: Math.round(km * c.pk) };
}
const ICON = {
  nav: '<svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z"/></svg>',
  garage: '<svg viewBox="0 0 24 24"><path d="M1 6h13v9H1zM14 9h5l4 4v2h-9zM5 15a2 2 0 1 0 .01 0zm13 0a2 2 0 1 0 .01 0z"/></svg>',
  settings: '<svg viewBox="0 0 24 24"><path d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L15 3h-4l-.4 3a7 7 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6a7.5 7.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 1.7 1l.4 3h4l.4-3a7 7 0 0 0 1.7-1l2.4 1 2-3.4zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg>',
  controls: '<svg viewBox="0 0 24 24"><path d="M6 8h12a4 4 0 0 1 4 4v3a3 3 0 0 1-5.5 1.5L15 15H9l-1.5 1.5A3 3 0 0 1 2 15v-3a4 4 0 0 1 4-4zm2 2v1H7v2h1v1h2v-1h1v-2h-1v-1zm8 1a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/></svg>'
};
const TABS = [['nav', 'Xarita'], ['garage', 'Garaj'], ['settings', 'Sozlamalar'], ['controls', 'Boshqaruv']];
const KN = { gas: 'Gaz', brake: 'Tormoz', left: 'Chapga', right: "O'ngga", hand: "Qo'l tormozi", horn: 'Signal', lights: 'Faralar', cam: 'Kamera', act: 'Shoxobcha / amal', pause: 'Pauza', radio: "Radio yoq / o'ch", next: "Keyingi qo'shiq", stn: 'Radio stansiyasi' };
const niceKey = c => c.replace('Key', '').replace('Arrow', '→ ').replace('Space', 'Probel').replace('→ Up', '↑').replace('→ Down', '↓').replace('→ Left', '←').replace('→ Right', '→');

function mapSVG() {
  const pts = OUT.map(p => proj({ la: p[0], lo: p[1] }).join(',')).join(' ');
  let m = `<svg viewBox="0 0 800 520" class="mapsvg"><defs><linearGradient id="rg" x1="0" x2="1"><stop offset="0" stop-color="#ff7a1a"/><stop offset="1" stop-color="#ffd27a"/></linearGradient></defs><polygon points="${pts}" class="land"/>`;
  const ji = inGame && G.job ? G.job : jobInfo(), a = proj(CITIES[inGame && G.job ? G.job.fi : S.city]), b = proj(CITIES[ji.ti]);
  m += `<path class="route" d="M${a[0]},${a[1]} Q${(a[0] + b[0]) / 2},${(a[1] + b[1]) / 2 - 40} ${b[0]},${b[1]}"/>`;
  CITIES.forEach((c, i) => {
    const [x, y] = proj(c), cur = i === (inGame && G.job ? G.job.fi : S.city), sel = i === ji.ti;
    m += `<g class="pin ${cur ? 'cur' : ''} ${sel ? 'sel' : ''}" data-city="${i}" transform="translate(${x},${y})"><path d="M0 0C-10-10-14-22 0-30 14-22 10-10 0 0Z"/><circle cy="-21" r="4"/><text y="16">${c.n}</text></g>`;
  });
  return m + '<text x="16" y="508" class="note">Sxematik xarita (chegaralar taxminiy)</text></svg>';
}
const seg = (o, opts, cur) => `<div class="seg">${opts.map(([v, l]) => `<button data-o="${o}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
const row = (l, c) => `<div class="srow"><span>${l}</span>${c}</div>`;
const sld = (o, l, mn, mx, v) => row(l, `<input type="range" min="${mn}" max="${mx}" step="0.05" value="${v}" data-s="${o}">`);

function bodyHTML(tab, ing) {
  if (tab === 'nav') {
    const ji = ing && G.job ? G.job : jobInfo(), lvl = 1 + Math.floor(S.xp / 500), dmg = ing ? Math.round(G.dmg) : 0;
    return `<div class="map">${mapSVG()}</div><aside class="card2">
      <div class="prof"><div><b>${S.nick}</b><small>Daraja ${lvl}</small></div>
      <svg class="av" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#3b3550"/><circle cx="32" cy="29" r="11" fill="#e0b48a"/><path d="M10 58c4-16 40-16 44 0z" fill="#f28c1a"/><path d="M19 25h26l-4-12H23z" fill="#ffd23d"/></svg></div>
      <div class="bal"><small>Hisob</small><b>${money(S.money)}</b></div>
      <div class="job"><div class="jh"><span>Joriy reys</span>${ing ? '<button id="jc" class="red">Bekor qilish</button>' : ''}</div>
        <h3>${ji.from.n} → ${ji.to.n}</h3>
        <div class="jb"><table><tr><td>Mukofot</td><td>${money(ji.reward)}</td></tr><tr><td>Jami masofa</td><td>${ji.km} km</td></tr>
        <tr><td>Narx / km</td><td>$${ji.cargo.pk}</td></tr><tr><td>Yuk shikasti</td><td>${dmg}%</td></tr></table>
        <svg class="trl" viewBox="0 0 220 110"><path d="M10 22L186 6l24 8v66L30 96 10 82z" fill="#aab0b8"/><path d="M186 6l24 8v66l-24-8z" fill="#8c929b"/><path d="M10 22L186 6v68L10 82z" fill="#c4c9d0"/><circle cx="46" cy="98" r="8" fill="#222"/><circle cx="72" cy="96" r="8" fill="#222"/></svg></div>
        <div class="chips">${CARGO.map((c, i) => `<button class="chip ${(ing ? CARGO.indexOf(ji.cargo) : job.cargo) === i ? 'on' : ''}" data-c="${i}" ${ing ? 'disabled' : ''}>${c.n}</button>`).join('')}</div>
        ${ing ? '' : '<p class="hint">Xaritadan manzilni tanlang va Davom etish tugmasini bosing.</p>'}</div></aside>`;
  }
  if (tab === 'garage') {
    const t = TRUCKS[S.sel], mt = (l, v) => `<span class="ml">${l}</span><div class="meter"><i style="width:${v}%"></i></div>`;
    return `<div class="gside"><h2>Yuk mashinasi</h2>
      ${TRUCKS.map((x, i) => `<button class="card ${S.sel === i ? 'sel' : ''} ${S.owned[i] ? '' : 'lock'}" data-t="${i}"><b>${x.name}</b><span>${S.owned[i] ? (S.sel === i ? 'Tanlangan' : 'Sizniki') : 'Sotib olish: ' + money(x.cost)}</span></button>`).join('')}
      ${mt('Quvvat', t.power / 1.7 * 100)}${mt('Tezlik', t.max / 150 * 100)}${mt("Yoqilg'i baki", t.fuel / 320 * 100)}
      <h2>Rang</h2><div class="sws">${COLORS.map((c, i) => `<button class="swatch ${S.col === i ? 'sel' : ''}" data-col="${i}" style="background:${c}"></button>`).join('')}</div></div>`;
  }
  if (tab === 'settings') {
    return `<div class="cols"><section><h2>Grafika</h2>
      ${row('Sifat', seg('q', [[0, 'Past'], [1, "O'rta"], [2, 'Yuqori']], S.opt.q))}
      ${row('Tuman', seg('fog', [[1, 'Yoqilgan'], [0, "O'chiq"]], S.opt.fog))}
      ${row('Qorong\'i chekkalar', seg('vig', [[1, 'Yoqilgan'], [0, "O'chiq"]], S.opt.vig))}
      ${row("Ko'rinish masofasi", seg('dist', [[600, 'Yaqin'], [1000, "O'rta"], [1500, 'Uzoq']], S.opt.dist))}
      ${row('Kamera', seg('cam', CAMS.map((c, i) => [i, c.n]), S.cam))}
      ${row('FPS ko\'rsatkichi', seg('fps', [[1, 'Ha'], [0, "Yo'q"]], S.opt.fps))}
      ${row('Birlik', seg('unit', [['kmh', 'km/soat'], ['mph', 'mph']], S.opt.unit))}</section>
      <section><h2>Ovoz va musiqa</h2>
      ${sld('sfx', 'Dvigatel va effektlar', 0, 1, S.opt.sfx)}${sld('mus', 'Musiqa', 0, 1, S.opt.mus)}
      ${row('Radio', seg('radio', [[1, 'Yoqilgan'], [0, "O'chiq"]], S.opt.radio))}
      <div class="srow"><button class="mini" id="addMus">Radio uchun qo'shiq qo'shish</button><button class="mini" id="addIntro">Kirish musiqasini tanlash</button><button class="mini" id="clrMus">Ro'yxatni tozalash</button></div>
      <p class="hint">Radioda ${radio.files.length} ta shaxsiy qo'shiq. Qo'shiqlarni o'z qurilmangizdan tanlaysiz, ular brauzerda saqlanadi. Qo'shiq qo'shilmasa, original musiqa chalinadi.</p></section></div>`;
  }
  return `<div class="cols"><section><h2>Tugmalar</h2>${Object.keys(KN).map(k => row(KN[k], `<button class="key ${rebind === k ? 'on' : ''}" data-kb="${k}">${rebind === k ? 'Tugma bosing...' : niceKey(S.kb[k])}</button>`)).join('')}
    <div class="srow"><button class="mini" id="kbReset">Standartga qaytarish</button></div></section>
    <section><h2>Sezgirlik</h2>${sld('sens', 'Rul sezgirligi', 0.5, 2, S.opt.sens)}
    <p class="hint">Gaz, tormoz va burilish uchun W A S D tugmalari ham ishlaydi. Telefonda ekrandagi tugmalardan foydalaning.</p></section></div>`;
}

function hub(tab, ing) {
  curTab = tab; inGame = !!ing; hubOpen = true;
  mode = tab === 'garage' && !ing ? 'garage' : 'hub';
  if (!ing && mode === 'hub' && G.run) demo();
  const h = $('hub'); h.classList.remove('hidden'); h.dataset.tab = tab; $('hud').classList.add('hidden'); $('end').classList.add('hidden');
  h.innerHTML = `<div class="tabs">${TABS.filter(t => !(ing && t[0] === 'garage')).map(t => `<button class="tab ${t[0] === tab ? 'on' : ''}" data-tab="${t[0]}">${ICON[t[0]]}<span>${t[1]}</span></button>`).join('')}<i></i><button class="mini" id="fs">To'liq ekran</button></div>
    <div class="body">${bodyHTML(tab, ing)}</div>
    <div class="foot"><button class="btn ghost" id="hL">${ing ? 'Reysni bekor qilish' : 'Bosh ekran'}</button><button class="btn cta" id="hR">${ing ? 'Davom etish' : "Yo'lga chiqish"}</button></div>`;
  h.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => hub(b.dataset.tab, ing));
  $('fs').onclick = () => { const d = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (d.requestFullscreen) d.requestFullscreen(); };
  h.querySelectorAll('[data-city]').forEach(p => p.onclick = () => { if (ing) return; const i = +p.dataset.city; if (i !== S.city) { job.to = i; hub('nav', false); } });
  h.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { if (!ing) { job.cargo = +b.dataset.c; hub('nav', false); } });
  h.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    const i = +b.dataset.t;
    if (!S.owned[i]) { if (S.money < TRUCKS[i].cost) return; S.money -= TRUCKS[i].cost; S.owned[i] = 1; }
    S.sel = i; T = TRUCKS[i]; save(); hub('garage', false);
  });
  h.querySelectorAll('[data-col]').forEach(b => b.onclick = () => { S.col = +b.dataset.col; save(); hub('garage', false); });
  h.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
    const o = b.dataset.o, v = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v;
    if (o === 'cam') S.cam = v; else S.opt[o] = v;
    if (o === 'q') applyQ();
    if (o === 'radio') { if (v && ing) radioPlay(); else if (!v) stopMusic(); else introMusic(); }
    save(); hub(curTab, ing);
  });
  h.querySelectorAll('[data-s]').forEach(r => { r.oninput = () => { S.opt[r.dataset.s] = +r.value; setMusVol(); }; r.onchange = save; });
  h.querySelectorAll('[data-kb]').forEach(b => b.onclick = () => { rebind = b.dataset.kb; hub(curTab, ing); });
  if ($('kbReset')) $('kbReset').onclick = () => { S.kb = Object.assign({}, KB0); save(); hub(curTab, ing); };
  if ($('addMus')) $('addMus').onclick = () => $('fileMusic').click();
  if ($('addIntro')) $('addIntro').onclick = () => $('fileIntro').click();
  if ($('clrMus')) $('clrMus').onclick = () => { radio.files = []; radio.st = 0; idbSet('tracks', []); hub(curTab, ing); };
  if ($('jc')) $('jc').onclick = abort;
  $('hL').onclick = ing ? abort : () => go(() => { hideHub(); mode = 'intro'; $('intro').classList.remove('hidden'); });
  $('hR').onclick = ing ? closePause : startMission;
}
const hideHub = () => { $('hub').classList.add('hidden'); hubOpen = false; };
function openPause() { paused = true; hub('settings', true); }
function closePause() { paused = false; hideHub(); mode = 'road'; $('hud').classList.remove('hidden'); }
function abort() { go(() => { paused = false; demo(); introMusic(); hub('nav', false); }); }
window.__yu = { hub };

/* ================= Reys ================= */
function startMission() {
  const ji = jobInfo(); ji.fi = S.city;
  go(() => {
    T = TRUCKS[S.sel]; G = newGame(); G.job = ji; G.cargo = ji.cargo; mode = 'road'; paused = false;
    G.goal = ji.goal; G.limit = G.time = ji.goal / 13 + 30;
    G.fuel = T.fuel * 0.7; G.run = true; G.lights = false; G.t = 1.0 + Math.random() * 3.5;
    for (let i = 0; i < 7; i++) spawn(true);
    hideHub(); $('end').classList.add('hidden'); $('hud').classList.remove('hidden');
    toast(`${ji.from.n} → ${ji.to.n}: ${ji.km} km`); radioPlay();
  });
}
function finish(ok, why) {
  G.run = false; if (og) og.gain.value = 0;
  let reward = 0; const ji = G.job;
  if (ok) {
    reward = Math.round(ji.reward * (1 + 0.5 * G.time / G.limit) * (1 - G.dmg / 150));
    S.money += reward; S.xp += ji.km; S.city = ji.ti; job.to = (S.city + 1) % CITIES.length;
  }
  save();
  const e = $('end'); e.classList.remove('hidden'); $('hud').classList.add('hidden');
  e.innerHTML = `<h1 class="${ok ? 'ok' : 'bad'}">${ok ? 'Yuk yetkazildi' : 'Reys muvaffaqiyatsiz'}</h1><p>${why}</p>
    <div class="stats"><span>Yo'nalish</span><b>${ji.from.n} → ${ji.to.n}</b>
    <span>Masofa</span><b>${(Math.min(G.pos, G.goal) / G.goal * ji.km).toFixed(0)} / ${ji.km} km</b>
    <span>Qolgan vaqt</span><b>${fmtT(G.time)}</b><span>Mashina holati</span><b>${Math.round(100 - G.dmg)}%</b>
    <span>Haq</span><b>${money(reward)}</b><span>Umumiy hisob</span><b>${money(S.money)}</b></div>
    <div class="row"><button class="btn" id="again">Yangi reys</button><button class="btn ghost" id="toMenu">Xarita</button></div>`;
  const back = () => go(() => { demo(); introMusic(); hub('nav', false); });
  $('again').onclick = back; $('toMenu').onclick = back;
}

/* ================= Trafik ================= */
function spawn(first) {
  const opp = Math.random() < 0.45, lane = (opp ? OPP : OWN)[Math.random() * 2 | 0];
  const z = G.pos + (first ? 150 : 700) + Math.random() * 900;
  if (G.cars.some(c => Math.abs(c.z - z) < 60 && c.x === lane)) return;
  const big = Math.random() < 0.3;
  G.cars.push({ z, x: lane, dir: opp ? -1 : 1, v: (opp ? 40 + Math.random() * 30 : 28 + Math.random() * 40) / 3.6, big,
    w: big ? 2.5 : 1.9, h: big ? 3.6 : 1.5, hit: 0,
    col: ['#e8e8e8', '#f2c400', '#2e8bff', '#d6336c', '#37b24d', '#8e5cf7'][Math.random() * 6 | 0] });
}

/* ================= Shoxobcha: o'tish va ichki sahna ================= */
const stNear = () => { const z = Math.round(G.pos / 2500) * 2500; return z > 0 && Math.abs(z - G.pos) < 90; };
function act() {
  if (tr) return;
  if (mode === 'road' && G.run && !paused && stNear() && G.speed < 6) {
    go(() => {
      mode = 'station'; $('hud').classList.add('hidden'); toast('');
      ST = { x: 368, face: 1, ph: 0, mv: 0, act: null, fueled: 0, msg: '', msgT: 0 };
    });
  } else if (mode === 'station') {
    if (ST.act) { ST.act = null; return; }
    const it = INTS.find(i => Math.abs(i.x - ST.x) < i.r); if (it) it.fn();
  }
}
const smsg = t => { ST.msg = t; ST.msgT = 2.4; };
function leave() {
  save();
  go(() => { mode = 'road'; $('hud').classList.remove('hidden'); G.speed = 0; G.lock = true; toast(ZN[zoneAt(G.pos)]); });
}
function startAct(a) {
  if (a === 'fuel' && G.fuel >= T.fuel - 0.5) return smsg("Bak to'la");
  if (a === 'repair' && G.dmg < 0.5) return smsg('Mashina soz holatda');
  if (S.money < 1) return smsg('Pul yetmaydi');
  ST.act = a; ST.x = a === 'fuel' ? 448 : 830; ST.face = 1;
}
function drink() { if (S.money < 10) return smsg('Pul yetmaydi'); S.money -= 10; G.time += 20; smsg("Energetik ichimlik: +20 soniya"); }
const INTS = [
  { x: 368, r: 34, t: "E — mashinaga o'tirish va yo'lga chiqish", fn: leave },
  { x: 448, r: 34, t: "E — yoqilg'i quyish ($2 / litr)", fn: () => startAct('fuel') },
  { x: 700, r: 40, t: 'E — energetik ichimlik ($10, +20 soniya)', fn: drink },
  { x: 830, r: 42, t: "E — ta'mirlash ($12 / 1%)", fn: () => startAct('repair') }
];
function updateStation(dt) {
  const d = tr ? 0 : inL();
  if (ST.act && d) ST.act = null;
  if (!ST.act) ST.x = clamp(ST.x + d * 150 * dt, 70, 910);
  ST.mv = d && !ST.act ? 1 : 0; if (d && !ST.act) ST.face = d; ST.ph += ST.mv * dt * 11;
  if (ST.act === 'fuel') {
    const add = Math.min(T.fuel - G.fuel, 26 * dt, S.money / 2);
    if (add <= 0.001) { ST.act = null; smsg('Tayyor'); } else { G.fuel += add; S.money -= add * 2; ST.fueled += add; }
  } else if (ST.act === 'repair') {
    const dd = Math.min(G.dmg, 14 * dt, S.money / 12);
    if (dd <= 0.001) { ST.act = null; smsg('Tayyor'); } else { G.dmg -= dd; S.money -= dd * 12; }
  }
  ST.msgT -= dt; G.t += 0.02 * dt;
}

/* ================= Yo'l yangilanishi ================= */
function update(dt) {
  if (!G.run) { G.pos += 14 * dt; G.bg -= curve(G.pos) * 14 * dt * 9000; return; }
  G.t += 0.02 * dt;
  const th = dn('gas') ? 1 : 0, br = dn('brake') ? 1 : 0, hb = dn('hand') ? 1 : 0;
  G.st += (inL() - G.st) * Math.min(1, dt * 7);
  const off = Math.abs(G.x) > R * 0.96, load = 1 - CARGO.indexOf(G.cargo) * 0.05;
  if (th && G.fuel > 0) G.speed += 15 * T.power * load * (1 - G.speed / T.max) * dt * (G.speed < 5 ? 1.8 : 1);
  if (br) G.speed -= 55 * dt;
  if (hb) G.speed -= 90 * dt;
  G.speed -= (2 + G.speed * 0.025) * dt;
  if (off) G.speed -= (18 + G.speed * 0.5) * dt;
  G.speed = clamp(G.speed, 0, T.max);
  const v = G.speed / 3.6;
  G.pos += v * dt;
  G.x += G.st * dt * (1.5 + Math.min(v, 25) * 0.16) * S.opt.sens * (v > 0.5 ? 1 : 0);
  G.x -= curve(G.pos) * v * v * dt * 4;
  G.bg -= curve(G.pos) * v * dt * 9000;
  if (Math.abs(G.x) > R + 2.3 && G.cool <= 0) {
    G.dmg += 4 + G.speed * 0.12; G.speed *= 0.45; G.x = Math.sign(G.x) * (R - 0.5); G.shake = 1; G.cool = 1; crashSound(); toast("Yo'ldan chiqib ketdingiz!");
  }
  if (off && G.speed > 20) G.dmg += dt * 0.5;
  G.cool -= dt; G.shake = Math.max(0, G.shake - dt * 2.5);
  G.fuel = Math.max(0, G.fuel - (0.02 + th * (0.1 + G.speed * 0.0035)) * dt * (0.8 + T.power * 0.2));
  const z = zoneAt(G.pos + 1); if (z !== G.zone) { if (G.zone >= 0) toast(ZN[z]); G.zone = z; }
  if (stNear()) {
    if (G.speed < 6 && !G.lock) toast("E — shoxobchaga kirish");
  } else G.lock = false;
  G.cars.forEach(c => {
    c.z += c.v * dt * c.dir; c.hit -= dt;
    const dz = c.z - G.pos;
    if (c.hit <= 0 && dz > -2 && dz < 13 && Math.abs(c.x - G.x) < (c.w + 2.5) / 2) {
      if (c.dir < 0) { const rel = G.speed + c.v * 3.6; G.dmg += 8 + rel * 0.4; G.speed *= 0.3; c.z = G.pos - 30; toast("Qarshi yo'l bilan to'qnashuv!"); }
      else { const rel = Math.max(0, G.speed - c.v * 3.6); G.dmg += 3 + rel * 0.35; G.speed = Math.min(G.speed, c.v * 3.6 * 0.8); c.z = G.pos + 14; toast("To'qnashuv!"); }
      G.shake = 1; c.hit = 1; crashSound();
    }
  });
  G.cars = G.cars.filter(c => c.z > G.pos - 40 && c.z < G.pos + 2000);
  while (G.cars.length < 8) { const n = G.cars.length; spawn(); if (G.cars.length === n && Math.random() < 0.5) break; }
  G.time -= dt; engineSound(th);
  if (G.pos >= G.goal) finish(true, `Siz ${G.cargo.n.toLowerCase()} yukini manzilga yetkazdingiz.`);
  else if (G.dmg >= 100) finish(false, 'Yuk mashinasi butunlay shikastlandi.');
  else if (G.fuel <= 0 && G.speed < 1) finish(false, "Yoqilg'i tugadi. Shoxobchada to'xtab oling.");
  else if (G.time <= 0) finish(false, 'Vaqt tugadi. Yuk kechikdi.');
}

/* ================= Chizish: umumiy ================= */
const glows = [], lit = [];
let light = 1;
function drawSky(bottom) {
  const grd = g.createLinearGradient(0, 0, 0, bottom);
  grd.addColorStop(0, rgb(lerpC([6, 10, 30], [64, 140, 225], light)));
  grd.addColorStop(0.7, rgb(lerpC([30, 28, 58], [180, 218, 244], light)));
  grd.addColorStop(1, rgb(lerpC([70, 44, 60], [214, 232, 242], light)));
  g.fillStyle = grd; g.fillRect(0, 0, W, bottom);
  const s = Math.sin(G.t), sx = W * (0.5 + 0.38 * Math.cos(G.t));
  g.save(); g.beginPath(); g.rect(0, 0, W, bottom); g.clip();
  if (s > -0.2) {
    const sy = bottom - 10 - s * 150, gl = g.createRadialGradient(sx, sy, 0, sx, sy, 120);
    gl.addColorStop(0, 'rgba(255,220,140,.55)'); gl.addColorStop(1, 'rgba(255,220,140,0)');
    g.fillStyle = gl; g.fillRect(sx - 120, sy - 120, 240, 240);
    g.fillStyle = '#fff1b8'; g.beginPath(); g.arc(sx, sy, 24, 0, 7); g.fill();
  }
  if (s < 0.2) {
    g.fillStyle = '#e9edf5'; g.beginPath(); g.arc(W - sx, bottom - 10 + s * 150, 17, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 45; i++) g.fillRect(hash(i) * W, hash(i + 99) * bottom * 0.6, 1.5, 1.5);
  }
  g.fillStyle = `rgba(255,255,255,${0.1 + 0.5 * light})`;
  for (let i = 0; i < 6; i++) {
    const cx = ((hash(i + 40) * W * 1.4 + G.bg * 0.05 + G.t * 8) % (W * 1.4)) - 80, cy = 30 + hash(i + 70) * bottom * 0.4;
    for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse(cx + j * 26, cy + (j % 2) * 5, 34, 11, 0, 0, 7); g.fill(); }
  }
  g.restore();
}
function skyline(base, col1, col2, off) {
  [[col1, 0.2, 52, 78], [col2, 0.5, 30, 56]].forEach(([c, sp, w, mh], li) => {
    g.fillStyle = c;
    const o = off * sp;
    for (let x = -w; x < W + w; x += w) {
      const id = Math.floor((x + o) / w), h = 24 + hash(id + li * 50) * mh, px = x - ((o % w) + w) % w;
      g.fillRect(px, base - h, w - 2, h);
      if (li === 0 && 1 - light > 0.3) for (let r = 0; r < h / 9 && lit.length < 900; r++) for (let q = 0; q < 3; q++)
        if (hash(id * 9 + r * 3 + q) > 0.6) lit.push([px + 6 + q * (w / 3.4), base - h + 6 + r * 9, 4, 4]);
    }
  });
}
function mount(o, amp, base, col) {
  g.fillStyle = col; g.beginPath(); g.moveTo(0, HY);
  for (let x = 0; x <= W; x += 12) { const u = x + o; g.lineTo(x, HY - base - amp * (Math.sin(u / 90) * 0.5 + Math.sin(u / 37 + 2) * 0.3 + Math.sin(u / 190 + 1) * 0.6 + 0.8) / 2); }
  g.lineTo(W, HY); g.fill();
}
function finishLayer(after) {
  const dark = 0.62 * (1 - light);
  if (dark > 0.02) { g.fillStyle = `rgba(2,6,28,${dark})`; g.fillRect(0, 0, W, H); }
  g.globalCompositeOperation = 'lighter';
  if (after) after();
  glows.forEach(([x, y, r, c]) => {
    const rg = g.createRadialGradient(x, y, 0, x, y, r * 2.2);
    rg.addColorStop(0, `rgba(${c},.55)`); rg.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = rg; g.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
  });
  g.globalCompositeOperation = 'source-over';
  if (dark > 0.1) { g.fillStyle = 'rgba(255,214,130,.92)'; lit.forEach(q => g.fillRect(q[0], q[1], q[2], q[3])); }
}
function vignette() {
  if (!S.opt.vig) return;
  const v = g.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 640);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.42)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
}
function wheel(cx, cy, r) {
  g.fillStyle = '#141518'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.fillStyle = '#9aa0aa'; g.beginPath(); g.arc(cx, cy, r * 0.48, 0, 7); g.fill();
  g.fillStyle = '#51555d'; g.beginPath(); g.arc(cx, cy, r * 0.18, 0, 7); g.fill();
}
function truckSide(x, gy, col, headlight) {
  g.fillStyle = '#e6e9ee'; g.fillRect(x, gy - 190, 250, 140);
  g.fillStyle = col; g.fillRect(x, gy - 112, 250, 18);
  g.fillStyle = '#c3c7cf'; g.fillRect(x, gy - 190, 250, 6);
  g.fillStyle = '#9ea2ac'; for (let i = 1; i < 5; i++) g.fillRect(x + i * 50, gy - 184, 2, 134);
  g.fillStyle = '#202226'; g.fillRect(x, gy - 50, 372, 16);
  g.fillStyle = '#b8bcc4'; g.fillRect(x + 262, gy - 228, 8, 60);
  g.fillStyle = col; g.beginPath();
  g.moveTo(x + 260, gy - 50); g.lineTo(x + 260, gy - 172); g.lineTo(x + 332, gy - 186); g.lineTo(x + 372, gy - 118); g.lineTo(x + 372, gy - 50); g.fill();
  g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + 260, gy - 74, 112, 24);
  g.fillStyle = '#243247'; g.beginPath(); g.moveTo(x + 298, gy - 166); g.lineTo(x + 330, gy - 174); g.lineTo(x + 358, gy - 126); g.lineTo(x + 298, gy - 126); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.strokeRect(x + 272, gy - 164, 52, 112);
  g.fillStyle = '#d0d3d9'; g.fillRect(x + 312, gy - 112, 8, 4);
  g.fillStyle = '#8f949d'; g.fillRect(x + 282, gy - 50, 72, 22); g.fillStyle = '#6d727b'; g.fillRect(x + 345, gy - 46, 8, 14);
  g.fillStyle = '#25272c'; g.fillRect(x + 368, gy - 66, 10, 18);
  g.fillStyle = '#fff3b0'; g.fillRect(x + 364, gy - 98, 8, 14);
  if (headlight) glows.push([x + 372, gy - 90, 26, '255,240,170']);
  wheel(x + 40, gy - 24, 24); wheel(x + 88, gy - 24, 24); wheel(x + 292, gy - 24, 24); wheel(x + 342, gy - 24, 24);
}

/* ================= Chizish: yo'l ================= */
const offs = new Float32Array(K + 2);
function drawRoad() {
  let dx = 0, off = 0, prev = D / (K + 1);
  for (let k = K; k >= 1; k--) { const z = D / k, dz = z - prev; prev = z; dx += curve(G.pos + z) * dz; off += dx * dz; offs[k] = off; }
  for (let k = 1; k <= K; k++) {
    const z = D / k, wz = G.pos + z, y = HY + k, s = k / CH, zi = zoneAt(wz), c = ZC[zi];
    const cx = W / 2 + (offs[k] - camX) * s, hw = R * s, band = Math.floor(wz / 22) & 1;
    g.fillStyle = band ? c.ga : c.gb; g.fillRect(0, y, W, 1.4);
    if (zi === 1) { const sw = hw * (1 + 3.5 / R); g.fillStyle = band ? '#92959b' : '#8c8f95'; g.fillRect(cx - sw, y, sw * 2, 1.4); }
    g.fillStyle = band ? c.ka : c.kb; g.fillRect(cx - hw * 1.1, y, hw * 2.2, 1.4);
    g.fillStyle = band ? c.ra : c.rb; g.fillRect(cx - hw, y, hw * 2, 1.4);
    const lw = Math.max(1, 0.14 * s);
    g.fillStyle = '#f2f2f2';
    g.fillRect(cx - (R - 0.5) * s, y, lw, 1.4); g.fillRect(cx + (R - 0.5) * s - lw, y, lw, 1.4);
    if ((Math.floor(wz / 6) & 1) === 0) { g.fillRect(cx - 3.75 * s, y, lw, 1.4); g.fillRect(cx + 3.75 * s, y, lw, 1.4); }
    g.fillStyle = '#e8b400'; g.fillRect(cx - 0.3 * s, y, lw, 1.4); g.fillRect(cx + 0.15 * s, y, lw, 1.4);
    if (zi === 1 && wz % 260 < 6) { g.fillStyle = '#f2f2f2'; for (let i = -7; i < 7; i++) g.fillRect(cx + (i * 1.1 + 0.2) * s, y, 0.6 * s, 1.4); }
  }
}
function drawCar(c, cx, y, k) {
  const w = c.w * k / CH, h = c.h * k / CH;
  g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(cx - w * 0.55, y - h * 0.05, w * 1.1, h * 0.08);
  if (c.big) {
    g.fillStyle = '#dde1e6'; g.fillRect(cx - w / 2, y - h, w, h * 0.82);
    g.fillStyle = c.col; g.fillRect(cx - w / 2, y - h * 0.4, w, h * 0.08);
    g.fillStyle = '#b4b8c0'; g.fillRect(cx - 1, y - h, Math.max(1, w * 0.01), h * 0.82);
  } else {
    g.fillStyle = c.col; g.fillRect(cx - w / 2, y - h * 0.62, w, h * 0.5); g.fillRect(cx - w * 0.36, y - h, w * 0.72, h * 0.4);
    g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(cx - w * 0.36, y - h, w * 0.72, h * 0.05);
    g.fillStyle = '#1b2230'; g.fillRect(cx - w * 0.3, y - h * 0.94, w * 0.6, h * 0.26);
  }
  g.fillStyle = '#25272c'; g.fillRect(cx - w / 2, y - h * 0.2, w, h * 0.1);
  g.fillStyle = '#111'; g.fillRect(cx - w / 2, y - h * 0.16, w * 0.14, h * 0.16); g.fillRect(cx + w * 0.36, y - h * 0.16, w * 0.14, h * 0.16);
  const fr = c.dir < 0; g.fillStyle = fr ? '#fff6c8' : '#e33'; g.fillRect(cx - w * 0.46, y - h * 0.4, w * 0.16, h * 0.1); g.fillRect(cx + w * 0.3, y - h * 0.4, w * 0.16, h * 0.1);
  glows.push([cx - w * 0.38, y - h * 0.35, w * 0.18, fr ? '255,240,190' : '255,60,50'], [cx + w * 0.38, y - h * 0.35, w * 0.18, fr ? '255,240,190' : '255,60,50']);
}
function drawTree(cx, y, k, id) {
  const w = 4.5 * k / CH, h = 8 * k / CH;
  g.fillStyle = '#4a3320'; g.fillRect(cx - w * 0.05, y - h * 0.45, w * 0.1, h * 0.45);
  g.fillStyle = hash(id) > 0.5 ? '#1f6b34' : '#2a8a45';
  g.beginPath(); g.ellipse(cx, y - h * 0.65, w * 0.42, h * 0.36, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.ellipse(cx - w * 0.12, y - h * 0.74, w * 0.2, h * 0.16, 0, 0, 7); g.fill();
}
function drawCactus(cx, y, k, id) {
  const s = k / CH, c = hash(id) > 0.4;
  g.fillStyle = '#3f7a45'; g.fillRect(cx - 0.3 * s, y - 3.4 * s, 0.6 * s, 3.4 * s);
  if (c) { g.fillRect(cx - 1.2 * s, y - 2.4 * s, 0.5 * s, 1.3 * s); g.fillRect(cx - 1.2 * s, y - 2.4 * s, 1 * s, 0.4 * s); g.fillRect(cx + 0.7 * s, y - 2.8 * s, 0.5 * s, 1.3 * s); g.fillRect(cx + 0.3 * s, y - 2.8 * s, 0.9 * s, 0.4 * s); }
}
function drawRock(cx, y, k, id) {
  const s = k / CH; g.fillStyle = hash(id) > 0.5 ? '#8a6e55' : '#7b6350';
  g.beginPath(); g.ellipse(cx, y - 0.7 * s, (1.4 + hash(id + 3)) * s, (1 + hash(id + 5) * 0.8) * s, 0, 0, 7); g.fill();
}
function drawBuilding(cx, y, k, o) {
  const w = o.w * k / CH, h = o.h * k / CH, x0 = cx - w / 2, night = 1 - light;
  g.fillStyle = o.col; g.fillRect(x0, y - h, w, h);
  g.fillStyle = 'rgba(0,0,0,.2)'; if (o.lat > 0) g.fillRect(x0, y - h, w * 0.08, h); else g.fillRect(x0 + w * 0.92, y - h, w * 0.08, h);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x0, y - h, w, Math.max(2, h * 0.012));
  const cols = Math.max(2, Math.floor(o.w / 3.4)), rows = Math.floor(o.h / 3.6), cw = w / cols, rh = h / rows;
  if (cw > 5) {
    for (let r = 0; r < rows; r++) {
      const wy = y - h + r * rh + rh * 0.22; if (wy < -rh || wy > H) continue;
      for (let q = 0; q < cols; q++) {
        const on = hash(o.id * 37 + r * 13 + q) > 0.58, wx = x0 + q * cw + cw * 0.2;
        g.fillStyle = on && night > 0.2 ? '#2a2f3a' : 'rgba(150,185,215,.85)';
        g.fillRect(wx, wy, cw * 0.6, rh * 0.55);
        if (on && night > 0.2 && lit.length < 1500) lit.push([wx, wy, cw * 0.6, rh * 0.55]);
      }
    }
  } else { g.fillStyle = 'rgba(140,175,205,.3)'; for (let r = 0; r < rows; r += 2) g.fillRect(x0 + w * 0.1, y - h + r * rh, w * 0.8, rh * 0.5); }
  if (o.h > 70) { g.fillStyle = '#666'; g.fillRect(cx - 1, y - h - 9 * k / CH, 2, 9 * k / CH); }
}
function drawLamp(cx, y, k, o) {
  const s = k / CH, d = o.lat > 0 ? -1 : 1;
  g.fillStyle = '#3a3d44'; g.fillRect(cx - 0.12 * s, y - 7.5 * s, 0.24 * s, 7.5 * s); g.fillRect(cx, y - 7.5 * s, d * 1.6 * s, 0.2 * s);
  if (1 - light > 0.15) glows.push([cx + d * 1.5 * s, y - 7.3 * s, Math.max(3, 1.1 * s), '255,205,120']);
}
function drawStation(cx, y, k) {
  const s = k / CH;
  g.fillStyle = '#dcd8cc'; g.fillRect(cx - 5 * s, y - 3.5 * s, 8 * s, 3.5 * s);
  g.fillStyle = '#9fc3dc'; g.fillRect(cx - 4.2 * s, y - 2.8 * s, 3.4 * s, 1.6 * s);
  g.fillStyle = '#8a8e96'; g.fillRect(cx - 9.5 * s, y - 5 * s, 0.5 * s, 5 * s); g.fillRect(cx - 1.5 * s, y - 5 * s, 0.5 * s, 5 * s);
  g.fillStyle = '#e8e8e8'; g.fillRect(cx - 11 * s, y - 5.8 * s, 12 * s, 0.9 * s);
  g.fillStyle = '#c63a2f'; g.fillRect(cx - 11 * s, y - 5.8 * s, 12 * s, 0.35 * s);
  g.fillStyle = '#d6d6d6'; g.fillRect(cx - 7 * s, y - 1.6 * s, 0.9 * s, 1.6 * s); g.fillRect(cx - 4 * s, y - 1.6 * s, 0.9 * s, 1.6 * s);
  g.fillStyle = '#c63a2f'; g.fillRect(cx + 4.5 * s, y - 9 * s, 0.4 * s, 9 * s); g.fillRect(cx + 3 * s, y - 10.5 * s, 3.4 * s, 1.6 * s);
  if (1 - light > 0.1) glows.push([cx + 4.7 * s, y - 9.7 * s, Math.max(4, 2 * s), '255,230,150'], [cx - 5 * s, y - 5.2 * s, Math.max(4, 3 * s), '255,240,200']);
  if (s > 2.5) { g.fillStyle = '#fff'; g.font = `700 ${0.9 * s}px sans-serif`; g.textAlign = 'center'; g.fillText("YOQILG'I", cx + 4.7 * s, y - 9.4 * s); }
}
function drawArch(cx, y, k) {
  const s = k / CH, hw = (R + 1) * s;
  g.fillStyle = '#ddd'; g.fillRect(cx - hw - 0.4 * s, y - 7 * s, 0.8 * s, 7 * s); g.fillRect(cx + hw - 0.4 * s, y - 7 * s, 0.8 * s, 7 * s);
  g.fillStyle = '#ffb000'; g.fillRect(cx - hw - 0.4 * s, y - 7.4 * s, hw * 2 + 0.8 * s, 1.6 * s);
  if (s > 2) { g.fillStyle = '#14110a'; g.font = `700 ${1.1 * s}px sans-serif`; g.textAlign = 'center'; g.fillText('MANZIL', cx, y - 6.3 * s); }
}
function drawSprites() {
  const list = [];
  G.cars.forEach(c => list.push({ dz: c.z - G.pos, k: 'car', c, lat: c.x }));
  const j0 = Math.ceil((G.pos + 8) / 40), sj = Math.ceil(G.pos / 2500) * 2500;
  for (let j = j0; j * 40 - G.pos < S.opt.dist; j++) {
    const z = j * 40, dz = z - G.pos, zi = zoneAt(z), h1 = hash(j), h2 = hash(j + 500);
    if (zi === 0) {
      if (h1 > 0.25) list.push({ dz, k: 'tree', lat: -(R + 3 + h1 * 12), id: j });
      if (h2 > 0.3) list.push({ dz, k: 'tree', lat: R + 3 + h2 * 12, id: j + 7000 });
    } else if (zi === 2) {
      if (h1 > 0.7) list.push({ dz, k: 'cactus', lat: -(R + 3 + h1 * 14), id: j });
      if (h2 > 0.65) list.push({ dz, k: 'rock', lat: R + 3 + h2 * 14, id: j + 90 });
    } else {
      [-1, 1].forEach((sd, i) => {
        if (i === 1 && sj - z > -60 && sj - z < 60) return;
        const w = 22 + hash(j + i * 11) * 12, hh = 26 + hash(j * 3 + i) * 84;
        list.push({ dz, k: 'bld', lat: sd * (R + 8 + w / 2), w, h: hh, col: BCOL[(hash(j + i * 5) * 7) | 0], id: j * 2 + i });
        if (j % 2 === 0) list.push({ dz, k: 'lamp', lat: sd * (R + 1.2) });
      });
    }
  }
  if (sj - G.pos < 1500) list.push({ dz: sj - G.pos, k: 'stn', lat: R + 12 });
  if (G.run && G.goal - G.pos < 1500) list.push({ dz: G.goal - G.pos, k: 'arch', lat: 0 });
  list.sort((a, b) => b.dz - a.dz);
  list.forEach(o => {
    if (o.dz < D / K) return;
    const k = D / o.dz, kk = clamp(Math.round(k), 1, K), y = HY + k, cx = W / 2 + (offs[kk] + o.lat - camX) * k / CH;
    if (cx < -400 || cx > W + 400) return;
    g.globalAlpha = clamp(0.25 + k / 8, 0, 1);
    if (o.k === 'car') drawCar(o.c, cx, y, k);
    else if (o.k === 'tree') drawTree(cx, y, k, o.id);
    else if (o.k === 'cactus') drawCactus(cx, y, k, o.id);
    else if (o.k === 'rock') drawRock(cx, y, k, o.id);
    else if (o.k === 'bld') drawBuilding(cx, y, k, o);
    else if (o.k === 'lamp') drawLamp(cx, y, k, o);
    else if (o.k === 'stn') drawStation(cx, y, k);
    else drawArch(cx - o.lat * k / CH, y, k);
  });
  g.globalAlpha = 1;
}
function drawTruck(braking) {
  const bob = G.run ? Math.sin(G.pos * 0.9) * G.speed * 0.006 : 0, sh = G.shake * (Math.random() - 0.5) * 8, col = tc();
  const ts = CAMS[S.cam || 0].ts; g.save(); g.translate(W / 2 + sh, H + bob); g.rotate(G.st * 0.012); g.scale(ts, ts);
  g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(-128, -18, 256, 18);
  g.fillStyle = '#b8bcc4'; g.fillRect(-72, -276, 6, 70); g.fillRect(66, -276, 6, 70);
  g.fillStyle = col; g.fillRect(-60, -250, 120, 52);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-60, -250, 120, 8);
  g.fillStyle = '#1b2230'; g.fillRect(-46, -240, 92, 16);
  g.fillStyle = '#888c95'; g.fillRect(-86, -228, 9, 36); g.fillRect(77, -228, 9, 36);
  g.fillStyle = '#d3d6dc'; g.beginPath(); g.moveTo(-98, -200); g.lineTo(98, -200); g.lineTo(82, -226); g.lineTo(-82, -226); g.fill();
  g.fillStyle = '#eceef2'; g.fillRect(-98, -200, 196, 152);
  g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(-98, -200, 8, 152); g.fillRect(90, -200, 8, 152);
  g.fillStyle = col; g.fillRect(-98, -124, 196, 16);
  g.fillStyle = '#b9bdc6'; g.fillRect(-1.5, -200, 3, 152);
  g.fillStyle = '#7a7e88'; g.fillRect(-14, -132, 8, 22); g.fillRect(6, -132, 8, 22);
  g.fillStyle = '#ff9d00'; for (let i = 0; i < 5; i++) g.fillRect(-90 + i * 40, -206, 14, 4);
  g.fillStyle = '#e8e8e8'; for (let i = 0; i < 12; i++) if (i % 2 === 0) g.fillRect(-96 + i * 16, -60, 16, 8);
  g.fillStyle = '#c33'; for (let i = 0; i < 12; i++) if (i % 2) g.fillRect(-96 + i * 16, -60, 16, 8);
  g.fillStyle = '#25272c'; g.fillRect(-98, -50, 196, 14);
  g.fillStyle = '#f4f4f4'; g.fillRect(-24, -48, 48, 10); g.fillStyle = '#2b4b9b'; g.fillRect(-24, -48, 6, 10);
  g.fillStyle = '#111'; [-126, 102].forEach(x => g.fillRect(x, -64, 24, 64));
  g.fillStyle = '#0c0c0d'; g.fillRect(-92, -34, 24, 28); g.fillRect(68, -34, 24, 28);
  g.fillStyle = braking ? '#ff3030' : '#a02020'; g.fillRect(-94, -76, 24, 16); g.fillRect(70, -76, 24, 16);
  g.fillStyle = '#ffb000'; g.fillRect(-94, -92, 24, 6); g.fillRect(70, -92, 24, 6);
  g.restore();
  glows.push([W / 2 - 82 * ts + sh, H - 68 * ts, 22 * ts, braking ? '255,40,40' : '200,30,30'], [W / 2 + 82 * ts + sh, H - 68 * ts, 22 * ts, braking ? '255,40,40' : '200,30,30']);
}
function drawCab() {
  const sh = G.shake * (Math.random() - 0.5) * 6, bob = G.run ? Math.sin(G.pos * 1.1) * G.speed * 0.004 : 0;
  g.save(); g.translate(sh, bob);
  g.fillStyle = '#101216'; g.fillRect(0, 0, W, 22);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(92, 0); g.lineTo(26, H - 110); g.lineTo(0, H - 90); g.fill();
  g.beginPath(); g.moveTo(W, 0); g.lineTo(W - 92, 0); g.lineTo(W - 26, H - 110); g.lineTo(W, H - 90); g.fill();
  g.fillStyle = '#1b1e24'; g.fillRect(W / 2 - 74, 22, 148, 40); g.fillStyle = '#313845'; g.fillRect(W / 2 - 68, 27, 136, 30);
  const d = g.createLinearGradient(0, H - 175, 0, H); d.addColorStop(0, '#2a2d34'); d.addColorStop(1, '#0c0d10');
  g.fillStyle = d; g.beginPath(); g.moveTo(0, H); g.lineTo(0, H - 95); g.quadraticCurveTo(W / 2, H - 175, W, H - 95); g.lineTo(W, H); g.fill();
  const cx = W / 2 - 40, cy = H - 128;
  [[cx - 95, G.speed / T.max, '#ffb000'], [cx + 95, G.fuel / T.fuel, '#3ecf6e']].forEach(([x, v, c]) => {
    g.fillStyle = '#0a0b0d'; g.beginPath(); g.arc(x, cy, 36, 0, 7); g.fill();
    g.strokeStyle = '#444'; g.lineWidth = 4; g.beginPath(); g.arc(x, cy, 29, Math.PI * 0.75, Math.PI * 2.25); g.stroke();
    g.strokeStyle = c; g.beginPath(); g.arc(x, cy, 29, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * clamp(v, 0, 1))); g.stroke();
  });
  g.fillStyle = '#f2efe6'; g.font = '700 20px sans-serif'; g.textAlign = 'center';
  g.fillText(Math.round(G.speed * (S.opt.unit === 'mph' ? 0.621 : 1)), cx - 95, cy + 7);
  g.font = '600 11px sans-serif'; g.fillText("yoqilg'i", cx + 95, cy + 5);
  g.save(); g.translate(cx, H + 28); g.rotate(G.st * 0.7);
  g.strokeStyle = '#0d0e11'; g.lineWidth = 20; g.beginPath(); g.ellipse(0, 0, 175, 105, 0, 0, 7); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, -2, 168, 98, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  g.fillStyle = '#0d0e11'; g.fillRect(-175, -8, 350, 16); g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill();
  g.restore(); g.restore();
}
function renderRoad() {
  glows.length = 0; lit.length = 0;
  light = clamp(0.5 + 0.8 * Math.sin(G.t), 0, 1);
  const cm = CAMS[S.cam || 0]; CH = cm.ch; D = CH * 600; camX = G.x + cm.dx;
  drawSky(HY);
  const zb = zoneAt(G.pos + 700);
  if (zb === 1) skyline(HY, rgb(lerpC([14, 18, 30], [120, 140, 160], light)), rgb(lerpC([20, 24, 38], [150, 168, 186], light)), G.bg * 0.6);
  else if (zb === 2) { mount(G.bg * 0.15, 50, 10, rgb(lerpC([30, 20, 26], [200, 150, 110], light))); mount(G.bg * 0.35 + 300, 34, 0, rgb(lerpC([36, 24, 24], [214, 170, 118], light))); }
  else { mount(G.bg * 0.15, 60, 14, rgb(lerpC([14, 20, 34], [120, 150, 175], light))); mount(G.bg * 0.35 + 300, 42, 0, rgb(lerpC([12, 24, 30], [76, 112, 100], light))); }
  drawRoad(); drawSprites();
  const fc = lerpC([24, 30, 56], [205, 225, 238], light).map(v => v | 0).join(','), fg = g.createLinearGradient(0, HY - 30, 0, HY + 90);
  fg.addColorStop(0, `rgba(${fc},0)`); fg.addColorStop(0.35, `rgba(${fc},.6)`); fg.addColorStop(1, `rgba(${fc},0)`);
  if (S.opt.fog) { g.fillStyle = fg; g.fillRect(0, HY - 30, W, 120); }
  if (cm.cab) drawCab(); else drawTruck(G.run && (dn('brake') || dn('hand')));
  finishLayer(() => {
    if (G.lights) {
      const lg = g.createLinearGradient(0, H - 100, 0, HY + 20);
      lg.addColorStop(0, 'rgba(255,240,180,.34)'); lg.addColorStop(1, 'rgba(255,240,180,0)');
      g.fillStyle = lg; g.beginPath(); g.moveTo(W / 2 - 90, H - 100); g.lineTo(W / 2 + 90, H - 100); g.lineTo(W / 2 + 300, HY + 20); g.lineTo(W / 2 - 300, HY + 20); g.fill();
    }
  });
  vignette();
}

/* ================= Chizish: garaj ================= */
function renderGarage() {
  glows.length = 0; lit.length = 0; light = 0.2;
  const wl = g.createLinearGradient(0, 0, 0, 400); wl.addColorStop(0, '#0e1013'); wl.addColorStop(1, '#2a2d34');
  g.fillStyle = wl; g.fillRect(0, 0, W, 400);
  g.fillStyle = 'rgba(255,255,255,.04)'; for (let x = 0; x < W; x += 120) g.fillRect(x, 0, 3, 400);
  const fl = g.createLinearGradient(0, 400, 0, H); fl.addColorStop(0, '#26282e'); fl.addColorStop(1, '#0b0c0e');
  g.fillStyle = fl; g.fillRect(0, 400, W, H - 400);
  g.fillStyle = '#ffb000'; g.fillRect(0, 398, W, 3);
  g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.ellipse(720, 424, 250, 22, 0, 0, 7); g.fill();
  g.save(); g.translate(535, 0); g.scale(1.0, 1.0); truckSide(0, 420, tc(), true); g.restore();
  g.globalCompositeOperation = 'lighter';
  [[560, 0], [820, 0]].forEach(([x]) => {
    const lg = g.createLinearGradient(0, 0, 0, 420); lg.addColorStop(0, 'rgba(255,240,210,.22)'); lg.addColorStop(1, 'rgba(255,240,210,0)');
    g.fillStyle = lg; g.beginPath(); g.moveTo(x - 24, 0); g.lineTo(x + 24, 0); g.lineTo(x + 190, 420); g.lineTo(x - 190, 420); g.fill();
  });
  glows.forEach(([x, y, r, c]) => { const rg = g.createRadialGradient(x, y, 0, x, y, r * 2.2); rg.addColorStop(0, `rgba(${c},.55)`); rg.addColorStop(1, `rgba(${c},0)`); g.fillStyle = rg; g.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4); });
  g.globalCompositeOperation = 'source-over'; vignette();
}

/* ================= Chizish: shoxobcha ichi ================= */
function driver(x, gy, face, ph, hold) {
  g.save(); g.translate(x, gy); g.scale(face, 1);
  const sw = Math.sin(ph);
  g.lineCap = 'round'; g.lineWidth = 8; g.strokeStyle = '#2b3550';
  g.beginPath(); g.moveTo(0, -50); g.lineTo(sw * 15, -4); g.moveTo(0, -50); g.lineTo(-sw * 15, -4); g.stroke();
  g.fillStyle = '#17181b'; g.fillRect(sw * 15 - 4, -7, 12, 7); g.fillRect(-sw * 15 - 4, -7, 12, 7);
  g.fillStyle = '#f28c1a'; g.fillRect(-10, -96, 20, 48);
  g.fillStyle = '#e8e8e8'; g.fillRect(-10, -76, 20, 4); g.fillRect(-10, -62, 20, 3);
  g.lineWidth = 6; g.strokeStyle = '#3a4a6a'; g.beginPath(); g.moveTo(0, -90);
  if (hold) g.lineTo(26, -70); else g.lineTo(-sw * 11 + 3, -58);
  g.stroke(); g.beginPath(); g.moveTo(0, -90); g.lineTo(sw * 11 + 3, -58); g.stroke();
  g.fillStyle = '#e0b48a'; g.beginPath(); g.arc(1, -108, 9.5, 0, 7); g.fill();
  g.fillStyle = '#ffd23d'; g.beginPath(); g.arc(1, -111, 10, Math.PI, 0); g.fill(); g.fillRect(-9, -112, 24, 3);
  g.restore();
}
function renderStation() {
  glows.length = 0; lit.length = 0;
  light = clamp(0.5 + 0.8 * Math.sin(G.t), 0, 1);
  drawSky(GY);
  skyline(GY, rgb(lerpC([14, 18, 30], [120, 140, 160], light)), rgb(lerpC([20, 24, 38], [150, 168, 186], light)), 0);
  g.fillStyle = '#4e5157'; g.fillRect(0, GY, W, 24); g.fillStyle = '#2f3237'; g.fillRect(0, GY + 24, W, H - GY - 24);
  g.fillStyle = '#d8d8d8'; for (let x = 0; x < W; x += 90) g.fillRect(x, GY + 82, 46, 4);
  const night = 1 - light;
  // do'kon
  g.fillStyle = '#d8d3c6'; g.fillRect(640, GY - 150, 290, 150);
  g.fillStyle = '#5b4034'; g.fillRect(630, GY - 164, 310, 16);
  g.fillStyle = night > 0.2 ? '#ffdc8a' : '#9fc3dc'; g.fillRect(652, GY - 118, 100, 62);
  if (night > 0.2) lit.push([652, GY - 118, 100, 62]);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(700, GY - 118, 3, 62);
  g.fillStyle = '#33495e'; g.fillRect(676, GY - 100, 48, 100); g.fillStyle = '#c9ced6'; g.fillRect(716, GY - 56, 3, 14);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e8e8e8' : '#c63a2f'; g.fillRect(650 + i * 15, GY - 136, 15, 14); }
  g.fillStyle = '#6c7077'; g.fillRect(780, GY - 112, 142, 112);
  g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 10; i++) g.fillRect(780, GY - 112 + i * 11, 142, 2);
  g.fillStyle = '#ffb000'; g.fillRect(800, GY - 138, 100, 22);
  g.fillStyle = '#14110a'; g.font = '700 16px sans-serif'; g.textAlign = 'center'; g.fillText("TA'MIR", 850, GY - 122);
  g.fillStyle = '#33495e'; g.fillRect(660, GY - 150, 80, 0);
  g.fillStyle = '#fff'; g.fillText("DO'KON", 700, GY - 140 + 0);
  // soyabon ustunlari va truck
  g.fillStyle = '#8a8e96'; g.fillRect(306, GY - 246, 14, 246); g.fillRect(578, GY - 246, 14, 246);
  truckSide(70, GY, tc(), night > 0.2);
  g.fillStyle = '#e8e8e8'; g.fillRect(290, GY - 264, 320, 18); g.fillStyle = '#c63a2f'; g.fillRect(290, GY - 264, 320, 6);
  g.fillStyle = '#f5f5f5'; g.fillRect(290, GY - 246, 320, 3);
  if (night > 0.15) for (let x = 340; x < 600; x += 90) glows.push([x, GY - 243, 40, '255,240,200']);
  // kolonka
  g.fillStyle = '#d9d9de'; g.fillRect(482, GY - 100, 44, 100); g.fillStyle = '#c63a2f'; g.fillRect(482, GY - 100, 44, 10);
  g.fillStyle = '#10241a'; g.fillRect(488, GY - 86, 32, 22);
  g.fillStyle = '#3ddc84'; g.font = '700 11px monospace'; g.textAlign = 'center';
  g.fillText(ST.fueled.toFixed(1) + ' L', 504, GY - 76); g.fillText('$' + (ST.fueled * 2).toFixed(1), 504, GY - 66);
  g.fillStyle = '#3a3d44'; g.fillRect(522, GY - 70, 6, 28);
  if (ST.act === 'fuel') {
    g.strokeStyle = '#17181b'; g.lineWidth = 5; g.beginPath(); g.moveTo(526, GY - 56); g.quadraticCurveTo(470, GY + 6, 418, GY - 38); g.stroke();
    g.fillStyle = '#c63a2f'; g.fillRect(410, GY - 44, 14, 10);
  }
  driver(ST.x, GY + 8, ST.face, ST.ph, ST.act === 'fuel');
  if (ST.act === 'repair') { g.fillStyle = '#ffd23d'; for (let i = 0; i < 4; i++) g.fillRect(ST.x + 30 + Math.random() * 26, GY - 60 + Math.random() * 40, 3, 3); }
  // chiroq va yuqori qatlam
  finishLayer(() => {
    if (night > 0.2) { const lg = g.createLinearGradient(442, 0, 640, 0); lg.addColorStop(0, 'rgba(255,240,180,.3)'); lg.addColorStop(1, 'rgba(255,240,180,0)');
      g.fillStyle = lg; g.beginPath(); g.moveTo(442, GY - 96); g.lineTo(640, GY - 150); g.lineTo(640, GY + 10); g.lineTo(442, GY - 82); g.fill(); }
  });
  // axborot paneli
  g.fillStyle = 'rgba(10,10,12,.7)'; g.fillRect(14, 14, 250, 76); g.fillStyle = '#ffb000'; g.fillRect(14, 14, 4, 76);
  g.textAlign = 'left'; g.fillStyle = '#f2efe6'; g.font = '600 15px sans-serif';
  g.fillText('Hisob: ' + money(S.money), 28, 36); g.fillText(`Yoqilg'i: ${G.fuel.toFixed(0)} / ${T.fuel} l`, 28, 58); g.fillText(`Holat: ${Math.round(100 - G.dmg)}%`, 28, 80);
  const it = INTS.find(i => Math.abs(i.x - ST.x) < i.r), txt = ST.msgT > 0 ? ST.msg : ST.act ? "E — to'xtatish" : it ? it.t : "A / D yoki ← → bilan yuring";
  g.font = '600 17px sans-serif'; const tw = g.measureText(txt).width + 32;
  g.fillStyle = 'rgba(10,10,12,.78)'; g.fillRect(W / 2 - tw / 2, H - 56, tw, 36); g.fillStyle = '#ffb000'; g.fillRect(W / 2 - tw / 2, H - 22, tw, 2);
  g.fillStyle = '#f2efe6'; g.textAlign = 'center'; g.fillText(txt, W / 2, H - 33);
  vignette();
}

/* ================= HUD va sikl ================= */
function hud() {
  if (!G.run || mode !== 'road') return;
  const mph = S.opt.unit === 'mph';
  $('hDist').textContent = Math.max(0, Math.round(G.goal - G.pos)) + ' m';
  $('hTime').textContent = fmtT(G.time); $('hTime').style.color = G.time < 30 ? 'var(--red)' : '';
  $('hMoney').textContent = money(S.money);
  $('hSpeed').textContent = Math.round(G.speed * (mph ? 0.621 : 1)); $('hUnit').textContent = mph ? 'mph' : 'km/soat';
  $('hGear').textContent = (G.speed < 1 ? 'N' : Math.min(8, 1 + Math.floor(G.speed / (T.max / 8)))) + '-uzatma';
  const fp = G.fuel / T.fuel * 100;
  $('hFuel').style.width = fp + '%'; $('hFuel').style.background = fp < 20 ? 'var(--red)' : '';
  $('hDmg').style.width = (100 - G.dmg) + '%'; $('hDmg').style.background = G.dmg > 70 ? 'var(--red)' : '';
  $('hProg').style.width = clamp(G.pos / G.goal * 100, 0, 100) + '%';
  const nxt = Math.ceil((G.pos + 1) / 2500) * 2500;
  $('hStn').textContent = `Yoqilg'i shoxobchasi: ${Math.round(nxt - G.pos)} m`;
  $('hLight').textContent = G.lights ? 'Faralar yoqilgan' : "Faralar o'chiq"; $('hLight').classList.toggle('on', G.lights);
}
let last = performance.now(), fps = 60;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  fps += (1 / Math.max(dt, 0.001) - fps) * 0.05;
  updTr(dt);
  if (mode === 'station') updateStation(dt); else if (mode === 'road' && !paused) update(dt); else if (mode === 'intro') update(dt);
  const sc = QS[S.opt.q]; g.setTransform(sc, 0, 0, sc, 0, 0);
  if (mode === 'station') renderStation(); else if (mode === 'garage') renderGarage(); else if (mode !== 'hub') renderRoad();
  if (S.opt.fps && mode !== 'hub') { g.fillStyle = '#3ddc84'; g.font = '700 14px monospace'; g.textAlign = 'left'; g.fillText(Math.round(fps) + ' FPS', 12, H - 10); }
  if (tr) { g.fillStyle = `rgba(0,0,0,${tr.t < 1 ? tr.t : 2 - tr.t})`; g.fillRect(0, 0, W, H); }
  hud(); requestAnimationFrame(loop);
}
applyQ();
requestAnimationFrame(loop);
})();