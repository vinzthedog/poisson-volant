/* Cochon givré, l'aventure : tous les réglages des mondes, des niveaux et du vestiaire.
   Motifs d'obstacles (p) : 0 rangée facile, 1 tronc de côté, 2 guirlande de pompons, 3 rangée, 4 trou, 5 îlot,
   6 sapin patineur, 7 tremplin, 8 slalom, 9 rangée à un seul passage, 10 deux boules, 11 tronc entier, 12 deux sapins patineurs, 13 trois boules, 14 poule et poussins (village).
   Dans chaque monde, les obstacles changent d'apparence : voir decors.js. */
const WORLDS = [
  { name: 'La rivière gelée', sky: 0, ground: '#f6f3ec', shade: '#dfe5ee', ice: '#a9c4e8', tree: '#1f5242', ink: '#24456f' },
  { name: 'Le village fermier', sky: 4, ground: '#fdeecb', shade: '#eed9a6', ice: '#b4d3e6', tree: '#4d7f46', ink: '#8a3b1c' },
  { name: 'Le bois des écureuils', sky: 1, ground: '#fbd2bd', shade: '#efb29c', ice: '#b7b0dc', tree: '#8e4a2c', ink: '#7a2d2b' },
  { name: 'Le lac aux poissons', sky: 5, ground: '#cdeee9', shade: '#a5dcd8', ice: '#4fb4cb', tree: '#22685e', ink: '#0f5565' },
  { name: 'Les grandes glissades', sky: 3, ground: '#dff1fb', shade: '#b9dcef', ice: '#7fbfe6', tree: '#24594f', ink: '#125078' },
  { name: 'La nuit des sapins', sky: 2, ground: '#4a66ad', shade: '#38529a', ice: '#7e9fe6', tree: '#14313f', ink: '#ffffff' }
];
/* len : longueur en mètres ; v : vitesse au départ et à l'arrivée ; gap : espace entre les obstacles (1 = serré) ;
   hill : force des pentes ; tight : goulets ; pow : pouvoirs [type, position de 0 à 1] ; giant : boule géante aux trousses. */
const LEVELS = [
  { w: 0, name: 'Premiers pas', len: 170, v: [6, 6.6], gap: 2.1, p: [0, 1, 2], hill: 0, tuto: true },
  { w: 0, name: 'Les pompons', len: 210, v: [6.3, 7], gap: 1.8, p: [0, 1, 2, 3], hill: 0, pow: [['mag', .4]] },
  { w: 0, name: 'Petits trous', len: 240, v: [6.5, 7.3], gap: 1.6, p: [0, 1, 2, 4], hill: .5, n: 0 },
  { w: 0, name: "L'îlot", len: 270, v: [6.8, 7.6], gap: 1.5, p: [1, 2, 3, 4, 5], hill: .6, n: 1, pow: [['star', .45]] },
  { w: 0, name: 'La boule géante', len: 260, v: [7.4, 8.2], gap: 1.7, p: [0, 1, 2, 3], hill: 0, giant: true },
  { w: 1, name: 'Bonjour les poules', len: 250, v: [6.7, 7.5], gap: 1.7, p: [0, 1, 2, 14], hill: 0 },
  { w: 1, name: 'La barrière', len: 270, v: [6.8, 7.7], gap: 1.6, p: [1, 2, 3, 14], hill: .4, n: 0, pow: [['mag', .45]] },
  { w: 1, name: 'La vache patineuse', len: 280, v: [6.9, 7.8], gap: 1.6, p: [0, 2, 6], hill: 0 },
  { w: 1, name: 'Jour de marché', len: 300, v: [7, 8], gap: 1.5, p: [1, 3, 4, 6, 14], hill: .5, n: 1, tight: true, pow: [['star', .5]] },
  { w: 1, name: 'La botte de foin', len: 290, v: [7.6, 8.5], gap: 1.65, p: [0, 1, 3, 14], hill: 0, giant: true, pow: [['mag', .4]] },
  { w: 2, name: 'Bonjour les écureuils', len: 260, v: [6.8, 7.6], gap: 1.6, p: [0, 2, 10], hill: 0 },
  { w: 2, name: 'Le passage étroit', len: 290, v: [7, 7.9], gap: 1.5, p: [1, 3, 4, 10], hill: .5, n: 3, tight: true },
  { w: 2, name: 'Le grand tronc', len: 310, v: [7.2, 8.2], gap: 1.45, p: [1, 2, 10, 11], hill: .6, n: 0, pow: [['mag', .5]] },
  { w: 2, name: 'Tous en boule', len: 330, v: [7.4, 8.5], gap: 1.4, p: [3, 5, 10, 13], hill: .6, n: 5, tight: true, pow: [['star', .55]] },
  { w: 2, name: 'La boule des écureuils', len: 320, v: [8, 9], gap: 1.55, p: [0, 1, 3, 10], hill: 0, giant: true, pow: [['mag', .35]] },
  { w: 3, name: 'Sous la glace', len: 300, v: [7.2, 8.2], gap: 1.5, p: [0, 2, 4], hill: 0 },
  { w: 3, name: 'Les pingouins', len: 320, v: [7.3, 8.4], gap: 1.45, p: [2, 3, 4, 6], hill: 0, pow: [['mag', .5]] },
  { w: 3, name: 'Les poissons volants', len: 330, v: [7.4, 8.6], gap: 1.45, p: [2, 4, 5, 7], hill: 0, pow: [['star', .45]] },
  { w: 3, name: 'Le grand lac', len: 350, v: [7.6, 8.9], gap: 1.35, p: [3, 4, 6, 8], hill: 0, pow: [['mag', .4]] },
  { w: 3, name: 'Le gros poisson', len: 340, v: [8.2, 9.3], gap: 1.5, p: [0, 3, 4, 7], hill: 0, giant: true, pow: [['star', .5]] },
  { w: 4, name: 'Le premier tremplin', len: 300, v: [7.4, 8.4], gap: 1.45, p: [0, 2, 7], hill: 1, n: 0 },
  { w: 4, name: 'Slalom', len: 330, v: [7.6, 8.8], gap: 1.4, p: [2, 3, 7, 8], hill: 1, n: 1 },
  { w: 4, name: 'Haut et bas', len: 360, v: [7.9, 9.1], gap: 1.3, p: [1, 4, 7, 8, 11], hill: 1.2, n: 3, pow: [['star', .5]] },
  { w: 4, name: 'Le défilé', len: 390, v: [8.1, 9.4], gap: 1.25, p: [3, 4, 5, 8, 10], hill: 1.1, n: 6, tight: true, pow: [['mag', .3]] },
  { w: 4, name: 'Avalanche', len: 370, v: [8.8, 10], gap: 1.45, p: [0, 1, 3, 7, 11], hill: .8, n: 5, giant: true, pow: [['star', .5]] },
  { w: 5, name: 'Des yeux dans la nuit', len: 340, v: [7.9, 9], gap: 1.35, p: [0, 2, 6], hill: .5, n: 0 },
  { w: 5, name: 'Le bal des sapins', len: 380, v: [8.2, 9.5], gap: 1.25, p: [3, 6, 8, 12], hill: .7, n: 2, tight: true, pow: [['mag', .4]] },
  { w: 5, name: 'Un seul passage', len: 410, v: [8.5, 9.9], gap: 1.2, p: [4, 6, 9, 11], hill: .8, n: 4, pow: [['star', .6]] },
  { w: 5, name: 'Le grand mélange', len: 450, v: [8.8, 10.4], gap: 1.1, p: [5, 6, 7, 8, 10, 12, 13], hill: 1, n: 7, tight: true, pow: [['mag', .25], ['star', .65]] },
  { w: 5, name: 'La dernière boule', len: 460, v: [9.4, 11], gap: 1.3, p: [1, 3, 6, 7, 11], hill: .8, n: 9, giant: true, pow: [['star', .35], ['mag', .7]] }
].map((l, i) => ({ hill: 0, n: 0, pow: [], ...l, i, seed: 1000 + i * 77, ph: i * 1.9 }));
const ENDLESS = { endless: true, w: 0, len: 1e6, hill: 1, n: 0, tight: true, gap: 1, ph: 0, pow: [], seed: 0 };

const HATS = [
  { id: 'rouge', name: 'Bonnet rouge', cost: 0, c: '#d41822', c2: '#a80f1b' },
  { id: 'bleu', name: 'Bonnet bleu', cost: 40, c: '#2a78c8', c2: '#f4f1ea' },
  { id: 'vert', name: 'Bonnet vert', cost: 60, c: '#3c9a4c', c2: '#ffd23e' },
  { id: 'lapin', name: 'Oreilles de lapin', cost: 120, c: '#f3eee6', c2: '#f2a7b3' },
  { id: 'magie', name: 'Chapeau de magicien', cost: 180, c: '#2b2533', c2: '#d41822' },
  { id: 'sapin', name: 'Chapeau sapin', cost: 240, c: '#2f7450', c2: '#ffd23e' },
  { id: 'viking', name: 'Casque viking', cost: 320, c: '#a9b3bd', c2: '#fff1dc' },
  { id: 'roi', name: 'Couronne', cost: 450, c: '#ffc52e', c2: '#d41822' }
];
const SCARVES = [
  { id: 'rouge', name: 'Écharpe rouge', cost: 0, c: ['#d41822'] },
  { id: 'bleue', name: 'Écharpe bleue', cost: 40, c: ['#2a78c8'] },
  { id: 'verte', name: 'Écharpe verte', cost: 60, c: ['#3c9a4c'] },
  { id: 'sucre', name: "Sucre d'orge", cost: 130, c: ['#d41822', '#fff6ea'] },
  { id: 'abeille', name: 'Abeille', cost: 200, c: ['#ffc52e', '#3a2a20'] },
  { id: 'arc', name: 'Arc-en-ciel', cost: 350, c: ['#e23b3b', '#f59331', '#ffd23e', '#4caf50', '#2a78c8', '#8e4fc0'] }
];
