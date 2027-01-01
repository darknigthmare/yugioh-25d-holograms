import test from 'node:test';
import assert from 'node:assert/strict';
import { balancedPilot,fusionPilot } from '../scripts/star-distribution-fusion.mjs';
import { tempoPilot } from '../scripts/star-fusion-tempo.mjs';
import { fusionView } from '../scripts/star-fusion-view.mjs';
import { compareFusion } from '../scripts/compare-star-fusion.mjs';
import { cityEntry,duelSites,encounterId } from '../src/content/StarCircuit.js';
import { OcgMessageType as M,OcgResponseType as R,OcgLocation as L } from '../src/core/native/vendor/ocgcore/index.js';
import { translateNativePrompt } from '../src/core/native/NativeDuelDecisions.js';

const dragon=89631139, ultimate=23995346, poly=24094653, kuriboh=40640057, mirror=44095762;
const pilot=()=>tempoPilot(()=>null,()=>-1,M);
const troop=(uid,id,atk=0,def=0,position='attack')=>Object.freeze({
  uid,id,position,getAtk:()=>atk,getDef:()=>def
});
const blue=troop(11,dragon,3000,2500);
const wall=troop(12,15025844,800,2000,'defense');
const rear=troop(15,13039848,1300,2000,'defense');
const scout=troop(13,91152256,1400,1200);
const foe=troop(14,5053103,1700,1000);
const hidden=new Proxy({},{
  get(_,key) {
    if(key==='isSetFaceDown')return true;
    throw Error('Carte cachée consultée');
  }
});
const entries=cards=>cards.map((card,zoneIndex)=>({card,zoneIndex}));
function game(own=[],enemy=[]) {
  const forbid=()=>{throw Error('Zone privée consultée');};
  const field={player:entries(own),opponent:entries(enemy)};
  return {
    playerLP:8000,opponentLP:8000,turnCount:4,playerHand:[],playerExtraDeck:[{id:ultimate}],
    playerGraveyard:[],opponentGraveyard:[],playerSpells:[],opponentSpells:[],
    getMonsterEntries:side=>field[side],
    get runtime(){return forbid();},get playerDeck(){return forbid();},get opponentDeck(){return forbid();},
    get opponentHand(){return forbid();},get opponentExtraDeck(){return forbid();}
  };
}
const act=(card,kind='SELECT_SUMMON')=>Object.freeze({kind,cardUid:card.uid,card});
const choices=(...items)=>({nativeActions:Object.freeze(items),canBattlePhase:true});
const battle=(...cards)=>({attackCardUids:cards.map(c=>c.uid),directAttackCardUids:[]});
const run=(p,g,a,used=new Set())=>p.command(g,a,used);

test('Fusion · conserver les deux Matériels face au risque, puis tenter une percée sur offre du moteur',()=>{
  const p=pilot(),standard=balancedPilot(()=>null,()=>-1,M);
  const g=game([wall,rear],[foe]);
  g.playerHand=[blue,{id:dragon}];
  const summon=act(blue),offer=choices(summon);
  for(const turn of [4,6,8,10,20,34,36,46]) {
    g.turnCount=turn;
    assert.equal(run(p,g,offer),null);
  }
  g.turnCount=48;
  assert.equal(run(standard,g,offer),null);
  assert.equal(run(p,g,offer),summon);
  assert.equal(run(p,g,choices()),null);
  assert.equal(run(p,g,offer,new Set(['SELECT_SUMMON/11'])),null);
  assert.equal(run(p,g,{...offer,canBattlePhase:false}),null);
  const fusion=act(troop(27,poly),'SELECT_ACTIVATE');
  assert.equal(run(p,g,choices(summon,fusion)),fusion);
});

test('Fusion · débloquer une attaque derrière Force de Miroir sans compter les requêtes comme des tours',()=>{
  const g=game([wall,rear],[foe]);
  g.turnCount=24;
  g.playerHand=[scout];
  g.playerSpells=[{id:mirror}];
  const p=pilot(),summon=act(scout),a=choices(summon);
  for(let i=0;i<20;i++)assert.equal(run(p,g,a),null);
  g.turnCount+=4;
  g.playerLP-=500;
  assert.equal(run(p,g,a),null);
  g.turnCount+=4;
  assert.equal(run(p,g,a),null);
  g.turnCount+=2;
  assert.equal(run(p,g,a),summon);
  assert.equal(run(pilot(),g,a),null);
  g.playerSpells=[];
  assert.equal(run(p,g,a),null);
});

test('Fusion · finir sur un Terrain libre, préserver le défenseur si les dommages sont insuffisants',()=>{
  const g=game([wall]);
  const flip=act(wall,'SELECT_POS_CHANGE');
  const p=pilot(),a=choices(flip);
  g.opponentLP=801;
  assert.equal(run(p,g,a),null);
  g.opponentLP=800;
  assert.equal(run(p,g,a),flip);
  g.opponentLP=1900;
  g.turnCount=40;
  assert.equal(run(p,g,a),flip);
  g.opponentSpells=[hidden];
  assert.equal(run(p,g,a),null);
  g.playerExtraDeck=[];
  assert.equal(run(p,g,a),null);
});

test('Fusion · les cartes Posées et les zones privées ne donnent aucune information au pilote',()=>{
  const g=game([scout],[hidden]);
  g.opponentSpells=[hidden];
  g.turnCount=38;
  for(const create of [fusionPilot,balancedPilot,tempoPilot]) {
    const p=create(()=>null,()=>-1,M);
    assert.equal(run(p,g,choices()),null);
    assert.equal(run(p,fusionView(g),choices()),null);
  }
  const p=pilot();
  const [actor,target]=p.attack(g,battle(scout));
  assert.equal(actor.card,scout);
  assert.equal(target.card,hidden);
  const [,masked]=p.attack(fusionView(g),battle(scout));
  assert.equal(masked.zoneIndex,target.zoneIndex);
  assert.equal(masked.card.uid,undefined);
  assert.equal(p.attack(g,battle()),null);
});

test('Fusion · la vue de décision ne transmet ni carte adverse cachée ni référence interne',()=>{
  const g=game([blue],[hidden,foe]);
  g.opponentSpells=[hidden,null,hidden];
  g.pendingNativeDecision={type:M.SELECT_CHAIN,forced:false,card:hidden};
  g.chain={links:[hidden]};
  const view=fusionView(g);
  for(const name of ['playerDeck','opponentDeck','opponentHand','opponentExtraDeck','runtime']) {
    assert.equal(view[name],undefined);
  }
  assert.equal(view.pendingNativeDecision.card,undefined);
  assert.equal(view.chain.links.length,1);
  assert.equal(view.chain.links[0],undefined);
  assert.deepEqual(view.opponentSpells,[true,false,true]);
  const [back,visible]=view.getMonsterEntries('opponent');
  assert.notEqual(back.card,hidden);
  assert.deepEqual(back.card,{isSetFaceDown:true});
  assert.equal(back.zoneIndex,0);
  assert.equal(visible.card,foe);
  assert.equal(view.getMonsterEntries('player')[0].card,blue);
  g.playerLP=2400;
  assert.equal(view.playerLP,2400);
});

test('Fusion · respecter une carte Posée sans deviner son identité et sans offrir un Kuriboh',()=>{
  const g=game([wall,rear],[foe]),p=pilot();
  g.turnCount=52;
  const weak=troop(48,kuriboh,300,200),summon=act(scout);
  g.playerHand=[blue,scout,weak,{id:poly}];
  g.playerSpells=[{id:mirror}];
  g.opponentSpells=[hidden];
  const offer=choices(act(blue),summon,act(weak));
  assert.equal(run(p,g,offer),summon);
  g.opponentSpells=[{id:mirror}];
  assert.equal(run(p,g,offer),summon);
  g.opponentSpells=[];
  g.playerSpells=[];
  assert.equal(run(p,g,offer).card,blue);
});

test('Fusion · garder les Dragons, Monster Reborn et une seule Polymérisation lors de la défausse',()=>{
  const g=game(),p=pilot();
  g.playerHand=[blue,troop(18,poly),troop(21,83764718),scout,troop(25,poly),
    troop(26,dragon,3000,2500),troop(29,mirror),troop(33,4206964)];
  const selects=[2,4,0,6,5,7,3,1].map(sequence=>({
    code:g.playerHand[sequence].id,controller:0,location:L.HAND,sequence
  }));
  g.pendingNativeDecision={type:M.SELECT_CARD,player:0,min:2,max:2,can_cancel:false,selects};
  const {request:r,toResponse}=translateNativePrompt(g.pendingNativeDecision,{selectionHint:501});
  const view=fusionView(g);
  assert.deepEqual(toResponse(p.decide(view,r)),{type:R.SELECT_CARD,indicies:[7,6]});
  assert.equal(p.decide(view,{...r,validateSelection:()=>false}),-1);
  const candidates=[...r.candidates,{uid:'8',boardRef:{side:'opponent',zoneType:'hand',zoneIndex:0}}];
  assert.equal(p.decide(view,{...r,candidates,validateSelection(){throw Error('Défausse étrangère');}}),-1);
});

test('Fusion · relancer un Matériel au Cimetière seulement si la sélection proposée est valide',()=>{
  const g=game(),p=pilot();
  const selects=[{code:scout.id,controller:0,location:L.GRAVE,sequence:0},
    {code:dragon,controller:1,location:L.GRAVE,sequence:2}];
  g.pendingNativeDecision={type:M.SELECT_CARD,player:0,min:1,max:1,can_cancel:false,selects};
  const {request:r,toResponse}=translateNativePrompt(g.pendingNativeDecision);
  const view=fusionView(g);
  assert.deepEqual(toResponse(p.decide(view,r)),{type:R.SELECT_CARD,indicies:[1]});
  assert.equal(p.decide(view,{...r,validateSelection:()=>false}),-1);
  const other={source:'hand',get artId(){throw Error('Illustration privée');},uid:'0'};
  assert.equal(p.decide(view,{...r,candidates:[other]}),-1);
});

test('Fusion · conclure contre la cible faible ou réserver la forte ATK pour une attaque directe',()=>{
  const p=pilot();
  const g=game([scout,blue],[foe,troop(27,91152256,1400,1200)]);
  g.opponentLP=1600;
  assert.equal(p.attack(g,battle(blue,scout))[1].card.uid,27);
  g.opponentLP=1601;
  assert.equal(p.attack(g,battle(blue,scout))[1].card,foe);
  const defense=game([scout,blue],[troop(16,91152256,1400,1200,'defense')]);
  assert.equal(p.attack(defense,battle(blue,scout))[0].card,scout);
  const clear=game([scout,blue]);
  assert.equal(p.attack(clear,battle(scout,blue)),null);
  const a={...battle(scout,blue),directAttackCardUids:[scout.uid]};
  assert.deepEqual(p.attack(clear,a),[clear.getMonsterEntries('player')[0],null]);
});

test('Fusion · pression supplémentaire en fin de Duel seulement lorsque les zones adverses sont libres',()=>{
  const p=pilot(),g=game([blue]);
  g.turnCount=38;
  const extra=act(wall);
  const summon=act(scout);
  const a=choices(extra);
  g.playerHand=[scout,wall];
  g.opponentSpells=[hidden];
  assert.equal(run(p,g,a),null);
  assert.equal(run(p,g,choices(summon)),summon);
  g.opponentSpells=[];
  assert.equal(run(p,g,a),extra);
});

test('Fusion · une égalité ATK/ATK ouvre la ligne à un second attaquant, une égalité ATK/DEF la laisse fermée',()=>{
  const p=pilot(),follow=troop(21,kuriboh,300,200);
  const g=game([scout,follow],[troop(22,91152256,1400,1200)]);
  assert.equal(p.attack(g,battle(scout)),null);
  assert.equal(p.attack(g,battle(scout,follow))[0].card,scout);
  const blocked=game([scout,follow],[troop(23,41392891,1300,1400,'defense')]);
  assert.equal(p.attack(blocked,battle(scout,follow)),null);
});

test('Fusion · conserver les choix de Chaîne obligatoires et la fenêtre de Kuriboh',()=>{
  const g=game(),view=fusionView(g);
  const p=tempoPilot(()=>null,(v)=>v.pendingNativeDecision.forced?0:null,M);
  g.playerHand=[{id:kuriboh}];
  g.chain={links:[]};
  const reply=(code,location,forced)=>{
    const selects=[{code,location,controller:0,sequence:0}];
    g.pendingNativeDecision={type:M.SELECT_CHAIN,player:0,forced,selects};
    const {request,toResponse}=translateNativePrompt(g.pendingNativeDecision);
    return toResponse(p.decide(view,request));
  };
  assert.deepEqual(reply(kuriboh,L.HAND,false),{type:R.SELECT_CHAIN,index:0});
  g.chain.links.push(hidden);
  assert.deepEqual(reply(kuriboh,L.HAND,false),{type:R.SELECT_CHAIN,index:null});
  // Sangan dans le Cimetière fournit le cas opposé d'un effet obligatoire.
  assert.deepEqual(reply(26202165,L.GRAVE,true),{type:R.SELECT_CHAIN,index:0});
});

function sample() {
  const deck='three-dragons';
  return ['habituel','fusion','equilibre','tempo'].map(pilote=>duelSites.map(v=>{
    const m=cityEntry(encounterId(v,deck));
    return {seed:'test/'+m.id+'/0',pilote,site:v.index,lieu:m.title,adversaire:m.opponentName,
      debut:m.firstPlayerId,niveau:m.aiDifficulty,deck,vainqueur:'player',lp:500,lpIA:0,
      tours:10,raison:'lp_zero',technique:false,moves:23,decisions:4};
  }));
}

test('Mesure Fusion · distinguer les deux Decks épuisés, les victoires et les Fusions en remettant les séries en ordre',()=>{
  const rows=sample();
  const end={raison:'deck_out',lpIA:1000,tours:72,technique:true};
  Object.assign(rows[2][0],end);
  Object.assign(rows[2][1],end,{vainqueur:'opponent'});
  Object.assign(rows[3][2],end);
  Object.assign(rows[3][1],{vainqueur:'opponent',lp:0,lpIA:1000});
  rows[3].reverse();
  const {bilans,passageATempo,parLieu}=compareFusion(1,rows);
  assert.equal(bilans.equilibre.epuisements,2);
  assert.equal(bilans.equilibre.deckDuPilote,1);
  assert.equal(bilans.equilibre.deckAdverse,1);
  assert.equal(bilans.equilibre.fusions,2);
  assert.equal(bilans.equilibre.mediane,10);
  assert.equal(bilans.equilibre.commandes,duelSites.length*23);
  assert.equal(bilans.equilibre.decisions,duelSites.length*4);
  assert.equal(parLieu[0].bilans.equilibre.mediane,72);
  assert.equal(parLieu[2].bilans.tempo.deckAdverse,1);
  assert.equal(bilans.equilibre.victoiresAvecFusion,1);
  assert.equal(bilans.equilibre.victoiresAuxLP,duelSites.length-2);
  assert.equal(bilans.tempo.victoires,duelSites.length-1);
  assert.deepEqual(passageATempo.equilibre.epuisements,{apparitions:1,disparitions:2,p:1});
  assert.deepEqual(passageATempo.equilibre.victoires,{apparitions:0,disparitions:0,p:1});
});

test('Mesure Fusion · le test exact porte sur les seules paires qui changent',()=>{
  const rows=sample();
  for(const r of rows[3].slice(0,6))r.technique=true;
  const report=()=>compareFusion(1,rows).passageATempo.equilibre.fusions;
  assert.equal(report().p,2/64);
  rows[2][7].technique=true;
  assert.ok(Math.abs(report().p-2*8/128)<Number.EPSILON);
  rows[3][7].technique=true;
  assert.equal(report().p,2/64);
});

test('Mesure Fusion · refuser les doublons, les séries tronquées, les tirages disjoints et les fins incohérentes',()=>{
  for(const change of [
    rows=>rows.pop(),
    rows=>rows[0].pop(),
    rows=>rows[2][0]=rows[2][1],
    rows=>rows[3][0].seed='autre/city-0-three-dragons/0',
    rows=>rows[3][1].pilote='fusion',
    rows=>rows[2][2].niveau='easy-mode',
    rows=>rows[2][3].debut='player',
    rows=>rows[1][1].vainqueur='limite',
    rows=>rows[1][1].raison='deck_out',
    rows=>rows[1][1].erreur='commande refusée',
    rows=>rows[1][1].erreur=null,
    rows=>rows[2][4].technique=1,
    rows=>rows[2][4].tours=0,
    rows=>rows[2][4].moves=901,
    rows=>rows[3][2].decisions=-1,
    rows=>rows[3][0].lp=0,
    rows=>rows[1][1].lpIA=500
  ]) {
    const rows=sample();
    change(rows);
    assert.throws(()=>compareFusion(1,rows));
  }
});
