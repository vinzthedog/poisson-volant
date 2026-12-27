/* Cochon givré, l'aventure : écrans, étoiles, pompons et sauvegarde (sur l'appareil du joueur). */
{
const $ = id => document.getElementById(id), KEY = 'cochon-aventure';
const save = { stars: {}, poms: 0, hats: ['rouge'], scarves: ['rouge'], hat: 'rouge', scarf: 'rouge', best: 0, mute: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
if (!save.v) { // les mondes du village et du lac se sont glissés entre les anciens : on garde les étoiles déjà gagnées
  const o = save.stars; save.stars = {}; for (const i in o) save.stars[+i + [0, 5, 10, 10][Math.min(3, i / 5 | 0)]] = o[i]; save.v = 2;
}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

/* Étoiles : 1 = arrivé au bout, 2 = assez de pompons, 4 = bonnet et écharpe à l'arrivée */
const count = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1);
const total = () => Object.values(save.stars).reduce((n, m) => n + count(m), 0);
const open = i => i === 0 || !!save.stars[i - 1];
const next = () => { const i = LEVELS.findIndex((l, i) => !save.stars[i]); return i < 0 ? LEVELS.length - 1 : i; };
const star = (on, c = '') => `<svg class="st ${on ? 'on' : ''} ${c}" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4l4.9 10.5 11.5 1.4-8.5 7.9 2.3 11.4L20 29.6 9.8 35.2l2.3-11.4-8.5-7.9 11.5-1.4z"/></svg>`;
const wool = '<i class="pom"></i>';
const hatOf = () => HATS.find(h => h.id === save.hat) || HATS[0], scarfOf = () => SCARVES.find(s => s.id === save.scarf) || SCARVES[0];

/* ---------- Dessins ---------- */
function hatIcon(h) {
  const c = h.c, k = h.c2, dome = `<path d="M9 28C8 13 14 9 20 9s12 4 11 19z" fill="${c}"/><rect x="6" y="25" width="28" height="8" rx="4" fill="${k}"/>`;
  const art = {
    rouge: dome + `<circle cx="20" cy="8" r="4.5" fill="${c}"/>`, bleu: dome + `<circle cx="20" cy="8" r="4.5" fill="${k}"/>`, vert: dome + `<circle cx="20" cy="8" r="4.5" fill="${k}"/>`,
    lapin: `<g transform="translate(0 4)"><ellipse cx="14" cy="5" rx="4" ry="9" fill="${c}"/><ellipse cx="26" cy="5" rx="4" ry="9" fill="${c}"/><ellipse cx="14" cy="6" rx="1.8" ry="6" fill="${k}"/><ellipse cx="26" cy="6" rx="1.8" ry="6" fill="${k}"/><path d="M9 26C8 15 14 12 20 12s12 3 11 14z" fill="${c}"/><rect x="6" y="23" width="28" height="7" rx="3.5" fill="#d9d0c2"/></g>`,
    magie: `<path d="M10 6h20l-2 22H12z" fill="${c}"/><path d="M11.5 21h17l-.6 6H12z" fill="${k}"/><rect x="3" y="27" width="34" height="6" rx="3" fill="${c}"/>`,
    sapin: `<path d="M20 6l8 11h-4l7 9h-4l6 8H7l6-8H9l7-9h-4z" fill="${c}"/><circle cx="20" cy="6" r="3.5" fill="${k}"/>`,
    viking: `<path d="M9 22C3 20 2 12 5 6c2 6 5 8 8 9zM31 22c6-2 7-10 4-16-2 6-5 8-8 9z" fill="#e8d6ba"/><path d="M8 30C8 16 13 11 20 11s12 5 12 19z" fill="${c}"/><rect x="6" y="27" width="28" height="6" rx="3" fill="#ffc52e"/>`,
    roi: `<path d="M6 12l7 7 7-11 7 11 7-7-3 20H9z" fill="${c}"/><circle cx="20" cy="26" r="2.6" fill="${k}"/><circle cx="13" cy="26" r="2" fill="#2a78c8"/><circle cx="27" cy="26" r="2" fill="#2a78c8"/>`
  };
  return `<svg viewBox="0 0 40 40" aria-hidden="true">${art[h.id]}</svg>`;
}
function scarfIcon(s) {
  const at = i => s.c.length > 1 ? s.c[i % s.c.length] : i % 2 ? '#fff1dc' : s.c[0];
  const tail = (x, r, n) => `<g transform="translate(${x} 14) rotate(${r})">${Array.from({ length: n }, (_, i) => `<rect x="-4.5" y="${i * 4.4}" width="9" height="4.7" fill="${at(i)}"/>`).join('')}</g>`;
  const bar = s.c.length > 1 ? Array.from({ length: 6 }, (_, i) => `<rect x="${4 + i * 5.33}" y="6" width="5.6" height="9" fill="${at(i)}"/>`.replace('.600', '.6')).join('') : `<rect x="4" y="6" width="32" height="9" rx="4.5" fill="${s.c[0]}"/>`;
  return `<svg viewBox="0 0 40 40" aria-hidden="true">${tail(17, 14, 5)}${tail(24, -14, 4)}${bar}<circle cx="20" cy="14" r="4" fill="${s.c[0]}" stroke="rgba(0,0,0,.18)"/></svg>`;
}
const pigFace = '<svg class="face" viewBox="0 0 60 60" aria-hidden="true"><path d="M9 22L2 14l13 1zM51 22l7-8-13 1z" fill="#ee8790"/><rect x="9" y="12" width="42" height="46" rx="20" fill="#ee8790"/><path d="M10 22C9 8 18 4 30 4s21 4 20 18z" fill="var(--hat)"/><rect x="7" y="18" width="46" height="9" rx="4.5" fill="var(--hat2)"/><circle cx="30" cy="4" r="4" fill="var(--hat)"/><circle cx="21" cy="35" r="4" fill="#1b1010"/><circle cx="39" cy="35" r="4" fill="#1b1010"/><circle cx="19.8" cy="33.6" r="1.3" fill="#fff"/><circle cx="37.8" cy="33.6" r="1.3" fill="#fff"/><rect x="22" y="39" width="16" height="11" rx="5.5" fill="#d9626f"/><circle cx="27" cy="44.5" r="1.6" fill="#7a2532"/><circle cx="33" cy="44.5" r="1.6" fill="#7a2532"/></svg>';

/* ---------- Pages ---------- */
let page = 'home', tab = 'hats', from = 'home';
const PAGES = ['home', 'map', 'shop', 'win', 'lose', 'pausePanel'];
function go(p) {
  page = p; for (const id of PAGES) $(id).hidden = id !== p; $('bank').hidden = !['home', 'map', 'shop'].includes(p); $('bankn').textContent = save.poms; $('stn').textContent = total() + ' / ' + LEVELS.length * 3;
  $('tools').hidden = p === 'map'; Jeu.look(p === 'shop' ? .25 : p === 'home' ? .72 : 1);
  if (p === 'home') { const i = next(), done = !!save.stars[LEVELS.length - 1]; $('playn').textContent = done ? 'La carte' : total() ? 'Niveau ' + (i + 1) : 'Jouer'; $('bestn').textContent = save.best ? 'Record : ' + save.best : 'Va le plus loin possible'; }
  if (p === 'map') drawMap(); if (p === 'shop') drawShop();
}
function dress() { Jeu.wear(hatOf(), scarfOf()); const r = document.documentElement.style; r.setProperty('--hat', hatOf().c); r.setProperty('--hat2', hatOf().c2); $('lhat').innerHTML = hatIcon(hatOf()).replace(/^<svg[^>]*>|<\/svg>$/g, ''); $('lscarf').innerHTML = scarfIcon(scarfOf()).replace(/^<svg[^>]*>|<\/svg>$/g, ''); }
const toMenu = p => { Jeu.home(LEVELS[next()].w); go(p); };
const play = i => { for (const id of PAGES) $(id).hidden = true; $('bank').hidden = true; $('tools').hidden = false; Jeu.start(i < 0 ? ENDLESS : LEVELS[i]); $('lvn').textContent = i < 0 ? '' : 'Niveau ' + (i + 1); };

const SPOTS = [[92, 118], [262, 168], [110, 232], [256, 292], [126, 358]];   // place des 5 niveaux dans le dessin d'un monde
/* Petits dessins de la carte, un jeu par monde ; (x, y) = point au sol */
const at = (x, y, k, g) => `<g transform="translate(${x} ${y}) scale(${k})">${g}</g>`;
const ART = {
  barn: '<path d="M-20 0v-20L0-38l20 18V0z" fill="#c32b26"/><path d="M-24-17L0-40l24 23" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><path d="M-9 0v-16H9V0z" fill="#9c1c1c" stroke="#fff" stroke-width="2"/><path d="M-9-16L9 0M9-16L-9 0" stroke="#fff" stroke-width="2"/>',
  house: '<path d="M-14 0v-15h28V0z" fill="#a9cfe0"/><path d="M8-26h6v10H8z" fill="#a9543a"/><path d="M-18-14L0-30l18 16z" fill="#fff"/><path d="M-4 0v-10h8V0z" fill="#d41822"/>',
  cow: '<path d="M-12-8v8M-6-8v8M6-8v8M11-8v8" stroke="#3a2a26" stroke-width="3"/><rect x="-15" y="-20" width="29" height="14" rx="7" fill="#fff"/><ellipse cx="-6" cy="-15" rx="5" ry="4" fill="#3a2a26"/><ellipse cx="5" cy="-11" rx="4" ry="3" fill="#3a2a26"/><path d="M14-27l-2-4M22-27l2-4" stroke="#d9b98a" stroke-width="2.5" stroke-linecap="round"/><rect x="12" y="-28" width="12" height="15" rx="6" fill="#fff"/><rect x="11" y="-19" width="14" height="8" rx="4" fill="#f0a0a6"/><circle cx="16" cy="-22" r="1.4"/><circle cx="21" cy="-22" r="1.4"/>',
  hen: '<path d="M-3 0v-4M3 0v-4" stroke="#f0a02c" stroke-width="2"/><path d="M-12-16q4 5 9 4 4-1 5-6 1-4 5-4t5 5q0 14-12 14T-12-16z" fill="#fff"/><path d="M4-21q0-4 2-3 1-3 3 0 2-1 2 3z" fill="#d41822"/><path d="M12-17l5 2-5 2z" fill="#f0a02c"/><circle cx="8" cy="-17" r="1.3"/>',
  autumn: '<path d="M0 0v-16" stroke="#6a4028" stroke-width="5"/><circle cx="-7" cy="-20" r="9" fill="#d8652a"/><circle cx="8" cy="-21" r="9" fill="#d8a02a"/><circle cy="-29" r="11" fill="#e07a2c"/>',
  mush: '<path d="M-5 0q2-6 1-12h8q-1 6 1 12z" fill="#fff6e6"/><path d="M-14-10q0-14 14-14t14 14q-14 4-28 0z" fill="#d41822"/><circle cx="-6" cy="-15" r="2.4" fill="#fff"/><circle cx="3" cy="-19" r="2.6" fill="#fff"/><circle cx="8" cy="-13" r="2" fill="#fff"/>',
  squirrel: '<path d="M-6 0q-14-4-10-18 3-8 9-3-5 6 1 12z" fill="#e39a62"/><ellipse cy="-7" rx="7" ry="8" fill="#e07a36"/><circle cx="4" cy="-18" r="6.5" fill="#e07a36"/><path d="M0-23l1-6 4 5z" fill="#e07a36"/><circle cx="7" cy="-19" r="1.4"/><ellipse cx="2" cy="-6" rx="4" ry="5.5" fill="#ffe9cf"/>',
  fish: '<path d="M-9 0q9-10 20-1l8-6v14l-8-6q-11 9-20-1z" transform="scale(-1 1)" fill="var(--f)"/><circle cx="4" cy="-2" r="1.5" fill="#143"/>',
  hut: '<path d="M-13 0v-17h26V0z" fill="#d3472f"/><path d="M-17-16L0-29l17 13z" fill="#fff"/><path d="M-4 0v-11h8V0z" fill="#fff1dc"/><path d="M15 0l13-16v14" fill="none" stroke="#8a5230" stroke-width="2"/><ellipse cx="28" cy="0" rx="7" ry="2.5" fill="#0a3f66"/>',
  penguin: '<path d="M-8 0q-3-26 8-26T8 0z" fill="#27314a"/><path d="M-5-1q-2-17 5-17T5-1z" fill="#fff"/><path d="M-2-17h5l-2 4z" fill="#f59331"/><circle cx="-3" cy="-20" r="1.3" fill="#fff"/><circle cx="3" cy="-20" r="1.3" fill="#fff"/><path d="M-7 0h5M2 0h5" stroke="#f59331" stroke-width="3" stroke-linecap="round"/>',
  igloo: '<path d="M-20 0q0-22 20-22T20 0z" fill="#fff"/><path d="M-18-8h36M-13-15h26M-6-8v8M8-8v8M0-15v7" stroke="#a6cfe8" stroke-width="1.5" fill="none"/><path d="M-7 0v-5q0-7 7-7t7 7v5z" fill="#2b4a6a"/>',
  crystal: '<path d="M-12 0l-3-13 5-7 5 7V0zM3 0v-14l5-6 5 7-3 13z" fill="#6fd2f2"/><path d="M-6 0v-24l6-9 6 9V0z" fill="#a8ecff"/><path d="M0-33v33H-6v-24z" fill="#fff" opacity=".5"/>',
  xmas: '<path d="M0-38l9 13H5l8 11H8l7 14h-30l7-14h-5l8-11h-4z" fill="#14503f"/><circle cx="-3" cy="-20" r="2.2" fill="#ff5a4e"/><circle cx="4" cy="-14" r="2.2" fill="#ffd23e"/><circle cx="-6" cy="-7" r="2.2" fill="#5ad1ff"/><circle cx="6" cy="-4" r="2.2" fill="#ff8ad8"/><circle cy="-38" r="4" fill="#ffd23e"/>',
  lamp: '<circle cy="-24" r="17" fill="#ffd98a" opacity=".3"/><path d="M0 0v-18" stroke="#2a1a12" stroke-width="3"/><path d="M-5-18h10v-9H-5z" fill="#ffd98a"/><path d="M-8-26L0-34l8 8z" fill="#b51823"/>'
};
const SCENES = [
  [],
  [['barn', 44, 208, 1.35], ['cow', 170, 176, 1.15], ['hen', 214, 196, 1], ['hen', 196, 206, .8], ['house', 324, 250, 1.3], ['cow', 44, 312, 1.2], ['house', 316, 104, 1.2], ['hen', 182, 330, 1.1], ['barn', 320, 392, 1.2], ['cow', 204, 398, 1.1], ['hen', 60, 410, 1]],
  [['autumn', 40, 180, 1.3], ['mush', 178, 178, 1], ['squirrel', 208, 192, 1.1], ['autumn', 330, 238, 1.4], ['autumn', 304, 100, 1.2], ['mush', 40, 300, 1.2], ['autumn', 66, 312, 1.1], ['squirrel', 186, 320, 1.2], ['autumn', 196, 384, 1.3], ['mush', 318, 384, 1.1], ['autumn', 40, 410, 1.2]],
  [['fish', 176, 160, 1.3], ['fish', 206, 184, 1], ['hut', 42, 200, 1.3], ['penguin', 324, 240, 1.2], ['penguin', 304, 246, .9], ['fish', 44, 292, 1.4], ['fish', 176, 262, 1.1], ['fish', 188, 322, 1.4], ['hut', 312, 392, 1.3], ['penguin', 312, 104, 1.1], ['fish', 60, 398, 1.2], ['fish', 212, 392, 1]],
  [['igloo', 44, 204, 1.2], ['crystal', 176, 178, 1.1], ['penguin', 212, 194, 1.1], ['crystal', 330, 240, 1.4], ['crystal', 312, 102, 1.1], ['penguin', 44, 306, 1.2], ['crystal', 186, 326, 1.2], ['igloo', 314, 392, 1.2], ['crystal', 44, 408, 1.3], ['penguin', 204, 394, 1]],
  [['xmas', 42, 200, 1.1], ['lamp', 178, 178, 1.1], ['xmas', 330, 240, 1.2], ['lamp', 306, 100, 1], ['xmas', 50, 306, 1.1], ['lamp', 188, 322, 1.1], ['xmas', 312, 392, 1.2], ['xmas', 200, 392, 1], ['lamp', 50, 404, 1.1]]
];
const scene = k => SCENES[k].map(([a, x, y, s], i) => at(x, y, s, a === 'fish' ? `<g style="--f:${['#ff8a2a', '#fff', '#f2604e', '#ffc53d'][i % 4]}">${ART.fish}</g>` : ART[a])).join('');
function drawMap() {
  const here = next(), trees = [[34, 84], [58, 96], [318, 92], [340, 110], [28, 180], [172, 176], [196, 190], [330, 236], [24, 290], [48, 304], [190, 254], [340, 330], [196, 372], [30, 392], [316, 398]];
  $('lands').innerHTML = WORLDS.map((w, k) => {
    const prev = WORLDS[k - 1], road = `M180 ${k ? -10 : 74} C180 90 92 80 92 118 S262 128 262 168 S110 190 110 232 S256 250 256 292 S126 318 126 358 S180 400 180 440`, got = LEVELS.reduce((n, l, i) => n + (l.w === k ? count(save.stars[i] || 0) : 0), 0);
    const draw = ([x, y], i) => i % 5 === 3 ? `<path d="M${x - 11} ${y}q0-13 11-13t11 13z" fill="#8f949b"/><path d="M${x - 11} ${y}q0-9 5-11l3 11z" fill="#6f747c"/>` : `<ellipse cx="${x + 9}" cy="${y}" rx="15" ry="4" fill="${w.shade}"/><path d="M${x} ${y - 34}q9 18 12 34q-12 5-24 0q3-16 12-34z" fill="${w.tree}"/>${i % 2 ? `<path d="M${x} ${y - 34}q4 8 6.5 15l-4-2-2.5 4-3-4-3.5 2q3-8 6.5-15z" fill="#fff"/>` : ''}`;
    return `<section class="land" style="--ink:${w.ink}"><svg viewBox="0 0 360 430" aria-hidden="true"><rect width="360" height="431" fill="${w.ground}"/>${prev ? `<path d="M0 0h360v14q-60 26-130 10T90 26T0 14z" fill="${prev.ground}"/>` : ''}
      <path d="M0 150q90-34 170 6t190-20v70q-100 34-190 4T0 226z" fill="${w.shade}" opacity=".45"/><path d="${road}" fill="none" stroke="${w.shade}" stroke-width="58"/><path d="${road}" fill="none" stroke="${w.ice}" stroke-width="44"/><path d="${road}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round"/>${k === 0 ? trees.map(draw).join('') : trees.filter((t, i) => i % 3 === 1 && k !== 2).map(draw).join('') + scene(k)}</svg>
      <h2>${w.name}<small>${star(1)}${got} / 15</small></h2>
      ${LEVELS.filter(l => l.w === k).map((l, j) => { const i = l.i, ok = open(i), m = save.stars[i] || 0; return `<button class="lv ${ok ? '' : 'off'} ${l.giant ? 'big' : ''} ${i === here && ok ? 'here' : ''}" data-lv="${i}" ${ok ? '' : 'disabled'} style="left:${SPOTS[j][0] / 3.6}%;top:${SPOTS[j][1] / 4.3}%" aria-label="Niveau ${i + 1}, ${l.name}${ok ? ', ' + count(m) + ' étoiles' : ', fermé'}">${i === here && ok ? pigFace : ''}<b>${ok ? i + 1 : '<svg viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0110 0v3" fill="none" stroke="currentColor" stroke-width="3"/><rect x="4" y="10" width="16" height="11" rx="3" fill="currentColor"/></svg>'}</b>${ok ? `<span>${star(m & 1)}${star(m & 2)}${star(m & 4)}</span>` : ''}</button>`; }).join('')}</section>`;
  }).join('');
  requestAnimationFrame(() => { const e = $('lands').querySelector('.here'); if (e) $('mapScroll').scrollTop = e.getBoundingClientRect().top - $('lands').getBoundingClientRect().top - $('mapScroll').clientHeight * .5; });
}
function drawShop() {
  const hats = tab === 'hats', list = hats ? HATS : SCARVES, own = hats ? save.hats : save.scarves, on = hats ? save.hat : save.scarf;
  $('tHats').setAttribute('aria-pressed', hats); $('tScarves').setAttribute('aria-pressed', !hats); $('bankn').textContent = save.poms;
  $('goods').innerHTML = list.map(o => { const mine = own.includes(o.id), rich = save.poms >= o.cost; return `<button data-item="${o.id}" class="${o.id === on ? 'on' : mine ? '' : rich ? 'buy' : 'dear'}" aria-label="${o.name}${mine ? '' : ', ' + o.cost + ' pompons'}">${hats ? hatIcon(o) : scarfIcon(o)}<em>${o.name}</em><small>${o.id === on ? 'Porté' : mine ? 'À toi' : wool + o.cost}</small></button>`; }).join('');
}
function choose(id) {
  const hats = tab === 'hats', o = (hats ? HATS : SCARVES).find(x => x.id === id), own = hats ? save.hats : save.scarves;
  if (!own.includes(id)) { if (save.poms < o.cost) { $('shopMsg').textContent = `Encore ${o.cost - save.poms} pompons à ramasser`; Jeu.sfx.tap(); return; } save.poms -= o.cost; own.push(id); Jeu.sfx.buy(); $('shopMsg').textContent = o.name + ' : c\'est à toi !'; } else { Jeu.sfx.tap(); $('shopMsg').textContent = 'Ça te va bien !'; }
  if (hats) save.hat = id; else save.scarf = id; store(); dress(); drawShop();
}

/* ---------- Fin de partie ---------- */
let timers = []; const later = (f, t) => timers.push(setTimeout(f, t));
Jeu.hooks.win = r => {
  const i = r.lv.i, old = save.stars[i] || 0, now = 1 | (r.poms >= r.goal ? 2 : 0) | (r.clothes ? 4 : 0), fresh = count(old | now) - count(old), gain = r.poms + fresh * 10;
  save.stars[i] = old | now; save.poms += gain; store();
  const last = i === LEVELS.length - 1; $('wTitle').textContent = last ? 'Tu as fini l\'aventure !' : now === 7 ? 'Parfait !' : ['Bravo !', 'Super !', 'Bien joué !'][i % 3];
  $('wStars').innerHTML = [1, 2, 4].map(b => star(0, 'k' + b)).join('');
  $('wList').innerHTML = [[1, 'Arrivé au bout'], [2, `${r.poms} pompons sur ${r.goal}`], [4, 'Bonnet et écharpe gardés']].map(([b, t]) => `<li class="${now & b ? 'ok' : ''}">${t}</li>`).join('');
  $('wGain').innerHTML = `${wool}+${gain}`; $('wNext').textContent = last ? 'La carte' : 'Niveau ' + (i + 2); $('wNext').dataset.to = last ? 'map' : i + 1;
  go('win'); let n = 0; [1, 2, 4].forEach((b, k) => { if (now & b) { const at = n++; later(() => { $('wStars').children[k].classList.add('on', 'pop'); Jeu.sfx.ding(at); }, 350 + at * 420); } });
};
Jeu.hooks.lose = r => {
  save.poms += r.poms; let t; if (r.lv.endless) { const rec = r.score > save.best; if (rec) save.best = r.score; t = [rec ? 'Nouveau record !' : r.hole ? 'Plouf !' : 'Patatras !', r.score, rec ? 'Tu n\'es jamais allé aussi loin.' : 'Record : ' + save.best]; }
  else t = [r.pct >= 70 ? 'Presque !' : r.hole ? 'Plouf !' : 'Patatras !', r.pct + ' %', r.pct >= 70 ? 'L\'arrivée était juste là !' : 'du chemin parcouru'];
  store(); $('oTitle').textContent = t[0]; $('oScore').textContent = t[1]; $('oBest').textContent = t[2]; $('oDet').innerHTML = r.poms ? `${wool}+${r.poms} dans ta tirelire` : ''; $('loseMap').hidden = !!r.lv.endless; go('lose');
};
Jeu.hooks.show = s => { if (s === 'pause') go('pausePanel'); else if (s === 'run') { for (const id of PAGES) $(id).hidden = true; $('bank').hidden = true; $('tools').hidden = false; timers.forEach(clearTimeout); timers = []; } };
Jeu.hooks.mute = m => { save.mute = m; store(); };

/* ---------- Boutons ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.lv) { b.blur(); play(+d.lv); } else if (d.item) choose(d.item); else if (d.go) { Jeu.audio(); Jeu.sfx.tap(); b.blur();
    if (d.go === 'play') { if (!total()) play(0); else go('map'); } else if (d.go === 'endless') play(-1); else if (d.go === 'again') play(Jeu.lv.endless ? -1 : Jeu.lv.i); else if (d.go === 'next') { if (d.to === 'map') toMenu('map'); else play(+d.to); }
    else if (d.go === 'tmap') toMenu('map'); else if (d.go === 'thome') toMenu('home'); else { if (d.go === 'shop') $('shopMsg').textContent = 'Habille ton cochon'; go(d.go); } }
});
$('tHats').onclick = () => { tab = 'hats'; Jeu.sfx.tap(); drawShop(); }; $('tScarves').onclick = () => { tab = 'scarves'; Jeu.sfx.tap(); drawShop(); };
Jeu.setMuted(save.mute); dress(); toMenu('home');
}
