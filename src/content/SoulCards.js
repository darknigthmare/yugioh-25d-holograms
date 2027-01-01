import {kingdomRecord,kingdomStages} from './DuelistKingdom.js';
// Narrative soul seals are not Duel Monsters cards and never enter a Deck.
// This optional recollection connects events of Duelist Kingdom to the city.
export const soulEncounters=Object.freeze([
 {id:'solomon',friendId:'solomon',friendName:'Solomon Muto',villainId:'pegasus',villainName:'Maximillion Pegasus',key:'soul-solomon-',host:3,mission:'tribute-investment',title:'Le souvenir de Grand-père',lessonId:'tribute-investment-1',lessonDeck:0,place:'kame',x:-40,z:0,
  call:'Yugi… rappelle-toi les cartes que tu connais. Prépare le Terrain avant de chercher une grande Invocation.',
  lesson:'Deux présences',source:'https://yugipedia.com/wiki/Solomon_Muto',canon:'Pegasus enferme l’âme de Solomon dans une carte avant le voyage au Royaume des Duellistes.'},
 {id:'mokuba',friendId:'mokuba',friendName:'Mokuba Kaiba',villainId:'pegasus',villainName:'Maximillion Pegasus',key:'soul-mokuba-',host:4,mission:'ritual-balance',title:'La voix de Mokuba',lessonId:'ritual-balance-1',lessonDeck:1,place:'kaibacorp',x:48,z:-112,
  call:'Mon frère viendra me chercher. En attendant, ne gaspille pas ce que tes cartes peuvent réunir.',
  lesson:'Du Cimetière au Rituel',source:'https://yugipedia.com/wiki/Mokuba_Kaiba',canon:'Pegasus capture l’âme de Mokuba dans une carte pendant le Royaume des Duellistes.'},
 {id:'kaiba',friendId:'kaiba',friendName:'Seto Kaiba',villainId:'pegasus',villainName:'Maximillion Pegasus',key:'soul-kaiba-',host:5,mission:'three-dragons',title:'Les trois Dragons de Kaiba',lessonId:'three-dragons-1',lessonDeck:2,place:'kaibacorp',x:42,z:-112,
  call:'La confiance ne remplace pas une combinaison. Réunis les trois Dragons et garde ton objectif en vue.',
  lesson:'Le troisième Dragon',source:'https://yugipedia.com/wiki/Seto_Kaiba',canon:'Après sa défaite contre Pegasus, l’âme de Seto est à son tour enfermée dans une carte.'}
].map(v=>Object.freeze(v)));
export const soulCaptives=soulEncounters;
export const soulSaveKey='ygo_soul_cards_v1';
export const soulNarrativeFormat='soul-seal';
const ids=soulEncounters.map(s=>s.id);
const decks=['tribute-investment','ritual-balance','three-dragons','synchronization','rank-four','link-exchange'];
const commandPattern=/^(?:[0-9]{1,3}-[0-9]{1,2}|zone-[0-6]|ok|yes|no)$/;
export const soulEncounter=id=>soulEncounters.find(s=>s.id===id)||null;
export function freshSoulCards(){return {heard:[],proofs:{},attempts:{}};}
export function parseSoulCards(raw){
 try{
  const data=typeof raw==='string'?JSON.parse(raw):raw;
  if(data?.format!=='ygo-soul-cards'||data.version!==1||!Array.isArray(data.heard)||data.heard.length>3)return null;
  if(new Set(data.heard).size!==data.heard.length||data.heard.some(v=>!ids.includes(v)))return null;
  if(!data.proofs||typeof data.proofs!=='object'||Array.isArray(data.proofs)||Object.keys(data.proofs).some(id=>!ids.includes(id)))return null;
  const attempts=data.attempts??{};
  if(typeof attempts!=='object'||Array.isArray(attempts)||Object.keys(attempts).some(id=>!ids.includes(id)))return null;
  const result={heard:[...data.heard],proofs:{},attempts:{}};
  for(const kind of ['proofs','attempts'])for(const id of ids){
   const proof=(kind==='proofs'?data.proofs:attempts)[id];if(proof===undefined)continue;
   if(!data.heard.includes(id)||!Array.isArray(proof)||proof.length>256||proof.some(k=>typeof k!=='string'||!commandPattern.test(k)))return null;
   result[kind][id]=[...proof];
  }
  return result;
 }catch{return null;}
}
export function loadSoulCards(win=globalThis.window){
 try{return parseSoulCards(win?.localStorage?.getItem(soulSaveKey))||freshSoulCards();}catch{return freshSoulCards();}
}
export function saveSoulCards(progress,win=globalThis.window){
 const value={format:'ygo-soul-cards',version:1,heard:progress?.heard,proofs:progress?.proofs,attempts:progress?.attempts||{}};
 if(!parseSoulCards(value))return false;
 try{win?.localStorage?.setItem(soulSaveKey,JSON.stringify(value));return !!win?.localStorage;}catch{return false;}
}
export function hearSoulCard(progress,id){
 if(!soulEncounter(id)||progress.heard.includes(id))return progress;
 return {...progress,heard:[...progress.heard,id],proofs:{...progress.proofs}};
}
export function recordHeartProof(progress,id,commands){
 if(!soulEncounter(id)||!progress.heard.includes(id)||!Array.isArray(commands)||!commands.length||commands.length>256||commands.some(k=>typeof k!=='string'||!commandPattern.test(k)))return null;
 const attempts={...progress.attempts};delete attempts[id];
 return {...progress,heard:[...progress.heard],proofs:{...progress.proofs,[id]:[...commands]},attempts};
}
export function recordHeartAttempt(progress,id,commands){
 if(!soulEncounter(id)||!progress.heard.includes(id)||!Array.isArray(commands)||commands.length>256||commands.some(k=>typeof k!=='string'||!commandPattern.test(k)))return null;
 return {...progress,attempts:{...progress.attempts,[id]:[...commands]}};
}
export function reconcileSoulCards(progress,history=[]){
 // The caller supplies the campaign's already validated native ledger.
 // No local flag, rehearsal or button can create a rescue result here.
 const rescued=new Set(),results={},seen=new Set(),kingdomRows=[];
 for(const row of Array.isArray(history)?history:[]){
  if(!row||typeof row.id!=='string'||typeof row.resultId!=='string'||!/^[a-zA-Z0-9._:-]{1,128}$/.test(row.resultId)||seen.has(row.resultId))continue;
  if(!['player','opponent','draw'].includes(row.winner))continue;
  if(row.id.startsWith('kingdom-v1-')){
   if(kingdomStages.some(stage=>row.id.startsWith(stage.key)&&decks.includes(row.id.slice(stage.key.length)))){
    kingdomRows.push(row);seen.add(row.resultId);
   }
   continue;
  }
  if(row.stake!==0)continue;
  const encounter=soulEncounters.find(s=>[s.key,s.key+'toon-v47-'].some(key=>row.id.startsWith(key)&&decks.includes(row.id.slice(key.length))));
  if(!encounter)continue;
  seen.add(row.resultId);results[encounter.id]={winner:row.winner,resultId:row.resultId};
  if(row.winner==='player')rescued.add(encounter.id);
 }
 // The tournament follows the ending of the anime. Defeating Pegasus
 // after both playoffs frees all three captives in a single Duel.
 if(kingdomRows.length){
  const {victory}=kingdomRecord({history:kingdomRows});
  if(victory)for(const id of ids){rescued.add(id);results[id]={winner:'player',resultId:victory};}
 }
 return {...progress,heard:[...(progress?.heard||[])],proofs:{...(progress?.proofs||{})},rescued:[...rescued],results,complete:rescued.size===3};
}
export function readSoulCardProgress(boardOrWindow=globalThis.window,circuitOrHistory=[]){
 const win=boardOrWindow?.ownerDocument?.defaultView||boardOrWindow;
 const history=Array.isArray(circuitOrHistory)?circuitOrHistory:circuitOrHistory?.history||[];
 return reconcileSoulCards(loadSoulCards(win),history);
}
