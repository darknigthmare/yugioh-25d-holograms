import { allVenues, allLoadouts, playableDecks, cityEntry } from './StarCircuit.js';
import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { getContinuousFieldSpellStatModifier } from '../core/ClassicFieldSpellEffects.js';
import { calculateBattleOutcome } from '../core/BattleEngine.js';

// Each opponent leaves the arena after their first defeat. They can still
// be invited to a rematch there. The excursion never moves a Duel ticket,
// changes a stake, grants cards or changes the selected Deck.
const conditions=['Matin','Crépuscule','Nuit','Averse'];
const post=(x,z,title,angle=0)=>({x,z,title,angle});
const west=Math.PI/2,east=-west,back=Math.PI;
const club=(x,z)=>post(x,z,'Club de Duel',x<0?west:east);
const museum=(x,z)=>post(x,z,'Hall du musée',west);
const hall=(x,z)=>post(x,z,'Salle des horloges',east);
const dome=(x,z)=>post(x,z,'Dôme des finales');
const port=(x,z)=>post(x,z,'Atelier des marées',back);
const greenhouse=(x,z)=>post(x,z,'Serre des prismes',back);
const westPier=(x,z)=>post(x,z,'Cadran des marées');
const eastPier=(x,z)=>post(x,z,'Observatoire');
const gardens=(x,z)=>post(x,z,'Jardins de verre');
const quays=(x,z)=>post(x,z,'Port des lanternes');
const boulevard=(x,z)=>post(x,z,'Boulevard des finales');
const market=(x,z)=>post(x,z,'Place centrale');
const school=(x,z)=>post(x,z,x<0?'Cour des origines':'Cour de l’Extra Deck',back);
const schedule=[
  [market(-6,2),school(-28,33),club(-5,25),club(-5,25)],
  [school(-37,33),market(-6,11),westPier(-65,16),club(-6,34)],
  [market(6,11),eastPier(65,17),school(37,33),club(6,34)],
  [museum(-27,-3.18),westPier(-55,18),club(-6,42),museum(-27,-3.18)],
  [hall(23,4),club(5,25),eastPier(55,20),hall(23,4)],
  [boulevard(-6,-11),westPier(-64,23),quays(-124,1),museum(-23,4)],
  [eastPier(55,15),boulevard(6,-6),gardens(124,0),hall(23,-4)],
  [dome(4,-23),club(6,42),boulevard(-6,-13),dome(4,-23)],
  [quays(-125,-6),quays(-127,7),westPier(-55,24),port(-124,24)],
  [port(-116,24),quays(-116,7),quays(-125,11),port(-116,24)],
  [gardens(125,-6),gardens(116,7),eastPier(64,24),greenhouse(124,24)],
  [greenhouse(116,24),gardens(125,11),gardens(116,9),greenhouse(116,24)]
];
export const periods=['day','sunset','night','rain'];
export const periodTitle=key=>conditions[periods.indexOf(key)];
export const meetingPeriod=(night,weather)=>weather==='rain'?'rain':
  night>=.74?'night':night>=.378?'sunset':'day';
export const collected=(state,i)=>!!state.sparring?.includes(i);

const places=schedule.map((stops,i)=>stops.map(({x,z,title:quarter,angle},j)=>{
  const v=allVenues[i];
  const stand={x:x+2.25*Math.round(Math.sin(angle)),z:z+2.25*Math.round(Math.cos(angle))};
  return {x,z,quarter,stand,angle,kind:'meeting',period:periods[j],
    id:'spar-'+i,index:i,title:v.opponent.opponentName,venue:v};
}));

export function meetings(state,period){
  const n=periods.indexOf(period);
  if(n<0||!state?.history?.length)return [];
  const mask=new Set();
  for(const row of state.history){
    if(row.winner!=='player')continue;
    const venue=cityEntry(row.id)?.venue;
    if(venue?.heat||venue?.flight||venue?.locator)continue;
    const index=venue?.index;
    if(index<places.length)mask.add(index);
    if(mask.size===places.length)break;
  }
  return places.flatMap((p,i)=>mask.has(i)?[p[n]]:[]);
}

const celtic=91152256,masaki=44287299,axe=48305365,rock=13039848,vorse=14898066;
const jinn=97590747,elf=15025844,ox=5053103,gator=64428736;
const skull=70781052,dark=46986414,baby=88819587,blue=89631139,red=74677422;
const beaver=32452818,demon=41392891,saggi=66602787;
const forest=87430998,yami=59197169,sogen=86318356,waste=23424603,mountain=50913601;

// Deck, player, targets (negative for Defense Position), active opposing
// Field, objective. All monsters in these exercises are Normal Monsters.
const rounds=[
  [0,celtic,masaki,-rock,0,'hit',
    'Quand j’ai reçu mon gant, j’ai cru qu’une étoile valait une victoire. Le premier soir, je n’avais déjà plus rien. Tu me remontres ton attaque ?'],
  [0,vorse,skull,-celtic,sogen,'break',
    'Je plie mes affiches au premier coup de sifflet. Celle de Sogen reste ouverte. Regarde quel monstre change de force avant de frapper.'],
  [4,axe,-rock,ox,waste,'trade',
    'À la fontaine, les reflets inversent les positions. Un monstre à l’horizontale ne livre pas le même combat que son voisin.'],
  [0,jinn,-elf,-beaver,waste,'break',
    'Le musée conserve le tout premier écran de Duel. Sa ligne rouge, c’était le seuil de défense. Une seule attaque la franchit.'],
  [0,skull,dark,-saggi,yami,'trade',
    'Le dernier carillon se règle à deux. Il nous faut deux attaques de force égale. Yami va changer les deux camps.'],
  [0,blue,red,-blue,mountain,'hit',
    'Du jardin, je voyais deux ombres de dragons courir sur la verrière. Une seule ligne de tir permet de toucher mes LP.'],
  [4,celtic,baby,-gator,mountain,'break',
    'Le portillon lit le disque de Duel en une seconde. Garde ton monstre en jeu et ouvre la voie pour passer avec moi.'],
  [0,dark,skull,-elf,yami,'trade',
    'Les gradins sont vides, on peut se l’avouer. Mon combat préféré s’est terminé sans aucun monstre debout. Fais pareil.'],
  [2,rock,celtic,-demon,waste,'hit',
    'Le contrôleur a perdu le compte des billets en surveillant nos LP. Trouve de quoi faire bouger son compteur.'],
  [5,celtic,-celtic,celtic,waste,'trade',
    'Deux exemplaires de la même carte, deux positions. Montre-moi le combat qui efface deux monstres d’un coup.'],
  [4,axe,ox,-gator,forest,'break',
    'Ici, on voit les lucioles jusque dans les cartes. Deux Types différents brillent dans cette main. Compare leur force sous les arbres.'],
  [1,ox,vorse,-axe,sogen,'break',
    'La dernière couleur du prisme n’apparaît que si ta projection résiste. Détruis une de mes cartes et garde la tienne.']
];
export const missions={
  hit:'Infligez des dommages de combat aux LP adverses.',
  break:'Détruisez un monstre sans perdre le vôtre.',
  trade:'Détruisez les deux combattants dans la même attaque.'
};
export function success(goal,r){
  if(goal==='trade')return r.attackerDestroyed&&r.defenderDestroyed;
  if(goal==='break')return !r.attackerDestroyed&&r.defenderDestroyed;
  return goal==='hit'&&r.defenderDamage>0;
}
const matches=[];
function take(list,code,field){
  const entry=list.find(c=>Number(c.id)===Math.abs(code));
  const src=getLocalCardImagePath(entry?.id,'small');
  if(!entry||!src||entry.type!=='Normal Monster'&&entry.race!=='Field')throw new Error('Carte de rencontre absente · '+code);
  const position=code<0?'defense':'attack';
  const bonuses=field?getContinuousFieldSpellStatModifier(entry,field):{atk:0,def:0};
  return {...entry,src,position,baseAtk:entry.atk,baseDef:entry.def,atk:entry.atk+bonuses.atk,def:entry.def+bonuses.def};
}
export function streetMatch(index){
  if(!Number.isInteger(index)||!rounds[index])return null;
  if(matches[index])return matches[index];
  const [slot,a,d1,d2,effect,goal,line]=rounds[index];
  const deck=allLoadouts[slot][0], id='city-'+index+'-'+deck;
  const {player,opponent}=playableDecks(id);
  const field=effect?take(opponent.mainDeck,effect):null;
  const attacker=take(player.mainDeck,a,field);
  const defenders=[d1,d2].map(n=>take(opponent.mainDeck,n,field));
  return matches[index]={id,index,deck,goal,line,attacker,defenders,field};
}
export function combatPreview(match,i){
  const card=c=>({position:c.position,getAtk:()=>c.atk,getDef:()=>c.def});
  const result=calculateBattleOutcome(card(match.attacker),card(match.defenders[i]));
  return {result,won:success(match.goal,result)};
}

export function recordMeeting(state,place,duel){
  if(!place||!places[place.index]?.includes(place)||!meetings(state,place.period).includes(place))return false;
  const x=streetMatch(place.index);
  if(!duel?.result||duel.attacker!==x.attacker||duel.field!==x.field)return false;
  const choice=x.defenders.indexOf(duel.defender);
  if(choice<0)return false;
  const expected=combatPreview(x,choice);
  if(!expected.won||!Object.entries(expected.result).every(([k,v])=>duel.result[k]===v))return false;
  if(!collected(state,place.index))(state.sparring??=[]).push(place.index);
  return true;
}
