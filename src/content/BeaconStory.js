import { SOLO_MISSIONS, getMissionStatus } from './SoloCampaign.js';

// The campaign save is the only authority for duel victories. The travel
// notebook only knows about geography, discoveries and dialogue choices.
export const TRAVEL_KEY = 'ygo_beacons_v1';
export const islands = [
  { title: 'Les quais d’ambre', x: 0, z: 0, color: 0xffbb60, act: 'I', chapter: 'La traversée' },
  { title: 'Le jardin des échos', x: -30, z: -33, color: 0x7affed, act: 'II', chapter: 'Le signal perdu' },
  { title: 'La citadelle du ciel', x: 30, z: -33, color: 0xf1adff, act: 'III', chapter: 'Le dernier départ' }
];
export const radius = 15;
export const bridges = [[0, 1], [1, 2], [2, 0]].map(([i, j]) => {
  const a = islands[i], b = islands[j];
  const length = Math.hypot(a.x - b.x, a.z - b.z);
  return { x: (a.x+b.x)/2, z: (a.z+b.z)/2, length, angle: Math.atan2(b.x-a.x,b.z-a.z) };
});
const scripts = [
  ['Tu entends la cloche ? Le dernier bac tourne en rond dans la brume. Il y a mon frère à bord.',
    'Un Duel alimente une lentille du phare. Je tiens le premier poste. Aide-moi à le rallumer.',
    'Une lentille s’allume. Au large, le bac répond par un seul coup de cloche.'],
  ['La lumière ne tient pas. À chaque vague, le quai replonge dans le noir.',
    'Défends ta ligne. Il faut donner au verre le temps de chauffer.',
    'La seconde lentille tient. On distingue des silhouettes sur le pont du bac.'],
  ['Ce phare brûle nos réserves. Si je lui cède la dernière cellule, les remparts vont s’éteindre.',
    'Montre-moi que tu sais ce que coûte un Sacrifice.',
    'Le rempart s’éteint. Sur sa face intérieure apparaît un tracé à la craie.'],
  ['Regarde le tracé. Le courant a changé depuis le dernier relevé. Notre feu guide le bac droit sur les récifs.',
    'Aide-moi à corriger le cap. Il faut que le jardin nous entende.',
    'Le faisceau vire à l’ouest. Trois éclats répondent au-dessus du jardin.'],
  ['Les trois éclats ? C’est un appel de détresse. Le pilote ne voit plus le chenal.',
    'Il faut réunir les trois sources de lumière. Prends le Deck de Fusion.',
    'Les trois reflets se superposent. Une seconde ombre apparaît derrière le bac.'],
  ['Écoute bien. Deux cloches. Le bac remorque un autre navire.',
    'Leurs rythmes se décalent. Accorde les Niveaux pendant que je règle le signal.',
    'Deux coups résonnent à l’unisson. Le second navire est sans moteur.'],
  ['Ce bateau porte la marque des bâtisseurs. Il a disparu le soir où les phares ont été murés.',
    'Les registres sont sous deux sceaux de même Rang. On les ouvre ensemble ?',
    'Sous les sceaux, un ordre de fermeture signé de la citadelle.'],
  ['Le message est tronqué. Il manque la dernière ligne. Les archives des trois îles en gardent peut-être une trace.',
    'Rétablis la liaison avec la citadelle. Là-haut, quelqu’un nous doit une explication.',
    'Un câble vibre au-dessus des flots. La voix de l’Examinateur traverse la brume.'],
  ['J’étais là, le soir de la fermeture. Des vaisseaux suivaient le feu pour piller nos quais.',
    'Si tu veux ouvrir le port, prends d’abord ma relève. Le Rituel te donnera la garde du chenal.',
    'Un verrou tombe. Le bac attend à l’entrée du chenal, sa remorque à la dérive.'],
  ['On peut ouvrir le chenal pendant quelques battements. Après, les récifs seront à découvert.',
    'Trouve le bon intervalle entre les deux échelles. Je m’occupe des vannes.',
    'Les vannes s’ouvrent. La corde de remorquage se tend dangereusement.'],
  ['La corde vient de céder ! Le bac est libre, mais l’autre navire va heurter la digue.',
    'Tiens le poste. Je vais déployer le filet du port.',
    'Le filet arrête le navire à quelques mètres du mur. À bord, les bâtisseurs agitent une lanterne.'],
  ['C’est moi qui ai condamné le port. Je croyais les bâtisseurs perdus. Je ne laisserai personne décider seul cette fois.',
    'Remporte le dernier Duel et prends la commande du phare. Les deux navires attendent ton signal.',
    'Les douze lentilles sont alignées. Les voix des trois îles se taisent. À toi de donner le signal.']
];
const logs = [
  ['Le manifeste', '« Les deux équipages connaissent le code des abris. En cas de retour tardif, allumez… » Le reste a été arraché.'],
  ['La plaque de verre', 'Dans le verre, une consigne gravée à l’envers. « …les trois feux ensemble, puis laissez le feu central… »'],
  ['La dernière ligne', '« …s’éteindre. Les balises basses du chenal prendront le relais. » L’ordre de fermeture était provisoire.']
];
const offsets = [[1.8,5.6],[-8.4,.4],[8.4,.4],[0,-8.7]];
export const posts = SOLO_MISSIONS.map((mission, index) => {
  const region = Math.floor(index / 4), island = islands[region];
  const [dx,dz] = offsets[index%4];
  return { id: mission.id, index, region, x: island.x+dx, z: island.z+dz,
    title: mission.opponentName, mission, lines: scripts[index], kind: 'duel' };
});
export const archives = islands.map(({x,z}, region) => ({
  id: 'memory-'+region, kind: 'archive', region, x:x-8.3, z:z+8, title:logs[region][0], text:logs[region][1]
}));
export const beacon = { id:'beacon', kind:'ending', region:2, x:30, z:-33, title:'Le feu central' };
export const destinations = [...posts, ...archives, beacon];
export const endings = {
  dawn: ['Le grand feu', 'Une colonne d’or fend la brume. Les deux navires entrent au port. Sur la jetée, le cadet reconnaît enfin son frère. Dès demain, il faudra monter la garde.'],
  tide: ['La voie des bâtisseurs', 'Trois éclats, puis la nuit. Sous la mer, les balises dessinent une route que seuls les pilotes du port connaissent. Les deux équipages rentrent. Cette fois, la garde peut dormir.']
};
export const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
export function landAt(point) {
  return islands.findIndex(i => distance(i, point) <= radius);
}
export function walkable(p) {
  if (islands.some(i => Math.hypot(Math.abs(p.x-i.x)-3.95,p.z-i.z)<1.15)) return false;
  if (landAt(p) < 0 && !bridges.some(b => {
    const x = p.x-b.x, z = p.z-b.z, c = Math.cos(b.angle), s = Math.sin(b.angle);
    return Math.abs(x*c-z*s) <= 2.12 && Math.abs(x*s+z*c) <= b.length/2;
  })) return false;
  return destinations.every(d => distance(d,p) > (d.kind === 'duel' ? .85 : 1.15));
}

export function approach(d) {
  return { x:d.x, z:d.z + 2.25 };
}
function clearSegment(p,q) {
  for (let j=1; j<10; j++) {
    if (!walkable({x:p.x+(q.x-p.x)*j/10, z:p.z+(q.z-p.z)*j/10})) return false;
  }
  return true;
}
export function step(p, dx, dz) {
  for (const [x,z] of [[dx,dz], [dx,0], [0,dz]]) {
    if (!x && !z) continue;
    const next = { x:p.x+x, z:p.z+z };
    if (walkable(next) && clearSegment(p,next)) return next;
  }
  return p;
}

// A small grid is enough for the walk-to command. Diagonals must not
// cut across water or a post. The last approach always faces the duelist.
export function routeTo(start, destination) {
  const end = approach(destination);
  const candidates = [{...start}], seen = new Set();
  const stride = .75;
  for (let i=0; i<candidates.length; i++) {
    const p = candidates[i];
    if (distance(p,end) <= .66 && clearSegment(p,end)) {
      const route = [end];
      for (let v=p; v.prev; v=v.prev) route.push({x:v.x,z:v.z});
      return route.reverse();
    }
    for (let x=-1; x<=1; x++) for (let z=-1; z<=1; z++) {
      const next = {x:p.x+x*stride, z:p.z+z*stride};
      const key = Math.round(next.x/stride)*256+Math.round(next.z/stride);
      if (seen.has(key) || !walkable(next)) continue;
      if (x*z && (!walkable({x:p.x,z:next.z}) || !walkable({x:next.x,z:p.z}))) continue;
      if (!clearSegment(p,next)) continue;
      seen.add(key);
      candidates.push({...next,prev:p});
    }
  }
  return [];
}

export function nextPost(progress) {
  return posts.find(d => !getMissionStatus(progress,d.id).completed) ?? beacon;
}
export function travelState(raw, progress) {
  const data = raw?.version === 1 ? raw : {};
  const spot = data.spot;
  const valid = spot && Number.isFinite(spot.x) && Number.isFinite(spot.z) && walkable(spot);
  const found = archives.filter(d => Array.isArray(data.found) && data.found.includes(d.id)).map(d => d.id);
  const ending = nextPost(progress) === beacon && (data.ending === 'dawn' ||
    (data.ending === 'tide' && found.length === archives.length)) ? data.ending : null;
  return { version:1, intro: data.intro === true, found, ending,
    spot: valid ? { x:spot.x,z:spot.z } : {x:0,z:10.7} };
}
