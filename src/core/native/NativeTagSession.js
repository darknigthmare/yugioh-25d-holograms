import { loadNativeCardResources } from './NativeCardData.js';
import { createNativeDuelRuntime } from './NativeDuelRuntime.js';
import { NATIVE_TCG_DUEL_FLAGS } from './NativeTCGRuleProfile.js';
import { translateNativePrompt } from './NativeDuelDecisions.js';
import { encodeReplay, decodeReplay, replayRevision, replayChecksum, MAX_DUEL_RESPONSES, orderedReplayMain, deckCodes } from './NativeDuelReplay.js';
import { shuffleNativeMainDeck } from './NativeDuelGame.js';
import { createNativeCardPresentationTemplate, isSupportedNativeCatalogueCard } from './NativeCardCatalogue.js';
import { createTcgFormatPolicy } from '../tcg/TcgCardLegality.js';
import { validateCustomDeck } from '../../ui/DeckBuilderRules.js';
import { buildMissionDecks } from '../../content/SoloCampaign.js';
import { getNativeCardReferenceArt } from './NativeCardReferenceArt.js';
import { nativeEffectStringReference } from '../../ui/NativeDuelPresentationModel.js';

export const TAG_STORAGE_KEY='ygo_tag_shared_v1';
export const TAG_FORMAT='edopro-tag-shared-v1';
export const tagDecks=Object.freeze([
  ['tribute-investment','Sacrifice'],['ritual-balance','Rituel'],['three-dragons','Fusion'],
  ['synchronization','Synchro'],['rank-four','Xyz'],['link-exchange','Lien']
].map(Object.freeze));
export const tagSeatName=seat=>['Équipe 1 · A','Équipe 1 · B','Équipe 2 · A','Équipe 2 · B'][seat]??'Table Tag';
const validSeat=seat=>Number.isInteger(seat)&&seat>=0&&seat<4;
const hash=value=>replayChecksum(encodeReplay(value));
const equal=(a,b)=>encodeReplay(a)===encodeReplay(b);
const invalid=()=>{throw new Error('Sauvegarde Tag incompatible ou réponse périmée.');};

// The installed core has two shared fields. Modern official Tag instead
// needs four individual fields and four-seat response windows.
export async function openNativeTagSession(ids,options={}){
  const saved=options.record;
  if(saved)ids=saved.decks;
  if(!Array.isArray(ids)||ids.length!==4||ids.some(id=>!tagDecks.some(([key])=>key===id)))invalid();
  const resources=options.resources??await loadNativeCardResources();
  const decks=ids.map(id=>buildMissionDecks(id).player);
  const policy={native:true,format:'TCG',...createTcgFormatPolicy(resources),
    isSupportedCard:(c,s)=>isSupportedNativeCatalogueCard(resources,c,s)};
  for(const deck of decks){
    const check=validateCustomDeck({...deck,sideDeck:[]},'strict',policy);
    if(!check.valid)throw new Error('Deck Tag refusé : '+check.issues.map(x=>x.message).join(' · '));
  }
  if(saved){
    if(saved.format!==TAG_FORMAT||saved.revision!==replayRevision(resources)
      ||!Array.isArray(saved.seed)||saved.seed.length!==4||saved.seed.some(n=>typeof n!=='bigint'||n<0n||n>0xffffffffffffffffn)
      ||!Array.isArray(saved.order)||saved.order.length!==4||!Array.isArray(saved.steps)||saved.steps.length>MAX_DUEL_RESPONSES
      ||saved.steps.includes(undefined)||saved.steps.some(step=>!step||!Number.isInteger(step.prompt)||step.prompt<0||step.prompt>0xffffffff||!step.response||typeof step.response!=='object'||Array.isArray(step.response))
      ||!Number.isInteger(saved.trace))invalid();
    saved.order.forEach((order,i)=>{
      if(!Array.isArray(order)||!equal([...order].sort((a,b)=>a-b),deckCodes(decks[i].mainDeck).sort((a,b)=>a-b)))invalid();
    });
  }
  const team={startingLP:16000,startingDrawCount:5,drawCountPerTurn:1};
  const runtime=await createNativeDuelRuntime({...resources,...options.runtime,flags:NATIVE_TCG_DUEL_FLAGS,team1:team,team2:team,seed:saved?.seed??options.seed});
  try{
    const record={format:TAG_FORMAT,revision:replayRevision(resources),decks:[...ids],seed:[...runtime.seed],order:[],steps:[],trace:0};
    const {OcgLocation:L,OcgPosition:P}=runtime.constants;
    decks.forEach((deck,seat)=>{
      const main=saved?orderedReplayMain(deck.mainDeck,saved.order[seat]):shuffleNativeMainDeck(deck.mainDeck,options.randomUint32);
      record.order.push(deckCodes(main));
      for(const [cards,location]of[[main,L.DECK],[deck.extraDeck,L.EXTRA]])for(const card of cards){
        // The second team swaps before its first turn in this core.
        runtime.addCard({code:Number(card.id),team:seat>>1,controller:seat>>1,duelist:seat<2?seat%2:1-seat%2,location,position:P.FACEDOWN_DEFENSE});
      }
    });
    runtime.start();
    const session=new NativeTagSession(runtime,resources,record);
    session.advance();
    if(saved){
      for(const step of saved.steps)if(!session.respond(step.response,session.serial,step.prompt))invalid();
      if(record.trace!==saved.trace)invalid();
    }
    return session;
  }catch(error){runtime.close();throw error;}
}

export function readTagSave(text){
  if(typeof text!=='string'||text.length>2_000_000)invalid();
  const saved=decodeReplay(text);
  if(!saved||saved.format!==TAG_FORMAT)invalid();
  return saved;
}

// Public protocol events only. Never copy a selection prompt, card identity,
// hand contents, hidden zone sequence or the unconfirmed summon attempt.
export function tagPublicEvent(m,M){
  switch(m.type){
    case M.SUMMONED:return 'Invocation Normale confirmée';
    case M.SPSUMMONED:return 'Invocation Spéciale confirmée';
    case M.FLIPSUMMONED:return 'Invocation Flip confirmée';
    case M.ATTACK:return 'Attaque déclarée';
    case M.ATTACK_DISABLED:return 'Attaque annulée';
    case M.DAMAGE_STEP_START:return 'Début de la Damage Step';
    case M.DAMAGE_STEP_END:return 'Fin de la Damage Step';
    case M.BECOME_TARGET:return 'Ciblage déclaré';
    case M.CHAINING:return 'Maillon '+m.chain_size+' · Activation';
    case M.CHAIN_NEGATED:return 'Maillon '+m.chain_size+' · Activation annulée';
    case M.CHAIN_DISABLED:return 'Maillon '+m.chain_size+' · Effet annulé';
    case M.CHAIN_SOLVED:return 'Maillon '+m.chain_size+' · Traitement terminé';
    case M.DAMAGE:
    case M.PAY_LPCOST:
    case M.RECOVER:{
      if(![0,1].includes(m.player)||!Number.isInteger(m.amount)||m.amount<0)return null;
      const label=m.type===M.PAY_LPCOST?'Coût payé':m.type===M.RECOVER?'Gain':'Dommages';
      return 'Équipe '+(m.player+1)+' · '+label+' · '+m.amount+' LP';
    }
    default:return null;
  }
}

class NativeTagSession{
  constructor(runtime,resources,record){
    this.runtime=runtime;this.resources=resources;this.record=record;
    this.active=[0,1];this.turn=0;this.phase=0;this.serial=0;this.closed=false;this.winner=null;this.automaticPasses=0;
    this.swaps=[];this.publicEvents=[];this.prompt=null;this.commands=[];this.translated=null;
  }
  name(code){return createNativeCardPresentationTemplate(this.resources,Number(code))?.name??this.resources.metadata.get(Number(code))?.name??'Carte '+code;}
  get seat(){return this.prompt?this.prompt.player*2+this.active[this.prompt.player]:null;}
  advance(){
    const d=this.runtime,{OcgMessageType:M,OcgProcessResult:S}=d.constants;
    this.prompt=null;this.commands=[];this.translated=null;
    let pendingTurnTeam=null;
    const logTurn=()=>{
      if(pendingTurnTeam===null)return;
      this.publicEvents.push('Tour '+this.turn+' · '+tagSeatName(pendingTurnTeam*2+this.active[pendingTurnTeam]));
      pendingTurnTeam=null;
    };
    for(let n=0;n<128;n++){
      const batch=d.advance();
      this.record.trace=replayChecksum(encodeReplay(batch.messages),this.record.trace);
      for(const m of batch.messages){
        if(m.type===M.RETRY)throw new Error('Réponse Tag refusée par le moteur.');
        if(m.type===M.TAG_SWAP){this.active[m.player]^=1;this.swaps.push({team:m.player,seat:m.player*2+this.active[m.player]});}
        // NEW_TURN precedes TAG_SWAP. Name the participant only after the
        // following message confirms the active Deck, including budget yields.
        logTurn();
        if(m.type===M.NEW_TURN){this.turn++;this.turnTeam=m.player;pendingTurnTeam=m.player;}
        if(m.type===M.NEW_PHASE)this.phase=m.phase;
        if(m.type===M.WIN){this.winner=m.player===0||m.player===1?m.player:'draw';this.reason=m.reason;}
        const line=tagPublicEvent(m,M);
        if(line)this.publicEvents.push(line);
        if(this.publicEvents.length>12)this.publicEvents.shift();
      }
      if(d.errors.length)throw new Error('Erreur Lua du format Tag.');
      if(batch.status===S.END){logTurn();return;}
      if(batch.prompt){
        logTurn();
        // An empty optional window has exactly one legal answer. Rebuild
        // that answer from the same native prompt rather than saving a click.
        const p=batch.prompt;
        if(p.type===M.SELECT_CHAIN&&!p.forced&&p.selects.length===0){
          d.respond({type:d.constants.OcgResponseType.SELECT_CHAIN,index:null});this.automaticPasses++;continue;
        }
        this.prompt=p;this.serial++;this.offer();return;
      }
    }
    throw new Error('Budget du moteur Tag dépassé.');
  }
  offer(){
    const p=this.prompt,C=this.runtime.constants,{OcgMessageType:M,OcgResponseType:R,SelectIdleCMDAction:I,SelectBattleCMDAction:B}=C;
    const add=(label,response,ref)=>this.commands.push({key:String(this.commands.length),label,response,
      ...(ref?{ref:{controller:ref.controller,location:ref.location,sequence:ref.sequence}}:{})});
    const list=(refs,action,type,label)=>refs.forEach((ref,index)=>{
      const effect=label==='Activer'?nativeEffectStringReference(ref.description):null;
      const text=effect&&this.resources.metadata.get(effect.code)?.strings?.[effect.index];
      add(label+' · '+this.name(ref.code)+(text?' · '+text:''),{type,action,index},ref);
    });
    if(p.type===M.SELECT_IDLECMD){
      for(const [key,action,label]of[['summons',I.SELECT_SUMMON,'Invoquer'],['special_summons',I.SELECT_SPECIAL_SUMMON,'Invocation Spéciale'],['pos_changes',I.SELECT_POS_CHANGE,'Changer la position'],['monster_sets',I.SELECT_MONSTER_SET,'Poser le monstre'],['spell_sets',I.SELECT_SPELL_SET,'Poser'],['activates',I.SELECT_ACTIVATE,'Activer']])list(p[key]??[],action,R.SELECT_IDLECMD,label);
      if(p.to_bp)add('Battle Phase',{type:R.SELECT_IDLECMD,action:I.TO_BP,index:null});
      if(p.to_ep)add('Fin du tour',{type:R.SELECT_IDLECMD,action:I.TO_EP,index:null});
    }else if(p.type===M.SELECT_BATTLECMD){
      list(p.attacks??[],B.SELECT_BATTLE,R.SELECT_BATTLECMD,'Attaquer');
      list(p.chains??[],B.SELECT_CHAIN,R.SELECT_BATTLECMD,'Activer');
      if(p.to_m2)add('Main Phase 2',{type:R.SELECT_BATTLECMD,action:B.TO_M2,index:null});
      if(p.to_ep)add('Fin du tour',{type:R.SELECT_BATTLECMD,action:B.TO_EP,index:null});
    }else{
      this.translated=translateNativePrompt(p,{constants:C,side:'player',sideForPlayer:team=>team===p.player?'player':'opponent',
        metadata:this.resources.metadata,selectionHint:this.runtime.selectionHint?.id,
        isPublicCard:ref=>{
          const c=this.runtime.queryCard({...ref,flags:C.OcgQueryFlags.POSITION});
          return !!(c?.position&C.OcgPosition.FACEUP);
        }});
      if(!this.translated)throw new Error('Choix Tag non pris en charge : '+(M[p.type]??p.type));
    }
  }
  respond(response,serial=this.serial,promptHash=hash(this.prompt)){
    if(this.closed||!this.prompt||serial!==this.serial||promptHash!==hash(this.prompt)||this.record.steps.length>=MAX_DUEL_RESPONSES)return false;
    const valid=this.commands.length?this.commands.some(c=>equal(c.response,response)):this.translated?.validate(response);
    if(!valid)return false;
    this.record.steps.push({prompt:promptHash,response:structuredClone(response)});
    this.runtime.respond(response);this.advance();return true;
  }
  play(key,serial=this.serial){const command=this.commands.find(c=>c.key===key);return !!command&&this.respond(command.response,serial);}
  choose(value,serial=this.serial){const response=this.translated?.toResponse(value);return !!response&&this.respond(response,serial);}
  snapshot(seat=null){
    if(this.closed)throw new Error('Table Tag fermée.');
    const d=this.runtime,C=d.constants,{OcgLocation:L,OcgPosition:P,OcgQueryFlags:Q}=C;
    const flags=Q.CODE|Q.POSITION|Q.ATTACK|Q.DEFENSE|Q.LEVEL|Q.RANK|Q.OVERLAY_CARD;
    const authorized=validSeat(seat)&&seat===this.seat;
    const cards=[];
    for(const team of [0,1]){
      const own=authorized&&(seat>>1)===team;
      for(const location of [L.MZONE,L.SZONE,L.GRAVE,L.REMOVED,...own?[L.HAND,L.EXTRA]:[]]){
        d.queryLocation({controller:team,location,flags}).forEach((value,sequence)=>{
          if(!value?.code)return;
          const hidden=!!(value.position&P.FACEDOWN)&&!own;
          cards.push({team,location,sequence,code:hidden?0:value.code,name:hidden?'Carte face verso':this.name(value.code),faceDown:!!(value.position&P.FACEDOWN),
            type:hidden?null:this.resources.cards.get(value.code)?.type??null,
            attack:hidden?null:value.attack,defense:hidden?null:value.defense,overlay:value.overlayCards?.length??0,
            art:hidden?null:getNativeCardReferenceArt(value.code)?.cropped?.assetPath??null});
        });
      }
    }
    const field=d.queryField();
    const phase=Object.entries(C.OcgPhase).find(([,value])=>value===this.phase)?.[0]??null;
    return {format:TAG_FORMAT,turn:this.turn,phase,seat:this.seat,active:[...this.active],winner:this.winner,reason:this.reason,
      teams:field.players.map((p,team)=>({team,lp:Math.max(0,p.lp|0),deck:p.deck_size,hand:p.hand_size,extra:p.extra_size})),cards,
      commands:authorized?this.commands.map(({response,...c})=>c):[],request:authorized?this.translated?.request:null,
      events:this.publicEvents.slice(-12),responses:this.record.steps.length,automaticPasses:this.automaticPasses,swaps:this.swaps.length};
  }
  export(){return encodeReplay(this.record);}
  close(){if(!this.closed){this.closed=true;this.runtime.close();this.prompt=null;this.commands=[];this.translated=null;}}
}
