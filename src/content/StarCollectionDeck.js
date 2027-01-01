import { canAddDeckBuilderCard,getDeckBuilderCopyLimit,validateCustomDeck } from '../ui/DeckBuilderRules.js';
import { cardIdentity } from '../ui/CardIdentity.js';
import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { getNativeCardReferenceArt } from '../core/native/NativeCardReferenceArt.js';
import { ALBUM_KEY,restoreAlbum } from '../sealed/Album.js';
import { getSealedProduct,getSealedCard,productGuide } from '../sealed/Products.js';
import { CURRENT_TCG_BANLIST_ID,TCG_ADVANCED_BANLIST_METADATA } from '../core/tcg/TcgAdvancedFormat.js';
import { getMission,buildMissionDecks } from './SoloCampaign.js';
import { constructionTrial } from './StarConstruction.js';
import { replayMatchesLists } from '../core/native/NativeDuelReplay.js';

export const draftKey='ygo_club_decks_v1';
export const sections=['mainDeck','extraDeck','sideDeck'];
export const titles=['Main','Extra','Side'];
export const emptyDraft=()=>({mainDeck:[],extraDeck:[],sideDeck:[]});
export const listDate=TCG_ADVANCED_BANLIST_METADATA.effectiveDate.split('-').reverse().join('/');
const shape=d=>sections.every((s,i)=>Array.isArray(d?.[s])&&d[s].length<=[60,15,15][i]&&
  Array.from(d[s]).every(n=>Number.isSafeInteger(n)&&n>0&&n<=99999999));
const physical=id=>!!getSealedCard(id);

export function readDrafts(text){
  const drafts={};
  if(typeof text!=='string'||text.length>24000)return drafts;
  try{
    const data=JSON.parse(text);
    for(const [id,d] of Object.entries(data)){
      if(!constructionTrial(id)||!shape(d))continue;
      drafts[id]=Object.fromEntries(sections.map(s=>[s,d[s]]));
    }
  }catch{ /* Ignore corrupted drafts. They never hold collection rights. */ }
  return drafts;
}

export function printInfo(id){
  const c=getSealedCard(id);
  return {src:getLocalCardImagePath(id,'small')||getNativeCardReferenceArt(id)?.small?.assetPath,
    name:cardIdentity(id)?.fr||c?.name||'Carte '+id};
}

export function stock(context){
  const album=context.unsavedAlbum?.()||restoreAlbum(context.read(ALBUM_KEY));
  const inventory=new Map();
  for(const {id,count,rarity} of album.prints.values()){
    const entry=inventory.get(id)||{id,count:0,prints:[]};
    entry.count+=count;
    entry.prints.push({rarity,count});
    inventory.set(id,entry);
  }
  return {inventory,album};
}

// The fixed lot is a recipe, not a source of cards. All copies, including
// the optional reserve, are debited against an independent count below.
export function exampleDeck(trial){
  const recipe=productGuide(trial.product).filter(x=>x.mainCount)[trial.lot??0];
  const cards=recipe.slots.map(slot=>slot[0].ids[0]);
  return {mainDeck:cards.slice(0,recipe.mainCount),extraDeck:cards.slice(recipe.mainCount),
    sideDeck:trial.id==='reserve'?[70781052,70781052,70781052,12580477,86318356]:[]};
}

export function collectionDesk(id,context,policy){
  const trial=constructionTrial(id);
  if(!trial||!policy?.native||policy.format!=='TCG'||
    policy.asOf!==TCG_ADVANCED_BANLIST_METADATA.asOf||
    policy.banlistId!==undefined&&policy.banlistId!==CURRENT_TCG_BANLIST_ID||
    !['resolveCard','getCopyIdentity','getCardRestriction','getCardEligibility','isSupportedCard'].every(k=>typeof policy[k]==='function'))
    throw new Error('Contrôle TCG indisponible');
  const {inventory,album}=stock(context);
  const product=getSealedProduct(trial.product);
  const recipe=exampleDeck(trial);
  const mission=getMission(trial.mission);
  const verified=code=>Number.isSafeInteger(code)&&physical(code)?policy.resolveCard(code):null;
  const quantity=code=>inventory.get(code)?.count||0;
  const count=(d,code)=>sections.reduce((n,k)=>n+d[k].filter(v=>v===code).length,0);
  const decoded=d=>Object.fromEntries(sections.map(k=>[k,d[k].map(verified)]));
  const visibleDeck=d=>Object.fromEntries(sections.map(k=>[k,d[k].map(verified).filter(Boolean)]));
  const available=[...inventory.keys()].filter(x=>verified(x));
  const copies=(d,code)=>{
    const card=verified(code);
    if(!card)return {owned:0,used:0,limit:0,left:0};
    const owned=quantity(code),used=count(d,code);
    const identity=policy.getCopyIdentity(card);
    const total=sections.reduce((n,k)=>n+d[k].filter(v=>policy.getCopyIdentity(v)===identity).length,0);
    const limit=getDeckBuilderCopyLimit(card,'strict',policy);
    return {owned,used,limit,left:Math.max(0,Math.min(owned-used,limit-total)),total};
  };
  function add(d,code,section){
    const card=verified(code);
    if(!card)return {allowed:false,message:'Carte absente du catalogue du Club.'};
    const dest=section??(card.extra_type?'extraDeck':'mainDeck');
    if(count(d,code)>=quantity(code))return {allowed:false,message:'Tous les exemplaires de cette carte sont utilisés.'};
    const rule=canAddDeckBuilderCard(decoded(d),card,dest,'strict',policy);
    if(rule.allowed)d[dest].push(code);
    return rule;
  }
  function suggest(start){
    const draft=start?structuredClone(start):emptyDraft();
    for(const k of sections){
      const ids=recipe[k];
      const pool=[...new Set(ids)];
      for(const code of pool){
        const needed=ids.filter(n=>n===code).length-draft[k].filter(n=>n===code).length;
        for(let i=0;i<needed;i++){
          if(k==='mainDeck'&&draft[k].length>=40)break;
          if(!add(draft,code,k).allowed)break;
        }
      }
    }
    return draft;
  }
  // Keep the player's legal choices. Prioritise missing requirements,
  // especially Side copies which could otherwise be used in the Main Deck.
  // Every insertion uses the regular builder and the result is still reviewed.
  function adjust(source=emptyDraft()){
    const draft=emptyDraft();
    for(const k of sections)for(const code of source[k])add(draft,code,k);
    const cards=available.map(verified);
    const deck=decoded(draft);
    const score=(c,k)=>Number(recipe[k].includes(Number(c.id)))*100+
      (c.card_type==='monster'&&c.level>0&&c.level<=4?5+Math.max(c.atk,c.def)/1000:
        c.card_type==='trap'?4:c.card_type==='spell'&&!c.isFieldSpell?3:0);
    for(const k of ['sideDeck','extraDeck','mainDeck']){
      const tests=trial.tests.filter(t=>t.section===k);
      const pool=cards.filter(c=>k==='sideDeck'||(k==='extraDeck')===!!c.extra_type).sort((a,b)=>score(b,k)-score(a,k));
      while(draft[k].length<(k==='mainDeck'?60:15)){
        const missing=tests.filter(t=>t.count(deck)<t.minimum);
        if(!missing.length)break;
        let best=-1,gain=0;
        for(const [i,c] of pool.entries()){
          const useful=missing.filter(t=>t.accepts(c,deck)).length;
          if(useful>gain){best=i;gain=useful;}
          if(gain===missing.length)break;
        }
        if(best<0)break;
        const c=pool[best];
        if(add(draft,Number(c.id),k).allowed)deck[k].push(c);
        else pool.splice(best,1);
      }
    }
    const result=suggest(draft);
    if(result.mainDeck.length<40){
      const candidates=cards.filter(c=>!c.extra_type).sort((a,b)=>score(b,'mainDeck')-score(a,'mainDeck'));
      for(const card of candidates){
        while(result.mainDeck.length<40&&add(result,Number(card.id),'mainDeck').allowed){ /* next copy */ }
        if(result.mainDeck.length>=40)break;
      }
    }
    return result;
  }
  function validate(d){
    if(!shape(d))return {valid:false,message:'Sections invalides ou trop de cartes.',issues:[],checks:[]};
    const deck=decoded(d);
    const cards=sections.flatMap(k=>d[k]);
    const issues=[];
    for(const code of new Set(cards)){
      const card=verified(code);
      if(!card)issues.push({code:'UNVERIFIED',id:code,message:'Numéro '+code+' indisponible dans la collection TCG.'});
      else if(count(d,code)>quantity(code))issues.push({code:'UNOWNED',id:code,
        message:printInfo(code).name+' · '+count(d,code)+' dans le Deck pour '+quantity(code)+' en collection.'});
    }
    const known=visibleDeck(d);
    const checks=trial.tests.map(t=>{
      const count=t.count(known);
      return {label:t.label,section:t.section,minimum:t.minimum,count,met:count>=t.minimum};
    });
    if(!issues.some(x=>x.code==='UNVERIFIED')){
      const result=validateCustomDeck(deck,'strict',policy);
      for(const issue of result.issues){
        const id=issue.cardId?Number(issue.cardId):d[issue.section]?.[issue.index];
        const copy=issue.code==='COPY_LIMIT_EXCEEDED';
        const message=copy?printInfo(id).name+' · '+(issue.allowed?
          'maximum '+issue.allowed+' dans Main, Extra et Side.':'interdite dans cette liste.'):
          issue.message||result.message;
        issues.push({...issue,id,message});
      }
    }
    const remaining=checks.filter(c=>!c.met).length;
    const valid=!issues.length&&!remaining;
    const message=issues[0]?.message||(remaining?'Conditions du Club à remplir · '+remaining:'Liste conforme et objectifs atteints.');
    return {valid,issues,checks,message,deck};
  }
  return {trial,product,recipe,mission,inventory,album,available,copies,verified,add,suggest,adjust,validate,visibleDeck};
}

// Always rebuild the stock at the actual launch boundary, including after
// another tab changes the album. A draft can never supply names or scripts.
export function registerConstruction(id,draft,context,policy){
  if(!constructionTrial(id))return null;
  const desk=collectionDesk(id,context,policy);
  const {valid,deck}=desk.validate(draft);
  if(!valid)return null;
  const {opponent}=buildMissionDecks(desk.mission.id);
  if(!validateCustomDeck(opponent,'strict',policy).valid)return null;
  return {trial:desk.trial,mission:desk.mission,player:deck,opponent,ticket:{id,side:[...draft.sideDeck]}};
}

// The portable format is a normal strict single Duel. On a device without
// this album the Duel can still resume, with no Club credit or card import.
export function resumeConstruction(saved,context,policy){
  const ticket=saved.club;
  if(!ticket||saved.mode!=='strict'||saved.match!==null||saved.campaign!=null)return null;
  const d={mainDeck:saved.record.main[0],extraDeck:saved.record.extra[0],sideDeck:ticket.side};
  const match=registerConstruction(ticket.id,d,context,policy);
  if(!match||saved.difficulty!==match.mission.aiDifficulty||saved.record.startingPlayer!==match.mission.firstPlayerId)return null;
  const decks=[match.player,match.opponent];
  return replayMatchesLists(saved.record,decks.map(x=>x.mainDeck),decks.map(x=>x.extraDeck))?match:null;
}
