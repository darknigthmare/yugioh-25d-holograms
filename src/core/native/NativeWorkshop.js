import { loadNativeCardResources } from './NativeCardData.js';
import { createNativeDuelRuntime } from './NativeDuelRuntime.js';
import { translateNativePrompt, nativeSelectablePlaces } from './NativeDuelDecisions.js';
import { workshops } from '../../content/StarWorkshops.js';

// Each attempt owns a complete, isolated processor. No replay bytes, player
// Deck, ticket, progression or decisions from a suspended match are shared.
const team={startingDrawCount:0,drawCountPerTurn:0};
const unavailable=()=>{throw new Error('Choix du moteur indisponible pour cet entraînement.');};
const key=ref=>ref.location+'-'+ref.sequence;
const tuner=63977008;
export async function openWorkshop(lesson,options={}){
  if(!workshops.includes(lesson))throw new TypeError('Atelier inconnu');
  const resources=options.resources??await loadNativeCardResources();
  const runtime=await createNativeDuelRuntime({...resources,...options.runtime,team1:team,team2:team,
    seed:[233n,1249n,6053n,8197n]});
  try {return begin(runtime,lesson);}catch(error){runtime.close();throw error;}
}

function begin(d,lesson){
  const C=d.constants;
  const {OcgMessageType:M,OcgLocation:L,OcgPosition:P,OcgResponseType:R,
    SelectIdleCMDAction:I,OcgQueryFlags:Q}=C;
  const target=Number(lesson.target.id);
  const own=(code,location,sequence=0,position=P.FACEDOWN_DEFENSE)=>
    d.addCard({controller:0,location,code:Math.abs(code),sequence,position});
  for(const n of lesson.hand)own(n,L.HAND);
  lesson.field.forEach((n,i)=>own(n,L.MZONE,i,n<0?P.FACEDOWN_DEFENSE:P.FACEUP_ATTACK));
  for(const n of lesson.grave)own(n,L.GRAVE,0,P.FACEUP_ATTACK);
  if(lesson.deck>=2)own(target,L.EXTRA);
  own(lesson.reserve,L.DECK);
  d.addCard({controller:1,location:L.DECK,code:lesson.reserve});
  d.start();

  let step,available=new Map(),history=[],actions=[],declared=false,confirmed=false;
  const flags=Q.CODE|Q.POSITION|Q.ATTACK|Q.DEFENSE|Q.OVERLAY_CARD;
  function cards(){
    const items=[];
    for(const location of [L.MZONE,L.SZONE,L.HAND,L.EXTRA,L.GRAVE]){
      d.queryLocation({controller:0,location,flags}).forEach((value,i)=>{
        if(!value?.code)return;
        const {code,position,attack,defense,overlayCards}=value,card=lesson.lookup(code);
        if(!card)unavailable();
        const zone=location===L.MZONE?'field':location===L.SZONE?'spell':location===L.GRAVE?'grave':
          location===L.HAND?'hand':'extra';
        items.push({key:key({location,sequence:i}),code,card,zone,index:i,
          faceDown:zone==='field'&&!!(position&(P.FACEDOWN_ATTACK|P.FACEDOWN_DEFENSE)),
          attack,defense,overlay:overlayCards?.length??0});
      });
    }
    return items;
  }
  function answer(value){
    const ref=translateNativePrompt(d.pendingPrompt,{constants:C,side:'player'});
    return ref?.toResponse(value);
  }
  function send(value){
    const response=answer(value);
    if(!response)unavailable();
    d.respond(response);
  }
  function addAction(ref,action,index,label){
    available.set(key(ref),{label,response:{type:R.SELECT_IDLECMD,action,index}});
  }
  function offer(prompt,board){
    const p=prompt;
    const choice={kind:'card',message:'Choisissez une carte.',options:[],cards:board};
    const select=(ref,value,label,selected=false)=>{
      if(ref.controller!==0||!board.some(x=>x.key===key(ref)&&x.code===ref.code))unavailable();
      available.set(key(ref),{label,value,selected});
    };
    if(p.type===M.SELECT_IDLECMD){
      if(confirmed&&board.some(x=>x.zone==='field'&&x.code===target))return {...choice,kind:'won',message:lesson.lesson};
      p.summons.forEach((ref,i)=>addAction(ref,I.SELECT_SUMMON,i,'Invoquer'));
      p.special_summons.forEach((ref,i)=>addAction(ref,I.SELECT_SPECIAL_SUMMON,i,'Invoquer'));
      p.activates.forEach((ref,i)=>addAction(ref,I.SELECT_ACTIVATE,i,'Activer'));
      choice.kind=available.size?'command':'blocked';
      choice.message=available.size?'Choisissez une carte pour l’Invoquer ou l’activer.':
        'Aucune action de cet atelier ne mène à la cible. Revenez en arrière ou recommencez.';
    }else if(p.type===M.SELECT_CARD&&p.min===1&&p.max===1){
      choice.message=p.selects[0]?.location===L.EXTRA?'Choisissez votre monstre dans l’Extra Deck.':
        p.selects[0]?.location===L.HAND?'Choisissez le monstre à Invoquer par Rituel dans votre main.':
          'Choisissez le monstre à rappeler du Cimetière.';
      p.selects.forEach((ref,i)=>select(ref,[String(i)],'Choisir'));
    }else if(p.type===M.SELECT_UNSELECT_CARD){
      choice.message=p.can_finish?'Confirmez les Matériels ou retirez une carte.':'Choisissez un Matériel sur le plateau ou en main.';
      p.select_cards.forEach((ref,i)=>select(ref,i,'Ajouter'));
      p.unselect_cards.forEach((ref,i)=>select(ref,i+p.select_cards.length,'Retirer',true));
      if(p.can_finish)available.set('ok',{label:'Confirmer',value:null});
    }else if([M.SELECT_SUM,M.SELECT_TRIBUTE].includes(p.type)){
      choice.kind='group';
      choice.message=p.type===M.SELECT_TRIBUTE?'Choisissez les monstres à Sacrifier.':
        'Choisissez les Matériels ou Sacrifices, puis confirmez.';
      const q=translateNativePrompt(p,{constants:C,side:'player'});
      const selected=new Set();
      const sum=()=>[...selected].map(k=>available.get(k).value);
      p.selects.forEach((ref,i)=>select(ref,String(i),'Choisir'));
      choice.toggle=k=>{
        if(selected.has(k))selected.delete(k);else selected.add(k);
        const item=available.get(k);
        item.selected=selected.has(k);
        item.label=item.selected?'Retirer':'Choisir';
        const ids=sum();
        const valid=q.request.validateSelection(ids);
        available.set('ok',{value:ids,label:'Confirmer',disabled:!valid});
        choice.message=(q.request.selectionSummary?.(ids)||'Choisissez les cartes sur le plateau.')+
          (valid?' Confirmez pour continuer.':'');
      };
      available.set('ok',{label:'Confirmer',disabled:true});
    }else if(p.type===M.SELECT_PLACE){
      choice.kind='zone';
      choice.message='Choisissez une Zone Monstre libre.';
      nativeSelectablePlaces(p).forEach(({player,location,sequence},i)=>{
        if(player!==0||location!==L.MZONE)unavailable();
        available.set('zone-'+sequence,{label:sequence<5?'Zone '+(sequence+1):'Extra '+(sequence-4),value:[String(i)]});
      });
    }else if((p.type===M.SELECT_EFFECTYN&&p.code===tuner)||(p.type===M.SELECT_CHAIN&&p.selects.some(c=>c.code===tuner))){
      choice.kind='trigger';
      choice.message='Activer l’effet de Robot Synchronique pour rappeler un monstre de Niveau 2 ou moins ?';
      const chain=p.type===M.SELECT_CHAIN;
      available.set('yes',{label:'Activer',value:chain?p.selects.findIndex(r=>r.code===tuner):true});
      available.set('no',{label:'Passer',value:chain?null:false});
    }else unavailable();
    return choice;
  }
  function snapshot(){
    const options=[...available].map(([key,{label,selected,disabled}])=>({key,label,selected:!!selected,disabled:!!disabled}));
    return {kind:step.kind,message:step.message,options,cards:step.cards.map(c=>({...c})),moves:history.length,
      confirmed,actions:[...actions]};
  }
  function advance(){
    available=new Map();
    for(let n=0;n<64;n++){
      const {prompt:p,messages}=d.advance();
      if(d.errors.length||messages.some(m=>m.type===M.RETRY)||!p)unavailable();
      for(const m of messages){
        if(m.type===M.SUMMONING||m.type===M.SPSUMMONING)declared=m.code===target;
        if(m.type===M.SUMMONED||m.type===M.SPSUMMONED){
          if(declared)confirmed=true;
          declared=false;
        }
      }
      // This lesson isolates the procedure. Only irrelevant empty windows,
      // one Spell row slot and the default battle position are automated.
      if(p.type===M.SELECT_CHAIN&&!p.selects.length&&!p.forced){send(null);continue;}
      if(p.player!==0)unavailable();
      if(p.type===M.SELECT_POSITION){
        const position=[P.FACEUP_ATTACK,P.FACEUP_DEFENSE].find(v=>v&p.positions);
        send(position);continue;
      }
      if(p.type===M.SELECT_PLACE&&nativeSelectablePlaces(p).every(v=>v.location===L.SZONE)){
        send(['0']);continue;
      }
      step=offer(p,cards());
      if(step.kind==='won'||step.kind==='blocked')d.close();
      return;
    }
    unavailable();
  }
  function play(k){
    if(d.closed||!available.has(k)||available.get(k).disabled)return false;
    const choice=available.get(k);
    if(step.kind==='group'&&k!=='ok')step.toggle(k);
    else{
      if(choice.response)d.respond(choice.response);
      else send(choice.value);
      if(step.kind==='command')actions.push(step.cards.find(c=>c.key===k).code);
      advance();
    }
    history.push(k);
    return true;
  }
  advance();
  return {snapshot,play,history:()=>history.slice(),close:()=>d.close()};
}
