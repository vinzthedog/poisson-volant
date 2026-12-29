// Interfile : règles du jeu, sans affichage (peut tourner sous Node pour les tests).
// Unités : mètres et secondes. x = position latérale, z = distance le long de l'autoroute.
'use strict';
const PORTES = ['Maillot', 'de Champerret', 'd’Asnières', 'de Clichy', 'de Saint-Ouen', 'de Clignancourt', 'de la Chapelle', 'd’Aubervilliers', 'de la Villette', 'de Pantin', 'des Lilas', 'de Bagnolet', 'de Montreuil', 'de Vincennes', 'Dorée', 'de Charenton', 'de Bercy', 'd’Ivry', 'd’Italie', 'de Gentilly', 'd’Orléans', 'de Châtillon', 'de Vanves', 'de Versailles', 'de Saint-Cloud', 'd’Auteuil', 'de Passy', 'Dauphine'].map(p => 'Porte ' + p);
const PORTE_GAP = 700, RADAR_GAP = 2100, RADAR_LIMIT = 50, KMH = 3.6;
const SIM_SPECS = { citadine: [3.8, 1.74], berline: [4.6, 1.8], suv: [4.4, 1.86], taxi: [4.6, 1.8], van: [5.3, 2], truck: [8.6, 2.4], semi: [15.6, 2.5], scooter: [1.9, .72], moto: [2.1, .76], police: [4.6, 1.82], samu: [5.3, 1.96], pompiers: [5.3, 1.96] };
const BIG = { truck: 1, semi: 1 }, URGENT = { police: 1, samu: 1, pompiers: 1 };
const LANE_X = [-3.6, 0, 3.6, 7.2], LANE_V = [54 / 3.6, 48 / 3.6, 43 / 3.6, 40 / 3.6];
const ease = (a, b, z) => { const k = Math.max(0, Math.min(1, (z - a) / (b - a))); return k * k * (3 - 2 * k); };
const WORKS = { len: 250, taper: 70 }, CRASH = { len: 150, taper: 55 };

class Sim {
  constructor({ rand = Math.random, lenScale = 1, pace = 1, on = () => {} } = {}) {
    Object.assign(this, { rand, lenScale, pace, on, d: 0, x: -1.8, tx: -1.8, vx: 0, v: 17, t: 0, brake: false, score: 0, combo: 1, comboT: 0, hits: 0, inv: 0, dead: false, cars: [], near: 0, passed: 0, fines: 0, finesEuro: 0, porte: 0, nextRadar: 1500, lcT: 3, scT: 5, urT: 14, dense: 0, flow: [1, 1, 1, 1], flowTo: [1, .95, 1.05, 1], flT: 5, waves: [], wT: 6, sections: [], bag: ['ramp'],  pitch: 0, id: 0, top: 0 });
    this.plan(); this.fill(40);
  }
  get level() { return Math.min(1, this.d / 9000); }
  get vmax() { return (96 + 74 * this.level) / KMH * this.pace; }
  rnd(a, b) { return a + this.rand() * (b - a); }
  lane(i) { return this.cars.filter(c => c.lane === i || c.to === i).sort((a, b) => a.z - b.z); }
  add(type, lane, z, x) {
    const [L, W] = SIM_SPECS[type], l = lane < 0 ? L : L * this.lenScale;
    const off = this.offset(type), c = { id: ++this.id, type, lane, to: null, z, L: l, W, off, wa: this.rnd(.03, .11), wf: this.rnd(.35, .8), wp: this.rnd(0, 6.3), x: x ?? LANE_X[lane] + off, v: 0, v0: 0, ci: this.rand() * 97 | 0, blink: 0, sig: 0 };
    c.v = c.v0 = type === 'scooter' ? this.rnd(58, 76) / KMH : type === 'moto' ? this.rnd(74, 104) / KMH : lane < 0 ? 80 / KMH : LANE_V[lane] * this.rnd(.9, 1.1); this.cars.push(c); return c;
  }
  // Chacun sa place dans la file : certains serrent à gauche, d'autres à droite.
  offset(type) { const m = BIG[type] ? .16 : type === 'van' ? .32 : .5; return (this.rand() + this.rand() - 1) * m * 1.25; }
  // --- Tracé : la route varie (bretelles, 4 voies, travaux) ---
  plan(far = 700) {
    let end = this.sections.length ? this.sections[this.sections.length - 1].e : 90;
    while (end < this.d + far) {
      if (!this.bag.length) { this.bag = ['ramp', 'four', 'worksR', 'crashR', 'ramp', 'worksL', 'four', 'crashL']; for (let i = 7; i > 0; i--) { const j = this.rand() * (i + 1) | 0; [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } }
      const type = this.bag.shift(), s = Math.round(end + this.rnd(170, 330)), S = { type, s, id: ++this.id, inT: 0 };
      if (type === 'ramp') Object.assign(S, { a: s + 14, b: s + 150, e: s + 215 }); else if (type === 'four') Object.assign(S, { a: s + 50, b: s + 430, e: s + 500 }); else if (type.startsWith('crash')) Object.assign(S, { a: s + CRASH.taper, b: s + CRASH.len - 14, e: s + CRASH.len, lane: type === 'crashL' ? 0 : 2 }); else Object.assign(S, { a: s + WORKS.taper, b: s + WORKS.len - 12, e: s + WORKS.len, lane: type === 'worksL' ? 0 : 2 });
      this.sections.push(S); end = S.e;
    }
    while (this.sections[0].e < this.d - 60) this.sections.shift();
  }
  bounds(z) { // limites pour la moto
    let l = -5.25, r = 5.25;
    for (const s of this.sections) { if (z < s.s || z > s.e) continue; const k = ease(s.s, s.a, z) - ease(s.b, s.e, z); if (s.lane === undefined) r += 3.6 * k; else if (s.lane === 0) l += 3.05 * k; else r -= 3.05 * k; }
    return [l + .5, r - .5];
  }
  closed(i, z) { // file absente ou fermée à cet endroit : renvoie où elle rouvre
    if (i === 3) { for (const s of this.sections) if (s.lane === undefined && z < s.b - 15) return z > s.a ? 0 : s.a + .1; return this.d + 999; }
    for (const s of this.sections) if (s.lane === i && z > s.s - 25 && z < s.e) return s.e; return 0;
  }
  deadline(i, z) { // où la file s'arrête
    for (const s of this.sections) { if (i === 3 && s.lane === undefined && z < s.e) return s.b; if (s.lane === i && z < s.a) return s.s; } return Infinity;
  }
  // --- Conduite ---
  // Pas de voiture arrêtée par magie : une onde douce remonte la file (quelqu'un lève le pied), chacun réagit à celui de devant.
  lanes(dt) {
    if ((this.flT -= dt) <= 0) { this.flT = this.rnd(5, 10); this.flowTo[this.rand() * 4 | 0] = this.rnd(.78, 1.2); }
    for (let i = 0; i < 4; i++) this.flow[i] += (this.flowTo[i] - this.flow[i]) * Math.min(1, dt * .4);
    for (const w of this.waves) { w.t += dt; w.z -= 3.5 * dt; w.k = w.deep * ease(0, 5, w.t) * (1 - ease(w.life - 5, w.life, w.t)); }
    this.waves = this.waves.filter(w => w.t < w.life && w.z > this.d - 60);
    if ((this.wT -= dt) <= 0) { this.wT = this.rnd(7, 13); this.waves.push({ lane: this.rand() * 3 | 0, z: this.d + this.rnd(210, 270), w: this.rnd(40, 75), deep: this.rnd(.4, .72), life: this.rnd(16, 26), t: 0, k: 0 }); }
  }
  wish(c, dt) { // vitesse souhaitée par le conducteur
    let v = c.v0 * this.flow[c.lane] * (1 + .06 * Math.sin(this.t * c.wf * .7 + c.wp * 2));
    for (const w of this.waves) { const q = (c.z - w.z) / w.w, n = Math.abs(w.lane - c.lane); if (n < 2) v *= 1 - w.k * (n ? .35 : 1) * Math.exp(-q * q); }
    for (const s of this.sections) if (s.type.startsWith('crash') && c.z > s.s + 15 && c.z < s.s + 112) v *= .68; // les curieux ralentissent devant l'accident
    if (c.lane === 1) for (const u of this.cars) if (u.ask && c.z < u.z + 3 && c.z > u.z - 34) v = Math.min(v, Math.max(3.5, u.v * .5));
    if ((c.lift = (c.lift ?? this.rnd(2, 40)) - dt) < 0) { v *= .6; if (c.lift < -1.8) c.lift = this.rnd(14, 50); } // inattention
    return Math.max(2.2, v);
  }
  idm(c, gap, vl) { const s = Math.max(.4, gap), want = c.s0 + Math.max(0, c.v * c.T + c.v * (c.v - vl) / 4.2); return -1.7 * (want / s) ** 2; }
  habit() { const r = this.rand(); return r < .55 ? 0 : r < .75 ? 1 : 2; } // 0 : clignotant avant, 1 : en même temps, 2 : jamais
  side(c) { // vers quelle file aller : ouverte devant, et de préférence plus rapide
    const v = i => { if (i < 0 || i > 3 || this.closed(i, c.z) || this.deadline(i, c.z) - c.z < 150) return -1; const l = this.cars.filter(o => o.lane === i && o.z > c.z - 10 && o.z < c.z + 70); return l.length ? l.reduce((a, o) => a + o.v, 0) / l.length : 18; };
    const a = v(c.lane - 1), b = v(c.lane + 1); if (a < 0 && b < 0) return 0; const s = a + this.rnd(-3, 3) > b ? -1 : 1; return (s < 0 ? a : b) < 0 ? -s : s;
  }
  // Rabattement obligatoire quand la file se termine : on met (ou pas) son clignotant et on s'insère dans un trou.
  merges(dt) {
    for (const s of this.sections) if (s.type === 'ramp' && s.s > this.d + 20 && s.s < this.d + 260 && (s.inT -= dt) <= 0) { // arrivées par la bretelle, cachées derrière le mur
      s.inT = this.rnd(2, 4.6); const z = s.s - 8; if (!this.cars.some(c => (c.lane === 3 || c.to === 3) && Math.abs(c.z - z) < 11)) { const c = this.add(this.rand() < .5 ? 'citadine' : this.rand() < .6 ? 'berline' : 'suv', 3, z); c.v = 13; }
    }
    for (const c of this.cars) {
      if (c.lane < 0 || c.to !== null) continue; const end = this.deadline(c.lane, c.z), left = end - c.z;
      if (left > 125) { if (c.need !== undefined) { c.need = undefined; c.blink = 0; } continue; }
      if (c.need === undefined) { c.need = c.lane === 0 ? 1 : c.lane - 1; c.wait = 0; c.mh = this.habit(); c.go = this.rnd(20, 105); }
      if (left > c.go) continue; // certains se rabattent tôt, d'autres au dernier moment
      c.wait += dt; const s = c.need - c.lane; if (c.mh === 0 || c.wait > 3) c.blink = s;
      const g = c.z - this.d, ch = (LANE_X[c.lane] + LANE_X[c.need]) / 2, near = Math.abs(this.x - ch) < 1.6 || Math.abs(this.x - LANE_X[c.need]) < 1.4;
      if (near && g > -c.L / 2 - 4 && g < 12 + (this.v - c.v) * 2) continue; // laisse passer la moto
      if (this.lane(c.need).some(o => { const q = o.z - c.z, m = (o.L + c.L) / 2; return Math.abs(q) < m + 1.6 || (q < 0 && -q < m + 1.6 + Math.max(0, o.v - c.v) * 1.4) || (q > 0 && q < m + 1.6 + Math.max(0, c.v - o.v) * 1.4); })) continue;
      if (this.cars.some(o => o.lane < 0 && Math.abs(o.x - ch) < 1.6 && Math.abs(o.z - c.z) < 16) || this.urgentNear(c, ch)) continue;
      c.to = c.need; c.x0 = c.x; c.sig = c.wait > 1.2 && c.blink ? .8 : 0; c.off = this.offset(c.type); c.habit = c.blink ? 0 : c.mh; c.need = undefined;
    }
  }
  fill(from = 0) {
    this.plan();
    for (let i = 0; i < 4; i++) {
      let z = this.d + from; for (const c of this.cars) if (c.lane === i) z = Math.max(z, c.z + c.L / 2);
      while (z < this.d + 250) {
        const skip = this.closed(i, z + 8); if (skip) { z = skip; continue; }
        const r = this.rand(); let t = i >= 2 && this.rand() < (i === 2 ? .2 : .14) ? 'semi' : r < .3 ? 'citadine' : r < .48 ? 'berline' : r < .67 ? 'suv' : r < .76 ? 'taxi' : r < .92 ? 'van' : 'truck';
        const gap = this.dense > 0 ? this.rnd(4.5, 8.5) : this.rnd(6, 26 - 8 * this.level) + (this.rand() < .12 ? 16 : 0), L = SIM_SPECS[t][0] * this.lenScale, cz = z + gap + L / 2;
        // jamais deux camions côte à côte, ni sur la file de gauche
        if (BIG[t] && (i === 0 || this.cars.some(c => BIG[c.type] && c.lane !== i && Math.abs(c.z - cz) < 30) || (t === 'semi' && (this.d < 60 && z < this.d + 90 || this.deadline(i, cz) - cz < 170)))) t = 'suv';
        this.add(t, i, cz); z = cz + SIM_SPECS[t][0] * this.lenScale / 2;
      }
    }
  }
  step(dt) {
    if (this.dead) return; this.t += dt; const { d } = this;
    // --- moto ---
    if (this.brake) { this.v = Math.max(5, this.v - 16 * this.brake * dt); this.pitch += (.085 * this.brake - this.pitch) * Math.min(1, dt * 9); }
    else { this.v += Math.max(0, (this.vmax - this.v)) * (this.v < 20 ? .62 : .4) * dt; this.pitch += (-.025 * (1 - this.v / this.vmax) - this.pitch) * Math.min(1, dt * 6); }
    this.top = Math.max(this.top, this.v);
    const [lo, hi] = this.bounds(this.d); this.tx = Math.max(lo, Math.min(hi, this.tx)); this.x = Math.max(lo - .25, Math.min(hi + .25, this.x));
    const want = Math.max(-10.5, Math.min(10.5, (this.tx - this.x) * 11)), ox = this.x; this.x += want * dt; this.vx += ((this.x - ox) / dt - this.vx) * Math.min(1, dt * 14);
    this.d += this.v * dt; this.score += this.v * dt * .5 * this.combo; this.inv = Math.max(0, this.inv - dt);
    if (this.combo > 1 && (this.comboT -= dt) <= 0) { this.combo = 1; this.on('comboLost'); }
    // --- trafic ---
    this.lanes(dt); const me = { z: this.d, L: 2.2, v: this.v };
    for (const c of this.cars) if (c.lane >= 0) {
      c.s0 ??= this.rnd(1.7, 3.2); c.T ??= this.rnd(.6, 1.25); const w = this.wish(c, dt), q = c.v / w; c.a = q > 1 ? -Math.min(2.2, (q - 1) * 5) : 1.7 * (1 - q ** 4); 
      if (c.to === null || c.sig < 1.25) { const e = this.deadline(c.lane, c.z) - c.z - c.L / 2; if (e < 90) c.a = Math.min(c.a, 1.7 + this.idm(c, e + 1, 0)); }
    }
    for (let i = 0; i < 4; i++) {
      const l = this.lane(i);
      for (let k = 0; k < l.length; k++) {
        const c = l[k], a = l[k + 1]; if (a) c.a = Math.min(c.a, 1.7 + this.idm(c, a.z - c.z - (a.L + c.L) / 2, a.v));
        const g = me.z - c.z - (c.L + me.L) / 2; if (c.z < me.z && Math.abs(this.x - c.x) < c.W / 2 + .5) c.a = Math.min(c.a, 1.7 + this.idm(c, g, me.v));
      }
      // courtoisie : on ouvre un trou à celui qui doit se rabattre
      for (const m of this.cars) if (m.need === i && m.wait > .4) { let f = null; for (const o of l) if (o.z < m.z - 1 && m.z - o.z < 24) f = o; if (f && f.v > 3.5) f.a = Math.min(f.a, Math.max(-1.6, 1.7 + this.idm(f, m.z - f.z - (m.L + f.L) / 2, m.v))); }
    }
    for (const c of this.cars) {
      if (c.lane < 0) { if (c.urgent) this.rescue(c, dt); else this.scooter(c, dt); continue; }
      c.ac = (c.ac ?? 0) + (Math.max(-8, Math.min(2, c.a)) - (c.ac ?? 0)) * Math.min(1, dt * (c.a < -3 ? 14 : 5)); c.v = Math.max(0, c.v + c.ac * dt); c.z += c.v * dt; // la réaction n'est pas instantanée
      c.bk = c.ac < -.75 || (c.v < .6 && c.ac < .3) ? .35 : Math.max(0, (c.bk || 0) - dt); // feux stop
      if (c.to === null) { // flotte dans sa file, s'écarte si l'interfile se referme
        let want = c.off + c.wa * Math.sin(this.t * c.wf + c.wp);
        for (const o of this.cars) if (o !== c && o.lane >= 0 && Math.abs(o.z - c.z) < (o.L + c.L) / 2 + 3) { const g = Math.abs(o.x - c.x) - (o.W + c.W) / 2; if (g > .2 && g < 1.1) want += Math.sign(c.x - o.x) * (1.1 - g) * .8; }
        let lim = .6, sp = .5;
        for (const u of this.cars) if (u.urgent && c.z > u.z - 7 - c.L / 2 && c.z < u.z + 62 + c.L / 2) { const g = Math.abs(u.x - c.x); if (g < 3.4) { want = Math.sign(c.x - u.x) * (c.lane === 1 ? .5 : BIG[c.type] ? .5 : .74); lim = .85; sp = 1.5; } }
        want = LANE_X[c.lane] + Math.max(-lim, Math.min(lim, want)); { const [lo, hi] = this.bounds(c.z); want = Math.max(lo - .4 + c.W / 2, Math.min(hi + .4 - c.W / 2, want)); } c.x += Math.max(-sp * dt, Math.min(sp * dt, want - c.x));
      }
      if (c.to !== null) {
        const was = c.sig; c.sig += dt; const s1 = Math.sign(c.to - c.lane);
        if (c.sig <= 1.25) { if (c.habit) c.x += s1 * .3 * dt; } // sans clignotant, la voiture dérive d'abord vers la ligne
        else if (was <= 1.25) { c.x0 = c.x; if (c.habit === 1) c.blink = s1; }
        if (c.sig > 1.25) { const k = Math.min(1, (c.sig - 1.25) / 1.7), s = k * k * (3 - 2 * k); c.x = c.x0 + (LANE_X[c.to] + c.off - c.x0) * s; c.yaw = Math.sin(k * Math.PI) * .1 * Math.sign(c.to - c.lane); if (k >= 1) { c.lane = c.to; c.to = null; c.blink = 0; c.yaw = 0; c.v0 = LANE_V[c.lane] * this.rnd(.9, 1.1); } }
      }
    }
    // changements de file, pas toujours annoncés par le clignotant
    if ((this.lcT -= dt) <= 0) {
      this.lcT = this.rnd(1.2, 2.6) * (1.5 - this.level * .8);
      const act = this.cars.filter(c => c.to !== null), far = 30 + (this.v - 12) * 1.25;
      const ok = this.cars.filter(c => c.to === null && c.lane >= 0 && !BIG[c.type] && c.z > d + far && c.z < d + far + 45 && act.every(a => Math.abs(a.z - c.z) > 34));
      for (let n = 0; n < 6 && ok.length; n++) {
        const c = ok[this.rand() * ok.length | 0], s = this.side(c); if (!s) continue; const to = c.lane + s, ch = (LANE_X[c.lane] + LANE_X[to]) / 2;
        if (this.lane(to).some(o => o !== c && Math.abs(o.z - c.z) < (o.L + c.L) / 2 + 2.6) || this.cars.some(o => o.lane < 0 && Math.abs(o.x - ch) < 1.6 && Math.abs(o.z - c.z) < 34) || this.urgentNear(c, ch)) continue;
        c.to = to; c.x0 = c.x; c.sig = 0; c.off = this.offset(c.type); c.habit = this.habit();
        c.blink = c.habit ? 0 : s; break;
      }
    }
    this.merges(dt);
    if ((this.scT -= dt) <= 0 && this.d > 250) {
      // l'usage : l'interfile se fait entre les deux voies de gauche ; seuls les pressés passent n'importe où
      this.scT = this.rnd(1.8, 4.6); const moto = this.rand() < .5, rush = this.rand() < .2, x = rush ? (this.rand() < .5 ? -1.8 : 1.8) : this.closed(0, d + 190) ? 1.8 : -1.8;
      if (moto && this.rand() < .3) { // une moto plus rapide remonte derrière nous, par l'autre interfile
        const o = this.x > 0 ? -1.8 : 1.8, z = d - 24; if (!this.cars.some(c => Math.abs(c.x - o) < c.W / 2 + .5 && Math.abs(c.z - z) < c.L / 2 + 2)) { const c = this.add('moto', -1, z, o); c.v = c.v0 = this.v + this.rnd(4, 8); c.patience = Infinity; c.rush = true; }
      } else {
        const z = d + this.rnd(160, 230); if (this.cars.some(c => (c.to !== null && Math.abs(c.z - z) < 40) || (c.lane < 0 && Math.abs(c.x - x) < 1.5 && Math.abs(c.z - z) < 12))) this.scT = .5;
        else { const m = this.add(moto ? 'moto' : 'scooter', -1, z, x); m.rush = rush; if (rush) { m.v = m.v0 = this.rnd(84, 112) / KMH; m.patience = Infinity; } else if (this.rand() < .25) { const c = this.add('scooter', -1, z + this.rnd(7, 13), x); c.v0 = c.v = this.cars[this.cars.length - 2].v0; } } // parfois à deux
      }
    }
    this.dense -= dt; if ((this.urT -= dt) <= 0 && this.d > 500) this.callRescue();
    this.collide(dt);
    for (const c of this.cars) if (c.z < this.d - (c.urgent ? 130 : 26) || c.z > this.d + (c.urgent && !c.seen ? 420 : 330)) c.gone = true;
    if (this.cars.some(c => c.gone)) { this.cars.filter(c => c.gone).forEach(c => this.on('gone', c)); this.cars = this.cars.filter(c => !c.gone); }
    this.fill(110);
    for (const q of this.sections) if (!q.told && q.s - this.d < 150) { q.told = true; this.on('section', q.type); }
    // --- portes et radars ---
    const p = Math.floor(this.d / PORTE_GAP);
    if (p > this.porte) { this.porte = p; const lap = p % PORTES.length === 0; if (lap) this.score += 5000; this.on('porte', PORTES[p % PORTES.length], lap); }
    if (this.d > this.nextRadar) {
      const k = this.v * KMH; this.nextRadar += RADAR_GAP;
      if (k > RADAR_LIMIT + 5) { this.fines++; this.finesEuro += 135; this.score = Math.max(0, this.score - 500); this.combo = 1; this.on('flash', k); } else { this.score += 500 * this.combo; this.comboT = 4; this.on('radarOk'); }
    }
  }
  // --- Police, SAMU, pompiers : eux aussi remontent l'interfile, sirène allumée ---
  urgentNear(c, ch) { return this.cars.some(u => u.urgent && Math.abs(u.x - ch) < 2.2 && c.z > u.z - 12 && c.z < u.z + 75); }
  // Toujours devant nous, dans notre passage, et plus lent : on patiente derrière ou on tente l'autre interfile.
  callRescue() {
    if (this.cars.some(c => c.urgent)) { this.urT = this.rnd(12, 24); return; }
    const z = this.d + 256, shut = i => this.closed(i, z) || this.deadline(i, z) - z < 160, x = shut(0) ? 1.8 : shut(2) || this.rand() < .85 ? -1.8 : 1.8, v0 = this.rnd(46, 58) / KMH;
    if (this.cars.some(c => Math.abs(c.x - x) < c.W / 2 + .9 && Math.abs(c.z - z) < c.L / 2 + 5)) { this.urT = .4; return; }
    const c = this.add(['police', 'samu', 'pompiers'][this.rand() * 3 | 0], -1, z, x);
    c.urgent = true; c.v = c.v0 = v0; c.hold = 0; c.sw = 0; c.rush = this.rand() < .3; this.urT = this.rnd(18, 32); this.dense = 9; // la circulation est serrée autour de lui
  }
  rescue(c, dt) {
    this.thread(c, dt, 10, 1.6); const back = this.d - c.z, gap = -back; if (!c.seen && gap < 130) { c.seen = true; this.on('urgent', c); } let lim = c.v0;
    const own = c.ch < 0 ? 0 : 2, end = Math.min(this.closed(own, c.z) ? c.z : Infinity, this.deadline(own, c.z)) - c.z; c.ask = end < 240; // sa voie se ferme : il se rabat, la file du milieu lui fait la place
    if (c.ask) { if (this.canCross(c, 5) || end < 12) { c.ch = -c.ch; c.sw = 5; c.ask = false; } else if (end < 45) lim = Math.min(lim, Math.max(6.5, (end - 14) * .5)); }
    // il se faufile d'une interfile à l'autre dès que la voie du milieu a un trou, et se retrouve devant nous
    if ((c.sw -= dt) <= 0 && !c.ask && end > 400 && (c.n || 0) < 3 && gap > 8 + (this.v - c.v) * 1.1 && gap < 75 && Math.abs(this.x) < 3.4 && this.x * c.ch < 0 && (c.ch > 0 || c.rush)) {
      if (this.canCross(c, 12)) { c.ch = -c.ch; c.sw = 5; c.n = (c.n || 0) + 1; }
    }
    if (gap > 0 && gap < 32 && (c.hold += dt) > 14) c.v0 = 130 / KMH; // la voie se dégage enfin, il file
    for (const o of this.cars) if (o !== c && Math.abs(o.x - c.x) < (o.W + c.W) / 2 + .04 && o.z > c.z) {
      const q = o.z - c.z - (o.L + c.L) / 2; if (o.lane < 0 && !o.urgent && q < 45) { o.patience = 0; o.w = 1; } if (q < 34) lim = Math.min(lim, Math.max(1.5, o.v + (q - 3) * .55));
    }
    if (back > 0 && Math.abs(this.x - c.x) < c.W / 2 + .45) { // une fois doublé, il suit sans jamais percuter
      const q = back - c.L / 2 - 1.1; if (q < 30) lim = Math.min(lim, Math.max(0, this.v + (q - 5) * .8)); if (q < 1.5) { c.v = Math.min(c.v, this.v); c.z = Math.min(c.z, this.d - c.L / 2 - 2); }
    }
    c.v += Math.max(-16 * dt, Math.min(6 * dt, lim - c.v)); c.z += c.v * dt;
    if (!c.done && back > c.L / 2 + 1.5) { c.done = true; this.score += 500; this.on('doubled', c); }
  }
  canCross(c, far) { // la voie du milieu a-t-elle un trou, et l'autre interfile est-elle libre ?
    return !this.cars.some(o => o !== c && (Math.abs(o.x) < 1.7 || Math.abs(o.to !== null ? LANE_X[o.to] : 9) < 1.7 || (o.lane < 0 && Math.abs(o.x + c.ch) < 1.5)) && o.z - c.z > -(o.L + c.L) / 2 - 3 && o.z - c.z < (o.L + c.L) / 2 + far)
      && !(Math.abs(this.x - c.x) > .9 && c.z - this.d < 9 + Math.max(0, this.v - c.v) * 1.9 && this.d - c.z < 8 + Math.max(0, c.v - this.v)); // jamais sous les roues du joueur
  }
  // Vise le milieu du passage entre les deux files, là où les voitures laissent de la place.
  thread(c, dt, ahead, sp) {
    c.ch ??= c.x; const [lo, hi] = this.bounds(c.z + 6); let l = Math.max(lo - .5, c.ch - 2.2), h = Math.min(hi + .5, c.ch + 2.2), nl = -99, nh = 99;
    for (const o of this.cars) { if (o.lane < 0) continue; const q = o.z - c.z, m = (o.L + c.L) / 2; if (q < -m - .5 || q > m + ahead) continue; if (o.x < c.ch) nl = Math.max(nl, o.x + o.W / 2); else nh = Math.min(nh, o.x - o.W / 2); }
    l = Math.max(l, nl); h = Math.min(h, nh); const w = Math.max(c.ch - (c.urgent ? .3 : .65), Math.min(c.ch + (c.urgent ? .3 : .65), (l + h) / 2)); c.x += Math.max(-sp * dt, Math.min(sp * dt, w - c.x));
  }
  scooter(c, dt) {
    const g = c.z - this.d; if (c.out === undefined && g > 0 && g < 16 && Math.abs(c.x - this.x) < 1.3) c.w = (c.w || 0) + dt;
    if (c.patience === undefined) { // caractère : poli, distrait ou borné (ne s'écarte jamais)
      const r = this.rand() - (c.type === 'moto' ? .15 : 0); c.patience = r < .3 ? this.rnd(.6, 1.4) : r < .65 ? this.rnd(3, 6.5) : Infinity;
      if (c.patience === Infinity && c.type === 'scooter') c.v0 = c.v = this.rnd(50, 82) / KMH;
    }
    if (c.w > c.patience && c.out === undefined) { // il se range pour laisser passer
      const [bl, bh] = this.bounds(c.z + 20), s = [-1.8, 1.8].map(o => (c.ch ?? c.x) + o).find(x => x > bl && x < bh && !(g > -4 && Math.abs(x - this.x) < 1.6) && !this.cars.some(o => o !== c && Math.abs(o.x - x) < 1.6 && Math.abs(o.z - c.z) < (o.L + c.L) / 2 + 2)); if (s !== undefined) { c.out = s; c.blink = Math.sign(s - c.x); this.on('yield', c); }
    }
    if (c.out === undefined) {
      this.thread(c, dt, 14, 1.8);
      if ((c.sw = (c.sw ?? 1) - dt) <= 0) { // change d'interfile si le sien se ferme, revient à gauche, ou double s'il est pressé
        const L = this.closed(0, c.z + 90) || this.closed(0, c.z), R = this.closed(2, c.z + 90) || this.closed(2, c.z), left = c.ch < 0;
        const slow = c.rush && this.cars.some(o => o.lane < 0 && Math.abs(o.x - c.x) < 1 && o.z > c.z && o.z - c.z < 18 && o.v < c.v0 - 2);
        if ((left ? L || (slow && !R) : R || (!L && (slow || !c.rush))) && this.canCross(c, 16)) { c.ch = -c.ch; c.sw = 5; } else c.sw = .3;
      }
    }
    let lim = c.v0; if (g < 0 && Math.abs(c.x - this.x) < .9) lim = Math.min(lim, Math.max(0, this.v + (-g - 5) * .7));
    if (c.out !== undefined) { c.x += Math.max(-3 * dt, Math.min(3 * dt, c.out - c.x)); lim = 40 / KMH; }
    for (const o of this.cars) if (o !== c && o.z > c.z && Math.abs(o.x - c.x) < (o.W + c.W) / 2 + .08) { const q = o.z - c.z - (o.L + c.L) / 2; if (q < 26) lim = Math.min(lim, Math.max(0, o.v + (q - 3) * .7)); }
    c.v += Math.max(-10 * dt, Math.min(4 * dt, lim - c.v)); c.z += c.v * dt;
    const [lo, hi] = this.bounds(c.z + 6); c.x += Math.max(-3 * dt, Math.min(3 * dt, Math.max(lo - .1, Math.min(hi + .1, c.x)) - c.x));
  }
  collide() {
    for (const c of this.cars) {
      const rel = c.z - this.d, reach = c.L / 2 + .95, dx = this.x - c.x, clear = Math.abs(dx) - c.W / 2 - .27, was = c.rel ?? rel; c.rel = rel;
      if (Math.abs(rel) < reach) {
        c.min = Math.min(c.min ?? 9, clear);
        if (clear < 0 && was >= reach - .02 && this.inv <= 0) { // choc par l'arrière
          const dv = this.v - c.v; if (dv > 4.5 && this.v > 8 && clear < -.12) { this.dead = true; this.on('crash', c, dv); return; }
          if (clear < -.12) { this.v = Math.max(3, c.v - 1.5); this.d = c.z - reach - .03; c.rel = reach + .03; this.hit(c); if (this.dead) return; continue; }
        }
        if (clear < 0) { // frottement latéral
          const s = Math.sign(dx) || 1; this.x = c.x + s * (c.W / 2 + .3); this.tx = s > 0 ? Math.max(this.tx, this.x) : Math.min(this.tx, this.x); { const [lo, hi] = this.bounds(this.d); this.x = Math.max(lo - .2, Math.min(hi + .2, this.x)); } this.hit(c); if (this.dead) return;
        }
      } else if (was > -reach && rel <= -reach) {
        this.passed++; const m = c.min ?? 9;
        if (m < 1.3 && this.v - c.v > 5 && !c.hit) {
          const close = m < .34; this.comboT = 3.4;
          if (close) { this.near++; this.combo = Math.min(9, this.combo + 1); this.score += 50 * this.combo; } else this.score += 10 * this.combo;
          this.on('pass', c, close);
        }
      }
    }
  }
  hit(c) {
    c.hit = true; if (this.inv > 0) return; this.inv = 1.1; this.hits++; this.combo = 1; this.v *= .82;
    if (this.hits >= 3) { this.dead = true; this.on('crash', c, 5); } else this.on('hit', c);
  }
  // Pilote automatique : démo de l'accueil et tests d'équité.
  auto() {
    const need = 16 + this.v * 1.1; let best = null, here = null;
    const B = [0, 12, 25, 40, 55, 70, 90, 110].map(q => [q, ...this.bounds(this.d + q)]), [, lo, hi] = B[0];
    for (let x = lo; x <= hi + .01; x += .3) {
      let free = 120, v = 0; const at = Math.abs(x - this.x);
      for (const c of this.cars) {
        const g = c.z - this.d - c.L / 2 - 1; if (g < -c.L - 2 || g > 120) continue;
        const cx = c.to !== null ? [c.x, LANE_X[c.to], (c.x + LANE_X[c.to]) / 2] : c.out !== undefined ? [c.out] : [c.x];
        if (cx.some(q => Math.abs(q - x) < c.W / 2 + .4) && g < free) { free = Math.max(0, g); v = c.v; }
        const lo = Math.min(x, this.x), hi = Math.max(x, this.x); if (at > .5 && g < 5 + at * 2 && c.x + c.W / 2 + .3 > lo && c.x - c.W / 2 - .3 < hi) { free = Math.min(free, 0); v = c.v; }
      }
      const wall = B.find(b => x < b[1] || x > b[2])?.[0] ?? 120, dvx = Math.max(0, this.v - v), short = free < 110 && at > .8 && dvx * dvx / 20 + dvx * .3 + 3 > free ? 70 : 0, s = Math.min(free, wall, 90) - short - at * 4 - (q => q > .7 ? 14 : q * 6)(Math.min(...[-1.8, 1.8, 5.4].map(q => Math.abs(q - x)))); if (at < .8 && (!here || at < here.at)) here = { at, free, v }; if (!best || s > best.s) best = { s, x, free, v };
    }
    this.tx = best.x; const dv = Math.max(0, this.v - best.v); const need2 = o => { const q = Math.max(0, this.v - o.v); return o.free < 4 + q * q / 22 + q * .3; }; this.brake = need2(best) || (here && Math.abs(best.x - this.x) > .8 && need2(here)) || best.s < -30;
    const r = this.nextRadar - this.d; if (r < 130 && this.v * KMH > 50 && (this.v ** 2 - 190) / 28 > r - 6) this.brake = true;
    return need;
  }
}
if (typeof module !== 'undefined') module.exports = { Sim, PORTES, LANE_X };
