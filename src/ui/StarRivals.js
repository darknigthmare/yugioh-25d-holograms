import { allVenues } from '../content/StarCircuit.js';
import { planJourney } from '../content/StarJourney.js';
import { collected, meetings, periodTitle, meetingPeriod, streetMatch, missions, recordMeeting } from '../content/StarMeetings.js';
import { posters } from '../content/StarPosters.js';
import { CLASSIC_FIELD_SPELLS } from '../core/ClassicFieldSpellEffects.js';
import { playAttack, playExplosion, playClick, playHarbourSound } from '../audio.js';
import { forecast } from './StarRain.js';
import { timeOfDay } from './StarCamera.js';

const hours=[['story','Tournoi'],['day','Jour'],['sunset','Crépuscule'],['night','Minuit']];
const amount=c=>c.position==='defense'?c.def:c.atk;
const stat=c=>(c.position==='defense'?'DEF ':'ATK ')+amount(c);
const fieldLine=f=>f?CLASSIC_FIELD_SPELLS.find(c=>c.id===f.id)?.rulesText:'';
const entry=(c,i)=>{
  const statName=c.position==='defense'?'DEF':'ATK';
  const base=c.position==='defense'?c.baseDef:c.baseAtk;
  const tag=i==null?'article':'button';
  return `<${tag} class="lane-card" data-facing="${c.position}" ${i==null?'':'data-city="strike-'+i+'"'}>
   <small>${i==null?'Votre attaquant':'Cible '+(i+1)}</small>
   <span><img src="${c.src}" alt=""></span><b>${c.name}</b>
   <strong>${statName} ${base!==amount(c)?'<s>'+base+'</s> ':''}${amount(c)}</strong></${tag}>`;
};
const caption=(c,lost)=>`<figure><img src="${c.src}" alt=""><figcaption>${c.name} <strong>${stat(c)} · ${lost?'Détruit':'En jeu'}</strong></figcaption></figure>`;

function explanation({attacker:a,defender:d,result:r}){
  const guard=d.position==='defense';
  const compared=a.atk+' ATK contre '+amount(d)+(guard?' DEF':' ATK')+'. ';
  if(guard)return compared+(r.attackerDamage?
    'La DEF est supérieure. Vous perdez '+r.attackerDamage+' LP et les deux monstres restent en jeu.':
    r.defenderDestroyed?'La défense cède. Sans effet de dommages perçants, les LP adverses restent intacts.':
    'À égalité avec la DEF, les deux monstres restent en jeu. Aucun dommage.');
  return compared+(r.attackerDamage?'Votre monstre est détruit. Vous perdez '+r.attackerDamage+' LP.':
    r.defenderDamage?'La cible est détruite. L’adversaire perd '+r.defenderDamage+' LP.':
    'Les deux ATK sont égales et supérieures à zéro. Les deux monstres sont détruits, sans dommage.');
}

export function rivals({state,show,travel,button,layer,save,reduced,stage}){
  let pending=0,cue=-1,flatTime='story',cached,visits=[];
  const total=()=>state.sparring?.length||0;
  const period=()=>meetingPeriod(timeOfDay(state,stage()?.hour||flatTime),forecast(stage()?.weather||'story',state));
  function list(){
    if(stage())return stage().appointments();
    const next=period();
    if(next!==cached){visits=meetings(state,next);cached=next;}
    return visits;
  }
  const link=()=>button('rivals','Combats de rue · '+total()+'/12');
  function book(){
    const available=list(),now=period(),clock=stage()?.hour||flatTime;
    const wet=now==='rain';
    const rows=allVenues.map((v,i)=>{
      const p=available.find(r=>r.index===i),signed=collected(state,i);
      return `<button data-city="${p?'meet-':'challenge-'}${i}" class="rival-invite" data-signed="${signed}">
        <img alt="" src="${posters[i].src}"><span><small>${signed?'◆ Signé':p?'◇ Disponible':'Duel requis'}</small>
        <b>${v.opponent.opponentName}</b>${p?p.quarter:'Gagner · '+v.title}</span></button>`;
    });
    show('rivals',`<section class="city-sheet"><small>Rencontres · ${periodTitle(now)} · ${total()}/12 signatures</small>
      <h2>Combats de rue</h2>
      <p>Après une victoire, retrouvez votre adversaire en ville. Choisissez la bonne cible pour obtenir sa signature en une attaque, sans mise.</p>
      <nav class="city-quality" aria-label="Heure de la promenade">${hours.map(([key,title])=>
        `<button data-city="hour-${key}" aria-pressed="${key===clock}">${title}</button>`).join('')}</nav>
      <p class="rival-hint">${wet?'Sous la pluie, les duellistes se mettent à l’abri à toute heure.':
        'Les haltes suivent la lumière. Le réglage Tournoi suit les étapes de l’histoire.'}
        Le choix de l’heure dure le temps de cette visite.</p>
      <nav>${button('next-rival',available.some(p=>!collected(state,p.index))?'Le plus proche':'Rejouer à proximité','primary')}
        ${button('map','Plan')}${button('walk','Retour')}${stage()?button('profile','Météo'):''}</nav>
      ${total()===12?'<p class="city-prize">Douze signatures · La couronne du circuit s’allume sur votre gant.</p>':''}
      <div class="rival-grid">${rows.join('')}</div>
    </section>`);
    const near=layer.querySelector('[data-city=next-rival]');
    if(!available.length)near.hidden=true;
  }
  function next(current){
    const options=list().filter(v=>v!==current).map(v=>planJourney(state,v,'foot')).filter(Boolean);
    const p=options.sort((a,b)=>Number(collected(state,a.place.index))-Number(collected(state,b.place.index))
      ||a.metres-b.metres)[0];
    if(p)travel(p.place);else book();
  }
  function speak(v){
    if(!list().includes(v))return;
    const match=streetMatch(v.index);
    const q=v.period==='rain'?'Il pleut sur la baie. On sera mieux ici. ':
      v.period==='night'?'Écoute, le dernier train approche. ':v.period==='sunset'?'Il reste un peu de lumière. ':'';
    show('talk',`<section class="city-caption rival-talk"><small>${v.quarter} · ${periodTitle(v.period)}</small>
      <h2>${v.title}</h2><p>${q}${match.line}</p>
      <p class="city-prize">${collected(state,v.index)?'Signature obtenue · ':''}${missions[match.goal]}</p>
      <nav>${button('spar','Jouer une attaque','primary')}${button('challenge-'+v.index,'Retour à l’arène')}
      ${button('rivals','Rencontres')}${button('walk','Repartir')}</nav></section>`,v);
    playClick();
  }
  function board(v){
    const m=streetMatch(v.index);
    show('spar-choice',`<section class="city-sheet">
      <small>Combat de rue · ${v.title}</small><h2>Choisissez votre cible</h2>
      <p>${missions[m.goal]}</p>
      <div class="lane-combat">
        <div>${entry(m.defenders[0],0)}${entry(m.defenders[1],1)}</div>
        <div>${entry(m.attacker)}<aside>
          ${m.field?`<img src="${m.field.src}" alt=""><small>Terrain adverse</small>
          <b>${m.field.name}</b><p>${fieldLine(m.field)} Les valeurs affichées en tiennent compte.</p>`:
          '<b>Aucun Terrain actif</b><p>En attaque, comparez les ATK. En défense, comparez votre ATK à la DEF adverse.</p>'}
        </aside></div>
      </div>
      <nav>${button('meet-back','Retour')}${button('walk','Repartir')}<span role="status"></span></nav>
    </section>`,v);
  }
  function result(focus){
    const {place:v,duel,signed}=focus;
    const {attacker,defender,result:r}=duel;
    const stillOpen=list().some(z=>z!==v&&!collected(state,z.index));
    show('sparring',`<section class="city-caption rival-result">
      <small>${v.title} · ${total()}/12 signatures</small>
      <h2>${signed?'Signature obtenue':'Autre cible à essayer'}</h2>
      <div class="lane-score"><span>Vous <b>${8000-r.attackerDamage} LP</b></span><span>Adversaire <b>${8000-r.defenderDamage} LP</b></span></div>
      <p>${explanation(duel)}</p>
      ${!stage()?`<div class="rival-cards">${caption(attacker,r.attackerDestroyed)}${caption(defender,r.defenderDestroyed)}</div>`:''}
      ${signed&&total()===12?'<p class="city-prize">La couronne du circuit s’allume sur votre gant.</p>':''}
      <nav>${signed&&stillOpen?button('next-rival','Rencontre suivante','primary'):''}
        ${signed&&total()===12&&stage()?button('glove','Voir le gant','primary'):''}
        ${button('spar',signed?'Rejouer':'Réessayer',signed?'':'primary')}
        ${stage()&&!reduced?button('street-replay','Revoir l’attaque'):''}
        ${button('rivals','Rencontres')}${button('walk','Repartir')}</nav></section>`,focus);
    cue=reduced||!stage()?-1:0;
    if(cue<0&&signed)playHarbourSound('bell');
  }
  async function attack(v,target){
    const row=layer.querySelector('.lane-combat');
    if(!row||row.hasAttribute('aria-busy')||!list().includes(v))return;
    const task=++pending,buttons=[...row.querySelectorAll('button')],status=layer.querySelector('[role=status]');
    row.setAttribute('aria-busy','true');
    for(const b of buttons)b.disabled=true;
    status.textContent='Calcul des dommages…';
    try{
      const {playSparring}=await import('../core/native/NativeSparring.js');
      if(task!==pending)return;
      const duel=await playSparring(v.index,target);
      if(task!==pending||!row.isConnected)return;
      const had=collected(state,v.index);
      const signed=recordMeeting(state,v,duel);
      if(signed&&!had)save();
      result({...v,place:v,duel,signed});
    }catch(error){
      if(task!==pending||!row.isConnected)return;
      console.warn('Rencontre de rue interrompue',error);
      status.textContent='Calcul interrompu. Vous pouvez réessayer.';
      row.removeAttribute('aria-busy');
      for(const b of buttons)b.disabled=false;
      buttons[target]?.focus();
    }
  }
  function command(id,view,focus){
    if(id==='rivals')book();
    else if(id==='next-rival'&&(view==='sparring'||view==='rivals'))next(focus?.place);
    else if(id?.startsWith('hour-')&&view==='rivals'){
      const key=id.slice(5);
      if(!hours.some(([k])=>k===key))return true;
      if(stage())stage().setTime(key);else flatTime=key;
      book();
      layer.querySelector('[data-city="'+id+'"]').focus({preventScroll:true});
    }else if(id?.startsWith('meet-')&&id!=='meet-back'){
      const v=list().find(p=>'meet-'+p.index===id);
      if(v)travel(v);
    }else if(id==='spar'&&view==='talk'&&list().includes(focus))board(focus);
    else if(id==='spar'&&view==='sparring')board(focus.place);
    else if(id==='street-replay'&&view==='sparring')result(focus);
    else if(id==='meet-back'&&view==='spar-choice')speak(focus);
    else if((id==='strike-0'||id==='strike-1')&&view==='spar-choice')attack(focus,Number(id.slice(-1)));
    else return false;
    return true;
  }
  return {list,link,speak,book,command,cancel(){pending++;cue=-1;},
    tick(t,focus){
      if(cue===0&&t>=.48){cue++;playAttack(-.54,.56);}
      if(cue===1&&t>=1.08){
        cue++;
        const {attackerDestroyed:a,defenderDestroyed:d}=focus.duel.result;
        if(a||d)playExplosion(a?d?0:-.54:.56,true);else playClick();
      }
      if(cue===2&&t>=1.76){cue=-1;if(focus.signed)playHarbourSound('bell');}
    }};
}
