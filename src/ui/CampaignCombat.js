import { getLocalCardImagePath } from '../LocalCardImagePaths.js';

// Only this compact public record reaches 3D. A concealed card gets
// a back. An empty zone, a direct attack and an unknown public model
// are three distinct cases. No reference to a live card survives.
const shots=new WeakMap();
const actors=['player','opponent'];
const masked=Object.freeze({back:true,name:'Carte face cachée'});
const neutral=Object.freeze({name:'Zone Monstre'});
const life=n=>Number.isSafeInteger(n)&&n>=0&&n<=99999?n:null;
const hidden=v=>!v||v.isSetFaceDown||v.faceDown||v.hidden||v.private||v.isHidden;
function silhouette(card,position){
  if(hidden(card))return masked;
  const id=typeof card.id==='string'||typeof card.id==='number'?String(card.id):'';
  if(!/^\d{1,10}$/.test(id)||Number(id)<1)return neutral;
  const text=k=>typeof card[k]==='string'?card[k].slice(0,120):'';
  return Object.freeze({id,name:text('name')||'Monstre',attribute:text('attribute'),race:text('race'),
    type:text('type'),position:(position??card.position)==='defense'?'defense':'attack',
    src:getLocalCardImagePath(id,'small')});
}
function slot(ref){
  return ref&&Number.isInteger(ref.zoneIndex)&&ref.zoneIndex>=0&&
    ref.zoneIndex<({main:5,extra:2}[ref.zoneType]||0)?{zoneType:ref.zoneType,zoneIndex:ref.zoneIndex}:null;
}
function tubes(...slots){
  return slots.map(s=>s?.zoneType==='main'?s.zoneIndex:-1);
}
export function liveCombat(game,source,target,caption){
  if(!source||target===undefined||game?.engine!=='ocgcore-wasm')return;
  const start=slot(source),end=slot(target);
  if(!start||target!==null&&!end)return;
  const attack=game.getMonsterEntry('player',start)?.card;
  const defense=end&&game.getMonsterEntry('opponent',end)?.card;
  if(hidden(attack)||end&&!defense)return;
  const attacker=silhouette(attack);
  if(!attacker.id)return;
  return {attacker,defender:end?silhouette(defense):null,side:'player',caption,
    slots:tubes(start,end),life:[life(game.playerLP),life(game.opponentLP)]};
}

// The public journal already reconciles declaration, replay, final
// coordinates, destruction and Damage Step. Follow its accepted entries,
// never the occupant of a zone several messages or turns later.
export function recordCombat(row,event){
  if(!row||row.kind!=='battle'||hidden(event))return;
  if(event.type==='attack-impact'){
    if(!event.nativeBattleConfirmed||typeof event.direct!=='boolean'||!event.nativeAttackId||
      !actors.includes(event.attackerSide)||!actors.includes(event.target)||event.target===event.attackerSide)return;
    const source=slot({zoneType:event.atkZoneType,zoneIndex:event.atkZoneIndex});
    const target=event.direct?null:slot({zoneType:event.defZoneType,zoneIndex:event.defZoneIndex});
    if(!source||!event.direct&&!target)return;
    const attacker=silhouette(event.card);
    if(!attacker.id)return;
    shots.set(row,{replay:true,attacker,defender:target?neutral:null,side:event.attackerSide,
      source,target,slots:tubes(source,target),life:[null,null],removed:[false,false]});
    return;
  }
  const shot=shots.get(row);
  if(!shot)return;
  const i=event.target===shot.side?0:1;
  const ref=i?shot.target:shot.source;
  if(!ref||!actors.includes(event.target)||ref.zoneType!==event.zoneType||ref.zoneIndex!==event.zoneIndex)return;
  if(event.type==='battle-stats'&&event.participant===(i?'defender':'attacker')){
    if(i){
      if(event.card&&!hidden(event.card))shot.defender=silhouette(event.card,event.position);
    }else if(['attack','defense'].includes(event.position)){
      shot.attacker={...shot.attacker,position:event.position};
    }
  }else if(event.type==='destroy'&&event.nativeBattleDestruction===true&&event.hidden===false&&event.faceDown===false){
    shot.removed[i]=true;
  }
}
export function replayCombat(row){
  const shot=shots.get(row);
  if(!shot)return;
  return {...shot,removed:shot.removed.slice(),slots:shot.slots.slice(),life:shot.life.slice(),
    caption:row.lines.join('  ·  '),turn:row.turn};
}
