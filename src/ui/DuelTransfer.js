import { NativeDuelGame } from '../core/native/NativeDuelGame.js';
import { resolveNativeDuelPrompt } from '../core/native/NativeDuelDecisions.js';
import { replayChecksum, replayRevision } from '../core/native/NativeDuelReplay.js';
import { cityEntry, CIRCUIT_KEY, circuitFits, encodeCircuit, playableDecks, readCircuit } from '../content/StarCircuit.js';
import { encodeVoyage, readVoyage } from '../content/BeaconBackup.js';
import { TRAVEL_KEY } from '../content/BeaconStory.js';
import { SOLO_SAVE_KEY } from './SoloCampaignController.js';
import { boardSequenceRequest } from './BoardSequenceEditor.js';
import { readDuelSave, resolveDuelSave, restoredSelection } from './DuelResume.js';
import { validateCustomDeck } from './DeckBuilderRules.js';

export const transferLimit=4*1024*1024;
const format='duel-portable';
const check=ok=>{if(!ok)throw new Error('Duel ou carnet incompatible.');};
const checksum=({duel,circuit,voyage})=>replayChecksum(JSON.stringify([duel,circuit,voyage]));
const scope=s=>!s.campaign?'single':cityEntry(s.campaign.id)?'city':'islands';

export function encodeTransfer(duel,{circuit,travel,progress}={}) {
  const saved=readDuelSave(duel);
  const city=scope(saved)==='city', solo=scope(saved)==='islands';
  const data={format,version:1,duel,circuit:city?encodeCircuit(circuit):null,
    voyage:solo?encodeVoyage(travel,progress):null};
  // An exported file must stand on its own. Rebuild the progression from
  // its serialized rows, using the same import limits as the other device.
  if(saved.campaign)resolveDuelSave(saved,null,progress,city?readCircuit(data.circuit):null);
  const text=JSON.stringify({...data,checksum:checksum(data)});
  check(new TextEncoder().encode(text).length<=transferLimit);
  return text;
}

export function readTransfer(text){
  check(typeof text==='string' && text.length<=transferLimit && new TextEncoder().encode(text).length<=transferLimit);
  const data=JSON.parse(text);
  check(data?.format===format && data.version===1 && data.checksum===checksum(data));
  const saved=readDuelSave(data.duel), kind=scope(saved);
  const circuit=typeof data.circuit==='string' && readCircuit(data.circuit);
  const voyage=readVoyage(data.voyage);
  check(kind==='city'?circuit:data.circuit===null);
  check(kind==='islands'?voyage:data.voyage===null);
  if(saved.campaign)resolveDuelSave(saved,null,voyage?.progress,circuit);
  return {saved,kind,duel:data.duel,circuit,voyage};
}

// Ask the same adapter as the board, including its initial counter/order
// editor. A draft can be incomplete. Never submit it or advance the engine.
async function verifyDraft(game,{record,selection}){
  const prompt=game.pendingNativeDecision;
  check(prompt && prompt.player===game.playerController && Object.keys(selection).length===3);
  let offered=false, valid=false;
  await resolveNativeDuelPrompt({
    prompt,runtime:game.runtime,side:'player',sideForPlayer:player=>game.sideForPlayer(player),
    isCurrent:()=>!offered,
    onDecision(request){
      offered=true;
      valid=restoredSelection(record,boardSequenceRequest(request),selection).length>0;
    }
  });
  check(valid);
}

// Run the real interpreter in isolation. Stop at the first live input, before
// any new effect, AI choice, statistics or checkpoint can escape into the UI.
export async function verifyTransfer(bundle,resources,options){
  const {saved,circuit,voyage}=bundle;
  const {mission,launch,decks}=resolveDuelSave(saved,options,voyage?.progress,circuit);
  const ridingVersion=mission?.venue?.riding?.version;
  check(ridingVersion?saved.record.riding?.format==='riding-anime-'+ridingVersion:saved.record.revision===replayRevision(resources));
  const GameClass=ridingVersion?(await import('../core/native/NativeRidingGame.js')).NativeRidingGame:NativeDuelGame;
  const {player,opponent}=mission?playableDecks(mission.id):launch?.decks??decks;
  let verified=false;
  const game=new GameClass({onDuelStarted(){verified=true;}},{
    nativeResources:resources,rulesMode:saved.mode,aiDelay:0,aiDifficulty:saved.difficulty,
    ridingVersion,ridingFetch:options?.ridingFetch,runtimeOptions:options?.runtimeOptions,
    isSessionCurrent:()=>!verified,
    validateDeck:({mainDeck,extraDeck},mode)=>validateCustomDeck({mainDeck,extraDeck,sideDeck:[]},mode,{
      ...options,...(launch?.banlistId?{banlistId:launch.banlistId}:{})
    })
  });
  try {
    await game.startDuel(player.mainDeck,opponent.mainDeck,player.extraDeck,opponent.extraDeck,
      {startingPlayer:saved.record.startingPlayer,replay:saved.record});
    check(verified && saved.turn===game.turnCount);
    if(saved.selection!=null)await verifyDraft(game,saved);
  } finally { game.dispose(); }
}

// Keep keys local and fixed. A file cannot name an arbitrary storage key.
export function transferSnapshot(storage,keys){
  return new Map([keys.activeDuel,keys.activeMatch,CIRCUIT_KEY,TRAVEL_KEY,SOLO_SAVE_KEY]
    .map(key=>[key,storage.getItem(key)]));
}
export async function importTransfer(text,{storage,keys,before,resources,builderOptions,current,confirm}){
  const bundle=readTransfer(text);
  const {saved,kind,duel,circuit,voyage}=bundle;
  const options=builderOptions(saved.mode);
  const changes=[];
  if(circuit) {
    const text=encodeCircuit(circuit);
    check(circuitFits(text));
    changes.push([CIRCUIT_KEY,text]);
  }
  if(voyage) changes.push([TRAVEL_KEY,JSON.stringify(voyage.travel)],[SOLO_SAVE_KEY,JSON.stringify(voyage.progress)]);
  changes.push([keys.activeDuel,duel]);
  function unchanged(){
    check(current() && storage.getItem(keys.activeMatch)===null);
    for(const [key] of changes)check(storage.getItem(key)===before.get(key));
  }
  unchanged();
  await verifyTransfer(bundle,resources,options);
  unchanged();
  const extra=kind==='city'?' ainsi que le tournoi et le gant':kind==='islands'?' ainsi que le carnet des îles et les médailles':'';
  const clock=saved.clock?' Le chronomètre Swiss continue de courir.':'';
  if(!confirm('Reprendre au tour '+saved.turn+' ? Cette opération remplace la sauvegarde du Duel'+extra+
    ' sur cet appareil.'+clock)) return false;
  unchanged();
  if(saved.clock)resolveDuelSave(saved,options); // The clock kept running during validation.
  const written=[];
  try {
    for(const [key,value] of changes){
      storage.setItem(key,value);
      written.push(key);
    }
  } catch(error) {
    for(const key of written.reverse()){
      const old=before.get(key);
      if(old===null)storage.removeItem(key);
      else storage.setItem(key,old);
    }
    throw error;
  }
  // Return the validated state only after the entire write succeeded. The
  // active document can refresh the affected campaign without a reload.
  return bundle;
}
