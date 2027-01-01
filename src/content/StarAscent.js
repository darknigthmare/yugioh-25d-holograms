import { buildMissionDecks } from './SoloCampaign.js';
import { getLocalCardImagePath } from '../LocalCardImagePaths.js';
import { calculateBattleOutcome } from '../core/BattleEngine.js';

// A short, face-up seeding exercise between two strict TCG Duels. Each
// participant has completed a first turn. All reserves are public subsets
// of their actual Deck. No effects, drawn cards or hidden decisions.
const order=[
  ['tribute-investment',13039848,14898066,88819587,48305365,91152256,15025844,97590747],
  ['measured-resistance',88819587,91152256,14898066,97590747,5053103,48305365,64428736],
  ['adaptive-finale',88819587,97590747,14898066,15025844,66602787,88819587,97590747],
  ['synchronization',91152256,97590747,15025844,13039848,66602787,91152256,97590747]
];
export const liftHosts=[-1,6,7,4];
const sets=[];
function reserve(i){
  if(sets[i])return sets[i];
  const [id,...ids]=order[i];
  const deck=buildMissionDecks(id)[i?'opponent':'player'].mainDeck.slice();
  return sets[i]=ids.map(code=>{
    const j=deck.findIndex(c=>Number(c.id)===code&&c.type==='Normal Monster'&&c.level<5);
    const src=getLocalCardImagePath(code,'small');
    if(j<0||!src)throw new Error('Monstre de nacelle introuvable · '+code);
    return Object.freeze({...deck.splice(j,1)[0],src,position:'attack'});
  });
}
export function readyAscent(){
  return {turn:0,round:0,eliminated:[],seats:liftHosts.map((host,i)=>({
    host,lp:4000,seat:i,card:reserve(i)[0],cursor:1
  }))};
}
export function liftHeight(player){
  return -71+70.8*(1-player.lp/4000);
}
const power=c=>c?{position:c.position,getAtk:()=>c.atk,getDef:()=>c.def}:null;
export function projectedAttack(match,seat){
  const actor=match.seats[match.turn],target=match.seats[seat];
  if(match.eliminated.length>=2||!target?.lp||target===actor||!actor.card)return null;
  return calculateBattleOutcome(power(actor.card),power(target.card));
}
export function onStandby(player){
  return reserve(player.seat)[player.cursor]||null;
}
function targetFor(match){
  let pick=-1,score=-Infinity;
  for(let k=1;k<4;k++){
    const seat=(match.turn+k)%4,other=match.seats[seat];
    const hit=projectedAttack(match,seat);
    if(!hit)continue;
    const value=hit.defenderDamage-hit.attackerDamage+
      (hit.defenderDamage>=other.lp?4500:0)+
      (hit.defenderDestroyed?140:0)-(hit.attackerDestroyed?170:0);
    if(value>score){pick=seat;score=value;}
  }
  return pick;
}
// Compulsory attacks keep the exercise finite. A destroyed monster is
// replaced only at the start of its owner's next turn. With no reserve,
// that player must pass and can be attacked directly.
export function liftTurn(match,seat){
  const {turn,seats,eliminated}=match;
  if(eliminated.length>=2)return null;
  const p=seats[turn];
  const chosen=turn||!p.card?targetFor(match):seat;
  if(!turn&&p.card&&(!Number.isInteger(seat)||seat<1||seat>3))return null;
  const hit=projectedAttack(match,chosen);
  if(p.card&&!hit)return null;
  const event={turn,attacker:p.card,target:chosen,defender:seats[chosen]?.card||null,hit};
  if(hit){
    const q=seats[chosen];
    for(const [who,lost,damage] of [[p,hit.attackerDestroyed,hit.attackerDamage],[q,hit.defenderDestroyed,hit.defenderDamage]]){
      who.lp=Math.max(0,who.lp-damage);
      if(lost)who.card=null;
      if(!who.lp)eliminated.push(who.seat);
    }
  }
  if(eliminated.length<2){
    do{
      match.turn=(match.turn+1)%4;
      if(!match.turn)match.round++;
    }while(!seats[match.turn].lp);
    const next=seats[match.turn];
    if(!next.card&&onStandby(next)){
      next.card=onStandby(next);
      next.cursor++;
    }
    // Deck exhaustion can decide the last place when the remaining
    // entrants have traded their entire reserve.
    if(!seats.some(s=>s.lp&&(s.card||onStandby(s)))){
      for(const s of seats.filter(s=>s.lp).sort((a,b)=>a.lp-b.lp||a.seat-b.seat)){
        if(eliminated.length===2)break;
        eliminated.push(s.seat);
      }
    }
  }
  return event;
}
export function pairing(match){
  const out=match.eliminated;
  if(out.length!==2)return null;
  const alive=match.seats.filter(s=>!out.includes(s.seat));
  const other=out.includes(0)?alive:out.map(i=>match.seats[i]);
  const semi=(out.includes(0)?out:alive.map(p=>p.seat)).find(i=>i);
  const final=other.slice().sort((a,b)=>b.lp-a.lp||
    (b.card?.atk||0)-(a.card?.atk||0)||a.seat-b.seat)[0].host;
  return [liftHosts[semi],final];
}

// Rebuild the table, including automatic turns, from the human's targets.
// Only the player's sequence is persisted. Keep the validation cost bounded.
export function replayAscent(choices){
  if(!Array.isArray(choices)||choices.length>28)return null;
  const match=readyAscent();
  for(const seat of choices){
    if(match.eliminated.length===2||match.turn||!match.seats[0].card||!liftTurn(match,seat))return null;
    while(match.eliminated.length<2&&(match.turn||!match.seats[0].card)){
      if(!liftTurn(match))return null;
    }
  }
  return match;
}
