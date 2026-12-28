// Interfile : directions artistiques et modèles 3D.
// Un style = une palette + des matières + une lumière + une caméra. Les modèles sont reconstruits à chaque changement.
'use strict';
const T = THREE;

const STYLES = [
  {
    id: 'sodium', name: 'Sodium',
    text: 'Le jour tombe pendant que tu roules. Lumière dorée après l’averse, coucher de soleil, puis pluie et lampadaires orange.',
    sw: ['#6f9ab5', '#ffd79a', '#ff8a1f', '#170d10'],
    sky: [[0, '#5b8bab'], [.16, '#93b3c0'], [.27, '#d9d8c8'], [.35, '#ffe2b0'], [1, '#e8d3ae']],
    fog: ['#e6d5b6', 60, 330],
    amb: ['#cfe0ec', '#8a7460', 1.35], sun: ['#ffdca6', 3.1, [10, 12, 5]],
    cam: { h: 4.5, back: 8.2, look: 14, ly: .9, fov: 56 },
    real: true, shadow: true, env: true, rain: ['#ffe9cf', .35, 260],
    // clés [jour, crépuscule, nuit] ; durée du cycle en mètres parcourus
    cyc: {
      day: 1000, fall: 750, night: 1600, rise: 750,
      sky: [
        [[0, '#5b8bab'], [.16, '#93b3c0'], [.27, '#d9d8c8'], [.35, '#ffe2b0'], [1, '#e8d3ae']],
        [[0, '#35406f'], [.14, '#80588a'], [.25, '#e8765a'], [.35, '#ffb95e'], [1, '#b8643c']],
        [[0, '#0f0914'], [.12, '#2a121c'], [.24, '#6e2e14'], [.34, '#c4611f'], [1, '#2a130c']]],
      fog: ['#e6d5b6', '#e08a55', '#5a2610'], near: [60, 45, 30], far: [330, 290, 250],
      ambA: ['#cfe0ec', '#b58aa8', '#a0604c'], ambB: ['#8a7460', '#6a3f34', '#3a180c'], amb: [1.35, 1.05, .95],
      sun: ['#ffdca6', '#ff8748', '#ff9a3c'], sunI: [3.1, 2.3, .28], env: [1, .5, .05],
      landmark: ['#a58a72', '#7d4a48', '#ffae4a'], skyline: ['#c3bba9', '#a65a4a', '#3a1a14'],
    },
    c: {
      road: '#666970', line: '#f3efe4', wall: '#b9b2a4', wall2: '#96907f', ground: '#6d7d4e', metal: '#5b6670',
      paint: ['#e4e4e0', '#2b2f38', '#9c2a22', '#4d6580', '#a3a7a8', '#1b1d23', '#c9b48e'], glass: '#18212a', dark: '#1a1b1f',
      tail: '#e0200f', head: '#fff6dc', blink: '#ff9a10', plate: '#f4f3ee', tyre: '#141417',
      brick: ['#a8583c', '#bd7650', '#94503a'], tower: ['#d6cfc0', '#9fb1ba'], roof: '#6f7a86', win: ['#33424e', '#4a5f6e', '#33424e', '#8fa9b5'],
      leaf: ['#4c6b38', '#6a8440'], trunk: '#4b3a2d', truck: ['#e2dfd6', '#9c2a22', '#3f5f7a'], landmark: '#a58a72', skyline: '#c3bba9',
      suit: '#22242b', suit2: '#ff7a1a', helmet: '#f3ede4', bike: '#c4200f', bike2: '#1b1c21', bag: '#ff7a1a',
    },
  },
  {
    id: 'claire', name: 'Ligne claire',
    text: 'Une case de bande dessinée au petit matin. Trait noir, aplats francs, ombres nettes.',
    sw: ['#8fd0cf', '#e8452c', '#f4b92f', '#1c1a26'],
    sky: [[0, '#58b3c4'], [.2, '#93d3cf'], [.36, '#fbe9b0'], [1, '#fbe9b0']],
    fog: ['#f3e3b2', 90, 330],
    amb: ['#ffffff', '#e9cfae', 1.9], sun: ['#fff3d6', 2.1, [9, 15, 7]],
    cam: { h: 4.6, back: 8.4, look: 14, ly: .9, fov: 55 },
    toon: true, outline: ['#1c1a26', .0021], shadow: true, rain: ['#ffffff', .75, 46], clouds: true,
    cyc: {
      day: 1000, fall: 750, night: 1600, rise: 750,
      sky: [
        [[0, '#58b3c4'], [.2, '#93d3cf'], [.36, '#fbe9b0'], [1, '#fbe9b0']],
        [[0, '#7a5a9e'], [.16, '#e0708a'], [.33, '#ffbe5c'], [1, '#ffbe5c']],
        [[0, '#121a42'], [.2, '#22336f'], [.35, '#41599a'], [1, '#41599a']]],
      fog: ['#f3e3b2', '#f5a767', '#2b3f7c'], near: [90, 80, 60], far: [330, 320, 300],
      ambA: ['#ffffff', '#ffd9d2', '#8095e6'], ambB: ['#e9cfae', '#c98a8e', '#45549c'], amb: [1.9, 1.6, 1.25],
      sun: ['#fff3d6', '#ff9a56', '#93a9ff'], sunI: [2.1, 1.9, .6], env: [1, 1, 1],
      landmark: ['#c98f62', '#a2536a', '#ffd257'], skyline: ['#c3d9c0', '#c97a86', '#26356f'], cloud: ['#fffaf0', '#ffc9a8', '#4a5ea6'],
    },
    c: {
      road: '#a9a3b4', line: '#fffdf2', wall: '#efe3c8', wall2: '#dcc7a2', ground: '#8fb86a', metal: '#5d6f86',
      paint: ['#e8452c', '#f4b92f', '#1f8f93', '#fffaf0', '#2c4a7c', '#f08a4b', '#7fb7d6'], glass: '#26364f', dark: '#2a2836',
      tail: '#ff3b22', head: '#fff6c4', blink: '#ff9a00', plate: '#ffffff', tyre: '#1c1a26',
      brick: ['#d9744a', '#e39a5b', '#c65d43'], tower: ['#f3ead6', '#a9cfd2'], roof: '#6d7fa0', win: ['#2f5d78', '#3d7690', '#2f5d78', '#fff2c0'],
      leaf: ['#4f9a55', '#6eb257'], trunk: '#6d4a37', truck: ['#fffaf0', '#1f8f93', '#e8452c'], landmark: '#c98f62', skyline: '#c3d9c0',
      suit: '#2c4a7c', suit2: '#fffaf0', helmet: '#e8452c', bike: '#f4b92f', bike2: '#2a2836', bag: '#1f8f93',
    },
  },
  {
    id: 'jouet', name: 'Circuit jouet',
    text: 'Le périph posé sur le tapis de la chambre. Petites voitures dodues, plastique brillant, flou de maquette.',
    sw: ['#ffb9ae', '#2f7de0', '#ffd02e', '#58bd6b'],
    sky: [[0, '#ff9f98'], [.34, '#ffc0b2'], [.5, '#ffdccb'], [1, '#ffdccb']],
    fog: ['#ffd3c3', 70, 230],
    amb: ['#fff4ee', '#ffb8a4', 1.25], sun: ['#fff1dc', 2.5, [8, 15, 6]],
    cam: { h: 6.8, back: 9.4, look: 13, ly: .2, fov: 50 },
    toy: true, shadow: true, tilt: true, env: true, rain: ['#ffffff', 0, 0],
    c: {
      road: '#5d6478', line: '#fff8ec', wall: '#ff7d5c', wall2: '#ffd02e', ground: '#62c274', metal: '#f4f0ea',
      paint: ['#ef3b36', '#2f7de0', '#ffd02e', '#33b864', '#ff8a2b', '#fff8ec', '#9b5de0', '#ff7fae'], glass: '#27507c', dark: '#3a3f50',
      tail: '#ff2f2f', head: '#fff3b8', blink: '#ff9500', plate: '#ffffff', tyre: '#2b2d38',
      brick: ['#f0714f', '#f7a24a', '#ea5a63'], tower: ['#5aa9e8', '#fff0d8', '#ffd02e'], roof: '#fff8ec', win: ['#fff8ec', '#bfe6ff', '#fff8ec'],
      leaf: ['#2fa65a', '#4cc06a'], trunk: '#a9714b', truck: ['#2f7de0', '#ffd02e', '#33b864'], landmark: '#ff8f84', skyline: '#ffb3a6',
      suit: '#ffd02e', suit2: '#ef3b36', helmet: '#fff8ec', bike: '#ef3b36', bike2: '#3a3f50', bag: '#2f7de0',
    },
  },
  {
    id: 'signal', name: 'Signalétique',
    text: 'Le jeu dessiné comme un panneau routier. Vue de haut, aplats bleu autoroute, blanc, jaune et rouge.',
    sw: ['#0f47b8', '#ffffff', '#ffcc00', '#d8121b'],
    sky: [[0, '#0f47b8'], [1, '#0f47b8']],
    fog: ['#0f47b8', 900, 1000],
    amb: ['#ffffff', '#c9d6ff', 2.1], sun: ['#ffffff', 1.5, [7, 16, 5]],
    ortho: { w: 16.5, el: 42 }, pace: .8, rain: ['#ffffff', 0, 0],
    c: {
      road: '#0f47b8', line: '#ffffff', wall: '#ffffff', wall2: '#0a3388', ground: '#0a7a45', metal: '#ffffff',
      paint: ['#ffffff', '#ffffff', '#ffcc00', '#ffffff', '#ffcc00', '#9db8ee'], glass: '#0a2f80', dark: '#0a1d4a',
      tail: '#d8121b', head: '#ffffff', blink: '#ff8a00', plate: '#ffffff', tyre: '#0a1d4a',
      brick: ['#7b3d1e', '#8d4a27'], tower: ['#ffffff', '#ffcc00'], roof: '#5d2c14', win: ['#ffffff', '#ffcc00'],
      leaf: ['#0d9a57', '#12ad63'], trunk: '#0a5a34', truck: ['#ffffff', '#ffcc00', '#ffffff'], landmark: '#ffffff', skyline: '#0a3388',
      suit: '#d8121b', suit2: '#ffffff', helmet: '#ffffff', bike: '#d8121b', bike2: '#0a1d4a', bag: '#0a7a45',
    },
  },
];

const LANE = 3.6, LANES = [-LANE, 0, LANE], CHUNK = 40, CHUNKS = 8;

function rng(seed) { let a = seed * 2654435761 >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// --- Assemblage de géométries colorées par sommet ---
class Builder {
  constructor() { this.e = []; this.emit = null; this.p = []; this.n = []; this.c = []; this.uv = []; this.ink = []; this.outline = true; }
  add(g, color, m) {
    g = g.index ? g.toNonIndexed() : g;
    if (m) g.applyMatrix4(m);
    g.computeVertexNormals();
    const E = this.emit && new T.Color(this.emit), c = new T.Color(color), n = g.attributes.position.count;
    for (const v of g.attributes.position.array) this.p.push(v);
    for (const v of g.attributes.normal.array) this.n.push(v);
    for (const v of g.attributes.uv.array) this.uv.push(v);
    for (let i = 0; i < n; i++) { this.c.push(c.r, c.g, c.b); this.ink.push(this.outline); this.e.push(...(E ? [E.r, E.g, E.b] : [0, 0, 0])); }
    g.dispose();
    return this;
  }
  at(x, y, z, rx = 0, ry = 0, rz = 0) { return new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1)); }
  box(w, h, d, x, y, z, c, seg = 1, rx = 0) { return this.add(new T.BoxGeometry(w, h, d, 1, 1, seg), c, this.at(x, y, z, rx)); }
  cyl(r1, r2, h, x, y, z, c, seg = 10, rx = 0, rz = 0) { return this.add(new T.CylinderGeometry(r1, r2, h, seg), c, this.at(x, y, z, rx, 0, rz)); }
  ball(r, x, y, z, c, d = 1) { return this.add(new T.IcosahedronGeometry(r, d), c, this.at(x, y, z)); }
  quad(w, h, x, y, z, ry, c, rx = 0, seg = 1) { return this.add(new T.PlaneGeometry(w, h, 1, seg), c, this.at(x, y, z, rx, ry)); }
  limb(a, b, r, c, r2 = r) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    return this.add(new T.CylinderGeometry(r2, r, L + r * .8, 7), c, new T.Matrix4().compose(A.add(B).multiplyScalar(.5), q, new T.Vector3(1, 1, 1)));
  }
  // Profil latéral (z, y) extrudé sur la largeur, resserré vers le haut.
  side(pts, w, c, { r = .1, bevel = .05, taper = 0, y0 = 0 } = {}) {
    const s = new T.Shape(), n = pts.length, V = pts.map(p => new T.Vector2(...p));
    V.forEach((p, i) => {
      const a = V[(i + n - 1) % n], b = V[(i + 1) % n];
      const ra = Math.min(r, p.distanceTo(a) * .45), rb = Math.min(r, p.distanceTo(b) * .45);
      const s1 = p.clone().lerp(a, ra / p.distanceTo(a)), s2 = p.clone().lerp(b, rb / p.distanceTo(b));
      if (i) s.lineTo(s1.x, s1.y); else s.moveTo(s1.x, s1.y);
      s.quadraticCurveTo(p.x, p.y, s2.x, s2.y);
    });
    const g = new T.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 3 });
    g.translate(0, 0, -(w - bevel * 2) / 2);
    if (taper) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) * (1 - taper * Math.max(0, P.getY(i) - y0))); }
    return this.add(g, c, new T.Matrix4().makeRotationY(-Math.PI / 2));
  }
  geo(onlyInk) {
    const g = new T.BufferGeometry();
    let { p, n, c, uv } = this;
    if (onlyInk) {
      const P = [], N = [];
      this.ink.forEach((k, i) => { if (k) { P.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); N.push(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]); } });
      const sum = new Map(), key = i => `${Math.round(P[i] * 200)},${Math.round(P[i + 1] * 200)},${Math.round(P[i + 2] * 200)}`;
      for (let i = 0; i < P.length; i += 3) { const k = key(i), s = sum.get(k) || [0, 0, 0]; s[0] += N[i]; s[1] += N[i + 1]; s[2] += N[i + 2]; sum.set(k, s); }
      for (let i = 0; i < P.length; i += 3) { const s = sum.get(key(i)), l = Math.hypot(...s) || 1; N[i] = s[0] / l; N[i + 1] = s[1] / l; N[i + 2] = s[2] / l; }
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
      g.setAttribute('aS', new T.Float32BufferAttribute(N, 3));
      return g;
    }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    if (this.e.some(v => v)) g.setAttribute('aE', new T.Float32BufferAttribute(this.e, 3));
    return g;
  }
}

const SPECS = {
  citadine: { L: 3.8, W: 1.74, H: 1.52, nose: -.75, tail: 1.75, belt: .88 },
  berline: { L: 4.6, W: 1.8, H: 1.42, nose: -.8, tail: 1.75, belt: .86 },
  suv: { L: 4.4, W: 1.86, H: 1.72, nose: -.85, tail: 2.05, belt: 1.02 },
  taxi: { L: 4.6, W: 1.8, H: 1.42, nose: -.8, tail: 1.75, belt: .86 },
  van: { L: 5.3, W: 2, H: 2.45 },
  truck: { L: 8.6, W: 2.4, H: 3.45 },
  scooter: { L: 1.9, W: .72, H: 1.7 }, moto: { L: 2.1, W: .76, H: 1.7 },
  semi: { L: 15.6, W: 2.5, H: 4 },
  police: { L: 4.6, W: 1.82, H: 1.46, nose: -.8, tail: 1.75, belt: .86 },
  samu: { L: 5.3, W: 1.96, H: 2.45 }, pompiers: { L: 5.3, W: 1.96, H: 2.45 },
};

const BIKES = { scooter: 1, moto: 1 }, VANS = { van: 1, samu: 1, pompiers: 1 }, RESCUE = { police: 1, samu: 1, pompiers: 1 };
class Art {
  constructor(renderer) {
    this.r = renderer;
    this.bend = { value: new T.Vector2() }; this.lit = { value: 0 }; this.wide = { value: [new T.Vector4(), new T.Vector4()] };
    this.rad = this.radial(); this.disc = this.radial(true);
    this.i = -1;
  }

  radial(flat) { // flat : halo dessiné en deux aplats, façon BD
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    if (flat) { x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.42)'; x.beginPath(); x.arc(32, 32, 16, 0, 7); x.fill(); return new T.CanvasTexture(c); }
    g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(.6, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  }

  // Courbe la route dans le shader : les objets restent droits dans la simulation.
  // wide = 1 : ce qui est à droite de la route s'écarte quand une voie s'ajoute ; 2 : pointillés visibles seulement là.
  bent(m, ink, lit, wide) {
    m.onBeforeCompile = s => {
      s.uniforms.uBend = this.bend;
      if (wide) {
        s.uniforms.uW = this.wide;
        s.vertexShader = s.vertexShader.replace('void main() {', `uniform vec4 uW[2];
          float wideAt(float z) { float w = 0.; for (int i = 0; i < 2; i++) w += smoothstep(uW[i].x, uW[i].y, -z) - smoothstep(uW[i].z, uW[i].w, -z); return clamp(w, 0., 1.); }
          void main() {`).replace('#include <begin_vertex>', `#include <begin_vertex>
          { float w = wideAt(transformed.z + modelMatrix[3].z); ${wide === 2 ? 'if (w < .97) transformed.y = -4.;' : 'if (transformed.x > 5.) transformed.x += 3.6 * w;'} }`);
      }
      if (lit) { // tout ce qui s'allume la nuit : feux, fenêtres, lampadaires
        s.uniforms.uLit = this.lit;
        s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec3 aE; varying vec3 vE;\nvoid main() { vE = aE;');
        s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uLit; varying vec3 vE;\nvoid main() {').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vE * uLit;');
      }
      s.vertexShader = s.vertexShader.replace('void main() {', `uniform vec2 uBend;${ink ? 'attribute vec3 aS;' : ''}\nvoid main() {`)
        .replace('#include <project_vertex>', `#include <project_vertex>
          ${ink ? `mvPosition.xyz += normalize(normalMatrix * aS) * ${ink.toFixed(5)} * max(4., -mvPosition.z);` : ''}
          mvPosition.xy += uBend * mvPosition.z * mvPosition.z;
          gl_Position = projectionMatrix * mvPosition;`);
    };
    m.customProgramCacheKey = () => 'bend' + (ink || '') + (lit ? 'E' : '') + (wide || '');
    return m;
  }

  solid(o, wide) {
    const S = this.S;
    if (S.toon) return this.bent(new T.MeshToonMaterial({ gradientMap: this.ramp, ...o }), 0, !!(S.cyc && o.vertexColors), wide);
    if (S.toy) return this.bent(new T.MeshStandardMaterial({ roughness: .32, metalness: 0, envMapIntensity: .55, ...o }), 0, 0, wide);
    if (S.real) { const m = this.bent(new T.MeshStandardMaterial({ roughness: .5, metalness: .1, ...o }), 0, !!o.vertexColors, wide); m.kEnv = .7; m.envMapIntensity = .7 * (this.envK ?? 1); this.envM.push(m); return m; }
    return this.bent(new T.MeshLambertMaterial(o), 0, 0, wide);
  }
  paint(c) { return this.paints[c] ||= this.solid({ color: c }); }

  mesh(g, m, cast = true) { const o = new T.Mesh(g, m); o.frustumCulled = false; o.castShadow = cast && !!this.S.shadow; o.receiveShadow = !!this.S.shadow; return o; }
  inked(b, cast, wide) { const g = new T.Group(), m = this.mesh(b.geo(), wide ? this.vcW : this.vc, cast); if (wide) m.customDepthMaterial = this.depthW; g.add(m); if (this.S.outline) g.add(this.mesh(b.geo(true), wide ? this.inkW : this.ink, false)); return g; }

  set(i) {
    if (this.scene) this.dispose();
    const S = this.S = STYLES[i]; this.i = i;
    const sc = this.scene = new T.Scene();
    this.envM = []; this.k = -1; this.paints = {}; this.geos = {}; this.pool = {};
    this.ramp = new T.DataTexture(new Uint8Array([150, 255]), 2, 1, T.RedFormat); this.ramp.needsUpdate = true;
    this.vc = this.solid({ vertexColors: true, side: T.FrontSide });
    this.vcW = this.solid({ vertexColors: true }, 1); this.vcD = this.solid({ vertexColors: true }, 2); this.depthW = this.bent(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), 0, 0, 1);
    this.flat = this.bent(new T.MeshBasicMaterial({ vertexColors: true }));
    this.glow = this.bent(new T.MeshBasicMaterial({ vertexColors: true, map: S.toon ? this.disc : this.rad, blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false, side: T.DoubleSide }));
    this.glowN = this.glow.clone(); this.bent(this.glowN); this.glowB = this.glow.clone(); this.bent(this.glowB); // N : seulement la nuit ; B : clignotants
    this.ink = S.outline && this.bent(new T.MeshBasicMaterial({ color: S.outline[0], side: T.BackSide }), S.outline[1]); this.inkW = S.outline && this.bent(new T.MeshBasicMaterial({ color: S.outline[0], side: T.BackSide }), S.outline[1], 0, 1);

    const cv = this.skyC = document.createElement('canvas'); cv.width = 128; cv.height = 256; this.paintSky(S.sky, S.real ? 1 : 0);
    sc.background = new T.CanvasTexture(cv); sc.background.colorSpace = T.SRGBColorSpace;
    sc.fog = new T.Fog(S.fog[0], S.fog[1], S.fog[2]);

    this.hemi = new T.HemisphereLight(...S.amb); sc.add(this.hemi);
    const sun = this.sun = new T.DirectionalLight(S.sun[0], S.sun[1]);
    sun.position.set(...S.sun[2]).multiplyScalar(3); sun.position.z -= 22; sun.target.position.set(0, 0, -22); sc.add(sun, sun.target);
    if (S.shadow) {
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0025; sun.shadow.normalBias = .09; sun.shadow.radius = S.toy ? 5 : 1;
      Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 42, bottom: -30, near: 1, far: 130 });
    }
    if (S.cyc) { const s = new T.SpotLight('#fff0d8', 0, 60, .42, S.toon ? .12 : .8, .3); s.position.set(0, 1.1, -.8); s.target.position.set(0, .7, -20); this.spot = s; sc.add(s, s.target); } else this.spot = null;
    if (S.env) sc.environment = this.studio();

    this.cam = S.ortho ? new T.OrthographicCamera(-1, 1, 1, -1, -200, 400) : new T.PerspectiveCamera(S.cam.fov, 1, .3, 700);
    this.buildRoad(); this.buildChunks(); this.buildSky(); this.buildSigns(); this.buildWorks(); this.buildCrash(); this.buildStreaks(); this.buildFx();
    this.bike = this.buildBike(false); sc.add(this.bike);
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = S.toy ? T.PCFSoftShadowMap : T.PCFShadowMap;
    this.resize(this.w || 400, this.h || 800);
  }

  paintSky(stops, clouds, stars) {
    const x = this.skyC.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); stops.forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, 128, 256);
    if (stars > 0) { const r = rng(40); x.fillStyle = '#fff6d0'; for (let i = 0; i < 44; i++) { x.globalAlpha = stars * (.5 + r() * .5); const w = r() < .25 ? 1.3 : .8; x.fillRect(r() * 128, r() * r() * 78, w, w * .95); } x.globalAlpha = 1; }
    if (clouds > .02) { const r = rng(8); x.globalAlpha = clouds; for (let i = 0; i < 46; i++) { const cx = r() * 128, cy = 4 + r() * r() * 75, w = 13 + r() * 25, q = x.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, i % 3 ? 'rgba(255,240,220,.34)' : 'rgba(104,112,138,.28)'); q.addColorStop(1, 'rgba(255,240,220,0)'); x.save(); x.translate(cx, cy); x.scale(w, w * .3); x.fillStyle = q; x.fillRect(-1, -1, 2, 2); x.restore(); } x.globalAlpha = 1; }
  }
  // 0 = plein jour, 1 = pleine nuit, selon la distance parcourue.
  nightAt(d) {
    const c = this.S.cyc; if (!c) return 0; let m = d % (c.day + c.fall + c.night + c.rise);
    if (m < c.day) return 0; if ((m -= c.day) < c.fall) return m / c.fall; if ((m -= c.fall) < c.night) return 1; return 1 - (m - c.night) / c.rise;
  }
  setTime(k) {
    if (Math.abs(k - this.k) < .012 && !((k === 0 || k === 1) && this.k !== k)) return; this.k = k;
    const c = this.S.cyc, j = k < .5 ? 0 : 1, f = k * 2 - j, A = new T.Color(), B = new T.Color(), col = a => A.set(a[j]).lerp(B.set(a[j + 1]), f), num = a => a[j] + (a[j + 1] - a[j]) * f;
    this.paintSky(c.sky[j].map(([o, h], i) => { const [o2, h2] = c.sky[j + 1][i]; return [o + (o2 - o) * f, A.set(h).lerp(B.set(h2), f).getStyle()]; }), this.S.real ? 1 - k * .75 : 0, this.S.toon ? Math.max(0, k * 2.5 - 1.5) : 0); this.scene.background.needsUpdate = true;
    const F = this.scene.fog; F.color.copy(col(c.fog)); F.near = num(c.near); F.far = num(c.far);
    this.hemi.color.copy(col(c.ambA)); this.hemi.groundColor.copy(col(c.ambB)); this.ambI = num(c.amb); this.sun.color.copy(col(c.sun)); this.sun.intensity = num(c.sunI);
    this.envK = num(c.env); for (const m of this.envM) m.envMapIntensity = m.kEnv * this.envK;
    const on = Math.max(0, Math.min(1, (k - .35) / .4)); this.on = on; // les lumières s'allument au crépuscule
    this.spot.intensity = 5 * on; const day = this.S.real ? .26 : 0; this.glow.color.setScalar(day + (1 - day) * on); this.glow.visible = day + on > 0; this.glowN.color.setScalar(on); this.glowN.visible = on > 0;
    this.mLand.color.copy(col(c.landmark)); this.mSky.color.copy(col(c.skyline)); this.beam.material.opacity = .16 * on; this.beam.visible = on > 0;
    if (c.cloud) this.mCloud.color.copy(col(c.cloud));
    if (this.sunD) { // le soleil descend derrière les toits, puis la lune monte
      this.sunD.position.y = 122 - 118 * Math.min(1, k * 1.7); this.sunD.visible = k < .62; this.moon.position.y = 10 + 98 * Math.max(0, k * 2 - 1); this.moon.visible = k > .55;
    }
    if (this.S.real) this.rain.geometry.setDrawRange(0, Math.round(30 + 230 * Math.max(0, k * 2 - 1)) * 2);
  }

  studio() {
    if (this.S.real) { // ciel reflété par les flaques et les carrosseries
      const s = new T.Scene(), g = new T.SphereGeometry(20, 24, 24), P = g.attributes.position, c = [], hi = new T.Color('#7fa9c4'), lo = new T.Color('#ffe6bd').multiplyScalar(1.15), gr = new T.Color('#4a4640');
      for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 20, k = y < 0 ? gr.clone() : lo.clone().lerp(hi, Math.min(1, y * 1.8)); c.push(k.r, k.g, k.b); }
      g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
      const p = new T.PMREMGenerator(this.r), t = p.fromScene(s); p.dispose(); g.dispose(); return t.texture;
    }
    const s = new T.Scene(); s.background = new T.Color('#c9a89f');
    const add = (w, h, x, y, z, k) => { const m = new T.Mesh(new T.BoxGeometry(w, h, .1), new T.MeshBasicMaterial({ color: new T.Color(k, k, k) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    add(6, 3, 4, 7, 4, 9); add(3, 7, -8, 3, 0, 4); add(8, 2, 0, 5, -9, 4);
    const p = new T.PMREMGenerator(this.r), t = p.fromScene(s, .03); p.dispose(); return t.texture;
  }

  dispose() {
    this.scene.traverse(o => { o.geometry?.dispose(); if (o.material) { if (o.material.map && o.material.map !== this.rad && o.material.map !== this.disc) o.material.map.dispose(); o.material.dispose(); } });
    for (const g of Object.values(this.geos)) for (const k in g) g[k]?.dispose?.();
    for (const m of Object.values(this.paints)) m.dispose();
    this.chunkGeos.forEach(c => { c.g.dispose(); c.ink?.dispose(); c.glow?.dispose(); });
    this.puddles?.dispose(); this.scene.background.dispose(); this.scene.environment?.dispose(); this.sun.shadow.map?.dispose(); this.ramp.dispose();
  }

  // --- Décor ---
  // Bitume : grain, traces de roues, joints, rustines et fissures. Une tuile = 68 m de route.
  tarmac() {
    const S = this.S; if (S.ortho) return null;
    const W = 1024, H = 2048, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), r = rng(63), px = W / 27.6, py = H / 68, X = m => (m + 17.4) * px;
    const ink = S.toon, soft = S.toy; x.fillStyle = ink ? '#f6f6f6' : soft ? '#f2f2f2' : '#c4c4c4'; x.fillRect(0, 0, W, H);
    const tall = (y, h, f) => { for (const o of [0, -H]) { x.save(); x.translate(0, y + o); f(); x.restore(); } };
    if (!ink) for (let i = 0; i < 70; i++) { const y = r() * H, w = 40 + r() * 170, h = 60 + r() * 260, cx = r() * W, l = r() < .5; tall(y, h, () => { x.translate(cx, 0); x.scale(w, h); const q = x.createRadialGradient(0, 0, 0, 0, 0, 1), a = soft ? .05 : .16; q.addColorStop(0, l ? `rgba(255,255,255,${a})` : `rgba(40,40,46,${a})`); q.addColorStop(1, 'rgba(128,128,128,0)'); x.fillStyle = q; x.fillRect(-1, -1, 2, 2); }); }
    // traces de roues, plus sombres au centre des files
    for (const l of [-3.6, 0, 3.6, 7.2, -8.2, -11.6, -15.1]) for (const [o, w, a] of [[-.78, .5, .13], [.78, .5, .13], [0, .55, .09]]) { const g = x.createLinearGradient(X(l + o - w), 0, X(l + o + w), 0), c = ink ? a * .5 : soft ? a * .5 : a * 1.5; g.addColorStop(0, 'rgba(20,20,26,0)'); g.addColorStop(.5, `rgba(20,20,26,${c})`); g.addColorStop(1, 'rgba(20,20,26,0)'); x.fillStyle = g; x.fillRect(X(l + o - w), 0, w * 2 * px, H); }
    // rustines rectangulaires bordées de goudron
    for (let i = 0; i < (soft ? 5 : ink ? 8 : 13); i++) { const w = (1 + r() * 2.1) * px, h = (1.6 + r() * 7) * py, cx = X(r() * 21 - 16.5), y = r() * H, d = r() < .65; tall(y, h, () => { x.fillStyle = d ? `rgba(24,24,30,${ink || soft ? .12 : .3})` : `rgba(255,255,255,${ink || soft ? .2 : .16})`; x.fillRect(cx, 0, w, h); x.strokeStyle = `rgba(14,14,18,${ink ? .34 : soft ? .1 : .55})`; x.lineWidth = ink ? 2 : 3.5; x.strokeRect(cx, 0, w, h); }); }
    // joints transversaux et fissures colmatées
    if (!soft) {
      for (let i = 0; i < 6; i++) { const y = (i + r() * .6) * H / 6; x.fillStyle = `rgba(12,12,16,${ink ? .3 : .5})`; x.fillRect(X(-5.4), y, 10.8 * px, ink ? 2 : 3); }
      x.lineJoin = 'round'; for (let i = 0; i < 26; i++) { let cx = r() * W, y = r() * H; const pts = [[cx, 0]]; let yy = 0, n = 5 + r() * 9; const cross = r() < .35; while (n-- > 0) { cx += (r() - .5) * (cross ? 70 : 26); yy += cross ? r() * 14 : 14 + r() * 30; pts.push([cx, yy]); } tall(y, yy, () => { x.strokeStyle = `rgba(12,12,16,${ink ? .5 : .62})`; x.lineWidth = ink ? 2.4 : 2 + r() * 2.5; x.beginPath(); pts.forEach((p, k) => k ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); }); }
    }
    if (ink) { x.fillStyle = 'rgba(28,26,38,.5)'; for (let i = 0; i < 1500; i++) { const cx = r() * W, y = r() * H, k = 1 + r() * 2; x.fillRect(cx, y, k * 1.6, k); if (i % 5 === 0) x.fillRect(cx + 5, y + 3, k, k); } } // points à l'encre
    else { // grain
      const im = x.getImageData(0, 0, W, H), a = im.data, k = soft ? 9 : 62; for (let i = 0; i < a.length; i += 4) { const g = (r() + r() - 1) * k + (r() < .012 && !soft ? 60 : 0); a[i] += g; a[i + 1] += g; a[i + 2] += g; } x.putImageData(im, 0, 0);
    }
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, 5); t.anisotropy = Math.min(8, this.r.capabilities.getMaxAnisotropy()); return t;
  }
  buildRoad() {
    const S = this.S, C = S.c, b = new Builder();
    b.quad(27.6, 340, -3.6, 0, -140, 0, C.road, -Math.PI / 2, 68);
    let rm = this.vc; this.puddles = null; this.asphalt = this.tarmac();
    if (S.real) { // flaques : zones lisses qui défilent avec la route
      const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'), r = rng(21); x.fillStyle = 'rgb(0,132,0)'; x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 20; i++) { const cx = r() * 256, cy = r() * 256, w = 8 + r() * 20, h = 10 + r() * 34; for (const o of [-256, 0, 256]) { x.save(); x.translate(cx, cy + o); x.scale(w, h); const q = x.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(.3, 'rgba(0,38,0,.9)'); q.addColorStop(1, 'rgba(0,38,0,0)'); x.fillStyle = q; x.fillRect(-1, -1, 2, 2); x.restore(); } }
      const t = this.puddles = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, 340 / 34); t.anisotropy = 8;
      rm = this.bent(new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, roughnessMap: t, map: this.asphalt, bumpMap: this.asphalt, bumpScale: 1.6 })); rm.kEnv = 1; this.envM.push(rm);
    }
    else if (this.asphalt) rm = this.solid({ vertexColors: true, map: this.asphalt });
    this.scene.add(this.road = this.mesh(b.geo(), rm, false));
    const l = new Builder(); if (S.cyc) l.emit = '#54483a'; const lw = S.toy || S.toon || S.ortho ? .2 : .15;
    for (let i = -2; i < 24; i++) for (const x of [-1.8, 1.8, -9.9, -13.4]) l.quad(lw, 3.4, x, .012, -i * 13, 0, C.line, -Math.PI / 2);
    for (const x of [-5.25, 5.25, -6.5, -16.8]) l.quad(lw, 338, x, .012, -140, 0, C.line, -Math.PI / 2, 68);
    this.lines = this.mesh(l.geo(), this.vcW, false);
    const l4 = new Builder(); if (S.cyc) l4.emit = '#54483a'; for (let i = -4; i < 48; i++) l4.quad(lw * 1.5, 3, 5.4, .012, -i * 6.5, 0, C.line, -Math.PI / 2);
    this.lines.add(this.mesh(l4.geo(), this.vcD, false)); this.scene.add(this.lines);
    const gr = new Builder(); gr.quad(260, 340, 0, -.12, -140, 0, C.ground, -Math.PI / 2, 40); this.scene.add(this.mesh(gr.geo(), this.vc, false));
  }

  block(b, r, s, inner, z, w, d, h, y0, col, brick) {
    const C = this.S.c, x = s * (inner + w / 2);
    b.outline = true; b.box(w, h, d, x, y0 + h / 2, z, col, 3);
    if (brick) b.box(w + .5, .5, d + .5, x, y0 + h, z, C.roof, 3); else b.box(w * .5, 1.6, d * .4, x, y0 + h + .8, z, C.roof);
    b.outline = false;
    const fl = brick ? 2.9 : 3.3, nf = Math.floor((h - 1) / fl), nz = Math.floor(d / 2.6), nx = Math.floor(w / 2.6);
    const lamp = ['#ffc36b', '#ff9d3e', '#ffe3ae'], pick = () => { if (this.S.cyc) b.emit = r() < .4 ? lamp[r() * 3 | 0] : null; return C.win[r() * C.win.length | 0]; }, wh = brick ? 1.6 : 1.9, ww = brick ? 1.05 : 1.9;
    for (let f = 0; f < nf; f++) {
      const y = y0 + 1.7 + f * fl;
      for (let i = 0; i < nz; i++) b.quad(ww, wh, s * (inner - .04), y, z - d / 2 + (i + .5) * d / nz, -s * Math.PI / 2, pick());
      for (let i = 0; i < nx; i++) b.quad(ww, wh, x - w / 2 + (i + .5) * w / nx, y, z + d / 2 + .04, 0, pick());
    }
    b.outline = true; b.emit = null;
  }
  tree(b, r, x, y, z) {
    const C = this.S.c, h = 2.2 + r() * 1.6, c = C.leaf[r() * C.leaf.length | 0];
    b.cyl(.16, .2, h, x, y + h / 2, z, C.trunk, 6);
    if (this.S.toy) { b.cyl(0, 1.7, 2.6, x, y + h + .7, z, c, 9); b.cyl(0, 1.3, 2.2, x, y + h + 2.1, z, c, 9); }
    else { b.ball(1.6 + r() * .5, x, y + h + .9, z, c); b.ball(1.1, x + .9, y + h + .2, z + .5, c); }
  }

  buildChunks() {
    const S = this.S, C = S.c;
    this.chunkGeos = ['brick', 'tower', 'park', 'bridge', 'tunnel', 'brick2'].map((k, n) => {
      const b = new Builder(), gl = new Builder(), r = rng(n + 11), z0 = -CHUNK / 2;
      // Séparateur central en béton, murs latéraux
      b.box(.28, .95, CHUNK, -5.9, .47, z0, C.wall, 6); b.box(.6, .3, CHUNK, -5.9, .15, z0, C.wall, 6);
      const tun = k === 'tunnel' && !S.ortho, wallH = S.ortho ? .9 : tun ? 6.3 : k === 'park' ? 1.4 : 2.8;
      b.box(.5, wallH, CHUNK, 5.95, wallH / 2, z0, tun ? C.wall2 : C.wall, 6);
      b.box(.5, tun ? 6.3 : 1.6, CHUNK, -17.6, tun ? 3.15 : .8, z0, C.wall2, 6);
      b.outline = false;
      if (!tun) for (let i = 0; i < 8; i++) b.box(.06, wallH - .3, .1, 5.68, wallH / 2, -i * 5 - 2.5, C.wall2);
      b.outline = true;
      if (tun) {
        b.box(24, .8, CHUNK, -5.8, 6.7, z0, C.wall2, 6); b.outline = false;
        for (let i = 0; i < 5; i++) {
          const z = -i * 8 - 4; if (S.cyc) b.emit = '#ffc684'; b.box(.3, .1, 4, 3.4, 6.24, z, C.head); b.box(.3, .1, 4, -3.4, 6.24, z, C.head); b.emit = null;
          b.quad(4.5, .5, 5.67, 2.2, z, -Math.PI / 2, C.line);
          if (S.cyc) for (const x of [3.4, -3.4]) { gl.quad(5, 9, x, .03, z, 0, '#5a2c0c', -Math.PI / 2); gl.quad(1.8, 1.4, x, 6.1, z + 2, 0, '#ffb050'); }
        }
        b.outline = true;
      } else {
        const y0 = S.ortho ? 0 : wallH - .1;
        b.box(60, .2, CHUNK, 36.2, S.ortho ? -.06 : y0 - .1, z0, C.ground, 8);
        if (k[0] === 'b') { // HBM en brique
          this.block(b, r, 1, 8.5, -9, 9, 15, 15 + r() * 4, y0, C.brick[0], true); this.block(b, r, 1, 8.5 + r() * 2, -29, 9, 17, 14 + r() * 5, y0, C.brick[n % C.brick.length], true);
          this.block(b, r, -1, 21, -20, 10, 30, 17, 0, C.brick[1 % C.brick.length], true);
          this.tree(b, r, 7.3, y0, -19); this.tree(b, r, -19.2, 0, -37);
        } else if (k === 'tower') {
          this.block(b, r, 1, 10, -13, 11, 13, 30 + r() * 8, y0, C.tower[0], false); this.block(b, r, 1, 9, -32, 8, 10, 13, y0, C.brick[0], true);
          this.block(b, r, -1, 23, -12, 12, 12, 38, 0, C.tower[1 % C.tower.length], false); this.block(b, r, -1, 21, -31, 9, 13, 14, 0, C.brick[0], true);
        } else {
          for (let i = 0; i < 6; i++) { this.tree(b, r, 7.8 + r() * 2.4, y0, -i * 6.6 - 3); this.tree(b, r, -19.6 - r() * 4, 0, -i * 6.6 - 4); }
          this.block(b, r, 1, 17, -20, 10, 26, 13, y0, C.brick[1 % C.brick.length], true);
        }
        if (k === 'bridge' && !S.ortho) {
          b.box(44, 1.1, 7, -6, 6.9, -20, C.wall, 1); b.box(44, .9, .2, -6, 7.8, -16.4, C.metal); b.box(44, .9, .2, -6, 7.8, -23.6, C.metal); b.box(.8, 6.6, 5, -5.9, 3.3, -20, C.wall2);
        }
        // Lampadaires doubles sur le terre-plein
        if (!S.ortho) for (const z of [-10, -30]) {
          b.cyl(.07, .12, 9, -5.9, 4.5, z, C.metal, 6); b.box(5.4, .12, .16, -5.9, 9, z, C.metal);
          for (const x of [-3.3, -8.5]) { b.outline = false; if (S.cyc) b.emit = '#ffd08a'; b.box(.9, .16, .35, x, 8.9, z, C.head); b.emit = null; b.outline = true;
            if (S.cyc) { gl.quad(4.6, 4.6, x, 8.8, z + .2, 0, '#ff8a24'); gl.quad(12, 17, x, .03, z, 0, '#6b2c08', -Math.PI / 2); if (S.real) gl.quad(.9, 15, x, .035, z + 7, 0, '#c25a14', -Math.PI / 2); } }
        }
      }
      return { k, g: b.geo(), ink: S.outline && b.geo(true), glow: gl.p.length ? gl.geo() : null };
    });
    this.chunks = Array.from({ length: CHUNKS }, () => {
      const g = new T.Group(); g.m = this.mesh(this.chunkGeos[0].g, this.vcW); g.m.customDepthMaterial = this.depthW; g.add(g.m);
      if (S.outline) { g.i = this.mesh(this.chunkGeos[0].ink, this.inkW, false); g.add(g.i); }
      if (S.cyc) { g.l = this.mesh(this.chunkGeos[0].glow, this.glowN, false); g.l.renderOrder = 3; g.add(g.l); }
      this.scene.add(g); return g;
    });
  }
  kind(n) { // nature du tronçon n
    if (n < 0) return 0;
    const m = n % 34; if (m >= 22 && m < 27) return 4;
    return [0, 1, 5, 2, 3, 5, 0, 1, 2, 5, 3][n % 11];
  }

  kindAt(n) { const k = this.kind(n); return k === 2 && this.secs?.some(s => s.type === 'ramp' && Math.abs(s.s - (n + .5) * CHUNK) < 50) ? 0 : k; } // mur haut au départ des bretelles
  setRoad(secs, d) {
    this.secs = secs; const w = secs.filter(s => s.lane === undefined && s.e > d - 30).slice(0, 2);
    for (let i = 0; i < 2; i++) { const s = w[i]; if (s) this.wide.value[i].set(s.s - d, s.a - d, s.b - d, s.e - d); else this.wide.value[i].set(9000, 9001, 9002, 9003); }
    for (const [L, g] of [[0, this.worksL], [2, this.worksR]]) { const s = secs.find(s => s.lane === L && s.type.startsWith('works') && s.e > d - 30); g.visible = !!s && s.s - d < 420; if (s) g.position.z = -(s.s - d); g.arrow.visible = (this.time || 0) % .9 < .55; }
    for (const [t, g] of [['crashL', this.crashL], ['crashR', this.crashR]]) {
      const s = secs.find(s => s.type === t && s.e > d - 30); g.visible = !!s && s.s - d < 420; if (!g.visible) continue; g.position.z = -(s.s - d); const n = this.time || 0;
      g.blues.forEach((o, i) => { const f = (n * 2.3 + i * .37) % 1 < .5; o.beacon[0].visible = f; o.beacon[1].visible = !f; }); for (const o of g.warn) for (const l of o.bl) l.visible = n % .8 < .45; // feux de détresse
      g.smoke.forEach((m, i) => { const k = (n * .32 + i / 4) % 1; m.position.set(g.sx + Math.sin(k * 5 + i) * .22 + k * .5, 1.35 + k * 2.6, -83.6); m.scale.setScalar((.35 + k * 1.1) * Math.min(1, (1 - k) * 4)); });
    }
  }

  // Chantier : biseau de balises, séparateurs, flèche lumineuse, engins et ouvriers.
  buildWorks() {
    const S = this.S, C = S.c, Y = S.id === 'signal' ? '#ffcc00' : '#f2a91c', O = '#f0641e', R = '#d8261c', Wt = '#f6f3ea', K = '#24252b', len = 250, tp = 70;
    const make = e => {
      const b = new Builder(), r = rng(31), edge = z => { const f = (a, q) => { const k = Math.max(0, Math.min(1, (z - a) / (q - a))); return k * k * (3 - 2 * k); }; return e * (5.25 - 3.05 * (f(0, tp) - f(len - 12, len))); };
      const cone = (x, z) => { b.outline = true; b.box(.42, .06, .42, x, .03, -z, K); b.cyl(.05, .17, .7, x, .4, -z, O, 9); b.outline = false; if (S.cyc) b.emit = '#6a6258'; b.cyl(.095, .125, .16, x, .45, -z, Wt, 9); b.emit = null; };
      for (let z = 3; z < tp; z += 6.5) { // balises rayées
        const x = edge(z); b.outline = true; b.box(.5, .1, .4, x, .05, -z, K); b.box(.42, 1.15, .06, x, .75, -z, Wt); b.outline = false; if (S.cyc) b.emit = '#6e1a12'; for (let i = 0; i < 3; i++) b.box(.42, .18, .075, x, .4 + i * .36, -z, R); b.emit = null;
        cone(edge(z + 3.2), z + 3.2);
      }
      b.outline = true; for (let z = tp + 1, i = 0; z < len - 13; z += 2.1, i++) { const x = edge(z) + e * .12; b.box(.44, .32, 2, x, .16, -z - 1, i % 2 ? Wt : R); b.box(.22, .5, 2, x, .55, -z - 1, i % 2 ? Wt : R); }
      for (let z = len - 11; z < len; z += 3) cone(edge(z), z);
      b.outline = false; // marquage jaune provisoire et chaussée rabotée
      for (let z = 0; z < len; z += 5) { const x0 = edge(z), x1 = edge(z + 5); b.add(new T.PlaneGeometry(.16, 5.1), S.ortho ? '#ffcc00' : '#e8b21a', new T.Matrix4().makeTranslation((x0 + x1) / 2 - e * .5, .016, -z - 2.5).multiply(new T.Matrix4().makeRotationX(-Math.PI / 2)).multiply(new T.Matrix4().makeRotationZ(-Math.atan2(x1 - x0, 5)))); }
      b.quad(2.7, len - tp - 26, e * 3.95, .014, -(tp + len) / 2 - 6, 0, S.ortho ? '#0a3388' : S.toon ? '#8a7f86' : '#3a3434', -Math.PI / 2, 24); b.outline = true;
      const cx = e * 3.95;
      // remorque à flèche lumineuse
      b.box(1.7, .5, 1.9, cx, .6, -tp - 3, Y); b.box(.12, 1.3, .12, cx, 1.4, -tp - 3, K); b.box(2, 1.7, .14, cx, 2.6, -tp - 2.6, K); for (const q of [-.8, .8]) b.cyl(.3, .3, .2, cx + q, .3, -tp - 3, K, 10, 0, Math.PI / 2);
      // pelle
      const p = -tp - 42; for (const q of [-.8, .8]) b.box(.5, .6, 3, cx + q, .32, p, K); b.box(2, .9, 2.4, cx, 1.15, p, Y); b.box(.95, 1.2, 1.2, cx - .45, 2.1, p - .4, Y); b.outline = false; b.box(.97, .7, .9, cx - .45, 2.25, p - .4, C.glass); b.outline = true;
      b.limb([cx + .4, 1.5, p - .9], [cx + .4, 3.9, p - 3], .17, Y); b.limb([cx + .4, 3.9, p - 3], [cx + .4, 1.7, p - 5], .14, Y); b.box(.9, .7, .7, cx + .4, 1.2, p - 5.1, K);
      // rouleau
      const q = -tp - 84; b.cyl(.75, .75, 1.9, cx, .75, q + 1.5, K, 16, 0, Math.PI / 2); b.cyl(.75, .75, 1.9, cx, .75, q - 1.7, K, 16, 0, Math.PI / 2); b.box(1.4, .8, 3.2, cx, 1.35, q, O); b.box(1.5, .08, 1.7, cx, 2.9, q, O); for (const m of [-.65, .65]) b.box(.07, 1.2, .07, cx + m, 2.3, q + .7, K);
      // camion benne
      const t = -tp - 120; b.box(2.3, .3, 6.4, cx, .75, t, K); b.box(2.35, 1.5, 4.2, cx, 1.75, t + 1.1, O); b.box(2.2, 1.9, 1.7, cx, 1.75, t - 2.3, Wt); for (const m of [-1, 1]) for (const n of [-2.2, 1, 2.2]) b.cyl(.48, .48, .3, cx + m, .48, t + n, K, 12, 0, Math.PI / 2);
      b.outline = false; for (let i = 0; i < 6; i++) b.box(.39, .24, .05, cx - .98 + i * .392, .85, t + 3.24, i % 2 ? Wt : R); b.outline = true;
      for (const [x, z] of [[-.3, 24], [.5, 30], [0, 58], [-.6, 100]]) b.add(new T.ConeGeometry(1 + r() * .4, 1 + r() * .4, 8), S.ortho ? '#7b3d1e' : '#8a7358', b.at(cx + x, .5, -tp - z + 6));
      // ouvriers en gilet
      for (const [x, z, h] of [[-.5, 13, 1], [.6, 15, -1], [-.7, 68, 1], [.4, 70, 1], [-.3, 104, -1]]) {
        const X = cx + x, Z = -tp - z; for (const m of [-.11, .11]) b.limb([X + m, .1, Z], [X + m, .85, Z], .09, '#2c3350'); b.limb([X, .95, Z], [X, 1.45, Z], .2, O, .23); b.outline = false; if (S.cyc) b.emit = '#7a7a58'; b.cyl(.235, .235, .08, X, 1.18, Z, '#f4f0b0', 8); b.emit = null; b.outline = true;
        b.limb([X - .25, 1.45, Z], [X - .38, 1.02, Z + .2 * h], .06, O); b.limb([X + .25, 1.45, Z], [X + .42, 1.15, Z + .3 * h], .06, O); b.ball(.14, X, 1.72, Z, '#c98f6b'); b.ball(.165, X, 1.79, Z, S.ortho ? '#ffffff' : Y);
      }
      const g = new T.Group(); g.add(this.inked(b));
      // flèche clignotante
      const f = new Builder(), h = new Builder(), z = -tp - 2.5, D = [[-.7, 0], [-.4, 0], [-.1, 0], [.2, 0], [.5, 0], [-.45, .3], [-.45, -.3], [-.2, .58], [-.2, -.58]]; for (const [x, y] of D) f.add(new T.CircleGeometry(.12, 10), '#ffc21a', f.at(cx + e * x, 2.6 + y, z)); h.quad(4.6, 4, cx, 2.6, z + .1, 0, '#c86a10');
      g.arrow = new T.Group(); g.arrow.add(this.mesh(f.geo(), this.flat, false)); if (!S.ortho) { const m = this.mesh(h.geo(), this.glowB, false); m.renderOrder = 5; g.arrow.add(m); } g.add(g.arrow);
      // panneaux d'approche : voie supprimée
      const c = this.canvasTex(256, 256), x = c.x; x.lineJoin = 'round'; x.beginPath(); x.moveTo(128, 22); x.lineTo(242, 226); x.lineTo(14, 226); x.closePath(); x.lineWidth = 26; x.strokeStyle = '#d8121b'; x.stroke(); x.fillStyle = '#ffcc00'; x.fill(); x.fillStyle = '#111'; x.translate(128, 0); x.scale(e, 1); x.fillRect(-32, 100, 13, 104); x.beginPath(); x.moveTo(34, 204); x.lineTo(34, 160); x.lineTo(8, 134); x.lineTo(8, 100); x.lineTo(21, 100); x.lineTo(21, 128); x.lineTo(47, 154); x.lineTo(47, 204); x.fill();
      for (const [k, dz] of [[0, 95], [1, 40]]) { const p2 = this.panel(c, 2, 2); p2.position.set(e * 5.05, 2.5, dz); if (S.ortho) p2.rotation.x = -.7; g.add(p2); }
      g.visible = false; this.scene.add(g); return g;
    };
    this.worksR = make(1); this.worksL = make(-1);
  }
  // Accident : deux voitures embouties, police en protection, pompiers et SAMU, cônes posés à la hâte
  buildCrash() {
    const S = this.S, C = S.c, O = '#f0641e', Wt = '#f6f3ea', K = '#24252b', len = 150, tp = 55;
    const make = e => {
      const b = new Builder(), r = rng(e + 47), ez = (a, q, z) => { const k = Math.max(0, Math.min(1, (z - a) / (q - a))); return k * k * (3 - 2 * k); }, edge = z => e * (5.25 - 3.05 * (ez(0, tp, z) - ez(len - 14, len, z))), cx = e * 3.95, g = new T.Group();
      for (let z = 2; z < len; z += z < tp ? 5 : 7) { const x = edge(z) + e * .12; b.outline = true; b.box(.42, .06, .42, x, .03, -z, K); b.cyl(.05, .17, .7, x, .4, -z, O, 9); b.outline = false; if (S.cyc) b.emit = '#6a6258'; b.cyl(.095, .125, .16, x, .45, -z, Wt, 9); b.emit = null; }
      // traces de freinage, huile, verre et morceaux de carrosserie
      for (const [x, z, w, l, a] of [[-.9, 72, .2, 15, .07], [.5, 72, .2, 15, .07], [.1, 70, .18, 9, -.12]]) b.add(new T.PlaneGeometry(w, l), S.ortho ? '#0a3388' : '#2b282e', new T.Matrix4().makeTranslation(cx + e * x, .017, -z).multiply(new T.Matrix4().makeRotationY(e * a)).multiply(new T.Matrix4().makeRotationX(-Math.PI / 2)));
      b.add(new T.CircleGeometry(1.1, 14), '#2b282e', b.at(cx - e * .2, .018, -84.5, -Math.PI / 2));
      for (let i = 0; i < 34; i++) b.box(.07 + r() * .16, .04, .06 + r() * .2, cx + (r() - .5) * 3, .03, -76 - r() * 15, [Wt, '#bfe3ea', '#bfe3ea', K, '#d8261c'][i % 5]);
      b.outline = true; b.box(1.5, .16, .3, cx - e * .7, .12, -88.8, K, 1); b.cyl(.31, .31, .2, cx + e * .9, .1, -90, K, 12); // pare-chocs et roue arrachés
      // triangle de présignalisation
      b.outline = false; if (S.cyc) b.emit = '#8a1a12'; for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + Math.PI / 2, q = a + Math.PI * 2 / 3; b.limb([edge(20) + e * .9 + Math.cos(a) * .42, .42 + Math.sin(a) * .42, -20], [edge(20) + e * .9 + Math.cos(q) * .42, .42 + Math.sin(q) * .42, -20], .06, '#e0241a'); } b.emit = null; b.outline = true;
      // capots relevés et fumée
      b.box(1.35, .07, 1.05, cx + e * .1, 1.32, -83.3, C.paint[1 % C.paint.length], 1, 1.05);
      const man = (x, z, body, band, hat, h = 1, legs = '#23284a') => { const X = cx + x, Z = -z; for (const m of [-.11, .11]) b.limb([X + m, .1, Z], [X + m, .85, Z], .09, legs); b.limb([X, .95, Z], [X, 1.45, Z], .2, body, .23); b.outline = false; if (S.cyc) b.emit = '#7a7a58'; b.cyl(.235, .235, .08, X, 1.18, Z, band, 8); b.emit = null; b.outline = true; b.limb([X - .25, 1.45, Z], [X - .38, 1.02, Z + .2 * h], .06, body); b.limb([X + .25, 1.45, Z], [X + .4, 1.2, Z + .32 * h], .06, body); b.ball(.14, X, 1.72, Z, '#c98f6b'); b.ball(.165, X, 1.79, Z, hat); };
      const N = '#1f2747', G = '#d9e021';
      man(-e * 1.05, 57.5, N, G, N); man(e * .9, 68, G, Wt, '#4a2f22', -1); man(e * 1.25, 70, G, Wt, '#1d1a1c'); // agent, conducteurs en gilet
      man(-e * 1.1, 91, '#2a2f45', '#f4e04a', S.ortho ? '#ffffff' : '#d9dde0'); man(e * .2, 92.5, '#2a2f45', '#f4e04a', '#d9dde0', -1); man(-e * .9, 109.5, Wt, '#1b4fc4', '#3a2a24', 1, Wt);
      g.add(this.inked(b));
      const put = (t, ci, x, z, a, y = 0, roll = 0) => { const o = this.vehicle(t, ci); o.position.set(cx + e * x, y, -z); o.rotation.set(0, e * a, roll); g.add(o); return o; };
      g.blues = [put('police', 0, -.05, 62.5, .2), put('pompiers', 0, .1, 98, -.04), put('samu', 0, .15, 115, .05)]; g.warn = [put('citadine', e > 0 ? 2 : 1, 0, 80.6, .16), put(e > 0 ? 'berline' : 'suv', 3, .1, 86.2, -.2, .02, .03)]; g.blues.forEach(o => { if (o.stop) o.stop.visible = true; });
      // fumée du moteur : bouffées dessinées
      g.smoke = [0, 1, 2, 3].map(() => { const q = new Builder(); q.ball(.42, 0, 0, 0, S.ortho ? '#ffffff' : '#b9b2ae'); const m = this.inked(q); g.add(m); return m; }); g.sx = cx + e * .1;
      // panneaux d'approche
      const c = this.canvasTex(256, 256), x = c.x; x.lineJoin = 'round'; x.beginPath(); x.moveTo(128, 22); x.lineTo(242, 226); x.lineTo(14, 226); x.closePath(); x.lineWidth = 26; x.strokeStyle = '#d8121b'; x.stroke(); x.fillStyle = '#ffcc00'; x.fill(); x.fillStyle = '#111'; x.fillRect(115, 92, 26, 72); x.beginPath(); x.arc(128, 190, 15, 0, 7); x.fill();
      for (const dz of [95, 40]) { const q = this.panel(c, 2, 2); q.position.set(e * 5.05, 2.5, dz); if (S.ortho) q.rotation.x = -.7; g.add(q); }
      g.visible = false; this.scene.add(g); return g;
    };
    this.crashR = make(1); this.crashL = make(-1);
  }

  buildSky() {
    const S = this.S, C = S.c; this.far = new T.Group(); this.scene.add(this.far); if (S.ortho) return;
    this.mLand = new T.MeshBasicMaterial({ color: C.landmark, fog: false, side: T.DoubleSide }); this.mSky = this.mLand.clone(); this.mSky.color.set(C.skyline);
    const M = c => new T.MeshBasicMaterial({ color: c, fog: false, side: T.DoubleSide });
    // Tour Eiffel, en silhouette
    const s = new T.Shape(), L = [[17, 0], [11.5, 18], [8.2, 30], [5, 50], [2.6, 76], [1.5, 100], [1.3, 112]];
    s.moveTo(-17, 0); L.slice(1).forEach(p => s.lineTo(-p[0], p[1])); s.lineTo(-.3, 126); s.lineTo(.3, 126);
    L.slice().reverse().forEach(p => s.lineTo(...p)); s.lineTo(9.5, 0); s.quadraticCurveTo(8, 14, 0, 15); s.quadraticCurveTo(-8, 14, -9.5, 0);
    const h = new T.Path(); h.moveTo(-4.8, 21.5); h.lineTo(4.8, 21.5); h.lineTo(3.2, 29); h.lineTo(-3.2, 29); s.holes.push(h);
    const h2 = new T.Path(); h2.moveTo(-2.6, 34); h2.lineTo(2.6, 34); h2.lineTo(.9, 66); h2.lineTo(-.9, 66); s.holes.push(h2);
    const e = this.eiffel = new T.Group(); e.add(new T.Mesh(new T.ShapeGeometry(s), this.mLand));
    for (const [w, y] of [[25, 18.5], [15.5, 31.5], [4.4, 101]]) { const p = new T.Mesh(new T.PlaneGeometry(w, 2.4), this.mLand); p.position.set(0, y, .2); e.add(p); }
    if (S.outline) { const o = new T.Mesh(new T.ShapeGeometry(s), M(S.outline[0])); o.scale.set(1.05, 1.006, 1); o.position.set(0, -.4, -.5); e.add(o); }
    if (S.cyc) { // phare tournant
      const bs = new T.Shape(); bs.moveTo(0, 0); bs.lineTo(210, 13); bs.lineTo(210, -13); 
      this.beam = new T.Mesh(new T.ShapeGeometry(bs), new T.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: .16, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide }));
      this.beam.position.set(0, 124, 1); e.add(this.beam);
    } else this.beam = null;
    e.position.set(-20, 6, -430); e.scale.set(1.5, 1.22, 1); this.far.add(e);
    // Toits de Paris
    const r = rng(77), k = new T.Shape(); k.moveTo(-420, -8); let x = -420;
    while (x < 420) { const w = 9 + r() * 16, t = 9 + r() * 13; k.lineTo(x, t); k.lineTo(x + w * .15, t + 3); k.lineTo(x + w * .85, t + 3); k.lineTo(x + w, t); x += w; }
    k.lineTo(420, -8);
    const sk = new T.Mesh(new T.ShapeGeometry(k), this.mSky); sk.position.z = -425; this.far.add(sk);
    if (S.outline) { const o = new T.Mesh(new T.ShapeGeometry(k), M(S.outline[0])); o.position.set(0, .9, -425.6); this.far.add(o); }
    this.mCloud = M('#fffaf0'); this.sunD = null;
    if (S.toon) {
      const disc = (R, c, x) => { const g = new T.Group(); for (const [q, k, z] of [[R + 1.1, S.outline[0], -.6], [R, c, 0]]) { const m = new T.Mesh(new T.CircleGeometry(q, 40), M(k)); m.position.z = z; g.add(m); } g.position.set(x, 0, -450); this.far.add(g); return g; };
      this.sunD = disc(17, '#ffe07a', 24); this.moon = disc(12, '#fff3c4', 26); this.moon.visible = false;
      for (const [x, y, q] of [[-4, 3, 2.6], [4, -4, 3.4], [3, 6, 1.6]]) { const m = new T.Mesh(new T.CircleGeometry(q, 20), M('#e6d49a')); m.position.set(x, y, .3); this.moon.add(m); }
    }
    if (S.clouds) for (const [cx, cy, q] of [[-75, 150, 1.1], [62, 190, 1.4], [30, 112, .7], [-150, 120, 1], [170, 140, 1.2]]) {
      for (const [col, g, z] of [[S.outline[0], 1.1, -441], [null, 0, -440]]) {
        const p = []; for (const [a, b2, c2] of [[-19, 0, 9], [-6, 6, 13], [9, 3, 11], [21, -1, 7.5]]) { const m = new T.Mesh(new T.CircleGeometry(c2 * q + g, 28), col ? M(col) : this.mCloud); m.position.set(cx + a * q, cy + b2 * q, z); p.push(m); }
        const m = new T.Mesh(new T.PlaneGeometry(42 * q + g * 2, 10 * q + g * 2), col ? M(col) : this.mCloud); m.position.set(cx, cy - 4 * q, z); p.push(m); this.far.add(...p);
      }
    }
  }

  // --- Portiques, radar, enseignes ---
  canvasTex(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.x = c.getContext('2d'); return t; }
  panel(tex, w, h, basic = true) { const m = this.mesh(new T.PlaneGeometry(w, h), this.bent(new T.MeshBasicMaterial({ map: tex, transparent: true })), false); m.receiveShadow = false; return m; }
  buildSigns() {
    const S = this.S, C = S.c;
    this.gantry = new T.Group(); this.radar = new T.Group(); this.tBlue = this.canvasTex(640, 300); this.tMsg = this.canvasTex(512, 300);
    if (S.ortho) { const p = this.panel(this.tBlue, 9.6, 6.4); p.rotation.x = -Math.PI / 2; p.position.y = .02; this.gantry.add(p); }
    else {
      const b = new Builder(); for (const x of [-5.9, 6]) b.box(.3, 8, .3, x, 4, 0, C.metal); b.box(12.2, .28, .28, 0, 7.7, 0, C.metal); b.box(12.2, .28, .28, 0, 6.9, 0, C.metal);
      this.gantry.add(this.inked(b, true, true)); const p = this.panel(this.tBlue, 5.3, 2.5); p.position.set(2.75, 7.1, .3); const q = this.panel(this.tMsg, 4.3, 2.5); q.position.set(-2.6, 7.1, .3); this.gantry.add(p, q);
    }
    const b = new Builder(); b.box(.9, 1.7, .8, 5.2, 2.3, 0, S.toon || S.toy || S.ortho ? '#8a93a6' : '#6b6468'); b.box(.2, 1.5, .2, 5.2, .75, 0, C.metal); b.box(.66, .5, .1, 5.2, 2.7, .42, C.dark); b.box(.66, .5, .1, 5.2, 2.05, .42, C.dark);
    this.radar.add(this.inked(b)); const t = this.canvasTex(128, 128), x = t.x;
    x.fillStyle = '#d8121b'; x.beginPath(); x.arc(64, 64, 63, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 48, 0, 7); x.fill(); x.fillStyle = '#111'; x.font = '900 58px Overpass,Arial'; x.textAlign = 'center'; x.fillText('50', 64, 85);
    const p = this.panel(t, 1.9, 1.9); p.position.set(5, 4.3, .2); if (S.ortho) p.rotation.x = -.7; this.radar.add(p);
    this.scene.add(this.gantry, this.radar);
    this.neon = ['ORBIA', 'Velours', 'KORDA', 'Zénitel'].map((n, i) => {
      const t = this.canvasTex(512, 128), x = t.x, c = S.real ? ['#ff5a3c', '#ffe0a8', '#ffb43c', '#ff8f70'][i] : ['#e8452c', '#2c4a7c', '#1f8f93', '#d8121b'][i];
      x.font = `${i % 2 ? 'italic ' : ''}900 104px "Overpass",Arial`; x.textAlign = 'center'; x.fillStyle = c; if (S.real) { x.shadowColor = c; x.shadowBlur = 16; } x.fillText(n, 256, 102, 490);
      const p = this.panel(t, 11, 2.8); p.material.fog = !S.cyc; p.visible = false; this.scene.add(p); return p;
    });
  }
  setGantry(name, next, min) {
    const S = this.S, F = '"Overpass","Arial Narrow",Arial'; let x = this.tBlue.x; x.clearRect(0, 0, 640, 300); x.textAlign = 'left';
    if (S.ortho) { x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `800 74px ${F}`; x.fillText('Porte', 320, 120); x.font = `800 104px ${F}`; x.fillText(name.replace(/^Porte /, ''), 320, 225, 620); }
    else {
      x.fillStyle = '#fff'; x.beginPath(); x.roundRect(0, 0, 640, 300, 26); x.fill(); x.fillStyle = '#0f47b8'; x.beginPath(); x.roundRect(11, 11, 618, 278, 18); x.fill();
      x.fillStyle = '#fff'; x.font = `800 82px ${F}`; x.fillText('Porte', 42, 116); x.fillText(name.replace(/^Porte /, ''), 42, 210, 480);
      x.save(); x.translate(560, 150); x.rotate(.7); x.beginPath(); x.moveTo(0, -78); x.lineTo(44, -22); x.lineTo(15, -22); x.lineTo(15, 78); x.lineTo(-15, 78); x.lineTo(-15, -22); x.lineTo(-44, -22); x.fill(); x.restore();
      x = this.tMsg.x; x.fillStyle = '#16151a'; x.beginPath(); x.roundRect(0, 0, 512, 300, 18); x.fill(); x.fillStyle = '#ffb52e'; x.textAlign = 'left'; x.font = '700 58px "Courier New",monospace';
      x.fillText(next.replace(/^Porte (de la |de |des |d’|du )?/, 'PTE ').toUpperCase(), 34, 120, 440); x.fillText(min + ' MIN', 34, 215); this.tMsg.needsUpdate = true;
    }
    this.tBlue.needsUpdate = true;
  }

  buildStreaks() {
    const [c, o, n] = this.S.rain, N = n || 1, p = new Float32Array(N * 6); this.rainN = n; this.rainP = Array.from({ length: N }, () => [Math.random() * 18 - 9, Math.random() * 9 + .2, -Math.random() * 60 + 6]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    this.rain = new T.LineSegments(g, new T.LineBasicMaterial({ color: c, transparent: true, opacity: o, fog: false })); this.rain.frustumCulled = false; this.rain.visible = n > 0; this.scene.add(this.rain);
  }
  buildFx() { // étincelles
    const g = new T.BufferGeometry(); this.sp = Array.from({ length: 60 }, () => ({ t: 0, p: [0, -9, 0], v: [0, 0, 0] })); g.setAttribute('position', new T.BufferAttribute(new Float32Array(180), 3));
    this.sparks = new T.Points(g, this.bent(new T.PointsMaterial({ color: this.S.ortho ? '#ffcc00' : '#ffd27a', size: this.S.ortho ? 7 : .16, sizeAttenuation: !this.S.ortho }))); this.sparks.frustumCulled = false; this.scene.add(this.sparks); this.spi = 0;
  }
  burst(x, y, z, n) { for (let i = 0; i < n; i++) { const s = this.sp[this.spi++ % 60]; s.t = .35 + Math.random() * .4; s.p = [x, y, z]; s.v = [(Math.random() - .5) * 7, Math.random() * 5, Math.random() * 9]; } }

  // --- Véhicules ---
  spec(t) { const s = SPECS[t]; return this.S.toy && !BIKES[t] ? { ...s, L: s.L * .84, H: s.H * 1.14 } : s; }
  vehicleGeo(t) {
    if (this.geos[t]) return this.geos[t];
    const S = this.S, C = S.c, s = SPECS[t], p = new Builder(), d = new Builder(), g = new Builder(), h = new Builder(), L = s.L, W = s.W, z = L / 2;
    const bev = S.toy ? .13 : .07, r = S.toy ? .24 : .13, wr = S.toy ? .42 : .34;
    const wheels = (zs, R = wr, w = W) => zs.forEach(q => [-1, 1].forEach(e => { d.cyl(R, R, .26, e * (w / 2 - .1), R, q, C.tyre, 14, 0, Math.PI / 2); d.cyl(R * .55, R * .55, .05, e * (w / 2 + .04), R, q, C.plate, 8, 0, Math.PI / 2); }));
    const lum = ['#ff2a12', '#b01806', '#ffe2b0', '#8a6a3c'];
    const tails = (y, w, hh, off = .1) => [-1, 1].forEach(e => {
      const x = e * (W / 2 - w / 2 - off); d.outline = false; d.emit = '#ff2414'; d.box(w, hh, .08, x, y, z + .02, C.tail); d.emit = null; d.outline = true;
      g.quad(S.toon ? .95 : 1.7, S.toon ? .8 : 1.3, x, y, z + .15, 0, lum[0]); if (S.real) g.quad(.8, 7.5, x, .05, z + 3.2, 0, lum[1], -Math.PI / 2);
      h.quad(S.toon ? 1.3 : 2.3, S.toon ? 1.1 : 1.9, x, y - .1, -z - .15, 0, lum[2]); if (S.real) h.quad(1.1, 9, x, .05, -z - 4, 0, lum[3], -Math.PI / 2);
    });
    const plate = y => { d.outline = false; d.box(.56, .15, .04, 0, y, z + .05, C.plate); d.box(.06, .15, .045, -.27, y, z + .052, '#1a49b8'); d.outline = true; };
    if (s.belt) {
      const B = s.belt, H = s.H, a = s.nose, e = Math.min(s.tail, z - .06), est = t === 'berline' || t === 'taxi' || t === 'police';
      p.side([[-z, .3], [-z, B - .2], [-z + .25, B - .09], [a, B], [z - .05, B + .03], [z, B - .12], [z, .3]], W, '#fff', { r, bevel: bev });
      const top = est ? [[a, B - .06], [a + .85, H], [e - .95, H], [e, B - .06]] : [[a, B - .06], [a + .75, H], [e - .3, H], [e + .06, B - .06]];
      const tp = { taper: .24, y0: B, r: r * .9, bevel: bev };
      p.side(top, W * .95, '#fff', tp);
      const cz = (a + e) / 2, cy = B + (H - B) * .5, sc = (kz, ky, dz = 0) => top.map(([q, y]) => [cz + (q - cz) * kz + Math.sign(q - cz) * dz, cy + (y - cy) * ky]);
      d.outline = false; const gl = { ...tp, bevel: .02, r: .08 };
      d.side(sc(.86, .66), W * .95 + .03, C.glass, gl); d.side(sc(1, .7, .03), W * .78, C.glass, gl); d.outline = true;
      d.box(W * .98, .2, .1, 0, .36, z - .01, C.dark); d.box(W * .98, .2, .1, 0, .36, -z + .01, C.dark);
      tails(B - .16, t === 'suv' ? .3 : .42, t === 'citadine' ? .26 : .17); plate(.58);
      [-1, 1].forEach(q => { d.outline = false; d.emit = '#fff0cf'; d.box(.36, .16, .06, q * (W / 2 - .28), B - .24, -z - .01, C.head); d.emit = null; d.outline = true; p.box(.22, .16, .12, q * (W / 2 + .06), B + .1, a + .42, '#fff'); });
      wheels([-z + .8, z - .75]);
      if (t === 'taxi') { d.emit = '#36c26a'; d.box(.62, .2, .22, 0, H + .1, .3, '#36c26a'); d.emit = null; g.quad(1.5, 1, 0, H + .12, .5, 0, '#1a7a3a'); }
      if (t === 'suv') [-1, 1].forEach(q => d.box(.05, .06, 1.6, q * .62, H + .04, .3, C.dark));
      d.cyl(.05, .05, .12, -W / 2 + .4, .27, z + .03, C.metal, 6, Math.PI / 2);
      if (t === 'police') { d.outline = false; for (const q of [-1, 1]) { d.box(.03, .2, L - .5, q * (W / 2 + .005), .66, 0, '#1b4fc4'); d.box(.032, .07, L - .5, q * (W / 2 + .006), .52, 0, '#d8261c'); } d.box(W - .7, .1, .03, 0, .73, z + .05, '#1b4fc4'); d.outline = true; d.box(1.2, .07, .3, 0, H + .05, .3, C.dark); }
    } else if (VANS[t]) {
      p.side([[-z, .35], [-z, 1.05], [-z + .75, 1.25], [-z + 1.5, 2.4], [z - .03, 2.45], [z, .35]], W, '#fff', { r, bevel: bev, taper: .03, y0: 1 });
      d.outline = false; d.quad(1.7, 1.05, 0, 1.8, -z + 1.06, Math.PI, C.glass, .55); d.box(W + .02, .62, .95, 0, 1.75, -z + 1.75, C.glass);
      [-1, 1].forEach(q => d.box(.7, .6, .04, q * .44, 1.75, z - .005, C.glass)); d.box(.03, 1.9, .05, 0, 1.4, z, C.dark); d.box(.05, .3, .07, .12, 1.15, z + .01, C.dark); d.outline = true;
      d.box(W, .22, .16, 0, .42, z, C.dark); d.box(W, .22, .1, 0, .42, -z, C.dark); tails(1.05, .16, .55, .06); plate(.72);
      [-1, 1].forEach(q => d.box(.2, .34, .12, q * (W / 2 + .12), 1.5, -z + 1.1, C.dark)); wheels([-z + .95, z - 1.05], wr + .03);
      if (t !== 'van') { // ambulance et pompiers : bandes et triangle arrière
        const a = t === 'samu' ? '#ffcc00' : '#ffd21f', c2 = t === 'samu' ? '#1b4fc4' : '#ffffff'; d.outline = false;
        for (const q of [-1, 1]) { d.box(.03, .3, L - 1, q * (W / 2 + .01), 1.12, .3, a); d.box(.032, .12, L - 1, q * (W / 2 + .012), .84, .3, c2); }
        for (let i = 0; i < 7; i++) d.box((W - .5) / 7, .2, .03, -(W - .5) / 2 + (i + .5) * (W - .5) / 7, .98, z + .02, i % 2 ? a : t === 'samu' ? '#1b4fc4' : '#d8261c');
        d.outline = true; d.box(1.5, .1, .4, 0, 2.5, -z + 1.9, C.dark); d.box(1.5, .08, .25, 0, 2.48, z - .3, C.dark);
      }
    } else if (t === 'semi') { // poids lourd : tracteur et longue remorque
      p.box(W, 2.75, 12.2, 0, 2.55, z - 6.1, '#fff', 4); d.outline = false;
      for (const q of [-1, 1]) { d.box(.03, .5, 11.4, q * (W / 2 + .01), 2.9, z - 6.1, C.line, 4); d.box(.03, .16, 11.4, q * (W / 2 + .01), 2.4, z - 6.1, C.line, 4); }
      d.box(W - .14, 2.55, .03, 0, 2.55, z + .01, C.line); d.box(.05, 2.55, .06, 0, 2.55, z + .02, C.dark); for (const q of [-.85, -.45, .45, .85]) d.box(.05, 2.4, .07, q, 2.55, z + .03, C.metal);
      for (const q of [-1, 1]) for (let i = 0; i < 4; i++) d.box(.12, .3, .05, q * (W / 2 - .1), 1.5 + i * .62, z + .04, i % 2 ? '#ffffff' : '#d8121b');
      for (let i = 0; i < 8; i++) d.box(W / 8, .2, .05, -W / 2 + (i + .5) * W / 8, .98, z + .03, i % 2 ? '#ffffff' : '#d8121b'); d.outline = true;
      d.box(W - .3, .28, 12, 0, 1.03, z - 6.2, C.dark); for (const q of [-1, 1]) { d.box(.5, .7, .04, q * (W / 2 - .3), .45, z - .15, C.dark); d.box(.06, .5, 4, q * (W / 2 - .06), .7, z - 7.2, C.metal); }
      p.side([[-z, .6], [-z, 2.3], [-z + .3, 3.5], [-z + 1.2, 3.85], [-z + 2.3, 3.85], [-z + 2.3, .6]], W - .06, '#fff', { r: .18, bevel: .07 }); d.outline = false; d.box(W - .35, .95, .06, 0, 2.65, -z + .1, C.glass); for (const q of [-1, 1]) d.box(.03, .75, .9, q * (W / 2 - .01), 2.6, -z + .95, C.glass); d.outline = true;
      for (const q of [-1, 1]) d.box(.22, .7, .16, q * (W / 2 + .16), 2.6, -z + .5, C.dark);
      tails(.68, .5, .2, .1); plate(.72); wheels([-z + 1.1, -z + 3.3, z - 1.3, z - 2.5, z - 3.7], .5);
    } else if (t === 'truck') {
      p.box(W, 2.55, 6.4, 0, 2.15, 1.1, '#fff', 2); d.outline = false; [-1, 1].forEach(q => d.box(.03, 1.9, 5.6, q * (W / 2 + .01), 2.15, 1.1, C.line));
      d.box(W - .16, 2.36, .03, 0, 2.15, z + .01, C.line); d.box(.04, 2.36, .06, 0, 2.15, z + .01, C.dark); [-1, 1].forEach(q => d.box(.05, 2.2, .07, q * .5, 2.15, z + .02, C.metal));
      for (let i = 0; i < 6; i++) d.box(W / 6, .2, .05, -W / 2 + (i + .5) * W / 6, .8, z + .02, i % 2 ? '#ffffff' : '#d8121b'); d.outline = true;
      d.box(W - .3, .3, 8, 0, .75, .1, C.dark); p.box(W - .05, 2.1, 1.75, 0, 1.75, -z + .9, '#fff'); d.box(W - .3, .85, .05, 0, 2.2, -z, C.glass); tails(.62, .4, .16, .12); wheels([-z + 1.1, z - 1.2, z - 2.3], .46);
    }
    return this.geos[t] = { p: p.geo(), pi: S.outline && p.geo(true), d: d.geo(), di: S.outline && d.geo(true), g: (S.cyc) && g.geo(), h: (S.cyc) && h.geo() };
  }
  vehicle(t, ci, front) {
    const key = t + (front ? 'F' : ''), S = this.S, C = S.c; let o = (this.pool[key] ||= []).pop();
    if (!o) {
      if (BIKES[t]) o = this.buildBike(t);
      else {
        const G = this.vehicleGeo(t); o = new T.Group(); o.paint = this.mesh(G.p, this.vc); o.add(o.paint, this.mesh(G.d, this.vc));
        if (S.outline) o.add(this.mesh(G.pi, this.ink, false), this.mesh(G.di, this.ink, false));
        if (S.cyc) { const g = this.mesh(front ? G.h : G.g, this.glow, false); g.renderOrder = 4; o.add(g); }
        if (S.toy) o.scale.set(1, 1.14, .84);
        const s = SPECS[t]; o.bl = [-1, 1].map(e => {
          const b = new Builder(), y = t === 'truck' ? 1.05 : t === 'semi' ? 1.3 : VANS[t] ? 1.45 : s.belt + .02, x = e * (s.W / 2 - .02);
          b.box(.3, .24, .12, x, y, s.L / 2 + .05, C.blink); b.box(.14, .2, .3, x, y - .2, -s.L / 2 + .5, C.blink);
          const g = new T.Group(); g.add(this.mesh(b.geo(), this.flat, false)); const h = new Builder(); h.quad(2.6, 2.6, x, y, s.L / 2 + .2, 0, !S.ortho ? '#ff9a1a' : '#000'); const m = this.mesh(h.geo(), this.glowB, false); m.renderOrder = 5; g.add(m);
          if (S.ortho) { const a = new Builder(); for (let i = 0; i < 3; i++) a.add(new T.CircleGeometry(.55, 3), C.blink, a.at(e * (s.W / 2 + .7 + i * .62), .06, 0, -Math.PI / 2, 0, e > 0 ? 0 : Math.PI)); g.add(this.mesh(a.geo(), this.flat, false)); }
          g.visible = false; o.add(g); return g;
        });
        if (RESCUE[t]) { // gyrophares et inscription
          const y = t === 'police' ? s.H + .16 : 2.63, zs = t === 'police' ? [.3] : [-s.L / 2 + 1.9, s.L / 2 - .3];
          o.beacon = [-1, 1].map(e => { const b = new Builder(), h = new Builder(), g = new T.Group(); for (const q of zs) { b.box(.42, .2, .26, e * (t === 'police' ? .36 : .5), y, q, '#4f9dff'); h.quad(S.toon ? 2 : 3.4, S.toon ? 1.7 : 2.8, e * .45, y, q + .2, 0, '#2468ff'); } g.add(this.mesh(b.geo(), this.flat, false)); if (!S.ortho) { const m = this.mesh(h.geo(), this.glowB, false); m.renderOrder = 6; g.add(m); } o.add(g); return g; });
          const tx = this.canvasTex(256, 64), x = tx.x; x.font = '900 52px Overpass,Arial'; x.textAlign = 'center'; if (t !== 'police') { x.fillStyle = t === 'samu' ? '#1b4fc4' : '#8f1410'; x.fillRect(0, 0, 256, 64); } x.fillStyle = '#ffffff'; x.fillText(t.toUpperCase(), 128, 50, 246);
          const q = this.panel(tx, t === 'police' ? .8 : 1.5, t === 'police' ? .2 : .36); q.position.set(0, t === 'police' ? .74 : 2.22, s.L / 2 + .07); if (t === 'police') { q.scale.set(1.5, 1.5, 1); q.position.set(0, .36, s.L / 2 + .08); } o.add(q);
        }
        if (!front) { // feux stop
          const b = new Builder(), h = new Builder(), y = t === 'truck' ? .62 : t === 'semi' ? .68 : VANS[t] ? 1.05 : s.belt - .16, c = S.ortho ? '#ff2a1a' : '#ff4a2c'; o.stop = new T.Group();
          for (const e of [-1, 1]) { const x = e * (s.W / 2 - (VANS[t] ? .14 : .34)); b.box(VANS[t] ? .2 : .46, VANS[t] ? .6 : .3, .1, x, y, s.L / 2 + .06, c); h.quad(S.toon ? 1.15 : 2.1, S.toon ? .95 : 1.6, x, y, s.L / 2 + .2, 0, '#ff2a12'); }
          if (s.belt) b.box(.5, .07, .06, 0, s.belt + .06, Math.min(s.tail, s.L / 2 - .06) + .1, c);
          o.stop.add(this.mesh(b.geo(), this.flat, false)); if (!S.ortho) { const m = this.mesh(h.geo(), this.glowB, false); m.renderOrder = 5; o.stop.add(m); } o.add(o.stop);
        }
      }
      o.key = key;
    }
    if (o.paint) { const pal = RESCUE[t] ? [S.ortho ? { police: '#ffffff', samu: '#ffffff', pompiers: '#d8121b' }[t] : t === 'pompiers' ? '#d8201c' : '#fbf8f0'] : t === 'truck' || t === 'semi' ? C.truck : t === 'van' ? [C.paint[0], '#f4f1ea', '#f4f1ea', C.paint[2]] : t === 'taxi' ? [S.toon || S.toy ? '#2a2836' : S.ortho ? '#ffcc00' : '#15141b'] : C.paint; o.paint.material = this.paint(pal[ci % pal.length]); o.bl.forEach(b => b.visible = false); if (o.stop) o.stop.visible = false; }
    o.rotation.set(0, front ? Math.PI : 0, 0); this.scene.add(o); return o;
  }
  free(o) { this.scene.remove(o); this.pool[o.key].push(o); }

  buildBike(kind) {
    const courier = kind === 'scooter', moto = kind === 'moto', pickC = a => a[Math.random() * a.length | 0];
    const S = this.S, C = S.c, b = new Builder(), k = S.toy ? 1.25 : 1, A = moto ? pickC(C.paint) : courier ? pickC([C.bag, C.bag, C.paint[0], C.paint[1]]) : C.bike, bag = pickC([C.bag, C.bag, C.paint[1], C.paint[0]]);
    const suit = courier ? pickC([C.metal, C.dark, C.paint[4]]) : moto ? pickC([C.dark, '#5b3a34', C.metal, C.bike2]) : C.suit;
    // roues, cadre
    b.cyl(.33, .33, .17 * k, 0, .33, .68, C.tyre, 16, 0, Math.PI / 2); b.cyl(.33, .33, .13 * k, 0, .33, -.72, C.tyre, 16, 0, Math.PI / 2);
    b.side([[-.9, .62], [-.62, 1.02], [-.1, .98], [.2, .82], [.86, .98], [.9, .86], [.3, .5], [-.4, .32]], .34 * k, A, { r: .08, bevel: .05 });
    b.side([[-.98, .78], [-.7, 1.2], [-.45, 1.05], [-.6, .7]], .4 * k, A, { r: .06, bevel: .05 });
    b.box(.2, .07, .5, 0, .96, .5, C.bike2); b.limb([0, .4, .66], [0, .5, .1], .05, C.bike2);
    b.cyl(.075, .06, .62, .22, .5, .62, S.toy ? '#ffd02e' : C.metal, 9, 1.25);
    b.outline = false; b.emit = '#ff2414'; b.box(.24, .07, .06, 0, .9, .92, C.tail); b.emit = null; b.box(.22, .14, .03, 0, .66, .94, C.plate); b.outline = true; b.limb([0, .88, .86], [0, .66, .93], .03, C.bike2);
    b.limb([-.38, 1.1, -.5], [.38, 1.1, -.5], .028, C.bike2);
    for (const e of [-1, 1]) { b.limb([e * .3, 1.1, -.5], [e * .42, 1.28, -.56], .015, C.bike2); b.box(.16, .09, .04, e * .44, 1.3, -.56, C.bike2); }
    // pilote
    const hip = [0, 1.02, .34], sh = [0, 1.52, -.06];
    b.limb(hip, sh, .19 * k, suit, .23 * k); b.box(.44 * k, .16, .2, 0, 1.5, -.04, suit);
    for (const e of [-1, 1]) {
      b.limb([e * .13, 1, .32], [e * .27, .82, -.12], .095 * k, courier ? C.dark : suit); b.limb([e * .27, .8, -.12], [e * .21, .42, .26], .07 * k, courier ? C.dark : suit); b.box(.1, .1, .28, e * .22, .38, .2, C.bike2);
      b.limb([e * .24, 1.5, -.05], [e * .37, 1.25, -.22], .068 * k, suit); b.limb([e * .37, 1.25, -.22], [e * .34, 1.12, -.48], .055 * k, suit);
    }
    b.outline = false; for (const e of [-1, 1]) b.limb([e * .1, 1.13, .47], [e * .13, 1.44, .14], .028, C.suit2); b.outline = true;
    b.ball(.185 * k, 0, 1.79, -.1, courier ? pickC(C.paint) : moto ? pickC([C.paint[3], C.dark, A]) : C.helmet, 2); b.box(.26 * k, .1, .1, 0, 1.79, -.24, C.glass);
    if (!kind) { b.outline = false; b.box(.055, .02, .24, 0, 1.79 + .18 * k, -.08, C.bike); b.box(.055, .2, .02, 0, 1.8, -.1 + .185 * k, C.bike); b.outline = true; }
    if (moto) for (const e of [-1, 1]) b.box(.2, .32, .44, e * .33, .78, .62, C.bike2); // sacoches
    if (courier) { b.box(.52, .5, .42, 0, 1.42, .5, bag); b.outline = false; b.box(.36, .1, .02, 0, 1.46, .72, C.plate); b.outline = true; }
    const o = new T.Group(), inner = this.inked(b); o.add(inner); o.inner = inner; o.scale.setScalar(S.ortho ? 1.25 : 1.12);
    if (S.cyc) {
      const g = new Builder(); g.quad(S.toon ? .8 : 1.3, S.toon ? .55 : .9, 0, .9, 1, 0, '#ff2a12'); if (S.real) g.quad(.6, 4, 0, .05, 2.4, 0, '#8a1405', -Math.PI / 2);
      if (!kind) { g.quad(5, 20, 0, .045, -12, 0, '#8a7458', -Math.PI / 2); if (S.real) g.quad(2.2, 7, 0, .046, -5, 0, '#6a583e', -Math.PI / 2); }
      const m = this.mesh(g.geo(), this.glowN, false); m.renderOrder = 4; o.add(m);
    }
    const br = new Builder(); br.box(.36, .11, .07, 0, .9, .94, S.ortho ? '#ffffff' : '#ff5a3c'); 
    o.brake = new T.Group(); o.brake.add(this.mesh(br.geo(), this.flat, false)); const bg = new Builder(); bg.quad(S.toon ? 1.2 : 2.4, S.toon ? .85 : 1.6, 0, .9, 1.02, 0, S.ortho ? '#000000' : '#ff2a12'); o.brake.add(this.mesh(bg.geo(), this.glowB, false)); o.brake.visible = false; inner.add(o.brake);
    return o;
  }

  // --- Image ---
  resize(w, h) {
    this.w = w; this.h = h; this.lk = -1; if (!this.cam) return; const S = this.S;
    if (S.ortho) { const a = Math.max(S.ortho.w, S.ortho.w * .55 * w / h * 1.6) / 2, v = a * h / w; Object.assign(this.cam, { left: -a, right: a, top: v, bottom: -v }); this.ov = v; } else this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
    if (S.tilt) {
      const p = this.r.getPixelRatio(), W = w * p | 0, H = h * p | 0;
      if (!this.rt) {
        this.rt = new T.WebGLRenderTarget(W, H, { samples: 4, type: T.HalfFloatType });
        this.post = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, uniforms: { t: { value: this.rt.texture }, a: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
          fragmentShader: `varying vec2 v;uniform sampler2D t;uniform float a;void main(){float d=v.y>.46?smoothstep(.2,.62,v.y-.46)*.8:smoothstep(.2,.5,.46-v.y);vec3 s=vec3(0.);float n=0.;
            for(int i=0;i<22;i++){float f=float(i),r=sqrt(f/22.)*.021*d,g=f*2.39996;s+=min(texture2D(t,v+vec2(cos(g),sin(g)*a)*r).rgb,vec3(1.));n+=1.;}
            s/=n;float l=dot(s,vec3(.3,.6,.1));s=max(mix(vec3(l),s,1.14),0.);gl_FragColor=vec4(s,1.);
            #include <colorspace_fragment>
            }` }));
        this.post.frustumCulled = false; this.ps = new T.Scene(); this.ps.add(this.post); this.pc = new T.Camera();
      } else this.rt.setSize(W, H);
      this.post.material.uniforms.a.value = w / h;
    }
  }
  // Remonte l'image pour que la moto reste au-dessus des pouces (jeu) ou de la fiche (accueil).
  lift(k) { if (Math.abs((this.lk ?? -1) - k) < .0005) return; this.lk = k; this.cam.setViewOffset(this.w, this.h, 0, k * this.h, this.w, this.h); }
  render() {
    if (this.S.tilt) { this.r.setRenderTarget(this.rt); this.r.render(this.scene, this.cam); this.r.setRenderTarget(null); this.r.render(this.ps, this.pc); }
    else this.r.render(this.scene, this.cam);
  }

  // Place le décor pour une distance parcourue d ; st = état visuel de la moto.
  frame(d, dt, st) {
    if (this.S.cyc) this.setTime(this.nightAt(d * (st.fast || 1)));
    const S = this.S, n0 = Math.floor(d / CHUNK) - 1; this.time = (this.time || 0) + dt;
    for (let i = 0; i < CHUNKS; i++) {
      const n = n0 + i, o = this.chunks[i], c = this.chunkGeos[this.kindAt(n)]; o.m.geometry = c.g; if (o.i) o.i.geometry = c.ink;
      if (o.l) { o.l.visible = !!c.glow; if (c.glow) o.l.geometry = c.glow; } o.position.z = -(n * CHUNK - d);
    }
    this.neon.forEach((p, i) => { // une enseigne sur les tours
      const per = 11 * CHUNK * 2; let n = Math.floor((d + 260) / CHUNK), hit = null;
      for (let j = 0; j < 8 && hit === null; j++) if (this.kind(n - j) === 1 && Math.floor((n - j) / 11 * 2) % 4 === i) hit = n - j;
      p.visible = hit !== null && !S.ortho; if (p.visible) p.position.set(15.5, 27, -(hit * CHUNK - d) - 6.2);
    });
    this.lines.position.z = d % 13; if (this.asphalt) this.asphalt.offset.y = d / 68 % 1; if (this.puddles) this.puddles.offset.y = d / 34 % 1;
    const inT = this.kind(Math.floor((d + 4) / CHUNK)) === 4 && !S.ortho; this.dim = (this.dim ?? 0) + ((inT ? 1 : 0) - (this.dim ?? 0)) * Math.min(1, dt * 5);
    this.hemi.intensity = (S.cyc ? this.ambI : S.amb[2]) * (1 - this.dim * .3); this.lit.value = S.cyc ? Math.max(this.on, this.dim) : 0;
    // virages
    const bx = Math.sin(d / 340) * .6 + Math.sin(d / 151) * .4;
    if (!S.ortho) { this.bend.value.set(bx * .00105, -.00012); this.far.position.x = -bx * 26; } else this.bend.value.set(0, 0);
    if (this.beam) this.beam.scale.x = Math.cos(this.time * .8) || .01, this.beam.rotation.z = .08 + Math.sin(this.time * .8) * .1;
    // moto
    const b = this.bike; b.position.set(st.x, 0, 0); b.rotation.y = -st.vx * .022; b.inner.rotation.set(st.crash ? 0 : st.pitch || 0, 0, st.crash ? st.crash * 1.45 : -st.vx * .062); b.position.y = st.crash ? .15 : 0; b.brake.visible = !!st.brake;
    if (this.spot) { this.spot.position.x = st.x; this.spot.target.position.x = st.x - bx * 1 + st.vx * .2; }
    // caméra
    const sp = st.v / 45, sh = st.shake || 0, jx = (Math.random() - .5) * sh, jy = (Math.random() - .5) * sh;
    if (S.ortho) {
      const e = S.ortho.el * Math.PI / 180, cx = st.x * .45 - .5; this.cam.position.set(cx + jx * 2, 60 * Math.sin(e), 60 * Math.cos(e)); this.cam.rotation.set(-e, 0, 0);
      const up = this.ov * .5; this.cam.translateY(up + jy * 2);
    } else {
      const c = S.cam; this.cam.position.set(st.x * .86 + jx, c.h - sp * .35 + jy, c.back - sp * .5); this.cam.lookAt(st.x * .72 + st.vx * .05, c.ly, -c.look); this.cam.rotateZ(-st.vx * .006 - bx * .012 * sp);
      const f = c.fov + sp * 13; if (Math.abs(f - this.cam.fov) > .05) { this.cam.fov = f; this.cam.updateProjectionMatrix(); }
    }
    this.far.position.z = 0;
    // pluie ou traits de vitesse
    if (this.rainN) {
      const A = this.rain.geometry.attributes.position, a = A.array, rn = S.real && this.k > .55, fall = rn ? 13 : 0, len = rn ? .018 : .05, roof = this.dim > .5; this.rain.visible = !roof && (rn || st.v > 18);
      this.rainP.forEach((p, i) => { p[2] += st.v * dt; p[1] -= fall * dt; if (p[2] > 7 || p[1] < 0) { p[0] = st.x + Math.random() * 18 - 9; if (!rn && Math.abs(p[0] - st.x) < 2.6) p[0] += 5 * Math.sign(p[0] - st.x || 1); p[1] = Math.random() * 9 + (rn ? 1 : .3); p[2] = -Math.random() * 55; } const j = i * 6; a[j] = a[j + 3] = p[0]; a[j + 1] = p[1]; a[j + 2] = p[2]; a[j + 4] = p[1] + fall * len; a[j + 5] = p[2] - Math.max(3, st.v) * len; }); A.needsUpdate = true;
    }
    const P = this.sparks.geometry.attributes.position; this.sp.forEach((s, i) => { if (s.t > 0) { s.t -= dt; s.v[1] -= 14 * dt; for (let k = 0; k < 3; k++) s.p[k] += s.v[k] * dt; } P.setXYZ(i, s.p[0], s.t > 0 ? Math.max(.05, s.p[1]) : -50, s.p[2]); }); P.needsUpdate = true;
  }
}
