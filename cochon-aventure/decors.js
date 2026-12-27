/* Cochon givré, l'aventure : les décors propres à chaque monde (bâtiments, animaux, plantes, obstacles déguisés).
   Appelé par jeu.js, qui fournit ses outils de modelage. Mondes : 0 rivière, 1 village, 2 bois, 3 lac, 4 montagne, 5 nuit. */
window.Decors = ({ T, M, C, patch, felt, merge, mesh, uvs, lathe, tube, ball, starG, goldS, treeParts, firKinds, rnd, pick, TAU }) => {
const lo = (r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => new T.SphereGeometry(r, 11, 8).scale(sx, sy, sz).translate(x, y, z);
const box = (w, h, d, x = 0, y = 0, z = 0) => new T.BoxGeometry(w, h, d).translate(x, y, z);
const cyl = (a, b, h, x = 0, y = 0, z = 0, n = 12) => new T.CylinderGeometry(a, b, h, n).translate(x, y, z);
const prism = (w, h, d, y) => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, y, -d / 2); };
const both = f => [-1, 1].flatMap(f);
const WHITE = 0xfff8ee, DARK = 0x140c0a, WOOD = 0x8a5230, STRAW = 0xe9b949;

/* ---------- Animaux (tournés vers +z) ---------- */
const cowBody = spot => merge([[lo(.5, 0, 1, 0, .86, .82, 1.5), WHITE], [lo(.3, .27, 1.14, .22, .62, .72, 1), spot], [lo(.32, -.24, 1.12, -.34, .68, .8, 1.1), spot], [lo(.24, .08, 1.3, -.1, 1, .5, 1.1), spot],
  [lo(.29, 0, 1.42, .82, .95, 1, .95), WHITE], [lo(.2, -.13, 1.52, .84, .85, .9, .95), spot], [lo(.23, 0, 1.28, 1.04, 1.05, .72, .75), 0xf0a0a6], [lo(.15, 0, .72, -.3, 1.1, .7, 1), 0xf0a0a6],
  ...both(s => [[lo(.13, s * .33, 1.5, .76, 1.4, .55, .6), spot], [tube([[s * .13, 1.65, .8], [s * .24, 1.76, .8], [s * .22, 1.9, .82]], .042, 5, 6), 0xf0ddb8], [lo(.05, s * .125, 1.48, 1.06), DARK], [lo(.017, s * .125 - .015, 1.5, 1.105), 0xffffff], [lo(.03, s * .08, 1.3, 1.205), 0x9c4a55]]),
  [tube([[0, 1.18, -.7], [0, 1.02, -.9], [.05, .7, -.92]], .03, 6, 5), WHITE], [lo(.08, .05, .64, -.92), spot], [cyl(.045, .09, .13, 0, .98, .92), 0xffc52e], [uvs(new T.TorusGeometry(.24, .035, 6, 16).rotateX(1.1), 2, 1).translate(0, 1.16, .74), 0xd41822]]);
const legG = merge([[cyl(.09, .1, .5, 0, -.25, 0, 8), WHITE], [cyl(.105, .11, .13, 0, -.52, 0, 8), 0x3a2a20]]);
const FEET = [[.24, .42], [-.24, -.42], [-.24, .42], [.24, -.42]];
const cowG = merge([[cowBody(0x3a2a26), 0], ...FEET.map(([x, z]) => [legG.clone().translate(x, .6, z), 0])].map(([g]) => [g, 0]), true);
const henG = (body, tail) => merge([[lo(.25, 0, .42, 0, .9, .85, 1.15), body], [lo(.14, 0, .68, .2, .95, 1.25, .95), body], ...[0, 1, 2].map(i => [lo(.12, 0, .56 + i * .08, -.27 - i * .04, .35, 1.1, .7), tail]), ...both(s => [[lo(.16, s * .2, .45, -.02, .35, .7, 1.1), tail], [lo(.025, s * .1, .73, .3), DARK], [cyl(.018, .018, .22, s * .09, .11, .02, 5), 0xf0a02c], [box(.1, .02, .14, s * .09, .015, .06), 0xf0a02c]]),
  [new T.ConeGeometry(.05, .13, 6).rotateX(Math.PI / 2).translate(0, .68, .38), 0xf0a02c], [lo(.05, 0, .58, .33, .7, 1.2, .7), 0xd41822], ...[0, 1, 2].map(i => [lo(.045, 0, .86 - i * .015, .26 - i * .07), 0xd41822])]);
const hens = [henG(WHITE, 0xe8dccb), henG(0xb5622e, 0x7a3a1c)];
const chickG = merge([[lo(.12, 0, .16, 0), 0xffd23e], [lo(.09, 0, .3, .05), 0xffd23e], [new T.ConeGeometry(.025, .06, 5).rotateX(Math.PI / 2).translate(0, .3, .16), 0xf08a2c], ...both(s => [[lo(.016, s * .045, .33, .125), DARK]])]);
const penguinG = scarf => merge([[lathe([[0, .05], [.24, .07], [.31, .3], [.27, .62], [.21, .84], [.12, 1], [0, 1.03]], 16, 2, 1, 12), 0x27314a], [lo(.25, 0, .42, .1, .92, 1.35, .95), WHITE], [lo(.13, 0, .8, .11, 1.2, .85, .85), WHITE],
  [new T.ConeGeometry(.06, .16, 7).rotateX(Math.PI / 2).translate(0, .78, .28), 0xf59331], ...both(s => [[lo(.028, s * .085, .85, .215), DARK], [lo(.2, s * .32, .5, 0, .28, 1.15, .6).rotateZ(s * .12), 0x27314a], [lo(.1, s * .12, .04, .13, 1, .4, 1.5), 0xf59331]]), [uvs(new T.TorusGeometry(.215, .05, 7, 18).rotateX(Math.PI / 2), 3, 1).translate(0, .68, .02), scarf]]);
const penguins = [penguinG(0xd41822), penguinG(0xffc52e)];

/* ---------- Bâtiments et objets ---------- */
function house(w, h, l, wall, o = {}) {
  const top = h + w * .5, p = [[box(w, h, l, 0, h / 2, 0), wall], [prism(w, w * .5, l, h), wall]], a = Math.atan2(w * .5, w / 2), len = Math.hypot(w / 2, w * .5) + .35;
  for (const s of [-1, 1]) { const slab = (t, c, up, k) => p.push([box(len * k, t, l + .5 * k, 0, up, 0).rotateZ(-s * a).translate(s * (w / 4 + .06), h + w * .25 - .05, 0), c]); slab(.12, o.roof || 0x7a3a26, .06, 1); slab(.2, C.snow, .2, .97); }
  const z = l / 2 + .03, win = (x, y, q = .5) => p.push([box(q + .14, q + .14, .05, x, y, z), WHITE], [box(q, q, .07, x, y, z), o.night ? 0xffd98a : 0xffe3a0], [box(.05, q, .09, x, y, z), WHITE], [box(q, .05, .09, x, y, z), WHITE]);
  if (o.barn) { p.push([box(1.5, 1.6, .06, 0, .8, z), WHITE], [box(1.32, 1.5, .08, 0, .77, z), 0x9c1c1c]); for (const s of [-1, 1]) p.push([box(.11, 1.95, .1, 0, 0, 0).rotateZ(s * .72).translate(0, .78, z), WHITE]); win(0, h + .35, .55); for (const s of [-1, 1]) p.push([box(.14, h, .08, s * (w / 2 - .05), h / 2, z), WHITE]); }
  else { p.push([box(.7, 1.25, .08, 0, .62, z), o.door || 0x2a78c8], [lo(.05, .22, .62, z + .06), 0xffc52e]); win(-w * .33, h * .62); win(w * .33, h * .62); win(0, h + .22, .4); p.push([box(.42, 1, .42, w * .27, top - .1, -l * .2), 0xa9543a], [box(.52, .16, .52, w * .27, top + .45, -l * .2), C.snow]); }
  return merge(p);
}
const mill = () => merge([[cyl(.95, 1.35, 3.4, 0, 1.7, 0, 10), 0xf3e6d2], [new T.ConeGeometry(1.2, 1.1, 10).translate(0, 3.95, 0), 0xb4452c], [lathe([[1.0, 4], [.7, 4.35], [.3, 4.75], [0, 4.85]], 10, 2, 1, 6).translate(0, -.12, 0), C.snow], [box(.7, 1.2, .1, 0, .6, 1.28), 0x2a78c8]]);
const sails = merge([[lo(.17), 0x5a3420], ...[0, 1, 2, 3].flatMap(i => [[box(.1, 2.1, .07, 0, 1.05, 0).rotateZ(i * Math.PI / 2), 0x8a5230], [box(.5, 1.45, .04, .28, 1.3, 0).rotateZ(i * Math.PI / 2), WHITE]])]);
const balePart = (r, l) => [[uvs(new T.CylinderGeometry(r, r, l, 22, 1).rotateZ(Math.PI / 2), 5, 3), STRAW], ...both(s => [[new T.TorusGeometry(r * .68, r * .05, 5, 20).rotateY(Math.PI / 2).translate(s * l / 2, 0, 0), 0xb98426], [new T.TorusGeometry(r * .36, r * .05, 5, 16).rotateY(Math.PI / 2).translate(s * l / 2, 0, 0), 0xb98426], [new T.TorusGeometry(r * 1.005, r * .035, 5, 24).rotateY(Math.PI / 2).translate(s * l * .25, 0, 0), 0xb98426]])];
const hayG = merge([...balePart(.75, 1.15).map(([g, c]) => [g.translate(0, .72, 0), c]), [lo(.5, 0, 1.36, 0, 1.05, .3, .9), C.snow]]);
const fenceG = merge([[box(.1, .1, 3.1, 0, .42, 0), WOOD], [box(.1, .1, 3.1, 0, .75, 0), WOOD], [box(.16, 1, .16, 0, .45, -1.05), 0x6d3f24], [box(.16, 1, .16, 0, .45, 1.05), 0x6d3f24], [lo(.13, 0, .97, 1.05, 1, .6, 1), C.snow], [lo(.13, 0, .97, -1.05, 1, .6, 1), C.snow]]);
const scarecrow = merge([[cyl(.06, .07, 1.7, 0, .85, 0, 7), WOOD], [cyl(.05, .05, 1.5, 0, 0, 0, 7).rotateZ(Math.PI / 2).translate(0, 1.25, 0), WOOD], [cyl(.2, .36, .75, 0, 1.02, 0, 12), 0x2a78c8], ...both(s => [[cyl(.13, .13, .5, 0, 0, 0, 9).rotateZ(Math.PI / 2).translate(s * .36, 1.25, 0), 0x2a78c8], [new T.ConeGeometry(.13, .26, 7).rotateZ(-s * Math.PI / 2 + Math.PI).translate(s * .7, 1.25, 0), STRAW], [lo(.032, s * .09, 1.68, .215), DARK]]), [lo(.24, 0, 1.63, 0), 0xf0d49a], [new T.ConeGeometry(.04, .16, 6).rotateX(Math.PI / 2).translate(0, 1.6, .27), 0xf08a2c], [cyl(.42, .42, .05, 0, 1.82, 0, 16), STRAW], [new T.ConeGeometry(.25, .36, 12).translate(0, 2.02, 0), STRAW], [box(.2, .18, .04, .1, .95, .3), 0xd41822]]);
const gateG = (() => { const w = 5.6, p = [[box(w, .1, .12, 0, .2, 0), WOOD], [box(w, .1, .12, 0, .42, 0), 0xa3683f]]; for (let i = 0; i < 6; i++) { const x = -w / 2 + .1 + i * (w - .2) / 5; p.push([box(.17, .6, .17, x, .28, 0), 0x6d3f24], [lo(.13, x, .6, 0, 1, .55, 1), C.snow]); } return merge(p); })();
const leafTree = (c1, c2, h) => merge([[tube([[0, 0, 0], [.05, h * .4, 0], [0, h * .7, .03]], .13, 5, 8), 0x6a4028], [lo(.8, 0, h, 0, 1, .9, 1), c1], [lo(.55, .55, h * .82, .15), c2], [lo(.52, -.5, h * .86, .1), c1], [lo(.5, .05, h * .85, .5), c2], [lo(.42, .1, h + .55, 0, 1.2, .6, 1.1), C.snow]]);
const mushG = merge([[lathe([[0, 0], [.24, 0], [.2, .4], [.17, .8], [0, .85]], 12, 2, 1, 8), 0xf6ead6], [lathe([[0, .72], [.55, .72], [.62, .82], [.5, 1.1], [.26, 1.3], [0, 1.36]], 18, 3, 1, 12), 0xd41822], ...[[0, 1.35, 0, .12], [.34, 1.16, .16, .1], [-.3, 1.18, .2, .11], [.08, 1.1, .46, .1], [-.42, .96, -.2, .09], [.3, 1.14, -.3, .1], [.52, .92, .2, .08]].map(([x, y, z, r]) => [lo(r, x, y, z, 1, .5, 1), WHITE])]);
const stumpHouse = merge([[lathe([[0, 0], [1, 0], [.78, .3], [.68, 1], [.72, 1.75], [0, 1.78]], 16, 4, 2, 12), 0x7c4c2e], [new T.ConeGeometry(1.15, 1.2, 14).translate(0, 2.3, 0), 0xc0632b], [lathe([[.8, 2.25], [.5, 2.6], [.12, 2.96], [0, 3]], 14, 2, 1, 7).translate(0, .06, 0), C.snow], [lo(.3, 0, .55, .62, .9, 1.4, .4), 0x3f6d3a], [lo(.04, .13, .52, .76), 0xffc52e], ...both(s => [[lo(.17, s * .36, 1.25, .56, 1, 1, .5), WHITE], [lo(.13, s * .37, 1.25, .61, 1, 1, .5), 0xffd98a]]), [cyl(.12, .12, .6, .55, 2.35, -.2, 8), 0x9a9a9a]]);
const hutG = c => { const g = house(1.7, 1.45, 1.6, c, { door: 0xfff1dc, roof: 0x5a3420 }); return merge([[g, 0], [merge([[tube([[1.1, .1, .9], [1.3, .9, 1.1], [1.7, 1.35, 1.7]], .03, 6, 5), WOOD], [cyl(.008, .008, 1.3, 1.7, .7, 1.7, 4), 0xeeeeee], [cyl(.4, .4, .02, 1.7, .03, 1.7, 16), 0x0a3f66], [cyl(.18, .15, .3, 1.05, .15, 1.35, 10), 0x9aa4ae]]), 0]], true); };
const boatG = merge([[lathe([[0, 0], [.35, .05], [.62, .3], [.7, .55], [.62, .55], [.52, .3], [0, .16]], 18, 3, 1, 14).scale(.85, 1, 1.9), 0xd3472f], [box(1, .07, .3, 0, .44, .25), WOOD], [box(1, .07, .3, 0, .44, -.5), WOOD], [lo(.45, 0, .22, -.1, .9, .5, 1.7), C.snow], [cyl(.03, .03, 1.7, 0, 0, 0, 6).rotateX(1.2).translate(.5, .62, 0), 0xc99a68]]).rotateZ(.16);
const reedG = merge([...Array.from({ length: 6 }, (_, i) => { const a = i * 1.3, x = Math.sin(a) * .22, z = Math.cos(a) * .22, h = 1 + (i % 3) * .28; return [tube([[x, 0, z], [x * 1.2, h * .6, z * 1.2], [x * 1.7, h, z * 1.7]], .022, 4, 4), 0xb99a55]; }), ...[0, 2, 4].map(i => { const a = i * 1.3, h = 1 + (i % 3) * .28; return [cyl(.055, .055, .3, Math.sin(a) * .37, h + .02, Math.cos(a) * .37, 7), 0x6b3f22]; })]);
const poleG = merge([[cyl(.05, .06, .5, 0, .2, 0, 8), WHITE], [cyl(.052, .056, .35, 0, .6, 0, 8), 0xd41822], [cyl(.05, .05, .25, 0, .88, 0, 8), WHITE], [new T.ConeGeometry(.2, .42, 3).rotateZ(-Math.PI / 2).scale(1, 1, .15).translate(.24, .86, 0), 0xffb91f], [lo(.2, 0, 0, 0, 1.2, .4, 1.2), C.snow]]);
const crystalG = merge([[0, 0, 1.9, .4, 0, 0], [.42, .1, 1.25, .3, 0, -.38], [-.4, .15, 1.4, .3, 0, .36], [.05, .4, .95, .26, .4, 0], [-.1, -.35, 1.1, .28, -.35, .1]].map(([x, z, h, r, rx, rz]) => [merge([[new T.CylinderGeometry(r * .85, r, h * .7, 6).translate(0, h * .35, 0), 0xffffff], [new T.ConeGeometry(r * .85, h * .3, 6).translate(0, h * .85, 0), 0xffffff]]).rotateX(rx).rotateZ(rz).translate(x, 0, z), 0xffffff]));
const crystalM = patch(new T.MeshStandardMaterial({ color: 0x8fe6ff, emissive: 0x2a9fe0, emissiveIntensity: .35, roughness: .15, metalness: .1, flatShading: true, transparent: true, opacity: .9 }), { rim: .8 });
const iglooG = (() => { const p = [[new T.SphereGeometry(1.35, 20, 10, 0, TAU, 0, Math.PI / 2), 0xe9f6ff], [cyl(.62, .62, 1, 0, 0, 0, 16).rotateX(Math.PI / 2).translate(0, .18, 1.4), 0xd4ecfb], [cyl(.45, .45, .06, 0, 0, 0, 16).rotateX(Math.PI / 2).translate(0, .16, 1.9), 0x2b4a6a]]; for (const y of [.35, .72, 1.05]) p.push([new T.TorusGeometry(Math.sqrt(1.83 - y * y), .025, 4, 26).rotateX(Math.PI / 2).translate(0, y, 0), 0xa6cfe8]); return merge(p); })();
const blockG = merge([[box(1.05, .85, .95, 0, .42, 0).rotateY(.2), 0xffffff], [box(.6, .5, .6, .1, 1.05, .02).rotateY(-.4), 0xffffff]]);
const LIGHTS = [0xffd23e, 0xff5a4e, 0x5ad1ff, 0x7be37a, 0xff8ad8];
const bulbsG = merge(Array.from({ length: 34 }, (_, i) => { const k = i / 34, y = .35 + k * 2.4, r = .95 * Math.pow(1 - y / 3, .8) + .05, a = i * .95; return [new T.OctahedronGeometry(.075, 1).translate(Math.sin(a) * r, y, Math.cos(a) * r), LIGHTS[i % 5]]; }));
const glowM = patch(new T.MeshBasicMaterial({ vertexColors: true })), starTop = starG(.2, .07).translate(0, 3.12, 0), xmasTree = merge(treeParts(3, .85, 0, 14, 12));
const V = M.vc;

/* n : quantité par tronçon de 42 m ; x : distance au bord ; ice : distance au couloir de glace ; line : pose régulière ; r : place occupée */
const toRiver = s => -s * rnd(.25, .8), any = () => rnd(TAU);
const KITS = [
  () => [],
  () => [
    { g: [[house(3.3, 2.1, 3.6, 0xc32b26, { barn: true }), V]], n: 1, x: [4.6, 6], k: [.95, 1.1], ry: s => -s * rnd(.2, .45), r: 3.6 },
    { g: [[house(2.4, 1.6, 2.3, 0xf6dfb4, {}), V]], n: 1, x: [3.8, 6.5], k: [.95, 1.1], ry: s => -s * rnd(.1, .5), r: 2.8 },
    { g: [[house(2.2, 1.5, 2.2, 0xa9cfe0, { door: 0xd41822, roof: 0x5a6570 }), V]], n: 1, x: [3.8, 6.5], k: [.95, 1.1], ry: s => -s * rnd(.1, .5), r: 2.8 },
    { g: [[mill(), V], [sails.clone().translate(0, 0, 0), V, 'sails']], n: 1, x: [5, 7], k: [1, 1.1], ry: s => -s * .3, r: 2.6 },
    { g: [[fenceG, V]], n: 28, line: 3, x: .95 },
    { g: [[hayG, V]], n: 4, x: [2.4, 8], k: [.85, 1.05], ry: any, r: 1.3 },
    { g: [[cowG, V]], n: 5, x: [2.1, 4.6], k: [.8, .95], ry: s => pick([-s * rnd(.5, 1.4), rnd(-.4, .4)]), r: 1.3, anim: 'cow' },
    { g: [[hens[0], V]], n: 5, x: [1.6, 3.6], k: [.85, 1.05], ry: any, anim: 'hen' }, { g: [[hens[1], V]], n: 4, x: [1.6, 3.6], k: [.85, 1.05], ry: any, anim: 'hen' }, { g: [[chickG, V]], n: 7, x: [1.6, 3.2], k: [1, 1.2], ry: any, anim: 'hen' }],
  () => [
    ...[[0xe07a2c, 0xc9541f, 2], [0xd8a02a, 0xe0862c, 1.7], [0xb83a24, 0xd8652a, 2.2]].map(([a, b, h]) => ({ g: [[leafTree(a, b, h), V]], n: 13, x: [2, 13], k: [.8, 1.3], ry: any, r: .7 })),
    { g: [[stumpHouse, V]], n: 2, x: [2.6, 4.6], k: [.95, 1.15], ry: toRiver, r: 1.7 }, { g: [[mushG, V]], n: 9, x: [1.5, 4], k: [.45, 1.05], ry: any, r: .7 }],
  () => [
    { g: [[hutG(0xd3472f), V]], n: 1, ice: [2.4, 3.6], k: [.95, 1.05], ry: s => -s * rnd(.2, .5) }, { g: [[hutG(0x2a86b8), V]], n: 1, ice: [2.4, 3.6], k: [.95, 1.05], ry: s => -s * rnd(.2, .5) },
    { g: [[boatG, V]], n: 1, ice: [2, 3.8], k: [1, 1.15], ry: any }, { g: [[reedG, V]], n: 16, x: [.2, .9], k: [.8, 1.15], ry: any }, { g: [[poleG, V]], n: 14, line: 6, pole: .5 },
    { g: [[penguins[0], V]], n: 3, ice: [1.4, 4], k: [.85, 1.05], ry: toRiver, anim: 'penguin' }, { g: [[penguins[1], V]], n: 3, ice: [1.4, 4], k: [.7, .95], ry: toRiver, anim: 'penguin' }],
  () => [
    { g: [[iglooG, V]], n: 2, x: [2.9, 5], k: [.95, 1.15], ry: toRiver, r: 2 }, { g: [[crystalG, crystalM]], n: 16, x: [1.6, 9], k: [.55, 1.5], ry: any, r: .9 },
    { g: [[penguins[0], V]], n: 4, x: [1.4, 3.4], k: [.85, 1.05], ry: toRiver, anim: 'penguin' }, { g: [[penguins[1], V]], n: 3, x: [1.4, 3.4], k: [.7, .95], ry: toRiver, anim: 'penguin' }],
  () => [{ g: [[xmasTree, V], [bulbsG, glowM], [starTop, goldS]], n: 12, x: [2, 6], k: [.65, 1.05], ry: any, r: .9 }, { g: [[house(2.3, 1.5, 2.3, 0x7a4a34, { night: true, roof: 0x3a2218 }), V], [merge([[box(.5, .5, .09, -.76, .93, 1.19), 0xffd98a], [box(.5, .5, .09, .76, .93, 1.19), 0xffd98a]]), glowM]], n: 1, x: [3.8, 5.5], k: [1, 1.1], ry: s => -s * rnd(.1, .4), r: 2.7 }]
];
const TREES = [[1, 1, 1, 1, 1, 1], [0, .25, 0, .4, 0, .25], [.25, 0, 0, 0, .3, 0], [.4, 0, .5, .3, .4, .5], [0, 0, .5, 0, 0, .7], [.5, .3, .4, 0, .7, 0]];   // part de chaque espèce de sapin

/* ---------- Obstacles déguisés selon le monde ---------- */
const on = (geo, m, k = 1, turn = true) => () => { const g = new T.Group(), o = mesh(geo, m, g); o.scale.setScalar(k); if (turn) o.rotation.y = rnd(-.5, .5); mesh(ball(.5, 0, 0, 0, 1.5, .22, 1.4), M.snow, g); return g; };
const swing = (a, b) => ({ rotation: { set(x) { a.rotation.x = x * .8; b.rotation.x = -x * .8; } } });
function cowSkater() { const g = new T.Group(); mesh(cowBody(0x3a2a26), V, g); const l = FEET.map(([x, z]) => { const q = new T.Group(); mesh(legG, V, q); mesh(box(.03, .07, .36, 0, -.62, .03), M.steel, q); q.position.set(x, .68, z); g.add(q); return q; }); g.userData.legs = [swing(l[0], l[1]), swing(l[2], l[3])]; g.scale.setScalar(.88); return g; }
function penguinSkater() { const g = new T.Group(); mesh(pick(penguins), V, g).position.y = .08; g.userData.legs = [-1, 1].map(s => { const l = mesh(box(.04, .07, .4, 0, 0, .05), M.steel, g); l.position.set(s * .13, .06, .06); return l; }); g.scale.setScalar(1.45); return g; }
function henFamily() { const g = new T.Group(), q = [mesh(pick(hens), V, g)]; q[0].scale.setScalar(1.15); for (let i = 0; i < 3; i++) { const c = mesh(chickG, V, g); c.scale.setScalar(1.25); c.position.z = -.62 - i * .42; q.push(c); } g.userData.q = q; return g; }
const iceBlockM = crystalM, SKIN = {
  rock: { 1: on(hayG, V, .82), 3: on(blockG, iceBlockM, .95), 4: on(blockG, iceBlockM, .95) },
  fir: { 1: on(scarecrow, V, .95), 2: on(mushG, V, 1.15), 3: on(crystalG, crystalM, .82), 4: on(crystalG, crystalM, .82), 5: () => { const g = new T.Group(); for (const [a, b] of [[xmasTree, V], [bulbsG, glowM], [starTop, goldS]]) mesh(a, b, g).scale.setScalar(.72); return g; } },
  log: { 1: () => { const g = new T.Group(); mesh(gateG, V, g); return g; } },
  skater: { 1: cowSkater, 3: penguinSkater, 4: penguinSkater }
};

/* ---------- Poissons ---------- */
const flat = pts => new T.ShapeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p)))).rotateX(-Math.PI / 2);
// poisson vu de dessus, tête vers -z
const topFish = (() => {
  const w = y => .23 * Math.sqrt(Math.max(0, 1 - ((y - .1) / (y > .1 ? .42 : .56)) ** 2)) + .012, band = (a, b, k = 1) => { const l = [], q = []; for (let i = 0; i <= 8; i++) { const y = a + (b - a) * i / 8; l.push([-w(y) * k, y]); q.unshift([w(y) * k, y]); } return flat([...l, ...q]); };
  const up = (g, y) => g.translate(0, y, 0), fin = s => flat([[.2, .16], [.33, .02], [.29, -.06], [.19, 0]].map(([x, y]) => [x * s, y]));
  return merge([[band(-.44, .52), 0xffffff], [flat([[0, -.36], [.1, -.5], [.2, -.72], [.12, -.74], [0, -.6], [-.12, -.74], [-.2, -.72], [-.1, -.5]]), 0xd8d8d8], ...both(s => [[fin(s), 0xd8d8d8], [up(new T.CircleGeometry(.05, 10).rotateX(-Math.PI / 2).translate(s * .125, 0, -.34), .004), 0xffffff], [up(new T.CircleGeometry(.032, 10).rotateX(-Math.PI / 2).translate(s * .13, 0, -.35), .008), 0x101418]]),
    ...[[.2, .11], [.02, -.07], [-.16, -.24]].map(([a, b]) => [up(band(b, a, .96), .003), 0x9a9a9a])]);
})();
const jumpFish = c => merge([[lo(.2, 0, 0, 0, .55, 1, 1.9), c], [lo(.14, 0, -.06, .06, .5, .8, 1.9), 0xfff1dc], [new T.ConeGeometry(.2, .3, 4).rotateX(Math.PI / 2).scale(.2, 1.1, 1).translate(0, 0, -.45), c], [new T.ConeGeometry(.12, .22, 4).scale(.2, 1, 1).translate(0, .22, -.03), c], ...both(s => [[lo(.04, s * .09, .05, .24), 0xffffff], [lo(.024, s * .115, .05, .25), DARK]])]);
const jumpers = [jumpFish(0xf08a2c), jumpFish(0x3f9ad6), jumpFish(0xe2566a)];
const bigFin = merge([[new T.ConeGeometry(.75, 1.5, 4).scale(.16, 1, 1).rotateX(.35).translate(0, .55, 0), 0x3d6f86], [new T.ConeGeometry(.35, .7, 4).scale(.16, 1, 1).rotateX(.35).translate(0, .25, 1.9), 0x3d6f86]]);
return { KITS, TREES, SKIN, henFamily, topFish, jumpers, bigFin, bigBale: merge(balePart(1.95, 3)) };
};
