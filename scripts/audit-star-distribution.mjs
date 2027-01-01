// Exécuter avec Node depuis la racine du dépôt. Les bornes de fin sont exclues.
// node scripts/audit-star-distribution.mjs 0 1 pilote.jsonl pilote
// Pour limiter l'essai au Deck Fusion, ajouter 0 18 puis habituel, fusion
// (défense), équilibre ou tempo. Même racine, mêmes mélanges de départ.
import { appendFileSync,writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { createHash,randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';
const load=p=>import(pathToFileURL(resolve(p)).href);
const {loadNativeAuditInputs}=await load('scripts/native-field-audit-inputs.mjs');
const {NativeDuelGame,NATIVE_TCG_DUEL_FLAGS}=await load('src/core/native/NativeDuelGame.js');
const {duelSites:venues,allLoadouts:decks,cityEntry,playableDecks,techniques}=await load('src/content/StarCircuit.js');
const {createCampaignDuelTracker}=await load('src/content/CampaignDuelTracker.js');
const {resources,coreModule,initializer}=await loadNativeAuditInputs();
const M=coreModule.OcgMessageType;
const core=await coreModule.default({...initializer,sync:true});
const [,,start='0',end='1',out='echantillon.jsonl',nonce=randomBytes(16).toString('hex'),minSite='0',maxSite='18',option='']=process.argv;
const policy=option==='équilibre'?'equilibre':option;
assert.ok(['','habituel','fusion','equilibre','tempo'].includes(policy));
assert.ok([start,end,minSite,maxSite].every(n=>/^\d+$/.test(n)&&Number.isSafeInteger(+n)));
assert.ok(+start<+end && +minSite<+maxSite && +maxSite<=venues.length);
const {fusionPilot,balancedPilot}=await load('scripts/star-distribution-fusion.mjs');
const {fusionView}=await load('scripts/star-fusion-view.mjs');
const {tempoPilot}=await load('scripts/star-fusion-tempo.mjs');
const fusion={fusion:fusionPilot,equilibre:balancedPilot,tempo:tempoPilot}[policy];
if(policy&&policy!=='habituel')assert.equal(typeof fusion,'function');
if(policy)assert.ok(decks.some(([key])=>key==='three-dragons'));
const t0=Date.now();
let errorCount=0,count=0,wins=0;
writeFileSync(out,'',{flag:'wx'});
console.log('Sample '+nonce+' × '+start+'..'+end+' sites '+minSite+'..'+maxSite);
function randomFor(token){
 // De nouveaux mots indépendants pour chaque mélange, sans filtrer les mains.
 let block=0,bytes,offset;
 const next=n=>{
  if(!bytes||offset+n>bytes.length) {
   bytes=createHash('sha512').update(token+'/'+block++).digest();
   offset=0;
  }
  const pos=offset;
  offset+=n;
  return n===8?bytes.readBigUInt64LE(pos):bytes.readUInt32LE(pos);
 };
 return {seed:[next(8),next(8),next(8),next(8)],initialShuffleRandomUint32:()=>next(4)};
}
const byAttack=(a,b)=>b.getAtk()-a.getAtk();
function group(request, order, idx, chosen, size){
 if(chosen.length===size) return request.validateSelection(chosen)?chosen:null;
 for(let j=idx;j<=order.length-size+chosen.length;j++){
  const r=group(request,order,j+1,[...chosen,order[j]],size);
  if(r) return r;
 }
 return null;
}
function decide(g,r){
 const p=g.pendingNativeDecision;
 if(p.type===M.SELECT_CHAIN){
  // Seules les cartes connues et proposées par l'interface sont examinées.
  const i=r.choices.find(c=>c.value!==null && /Force de Miroir|Trappe|Robot Synchronique/i.test(c.label));
  return i?.value??(p.forced?0:null);
 }
 if(p.type===M.SELECT_UNSELECT_CARD) return p.can_finish?null:r.choices.find(c=>!c.selected&&c.value!==null)?.value??null;
 if(p.type===M.SELECT_EFFECTYN) return p.card?.code===63977008||Number(p.code)===63977008;
 if(p.type===M.SELECT_YESNO) return false;
 if(p.type===M.SELECT_PLACE||p.type===M.SELECT_DISFIELD) return r.candidates.slice(0,p.count||1).map(c=>c.uid);
 if(p.type===M.SELECT_POSITION||p.type===M.SELECT_OPTION) return r.choices[0].value;
 if([M.SELECT_CARD,M.SELECT_SUM,M.SELECT_TRIBUTE].includes(p.type)){
  const pool=[...g.playerHand,...g.playerGraveyard,...g.opponentGraveyard,...g.getMonsterEntries('player').map(x=>x.card)];
  const score=c=>{
   const item=pool.find(x=>x.name===c.name);
   if(!item||!item.getAtk) return 0;
   return item.getAtk()*((r.discard||p.type!==M.SELECT_CARD)?-1:1);
  };
  const order=[...r.candidates].sort((a,b)=>score(b)-score(a)).map(c=>c.uid);
  for(let size=r.minimum;size<=Math.min(r.maximum,order.length);size++){
   const sel=group(r,order,0,[],size);
   if(sel) return sel;
  }
 }
 throw Error('Aucun choix légal identifié pour '+r.nativeKind);
}
function command(g,a,used){
 const hand=g.playerHand;
 const enemy=g.getMonsterEntries('opponent');
 const own=g.getMonsterEntries('player').map(e=>e.card);
 const available=k=>a.nativeActions.filter(act=>act.kind===k&&!used.has(k+'/'+act.cardUid)).map(act=>act.card);
 const action=(k,c)=>a.nativeActions.find(x=>x.kind===k&&x.card===c);
 const activate=available('SELECT_ACTIVATE');
 const code=id=>activate.find(c=>Number(c.id)===id);
 const cast=(c)=>action('SELECT_ACTIVATE',c);
 if(enemy.length&&code(12580477))return cast(code(12580477));
 if(code(55761792))return cast(code(55761792));
 if(code(24094653))return cast(code(24094653));
 if(code(83764718))return cast(code(83764718));
 const trap=available('SELECT_SPELL_SET').find(c=>[44095762,4206964].includes(Number(c.id)));
 if(trap)return action('SELECT_SPELL_SET',trap);
 const flip=available('SELECT_POS_CHANGE').filter(c=>c.position==='defense' && (c.getAtk()>=1300||hand.some(x=>Number(x.id)===63977008))).sort(byAttack)[0];
 if(flip)return action('SELECT_POS_CHANGE',flip);
 const ext=available('SELECT_SPECIAL_SUMMON').sort(byAttack).find(c=>c.getAtk()>=2200||own.length>=4);
 if(ext)return action('SELECT_SPECIAL_SUMMON',ext);
 const normals=available('SELECT_SUMMON').sort(byAttack);
 const junk=normals.find(c=>Number(c.id)===63977008&&g.playerGraveyard.some(x=>x.level===2));
 const normal=junk||normals[0];
 const wall=available('SELECT_MONSTER_SET').sort((a,b)=>b.getDef()-a.getDef())[0];
 const strongest=Math.max(0,...enemy.filter(e=>!e.card.isSetFaceDown&&e.card.position==='attack').map(e=>e.card.getAtk()));
 if(normal&&(normal===junk||normal.getAtk()>=Math.max(1200,strongest)))return action('SELECT_SUMMON',normal);
 if(wall&&(!normal||wall.getDef()>normal.getAtk()||normal.getAtk()<strongest))return action('SELECT_MONSTER_SET',wall);
 if(normal)return action('SELECT_SUMMON',normal);
 if(!g.playerFieldSpell){
  const field=activate.find(x=>[86318356,59197169,87430998].includes(Number(x.id)));
  if(field)return cast(field);
 }
 return null;
}
function attack(g,a){
 const enemies=g.getMonsterEntries('opponent');
 const power=c=>c.position==='defense'?c.getDef():c.getAtk();
 const shown=enemies.filter(e=>!e.card.isSetFaceDown).sort((a,b)=>power(b.card)-power(a.card));
 const unknown=enemies.find(e=>e.card.isSetFaceDown);
 const attackers=g.getMonsterEntries('player').filter(e=>a.attackCardUids.includes(e.card.uid)).sort((a,b)=>byAttack(a.card,b.card));
 for(const src of attackers){
  const dest=shown.find(e=>power(e.card)<src.card.getAtk());
  if(dest)return [src,dest];
  if(a.directAttackCardUids.includes(src.card.uid))return [src,null];
  if(unknown&&src.card.getAtk()>=900)return [src,unknown];
 }
 return null;
}
async function run(v,index,i){
 const [deck,name]=decks[index];
 const id='city-'+v.index+'-'+deck;
 const entry=cityEntry(id);
 const {player,opponent}=playableDecks(id);
 const token=nonce+'/'+id+'/'+i;
 const base={seed:token,site:v.index,lieu:v.title,adversaire:entry.opponentName,deck,nom:name,niveau:entry.aiDifficulty,debut:entry.firstPlayerId};
 if(policy)base.pilote=policy;
 const tracker=createCampaignDuelTracker('mesure-'+i);
 const pilot=fusion?fusion(command,decide,M):{command,decide};
 const used=new Set();
 let moves=0,decisions=0,step='création',turn=-1;
 const g=new NativeDuelGame({
  onAnimation:tracker.recordAnimation,onStateChange:tracker.observeState,
  onDecision:r=>{if(++decisions>700)throw Error('boucle de réponse');return pilot.decide(view,r);}
 },{rulesMode:'strict',nativeResources:resources,aiDifficulty:entry.aiDifficulty,aiDelay:0,
  ...randomFor(token),runtimeOptions:{coreModule,createCore:()=>core}});
 const view=policy?fusionView(g):g;
 try{
  assert.ok(await g.startDuel(player.mainDeck,opponent.mainDeck,player.extraDeck,opponent.extraDeck,{startingPlayer:entry.firstPlayerId}),g.nativeError);
  assert.equal(g.runtime.options.flags,NATIVE_TCG_DUEL_FLAGS);
  assert.equal(g.engine,'ocgcore-wasm');
  while(!g.winner&&g.turnCount<=100){
   if(g.turnCount!==turn){used.clear();turn=g.turnCount;}
   if(++moves>900)throw Error('boucle de commandes');
   const a=g.getAvailableActions();
   const action=pilot.command(view,a,used);
   const atk=(pilot.attack??attack)(view,a);
   if(action){
    used.add(action.kind+'/'+action.cardUid);
    step=action.kind+' '+action.card.name;
    assert.ok(await g.activateNativeAction(action.id),g.nativeError||step);
   }else if(atk){
    step='attaque';
    assert.ok(await g.executeAttack(...atk),g.nativeError||step);
   }else{
    step=a.canBattlePhase?'battle':a.canEndPhase?'end':a.canMainPhase2?'main2':null;
    assert.ok(step,g.nativeError||'aucune transition de phase');
    assert.ok(await g.changePhase(step),g.nativeError||step);
   }
  }
  const goal=tracker.snapshot(g)[techniques[deck].stat]>0;
  return {...base,vainqueur:g.winner||'limite',raison:g.endReason,tours:g.turnCount,lp:g.playerLP,lpIA:g.opponentLP,technique:goal,decisions,moves};
 }catch(e){
  errorCount++;
  const message=e.message+(g.nativeError?' · '+g.nativeError:'');
  if(errorCount<=3)console.error(base.seed,g.turnCount,step,message,e.stack?.slice(0,610));
  return {...base,tours:g.turnCount,erreur:message,step};
 }finally{g.dispose();}
}
for(let i=Number(start);i<Number(end);i++){
 for(const v of venues.slice(+minSite,+maxSite))for(const j of decks.keys()){
  if(policy&&decks[j][0]!=='three-dragons')continue;
  const rec=await run(v,j,i);
  appendFileSync(out,JSON.stringify(rec)+'\n');
  count++;
  if(rec.vainqueur==='player')wins++;
 }
 console.log({i,count,erreurs:errorCount,victoires:wins,seconds:(Date.now()-t0)/1000});
}
if(errorCount)process.exitCode=1;
