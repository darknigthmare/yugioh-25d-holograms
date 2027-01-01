import { loadNativeCardResources } from './NativeCardData.js';
import { createNativeDuelRuntime } from './NativeDuelRuntime.js';
import { nativeSelectablePlaces } from './NativeDuelDecisions.js';
import { NATIVE_TCG_DUEL_FLAGS } from './NativeTCGRuleProfile.js';
import { streetMatch } from '../../content/StarMeetings.js';

const team={startingLP:8000,startingDrawCount:0,drawCountPerTurn:0};
const requireStep=(condition,message)=>{
  if(!condition)throw new Error('Combat de rue · '+message);
};

// The chosen target's sequence, not its name, is passed to the engine.
// Both seats start with the actual cards from the challenge. No decisions
// from the player's running Duel are read or written during this exercise.
export async function playSparring(index,choice,options={}){
  const match=streetMatch(index);
  requireStep(match&&[0,1].includes(choice),'choix invalide');
  const resources=options.resources??await loadNativeCardResources();
  const d=await createNativeDuelRuntime({...resources,...options.runtime,flags:NATIVE_TCG_DUEL_FLAGS,
    team1:team,team2:team,seed:[1527n,1779n,709n,511n]});
  try{return play(d,match,choice);}finally{d.close();}
}
function play(d,match,choice){
  const {attacker,defenders,field}=match,defender=defenders[choice];
  const {OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,OcgQueryFlags:Q,
    SelectIdleCMDAction:I,SelectBattleCMDAction:B}=d.constants;
  const add=(code,controller,location,sequence=0,position=P.FACEDOWN_DEFENSE)=>
    d.addCard({code:Number(code),controller,location,sequence,position});
  const position=c=>c.position==='defense'?P.FACEUP_DEFENSE:P.FACEUP_ATTACK;
  const targets=[];
  const flags=Q.CODE|Q.POSITION|Q.ATTACK|Q.DEFENSE;
  add(attacker.id,0,L.MZONE,2,position(attacker));
  defenders.forEach((c,i)=>add(c.id,1,L.MZONE,3-i*2,position(c)));
  if(field)add(field.id,1,L.HAND);
  // Two real reserve cards prevent an empty Deck ending the exercise.
  add(83764718,0,L.DECK);
  add(83764718,1,L.DECK);
  d.start();
  let selected=false,turns=0,attackCount=0,activation=false;
  function wait(type){
    for(let i=0;i<64;i++){
      const {prompt:p,messages}=d.advance();
      requireStep(!d.errors.length&&p&&!messages.some(m=>m.type===M.RETRY),'réponse refusée');
      for(const m of messages){
        if(m.type===M.NEW_TURN)turns++;
        if(m.type===M.ATTACK)attackCount++;
        if(m.type===M.CHAIN_SOLVED)activation=true;
      }
      if(p.type===type)return p;
      if(p.type===M.SELECT_CHAIN&&!p.selects.length&&!p.forced)d.respond({type:R.SELECT_CHAIN,index:null});
      else if(p.type===M.SELECT_PLACE&&p.count===1){
        const places=nativeSelectablePlaces(p).filter(v=>v.player===1&&v.location===L.SZONE&&v.sequence===5);
        requireStep(places.length===1,'Zone Terrain indisponible');
        d.respond({type:R.SELECT_PLACE,places});
      }else if(p.type===M.SELECT_CARD&&p.min===1&&p.max===1&&!selected){
        const k=p.selects.findIndex(o=>o.controller===1&&o.location===L.MZONE&&o.sequence===3-choice*2&&o.code===Number(defender.id));
        requireStep(k>=0&&p.selects.length===2,'cible indisponible');
        for(const v of p.selects)targets.push(v.code);
        selected=true;
        d.respond({type:R.SELECT_CARD,indicies:[k]});
      }else requireStep(false,'fenêtre inattendue '+p.type);
    }
    requireStep(false,'nombre de décisions dépassé');
  }
  const main=(action,index=null)=>d.respond({type:R.SELECT_IDLECMD,action,index});
  let p=wait(M.SELECT_IDLECMD);
  requireStep(p.player===0&&p.to_ep,'premier tour');
  main(I.TO_EP);
  p=wait(M.SELECT_IDLECMD);
  requireStep(p.player===1,'tour adverse');
  if(field){
    const i=p.activates.findIndex(x=>x.code===Number(field.id)&&x.location===L.HAND);
    requireStep(i>=0,'activation du Terrain');
    main(I.SELECT_ACTIVATE,i);
    p=wait(M.SELECT_IDLECMD);
    requireStep(activation&&d.queryCard({controller:1,location:L.SZONE,sequence:5,flags:Q.CODE})?.code===Number(field.id),'Terrain absent');
  }
  requireStep(p.to_ep,'fin de tour');
  main(I.TO_EP);
  p=wait(M.SELECT_IDLECMD);
  requireStep(p.player===0&&p.to_bp&&turns===3,'Battle Phase');
  [attacker,...defenders].forEach((c,i)=>{
    const actual=d.queryCard({controller:i?1:0,location:L.MZONE,sequence:i?5-2*i:2,flags});
    requireStep(actual?.code===Number(c.id)&&actual.attack===c.atk&&actual.defense===c.def&&actual.position===position(c),'valeurs du plateau');
  });
  main(I.TO_BP);
  p=wait(M.SELECT_BATTLECMD);
  const a=p.attacks.findIndex(c=>c.code===Number(attacker.id));
  requireStep(a>=0,'attaquant absent');
  d.respond({type:R.SELECT_BATTLECMD,action:B.SELECT_BATTLE,index:a});
  p=wait(M.SELECT_BATTLECMD);
  requireStep(selected&&p.to_m2&&attackCount===1,'attaque incomplète');
  d.respond({type:R.SELECT_BATTLECMD,action:B.TO_M2,index:null});
  wait(M.SELECT_IDLECMD);
  const [attackerDamage,defenderDamage]=d.queryField().players.map(o=>8000-o.lp);
  const fallen=(controller,c)=>d.queryLocation({controller,location:L.GRAVE,flags:Q.CODE}).some(x=>x?.code===Number(c.id));
  const result={attackerDamage,defenderDamage,attackerDestroyed:fallen(0,attacker),defenderDestroyed:fallen(1,defender)};
  const survivor=d.queryCard({controller:1,location:L.MZONE,sequence:1+2*choice,flags});
  const other=defenders[1-choice];
  requireStep(survivor?.code===Number(other.id)&&survivor.position===position(other),'autre monstre absent');
  const target=d.queryCard({controller:1,location:L.MZONE,sequence:3-2*choice,flags});
  requireStep(result.defenderDestroyed?!target?.code:target?.code===Number(defender.id),'cible incohérente');
  return {attacker,defender,field,result,targets,turns,attackCount,activation};
}
