import { loadNativeCardResources } from './NativeCardData.js';
import { createNativeDuelRuntime } from './NativeDuelRuntime.js';
import { translateNativePrompt } from './NativeDuelDecisions.js';
import { nativeChainDecisionInfo,nativeTriggerOrder } from './NativeChainDecisionInfo.js';
import { chainLessons } from '../../content/StarChainLessons.js';

const team={startingDrawCount:0,drawCountPerTurn:0};
const key=ref=>[ref.controller,ref.location,ref.sequence].join('-');
const unavailable=()=>{throw new Error('Choix du moteur indisponible pour cette Chaîne.');};

export async function openChainLab(lesson,options={}){
  if(!chainLessons.includes(lesson))throw new TypeError('Position inconnue');
  const resources=options.resources??await loadNativeCardResources();
  const runtime=await createNativeDuelRuntime({...resources,...options.runtime,team1:team,team2:team,
    seed:[911n,687n,307n,435n]});
  try{return begin(runtime,lesson);}catch(error){runtime.close();throw error;}
}

function begin(d,lesson){
  const C=d.constants;
  const {OcgMessageType:M,OcgResponseType:R,OcgLocation:L,OcgPosition:P,OcgQueryFlags:Q,
    SelectIdleCMDAction:I,SelectBattleCMDAction:B}=C;
  const zones={hand:L.HAND,field:L.MZONE,set:L.SZONE,arena:L.SZONE,grave:L.GRAVE,deck:L.DECK,banished:L.REMOVED};
  const flags=Q.CODE|Q.POSITION|Q.ATTACK|Q.DEFENSE;
  for(const [controller,parts] of [lesson.us,lesson.them].entries()){
    for(const [zone,pile] of Object.entries({deck:[89631139],...parts})){
      pile.forEach((code,i)=>d.addCard({controller,code,location:zones[zone],sequence:zone==='arena'?5:i,
        position:['field','grave','arena'].includes(zone)?P.FACEUP_ATTACK:P.FACEDOWN_DEFENSE}));
    }
  }
  d.start();
  let step,started=false;
  const moves=[],chains=[],options=new Map();
  function observe(messages){
    for(const m of messages){
      if(m.type===M.CHAINING){
        if(m.chain_size===1)chains.push([]);
        const links=chains.at(-1);
        if(links.length!==m.chain_size-1)unavailable();
        links.push({number:m.chain_size,code:m.code,controller:m.triggering_controller});
      }
      if([M.CHAIN_SOLVING,M.CHAIN_SOLVED,M.CHAIN_NEGATED,M.CHAIN_DISABLED].includes(m.type)){
        const link=chains.at(-1)?.[m.chain_size-1];
        if(!link)unavailable();
        if(m.type===M.CHAIN_NEGATED)link.negated=true;
        if(m.type===M.CHAIN_DISABLED)link.disabled=true;
        if(m.type===M.CHAIN_SOLVED)link.solved=true;
        if(m.type===M.CHAIN_SOLVING)link.solving=true;
      }
    }
  }
  function board(p){
    const cards=[];
    for(const controller of [0,1]){
      // The chooser only sees Deck cards explicitly offered by the core.
      // No opposing hand, Deck or face-down identity enters a projection.
      for(const zone of ['field','set','hand','grave','banished']){
        if(controller&&zone==='hand')continue;
        const location=zones[zone];
        d.queryLocation({controller,location,flags}).forEach((value,sequence)=>{
          if(!value?.code)return;
          const faceDown=['field','set'].includes(zone)&&!!(value.position&(P.FACEDOWN_ATTACK|P.FACEDOWN_DEFENSE));
          const hidden=controller===1&&faceDown;
          cards.push({key:key({controller,location,sequence}),controller,code:hidden?0:value.code,
            zone:zone==='set'&&sequence===5?'arena':zone,index:sequence,faceDown,
            attack:hidden?null:value.attack,defense:hidden?null:value.defense,
            defending:!hidden&&!!(value.position&(P.FACEUP_DEFENSE|P.FACEDOWN_DEFENSE))});
        });
      }
    }
    if(!p.player&&p.type===M.SELECT_CARD)for(const ref of p.selects){
      if(ref.controller===0&&ref.location===L.DECK)cards.push({key:key(ref),controller:0,zone:'deck',code:ref.code});
    }
    return {cards,lp:d.queryField().players.map(x=>x.lp)};
  }

  function result(p){
    const frame=board(p);
    const lookup=(i,z,n)=>c=>c.controller===i&&c.zone===z&&c.code===n;
    const won=lesson.success({
      has:(...args)=>frame.cards.find(lookup(...args)),
      count:(...args)=>frame.cards.filter(lookup(...args)).length,lp:frame.lp,
      faceDownMonster:(controller,code)=>d.queryLocation({controller,location:L.MZONE,flags})
        .some(c=>c?.code===code&&!!(c.position&(P.FACEDOWN_ATTACK|P.FACEDOWN_DEFENSE))),
      chained:(code,prior)=>chains.some(row=>row.some((v,i)=>v.code===code&&row[i-1]?.code===prior)),
      disabled:(code,controller)=>chains.some(row=>row.some(v=>v.code===code&&v.controller===controller&&v.disabled)),
      negated:code=>chains.some(row=>row.some(v=>v.code===code&&v.negated))
    });
    if(chains.some(row=>row.some(v=>!v.solved)))unavailable();
    step={...frame,kind:won?'won':'blocked',message:won?lesson.lesson:lesson.retry};
    d.close();
  }

  function reply(value){
    const prompt=d.pendingPrompt;
    const translated=translateNativePrompt(prompt,{constants:C,side:prompt.player?'opponent':'player'});
    const response=translated?.toResponse(value);
    if(!response)unavailable();
    d.respond(response);
  }
  function offer(p){
    const frame=board(p);
    const add=(ref,value,label)=>{
      if(!frame.cards.some(c=>key(ref)===c.key&&c.code===ref.code)||options.has(key(ref)))unavailable();
      options.set(key(ref),{value,label});
    };
    if(p.type===M.SELECT_CARD&&p.min===1&&p.max===1){
      p.selects.forEach((ref,i)=>add(ref,[String(i)],'Choisir'));
      const deck=p.selects[0].location===L.DECK;
      step={...frame,kind:'card',message:deck?'Choisissez une carte proposée par le Deck.':'Touchez la cible sur le plateau.'};
    }else if(p.type===M.SELECT_CHAIN){
      const {windowLabel,forced}=nativeChainDecisionInfo(p);
      const trigger=nativeTriggerOrder(p);
      p.selects.forEach((ref,i)=>add(ref,i,forced?'En premier':trigger?'Ajouter':'Activer'));
      if(!forced)options.set('pass',{value:null,label:trigger?'Renoncer':'Passer'});
      const last=chains.at(-1)?.at(-1);
      const message=forced?'Deux effets obligatoires. Choisissez le premier Maillon.':
        trigger?'Ajoutez l’effet optionnel ou renoncez-y pour cet événement.':
        last&&!last.solved?'Répondez au Maillon '+last.number+' ou passez la priorité.':'Activez une carte ou passez la priorité.';
      step={...frame,kind:forced?'order':trigger?'trigger':'response',windowLabel,message};
    }else unavailable();
  }

  // The actor makes the opening move from the actual command list. Only
  // this move, their fixed responses, setup windows and placements are
  // automated. The human chooses every offered response in the lesson.
  function open(p){
    if(p.player!==(lesson.foe||lesson.attack?1:0)){
      if(!p.to_ep)unavailable();
      d.respond({type:R.SELECT_IDLECMD,action:I.TO_EP,index:null});
      return;
    }
    if(lesson.attack&&p.type===M.SELECT_IDLECMD){
      if(!p.to_bp)unavailable();
      d.respond({type:R.SELECT_IDLECMD,action:I.TO_BP,index:null});
      return;
    }
    const refs=lesson.attack?p.attacks:lesson.summon?p.summons:p.activates;
    const index=refs.findIndex(c=>c.code===(lesson.attack||lesson.summon||lesson.cast));
    if(index<0)unavailable();
    const response=lesson.attack?{type:R.SELECT_BATTLECMD,action:B.SELECT_BATTLE,index}:
      {type:R.SELECT_IDLECMD,action:lesson.summon?I.SELECT_SUMMON:I.SELECT_ACTIVATE,index};
    if(p.player){started=true;d.respond(response);return;}
    const ref=refs[index];
    step={...board(p),kind:'open',message:lesson.summon?'Touchez le monstre à Invoquer dans votre main.':'Touchez la Magie en main pour commencer.'};
    options.set(key(ref),{response,label:lesson.summon?'Invoquer':'Activer'});
  }
  function advance(){
    options.clear();
    for(let n=0;n<128;n++){
      const {prompt:p,messages}=d.advance();
      if(d.errors.length||messages.some(m=>m.type===M.RETRY)||!p)unavailable();
      observe(messages);
      if(p.type===M.SELECT_IDLECMD||p.type===M.SELECT_BATTLECMD){
        if(started){result(p);return;}
        open(p);
        if(options.size)return;
        continue;
      }
      if(p.type===M.SELECT_PLACE){reply(['0']);continue;}
      if(p.type===M.SELECT_POSITION){reply(p.positions&P.FACEUP_ATTACK?P.FACEUP_ATTACK:P.FACEUP_DEFENSE);continue;}
      if(p.type===M.SELECT_CHAIN&&(!started||!p.selects.length)&&!p.forced){reply(null);continue;}
      if(p.player===1){
        if(p.type===M.SELECT_CHAIN&&p.selects.length){reply(0);continue;}
        if(p.type===M.SELECT_CARD&&p.min===1&&p.max===1){reply(['0']);continue;}
        unavailable();
      }
      offer(p);
      return;
    }
    unavailable();
  }
  function snapshot(){
    return {...step,moves:moves.length,lp:[...step.lp],cards:step.cards.map(c=>({...c})),
      chains:chains.map(row=>row.map(v=>({...v}))),
      options:[...options].map(([key,{label}])=>({key,label}))};
  }
  function play(id){
    const choice=options.get(id);
    if(!choice||d.closed)return false;
    if(choice.response){started=true;d.respond(choice.response);}
    else reply(choice.value);
    moves.push(id);
    advance();
    return true;
  }
  advance();
  return {snapshot,play,history:()=>moves.slice(),close:()=>d.close()};
}
