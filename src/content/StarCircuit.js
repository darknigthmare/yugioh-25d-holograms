import { districtOf, districtWalkable, districtPath, validDiscoveries } from './StarTransit.js';
import { replayChecksum } from '../core/native/NativeDuelReplay.js';
import { getMission, buildMissionDecks } from './SoloCampaign.js';

// Tournament entries reference unmodified, strict local Decks. The missions
// and medal prerequisites of the original solo campaign stay independent.
export const CIRCUIT_KEY = 'ygo_star_circuit_v1';
export const loadouts = [
  ['tribute-investment','Sacrifice','Magicien Sombre et Dragon Blanc aux Yeux Bleus'],
  ['ritual-balance','Rituel','Soldat du Lustre Noir et son Rituel'],
  ['three-dragons','Fusion','Les trois Dragons Blancs et Polymérisation']
];
export const techniques = {
  'tribute-investment': {stat:'tributeSummons', action:'Sacrifice', finish:'Couronne d’ambre'},
  'ritual-balance': {stat:'ritualSummons', action:'Rituelle', finish:'Sceau de jade'},
  'three-dragons': {stat:'fusionSummons', action:'Fusion', finish:'Trinité de saphir'}
};
export function hasFinish(state,deck) {
  return deck==='classic' || state.history.some(row=>row.signature && cityEntry(row.id)?.deck===deck);
}
export const venues = [
  ['first-formation',0,4,'Parvis des écrans','Le dernier train quitte la gare à minuit. Il ne s’arrête qu’une fois, sous la coupole des finales.','Une ligne apparaît sous ton pouce. Elle suit les rails du monorail.'],
  ['hold-the-line',-12,11,'Marché de nuit','J’ai vu passer le train vide. Son conducteur cherche encore les six balises de la ville.','Un second tracé enjambe les étals et plonge dans une galerie.'],
  ['terrain-reading',12,11,'Place des fontaines','Dans le reflet, regarde les fenêtres éteintes. Elles indiquent le prochain arrêt.','Une rangée de fenêtres s’éclaire. Sur le plan, une autre voie prend forme.'],
  ['tribute-investment',-25,0,'Hall du musée','Ici repose le premier gant du tournoi. Il avait dix alvéoles, comme le tien.','Le socle projette un fragment du plan directement sur ton gant.'],
  ['synchronization',25,0,'Salle des horloges','À la dernière sonnerie, toutes les horloges de cette salle s’arrêtent. Seuls les rails restent allumés.','La petite aiguille pivote vers le nord. Un nouveau trait d’or se dessine.'],
  ['ritual-balance',-12,-11,'Jardin suspendu','Là-haut, on entend la foule avant même de voir la piste. Prouve que tu peux tenir devant elle.','Un signal descend des gradins et se grave sur ton gant.'],
  ['measured-resistance',12,-11,'Gare aérienne','Le plan est complet. Une seule place reste dans la rame qui monte vers la coupole. Je ne la céderai pas.','Les portillons se lèvent. À travers le verre, tu vois l’arène s’ouvrir au nord.'],
  ['adaptive-finale',0,-25,'Dôme des finales','Tu as rassemblé les six fragments et rempli le gant. Dans cette arène, personne ne mise plus rien. Le titre se gagne en un Duel.','Minuit. Le dernier train traverse enfin la ville. Sous la coupole, les dix étoiles du gant se reflètent sur chaque façade.']
].map(([id,x,z,title,brief,after],index)=>({id,x,z,title,brief,after,index,opponent:getMission(id)}));
export const rounds = venues.map((v,i)=>i<6?'Qualifications':i===6?'Demi-finale':'Finale');
const entries = new Map();
for (const v of venues) {
  for (const [deck] of loadouts) {
    const id = 'city-'+v.index+'-'+deck;
    const player = getMission(deck);
    entries.set(id, Object.freeze({id, venue:v, deck, title:v.title, opponentName:v.opponent.opponentName,
      aiDifficulty:v.index>=6?'hard':v.opponent.aiDifficulty, firstPlayerId:v.index%2?'opponent':'player',
      playerDeck:player.playerDeck, playerExtraDeck:player.playerExtraDeck,
      opponentDeck:v.opponent.opponentDeck, opponentExtraDeck:v.opponent.opponentExtraDeck}));
  }
}
export const cityEntry = id=>entries.get(id);
export function playableMission(id) { return cityEntry(id) || getMission(id); }
export function playableDecks(id) {
  const match=cityEntry(id);
  if (!match) return buildMissionDecks(id);
  return {player:buildMissionDecks(match.deck).player,opponent:buildMissionDecks(match.venue.id).opponent};
}

export const gate = v => ({x:v.x, z:v.z+2.25});
export const start = {x:0,z:10};
export const distance = (a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function accessible({x,z},champion=false) {
  if(!Number.isFinite(x)||!Number.isFinite(z)) return false;
  const d=districtOf({x});
  if(d.index) return districtWalkable({x,z},d,champion);
  return (Math.abs(x)<=17.6 && Math.abs(z)<=17.6)
    || (Math.abs(x)<=28.5 && (Math.abs(z)<=3.4 || (Math.abs(x)>=19 && Math.abs(z)<=6.4)))
    || (z>=-28.5 && z<=0 && (Math.abs(x)<=3.4 || (z<=-19 && Math.abs(x)<=6.4)));
}
export function streetMove(p,dx,dz,champion=false) {
  const x = accessible({x:p.x+dx,z:p.z},champion) ? p.x+dx : p.x;
  return {x,z:accessible({x,z:p.z+dz},champion) ? p.z+dz : p.z};
}
function doors(p) {
  if(Math.abs(p.x)>17) return [{x:p.x,z:0},{x:16*Math.sign(p.x),z:0}];
  if(p.z < -17) return [{x:0,z:p.z},{x:0,z:-16}];
  return [];
}
export function cityRoute(p,q,champion=false) {
  if(!accessible(p,champion)||!accessible(q,champion)) return [];
  const d=districtOf(p);
  if(d!==districtOf(q)) return [];
  if(d.index) return districtPath(p,q,d);
  const path=[...doors(p),...doors(q).reverse(),q];
  // Skip detours if both points are already in the same room.
  if((Math.sign(p.x)===Math.sign(q.x)&&Math.min(Math.abs(p.x),Math.abs(q.x))>=19)
    || Math.max(p.z,q.z)<=-19) return [q];
  return path;
}
export function freshCircuit(){
  return {stars:2, fragments:[], semi:false, champion:false, restarts:0, history:[],
    discoveries:[], finish:'classic', lastGain:0, intro:false, spot:{...start}, deck:loadouts[0][0]};
}
export function unlocked(state,v) {
  return v.index<6 || (v.index===6 ? state.stars===10 && state.fragments.length===6 : state.semi);
}
export function nextVenue(state) {
  return venues.find(v=>!state.fragments.includes(v.index)&&v.index<6)
    || (state.stars<10?venues[0]:state.semi?venues[7]:venues[6]);
}
export function validStake(entry,stake,state) {
  if (!entry || !Number.isInteger(stake)) return false;
  if (entry.venue.index>=6 || state?.semi) return stake===0;
  // Decoding an isolated save precedes checking the current standings.
  return stake===1 || stake===2 || (!state && stake===0);
}
export function circuitRevision(state) {
  return replayChecksum(JSON.stringify(state.history));
}
export function canPlay(state,entry,{stake,round,resultId,revision}){
  return Boolean(state && validStake(entry,stake,state) && unlocked(state,entry.venue) && stake<=state.stars &&
    round===state.history.length && revision===circuitRevision(state) && typeof resultId==='string' && /^[a-zA-Z0-9._:-]{1,128}$/.test(resultId)
    && !state.history.some(row=>row.resultId===resultId));
}
// Only outcomes from the native game enter the ledger. The importer replays
// the same transitions. It never trusts a submitted total or championship flag.
function apply(state,entry,stake,winner){
  const i=entry.venue.index;
  if(winner==='draw') return 'Égalité. La mise est rendue.';
  if(i>=6) {
    if(winner==='opponent') return 'Qualification conservée. Tu peux reprendre ce Duel.';
    if(i===6){ state.semi=true; return 'Le Dôme des finales est ouvert.'; }
    state.champion=true;
    return 'Titre remporté · Champion de la Cité.';
  }
  if(winner==='opponent'){
    if(state.semi) return 'Épreuve libre. Ton accès au Dôme est acquis.';
    state.stars-=stake;
    if(state.stars>0) return 'Mise perdue. Il reste '+state.stars+' ★.';
    state.stars=2; state.fragments=[]; state.restarts++;
    return 'Gant vide. Nouvelle inscription avec 2 ★ et un plan vierge.';
  }
  if(state.semi) return 'Épreuve libre. Titre et qualifications conservés.';
  const novel=!state.fragments.includes(i);
  if(novel) state.fragments.push(i);
  state.stars=Math.min(10,state.stars+stake);
  return (novel?'Fragment obtenu. ':'')+state.stars+'/10 ★ · '+state.fragments.length+'/6 fragments.';
}
function append(state,row,seen){
  const {id,stake,resultId,winner}=row||{}, entry=cityEntry(id);
  if(!entry || !validStake(entry,stake,state) || stake>state.stars || !unlocked(state,entry.venue)
    || !['opponent','player','draw'].includes(winner) || typeof resultId!=='string'
    || !/^[a-zA-Z0-9._:-]{1,128}$/.test(resultId) || seen.has(resultId)) return null;
  if (row.signature!==undefined && (winner!=='player' || !Number.isSafeInteger(row.signature) || row.signature<1)) return null;
  const before=state.stars;
  const award=row.signature && !hasFinish(state,entry.deck);
  seen.add(resultId);
  const item={id,stake,resultId,winner};
  if(row.signature) item.signature=row.signature;
  state.history.push(item);
  const summary=apply(state,entry,stake,winner);
  state.lastGain=winner==='player' ? Math.max(0,state.stars-before) : 0;
  if(!award) return summary;
  state.finish=entry.deck;
  return summary+' Finition obtenue et équipée · '+techniques[entry.deck].finish+'.';
}
export function settle(state,ticket,winner,facts) {
  const entry=cityEntry(ticket.id);
  if(!canPlay(state,entry,ticket)) return null;
  const count=facts?.[techniques[entry.deck].stat];
  const signature=winner==='player' && facts?.resultId===ticket.resultId && Number.isSafeInteger(count) && count>0 ? count : undefined;
  return append(state,{...ticket,winner,signature},new Set());
}
export function encodeCircuit(state) {
  const {history,spot,deck,intro,discoveries,finish}=state;
  return JSON.stringify({format:'star-circuit',version:1,history,spot,deck,intro,discoveries,finish});
}
export function readCircuit(text) {
  if(text===null) return freshCircuit();
  try {
    if(typeof text!=='string'||text.length>2_000_000) return null;
    const data=JSON.parse(text);
    if(data?.format!=='star-circuit'||data.version!==1||!Array.isArray(data.history)
      || !data.spot || typeof data.intro!=='boolean'
      || !loadouts.some(([id])=>id===data.deck)) return null;
    const {discoveries=[],finish='classic'}=data;
    if(!validDiscoveries(discoveries))return null;
    const state=freshCircuit(), seen=new Set();
    for(const row of data.history) if(!append(state,row,seen)) return null;
    if(!accessible(data.spot,state.champion)||!hasFinish(state,finish)) return null;
    return {...state,discoveries,finish,intro:data.intro,deck:data.deck,spot:{x:data.spot.x,z:data.spot.z}};
  } catch { return null; }
}
