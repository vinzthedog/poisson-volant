// Interfile : règles du jeu, sans affichage (peut tourner sous Node pour les tests).
// Unités : mètres et secondes. x = position latérale, z = distance le long de l'autoroute.
'use strict';
const PORTES = ['Maillot', 'de Champerret', 'd’Asnières', 'de Clichy', 'de Saint-Ouen', 'de Clignancourt', 'de la Chapelle', 'd’Aubervilliers', 'de la Villette', 'de Pantin', 'des Lilas', 'de Bagnolet', 'de Montreuil', 'de Vincennes', 'Dorée', 'de Charenton', 'de Bercy', 'd’Ivry', 'd’Italie', 'de Gentilly', 'd’Orléans', 'de Châtillon', 'de Vanves', 'de Versailles', 'de Saint-Cloud', 'd’Auteuil', 'de Passy', 'Dauphine'].map(p => 'Porte ' + p);
const PORTE_GAP = 700, RADAR_GAP = 2100, RADAR_LIMIT = 50, KMH = 3.6;
const SIM_SPECS = { citadine: [3.8, 1.74], berline: [4.6, 1.8], suv: [4.4, 1.86], taxi: [4.6, 1.8], van: [5.3, 2], truck: [8.6, 2.4], scooter: [1.9, .72] };
const LANE_X = [-3.6, 0, 3.6], LANE_V = [51 / 3.6, 45 / 3.6, 38 / 3.6];

class Sim {
  constructor({ rand = Math.random, lenScale = 1, pace = 1, on = () => {} } = {}) {
    Object.assign(this, { rand, lenScale, pace, on, d: 0, x: 1.8, tx: 1.8, vx: 0, v: 17, t: 0, brake: false, score: 0, combo: 1, comboT: 0, hits: 0, inv: 0, dead: false, cars: [], near: 0, passed: 0, fines: 0, finesEuro: 0, porte: 0, nextRadar: 1500, lcT: 3, scT: 12, flow: [1, 1, 1], flowTo: [1, .9, 1.1], flT: 5, jams: [], jT: 4, lastJam: -1,  pitch: 0, id: 0, top: 0 });
    this.fill(40);
  }
  get level() { return Math.min(1, this.d / 9000); }
  get vmax() { return (96 + 74 * this.level) / KMH * this.pace; }
  rnd(a, b) { return a + this.rand() * (b - a); }
  lane(i) { return this.cars.filter(c => c.lane === i || c.to === i).sort((a, b) => a.z - b.z); }
  add(type, lane, z, x) {
    const [L, W] = SIM_SPECS[type], l = type === 'scooter' ? L : L * this.lenScale;
    const off = this.offset(type), c = { id: ++this.id, type, lane, to: null, z, L: l, W, off, wa: this.rnd(.03, .11), wf: this.rnd(.35, .8), wp: this.rnd(0, 6.3), x: x ?? LANE_X[lane] + off, v: 0, v0: 0, ci: this.rand() * 97 | 0, blink: 0, sig: 0 };
    c.v = c.v0 = type === 'scooter' ? this.rnd(60, 74) / KMH : LANE_V[lane] * this.rnd(.9, 1.1); this.cars.push(c); return c;
  }
  // Chacun sa place dans la file : certains serrent à gauche, d'autres à droite.
  offset(type) { const m = type === 'truck' ? .16 : type === 'van' ? .32 : .5; return (this.rand() + this.rand() - 1) * m * 1.25; }
  // Chaque file a son rythme, avec des bouchons qui se forment dans une seule file à la fois.
  lanes(dt) {
    if ((this.flT -= dt) <= 0) { this.flT = this.rnd(5, 10); this.flowTo[this.rand() * 3 | 0] = this.rnd(.55, 1.3); }
    for (let i = 0; i < 3; i++) this.flow[i] += (this.flowTo[i] - this.flow[i]) * Math.min(1, dt * .8);
    for (const j of this.jams) j.t -= dt;
    this.jams = this.jams.filter(j => j.t > 0 && j.z + j.len > this.d - 20);
    if ((this.jT -= dt) <= 0) {
      this.jT = this.rnd(5, 10); let i = this.rand() * 3 | 0; if (i === this.lastJam) i = (i + 1) % 3;
      if (!this.jams.some(j => j.lane === i)) { this.lastJam = i; this.jams.push({ lane: i, z: this.d + this.rnd(120, 190), len: this.rnd(35, 80), v: this.rnd(0, 13) / KMH, t: this.rnd(9, 17) }); }
    }
  }
  pace0(c) { let v = c.v0 * this.flow[c.lane]; for (const j of this.jams) if (j.lane === c.lane && c.z > j.z && c.z < j.z + j.len) v = Math.min(v, j.v); return v; }
  fill(from = 0) {
    for (let i = 0; i < 3; i++) {
      let z = this.d + from; for (const c of this.cars) if (c.lane === i) z = Math.max(z, c.z + c.L / 2);
      while (z < this.d + 250) {
        const r = this.rand(); let t = r < .3 ? 'citadine' : r < .48 ? 'berline' : r < .67 ? 'suv' : r < .76 ? 'taxi' : r < .92 ? 'van' : 'truck';
        const gap = this.rnd(6, 26 - 8 * this.level) + (this.rand() < .12 ? 16 : 0), L = SIM_SPECS[t][0] * this.lenScale, cz = z + gap + L / 2;
        // jamais deux camions côte à côte, ni sur la file de gauche
        if (t === 'truck' && (i === 0 || this.cars.some(c => c.type === 'truck' && Math.abs(c.z - cz) < 26))) t = 'suv';
        this.add(t, i, cz); z = cz + SIM_SPECS[t][0] * this.lenScale / 2;
      }
    }
  }
  step(dt) {
    if (this.dead) return; this.t += dt; const { d } = this;
    // --- moto ---
    if (this.brake) { this.v = Math.max(5, this.v - 15 * dt); this.pitch += (.07 - this.pitch) * Math.min(1, dt * 9); }
    else { this.v += Math.max(0, (this.vmax - this.v)) * (this.v < 20 ? .62 : .4) * dt; this.pitch += (-.025 * (1 - this.v / this.vmax) - this.pitch) * Math.min(1, dt * 6); }
    this.top = Math.max(this.top, this.v);
    this.tx = Math.max(-4.75, Math.min(4.75, this.tx));
    const want = Math.max(-10.5, Math.min(10.5, (this.tx - this.x) * 11)), ox = this.x; this.x += want * dt; this.vx += ((this.x - ox) / dt - this.vx) * Math.min(1, dt * 14);
    this.d += this.v * dt; this.score += this.v * dt * .5 * this.combo; this.inv = Math.max(0, this.inv - dt);
    if (this.combo > 1 && (this.comboT -= dt) <= 0) { this.combo = 1; this.on('comboLost'); }
    // --- trafic ---
    this.lanes(dt); for (const c of this.cars) if (c.type !== 'scooter') c.lim = this.pace0(c);
    const me = { z: this.d, L: 2.2, v: this.v };
    for (let i = 0; i < 3; i++) {
      const l = this.lane(i);
      for (let k = 0; k < l.length; k++) {
        const c = l[k], a = l[k + 1]; let lim = c.lim ?? c.v0;
        if (a) { const g = a.z - c.z - (a.L + c.L) / 2; lim = Math.min(lim, Math.max(0, a.v + (g - 4.5) * .7)); }
        const g = me.z - c.z - (c.L + me.L) / 2; if (c.z < me.z && Math.abs(this.x - c.x) < c.W / 2 + .5) lim = Math.min(lim, Math.max(0, me.v + (g - 4) * .8));
        c.lim = lim;
      }
    }
    for (const c of this.cars) {
      if (c.type === 'scooter') { this.scooter(c, dt); continue; }
      const lim = c.lim ?? c.v0, v1 = c.v; c.lim = undefined; c.v += Math.max(-9 * dt, Math.min(2.5 * dt, lim - c.v)); c.z += c.v * dt;
      c.bk = v1 - c.v > 1.1 * dt || c.v < 1 ? .35 : Math.max(0, (c.bk || 0) - dt); // feux stop
      if (c.to === null) { // flotte dans sa file, s'écarte si l'interfile se referme
        let want = c.off + c.wa * Math.sin(this.t * c.wf + c.wp);
        for (const o of this.cars) if (o !== c && o.type !== 'scooter' && Math.abs(o.z - c.z) < (o.L + c.L) / 2 + 3) { const g = Math.abs(o.x - c.x) - (o.W + c.W) / 2; if (g > .2 && g < 1.1) want += Math.sign(c.x - o.x) * (1.1 - g) * .8; }
        want = LANE_X[c.lane] + Math.max(-.6, Math.min(.6, want)); c.x += Math.max(-.5 * dt, Math.min(.5 * dt, want - c.x));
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
      const ok = this.cars.filter(c => c.to === null && c.type !== 'scooter' && c.type !== 'truck' && c.z > d + far && c.z < d + far + 45 && act.every(a => Math.abs(a.z - c.z) > 34));
      for (let n = 0; n < 6 && ok.length; n++) {
        const c = ok[this.rand() * ok.length | 0], s = c.lane === 0 ? 1 : c.lane === 2 ? -1 : this.rand() < .25 + .5 * (this.flow[0] > this.flow[2]) ? -1 : 1, to = c.lane + s, ch = (LANE_X[c.lane] + LANE_X[to]) / 2;
        if (this.lane(to).some(o => o !== c && Math.abs(o.z - c.z) < (o.L + c.L) / 2 + 2.6) || this.cars.some(o => o.type === 'scooter' && Math.abs(o.x - ch) < 1.6 && Math.abs(o.z - c.z) < 34)) continue;
        c.to = to; c.x0 = c.x; c.sig = 0; c.off = this.offset(c.type);
        const r = this.rand(); c.habit = r < .55 ? 0 : r < .75 ? 1 : 2; // 0 : clignotant avant, 1 : en même temps, 2 : jamais
        c.blink = c.habit ? 0 : s; break;
      }
    }
    if ((this.scT -= dt) <= 0 && this.d > 600) {
      this.scT = this.rnd(9, 17); const x = this.rand() < .5 ? -1.8 : 1.8, z = d + 170; if (!this.cars.some(c => c.to !== null && Math.abs(c.z - z) < 40)) this.add('scooter', -1, z, x);
    }
    this.collide(dt);
    for (const c of this.cars) if (c.z < this.d - 26 || c.z > this.d + 330) c.gone = true;
    if (this.cars.some(c => c.gone)) { this.cars.filter(c => c.gone).forEach(c => this.on('gone', c)); this.cars = this.cars.filter(c => !c.gone); }
    this.fill(110);
    // --- portes et radars ---
    const p = Math.floor(this.d / PORTE_GAP);
    if (p > this.porte) { this.porte = p; const lap = p % PORTES.length === 0; if (lap) this.score += 5000; this.on('porte', PORTES[p % PORTES.length], lap); }
    if (this.d > this.nextRadar) {
      const k = this.v * KMH; this.nextRadar += RADAR_GAP;
      if (k > RADAR_LIMIT + 5) { this.fines++; this.finesEuro += 135; this.score = Math.max(0, this.score - 500); this.combo = 1; this.on('flash', k); } else { this.score += 500 * this.combo; this.comboT = 4; this.on('radarOk'); }
    }
  }
  scooter(c, dt) {
    const g = c.z - this.d; if (c.out === undefined && g > 0 && g < 16 && Math.abs(c.x - this.x) < 1.3) c.w = (c.w || 0) + dt;
    if (c.w > .5 && c.out === undefined) { // il se range pour laisser passer
      const s = [-1.8, 1.8].map(o => c.x + o).find(x => !this.cars.some(o => o !== c && Math.abs(o.x - x) < 1.6 && Math.abs(o.z - c.z) < (o.L + c.L) / 2 + 2)); if (s !== undefined) { c.out = s; c.blink = Math.sign(s - c.x); this.on('yield'); }
    }
    let lim = c.v0;
    if (c.out !== undefined) { c.x += Math.max(-3 * dt, Math.min(3 * dt, c.out - c.x)); lim = 40 / KMH; }
    for (const o of this.cars) if (o !== c && o.z > c.z && Math.abs(o.x - c.x) < (o.W + c.W) / 2 + .08) { const q = o.z - c.z - (o.L + c.L) / 2; if (q < 26) lim = Math.min(lim, Math.max(0, o.v + (q - 3) * .7)); }
    c.v += Math.max(-10 * dt, Math.min(4 * dt, lim - c.v)); c.z += c.v * dt;
  }
  collide() {
    for (const c of this.cars) {
      const rel = c.z - this.d, reach = c.L / 2 + .95, dx = this.x - c.x, clear = Math.abs(dx) - c.W / 2 - .27, was = c.rel ?? rel; c.rel = rel;
      if (Math.abs(rel) < reach) {
        c.min = Math.min(c.min ?? 9, clear);
        if (clear < 0 && was >= reach - .02 && this.inv <= 0) { // choc par l'arrière
          const dv = this.v - c.v; if (dv > 4.5 && clear < -.12) { this.dead = true; this.on('crash', c, dv); return; }
          if (clear < -.12) { this.v = Math.max(3, c.v - 1.5); this.d = c.z - reach - .03; c.rel = reach + .03; this.hit(c); if (this.dead) return; continue; }
        }
        if (clear < 0) { // frottement latéral
          const s = Math.sign(dx) || 1; this.x = c.x + s * (c.W / 2 + .3); this.tx = s > 0 ? Math.max(this.tx, this.x) : Math.min(this.tx, this.x); this.x = Math.max(-4.95, Math.min(4.95, this.x)); this.hit(c); if (this.dead) return;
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
    const need = 16 + this.v * 1.1; let best = null;
    for (const x of [-1.8, 1.8, -1.5, 1.5, -2.1, 2.1, -1.25, 1.25, -2.35, 2.35, 0, -3.6, 3.6]) {
      let free = 120, v = 0; const at = Math.abs(x - this.x);
      for (const c of this.cars) {
        const g = c.z - this.d - c.L / 2 - 1; if (g < -c.L - 2 || g > 120) continue;
        const cx = c.to !== null ? [c.x, LANE_X[c.to], (c.x + LANE_X[c.to]) / 2] : c.out !== undefined ? [c.out] : [c.x];
        if (cx.some(q => Math.abs(q - x) < c.W / 2 + .33) && g < free) { free = Math.max(0, g); v = c.v; }
        const lo = Math.min(x, this.x), hi = Math.max(x, this.x); if (at > .5 && g < 5 + at * 2 && c.x + c.W / 2 + .3 > lo && c.x - c.W / 2 - .3 < hi) { free = Math.min(free, 0); v = c.v; }
      }
      const s = Math.min(free, 90) - at * 4 - (Math.abs(Math.abs(x) - 1.8) > .7 ? 14 : Math.abs(Math.abs(x) - 1.8) * 6); if (!best || s > best.s) best = { s, x, free, v };
    }
    this.tx = best.x; const dv = Math.max(0, this.v - best.v); this.brake = best.free < 4 + dv * dv / 24 + dv * .25;
    const r = this.nextRadar - this.d; if (r < 130 && this.v * KMH > 50 && (this.v ** 2 - 190) / 28 > r - 6) this.brake = true;
    return need;
  }
}
if (typeof module !== 'undefined') module.exports = { Sim, PORTES };
