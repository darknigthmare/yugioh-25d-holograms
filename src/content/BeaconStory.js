import { clipFloor,covered } from './WalkSegments.js';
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
// The berth is a point on the accessible quay, not a blocking story post.
// In particular, a pre-existing save can be standing on its exact coordinates.
export const pier = {id:'star-pier',kind:'pier',region:0,x:0,z:13.6,title:'Ponton de la Cité'};
export const stops = [...destinations,pier];
export const endings = {
  dawn: ['Le grand feu', 'Une colonne d’or fend la brume. Les deux navires entrent au port. Sur la jetée, le cadet reconnaît enfin son frère. Dès demain, il faudra monter la garde.'],
  tide: ['La voie des bâtisseurs', 'Trois éclats, puis la nuit. Sous la mer, les balises dessinent une route que seuls les pilotes du port connaissent. Les deux équipages rentrent. Cette fois, la garde peut dormir.']
};
export const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
export function landAt(point) {
  return islands.findIndex(i => distance(i, point) <= radius);
}
const spans=bridges.map(({x,z,angle,length})=>({
  x,z,c:Math.cos(angle),s:Math.sin(angle),left:-2.12,right:2.12,top:-length/2,bottom:length/2
}));
const blockers=[
  ...islands.flatMap(i=>[-1,1].map(s=>({x:i.x+s*3.95,z:i.z,r:1.15}))),
  ...destinations.map(d=>({x:d.x,z:d.z,r:d.kind==='duel'?.85:1.15,post:true}))
];

function blocked(x,z,d){
  const squared=(x-d.x)**2+(z-d.z)**2;
  return d.post?squared<=d.r*d.r:squared<d.r*d.r;
}
export function walkable(p) {
  if(landAt(p)<0&&!spans.some(b=>{
    const x=p.x-b.x,z=p.z-b.z;
    return Math.abs(x*b.c-z*b.s)<=b.right&&Math.abs(x*b.s+z*b.c)<=b.bottom;
  }))return false;
  return !blockers.some(d=>blocked(p.x,p.z,d));
}

export function approach(d) {
  return { x:d.x, z:d.z + (d===pier?-1.42:2.25) };
}

// Sampling ten points misses short excursions into the sea at an oblique
// abutment. Clip against the round islands and the three rotated decks.
function clearSegment(p,q) {
  const dx=q.x-p.x,dz=q.z-p.z,len2=dx*dx+dz*dz;
  if(!len2)return walkable(p);
  for(const d of blockers){
    const t=Math.max(0,Math.min(1,((d.x-p.x)*dx+(d.z-p.z)*dz)/len2));
    if(blocked(p.x+t*dx,p.z+t*dz,d))return false;
  }
  const ground=[];
  for(const island of islands){
    const x=island.x-p.x,z=island.z-p.z;
    const u=(x*dx+z*dz)/len2;
    const chord2=radius*radius-(x*dz-z*dx)**2/len2;
    if(chord2<0)continue;
    const half=Math.sqrt(chord2/len2);
    if(u-half<=0&&u+half>=1)return true;
    if(u+half>=0&&u-half<=1)ground.push({start:u-half,end:u+half});
  }
  for(const b of spans){
    const x=p.x-b.x,z=p.z-b.z;
    const local={x:x*b.c-z*b.s,z:x*b.s+z*b.c};
    const span=clipFloor(local,dx*b.c-dz*b.s,dx*b.s+dz*b.c,b);
    if(span)ground.push(span);
  }
  return covered(ground);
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
  const state={ version:1, intro: data.intro === true, found, ending,
    spot: valid ? { x:spot.x,z:spot.z } : {x:0,z:10.7} };
  for (const {archive,route,delivered} of errandsOf({found,letters:data.letters})) {
    if (!route) continue;
    state.letters??={};
    state.letters[archive.id]={post:route.post.id,delivered};
  }
  if(data.morning===true && finalWatch(state)) state.morning=true;
  return state;
}

// A letter can be redirected at its archive until a recipient accepts it.
// Its keepsake is narrative and never grants cards, medals or Duel access.
export const errands = [
  {
    title:'Les absents', prompt:'Deux passagers manquent au registre du bac. À qui confier leurs noms ?',
    routes:[
      { post:posts[0], action:'Prévenir les familles', reward:'Ruban de la jetée',
        answer:'Mon frère a cousu les noms dans ce ruban. Il les portait pour qu’on ne les oublie pas. Garde-le.',
        later:'Les familles ont noué des rubans de couleur au bout de chaque ponton.' },
      { post:posts[2], action:'Corriger le registre', reward:'Sceau des remparts',
        answer:'Je reconnais les deux noms. On les avait rayés à la fermeture du port. Ce sceau atteste leur passage.',
        later:'Le nouveau registre compte enfin tous les passagers.' }
    ]
  },
  {
    title:'Un écho de trop', prompt:'La plaque vibre quand la cloche sonne. Une troisième note se cache sous les deux premières.',
    routes:[
      { post:posts[5], action:'Accorder les cloches', reward:'Diapason en verre',
        answer:'La troisième note vient du fond du jardin. Tiens le diapason près de ton oreille. Tu entends les racines chanter ?',
        later:'Les cloches des deux navires jouent désormais le même accord.' },
      { post:posts[6], action:'Localiser la source', reward:'Fragment de balise',
        answer:'Sous chaque dalle, il y a une balise. Celle-ci répond encore au passage des navires. Emporte ce fragment.',
        later:'La sentinelle a dégagé les balises enfouies dans le jardin.' }
    ]
  },
  {
    title:'La signature effacée', prompt:'Une empreinte de cire subsiste au bas de l’ordre de fermeture. Où la porter ?',
    routes:[
      { post:posts[10], action:'Retrouver les témoins', reward:'Tresse de chanvre',
        answer:'Les hommes du filet ont vu passer le dernier messager. Sa corde portait cette tresse. Le nœud désigne la citadelle.',
        later:'Sur la digue, les témoins ont repris leur tour de garde.' },
      { post:posts[11], action:'Faire lever le secret', reward:'Clef du conseil',
        answer:'C’est mon empreinte. Ouvre la salle du conseil avec cette clef. Les prochains ordres y seront lus devant tous.',
        later:'La salle du conseil est restée ouverte toute la nuit.' }
    ]
  }
].map((quest,i)=>({...quest, archive:archives[i]}));

export function errandsOf(state) {
  return errands.map(quest=>{
    const {archive,routes}=quest;
    const discovered=state.found.includes(archive.id);
    const letter=discovered && state.letters?.[archive.id];
    const route=routes.find(item=>item.post.id===letter?.post);
    const delivered=!!route && letter.delivered===true;
    return {...quest,discovered,route,delivered,target:route && !delivered ? route.post : archive};
  });
}
export function sendLetter(state,archive,index) {
  const quest=errandsOf(state).find(item=>item.archive===archive);
  const route=quest?.routes[index];
  if(!quest?.discovered || quest.delivered || !route?.post) return false;
  state.letters??={};
  state.letters[archive.id]={post:route.post.id,delivered:false};
  return true;
}
export function receiveLetter(state,post) {
  const quest=errandsOf(state).find(item=>item.route?.post===post && !item.delivered);
  if(!quest) return false;
  state.letters[quest.archive.id].delivered=true;
  return true;
}

const afterword=[
  ['Mon frère est rentré. À présent, on veille ensemble.','Mon frère dort depuis l’aube. Pour la première fois, le quai est silencieux.'],
  ['Les remparts brillent de nouveau. On entend les mouettes avant de les voir.','On apprend à reconnaître les bacs à leur sillage. Même sans feu, aucun ne nous échappe.'],
  ['Je vais chercher une autre source pour les lentilles. On a besoin de nos réserves.','Le rempart a retrouvé sa dernière cellule. Je vais en profiter pour ouvrir la porte basse.'],
  ['J’ai dessiné le chenal pour les novices. Le premier cours commence à marée basse.','J’ai effacé le chenal de la carte publique. Seuls nos pilotes auront le tracé.'],
  ['Le jardin a repris ses couleurs au premier rayon du phare.','Viens voir les fleurs cette nuit. Elles s’ouvrent quand le grand feu s’éteint.'],
  ['On a fait fondre l’ancienne cloche. La nouvelle sonnera chaque fois qu’un bac rentre à quai.','Nous testons des signaux plus discrets. Sous l’eau, une seule note franchit tout le détroit.'],
  ['J’ai brisé le second sceau. Les registres du port sont ouverts aux familles.','Je garde les codes du chenal. La citadelle m’a confié le second sceau.'],
  ['La ligne reste ouverte entre nos îles, de jour comme de nuit.','Les bâtisseurs ont remis leurs câbles en état. Ils peuvent nous prévenir sans allumer le phare.'],
  ['Nous assurerons la garde avec les équipages du bac. Chacun prendra son quart.','Le chenal est invisible depuis le large. Nous pouvons rentrer au jardin.'],
  ['Les vannes suivent les marées, maintenant. Plus jamais on ne les fermera sur un équipage.','Les balises déclenchent les vannes à l’approche du bac. J’ai enfin les mains libres.'],
  ['On répare la digue sous la lumière du phare. Les bâtisseurs ont voulu travailler avec nous.','Le filet est rangé. Les bâtisseurs savent retrouver leur chemin, même dans la brume.'],
  ['Nous voterons demain le partage des tours de garde. Je te réserve une place.','J’ai confié la garde du chenal aux bâtisseurs. La citadelle ne décidera plus seule.']
];
export function postscript(state,post) {
  if(!state.ending) return '';
  const route=errandsOf(state).find(q=>q.delivered && q.route.post===post)?.route;
  return [afterword[post.index][state.ending==='tide'?1:0],route?.later].filter(Boolean).join(' ');
}
export function finalWatch(state) {
  const quests=errandsOf(state);
  if(!state.ending || !quests.every(q=>q.delivered)) return null;
  return ['Le premier matin', quests.map(q=>q.route.later).join(' ')+(state.ending==='dawn'
    ? ' Au lever du jour, le cadet vient prendre ta relève.' : ' Au lever du jour, le bac reprend la mer sans bruit.')];
}
