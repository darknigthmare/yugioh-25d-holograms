import {loadNativeAuditInputs} from './native-field-audit-inputs.mjs';
import {createNativeDuelRuntime} from '../src/core/native/NativeDuelRuntime.js';
import {NATIVE_TCG_DUEL_FLAGS} from '../src/core/native/NativeTCGRuleProfile.js';
import {buildMissionDecks} from '../src/content/SoloCampaign.js';
const {resources,coreModule,initializer}=await loadNativeAuditInputs(),rows=[];
for(const relay of [false,true]){
 const d=await createNativeDuelRuntime({...resources,coreModule,initializer,flags:NATIVE_TCG_DUEL_FLAGS|(relay?coreModule.OcgDuelMode.RELAY:0n),seed:[11n,22n,33n,44n]});
 const {OcgLocation:L,OcgPosition:P,OcgMessageType:M,OcgResponseType:R,SelectIdleCMDAction:I}=d.constants;
 const decks=['tribute-investment','three-dragons','ritual-balance','synchronization'];
 const result={relay,turns:0,swaps:[],errors:[],decks};
 try{
  for(let team=0;team<2;team++)for(let duelist=0;duelist<2;duelist++){
   const deck=buildMissionDecks(decks[team*2+duelist]).player;
   for(const c of deck.mainDeck)d.addCard({code:Number(c.id),controller:team,team,duelist,location:L.DECK,position:P.FACEDOWN_DEFENSE});
   for(const c of deck.extraDeck)d.addCard({code:Number(c.id),controller:team,team,duelist,location:L.EXTRA,position:P.FACEDOWN_DEFENSE});
  }
  d.start();
  for(let step=0;step<80&&result.turns<9;step++){
   const batch=d.advance();
   for(const m of batch.messages){if(m.type===M.NEW_TURN)result.turns++;if(m.type===M.TAG_SWAP)result.swaps.push({player:m.player,hand:m.hand.length,deck:m.deck_size});}
   const p=batch.prompt;if(!p)break;
   if(p.type===M.SELECT_IDLECMD)d.respond({type:R.SELECT_IDLECMD,action:I.TO_EP,index:null});
   else if(p.type===M.SELECT_CHAIN&&!p.forced)d.respond({type:R.SELECT_CHAIN,index:null});
   else if(p.type===M.SELECT_CARD)d.respond({type:R.SELECT_CARD,indicies:Array.from({length:p.min},(_,i)=>i)});
   else {result.unhandled=p.type;break;}
  }
  result.errors=d.errors;
 }catch(e){result.failure=e.message;}finally{d.close();}
 rows.push(result);
}
console.log(JSON.stringify({purpose:'Read-only capability probe, not a playable four-seat client',rows},null,2));
