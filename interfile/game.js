// Interfile : affichage, commandes, son.
'use strict';
{
const $ = id => document.getElementById(id), root = document.documentElement;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('interfile.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('interfile.' + k, JSON.stringify(v)); } catch {} } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer, art, sim, mode = 'menu', style = STYLES.findIndex(s => s.id === 'claire'), lefty = store.get('lefty', false), sound = store.get('sound', true), best = store.get('best', 0);
let shake = 0, crashT = 0, last = 0, acc = 0, dpr = Math.min(devicePixelRatio || 1, 2), slow = 0, frames = 0, gantryN = -1, oncoming = [], blinkT = 0, toastT = 0, countT = 0, liftK = .2, night = 0, isDark = null;

try { renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); }
catch { $('fail').hidden = false; }

// --- Son : tout est synthétisé ---
const phone = matchMedia('(pointer:coarse)').matches;
const snd = {
  // Boucle muette en <audio> : force le canal « média », sinon l'iPhone en mode silencieux coupe le son (même méthode que Splash Fish).
  loop() {
    if (!sound) { this.mute?.pause(); return; }
    try {
      if (!this.mute) {
        const n = 8000, b = new DataView(new ArrayBuffer(44 + n * 2)), w = (o, t) => { for (let i = 0; i < t.length; i++) b.setUint8(o + i, t.charCodeAt(i)); };
        w(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 16000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, n * 2, true);
        for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, i % 2, true);
        this.mute = new Audio(URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }))); this.mute.loop = true; this.mute.playsInline = true; this.mute.setAttribute('playsinline', '');
      }
      if (this.mute.paused) this.mute.play().catch(() => {});
    } catch {}
  },
  wake() {
    if (phone) this.loop(); const a = this.ac; if (!a || a.state === 'running') return; a.resume().catch(() => {});
    try { const s = a.createBufferSource(); s.buffer = a.createBuffer(1, 1, 22050); s.connect(a.destination); s.start(0); } catch {}
  },
  on() {
    if (this.ac) { this.wake(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; if (phone) this.loop(); try { if (navigator.audioSession) navigator.audioSession.type = sound ? 'playback' : 'ambient'; } catch {} const a = this.ac = new AC(); this.wake();
    this.out = a.createGain(); this.out.gain.value = sound ? .7 : 0; if (phone) { const c = a.createDynamicsCompressor(), g = a.createGain(); c.threshold.value = -20; c.ratio.value = 6; g.gain.value = 1.7; this.out.connect(c).connect(g).connect(a.destination); } else this.out.connect(a.destination);
    const n = this.noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), q = n.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1;
    this.eg = a.createGain(); this.eg.gain.value = 0; const lp = this.lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; this.eg.connect(lp).connect(this.out);
    this.osc = [['sawtooth', 1, .5], ['square', .5, .35], ['sawtooth', 2.01, phone ? .4 : .16], ...(phone ? [['sawtooth', 4.02, .34], ['square', 6, .12]] : [])].map(([t, m, g]) => { const o = a.createOscillator(), k = a.createGain(); o.type = t; k.gain.value = g; o.connect(k).connect(this.eg); o.start(); o.m = m; return o; });
    const w = a.createBufferSource(); w.buffer = n; w.loop = true; const bp = this.bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .5; this.wg = a.createGain(); this.wg.gain.value = 0; w.connect(bp).connect(this.wg).connect(this.out); w.start();
  },
  engine(v, brake, live) {
    if (!this.ac) return; const t = this.ac.currentTime, k = v * 3.6, G = [0, 38, 66, 96, 128, 230]; let g = 0; while (k > G[g + 1] && g < 4) g++;
    const r = (k - G[g] * .55) / (G[g + 1] - G[g] * .55), f = 52 + 92 * Math.min(1, Math.max(0, r)); this.osc.forEach(o => o.frequency.setTargetAtTime(f * o.m, t, .05));
    this.eg.gain.setTargetAtTime(live ? (brake ? .06 : .15) : 0, t, .08); this.lp.frequency.setTargetAtTime((brake ? 380 : 500 + r * 1100) * (phone ? 2.2 : 1), t, .08); this.wg.gain.setTargetAtTime(live ? Math.min(.2, v * v * .0001) : 0, t, .1); this.bp.frequency.setTargetAtTime(300 + v * 22, t, .1);
  },
  siren(t, g, dx) { // deux-tons français
    if (!this.ac) return; const a = this.ac, n = a.currentTime;
    if (!this.so) { this.so = a.createOscillator(); this.so.type = 'square'; this.sg = a.createGain(); this.sg.gain.value = 0; this.sp = a.createStereoPanner(); const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1500; this.so.connect(f).connect(this.sg).connect(this.sp).connect(this.out); this.so.start(); }
    if (t) { const F = { police: [435, 580], samu: [420, 516, 420, 652], pompiers: [435, 488] }[t], k = Math.floor(n / (t === 'samu' ? .32 : .52)) % F.length; this.so.frequency.setTargetAtTime(F[k] * (g > 0 ? .95 : 1.03), n, .008); this.sp.pan.setTargetAtTime(Math.max(-.8, Math.min(.8, dx * .25)), n, .1); }
    this.sg.gain.setTargetAtTime(t ? .085 / (1 + (Math.abs(g) / 28) ** 1.5) : 0, n, .12);
  },
  burst(f0, f1, dur, vol, pan = 0, type = 'bandpass') { if (!this.ac) return; const a = this.ac, t = a.currentTime, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(), p = a.createStereoPanner(); s.buffer = this.noise; f.type = type; f.Q.value = .8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * .25); g.gain.exponentialRampToValueAtTime(.0001, t + dur); p.pan.value = pan; s.connect(f).connect(g).connect(p).connect(this.out); s.start(t, Math.random()); s.stop(t + dur); },
  tone(fs, dur, vol, pan = 0, type = 'square', bend = 1) { if (!this.ac) return; const a = this.ac, t = a.currentTime; for (const f of fs) { const o = a.createOscillator(), g = a.createGain(), p = a.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * bend, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.setValueAtTime(vol, t + dur * .8); g.gain.linearRampToValueAtTime(.0001, t + dur); p.pan.value = pan; o.connect(g).connect(p).connect(this.out); o.start(t); o.stop(t + dur); } },
};
const buzz = p => { try { navigator.vibrate?.(p); } catch {} };

function toast(txt, cls = '') { const e = $('toast'); if (toastT > 0 && !cls && /work|sos/.test(e.className)) return; // les travaux passent avant
  $('tip').hidden = true;  e.textContent = txt; e.className = cls; void e.offsetWidth; e.classList.add('go'); toastT = cls === 'work' || cls === 'sos' ? 2.6 : 1.6; }
const NAMES = { police: 'Police', samu: 'SAMU', pompiers: 'Pompiers' };
const events = {
  gone(c) { if (c.o) art.free(c.o); c.o = null; },
  pass(c, close) {
    if (mode !== 'play') return; const p = Math.max(-1, Math.min(1, (c.x - sim.x) * .5)); snd.burst(1500, 350, .28, close ? .5 : .24, p);
    if (close) { snd.tone([520 + sim.combo * 55], .07, .07, 0, 'triangle'); if (sim.combo % 3 === 0) toast('Frôlé ×' + sim.combo); if (Math.random() < .13) snd.tone([392, 494], .35, .05, p, 'square', .93); }
  },
  hit(c) { shake = .3; art.burst((sim.x + c.x) / 2, .9, 0, 22); if (mode !== 'play') return; toast(sim.hits === 2 ? 'Encore un choc et c’est la chute' : 'Touché !', 'bad'); snd.burst(3000, 500, .25, .8); snd.tone([370, 466], .6, .07, 0); buzz(60); },
  crash() { shake = .6; art.burst(sim.x, .7, -.5, 50); if (mode !== 'play') return; mode = 'crash'; crashT = 0; snd.burst(900, 60, 1.1, 1.4, 0, 'lowpass'); snd.burst(4000, 700, .5, .6); buzz([90, 40, 160]); },
  flash(k) { if (mode !== 'play') return; $('flash').classList.remove('go'); void $('flash').offsetWidth; $('flash').classList.add('go'); toast(`Flashé à ${Math.round(k)} : −500 points`, 'bad'); snd.burst(6000, 2500, .12, .7); },
  radarOk() { if (mode === 'play') { toast('Radar passé : +500'); snd.tone([660, 880], .16, .07, 0, 'triangle'); } },
  porte(n, lap) { if (mode === 'play') toast(lap ? 'Tour du périph bouclé : +5000' : n, 'porte'); },
  yield(c) { if (mode === 'play' && c?.type) toast(c.type === 'moto' ? 'La moto se range' : 'Le scooter se range'); },
  urgent(c) { if (mode === 'play') toast(NAMES[c.type] + ' devant : patiente ou double !', 'sos'); },
  doubled(c) { if (mode === 'play') { toast(NAMES[c.type] + (c.type === 'pompiers' ? ' doublés' : c.type === 'police' ? ' doublée' : ' doublé') + ' ! +500', 'sos'); snd.tone([660, 880, 1100], .16, .07, 0, 'triangle'); } },
  section(t) { if (mode === 'play') toast({ ramp: 'Insertion à droite', four: 'Passage à 4 voies', worksR: 'Travaux : voie de droite fermée', worksL: 'Travaux : voie de gauche fermée', crashR: 'Accident : voie de droite fermée', crashL: 'Accident : voie de gauche fermée' }[t], /^(works|crash)/.test(t) ? 'work' : 'porte'); },
  comboLost() {},
};
function newSim() {
  sim?.cars.forEach(c => { if (c.o) art.free(c.o); });
  const S = STYLES[style]; sim = new Sim({ lenScale: S.toy ? .84 : 1, pace: S.pace || 1, on: (e, ...a) => events[e]?.(...a) }); gantryN = -1; crashT = 0; shake = 0;
}
function setStyle(i) {
  style = (i + STYLES.length) % STYLES.length; const S = STYLES[style];
  oncoming = []; sim = null; art.set(style); newSim(); sim.d = 0;
  for (let k = 0; k < 11; k++) { const t = ['citadine', 'berline', 'suv', 'van', 'berline', 'semi'][k % 6], o = art.vehicle(t, k * 5 + 1, true); o.position.x = [-8.2, -11.6, -15.1][k % 3]; oncoming.push({ o, z: k * 27 + Math.random() * 12, v: 13 + (k % 3) * 2 }); }
  root.dataset.style = S.id;
  for (let k = 0; k < 120; k++) { sim.auto(); sim.step(1 / 60); }
}

// --- États ---
function show(m) {
  $('mbest').textContent = best ? 'Record : ' + fmt(best) : 'Pas encore de record';
  mode = m; for (const id of ['menu', 'pause', 'over']) $(id).hidden = id !== m; $('hud').hidden = m === 'menu' || m === 'over'; $('pads').hidden = !(m === 'play'); $('bpause').hidden = m !== 'play'; held.clear(); if (sim) sim.brake = false; pads();
}
function play() { snd.on(); newSim(); show('play'); countT = 4.5; $('tip').hidden = false; toastT = 0; $('toast').className = ''; }
function over() {
  const s = Math.floor(sim.score), rec = s > best; if (rec) { best = s; store.set('best', s); } show('over');
  $('ohead').textContent = rec ? 'Nouveau record' : sim.hits >= 3 ? 'Trois chocs, à terre' : 'Accident'; $('oscore').textContent = fmt(s);
  $('olist').innerHTML = [['Distance', (sim.d / 1000).toFixed(1).replace('.', ',') + ' km'], ['Dernière porte', PORTES[sim.porte % PORTES.length]], ['Pointe', Math.round(sim.top * 3.6) + ' km/h'], ['Voitures frôlées', sim.near], ['Amendes', sim.finesEuro + ' €'], ['Record', fmt(best)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
}
const fmt = n => Math.floor(n).toLocaleString('fr-FR');

// --- Commandes : un pouce freine, l'autre déplace la moto ---
const held = new Map(), stage = $('stage'), keys = {};
function pads() { let b = false, s = null; for (const h of held.values()) if (h.k === 'brake') b = true; else s = h; b ||= !!keys.b; if (mode === 'play' && sim) sim.brake = b; $('pbrake').classList.toggle('on', b); }
$('touch').addEventListener('pointerdown', e => {
  if (mode !== 'play') return; e.preventDefault(); snd.on(); const r = stage.getBoundingClientRect(), left = (e.clientX - r.left) / r.width < .45; try { $('touch').setPointerCapture(e.pointerId); } catch {}
  held.set(e.pointerId, { k: left !== lefty ? 'brake' : 'steer', x: e.clientX }); pads();
});
$('touch').addEventListener('pointermove', e => {
  const h = held.get(e.pointerId); if (!h || h.k !== 'steer' || mode !== 'play') return; const w = stage.clientWidth; { const [lo, hi] = sim.bounds(sim.d); sim.tx = Math.max(lo, Math.min(hi, sim.tx + (e.clientX - h.x) / Math.min(w, 460) * 13)); } h.x = e.clientX;
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('touch').addEventListener(t, e => { if (held.delete(e.pointerId)) pads(); });
for (const t of ['touchstart', 'touchmove', 'contextmenu']) $('touch').addEventListener(t, e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => {
  const k = e.code; if (k === 'ArrowLeft' || k === 'KeyA') keys.l = 1; else if (k === 'ArrowRight' || k === 'KeyD') keys.r = 1; else if (k === 'ArrowDown' || k === 'Space') keys.b = 1; else if (k === 'Escape' && mode === 'play') return show('pause'); else return;
  if (mode === 'play') { e.preventDefault(); pads(); }
});
addEventListener('keyup', e => { const k = e.code; if (k === 'ArrowLeft' || k === 'KeyA') keys.l = 0; if (k === 'ArrowRight' || k === 'KeyD') keys.r = 0; if (k === 'ArrowDown' || k === 'Space') keys.b = 0; pads(); });
addEventListener('blur', () => { keys.l = keys.r = keys.b = 0; held.clear(); pads(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') show('pause'); snd.ac?.suspend(); snd.mute?.pause(); } else if (mode === 'menu' || sound) snd.ac?.resume(); });

$('play').onclick = play; $('again').onclick = play; $('bpause').onclick = () => show('pause'); $('resume').onclick = () => { snd.on(); show('play'); };
const menu = () => { show('menu'); newSim(); }; $('quit').onclick = menu; $('omenu').onclick = menu;
function opts() { document.querySelectorAll('.osound').forEach(b => { b.textContent = sound ? 'Son activé' : 'Son coupé'; b.setAttribute('aria-pressed', sound); }); document.querySelectorAll('.ohand').forEach(b => { b.textContent = lefty ? 'Frein à droite' : 'Frein à gauche'; }); stage.classList.toggle('lefty', lefty); $('hbrake').textContent = lefty ? 'Pouce droit' : 'Pouce gauche'; $('hsteer').textContent = lefty ? 'Pouce gauche' : 'Pouce droit'; }
document.querySelectorAll('.osound').forEach(b => b.onclick = () => { sound = !sound; store.set('sound', sound); snd.on(); try { if (navigator.audioSession) navigator.audioSession.type = sound ? 'playback' : 'ambient'; } catch {} if (snd.out) snd.out.gain.value = sound ? .7 : 0; if (sound) snd.tone([660, 880], .18, .12, 0, 'triangle'); opts(); });
for (const t of ['pointerup', 'touchend', 'click']) window.addEventListener(t, () => { if (!document.hidden) snd.on(); }, true);
// Test du son : joue trois notes et dit ce qui bloque
document.querySelectorAll('.otest').forEach(b => b.onclick = async () => {
  const say = t => document.querySelectorAll('.otell').forEach(p => { p.hidden = false; p.textContent = t; });
  if (!sound) { say('Le son est coupé dans le jeu : touche « Son coupé » pour le remettre.'); return; }
  snd.on(); const a = snd.ac; if (!a) { say('Ce navigateur ne permet pas le son.'); return; }
  const t0 = a.currentTime; await new Promise(r => setTimeout(r, 250)); [660, 880, 1100].forEach((f, i) => setTimeout(() => snd.tone([f, f * 2], .22, .3, 0, 'triangle'), i * 240)); await new Promise(r => setTimeout(r, 900));
  const ok = a.state === 'running' && a.currentTime > t0 + .3, code = (ok ? 'A' : 'B') + (snd.mute && !snd.mute.paused ? '1' : '0') + (navigator.audioSession ? '1' : '0');
  say(ok ? `Trois notes viennent d’être jouées. Rien entendu ? Monte le volume du téléphone. (code ${code})` : `Le son est bloqué ici. Ouvre le jeu dans Safari ou Chrome. (code ${code})`);
});
document.querySelectorAll('.ohand').forEach(b => b.onclick = () => { lefty = !lefty; store.set('lefty', lefty); opts(); }); opts();

// --- Boucle ---
function sync(dt) {
  blinkT += dt; const on = blinkT % .5 < .3;
  for (const c of sim.cars) {
    c.o ||= art.vehicle(c.type, c.ci); c.o.position.set(c.x, 0, -(c.z - sim.d)); c.o.rotation.y = -(c.yaw || 0);
    if (c.o.stop) c.o.stop.visible = c.bk > 0;
    if (c.o.bl) { c.o.bl[0].visible = on && c.blink < 0; c.o.bl[1].visible = on && c.blink > 0; } if (c.o.beacon) { const f = blinkT * 5 % 1; c.o.beacon[0].visible = f < .5; c.o.beacon[1].visible = f >= .5; }
    if (!c.urgent && c.lane < 0) c.o.inner.rotation.z = c.out !== undefined ? -.18 * Math.sign(c.out - c.x) * Math.min(1, Math.abs(c.out - c.x)) : 0;
  }
  for (const q of oncoming) { q.z -= (q.v + sim.v) * dt; if (q.z < -25) q.z += 300; q.o.position.z = -q.z; }
  const g = Math.floor((sim.d + 20) / PORTE_GAP) + (sim.d % PORTE_GAP > PORTE_GAP - 20 ? 0 : 1);
  if (g !== gantryN) { gantryN = g; const P = PORTES; art.setGantry(P[g % P.length], P[(g + 6) % P.length], 14 + g * 7 % 19); }
  art.gantry.position.z = -(g * PORTE_GAP - sim.d); art.gantry.visible = g * PORTE_GAP - sim.d < 320;
  const rz = sim.nextRadar - sim.d > RADAR_GAP - 20 ? sim.nextRadar - RADAR_GAP : sim.nextRadar; art.radar.position.z = -(rz - sim.d); art.radar.position.x = sim.sections.some(s => s.lane === 2 && rz > s.s && rz < s.e) ? 0 : sim.bounds(rz)[1] - 4.75; art.radar.visible = rz - sim.d < 320;
}
let hud = {};
function put(k, v) { if (hud[k] !== v) { hud[k] = v; $(k).textContent = v; } }
function drawHud(dt) {
  put('score', fmt(sim.score)); put('kmh', Math.round(sim.v * 3.6)); put('combo', sim.combo > 1 ? '×' + sim.combo : ''); put('km', (sim.d / 1000).toFixed(1).replace('.', ',') + ' km');
  $('cbar').style.transform = `scaleX(${sim.combo > 1 ? Math.max(0, sim.comboT / 3.4) : 0})`; $('lives').dataset.n = 3 - sim.hits;
  const r = sim.nextRadar - sim.d, w = r < 380 && r > 0; $('radar').hidden = !w; if (w) { put('rdist', Math.round(r / 10) * 10 + ' m'); $('radar').classList.toggle('hot', sim.v * 3.6 > 55); }
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').className = '';
  if (countT > 0 && (countT -= dt) <= 0) $('tip').hidden = true;
}
function loop(t) {
  requestAnimationFrame(loop); let dt = Math.min(.05, (t - last) / 1000 || .016); const raw = t - last; last = t; if (document.hidden) return;
  if (mode === 'play') { if (keys.l) sim.tx = Math.max(sim.x - 2, sim.tx - 9 * dt); if (keys.r) sim.tx = Math.min(sim.x + 2, sim.tx + 9 * dt); }
  if (mode === 'play' || mode === 'menu') {
    acc += dt; while (acc >= 1 / 120) { acc -= 1 / 120; if (mode === 'menu') { sim.auto(); sim.hits = 0; } sim.step(1 / 120); if (sim.dead) break; }
    if (mode === 'menu' && sim.dead) newSim();
  } else if (mode === 'crash') { crashT += dt; sim.v = Math.max(0, sim.v - 60 * dt); sim.d -= 5 * Math.exp(-crashT * 4) * dt; if (crashT < .5) art.burst(sim.x, .1, .3, 1); if (crashT > 1.5) over(); }
  const still = mode === 'pause' || mode === 'over' ? 0 : dt; shake = Math.max(0, shake - dt * .8);
  const lift = mode === 'menu' ? .2 : .07; liftK += (lift - liftK) * Math.min(1, dt * 6); art.lift(liftK);
  sync(still); art.setRoad(sim.sections, sim.d); const wasK = night; art.frame(sim.d, still, { fast: mode === 'menu' ? 2.4 : 1, x: sim.x, vx: mode === 'crash' ? 0 : sim.vx, v: sim.v, pitch: sim.pitch, brake: sim.brake, shake: calm ? 0 : shake + (mode === 'play' ? Math.max(0, sim.v - 30) * .0016 : 0), crash: sim.dead ? Math.min(1, crashT * 3.5) || .01 : 0 });
  night = art.S.cyc ? art.k : 0; const dark = night > .5; if (dark !== isDark) { isDark = dark; root.dataset.night = dark; }
  if (mode === 'play') { if (wasK === 0 && night > 0 && night < .2) toast('Le soleil se couche'); if (wasK === 1 && night < 1 && night > .8) toast('Le jour se lève'); }
  art.render(); if (mode !== 'menu') drawHud(dt); snd.engine(sim.v, sim.brake, mode === 'play');
  { const u = sim.cars.find(c => c.urgent), g = u ? u.z - sim.d : 0; snd.siren(mode === 'play' && u ? u.type : null, g, u ? u.x - sim.x : 0); }
  // la finesse d'image s'adapte au téléphone
  if (raw < 200) { slow += raw; if (++frames === 90) { if (slow / 90 > 23 && dpr > 1) { dpr = Math.max(1, dpr - .25); size(); } slow = frames = 0; } }
}
function size() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); art.resize(w, h); }
if (renderer) {
  art = new Art(renderer); art.w = stage.clientWidth; art.h = stage.clientHeight; setStyle(style); show('menu'); const ro = new ResizeObserver(size); ro.observe(stage); size(); requestAnimationFrame(loop);
  document.fonts?.load('800 80px Overpass').then(() => { gantryN = -1; }).catch(() => {});
  window.interfile = { get sim() { return sim; }, art, play, setStyle, get mode() { return mode; } };
}
}
