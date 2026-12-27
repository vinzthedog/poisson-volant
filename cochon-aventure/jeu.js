/* Cochon givré, l'aventure : le moteur du jeu. Les niveaux sont dans niveaux.js, les écrans dans menus.js.
   Le joueur reste en z = 0 ; le décor avance vers la caméra.
   Un objet placé à la distance d se trouve en z = dist - d.
   Sa position latérale x est mesurée depuis le milieu de la rivière : voir riverX(). */
{
const $ = id => document.getElementById(id);
const T = THREE, V3 = T.Vector3, TAU = Math.PI * 2;
let rand = Math.random;            // remplacé par une suite fixe quand on place les obstacles d'un niveau
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rnd = (a = 1, b) => b === undefined ? rand() * a : a + rand() * (b - a);
const pick = a => a[rand() * a.length | 0];
const side = () => pick([-1, 1]);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let lv = ENDLESS;                  // niveau en cours
const hooks = {};                  // appels vers menus.js

/* ---------- Réglages ---------- */
const WIDE = 3.7, TIGHT = 1.95;  // demi-largeur patinable : rivière large / goulet
const V0 = 7.4, VMAX = 13;       // vitesse de départ / maximale
const GRAV = 21, JUMP = 7.7, RAMP = 10.6;
const VIEW = 75;                // distance d'apparition

const TURN = 7.6;                // vitesse latérale quand on maintient un bouton
const DRIFT = .06;              // force qui déporte vers l'extérieur des virages

/* ---------- Tracé de la rivière ---------- */
const mid = d => smooth(10, 90, d) * (1 - smooth(lv.len - 75, lv.len - 12, d)) * (4.2 * Math.sin(d * .088 + lv.ph) + 2.4 * Math.sin(d * .151 + 1.3 + lv.ph * 2));
// Un goulet tous les 210 m environ, de plus en plus long.
function halfAt(d) {
  if (!lv.tight || d > lv.len - 40) return WIDE + .25 * Math.sin(d * .06);
  const n = Math.max(0, Math.round((d - 170) / 210)), c = 170 + n * 210 + 25 * Math.sin(n * 2.3), l = Math.min(14 + n * 3, 34);
  return lerp(WIDE + .25 * Math.sin(d * .06), TIGHT, smooth(c - l - 15, c - l, d) * (1 - smooth(c + l, c + l + 15, d)));
}
// Monde traversé à la distance d (la course sans fin les visite tous) ; le lac est entouré de glace libre.
const NEXT = 420, themeAt = d => lv.endless && !lv.fixed ? Math.floor(Math.max(0, d) / NEXT) % WORLDS.length : lv.w;
const lakeAt = d => { if (!lv.endless || lv.fixed) return lv.w === 3 ? 1 : 0; const f = Math.max(0, d) % NEXT; return themeAt(d) === 3 ? smooth(0, 45, f) * (1 - smooth(NEXT - 45, NEXT, f)) : 0; };
const slope = d => (mid(d + .05) - mid(d - .05)) / .1;
// Relief : montées et descentes. Tout le jeu se calcule à plat ; la hauteur est ajoutée à l'affichage (voir patch).
// Par tronçon de 170 m : du plat, une pente, un plateau (ou un creux) plat, la pente inverse, puis du plat.
const hill = d => {
  if (d < 0) return 0; const c = Math.floor(d / 170), f = d - c * 170, n = c + lv.n;
  return lv.hill * (1 - smooth(lv.len - 70, lv.len - 18, d)) * (7.6 + 1.2 * Math.sin(n * 1.7)) * (Math.sin(n * 2.4 + .8) > -.2 ? 1 : -1) * (smooth(50, 80, f) - smooth(122, 152, f));
};
const grade = d => (hill(d + .2) - hill(d - .2)) / .4;   // > 0 : ça monte
const stretch = d => Math.hypot(1, slope(d));      // garde une largeur constante dans les diagonales
const bend = d => (slope(d + .3) - slope(d - .3)) / .6 / stretch(d) ** 3;
const riverX = (d, x) => mid(d) + x * stretch(d);

/* ---------- Rendu ---------- */
const canvas = $('c');
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.NoToneMapping;
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(62, .5, .1, 500);
scene.fog = new T.Fog(0xdcebf7, 45, 125);
let ratio = Math.min(devicePixelRatio || 1, 2);
function resize() {
  const r = $('game').getBoundingClientRect();
  renderer.setPixelRatio(ratio); renderer.setSize(r.width, r.height, false);
  cam.aspect = r.width / r.height; cam.updateProjectionMatrix();
}
const sizeObs = new ResizeObserver(resize);

/* ---------- Textures dessinées ---------- */
function tex(size, draw, rx = 1, ry = 1, srgb = true) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4;
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  return t;
}
function fibres(g, s, n, base, amp, len) {
  g.fillStyle = `rgb(${base},${base},${base})`; g.fillRect(0, 0, s, s); g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const v = clamp(base + rnd(-amp, amp), 0, 255) | 0, x = rnd(s), y = rnd(s), a = rnd(TAU), l = rnd(len * .3, len), b = a + rnd(-1, 1);
    g.strokeStyle = `rgba(${v},${v},${v},.55)`; g.lineWidth = rnd(.6, 1.8);
    for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) {
      if (x + ox < -len || x + ox > s + len || y + oy < -len || y + oy > s + len) continue;
      g.beginPath(); g.moveTo(x + ox, y + oy);
      g.quadraticCurveTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l, x + ox + Math.cos(b) * l * 1.5, y + oy + Math.sin(b) * l * 1.5); g.stroke();
    }
  }
}
const feltMap = tex(256, (g, s) => fibres(g, s, 2600, 226, 34, 16));
const feltBump = tex(256, (g, s) => fibres(g, s, 4200, 120, 130, 13), 1, 1, false);
const rockMap = tex(256, (g, s) => { fibres(g, s, 1500, 205, 60, 22); for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(45,45,50,${rnd(.55)})`; g.fillRect(rnd(s), rnd(s), rnd(1, 4), rnd(1, 3)); } });
const fuzzTex = tex(128, (g, s) => {
  const d = g.createImageData(s, s);
  for (let i = 0; i < s * s; i++) { const v = Math.random() * 255; d.data.set([v, v, v, 255], i * 4); }
  g.putImageData(d, 0, 0);
}, 1, 1, false);
fuzzTex.generateMipmaps = false; fuzzTex.minFilter = T.LinearFilter;
const iceMap = tex(512, (g, s) => {
  g.fillStyle = '#93a2b5'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 60; i++) {
    const x = rnd(s), y = rnd(s), r = rnd(30, 110), c = pick(['176,192,212', '112,128,150', '150,168,190']);
    for (const oy of [-s, 0, s]) { const q = g.createRadialGradient(x, y + oy, 0, x, y + oy, r); q.addColorStop(0, `rgba(${c},.3)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(0, 0, s, s); }
  }
  for (let i = 0; i < 16000; i++) { g.fillStyle = Math.random() < .6 ? `rgba(225,236,250,${rnd(.32)})` : `rgba(50,62,84,${rnd(.28)})`; g.fillRect(rnd(s), rnd(s), 1.3, 1.3); }
  for (let i = 0; i < 26; i++) {
    const x = rnd(s), y = rnd(s), l = rnd(60, 260), k = rnd(-50, 50);
    g.strokeStyle = `rgba(255,255,255,${rnd(.08, .26)})`; g.lineWidth = rnd(.6, 1.8);
    for (const oy of [-s, 0, s]) { g.beginPath(); g.moveTo(x, y + oy); g.quadraticCurveTo(x + k, y + oy + l / 2, x + k * .3, y + oy + l); g.stroke(); }
  }
}, 4, 14);

/* ---------- Matières : feutrine, neige, roche ---------- */
const uBend = { value: new T.Vector2(0, .0011) };   // la rivière tourne et plonge à l'horizon
const uDist = { value: 0 }, uHill = { value: new T.Vector3(1, 0, 1e6) };
const HILL = 'uniform float uDist;uniform vec3 uHill;float hill(float d){if(d<0.)return 0.;float c=floor(d/170.),f=d-c*170.,n=c+uHill.y;return uHill.x*(1.-smoothstep(uHill.z-70.,uHill.z-18.,d))*(7.6+1.2*sin(n*1.7))*(sin(n*2.4+.8)>-.2?1.:-1.)*(smoothstep(50.,80.,f)-smoothstep(122.,152.,f));}\n';
const uRim = { value: .5 }, uBoil = { value: new T.Vector2() };
function patch(m, o = {}) {
  m.onBeforeCompile = s => {
    s.uniforms.uBend = uBend; s.uniforms.uDist = uDist; s.uniforms.uHill = uHill; s.uniforms.uRim = uRim; s.uniforms.uBoil = uBoil; s.uniforms.uFuzz = { value: fuzzTex };
    const sh = o.shell || 0;
    s.vertexShader = HILL + 'uniform vec2 uBend;varying vec2 vFz;varying float vGr;\n' + s.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvFz=uv;${sh ? `transformed+=normalize(normal)*${(sh * (o.len || .05)).toFixed(4)};` : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 wp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        wp=instanceMatrix*wp;
        #endif
        float hd=uDist-(modelMatrix*wp).z;vGr=(hill(hd+.2)-hill(hd-.2))/.4;
        mvPosition.xyz+=viewMatrix[1].xyz*hill(hd);
        ${m.isMeshStandardMaterial && !m.flatShading ? 'vNormal=normalize(vNormal+viewMatrix[2].xyz*vGr);' : ''}
        float bd=max(0.,-mvPosition.z-12.);mvPosition.xy+=vec2(uBend.x,-uBend.y)*bd*bd;gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = 'uniform float uRim;uniform vec2 uBoil;uniform sampler2D uFuzz;varying vec2 vFz;varying float vGr;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>\n${sh ? `if(texture2D(uFuzz,vFz*vec2(${o.fu || 3}.,${o.fv || 2}.)+uBoil).r<${(.3 + sh * .66).toFixed(3)})discard;diffuseColor.rgb*=${(.86 + sh * .26).toFixed(3)};` : ''}`)
      .replace('#include <opaque_fragment>', `${m.isMeshStandardMaterial ? 'outgoingLight*=vGr>0.?vec3(1.+vGr*.45):mix(vec3(1.),vec3(.62,.74,.95),clamp(-vGr*2.2,0.,1.));' : ''}${o.rim ? `outgoingLight+=diffuseColor.rgb*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.4)*${o.rim.toFixed(2)}*uRim;` : ''}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => JSON.stringify(o) + m.type + m.flatShading;
  return m;
}
const felt = (color, o = {}) => patch(new T.MeshStandardMaterial({ color, roughness: 1, map: feltMap, bumpMap: feltBump, bumpScale: o.bump ?? 1.6, vertexColors: !!o.vc }), { rim: o.rim ?? 1 });
const C = { pink: 0xee8790, pinkD: 0xd9626f, red: 0xd41822, redD: 0xa80f1b, brown: 0x6d3b22, green: 0x1d5440, greenD: 0x123b2d, rock: 0x9b9a9b, snow: 0xf8f5ee };
const M = {
  pink: felt(C.pink), pinkD: felt(C.pinkD), red: felt(C.red), redD: felt(C.redD), brown: felt(C.brown), vc: felt(0xffffff, { vc: true }),
  rock: patch(new T.MeshStandardMaterial({ color: C.rock, roughness: 1, map: rockMap, bumpMap: rockMap, bumpScale: 3, flatShading: true })),
  snow: patch(new T.MeshStandardMaterial({ color: C.snow, roughness: 1, bumpMap: feltBump, bumpScale: .7 }), { rim: .15 }),
  bank: patch(new T.MeshStandardMaterial({ color: C.snow, roughness: 1, bumpMap: feltBump, bumpScale: .7 }), { rim: .15 }),
  steel: patch(new T.MeshStandardMaterial({ color: 0xdfe6ec, roughness: .25, metalness: .8 })),
  black: patch(new T.MeshStandardMaterial({ color: 0x120c0c, roughness: .12 })),
  iris: felt(0x6d7a52, { rim: .2 }), white: patch(new T.MeshBasicMaterial({ color: 0xffffff })),
  water: patch(new T.MeshStandardMaterial({ color: 0x0a3f66, roughness: .5 }))
};

/* ---------- Géométrie ---------- */
function merge(parts, keep) { // [géométrie, couleur] -> une seule géométrie colorée
  const p = [], n = [], u = [], c = [], col = new T.Color();
  for (let [g, color] of parts) {
    g = g.index ? g.toNonIndexed() : g; col.set(color);
    for (const [o, k] of [[p, 'position'], [n, 'normal'], [u, 'uv']]) for (const v of g.attributes[k].array) o.push(v);
    if (keep && g.attributes.color) for (const v of g.attributes.color.array) c.push(v); else for (let i = 0; i < g.attributes.position.count; i++) c.push(col.r, col.g, col.b);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  return g;
}
const uvs = (g, a, b) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * a, u.getY(i) * b); return g; };
const lathe = (pts, seg = 28, a = 3, b = 2, fine = 26) => uvs(new T.LatheGeometry(new T.SplineCurve(pts.map(p => new T.Vector2(...p))).getPoints(fine).map(p => new T.Vector2(Math.max(0, p.x), p.y)), seg), a, b);
const ball = (r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => new T.SphereGeometry(r, 18, 14).scale(sx, sy, sz).translate(x, y, z);
const tube = (pts, r, seg = 12, rs = 8) => uvs(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new V3(...p))), seg, r, rs), 3, 1);
const mesh = (g, m, parent, shadow = true) => { const o = new T.Mesh(g, m); o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false; parent && parent.add(o); return o; };

function treeParts(h, r, base = 0, seg = 26, fine = 26) { // sapin de feutrine, volants en dents de scie
  const rad = y => r * Math.pow(1 - y / h, .9) + .03;
  const out = [[lathe([[0, 0], [r * .8, -.02 * h], [r * 1.02, .03 * h], [rad(.25 * h), .25 * h], [rad(.5 * h), .5 * h], [rad(.78 * h), .78 * h], [.06 * r + .02, .97 * h], [0, h]], seg, 4, 3, fine).translate(0, base, 0), C.green]];
  [[.72, .13], [.45, .17], [.2, .19]].forEach(([at, drop], k) => {
    const N = [7, 9, 11][k] * 2, p = [], u = [], y1 = at * h;
    const ring = (i, low) => { const a = i / N * TAU + k * .3, y = low ? y1 - (i % 2 ? drop : drop * .35) * h : y1, q = rad(y) + (low ? .05 * r : .012); return [Math.sin(a) * q, y + base, Math.cos(a) * q]; };
    for (let i = 0; i < N; i++) { p.push(...ring(i, 0), ...ring(i, 1), ...ring(i + 1, 1), ...ring(i, 0), ...ring(i + 1, 1), ...ring(i + 1, 0)); u.push(i * .3, 1, i * .3, 0, i * .3 + .3, 0, i * .3, 1, i * .3 + .3, 0, i * .3 + .3, 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.computeVertexNormals();
    out.push([g, C.greenD]);
  });
  return out;
}
const treeGeo = merge(treeParts(3, .85)), firKinds = (() => { // la forêt : six espèces de feutrine
  const cone = (h, w, c, seg = 16) => [lathe([[0, 0], [w * .82, 0], [w, .05], [w * .98, .16], [w * .7, h * .35], [w * .37, h * .7], [w * .1, h * .97], [0, h]], seg, 4, 3, 13), c];
  const cap = (h, w, from) => { const N = 16, k = 1 - from, g = lathe([[w * k * 1.02 + .05, h * from], [w * k * .98 + .07, h * from + .09], [w * k * .55 + .04, h * (from + k * .5)], [w * .1 + .03, h * .98], [0, h + .05]], N, 2, 1, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < h * from + .12) p.setY(i, p.getY(i) + .13 * Math.sin(Math.atan2(p.getX(i), p.getZ(i)) * 5)); return [g, C.snow]; };
  const tiers = (c, snow) => { const o = []; [[0, .95, 1.25], [.8, .76, 1.15], [1.55, .55, 1.25]].forEach(([y, w, h]) => { o.push([cone(h, w, c)[0].translate(0, y, 0), c]); if (snow) o.push([cap(h, w * .98, .45)[0].translate(0, y, 0), C.snow]); }); return o; };
  return [merge([cone(3, .86, 0x1f5242)]), merge(tiers(0x2f7450)), merge([cone(3.1, .9, 0x1a4b50), cap(3.1, .8, .5)]), merge([cone(2, 1.05, 0x4a8050)]), merge([cone(3.7, .56, 0x173f3a)]), merge(tiers(0x24594f, true))];
})();
const firObs = [treeGeo, firKinds[1], firKinds[2], firKinds[5]];   // ceux que l'on croise sur la glace
const twigGeo = (() => { // tronc orangé, deux branches et une feuille
  const wood = 0xb4602c, leaf = new T.Shape(), N = 22;
  for (let i = 0; i <= N; i++) { const a = i / N * TAU, q = 1 + .22 * Math.cos(a * 7); leaf[i ? 'lineTo' : 'moveTo'](Math.sin(a) * .15 * q, .26 - Math.cos(a) * .27 * q); }
  const lf = (x, y, rz) => new T.ExtrudeGeometry(leaf, { depth: .025, bevelEnabled: false }).rotateX(-.5).rotateZ(rz).translate(x, y, 0);
  return merge([[tube([[0, 0, 0], [.05, 1.4, 0], [.02, 2.9, .05]], .15, 8, 10), wood], [new T.CylinderGeometry(.15, .15, .02, 12).translate(.02, 2.9, .05), 0xd98a4c],
    [tube([[0, 1.7, 0], [.5, 2.05, .1], [.85, 2.25, .1]], .06, 5, 7), wood], [tube([[0, 2.2, 0], [-.45, 2.5, 0], [-.75, 2.65, 0]], .055, 5, 7), wood], [lf(-.78, 2.62, .5), 0x9dbb62], [lf(.88, 2.2, -.9), 0x8fb05a]]);
})();
function rockGeo(seed, spike = 0) {
  const g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position, v = new V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 3.1 + seed) * Math.cos(v.y * 2.7 + seed * 2) * .16 + Math.sin(v.z * 5.3 + seed * 3 + v.x * 4) * .08;
    v.multiplyScalar(1 + n); if (v.y > 0) v.y *= 1 + spike; p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return uvs(g, 2, 2);
}
const rocks = [1, 2.3, 4.1].map(s => rockGeo(s, .15));

/* ---------- Ciel, lumière, montagnes ---------- */
const sky = new T.Mesh(new T.SphereGeometry(400, 24, 16), new T.ShaderMaterial({
  side: T.BackSide, depthWrite: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() } },
  vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 a,b;varying float h;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.02,.42,h)),1.);\n#include <colorspace_fragment>\n}'
}));
scene.add(sky);
const hemi = new T.HemisphereLight(0xffffff, 0xffffff, 1.4), sun = new T.DirectionalLight(0xffffff, 2.4);
 sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 5;
Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 29, bottom: -29, near: 1, far: 95 });
scene.add(hemi, sun, sun.target);
const SKIES = [ // jour, couchant, nuit
  { a: 0x0b57bd, b: 0x86c6f1, fog: 0xdceaf6, sun: 0xffebd0, si: 2.7, sky: 0xc3d8fb, gr: 0xa9b4cc, hi: 1.25, rim: .5, star: 0 },
  { a: 0x4a4bb0, b: 0xffb48c, fog: 0xf6cfc0, sun: 0xffb377, si: 2.6, sky: 0xe3c3e6, gr: 0xb58f9c, hi: 1.35, rim: .7, star: 0, bank: 0xffe6d2, ice: 0xffdbe0 },
  { a: 0x0a1446, b: 0x3d62ad, fog: 0x6f8fc9, sun: 0xb9ccff, si: 1.9, sky: 0x88a4ee, gr: 0x5a6ba2, hi: 1.35, rim: .6, star: 1 },
  { a: 0x1f86d6, b: 0xc4ecff, fog: 0xe6f6ff, sun: 0xfffaf0, si: 2.6, sky: 0xcdeeff, gr: 0x9fc6e0, hi: 1.4, rim: .5, star: 0, bank: 0xe6f5ff, ice: 0xb8f4ff },
  { a: 0x3f8fd8, b: 0xffe9b8, fog: 0xfff4de, sun: 0xffecc8, si: 2.6, sky: 0xe6ecff, gr: 0xcfc4bc, hi: 1.3, rim: .55, star: 0, bank: 0xfffaf2, ice: 0xe2f1ff },
  { a: 0x127a9c, b: 0xa9f0e4, fog: 0xc9f3ee, sun: 0xfff3dd, si: 2.6, sky: 0xb8f0f0, gr: 0x6fb3bd, hi: 1.35, rim: .5, star: 0, bank: 0xeefaf6, ice: 0x55c3d6 }
].map(o => { o = { bank: C.snow, ice: 0xffffff, ...o }; for (const k of ['a', 'b', 'fog', 'sun', 'sky', 'gr', 'bank', 'ice']) o[k] = new T.Color(o[k]); return o; });
let starMat;
function setSky(d) {
  const f = Math.max(0, d) / NEXT, t = smooth(.8, 1, f - Math.floor(f)), w = themeAt(d), A = SKIES[WORLDS[w].sky], B = SKIES[WORLDS[themeAt(d + NEXT)].sky];
  M.bank.color.lerpColors(A.bank, B.bank, t); ice.material.color.lerpColors(A.ice, B.ice, t);
  flakes.material.color.set([0xffffff, 0xfff6df, 0xf08a35, 0xffffff, 0xffffff, 0xffe08a][w]); flakes.material.size = w === 2 ? .24 : w === 5 ? .17 : .13;   // neige, feuilles d'automne, lucioles
  sky.material.uniforms.a.value.lerpColors(A.a, B.a, t); sky.material.uniforms.b.value.lerpColors(A.b, B.b, t);
  scene.fog.color.lerpColors(A.fog, B.fog, t); sun.color.lerpColors(A.sun, B.sun, t); sun.intensity = lerp(A.si, B.si, t);
  hemi.color.lerpColors(A.sky, B.sky, t); hemi.groundColor.lerpColors(A.gr, B.gr, t); hemi.intensity = lerp(A.hi, B.hi, t);
  uRim.value = lerp(A.rim, B.rim, t); starMat.opacity = lerp(A.star, B.star, t);
}
const peaks = new T.Group(); scene.add(peaks);
{
  const rockM = new T.MeshStandardMaterial({ color: 0xc4c6cc, roughness: 1, map: rockMap, bumpMap: rockMap, bumpScale: 6, flatShading: true, fog: false });
  for (let i = 0; i < 26; i++) {
    const back = i % 2, a = (i / 25 - .5) * 2.1, R = back ? 215 : 172, h = rnd(44, 68) * (back ? 1.25 : .82) * (Math.abs(a) < .12 ? .8 : 1), w = h * rnd(.36, .48), seed = rnd(99);
    const make = () => {
      const g = new T.ConeGeometry(1, 1, 13, 12, true), p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        let y = p.getY(j) + .5; const an = Math.atan2(p.getX(j), p.getZ(j));
        const r = Math.pow(1 - y, .82) * (1 + .26 * Math.sin(an * 3 + seed + y * 3) + .13 * Math.sin(an * 7 + seed * 2 + y * 13));
        p.setXYZ(j, Math.sin(an) * r * w + Math.sin(seed + y * 5) * w * .09, (y + .035 * Math.sin(an * 4 + y * 17 + seed) * (y < .98 ? 1 : 0)) * h, Math.cos(an) * r * w * .7);
      }
      g.computeVertexNormals(); return uvs(g, 4, 5);
    };
    const m = new T.Group(); m.add(new T.Mesh(make(), rockM));
    m.position.set(Math.sin(a) * R, -30, -Math.cos(a) * R); m.rotation.z = rnd(-.1, .1); peaks.add(m);
  }
  const p = []; for (let i = 0; i < 260; i++) { const a = rnd(-1, 1), e = rnd(.12, 1.1); p.push(Math.sin(a) * 350 * Math.cos(e), Math.sin(e) * 350, -Math.cos(a) * 350 * Math.cos(e)); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  starMat = new T.PointsMaterial({ color: 0xfff6dd, size: 2.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
  peaks.add(new T.Points(g, starMat));
}

/* ---------- Rivière et berges ---------- */
const ice = mesh(new T.PlaneGeometry(48, 170, 4, 170).rotateX(-Math.PI / 2), patch(new T.MeshStandardMaterial({ map: iceMap, roughness: .3, metalness: .05 })), scene, false);
ice.position.z = -68;
{ // reflet doux du ciel sur la glace, les yeux et les lames
  const s = new T.Scene(), dome = new T.Mesh(new T.SphereGeometry(50, 16, 12), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){vec3 c=mix(vec3(.85,.9,.95),vec3(.12,.35,.75),smoothstep(0.,.7,p.y));c+=3.*smoothstep(.93,.97,dot(p,normalize(vec3(-.5,.75,.5))));gl_FragColor=vec4(c,1.);}' }));
  s.add(dome); const env = new T.PMREMGenerator(renderer).fromScene(s, .02).texture;
  for (const m of [ice.material, M.steel, M.black]) { m.envMap = env; m.envMapIntensity = m === ice.material ? .38 : .8; }
}
const CH = 42, NCH = 4, chunks = [], XS = [0, .03, .08, .16, .28, .45, .7, 1, 1.4, 2, 2.8, 4, 5.5, 7.5, 10, 13, 17, 22, 29, 38, 50], NZ = 46;
const edge = (d, s) => halfAt(d) + .75 + 4.6 * lakeAt(d) + .22 * Math.sin(d * .31 + s) + .12 * Math.sin(d * .73 + s * 2);
const bankX = (x, d, s) => mid(d) + s * (edge(d, s) * stretch(d) + x);
function bankH(x, d, s) { // x = distance depuis le bord ; grosse neige arrondie
  const lip = .85 * Math.sqrt(1 - Math.pow(1 - clamp(x / 1.1, 0, 1), 2));
  return -.05 + lip + smooth(.8, 9, x) * (.55 + .4 * Math.sin(d * .17 + x * .35 + s) + .25 * Math.sin(d * .29 - x * .5)) + smooth(8, 45, x) * 2.5;
}
function bankGeo(side) {
  const g = new T.BufferGeometry(), W = XS.length, n = W * (NZ + 1), ix = [];
  for (const [k, z] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * z), z));
  for (let j = 0; j < NZ; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; side > 0 ? ix.push(a, b, c, b, d, c) : ix.push(a, c, b, b, c, d); }
  g.setIndex(ix); return g;
}
const fA = new V3(), fB = new V3(), O3 = new T.Object3D(), tint = new T.Color();
function shapeBank(g, side, d0) { // recalcule la berge pour le tronçon qui commence à d0
  const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, e = .02; let i = 0;
  for (let j = 0; j <= NZ; j++) {
    const z = j / NZ * CH, d = d0 + z, dx = (bankX(0, d + e, side) - bankX(0, d - e, side)) / (2 * e);
    for (const x of XS) {
      const xa = Math.max(0, x - e); fA.set(side * 2 * e, bankH(xa + 2 * e, d, side) - bankH(xa, d, side), 0); fB.set(dx * 2 * e, bankH(x, d + e, side) - bankH(x, d - e, side), -2 * e);
      fA.cross(fB).normalize(); if (fA.y < 0) fA.negate();
      p.setXYZ(i, bankX(x, d, side), bankH(x, d, side), -z); n.setXYZ(i, fA.x, fA.y, fA.z); u.setXY(i++, x * .5, d * .5);
    }
  }
  p.needsUpdate = n.needsUpdate = u.needsUpdate = true;
}
const goldS = patch(new T.MeshStandardMaterial({ color: 0xffc52e, roughness: .35, metalness: .35 }), { rim: .6 });
const starShape = (R, q) => { const s = new T.Shape(); for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU, k = i % 2 ? q : R; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * k, Math.cos(a) * k); } return s; };
const starG = (R, t) => new T.ExtrudeGeometry(starShape(R, R * .5), { depth: t, bevelEnabled: true, bevelSize: R * .1, bevelThickness: R * .1, bevelSegments: 2 }).translate(0, 0, -t / 2);
const DECOR = Decors({ T, M, C, patch, felt, merge, mesh, uvs, lathe, tube, ball, starG, goldS, treeParts, firKinds, rnd, pick, TAU }), kits = [], kitOf = w => kits[w] ||= DECOR.KITS[w]();
const lampG = merge([[new T.CylinderGeometry(.06, .08, 1.7, 8).translate(0, .8, 0), 0x5a3420], [new T.BoxGeometry(.42, .06, .42).translate(0, 1.66, 0), 0x3a2218], [new T.ConeGeometry(.34, .26, 4).rotateY(Math.PI / 4).translate(0, 2.2, 0), 0xb51823]]);
const snowmanG = merge([[ball(.5, 0, .4, 0), C.snow], [ball(.36, 0, 1.08, 0), C.snow], [ball(.27, 0, 1.6, 0), C.snow], [new T.ConeGeometry(.06, .34, 8).rotateX(Math.PI / 2).translate(0, 1.6, .38), 0xf08a2c], [uvs(new T.TorusGeometry(.28, .08, 8, 20).rotateX(Math.PI / 2), 3, 1).translate(0, 1.36, 0), 0x2a78c8], [new T.CylinderGeometry(.2, .2, .3, 14).translate(0, 1.96, 0), 0x2b2533], [new T.CylinderGeometry(.33, .33, .04, 16).translate(0, 1.82, 0), 0x2b2533],
  ...[-1, 1].map(s => [ball(.035, s * .1, 1.68, .25), 0x140c0a]), ...[0, 1, 2].map(i => [ball(.04, 0, 1.22 - i * .16, .33 + i * .03), 0x140c0a]), ...[-1, 1].map(s => [tube([[s * .3, 1.12, 0], [s * .6, 1.3, .05], [s * .85, 1.5, .05]], .03, 5, 6), 0x7a4526])]);
const lampM = patch(new T.MeshBasicMaterial({ color: 0xffd98a })), haloM = patch(new T.MeshBasicMaterial({ color: 0xffc766, transparent: true, opacity: .3, depthWrite: false, map: tex(64, (g, s) => { const q = g.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, s, s); }) }));
const NL = 6, NT = 84, NW = 8, NR = 7;
function dress(c, d0) { // pose berges, bosquets, troncs et pierres
  c.d0 = d0; shapeBank(c.L, -1, d0); shapeBank(c.R, 1, d0);
  const w = c.w = themeAt(d0 + CH / 2), busy = []; c.anim = [];
  const groves = []; for (let i = 0; i < 6; i++) groves.push({ s: i % 2 ? 1 : -1, d: d0 + (Math.floor(i / 2) + rnd(.2, .8)) * CH / 3, x: rnd(4.5, 8) });
  const at = (im, i, s, d, x, kx, ky, ry, tilt = .05, sink = .06) => { O3.position.set(bankX(x, d, s), bankH(x, d, s) - sink, d0 - d); O3.rotation.set(rnd(-tilt, tilt), ry, rnd(-tilt, tilt)); O3.scale.set(kx, ky, kx); O3.updateMatrix(); im.setMatrixAt(i, O3.matrix); };
  const kit = c.kits[w] ||= kitOf(w).map(o => ({ o, ims: o.g.map(([geo, m]) => c.inst(geo, m, o.n)) }));
  for (const k in c.kits) c.kits[k].forEach(q => q.ims.forEach(im => { im.visible = +k === w; }));
  kit.forEach(({ o, ims }) => {
    for (let i = 0; i < o.n; i++) {
      let s = (i + (o.n === 1 ? pick([0, 1]) : 0)) % 2 ? 1 : -1, d = d0 + rnd(CH), x = 0, k = 1;
      if (o.line) { d = d0 + (Math.floor(i / 2) + .5) * o.line; O3.position.set(o.pole ? riverX(d, s * (halfAt(d) + o.pole)) : bankX(o.x, d, s), o.pole ? 0 : bankH(o.x, d, s) - .06, d0 - d); O3.rotation.set(0, -Math.atan(o.pole ? 0 : slope(d)), 0); O3.scale.set(1, 1, o.pole ? 1 : stretch(d)); }
      else {
        for (let n = 0; n < 12; n++) { x = rnd(...(o.ice || o.x)); if (!o.r && !o.ice) break; if (!busy.some(b => b.s === s && Math.hypot(b.x - x, b.d - d) < b.r + (o.r || .6))) break; d = d0 + rnd(CH); if (n === 5) s = -s; if (n === 11) k = 0; }
        if (o.r || o.ice) busy.push({ s, x, d, r: o.r || 1.2 }); k *= rnd(...o.k);
        O3.position.set(o.ice ? riverX(d, s * (halfAt(d) + x)) : bankX(x, d, s), o.ice ? 0 : bankH(x, d, s) - (o.r > 1.5 ? .22 : .04), d0 - d); O3.rotation.set(0, o.ry(s), 0); O3.scale.setScalar(k);
      }
      O3.updateMatrix(); ims.forEach((im, j) => { im.setMatrixAt(i, O3.matrix); if (o.g[j][2]) c.anim.push({ t: 'sails', im, i, p: O3.position.clone(), ry: O3.rotation.y, k, ph: 0 }); });
      if (o.anim) c.anim.push({ t: o.anim, im: ims[0], i, p: O3.position.clone(), ry: O3.rotation.y, k, ph: rnd(TAU) });
    }
    ims.forEach(im => { im.instanceMatrix.needsUpdate = true; });
  });
  c.trees.forEach((im, k) => { im.count = Math.round(NT / 6 * DECOR.TREES[w][k]); }); c.twigs.visible = w === 0; c.men.visible = w !== 2;
  for (let i = 0; i < NT; i++) {
    const kind = c.trees[i % 6], far = Math.random() < .34, q = groves[(i / 6 | 0) % 6], a = rnd(TAU), m = Math.sqrt(Math.random()), x = far ? rnd(9, 34) : Math.max(1.7, q.x + Math.cos(a) * m * 4.2), d = far ? d0 + rnd(CH) : q.d + Math.sin(a) * m * 5.5;
    const hid = busy.some(b => b.s === (far ? (i % 2 ? 1 : -1) : q.s) && Math.hypot(b.x - x, b.d - d) < b.r + .5), k = hid ? 0 : x < 3.2 ? rnd(.42, .62) : rnd(.6, 1.15); at(kind, i / 6 | 0, far ? (i % 2 ? 1 : -1) : q.s, d, x, k, k * rnd(.85, 1.3), rnd(TAU), .09); const b = rnd(.8, 1.2); kind.setColorAt(i / 6 | 0, tint.setRGB(b * rnd(.85, 1.25), b, b * rnd(.85, 1.15)));
  }
  for (let i = 0; i < NW; i++) { const q = groves[i % 6], k = rnd(.65, 1.15); at(c.twigs, i, q.s, q.d + rnd(-4, 4), Math.max(2.4, q.x + rnd(-3, 3)), k, k, rnd(-.7, .7), .12); }
  c.stones.forEach(im => { for (let i = 0; i < NR; i++) { const x = rnd(1.6, 15), k = rnd(.22, .5) * (1 + x * .04); at(im, i, Math.random() < .5 ? 1 : -1, d0 + rnd(CH), x, k * 1.2, k * .85, rnd(TAU), .2, -k * .35); } });
  const night = w === 5; [c.lamps, c.glow, c.halo].forEach(m => { m.visible = night; });
  for (let i = 0; i < NL; i++) { const s = i % 2 ? 1 : -1, d = d0 + (i + .5) * CH / NL; at(c.lamps, i, s, d, 1.15, 1, 1, 0, 0); c.glow.setMatrixAt(i, O3.matrix); O3.position.y += .12; O3.rotation.z = -s * .12; O3.updateMatrix(); c.halo.setMatrixAt(i, O3.matrix); }
  at(c.men, 0, side(), d0 + rnd(4, CH - 4), rnd(1.6, 2.6), .85, .85, .24, .04);
  for (const im of [c.lamps, c.glow, c.halo, c.men, ...c.trees, c.twigs, ...c.stones]) im.instanceMatrix.needsUpdate = true; c.trees.forEach(t => { t.instanceColor.needsUpdate = true; });
}
for (let i = 0; i < NCH; i++) {
  const c = { g: new T.Group(), L: bankGeo(-1), R: bankGeo(1) }, inst = (geo, m, n) => { const im = new T.InstancedMesh(geo, m, n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; c.g.add(im); return im; };
  mesh(c.L, M.bank, c.g); mesh(c.R, M.bank, c.g); c.kits = {}; c.inst = inst; c.trees = firKinds.map(k => inst(k, M.vc, NT / 6)); c.twigs = inst(twigGeo, M.vc, NW); c.stones = rocks.map(k => inst(k, M.rock, NR));
  c.lamps = inst(lampG, M.vc, NL); c.glow = inst(new T.BoxGeometry(.3, .42, .3).translate(0, 1.88, 0), lampM, NL); c.halo = inst(new T.PlaneGeometry(5.5, 5.5).rotateX(-Math.PI / 2).translate(0, .1, 0), haloM, NL); c.men = inst(snowmanG, M.vc, 1);
  c.glow.castShadow = c.halo.castShadow = false;
  scene.add(c.g); chunks.push(c);
}
function liven() { // animaux du décor, à 12 images par seconde comme le reste
  const t = Math.floor(time * 12) / 12;
  for (const c of chunks) { const seen = new Set(); for (const a of c.anim) {
    const f = Math.sin(t * 5 + a.ph), g = Math.sin(t * 1.3 + a.ph); O3.position.copy(a.p); O3.scale.setScalar(a.k); O3.rotation.set(0, a.ry, 0);
    if (a.t === 'hen') { O3.rotation.x = g > .1 ? Math.max(0, f) * .55 : 0; O3.rotation.y += g * .8; O3.position.y += g < -.6 ? Math.abs(f) * .12 : 0; }
    else if (a.t === 'cow') { O3.rotation.z = g * .035; O3.rotation.y += Math.sin(t * .5 + a.ph) * .2; }
    else if (a.t === 'penguin') { O3.rotation.z = f * .12; O3.position.y += g > .7 ? Math.abs(f) * .2 : 0; }
    else { O3.rotation.z = t * .9; O3.position.x += Math.sin(a.ry) * 1.25 * a.k; O3.position.z += Math.cos(a.ry) * 1.25 * a.k; O3.position.y += 3.25 * a.k; O3.rotation.order = 'YXZ'; }
    O3.updateMatrix(); O3.rotation.order = 'XYZ'; a.im.setMatrixAt(a.i, O3.matrix); seen.add(a.im);
  } seen.forEach(im => { im.instanceMatrix.needsUpdate = true; }); }
}
/* Poissons du lac, sous la glace */
const NF = 26, fishes = new T.InstancedMesh(DECOR.topFish, patch(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .8, depthWrite: false, side: T.DoubleSide })), NF), school = [];
fishes.frustumCulled = false; fishes.renderOrder = 1; scene.add(fishes);
for (let i = 0; i < NF; i++) { fishes.setColorAt(i, new T.Color([0xff8a2a, 0xffc53d, 0xffffff, 0x0c4a6e, 0xf2604e][i % 5])); school.push({ d: -99, x: 0, v: 0, vx: 0, ph: rnd(TAU), k: i % 9 ? rnd(1.3, 2.3) : 3.6 }); }
function swim(dt) {
  let any = false; school.forEach((f, i) => {
    if (f.d < dist - 9 || f.d > dist + 72) { f.d = dist + (f.d < dist - 12 || f.d > dist + 75 ? rnd(-8, 60) : rnd(40, 62)); f.x = rnd(-1, 1) * (halfAt(f.d) + 2.5); f.v = rnd(.5, 2) * pick([1, 1, -1]); }
    if (Math.abs(f.d - dist) < 2.6 && Math.abs(f.x - px) < 1.3) f.vx += Math.sign(f.x - px || 1) * 16 * dt;   // il file quand le cochon passe
    f.vx *= Math.exp(-dt * 1.6); const wob = Math.cos(time * .8 + f.ph) * .5, sx = f.vx + wob; f.x += sx * dt; f.d += f.v * dt;
    const on = lakeAt(f.d) > .3; any ||= on; O3.position.set(riverX(f.d, f.x), .018, dist - f.d); O3.rotation.set(0, -Math.atan2(sx + slope(f.d) * f.v, f.v) + .22 * Math.sin(time * (5 + Math.abs(f.vx) * 2) + f.ph), 0); O3.scale.setScalar(on ? f.k : 0); O3.updateMatrix(); fishes.setMatrixAt(i, O3.matrix);
  }); fishes.visible = any; fishes.instanceMatrix.needsUpdate = true;
}
const layBanks = () => chunks.forEach((c, i) => dress(c, i * CH - 26));

/* ---------- Le cochon ---------- */
function fuzzy(geo, color, parent, o = {}) { // couches de poils courts pour la silhouette pelucheuse
  const g = new T.Group(); mesh(geo, o.mat || felt(color), g);
  const N = o.n || 6;
  for (let i = 1; i <= N; i++) {
    const m = patch(new T.MeshStandardMaterial({ color, roughness: 1 }), { shell: i / N, len: o.len || .035, fu: o.fu || 3, fv: o.fv || 2, rim: 1.1 });
    const s = mesh(geo, m, g, false); s.receiveShadow = false;
  }
  parent && parent.add(g); return g;
}
const pig = (() => {
  const root = new T.Group(), rig = new T.Group(), body = new T.Group(); root.add(rig); rig.add(body); scene.add(root);
  fuzzy(lathe([[0, .42], [.2, .435], [.345, .55], [.395, .76], [.375, 1.05], [.355, 1.35], [.3, 1.56], [.15, 1.68], [0, 1.7]], 36, 3, 2), C.pink, body, { len: .026, fu: 2, fv: 2 });
  // visage (tourné vers +z)
  const face = new T.Group(); body.add(face);
  for (const s of [-1, 1]) {
    mesh(ball(.092, s * .15, 1.33, .325, 1, 1.1, .4), M.iris, face, false);
    mesh(ball(.068, s * .148, 1.33, .35, 1, 1.12, .55), M.black, face, false);
    mesh(ball(.018, s * .148 - .024, 1.362, .386), M.white, face, false);
    const ear = fuzzy(uvs(new T.ConeGeometry(.1, .24, 14, 4), 1, 1).scale(1, 1, .5), C.pink, body, { len: .014, fu: 2, fv: 1 });
    ear.position.set(s * .37, 1.42, .02); ear.rotation.z = -s * 1.05;
    mesh(uvs(new T.ConeGeometry(.055, .15, 10), 1, 1).scale(1, 1, .4).translate(0, -.02, .04), M.pinkD, ear, false);
  }
  const snout = fuzzy(uvs(new T.CylinderGeometry(.105, .12, .11, 22, 2).rotateX(Math.PI / 2), 1, 1).scale(1.12, .88, 1), C.pinkD, face, { len: .012, fu: 2, fv: 1 }); snout.position.set(0, 1.21, .4);
  for (const s of [-1, 1]) mesh(ball(.02, s * .043, 1.21, .458, .8, 1.3, .5), M.black, face, false);
  const mouth = mesh(tube([[-.055, 1.075, .375], [0, 1.055, .386], [.055, 1.075, .375]], .011, 8, 6), M.black, face, false);
  // écharpe
  const scarf = new T.Group(); body.add(scarf);
  const neck = new T.Group(), tail1 = new T.Group(), tail2 = new T.Group(); neck.position.y = 1; tail1.position.set(-.2, 1.0, -.36); tail2.position.set(-.13, .99, -.38); scarf.add(neck, tail1, tail2);
  // queue en tire-bouchon
  const q = []; for (let i = 0; i <= 22; i++) { const a = i / 22 * TAU * 1.6; q.push([Math.sin(a) * .07, .68 + Math.cos(a) * .07, -.37 - i * .0085]); }
  mesh(tube(q, .024, 40, 7), M.pinkD, body);
  // bonnet
  const hat = new T.Group(); body.add(hat);
  // membres « spaghetti » redessinés à chaque pose
  const limb = r => { const m = mesh(new T.BufferGeometry(), M.pink, rig); return (a, b, c) => { m.geometry.dispose(); m.geometry = uvs(new T.TubeGeometry(new T.QuadraticBezierCurve3(a, b, c), 10, r, 8), 4, 1); }; };
  const armL = limb(.05), armR = limb(.05), legL = limb(.054), legR = limb(.054);
  const boot = () => { const g = new T.Group(); mesh(merge([[ball(.1, 0, .13, .05, .85, .72, 1.45), C.brown], [new T.CylinderGeometry(.075, .085, .15, 12).translate(0, .2, -.02), C.brown], [new T.TorusGeometry(.076, .02, 6, 14).rotateX(Math.PI / 2).translate(0, .27, -.02), 0x8a4d2d]]), M.vc, g); mesh(new T.BoxGeometry(.022, .05, .34).translate(0, .03, .05), M.steel, g); rig.add(g); return g; };
  const bootL = boot(), bootR = boot(), hand = () => { const h = mesh(ball(.068), M.pink, rig); return h; }, handL = hand(), handR = hand();
  const v = () => new V3(), S = [v(), v(), v(), v(), v(), v()];
  function pose(st, t, lean) {
    const w = Math.sin(t * 5.6), up = st === 'air', sp = st === 'spin', fall = st === 'fall', menu = st === 'menu';
    let fl, fr, hl, hr, crouch = 0;
    if (menu) { const k = Math.sin(t * 2.6); fl = [.17 + k * .05, 0, .08]; fr = [-.2 + k * .05, Math.max(0, k) * .18, -.14 * Math.max(0, k)]; hl = [.72, 1.42 + .1 * Math.sin(t * 7), .12]; hr = [-.62, .72 + .06 * k, .16]; rig.rotation.set(0, 0, k * .07); }
    else if (fall) { fl = [.27, .14, .5]; fr = [-.27, .1, .52]; hl = [.62, 1.0 + .06 * w, .1]; hr = [-.62, 1.05 - .06 * w, .1]; crouch = .38; rig.rotation.set(-.12, 0, .06 * w); }
    else if (sp) { fl = [.06, .12, .02]; fr = [-.06, .02, 0]; hl = [.12, 1.98, .06]; hr = [-.12, 1.98, .06]; rig.rotation.set(0, 0, 0); }
    else if (up) { fl = [.2, .2, -.22]; fr = [-.2, .02, .2]; hl = [.74, 1.36, .05]; hr = [-.74, 1.36, .05]; rig.rotation.set(.1, 0, -lean * .5); }
    else if (st === 'down') { const k = Math.sin(t * 9) * .02; fl = [.17, 0, .1]; fr = [-.17, 0, -.06]; hl = [.5, .95 + k, -.5]; hr = [-.5, .95 - k, -.5]; crouch = .2; rig.rotation.set(.42, 0, -lean * 1.2); }   // accroupi, bras en arrière
    else { const a = Math.max(0, w), b = Math.max(0, -w); fl = [.14 + a * .32, a * .13, -a * .42 + b * .1]; fr = [-.14 - b * .32, b * .13, -b * .42 + a * .1]; hl = [.52, .82 + a * .14, .4 * w]; hr = [-.52, .82 + b * .14, -.4 * w]; rig.rotation.set(st === 'up' ? .34 : .16, 0, w * (st === 'up' ? .17 : .1) - lean); }
    body.position.y = -crouch + (menu || fall ? 0 : Math.abs(w) * .03);
    const y = body.position.y, L = (d, A, B, D) => d(S[0].set(...A), S[1].set(...B), S[2].set(...D));
    L(legL, [.16, .56 + y, 0], [.24, .42 + y * .5, .12], [fl[0], fl[1] + .24, fl[2] - .02]); L(legR, [-.16, .56 + y, 0], [-.24, .42 + y * .5, .12], [fr[0], fr[1] + .24, fr[2] - .02]);
    L(armL, [.35, .93 + y, 0], [.62, .84 + y, hl[2] * .3], [hl[0], hl[1] + y, hl[2]]); L(armR, [-.35, .93 + y, 0], [-.62, .84 + y, hr[2] * .3], [hr[0], hr[1] + y, hr[2]]);
    bootL.position.set(...fl); bootR.position.set(...fr); bootL.rotation.set(fall ? -.9 : fl[1] * 2.2, .25, 0); bootR.rotation.set(fall ? -.9 : fr[1] * 2.2, -.25, 0);
    handL.position.set(hl[0], hl[1] + y, hl[2]); handR.position.set(hr[0], hr[1] + y, hr[2]);
    const wind = menu || fall ? .12 : .85; tail1.rotation.set(wind + .16 * Math.sin(t * 9), 0, .15 * Math.sin(t * 7)); tail2.rotation.set(wind * .8 + .18 * Math.sin(t * 8 + 1), 0, .2 + .15 * Math.sin(t * 6));
    mouth.scale.y = 1; hat.rotation.z = 0;   // le bonnet reste solidaire de la tête
    face.position.y = 0; const blink = (t % 3.4) < .12; face.children.forEach((m, i) => { if (i < 6) m.visible = !blink || i % 3 === 0; });
  }
  return { root, rig, hat, scarf, neck, tail1, tail2, pose };
})();
const pool = {}, looseHat = new T.Group(), looseScarf = new T.Group();   // copies pour l'envol et les bonus


/* ---------- Traces, poudreuse, flocons ---------- */
const TR = 34, trail = [], trailGeo = new T.BufferGeometry();
trailGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(TR * 4 * 3), 3)); trailGeo.setAttribute('uv', new T.BufferAttribute(new Float32Array(TR * 8), 2)); trailGeo.setAttribute('normal', new T.BufferAttribute(new Float32Array(TR * 12), 3));
{ const ix = []; for (let i = 0; i < TR - 1; i++) for (const o of [0, 2]) { const a = i * 4 + o; ix.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } trailGeo.setIndex(ix); }
const trailM = mesh(trailGeo, patch(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75, side: T.DoubleSide, depthWrite: false })), scene, false);
const PN = 130, puffs = [], puff = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), M.snow, PN), PO = new T.Object3D();
puff.setColorAt(0, new T.Color(1, 1, 1)); puff.frustumCulled = false; scene.add(puff);
for (let i = 0; i < PN; i++) puffs.push({ l: 0, p: new V3(), v: new V3(), s: 0 });
let pi = 0; const colW = new T.Color(1, 1, 1), colR = new T.Color(C.red), colG = new T.Color(0xffd23e);
function spray(n, x, y, z, pw, s = .07, red) { for (let i = 0; i < n; i++) { const k = pi = (pi + 1) % PN, q = puffs[k]; q.l = 1; q.s = s * rnd(.5, 1.3); q.p.set(x + rnd(-.15, .15), y, z + rnd(-.15, .15)); q.v.set(rnd(-1, 1) * pw, rnd(.5, 1.3) * pw, rnd(-.4, 1) * pw); puff.setColorAt(k, red === true ? colR : red || colW); } puff.instanceColor.needsUpdate = true; }
const flakes = (() => {
  const N = 160, p = new Float32Array(N * 3); for (let i = 0; i < N; i++) { p[i * 3] = rnd(-10, 12); p[i * 3 + 1] = rnd(10); p[i * 3 + 2] = rnd(-30, 7); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
  const dot = tex(32, (c, s) => { const q = c.createRadialGradient(16, 16, 2, 16, 16, 15); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, s, s); });
  const m = new T.Points(g, new T.PointsMaterial({ map: dot, size: .13, transparent: true, depthWrite: false, opacity: .9 })); m.frustumCulled = false; scene.add(m); return m;
})();

/* ---------- Obstacles et bonus ---------- */
const G = {
  fir: treeGeo,
  log: (() => { const w = 5.6, p = [[uvs(new T.CylinderGeometry(.32, .32, w, 18, 1).rotateZ(Math.PI / 2), 4, 6), C.brown]]; for (const s of [-1, 1]) for (const [r, c, o] of [[.33, 0xd9a878, 0], [.22, 0xa56a40, .015], [.12, 0xe6bd90, .03]]) p.push([new T.CylinderGeometry(r, r, .05, 18).rotateZ(Math.PI / 2).translate(s * (w / 2 + o), 0, 0), c]); for (let i = 0; i < 4; i++) p.push([ball(rnd(.2, .3), -2 + i * 1.35 + rnd(-.2, .2), .28, 0, 1.7, .5, 1), C.snow]); return merge(p); })(),
  skaterTree: merge(treeParts(2.7, .72, .55)),
  boot: merge([[ball(.1, 0, .13, .05, .95, .8, 1.5), C.brown], [new T.CylinderGeometry(.08, .09, .16, 12).translate(0, .2, -.02), C.brown], [new T.BoxGeometry(.025, .05, .36).translate(0, .03, .05), 0xe3e9ee]]),
  ramp: (() => { const g = new T.BoxGeometry(2, 1, 2.6, 10, 6, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + .5, z = p.getZ(i), k = (1.3 - z) / 2.6; p.setXYZ(i, x * (1 + .12 * (1 - y)) * (1 - .1 * y * k), y * (.04 + .85 * k * k) * (1 - .12 * Math.pow(Math.abs(x), 4)), z); } g.computeVertexNormals(); return g; })()
};
const pomGeo = new T.SphereGeometry(.2, 14, 10);
const arrowGeo = (() => { const s = new T.Shape(); s.moveTo(-.5, -.35); s.lineTo(0, .15); s.lineTo(.5, -.35); s.lineTo(.5, 0); s.lineTo(0, .5); s.lineTo(-.5, 0); return new T.ExtrudeGeometry(s, { depth: .04, bevelEnabled: false }); })();
const goldM = patch(new T.MeshBasicMaterial({ color: 0xffd23e })), beamM = patch(new T.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: .24, side: T.DoubleSide, depthWrite: false }));
const ringG = new T.TorusGeometry(1, .07, 8, 40).rotateX(Math.PI / 2), beamG = new T.CylinderGeometry(.75, .95, 4.2, 28, 1, true).translate(0, 2.1, 0);
const copy = o => { const c = o.clone(true); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); return c; };   // l'original a pu s'envoler au loin
function shine(item, k, col) { // objet flottant dans un halo doré, posé sur un anneau
  const g = new T.Group(), it = new T.Group(); it.add(item); it.scale.setScalar(k); it.position.y = .35; g.add(it);
  const tintM = (m, c) => { if (!c) return m; const n = patch(new T.MeshBasicMaterial({ color: c, transparent: m.transparent, opacity: m.opacity, side: m.side, depthWrite: m.depthWrite })); return n; };
  const ring = mesh(ringG, tintM(goldM, col), g, false), beam = mesh(beamG, tintM(beamM, col), g, false); ring.position.y = beam.position.y = -.45; g.userData = { it, ring }; return g;
}
/* Vestiaire : bonnets, chapeaux et écharpes */
function makeHat(o) {
  const g = new T.Group();
  const wool = (c, c2, pom) => {
    fuzzy(lathe([[.33, 1.48], [.355, 1.56], [.33, 1.68], [.23, 1.8], [.1, 1.86], [0, 1.87]], 32, 3, 1), c, g, { len: .024, fu: 2, fv: 1 });
    const rib = []; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; rib.push([new T.CapsuleGeometry(.043, .09, 3, 7).translate(Math.sin(a) * .348, 1.5, Math.cos(a) * .348), i % 2 ? c : c2]); }
    mesh(merge(rib), M.vc, g); if (pom) fuzzy(new T.SphereGeometry(.095, 18, 14).translate(0, 1.94, 0), pom, g, { len: .05, fu: 1, fv: 1 });
  };
  if (o.id === 'rouge') wool(o.c, '#c01420', o.c);
  else if (o.id === 'bleu' || o.id === 'vert') wool(o.c, o.c2, o.c2);
  else if (o.id === 'lapin') { wool(o.c, '#e4dccf'); for (const s of [-1, 1]) { const e = fuzzy(new T.CapsuleGeometry(.085, .42, 5, 14).scale(1, 1, .5), o.c, g, { len: .02, fu: 1, fv: 1 }); e.position.set(s * .15, 2.12, 0); e.rotation.z = -s * .16; const n = mesh(new T.CapsuleGeometry(.045, .34, 4, 10).scale(1, 1, .3).translate(0, 0, .045), felt(o.c2), e, false); n.scale.y = .95; } }
  else if (o.id === 'magie') mesh(merge([[uvs(new T.CylinderGeometry(.54, .54, .05, 32), 4, 1).translate(0, 1.55, 0), o.c], [uvs(new T.CylinderGeometry(.36, .31, .56, 28), 4, 2).translate(0, 1.84, 0), o.c], [new T.CylinderGeometry(.327, .322, .12, 28).translate(0, 1.64, 0), o.c2]]), M.vc, g);
  else if (o.id === 'sapin') { mesh(firKinds[5].clone().scale(.44, .27, .44).translate(0, 1.47, 0), M.vc, g); mesh(starG(.12, .04).translate(0, 2.32, 0), goldS, g); }
  else if (o.id === 'viking') { mesh(lathe([[.37, 1.47], [.37, 1.56], [.33, 1.72], [.2, 1.85], [0, 1.9]], 28, 2, 1), M.steel, g); mesh(uvs(new T.TorusGeometry(.365, .045, 8, 30).rotateX(Math.PI / 2), 4, 1).translate(0, 1.5, 0), goldS, g);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const k = i / 5; mesh(ball(.095 - k * .07, s * (.36 + .2 * Math.sin(k * 1.9)), 1.62 + k * k * .34, 0), M.horn ||= felt(o.c2), g); } }
  else if (o.id === 'roi') { mesh(new T.CylinderGeometry(.37, .34, .17, 30, 1, true).translate(0, 1.58, 0), M.crown ||= Object.assign(goldS.clone(), { side: T.DoubleSide, onBeforeCompile: goldS.onBeforeCompile, customProgramCacheKey: () => 'crown' }), g); mesh(new T.CylinderGeometry(.33, .33, .05, 24).translate(0, 1.52, 0), felt('#a80f1b'), g);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, x = Math.sin(a) * .355, z = Math.cos(a) * .355; mesh(new T.ConeGeometry(.09, .22, 4).translate(x, 1.75, z), goldS, g); mesh(ball(.04, x, 1.88, z), goldS, g); mesh(ball(.035, x * 1.02, 1.58, z * 1.02), M.red, g); } }
  return g;
}
function scarfG(cs) { // écharpe nouée à ramasser : deux tours de cou, un nœud, deux pans à franges
  const p = [], cream = '#fff1dc', at = i => cs.length > 1 ? cs[i % cs.length] : i % 2 ? cream : cs[0], z = .36;
  for (const [y, q, c] of [[1.02, .25, cs[0]], [1.2, .2, cs[1] || cs[0]]]) p.push([uvs(new T.TorusGeometry(q, .16, 12, 30).rotateX(Math.PI / 2), 5, 1).scale(1.35, 1, 1).translate(0, y, 0), c]);
  p.push([ball(.17, 0, .98, z, 1, .95, .7), cs[0]]);
  for (const s of [-1, 1]) {
    const len = s < 0 ? 5 : 4, add = (g, c) => p.push([g.rotateZ(s * .36).translate(s * .1, .95, z + .03 - s * .03), c]);
    for (let i = 0; i < len; i++) add(uvs(new T.CapsuleGeometry(.13, .1, 4, 12).scale(1.5, 1, .5), 1, 1).translate(0, -.14 - i * .17, 0), at(i));
    for (let i = -2; i <= 2; i++) add(new T.CylinderGeometry(.018, .022, .15, 6).translate(i * .075, -.18 - len * .17, 0), cream);
  }
  return merge(p);
}
let scarfItem = null;
function wear(h, sc) { // habille le cochon et prépare les copies à ramasser
  pig.hat.clear(); pig.hat.add(makeHat(h)); looseHat.clear(); const c = makeHat(h); c.position.y = -1.6; looseHat.add(c);
  const cs = sc.c; pig.neck.clear(); pig.tail1.clear(); pig.tail2.clear();
  if (cs.length === 1) {
    fuzzy(uvs(new T.TorusGeometry(.372, .062, 12, 40).rotateX(Math.PI / 2).scale(1, 1.15, 1), 1, 1), cs[0], pig.neck, { len: .02, fu: 5, fv: 1 });
    fuzzy(new T.CapsuleGeometry(.062, .42, 5, 12).scale(1, 1, .4).translate(0, -.23, 0), cs[0], pig.tail1, { len: .018, fu: 1, fv: 1 }); fuzzy(new T.CapsuleGeometry(.056, .3, 5, 12).scale(1, 1, .4).translate(0, -.17, 0), cs[0], pig.tail2, { len: .018, fu: 1, fv: 1 });
  } else {
    const p = [], N = 12; for (let i = 0; i < N; i++) p.push([new T.TorusGeometry(.374, .072, 10, 5, TAU / N + .02).rotateZ(i / N * TAU).rotateX(Math.PI / 2).scale(1, 1.15, 1), cs[i % cs.length]]); mesh(merge(p), M.vc, pig.neck);
    const strip = (n, r) => merge(Array.from({ length: n }, (_, i) => [new T.CapsuleGeometry(r, .05, 4, 10).scale(1.15, 1, .5).translate(0, -.05 - i * .09, 0), cs[i % cs.length]])); mesh(strip(6, .065), M.vc, pig.tail1); mesh(strip(4, .06), M.vc, pig.tail2);
  }
  scarfItem = scarfG(cs); looseScarf.clear(); mesh(scarfItem, M.vc, looseScarf).position.y = -1; pool.hat = []; pool.scarf = [];
}
const squirrelG = (() => { // écureuil roux, tourné vers +z, pattes avant posées sur la boule
  const fur = 0xe07a36, dark = 0x9c4a20, cream = 0xffe9cf, p = [];
  const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new T.SphereGeometry(r, 11, 8).scale(sx, sy, sz).translate(x, y, z);   // allégé : ils sont nombreux
  p.push([ball(.27, 0, .52, 0, 1, 1.25, .95), fur], [ball(.2, 0, .5, .11, .9, 1.25, .8), cream], [ball(.3, 0, 1.04, .1, 1.08, .95, 1), fur]);
  for (const s of [-1, 1]) p.push([ball(.125, s * .1, .96, .31, 1, .85, .8), cream], [new T.ConeGeometry(.075, .2, 10).rotateZ(-s * .25).translate(s * .19, 1.34, .06), fur], [new T.ConeGeometry(.03, .13, 8).rotateZ(-s * .25).translate(s * .215, 1.46, .06), dark],
    [ball(.062, s * .13, 1.12, .345, 1, 1.2, .6), 0x140c0a], [ball(.02, s * .13 - .018, 1.15, .385), 0xffffff], [tube([[s * .2, .68, .08], [s * .3, .72, .3], [s * .24, .82, .52]], .055, 8, 8), fur], [ball(.07, s * .24, .82, .52), dark]);
  p.push([ball(.045, 0, 1.03, .41), 0x3a1a12], [new T.BoxGeometry(.07, .06, .02).translate(0, .9, .4), 0xffffff], [uvs(new T.TorusGeometry(.2, .055, 10, 24).rotateX(Math.PI / 2), 4, 1).translate(0, .8, .05), 0x2f7fb8]);
  for (let i = 0; i < 9; i++) { const k = i / 8, a = -.5 + k * 3.7; p.push([ball(.13 + .13 * Math.sin(k * 2.6 + .25), 0, .3 + k * .95, -.34 - .34 * Math.sin(k * 2.5) + (k > .8 ? (k - .8) * .9 : 0)), i > 6 ? 0xe39a62 : fur]); }
  return merge(p);
})();
const pawG = merge([[tube([[0, 0, 0], [0, -.13, .04], [0, -.25, 0]], .06, 5, 8), 0xe07a36], [ball(.08, 0, -.27, .06, .85, .6, 1.5), 0x8e3f1a]]);
const build = {
  hen: DECOR.henFamily,
  rock() { const g = new T.Group(), m = mesh(pick(rocks), M.rock, g), k = rnd(.62, .78); m.scale.set(k, k * 1.35, k); m.rotation.y = rnd(TAU); mesh(ball(.5, 0, 0, 0, 1.6, .3, 1.5), M.snow, g); return g; },
  fir() { const g = new T.Group(), m = mesh(pick(firObs), M.vc, g), k = rnd(.78, .92); m.scale.set(k, rnd(.72, .98), k); m.rotation.y = rnd(TAU); mesh(ball(.55, 0, 0, 0, 1.5, .3, 1.5), M.snow, g); return g; },
  log() { const g = new T.Group(), m = mesh(G.log, M.vc, g); m.position.y = .3; return g; },
  hole(w, l) {
    const g = new T.Group(), sh = k => { const s = new T.Shape(), N = 15; for (let i = 0; i <= N; i++) { const a = i % N / N * TAU, r = k * (1 + .13 * Math.sin(i % N * 2.7)); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * w * r, Math.sin(a) * l * r); } return new T.ShapeGeometry(s).rotateX(-Math.PI / 2); };
    const a = mesh(sh(1.16), M.snow, g, false), b = mesh(sh(1.03), M.rim ||= patch(new T.MeshStandardMaterial({ color: 0x5fa9d2, roughness: .4 })), g, false), c = mesh(sh(.92), M.water, g, false);
    a.position.y = .07; b.position.y = .08; c.position.y = .09; b.position.z = -.0; c.position.z = .1;
    for (let i = 0; i < 3; i++) { const f = mesh(new T.CylinderGeometry(.2, .22, .08, 6), M.snow, g); f.position.set(rnd(-.5, .5) * w, .05, rnd(-.4, .4) * l); f.rotation.y = rnd(3); }
    return g;
  },
  skater() { const g = new T.Group(); mesh(G.skaterTree, M.vc, g); g.userData.legs = [-1, 1].map(s => { const l = new T.Group(); mesh(tube([[0, 0, 0], [s * .06, -.2, .06], [0, -.45, 0]], .055, 8), M.brown, l); mesh(G.boot, M.vc, l).position.y = -.68; l.position.set(s * .2, .68, 0); g.add(l); return l; }); for (const s of [-1, 1]) { mesh(ball(.07, s * .14, 1.42, .53, 1, 1.1, .5), M.white, g, false); mesh(ball(.04, s * .14, 1.42, .565, 1, 1.1, .6), M.black, g, false); } return g; },
  ball() { const g = new T.Group(), m = mesh(uvs(new T.IcosahedronGeometry(.72, 6), 2, 2), M.snow, g); const p = m.geometry.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + .035 * Math.sin(v.x * 9) * Math.cos(v.y * 8 + v.z * 7)); p.setXYZ(i, ...v); } m.geometry.computeVertexNormals(); for (let i = 0; i < 7; i++) { v.randomDirection().multiplyScalar(.7); const r = mesh(ball(.09), M.rock, m); r.position.copy(v); } m.position.y = .7; g.userData.roll = m; return g; },
  ramp() { const g = new T.Group(); mesh(G.ramp, M.snow, g); for (const [z, y] of [[.35, .16], [-.45, .44]]) { const a = mesh(arrowGeo, M.red, g, false); a.position.set(0, y, z); a.rotation.x = -Math.PI / 2 + .38; } return g; },
  pom() { return fuzzy(pomGeo, C.red, null, { len: .06, fu: 3, fv: 2, mat: M.red, n: 3 }); },
  hat() { return shine(copy(looseHat), 1.9); },
  scarf() { const g = new T.Group(); mesh(scarfItem, M.vc, g); return shine(g, 1.25); },
  mag() { const g = new T.Group(); mesh(merge([[new T.TorusGeometry(.34, .13, 10, 18, Math.PI).translate(0, .75, 0), 0xd41822], ...[-1, 1].flatMap(s => [[new T.CylinderGeometry(.13, .13, .3, 14).translate(s * .34, .6, 0), 0xd41822], [new T.CylinderGeometry(.135, .135, .18, 14).translate(s * .34, .37, 0), 0xf2f4f6]])]), M.vc, g); return shine(g, 1.35, 0x49b6ff); },
  star() { const g = new T.Group(); mesh(starG(.42, .14).translate(0, .65, 0), goldS, g); return shine(g, 1.3, 0xff7ad0); }
};
// t: type, w/l: demi-largeur et demi-longueur du choc, h: hauteur à franchir
const KIND = { rock: { w: .6, l: .5, h: 1.05 }, fir: { w: .55, l: .5, h: 2.2 }, log: { w: 2.8, l: .25, h: .5 }, hole: { h: .1 }, skater: { w: .5, l: .45, h: 2.6 }, ball: { w: .6, l: .5, h: 1.2 }, ramp: { w: .95, l: 1.2 }, hen: { w: .38, l: .35, h: .8 }, pom: {}, hat: {}, scarf: {}, mag: {}, star: {} };
const NAMES = { rock: 'le rocher', fir: 'le sapin', log: 'le tronc', hole: 'le trou', skater: 'le sapin patineur', ball: "la boule des écureuils" };
let ents = [];
/* Écureuils : de 2 à 4 par boule. Ils la poussent, puis filent vers les berges quand elle a pris de l'élan. */
let pals = []; const palPool = [];
function newPal() { const g = new T.Group(); mesh(squirrelG, M.vc, g); g.userData.legs = [-1, 1].map(s => { const l = mesh(pawG, M.vc, g); l.position.set(s * .13, .32, 0); return l; }); return g; }
function gang(e) { // disposés en éventail derrière la boule
  const n = 2 + (Math.random() * 3 | 0), fan = { 2: [-48, 48], 3: [-66, 0, 66], 4: [-82, -30, 30, 82] }[n];
  fan.forEach((a, i) => { a *= Math.PI / 180; const m = palPool.pop() || newPal(), k = rnd(.74, .86); m.scale.setScalar(k); scene.add(m);
    pals.push({ m, k, e, ox: Math.sin(a) * 1.08, od: Math.cos(a) * 1.08, a, x: e.x, d: e.d, ph: rnd(TAU), s: a ? Math.sign(a) : side(), v: rnd(4.2, 5.6), stop: rnd(1.3, 3), wait: i * .09, free: false }); });
}
const dropPal = p => { scene.remove(p.m); palPool.push(p.m); };
function clearAll() { ents.forEach(drop); ents = []; pals.forEach(dropPal); pals = []; }
function movePals(dt) {
  for (const p of pals) {
    if (!p.free) { p.x = p.e.x + p.ox / stretch(p.e.d); p.d = p.e.d + p.od; if (p.e.free || p.e.kick) p.free = true; continue; }
    if ((p.wait -= dt) > 0) continue;
    p.home = Math.abs(p.x) > edge(p.d, p.s) + p.stop; if (!p.home) { p.x += p.s * p.v * dt; p.d += .9 * dt; }
  }
  pals = pals.filter(p => p.d > dist - 17 || (dropPal(p), false));
}
function drawPals() {
  const q = Math.floor(time * 12) / 12;   // stop-motion
  for (const p of pals) {
    const run = Math.sin(q * (p.free ? 21 : 13) + p.ph), ed = edge(p.d, p.s), out = Math.abs(p.x) - ed, turn = -Math.atan(slope(p.d));
    const x = out > 0 ? bankX(out, p.d, Math.sign(p.x)) : riverX(p.d, p.x), y = out > 0 ? Math.max(0, bankH(out, p.d, Math.sign(p.x))) : 0;
    p.m.position.set(x, y + Math.abs(run) * (p.home ? .22 : p.free ? .16 : .05), dist - p.d);
    p.m.rotation.set(p.free ? 0 : .22, p.home ? .2 : p.free ? turn + p.s * 1.75 : turn - p.a * .8, run * .06);   // une fois à l'abri, ils sautillent en nous regardant
    p.m.userData.legs[0].rotation.x = run * .9; p.m.userData.legs[1].rotation.x = -run * .9;
  }
}
let dry = false, dryPoms = 0;       // répétition à blanc : compte les pompons d'un niveau sans rien créer
function put(t, x, d, o = {}) {
  if (d > lv.len - 5) return; if (dry) { if (t === 'pom') dryPoms++; return; }
  const keep = rand; rand = Math.random; const e = place(t, x, d, o); rand = keep; return e;
}
function place(t, x, d, o) {
  const h = halfAt(d); if (t !== 'log') x = clamp(x, -h, h);
  const w = themeAt(d), skin = DECOR.SKIN[t]?.[w], key = skin ? t + w : t, cow = t === 'skater' && w === 1;
  const e = { t, x, d, d0: d, y: 0, ...KIND[t], ...(cow ? { w: .78, l: .55, h: 1.7, side: 1.25 } : {}), ...o, key, soft: t === 'hen' || t === 'skater' && !!skin };
  const bin = pool[key]; e.m = t !== 'hole' && bin?.length > (t === 'fir' || t === 'rock' ? 5 : 0) ? bin.splice(Math.random() * bin.length | 0, 1)[0] : skin ? skin() : build[t](o.w, o.l);
  if (t === 'hole' && w === 3) { e.fish = mesh(pick(DECOR.jumpers), M.vc, e.m); e.fish.scale.setScalar(1.5); e.ph = rnd(TAU); }
  if (t === 'log') e.m.scale.x = (o.w || KIND.log.w) / KIND.log.w; e.m.rotation.set(0, 0, 0); e.m.visible = true; e.m.position.set(x, e.y, -999); scene.add(e.m); ents.push(e); if (t === 'ball') { e.v = .5; e.go = 0; gang(e); } return e;
}
function drop(e) { scene.remove(e.m); if (e.t === 'hole') e.m.traverse(o => o.isMesh && o.geometry.dispose()); else (pool[e.key] ||= []).push(e.m); }
const poms = (x, d, n, step = 1.5, y = .55) => { for (let i = 0; i < n; i++) put('pom', typeof x === 'function' ? x(i / (n - 1)) : x, d + i * step, { y: typeof y === 'function' ? y(i / (n - 1)) : y }); };
const solid = () => pick(['rock', 'fir']);
// Couloirs répartis sur la largeur à la distance d : 5 dans la partie large, 3 dans un goulet.
const lanes = d => { const h = halfAt(d), n = h > 3 ? 5 : 3; return Array.from({ length: n }, (_, i) => -h + 2 * h * i / (n - 1)); };
function row(d, free) { // rangée d'obstacles qui laisse libres « free » couloirs ; renvoie un couloir libre
  const l = lanes(d), open = new Set(); while (open.size < Math.min(free, l.length)) open.add(rnd(l.length) | 0);
  l.forEach((x, i) => { if (!open.has(i)) put(solid(), x, d + rnd(-.3, .3)); }); return l[pick([...open])];
}
const arc = (x, d, v, h = 1.35) => poms(x, d - v * .27, 5, v * .135, k => .75 + h * Math.sin(k * Math.PI));
// Chaque motif reçoit la vitesse v et la demi-largeur h, et renvoie la longueur occupée.
const PAT = [
  [0, () => { poms(row(nextD, 3), nextD - 2.5, 4); return 2; }],
  [0, (v, h) => { const s = side(), x = s * (h - 2.3); put('log', x, nextD); rand() < .5 ? arc(x, nextD, v) : poms(-s * (h - .7), nextD - 2.5, 4); return 3; }],   // tronc à sauter ou à contourner
  [0, (v, h) => { const s = side(); poms(k => s * h * .7 * Math.cos(k * Math.PI), nextD, 9, 1.5); put(solid(), 0, nextD - 1.5); return 13; }],
  [70, v => { poms(row(nextD, 2), nextD - 2, 4); return 2; }],
  [90, (v, h) => { const s = side(), x = s * h * .55; put('hole', x, nextD, { w: 1.45, l: 1.2 }); arc(x, nextD, v, 1.25); if (lv.i !== 2) put(solid(), -s * h * (lv.endless ? .25 : .68), nextD + 1); return 4; }],
  [150, (v, h) => { // îlot : la rivière se sépare en deux bras
    const s = side(); for (let i = 0; i < 4; i++) put(i % 2 ? 'fir' : 'rock', rnd(-.15, .15), nextD + i * 2.1);
    put('hole', s * h * .6, nextD + 4, { w: 1.05, l: 1 }); poms(s * h * .6, nextD + 1.5, 5, 1.3, k => .8 + 1.2 * Math.sin(k * Math.PI)); return 9; }],
  [180, (v, h) => { put('skater', 0, nextD, { ph: rnd(TAU), sp: rnd(1, 1.4), amp: h * .75 }); const s = side(); put('rock', s * h, nextD + 1); return 3; }],
  [260, (v, h) => { const x = rnd(-1, 1) * (h - 1.5); put('ramp', x, nextD); put('hole', x, nextD + 3.7, { w: 2.7, l: 1.25 }); poms(x, nextD + 2.5, 7, v * .125, k => 1.1 + 2.5 * Math.sin((.1 + k * .85) * Math.PI)); return v * .95; }],
  [320, v => { // slalom : des barrières partent de chaque rive tour à tour
    let s = side(); const st = 6 + v * .72;
    for (let i = 0; i < 3; i++, s = -s) { const d = nextD + i * st, l = lanes(d); (s > 0 ? l.slice(-3) : l.slice(0, 3)).forEach(x => put(solid(), x, d)); poms(-s * halfAt(d) * .75, d - 1, 2); } return st * 2 + 2; }],
  [380, v => { poms(row(nextD, 1), nextD - 3, 4); return 3; }],
  [420, (v, h) => { nextD += 15; put('ball', rnd(-h, 0), nextD, { vx: rnd(-.9, .9) }); put('ball', rnd(.6, h), nextD + 5, { vx: rnd(-.9, .9) }); return 6; }],
  [560, (v, h) => { put('log', 0, nextD, { w: h + .9 }); arc(rnd(-1, 1) * h * .6, nextD, v); return v * .4; }],   // tronc sur toute la largeur
  [640, (v, h) => { put('skater', 0, nextD, { ph: 0, sp: 1.3, amp: h * .75 }); put('skater', 0, nextD + 6, { ph: Math.PI, sp: 1.3, amp: h * .75 }); return 8; }],
  [780, (v, h) => { nextD += 15; const f = pick([-1, 0, 1]); for (const k of [-1, 0, 1]) if (k !== f) put('ball', k * h * .72, nextD + k, { vx: 0 }); poms(f * h * .72, nextD - 4, 5); return 5; }],
  [0, (v, h) => { put('hen', 0, nextD, { ph: rnd(TAU), sp: rnd(.7, 1), amp: h * .8 }); poms(row(nextD + 5, 2), nextD + 3, 4); return 6; }, 1]   // la poule et ses poussins traversent
];
const TIGHTS = [ // motifs plus simples pour les goulets
  [0, (v, h) => { const s = side(); put(solid(), s * h * .8, nextD); poms(-s * h * .5, nextD - 2, 4); return 2; }],
  [0, v => { put('log', 0, nextD); arc(0, nextD, v); return v * .3; }],
  [0, (v, h) => { const s = side(); put('hole', s * h * .5, nextD, { w: 1.15, l: 1.05 }); arc(s * h * .5, nextD, v, 1.2); return 3; }],
  [500, (v, h) => { const s = side(), st = 5 + v * .5; put(solid(), s * h * .85, nextD); put(solid(), -s * h * .85, nextD + st); return st + 1; }]
];
const isLife = e => e.t === 'hat' || e.t === 'scarf', isItem = e => isLife(e) || e.t === 'mag' || e.t === 'star';
function freeSpot(from, to) { // cherche un endroit dégagé
  for (let d = dist + from; d < Math.min(dist + to, lv.len - 12); d++) for (const f of [0, -.5, .5]) {
    const x = f * halfAt(d);
    if (!ents.some(e => e.t !== 'pom' && Math.abs(e.d - d) < (e.t === 'ball' ? 20 : e.t === 'ramp' ? 9 : 3.5) && (e.t === 'skater' || e.t === 'hen' || e.t === 'ball' || Math.abs(e.x - x) < (e.w || 0) + 1.3))) return [x, d];
  }
}
let powI = 0;
function gift() { // vêtement perdu à reprendre, et pouvoirs prévus par le niveau
  const at = lv.endless ? 160 + powI * 230 : lv.pow[powI] ? lv.pow[powI][1] * lv.len : 1e9;
  if (dist + 50 > at) { const q = freeSpot(46, 74); if (q) { put(lv.endless ? pick(['mag', 'star']) : lv.pow[powI][0], q[0], q[1], { y: .55 }); powI++; } }
  if (hatOn && scarfOn || dist < hatAt || ents.some(isLife)) return;
  const q = freeSpot(44, 72); if (q) put(hatOn ? 'scarf' : scarfOn ? 'hat' : pick(['hat', 'scarf']), q[0], q[1], { y: .55 });
}
let nextD = 0, lastP = null, hatAt = 0;
let dice = Math.random;
function spawn(to = dist + VIEW) {
  rand = dice; to = Math.min(to, lv.len - 20);
  while (nextD < to) {
    const v = speedAt(nextD), narrow = Math.min(halfAt(nextD), halfAt(nextD + 10)) < 3, set = narrow ? TIGHTS : PAT;
    const all = set.filter((p, i) => lv.endless ? p[0] <= nextD && (p[2] ?? themeAt(nextD)) === themeAt(nextD) : narrow ? i < 3 || lv.w > 2 : lv.p.includes(i)), ok = all.length > 1 ? all.filter(p => p !== lastP) : all, p = lastP = pick(ok);
    nextD += p[1](v, halfAt(nextD)) + (5 + v * (narrow ? rnd(.6, .8) : rnd(.45, .7))) * lv.gap;
  }
  rand = Math.random;
}
function countPoms() { dry = true; dryPoms = 0; dice = seeded(lv.seed); nextD = 24; lastP = null; spawn(1e6); dry = false; return dryPoms; }

/* ---------- Ligne d'arrivée, public et boule géante ---------- */
const gate = new T.Group(); scene.add(gate);
{
  const p = []; for (const s of [-1, 1]) { for (let i = 0; i < 10; i++) p.push([uvs(new T.CylinderGeometry(.2, .2, .48, 14), 2, 1).translate(s * 5, .24 + i * .48, 0), i % 2 ? '#fff6ea' : C.red]); p.push([ball(.42, s * 5, 5.1, 0), 0xffc52e]); }
  mesh(merge(p), M.vc, gate);
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 160; const g = cv.getContext('2d'); g.fillStyle = '#d3202b'; g.fillRect(0, 0, 1024, 160); g.fillStyle = '#fff6ea';
  for (let i = 0; i < 32; i++) for (const y of [0, 144]) if ((i + (y ? 1 : 0)) % 2) g.fillRect(i * 32, y, 32, 16);
  const write = () => { g.fillStyle = '#d3202b'; g.fillRect(0, 16, 1024, 128); g.fillStyle = '#fff6ea'; g.font = '92px "Titan One",Fredoka,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ARRIVÉE', 512, 84); bt.needsUpdate = true; };
  const bt = new T.CanvasTexture(cv); bt.colorSpace = T.SRGBColorSpace; write(); document.fonts?.load('92px "Titan One"').then(write).catch(() => {});
  mesh(new T.BoxGeometry(10, 1.5, .16).translate(0, 4.2, 0), patch(new T.MeshStandardMaterial({ map: bt, roughness: 1, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: .3 })), gate);
  const ck = tex(64, (c, s) => { c.fillStyle = '#fff'; c.fillRect(0, 0, s, s); c.fillStyle = '#2b2533'; c.fillRect(0, 0, s / 2, s / 2); c.fillRect(s / 2, s / 2, s / 2, s / 2); }, 9, 1.5);
  mesh(new T.PlaneGeometry(9, 1.5).rotateX(-Math.PI / 2).translate(0, .06, 0), patch(new T.MeshStandardMaterial({ map: ck, roughness: .7 })), gate, false);
}
function crowd() { for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, d = lv.len + rnd(-4, 13), m = palPool.pop() || newPal(); m.scale.setScalar(rnd(.8, 1)); scene.add(m); pals.push({ m, a: 0, d, x: s * (edge(d, s) + rnd(1.2, 3)), s, ph: rnd(TAU), v: 0, stop: 0, wait: 0, free: true }); } }
const giantHay = new T.Group(), giantFish = new T.Group(), giant = new T.Group(), giantRoll = mesh(uvs(new T.IcosahedronGeometry(2, 10), 5, 5), M.snow, giant); giantRoll.position.y = 1.95; giant.visible = false; scene.add(giant);
{ const p = giantRoll.geometry.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + .035 * Math.sin(v.x * 4) * Math.cos(v.y * 3 + v.z * 3)); p.setXYZ(i, ...v); } giantRoll.geometry.computeVertexNormals(); for (let i = 0; i < 16; i++) { v.randomDirection().multiplyScalar(1.95); mesh(ball(rnd(.12, .28)), i % 3 ? M.rock : M.brown, giantRoll).position.copy(v); } }
const bale = mesh(DECOR.bigBale, M.vc, giantHay); bale.position.y = 1.95;
{ const m = mesh(DECOR.topFish, patch(new T.MeshBasicMaterial({ color: 0x0b4a63, transparent: true, opacity: .75, depthWrite: false, side: T.DoubleSide })), giantFish, false); m.scale.set(7, 1, 6); m.position.set(0, .03, .4); m.renderOrder = 1; mesh(DECOR.bigFin, M.vc, giantFish); }
scene.add(giantHay, giantFish);
const auraG = new T.TorusGeometry(.75, .06, 8, 36).rotateX(Math.PI / 2), aura = [mesh(auraG, patch(new T.MeshBasicMaterial({ color: 0x49b6ff })), scene, false), mesh(auraG, patch(new T.MeshBasicMaterial({ color: 0xffd23e })), scene, false)];

/* ---------- Son ---------- */
let ac, out, skate, muted = false;
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
function audio() {
  if (ac) { ac.state === 'suspended' && ac.resume().catch(() => {}); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = muted ? 0 : .8; out.connect(ac.destination);
    const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ac.noise = b;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(); skate = ac.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 3400; f.Q.value = .9; skate.gain.value = 0; s.connect(f).connect(skate).connect(out); s.start();
    beatT = ac.currentTime + .1; setInterval(music, 90);
  } catch { ac = null; }
}
function note(f, t, l, v, type = 'sine', to) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); to && o.frequency.exponentialRampToValueAtTime(to, t + l); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + l); o.connect(g).connect(out); o.start(t); o.stop(t + l + .02); }
function hiss(t, l, v, f, type = 'highpass') { if (!ac) return; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ac.noise; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + l); s.connect(q).connect(g).connect(out); s.start(t, rnd(1)); s.stop(t + l); }
const now = () => ac ? ac.currentTime : 0;
let combo = 0, comboT = 0;
const sfx = {
  pom() { note(hz(76 + [0, 2, 4, 7, 9, 12, 14, 16][Math.min(combo, 7)]), now(), .28, .16, 'triangle'); }, jump() { note(280, now(), .22, .16, 'sine', 640); hiss(now(), .15, .12, 3000); },
  spin() { for (let i = 0; i < 4; i++) note(hz(79 + i * 4), now() + i * .05, .2, .09, 'triangle'); }, land() { hiss(now(), .16, .2, 1800); }, near() { note(hz(88), now(), .15, .07); },
  hit() { note(170, now(), .3, .4, 'sine', 50); hiss(now(), .25, .35, 700, 'lowpass'); oink(); }, splash() { hiss(now(), .6, .4, 900, 'bandpass'); note(300, now(), .3, .2, 'sine', 80); oink(); },
  power() { [67, 72, 76, 79, 84, 88].forEach((n, i) => note(hz(n), now() + i * .05, .25, .13, 'triangle')); }, ding(i) { note(hz([76, 81, 88][i]), now(), .7, .2, 'triangle'); note(hz([76, 81, 88][i] + 12), now(), .5, .07); }, tap() { note(hz(79), now(), .1, .1, 'triangle'); }, buy() { [79, 84, 91].forEach((n, i) => note(hz(n), now() + i * .08, .3, .14, 'triangle')); },
  win() { [60, 64, 67, 72, 67, 72, 76, 79].forEach((n, i) => { note(hz(n + 12), now() + i * .11, .4, .15, 'triangle'); note(hz(n), now() + i * .11, .4, .1); }); },
  cluck() { for (const [f, t] of [[620, 0], [560, .13], [900, .26]]) note(f, now() + t, .1, .07, 'triangle', f * .7); }, moo() { note(170, now(), .75, .09, 'sawtooth', 120); },
  flee() { for (let i = 0; i < 4; i++) note(1500 + rnd(500), now() + i * .07, .06, .05, 'triangle', 2300); },
  hat() { [72, 76, 79, 84].forEach((n, i) => note(hz(n), now() + i * .07, .3, .14, 'triangle')); }
};
function oink() { const t = now() + .08; for (const o of [0, .17]) { note(330 - o * 300, t + o, .13, .13, 'sawtooth', 150); hiss(t + o, .1, .1, 900, 'bandpass'); } }
// petite valse de boîte à musique
const MEL = [76, 0, 79, 84, 0, 83, 81, 0, 79, 76, 0, 0, 77, 0, 81, 79, 0, 77, 76, 0, 74, 72, 0, 0, 76, 0, 79, 84, 0, 86, 88, 0, 84, 81, 0, 0, 79, 81, 79, 77, 0, 74, 72, 0, 0, 0, 0, 0];
const BAS = [48, 45, 41, 43, 41, 43, 45, 43, 48, 45, 41, 41, 43, 43, 48, 48]; let beat = 0, beatT = 0;
function music() {
  if (!ac || ac.state !== 'running') return; if (beatT < ac.currentTime) beatT = ac.currentTime + .05;
  while (beatT < ac.currentTime + .25) {
    if (state !== 'pause') { const tr = [0, 5, -2, 2, 3, -5][themeAt(dist)], n = MEL[beat % 48] && MEL[beat % 48] + tr, b = BAS[(beat / 3 | 0) % 16] + tr; if (n) { note(hz(n), beatT, .7, .07); note(hz(n + 12), beatT, .3, .025); } beat % 3 === 0 ? note(hz(b), beatT, .5, .11, 'triangle') : [b + 16, b + 19].forEach(k => note(hz(k), beatT, .22, .025, 'triangle')); if (state === 'run') hiss(beatT, .05, beat % 3 ? .02 : .045, 8000); }
    beat++; beatT += state === 'run' ? .245 - .05 * clamp(dist / 1500, 0, 1) : .3;
  }
}

/* ---------- Partie ---------- */
let state = 'menu', dist = 0, speed = 0, px = 0, vx = 0, tx = 0, py = 0, vy = 0, air = false, spin = 0, spun = 0, hatOn = true, scarfOn = true, safe = 0, bonus = 0, nPom = 0, slow = 0, time = 0, overT = 0, gr = 0, slopes = 0, wasDown = 0, half = WIDE, view = WIDE, tight = false, wx = 0, camX = 0, head = 0, shake = 0, yaw = 0, poseT = 0, magT = 0, starT = 0, goal = 0, giantGap = 14, crowdIn = false, tuto = 0, fly = null, hud = '', camK = 0, dying = '';
const speedAt = d => lv.endless ? Math.min(VMAX, V0 + d * .0042) : lerp(lv.v[0], lv.v[1], clamp(d / lv.len, 0, 1));
const score = () => Math.floor(dist) + bonus;
const show = () => { const r = state === 'run'; $('hud').hidden = !r; $('pause').hidden = !r; pad.hidden = !r; hooks.show?.(state); };
const plus = n => lv.endless ? ' +' + n : '';
function say(t) { const m = $('msg'); m.textContent = t; m.classList.remove('go'); void m.offsetWidth; m.classList.add('go'); }
function load(l) { // prépare le décor d'un niveau
  clearAll(); if (fly) { scene.remove(fly.m); fly = null; }
  lv = l; uHill.value.set(lv.hill, lv.n, lv.len);
  dist = speed = px = vx = tx = py = vy = bonus = nPom = slow = safe = shake = spin = spun = 0; combo = 0; air = false; hatOn = scarfOn = true; drawLives(); lastP = null; hatAt = 0; trail.length = 0; dying = ''; wx = camX = 0;
  magT = starT = powI = 0; giantGap = 16; crowdIn = false; tuto = 0; letGo(); half = view = WIDE; tight = false; slopes = wasDown = 0; gr = 0; layBanks(); gate.visible = !lv.endless;
}
function start(l = ENDLESS) {
  audio(); load(l); goal = lv.endless ? 0 : Math.max(1, Math.round(countPoms() * .55)); dice = lv.endless ? Math.random : seeded(lv.seed); nextD = 24; lastP = null;
  speed = 4; state = 'run'; hud = ''; $('msg').textContent = ''; $('hud').classList.toggle('endless', !!lv.endless); show(); spawn(); if (lv.giant) say(lv.w === 1 ? 'Vite, la botte de foin !' : lv.w === 3 ? 'Vite, le gros poisson !' : 'Vite, la boule géante !');
}
function home(w) { load({ ...ENDLESS, fixed: true, w }); state = 'menu'; camK = 0; yaw = -.35; show(); }
function win() {
  state = 'win'; overT = 0; spun = 0; spin = 0; letGo(); sfx.win(); navigator.vibrate?.(40); show();
}
const confetti = [0xffd23e, 0xd41822, 0x49b6ff, 0x6fcf6a, 0xff7ad0].map(c => new T.Color(c));
function jump() {
  if (state !== 'run') return;
  if (!air) { vy = JUMP; air = true; spin = 0; spun = 0; sfx.jump(); spray(8, wx, .1, .2, 1.5); }
  else if (!spun) { spun = 1; vy = Math.max(vy, 0) + 3.4; sfx.spin(); }
}
function land() { air = false; py = vy = 0; sfx.land(); spray(10, wx, .05, 0, 1.6); if (spun) { bonus += 25; if (!lv.endless) nPom += 2; say(pick(['Pirouette !', 'Quelle grâce !', 'Triple jambon !']) + (lv.endless ? ' +25' : ' +2 pompons')); } spun = 0; spin = 0; }
const drawLives = () => { $('lhat').classList.toggle('off', !hatOn); $('lscarf').classList.toggle('off', !scarfOn); $('lives').setAttribute('aria-label', 'Protections restantes : ' + (hatOn + scarfOn)); };
function hit(e) {
  if (starT > 0) { e.off = true; if (e.t !== 'hole' && e.t !== 'log' && !e.soft) { e.kick = { x: (e.x >= px ? 1 : -1) * 7, y: 7 }; bonus += 10; sfx.near(); spray(16, wx, .6, -.5, 3, .09, colG); } return; }
  if (safe > 0) return; shake = calm ? 0 : .5; e.t === 'hole' ? sfx.splash() : sfx.hit(); spray(26, wx, .4, -.2, 3.2, .1);
  if (e.t !== 'hole' && e.t !== 'log' && !e.soft) e.kick = { x: (e.x >= px ? 1 : -1) * 5, y: 6 };
  if (hatOn || scarfOn) { // le bonnet encaisse le premier choc, l'écharpe le deuxième
    const hat = hatOn, m = hat ? looseHat : looseScarf; hatAt = dist + 15;
    if (hat) hatOn = false; else scarfOn = false; drawLives(); safe = 2; slow = 1; say(hat ? 'Oh non, le bonnet !' : "Oh non, l'écharpe !"); navigator.vibrate?.(60);
    if (fly) scene.remove(fly.m); m.position.set(wx, py + (hat ? 1.6 : 1), 0); m.rotation.set(0, 0, 0); scene.add(m); fly = { m, v: new V3(rnd(-2, 2), 6, 5), l: 1.6 };
  } else {
    state = 'fall'; dying = e.t; overT = 0; vy = 4; air = true; navigator.vibrate?.([80, 40, 120]);
    show();
  }
}
function finish() { state = 'over'; hooks.lose?.({ lv, score: score(), dist: Math.floor(dist), pct: clamp(Math.round(dist / lv.len * 100), 0, 99), poms: nPom, why: NAMES[dying], hole: dying === 'hole' }); show(); }

/* ---------- Commandes ---------- */
// En bas : gauche, saut, droite. Toucher le reste de l'écran fait aussi sauter.
const keys = {}, holds = new Map(), pad = $('pad'), btns = [$('left'), $('right')];
let steer = 0, jumpId = null;
const hopUp = () => { jumpId = null; $('hop').classList.remove('on'); };
const padDir = () => { let d = 0; for (const v of holds.values()) d = v; return d; };   // le dernier doigt posé l'emporte
const drawPad = () => { const d = padDir(); btns[0].classList.toggle('on', d < 0); btns[1].classList.toggle('on', d > 0); };
const aim = e => { const b = pad.getBoundingClientRect(), v = e.clientX < b.left + b.width / 2 ? -1 : 1; if (holds.get(e.pointerId) !== v) { holds.delete(e.pointerId); holds.set(e.pointerId, v); drawPad(); } };
const letGo = () => { holds.clear(); for (const k in keys) keys[k] = false; steer = 0; hopUp(); drawPad(); };
pad.addEventListener('pointerdown', e => { e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch {}
  const b = pad.getBoundingClientRect(), f = (e.clientX - b.left) / b.width;
  if (f > .355 && f < .645) { jumpId = e.pointerId; $('hop').classList.add('on'); jump(); } else aim(e);
});
pad.addEventListener('pointermove', e => { if (holds.has(e.pointerId)) aim(e); });   // le pouce peut glisser d'un bouton à l'autre
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, e => { holds.delete(e.pointerId); if (e.pointerId === jumpId) hopUp(); drawPad(); });
canvas.addEventListener('pointerdown', e => { e.preventDefault(); jump(); });
document.addEventListener('touchmove', e => { if (!e.target.closest?.('.scroll')) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  const k = e.key; keys[k] = true; if (k.startsWith('Arrow')) e.preventDefault(); if (e.repeat) return;
  if (state === 'run' && (k === ' ' || k === 'ArrowUp')) { e.preventDefault(); jump(); } else if (k === 'Escape' || k === 'p') state === 'run' ? pause() : state === 'pause' && resume();
});
addEventListener('keyup', e => { keys[e.key] = false; });
addEventListener('blur', letGo);
function pause() { if (state === 'run') { state = 'pause'; letGo(); if (skate) skate.gain.value = 0; show(); } }
function resume() { audio(); state = 'run'; tx = px; show(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); ac?.suspend().catch(() => {}); } else ac?.resume().catch(() => {}); });
$('resume').onclick = e => { e.currentTarget.blur(); resume(); }; $('pause').onclick = e => { e.currentTarget.blur(); pause(); };
const drawMute = () => { $('wav').style.display = muted ? 'none' : ''; $('mute').setAttribute('aria-label', muted ? 'Activer le son' : 'Couper le son'); };
$('mute').onclick = e => { e.currentTarget.blur(); audio(); muted = !muted; hooks.mute?.(muted); if (out) out.gain.value = muted ? 0 : .8; drawMute(); }; drawMute();

/* ---------- Boucle ---------- */
function step(dt) {
  time += dt; const run = state === 'run', fall = state === 'fall';
  if (run) {
    slow = Math.max(0, slow - dt * .7); speed += (speedAt(dist) * (1 - slow * .45) * (1 - clamp(grade(dist), -.44, .44) * .8) * (starT > 0 ? 1.3 : 1) - speed) * Math.min(1, dt * 1.8); safe = Math.max(0, safe - dt);
    half = halfAt(dist); const dir = padDir() || (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.q || keys.a ? 1 : 0);
    steer += (dir * TURN - steer) * Math.min(1, dt * (dir ? 12 : 20)); tx = clamp(tx + steer * dt, -half, half);   // appui bref : petit écart ; appui long : grand virage
    comboT -= dt; if (comboT < 0) combo = 0;
      magT = Math.max(0, magT - dt); if (starT > 0) { starT -= dt; if (starT <= 0) { starT = 0; safe = Math.max(safe, 1.2); } if (rand() < .5) spray(1, wx, .5, .3, 1.8, .07, colG); }
    if (!lv.endless) {
      if (dist > lv.len - 78 && !crowdIn) { crowdIn = true; crowd(); }
      if (dist >= lv.len) win();
      if (lv.tuto) { // aide du premier niveau : les boutons utiles clignotent
        const o = ents.find(e => (e.t === 'log' || e.t === 'hole') && e.d - dist > 0 && e.d - dist < speed * 1.1 + 2 && Math.abs(e.x - px) < e.w);
        if (tuto === 0 && dist > 5) { tuto = 1; say('Tourne avec les flèches'); btns.forEach(b => b.classList.add('hint')); } if (tuto === 1 && dist > 32) { tuto = 2; btns.forEach(b => b.classList.remove('hint')); }
        $('hop').classList.toggle('hint', !!o && !air); if (o && !o.told) { o.told = true; say('Saute !'); }
      }
    }
  } else speed *= Math.exp(-dt * (state === 'win' ? 1.15 : fall ? 1.8 : 4));
  if (state === 'win') { const o = overT; overT += dt; if (rand() < .6 && overT < 2.6) spray(2, wx + rnd(-2, 2), rnd(2, 4), rnd(-3, 1), 2.2, .1, pick(confetti)); if (o < 1.7 && overT >= 1.7) hooks.win?.({ lv, poms: nPom, goal, clothes: hatOn && scarfOn }); }
  if (lv.giant) { const to = run ? 8.4 + (hatOn + scarfOn) * 1.4 : 24; giantGap += (to - giantGap) * Math.min(1, dt * (run ? 1.6 : 1.1)); }
  dist += speed / stretch(dist) * dt;
  // ressort amorti : on glisse un peu avant de se stabiliser
  if (run && !air) { // la glace déporte vers l'extérieur du virage ; frotter la neige ralentit
    const k = -bend(dist) * speed * speed * DRIFT * dt; tx = clamp(tx + k, -half, half);
    if (Math.abs(px) > half - .06) { slow = Math.max(slow, .5); if (Math.random() < .5) spray(1, wx + Math.sign(px) * .35, .2, .1, 2, .09); }
  }
  if (run) { vx += ((tx - px) * 130 - vx * 19) * dt; px = clamp(px + vx * dt, -half - .1, half + .1); }
  wx = riverX(dist, px); head = Math.atan(slope(dist));
  if (air) { vy -= GRAV * dt; py += vy * dt; if (spun && run) spin = Math.min(TAU * 2, spin + dt * 17); if (py <= 0) { if (run) land(); else { py = 0; if (vy < -2.5) { vy *= -.35; spray(8, wx, .05, 0, 1.5); } else { air = false; vy = 0; } } } }
  if (fall) { overT += dt; if (overT > 1.7) finish(); }
  if (run) { spawn(); gift(); }
  if (run) { const t = halfAt(dist + 13) < TIGHT + .5; if (t && !tight) say('Ça se resserre !'); tight = t;
    const g = grade(dist + 5), dn = g < -.16 ? -1 : g > .16 ? 1 : 0; if (dn !== wasDown) { wasDown = dn; if (dn && slopes++ < 6) say(dn < 0 ? 'Descente !' : 'Ça grimpe !'); } }
  let onRamp = false;
  for (const e of ents) {
    if ((e.t === 'skater' || e.t === 'hen') && !e.kick) { if (run && !e.told && (e.soft && e.d - dist < 17)) { e.told = true; e.t === 'hen' ? sfx.cluck() : e.side && sfx.moo(); } const o = e.x; e.x = Math.sin(time * e.sp + e.ph) * e.amp; e.dir = Math.sign(e.x - o); }
    if (e.t === 'ball' && !e.kick) { // lente au départ, elle accélère sous la poussée puis roule seule
      const gap = e.d - dist; if (gap < 46) e.go += dt;
      if (e.go > 0 && !e.free && (e.go > clamp(18 / speed, 1.3, 2.3) || gap < 14)) { e.free = true; if (run) sfx.flee(); }
      if (e.go > 0) e.v = Math.min(5.5, e.v + (e.free ? 1.8 : 1.4) * dt);
      e.d -= e.v * dt; if (e.free) e.x += e.vx * dt; const h = halfAt(e.d) - .5; if (Math.abs(e.x) > h) { e.x = clamp(e.x, -h, h); e.vx *= -1; }
    }
    if (e.kick) { e.kick.y -= 18 * dt; e.x += e.kick.x * dt; e.y = Math.max(-3, e.y + e.kick.y * dt); e.d += speed * dt * .7 + 3 * dt; e.m.rotation.z -= e.kick.x * dt; }
    if (magT > 0 && e.t === 'pom' && run) { const g = e.d - dist; if (g < 13 && g > -1.5) { const k = Math.min(1, dt * 7); e.x += (px - e.x) * k; e.y += (py + .75 - e.y) * k; e.d -= 7 * dt; } }
    if (run && isLife(e) && !e.told && e.d - dist < 30) { e.told = true; say(e.t === 'hat' ? 'Attrape le bonnet !' : "Attrape l'écharpe !"); }
    if (Math.abs(e.d - dist) > 9) continue;
    // position du cochon dans le repère de l'objet, orienté comme la rivière
    const sl = slope(e.d), k = Math.hypot(1, sl), ox = wx - riverX(e.d, e.x), oz = dist - e.d, z = (ox * sl + oz) / k, dz = Math.abs(z), dx = Math.abs(ox - oz * sl) / k;
    if (run && !e.off && !e.kick) {
      if (e.t === 'pom' || isItem(e)) { if (dz < .75 && dx < (e.t === 'pom' ? .72 : 1.25) && Math.abs(e.y - (py + .75)) < 1.05) { e.off = true; if (e.t === 'pom') { nPom++; bonus += 5; combo++; comboT = .8; sfx.pom(); spray(5, riverX(e.d, e.x), e.y, z, 1.6, .05, true); if (nPom === goal) { say('Bravo, assez de pompons !'); sfx.hat(); } } else if (!isLife(e)) { sfx.power(); if (e.t === 'mag') { magT = 8; say('Aimant à pompons !'); } else { starT = 6; say('Super cochon !'); } spray(18, wx, 1.2, 0, 2.6, .08, colG); } else {
        const hat = e.t === 'hat', worn = hat ? hatOn : scarfOn; sfx.hat(); hatAt = dist + 90;
        if (worn) { bonus += 25; say('Déjà au chaud !' + plus(25)); } else { hat ? hatOn = true : scarfOn = true; drawLives(); say(hat ? 'Bonnet retrouvé !' : 'Écharpe retrouvée !'); }
        spray(14, wx, 1.6, 0, 2, .06, true); } } }
      else if (e.t === 'ramp') { if (dz < e.l && dx < e.w + .1 && py < .7) { onRamp = true; py = Math.max(py, .85 * Math.pow(clamp((1.3 - z * -1) / 2.6, 0, 1), 2)); if (z > .7) { e.off = true; vy = RAMP; air = true; spin = spun = 0; sfx.jump(); say('Youhou !'); spray(14, wx, .8, .3, 2.4); } } }
      else if (dz < e.l + .2 && dx < (e.w + (e.t === 'hole' ? -.1 : .27)) && py < e.h) { hit(e); if (safe > 0) e.off = true; }
      else if (z > .8 && !e.near) { e.near = true; if (e.t !== 'hole' && e.t !== 'log' && dx < e.w + .62 && safe <= 0) { bonus += 10; sfx.near(); say('Ouf !' + plus(10)); } }
    }
  }
  ents = ents.filter(e => { if (e.d < dist - 17 || (e.off && (e.t === 'pom' || isItem(e)))) { drop(e); return false; } return true; });
  if (run && !air && py > 0 && !onRamp) { air = true; vy = 0; spin = spun = 0; } // sorti du tremplin par le côté
  movePals(dt);
  // poudreuse
  if (run && !air && grade(dist) < -.18 && Math.random() < .55) { const q = side(); spray(1, wx + q * .25, .06, .3, 2.2, .075); }   // gerbes de neige dans la descente
  if (run && !air) { if (Math.abs(vx) > 2.5 && Math.random() < .7) spray(1, wx, .06, .15, 1.5, .06); if (!trail.length || dist - trail[0].d > .28) { trail.unshift({ d: dist, x: wx }); if (trail.length > TR) trail.pop(); } } else if (air && trail[0] && !trail[0].gap) trail.unshift({ d: dist, x: wx, gap: 1 });
  if (trail.length > TR) trail.length = TR;
  for (const q of puffs) if (q.l > 0) { q.l -= dt * 1.7; q.v.y -= 7 * dt; q.p.addScaledVector(q.v, dt); q.p.z += speed * dt * .8; if (q.p.y < .02) { q.p.y = .02; q.v.y = 0; } }
  if (fly) { const m = fly.m; fly.v.y -= 10 * dt; m.position.addScaledVector(fly.v, dt); m.rotation.x += dt * 7; m.rotation.z += dt * 4; fly.l -= dt; if (fly.l < 0) { scene.remove(m); fly = null; } }
  shake = Math.max(0, shake - dt * 1.3);
  const f = flakes.geometry.attributes.position; for (let i = 0; i < f.count; i++) { let y = f.getY(i) - dt * 1.1, z = f.getZ(i) + speed * dt * .8; if (y < 0) y += 10; if (z > 7) z -= 37; f.setXYZ(i, f.getX(i) + Math.sin(time + i) * dt * .3, y, z); } f.needsUpdate = true;
}
function draw(dt) {
  const run = state === 'run' || state === 'pause', fall = state === 'fall' || state === 'over', menu = state === 'menu', won = state === 'win';
  uBend.value.set(0, .0011 * (1 - camK));
  uDist.value = dist; setSky(dist);
  iceMap.offset.y = (dist / (170 / 14)) % 1;
  for (const c of chunks) { while (c.d0 + CH < dist - 24) dress(c, c.d0 + CH * NCH); c.g.position.z = dist - c.d0; }
  for (const e of ents) {
    e.m.position.set(riverX(e.d, e.x), e.y, dist - e.d); const turn = -Math.atan(slope(e.d)); if (!e.kick) e.m.rotation.y = e.t === 'scarf' || e.t === 'mag' || e.t === 'star' ? 0 : turn;
    if (e.t === 'pom') { e.m.position.y += .06 * Math.sin(time * 5 + e.d); e.m.rotation.y = time * 2; } else if (isItem(e)) { const u = e.m.userData; u.it.position.y = .35 + .12 * Math.sin(time * 4); u.it.rotation.y = e.t === 'hat' || e.t === 'star' ? time * 2 : .24 + .4 * Math.sin(time * 2.2); u.ring.scale.setScalar(1 + .14 * Math.sin(time * 6)); }
    else if (e.t === 'ball') e.m.userData.roll.rotation.x = -e.d * 1.4;
    else if (e.t === 'hen') { const q = Math.floor(time * 12) / 12; e.m.rotation.y = turn + (e.dir || 1) * 1.45; e.m.userData.q.forEach((m, i) => { m.position.y = Math.abs(Math.sin(q * 9 + i * 1.3)) * .12; m.rotation.z = Math.sin(q * 9 + i) * .1; }); }
    else if (e.fish) { const a = (time * .42 + e.ph / TAU) % 1 * 2.4; e.fish.visible = a < 1; e.fish.position.set((a - .5) * 1.1, Math.sin(a * Math.PI) * 1.7 - .1, 0); e.fish.rotation.set(0, Math.PI / 2, 0); e.fish.rotateX((a - .5) * 2.4); }
    else if (e.t === 'skater' && !e.kick) { const q = Math.floor(time * 12) / 12, w = Math.sin(q * 7 + e.ph); e.m.userData.legs[0].rotation.set(w * .5, 0, -.1); e.m.userData.legs[1].rotation.set(-w * .5, 0, .1); e.m.rotation.y = turn + (e.dir || 0) * (e.side || .6); e.m.rotation.z = -.09 * (e.dir || 0) + w * .04; }
  }
  drawPals();
  // cochon : pose à 12 images/seconde, comme en stop-motion
  poseT += dt; if (poseT > 1 / 12) { poseT %= 1 / 12; pig.pose(menu || won ? 'menu' : fall ? 'fall' : spun ? 'spin' : air ? 'air' : grade(dist) < -.14 ? 'down' : grade(dist) > .14 ? 'up' : 'skate', time * (run ? 1.15 : 1), clamp(vx * .055, -.4, .4)); uBoil.value.set(rnd(.02), rnd(.02)); }
  const want = menu ? -.35 : fall || won ? .3 : Math.PI - head; yaw += (want - yaw) * Math.min(1, dt * (fall ? 6 : 5));
  pig.root.position.set(wx, py, 0); pig.root.rotation.y = yaw + (run ? -clamp(vx * .09, -.7, .7) : 0) + spin + (state === 'fall' ? (1 - smooth(0, 1.5, overT)) * 9 : 0) + (won ? (1 - smooth(0, 1.5, overT)) * TAU * 2 : 0); pig.hat.visible = hatOn; pig.scarf.visible = scarfOn;
  pig.root.visible = !(safe > 0 && state === 'run' && Math.floor(time * 12) % 3 === 0);
  gate.position.set(0, 0, dist - lv.len); gate.visible = !lv.endless && dist > lv.len - 90 && !(won && dist - lv.len > 5);
  const chase = !!lv.giant && giantGap < 20 && !menu; [giant, giantHay, giantFish].forEach((m, i) => { m.visible = chase && i === (lv.w === 1 ? 1 : lv.w === 3 ? 2 : 0); });
  if (chase) { const x = lerp(mid(dist - giantGap), wx, .35), g = lv.w === 1 ? giantHay : lv.w === 3 ? giantFish : giant; g.position.set(x, 0, giantGap); g.rotation.y = lv.w === 3 ? .12 * Math.sin(time * 5) - head * .6 : 0; giantRoll.rotation.x = bale.rotation.x = -dist / 1.95 - giantGap * .2; if (run && rand() < .4) spray(1, x + rnd(-1.5, 1.5), .2, giantGap - 1.6, 2.4, .13, lv.w === 1 ? colG : undefined); }
  liven(); swim(state === 'pause' ? 0 : dt);
  aura.forEach((m, i) => { const t = i ? starT : magT; m.visible = run && t > 0 && (t > 1.5 || Math.floor(time * 8) % 2 === 0); m.position.set(wx, py + .15 + i * .5, 0); m.scale.setScalar(1 + .12 * Math.sin(time * 9 + i)); });
  // traces
  const a = trailGeo.attributes.position; for (let i = 0; i < TR; i++) { const q = trail[Math.min(i, trail.length - 1)] || { d: dist, x: wx }, z = dist - q.d, w = q.gap || trail[i - 1]?.gap ? 0 : .018; [[-.17 - w], [-.17 + w], [.17 - w], [.17 + w]].forEach(([o], k) => a.setXYZ(i * 4 + k, q.x + o, .025, z)); } a.needsUpdate = true;
  puffs.forEach((q, i) => { PO.position.copy(q.p); PO.scale.setScalar(q.l > 0 ? q.s * Math.min(1, q.l * 2) : 0); PO.updateMatrix(); puff.setMatrixAt(i, PO.matrix); }); puff.instanceMatrix.needsUpdate = true;
  // caméra : proche au menu, derrière le cochon en course
  // et vue plongeante de 3/4 arrière, qui regarde en avant dans la rivière
  camK += ((run ? 1 : 0) - camK) * Math.min(1, dt * 2.6); const k = camK * camK * (3 - 2 * camK), s = shake * shake * 1.5;
  view += (halfAt(dist + 6) - view) * Math.min(1, dt * 2);   // la caméra recule quand la rivière s'élargit
  gr += (grade(dist + 8) - gr) * Math.min(1, dt * 3); const gy = hill(dist);   // la caméra s'incline avec la pente
  const yw = .24, pt = .6 - gr * (gr > 0 ? .34 : .3), D = lerp(35, 40, smooth(TIGHT, WIDE, view)), ah = 3.6, sy = Math.sin(yw), cy = Math.cos(yw);
  // cadre à la fois le cochon et la rivière devant lui, le cochon ne quittant jamais l'image
  let a0 = wx * cy, a1 = a0; for (const d of [7, 14, 20]) { const u = mid(dist + d) * cy + d * sy; a0 = Math.min(a0, u); a1 = Math.max(a1, u); }
  const u0 = wx * cy, aim = (clamp((a0 + a1) / 2, u0 - 3, u0 + 3) - ah * sy) / cy;
  camX += (aim - camX) * Math.min(1, dt * 5); const lim = 3.8 / cy, c0 = wx - ah * sy / cy; if (run) camX = clamp(camX, c0 - lim, c0 + lim);
  const lo = menu ? [0, 1.55, 5.1, 0, menuLook, 0, 62] : [wx + 1.4, gy + 5.6, 8.6, wx, gy + 1.6, 0, 48];
  const hi = [camX + Math.sin(yw) * Math.cos(pt) * D, gy + Math.sin(pt) * D, -ah + Math.cos(yw) * Math.cos(pt) * D, camX, gy + gr * ah, -ah, 34], q = lo.map((v, i) => lerp(v, hi[i], k));
  cam.position.set(q[0] + rnd(-s, s), q[1] + rnd(-s, s), q[2]); cam.lookAt(q[3], q[4], q[5]); if (Math.abs(cam.fov - q[6]) > .01) { cam.fov = q[6]; cam.updateProjectionMatrix(); }
  scene.fog.near = lerp(45, 60, k); scene.fog.far = lerp(125, 150, k);
  sun.target.position.set(camX, 0, -15); sun.position.set(camX - 30, 25, -1); flakes.position.set(camX, gy, k * -4);
  if (state === 'run') {
    const h = score() + '|' + nPom; if (h !== hud) { hud = h; $('score').textContent = score(); $('pomn').textContent = lv.endless ? nPom : nPom + ' / ' + goal; $('pom').classList.toggle('ok', goal > 0 && nPom >= goal); $('bar').style.setProperty('--k', clamp(dist / lv.len, 0, 1)); }
    $('pmag').hidden = !magT; $('pstar').hidden = !starT; $('pmag').style.setProperty('--k', magT / 8); $('pstar').style.setProperty('--k', starT / 6);
  }
  if (skate) skate.gain.value = state === 'run' && !air ? .018 + Math.abs(vx) * .012 : 0;
  renderer.render(scene, cam);
}
let menuLook = 1, last = 0, slowN = 0, nF = 0;
function frame(t) {
  requestAnimationFrame(frame); let dt = (t - last) / 1000; last = t; if (!(dt > 0)) dt = .016;
  if (nF++ > 40 && dt < .25) { slowN = dt > .024 ? slowN + 1 : Math.max(0, slowN - .5); if (slowN > 50 && ratio > 1) { ratio = Math.max(1, ratio - .35); slowN = 0; resize(); } } // allège l'image si le téléphone peine
  dt = Math.min(dt, .1); if (state !== 'pause') { const n = Math.ceil(dt / .02); for (let i = 0; i < n; i++) step(dt / n); } draw(dt);
}
layBanks(); wear(HATS[0], SCARVES[0]);
yaw = -.35; pig.pose('menu', 0, 0); sizeObs.observe($('game')); resize(); $('load').hidden = true; $('tools').hidden = false; requestAnimationFrame(frame);
window.Jeu = { hooks, start, home, wear, sfx, audio, setMuted(m) { muted = m; drawMute(); }, look(y) { menuLook = y; }, again: () => start(lv), get lv() { return lv; } };

// accès réservé aux essais automatiques (index.html#test)
if (location.hash === '#test') window.jeu = { get s() { return { magT, starT, goal, len: lv.len, state, half, wx, dist, px, py, air, spun, hatOn, scarfOn, nPom, off: new V3(wx, .9 + hill(dist), 0).project(cam).x, score: score(), speed, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, pals: pals.map(p => [p.free, !!p.home, +(p.d - dist).toFixed(1), +p.x.toFixed(1)]), ents: ents.filter(e => !e.off).map(e => ({ t: e.t, x: e.x, z: e.d - dist, w: e.w, l: e.l, h: e.h, fx: e.t === 'skater' || e.t === 'hen' ? Math.sin((time + Math.max(0, e.d - dist) / speed) * e.sp + e.ph) * e.amp : e.x })) }; }, start, home, load, jump, step, count(l) { load(l); return countPoms(); }, draw, go(x) { tx = x; }, hurt() { safe = 0; hit({ t: 'rock', x: px + 1 }); }, item(t, x = px, a = 4) { put(t, x, dist + a, { y: t === 'ball' ? 0 : .55, vx: .3 }); }, warp(d) { clearAll(); dist = d; nextD = d + 14; powI = 9; chunks.forEach((c, i) => dress(c, d + i * CH - 26)); trail.length = 0; spawn(); }, god() { safe = 1e9; } };
}
