import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
import {loadNativeAuditInputs} from './native-field-audit-inputs.mjs';
import {createNativeDuelRuntime} from '../src/core/native/NativeDuelRuntime.js';
import {NATIVE_TCG_DUEL_FLAGS} from '../src/core/native/NativeTCGRuleProfile.js';
import {buildMissionDecks} from '../src/content/SoloCampaign.js';
const {resources,coreModule,initializer,coreBuild}=await loadNativeAuditInputs(),rows=[];
const extract=promisify(execFile),sha=value=>createHash('sha256').update(value).digest('hex');
const sources=[];
for(const [kind,revision,prefix,files]of[
 ['core',coreBuild.coreRevision,'ygopro-core',[
  ['field.h',['std::array<player_info,2> player;','std::vector<card_vector> extra_lists_main;']],
  ['ocgapi.cpp',['if(info.team > 1 || !(info.loc & (LOCATION_DECK | LOCATION_EXTRA)))','for(int playerid = 0; playerid < 2; ++playerid) {','pcard->owner = info.team;']],
  ['field.cpp',['std::swap(player[playerid].list_main, player[playerid].extra_lists_main[player[playerid].tag_index]);','std::swap(player[playerid].list_hand, player[playerid].extra_lists_hand[player[playerid].tag_index]);','std::swap(player[playerid].list_extra, player[playerid].extra_lists_extra[player[playerid].tag_index]);']],
  ['processor.cpp',['if(!is_flag(DUEL_RELAY) && infos.turn_id != 1)']]
 ]],
 ['wrapper',coreBuild.wrapperRevision,'ocgcore-wasm',[
  ['src/queries.ts',['export function readField(reader: BufferReader): OcgFieldState {','{ length: 2 },']]
 ]]
]){
 const archive=coreBuild.sources[kind],path=fileURLToPath(new URL('../public'+archive.path,import.meta.url));
 assert.equal(sha(await readFile(path)),archive.sha256,'Pinned '+kind+' source integrity');
 for(const [file,needles]of files){
  const {stdout:source}=await extract('tar',['-xOf',path,prefix+'-'+revision+'/'+file]);
  const lines=source.split('\n');
  sources.push({kind,revision,file,sha256:sha(source),evidence:needles.map(text=>{
   const line=lines.findIndex(value=>value.includes(text))+1;
   assert.ok(line>0,'Missing native boundary in '+file+': '+text);
   return {line,text};
  })});
 }
}
for(const relay of [false,true]){
 const d=await createNativeDuelRuntime({...resources,coreModule,initializer,flags:NATIVE_TCG_DUEL_FLAGS|(relay?coreModule.OcgDuelMode.RELAY:0n),seed:[11n,22n,33n,44n]});
 const {OcgLocation:L,OcgPosition:P,OcgMessageType:M,OcgResponseType:R,SelectIdleCMDAction:I}=d.constants;
 const decks=['tribute-investment','three-dragons','ritual-balance','synchronization'];
 const result={relay,turns:0,swaps:[],errors:[],decks};
 const promptPlayers=new Set();
 try{
  for(let team=0;team<2;team++)for(let duelist=0;duelist<2;duelist++){
   const deck=buildMissionDecks(decks[team*2+duelist]).player;
   for(const c of deck.mainDeck)d.addCard({code:Number(c.id),controller:team,team,duelist,location:L.DECK,position:P.FACEDOWN_DEFENSE});
   for(const c of deck.extraDeck)d.addCard({code:Number(c.id),controller:team,team,duelist,location:L.EXTRA,position:P.FACEDOWN_DEFENSE});
  }
  d.start();
  result.fieldControllers=d.queryField().players.length;
  assert.equal(result.fieldControllers,2);
  for(let step=0;step<80&&result.turns<9;step++){
   const batch=d.advance();
   for(const m of batch.messages){if(m.type===M.NEW_TURN)result.turns++;if(m.type===M.TAG_SWAP)result.swaps.push({player:m.player,hand:m.hand.length,deck:m.deck_size});}
   const p=batch.prompt;if(!p)break;
   promptPlayers.add(p.player);
   if(p.type===M.SELECT_IDLECMD)d.respond({type:R.SELECT_IDLECMD,action:I.TO_EP,index:null});
   else if(p.type===M.SELECT_CHAIN&&!p.forced)d.respond({type:R.SELECT_CHAIN,index:null});
   else if(p.type===M.SELECT_CARD)d.respond({type:R.SELECT_CARD,indicies:Array.from({length:p.min},(_,i)=>i)});
   else {result.unhandled=p.type;break;}
  }
  result.errors=d.errors;
  result.promptPlayers=[...promptPlayers].sort();
  assert.ok(result.promptPlayers.every(player=>player===0||player===1));
 }catch(e){result.failure=e.message;}finally{d.close();}
 rows.push(result);
}
assert.ok(rows.every(row=>!row.failure&&!row.unhandled&&row.errors.length===0&&row.turns===9),
 'Both native capability probes must complete without Lua errors or unsupported decisions');
console.log(JSON.stringify({purpose:'Native capability and pinned-source probe; not an official four-field client',
 officialFourFieldTag:false,sourceBoundaries:sources,rows},null,2));
