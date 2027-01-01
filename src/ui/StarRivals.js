import { allVenues, distance } from '../content/StarCircuit.js';
import { streetSegment } from '../content/StarWalkways.js';
import { planJourney } from '../content/StarJourney.js';
import { collected, meetings, periodTitle, meetingPeriod, streetMatch, missions, recordMeeting } from '../content/StarMeetings.js';
import { posters } from '../content/StarPosters.js';
import { CLASSIC_FIELD_SPELLS } from '../core/ClassicFieldSpellEffects.js';
import { playAttack, playExplosion, playClick, playHarbourSound } from '../audio.js';
import { forecast } from './StarRain.js';
import { timeOfDay } from './StarCamera.js';
import { cycleTime } from './CampaignCycle.js';
import { radarZone } from './StarAtlas.js';
import { resolveHologramMonsterProfile } from './CombatVisualProfiles.js';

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
  let pending=0,cue=-1,flatTime='story',cached,visits=[],round;
  const total=()=>state.sparring?.length||0;
  const period=()=>{
    const current=stage()?.conditions;
    return current?meetingPeriod(current.night,current.weather):
      meetingPeriod(timeOfDay(state,stage()?.hour||flatTime),forecast(stage()?.weather||'story',state));
  };
  function when(slot){
    const scene=stage();
    if(scene?.hour==='visit'){
      const {minute}=scene.conditions;
      if(slot==='sunset'&&minute<720)return 'Aube';
      if(slot==='day'&&minute>=720)return 'Après-midi';
    }
    return periodTitle(slot);
  }
  function list(){
    if(stage())return stage().appointments();
    const next=period();
    if(next!==cached||round!==state.history.length){
      visits=meetings(state,next);
      cached=next;
      round=state.history.length;
    }
    return visits;
  }
  const link=()=>button('rivals','Combats de rue · '+total()+'/12');
  function present(){
    const planned=list();
    return stage()?.commuting?.active||planned;
  }
  const canTalk=p=>distance(p,state.spot)<3.15&&streetSegment(p,state.spot,state.champion);
  const nearby=()=>present().filter(canTalk);
  let radarSvg,markers;
  function radar(element){
    if(radarSvg!==element.firstElementChild){
      radarSvg=element.firstElementChild;
      markers=Array.from(element.querySelectorAll('[data-rival]'));
    }
    if(!markers?.length)return;
    const origin=radarZone(state.spot);
    const visible=present();
    for(const mark of markers){
      const v=visible.find(v=>v.index===Number(mark.dataset.rival));
      if(!v)continue;
      const transform=`translate(${(v.x-origin).toFixed(2)},${v.z.toFixed(2)}) scale(2.25)`;
      if(mark.getAttribute('transform')!==transform)mark.setAttribute('transform',transform);
    }
  }
  function book(){
    const available=list(),now=period(),clock=stage()?.hour||flatTime;
    const cycle=stage()?.cycle;
    const times=cycle&&cycle.mode!=='story'?[...hours,['visit',cycle.mode==='fixed'?
      cycleTime(cycle.minute):clock==='visit'?'Cycle · '+cycleTime(stage().conditions.minute):'Reprendre le cycle']]:hours;
    const wet=now==='rain';
    const rows=allVenues.map((v,i)=>{
      const p=available.find(r=>r.index===i),signed=collected(state,i);
      const enRoute=stage()?.commuting?.active.some(v=>v.index===i&&v.goal);
      return `<button data-city="${p?'meet-':'challenge-'}${i}" class="rival-invite" data-signed="${signed}">
        <img alt="" src="${posters[i].src}"><span><small>${signed?'◆ Signé':p?'◇ Disponible':'Duel requis'}</small>
        <b>${v.opponent.opponentName}</b>${p?(enRoute?'En route · ':'')+p.quarter:'Gagner · '+v.title}</span></button>`;
    });
    show('rivals',`<section class="city-sheet"><small>Rencontres · ${when(now)} · ${total()}/12 signatures</small>
      <h2>Combats de rue</h2>
      <p>Après une victoire, retrouvez votre adversaire en ville. Choisissez la bonne cible pour obtenir sa signature en une attaque, sans mise.</p>
      <nav class="city-quality" aria-label="Heure de la promenade">${times.map(([key,title])=>
        `<button data-city="hour-${key}" aria-pressed="${key===clock}">${title}</button>`).join('')}</nav>
      <p class="rival-hint">${wet?'Sous la pluie, les duellistes se mettent à l’abri à toute heure.':
        'Les haltes suivent la lumière. Le réglage Tournoi suit les étapes de l’histoire.'}
        ${stage()?'Le plan indique le rendez-vous. Sur le radar, les losanges roses suivent les duellistes en chemin. ':''}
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
    const options=list().filter(v=>v.index!==current?.index).map(v=>planJourney(state,v,'foot')).filter(Boolean);
    const p=options.sort((a,b)=>Number(collected(state,a.place.index))-Number(collected(state,b.place.index))
      ||a.metres-b.metres)[0];
    if(p)travel(p.place);else book();
  }
  function stop(v){
    if(!canTalk(v)||!present().includes(v))return false;
    speak(v);
    return true;
  }
  function wait(focus){
    const moving=present().find(p=>p.index===focus.index);
    if(!moving?.goal){speak(focus.place);return;}
    const count=Math.ceil(moving.metres);
    if(count!==focus.remaining){
      focus.remaining=count;
      layer.querySelector('[data-remaining]').textContent=count+' m';
    }
  }
  function speak(v,direct=false){
    const post=present().find(p=>p.index===v?.index);
    if(!post||v!==post&&v!==post.goal)return;
    if(post.goal&&!canTalk(post)){
      const focus={place:post.goal,index:v.index};
      show('await-rival',`<section class="city-caption"><small>Rendez-vous · ${v.quarter}</small>
        <h2>${v.title}</h2><p>Votre adversaire est en chemin. Distance restante · <b data-remaining></b></p>
        <nav>${button('wait-faster','Accélérer l’attente','primary')}${button('walk','Repartir')}${button('rivals','Rencontres')}</nav>
      </section>`,focus);
      wait(focus);
      return;
    }
    v=post;
    if(v.goal){
      // Frame a chance encounter down a clear street, including narrow bridges.
      const facing=Math.atan2(state.spot.x-v.x,state.spot.z-v.z);
      const look=[0,.55,-.55,1.1,-1.1,1.57,-1.57,2.1,-2.1,Math.PI].map(a=>a+facing)
        .find(a=>streetSegment(v,{x:v.x+3.46*Math.sin(a),z:v.z+3.46*Math.cos(a)},state.champion));
      v.angle=(look??facing)-.2;
    }
    if(direct){board(v);return;}
    const match=streetMatch(v.index),time=when(v.period);
    const q=v.goal?'Tu m’as rattrapé ! ':v.period==='rain'?'Il pleut sur la baie. On sera mieux ici. ':
      v.period==='night'?'Écoute, le dernier train approche. ':time==='Aube'?'La ville se réveille. ':
      v.period==='sunset'?'Il reste un peu de lumière. ':'';
    show('talk',`<section class="city-caption rival-talk"><small>${v.goal?'En route vers · ':''}${v.quarter} · ${time}</small>
      <h2>${v.title}</h2><p>${q}${match.line}</p>
      <p class="city-prize">${collected(state,v.index)?'Signature obtenue · ':''}${missions[match.goal]}</p>
      <nav>${button('spar','Jouer une attaque','primary')}${button('challenge-'+v.index,'Retour à l’arène')}
      ${button('rivals','Rencontres')}${button('walk','Repartir')}</nav></section>`,v);
    playClick();
  }
  function board(v){
    const m=streetMatch(v.index);
    if(stage()){
      show('spar-choice',`<section class="street-field" aria-labelledby="street-goal">
        <div class="street-brief"><small>Combat de rue · ${v.title}</small><h2 id="street-goal">${missions[m.goal]}</h2></div>
        <div class="lane-combat">
          ${entry(m.attacker)}${entry(m.defenders[0],0)}${entry(m.defenders[1],1)}
        </div>
        <footer>
          <div class="street-prompt"><span role="status">Touchez une cible · 1 ou 2</span>
          <details><summary>${m.field?'Terrain · '+m.field.name:'Positions de combat'}</summary>
            <p>${m.field?`<img src="${m.field.src}" alt="">${fieldLine(m.field)} Les valeurs affichées en tiennent compte.`:
            'En attaque, comparez les ATK. En défense, comparez votre ATK à la DEF adverse.'}</p>
          </details></div>
          <nav>${button('meet-back','Retour')}${button('walk','Repartir')}</nav>
        </footer>
      </section>`,{...v,place:v,aimAt:0});
      return;
    }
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
    const stillOpen=list().some(z=>z.index!==v.index&&!collected(state,z.index));
    show('sparring',`<section class="city-caption rival-result" data-projection="${focus.printed?'print':'street'}">
      <small>${v.title} · ${total()}/12 signatures</small>
      <h2>${signed?'Signature obtenue':'Autre cible à essayer'}</h2>
      <div class="lane-score"><span>Vous <b>${8000-r.attackerDamage} LP</b></span><span>Adversaire <b>${8000-r.defenderDamage} LP</b></span></div>
      <p>${explanation(duel)}</p>
      ${!stage()?`<div class="rival-cards">${caption(attacker,r.attackerDestroyed)}${caption(defender,r.defenderDestroyed)}</div>`:
        `<div class="street-pair"><span>${attacker.name} · ${stat(attacker)}</span><span>${defender.name} · ${stat(defender)}</span></div>`}
      ${signed&&total()===12?'<p class="city-prize">La couronne du circuit s’allume sur votre gant.</p>':''}
      <nav>${signed&&stillOpen?button('next-rival','Rencontre suivante','primary'):''}
        ${signed&&total()===12&&stage()?button('glove','Voir le gant','primary'):''}
        ${button('spar',signed?'Rejouer':'Réessayer',signed?'':'primary')}
        ${stage()&&!reduced?button('street-replay','Revoir l’attaque'):''}
        ${stage()?button('street-angle',focus.printed?'Voir en rue':'Comparer les cartes'):''}
        ${button('rivals','Rencontres')}${button('walk','Repartir')}</nav></section>`,focus);
    cue=reduced||!stage()?-1:0;
    if(cue<0&&signed)playHarbourSound('bell');
  }
  async function attack(v,target){
    const row=layer.querySelector('.lane-combat');
    if(!row||row.hasAttribute('aria-busy')||!present().includes(v))return;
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
      const signed=recordMeeting(state,v.goal||v,duel);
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
    else if(id==='wait-faster'&&view==='await-rival'){
      const fast=!focus.rapid;
      focus.rapid=fast?Math.max(3,focus.remaining/8):0;
      layer.querySelector('[data-city=wait-faster]').textContent=fast?'Vitesse normale':'Accélérer l’attente';
    }
    else if(id==='next-rival'&&(view==='sparring'||view==='rivals'))next(focus?.place);
    else if(id?.startsWith('hour-')&&view==='rivals'){
      const key=id.slice(5);
      if(!hours.some(([k])=>k===key)&&!(key==='visit'&&['cycle','fixed'].includes(stage()?.cycle?.mode)))return true;
      if(stage())stage().setTime(key);else flatTime=key;
      book();
      layer.querySelector('[data-city="'+id+'"]').focus({preventScroll:true});
    }else if(id?.startsWith('meet-')&&id!=='meet-back'){
      const v=list().find(p=>'meet-'+p.index===id);
      if(v)travel(v);
    }else if(id==='spar'&&view==='talk'&&present().includes(focus))board(focus);
    else if(id==='spar'&&view==='sparring')board(focus.place);
    else if(id==='street-replay'&&view==='sparring')result(focus);
    else if(id==='street-angle'&&view==='sparring')result({...focus,printed:!focus.printed});
    else if(id==='meet-back'&&view==='spar-choice')speak(focus.place||focus);
    else if((id==='strike-0'||id==='strike-1')&&view==='spar-choice')attack(focus.place||focus,Number(id.slice(-1)));
    else return false;
    return true;
  }
  function challenge(place){
    if(!present().includes(place)||!canTalk(place))return;
    // Reuse the same unobstructed line for a moving opponent.
    speak(place,true);
  }
  return {list,link,nearby,radar,stop,wait,speak,challenge,book,command,cancel(){pending++;cue=-1;},
    tick(t,focus){
      if(cue===0&&t>=.48){
        cue++;
        const {attacker,defender}=focus.duel;
        const right=streetMatch(focus.index).defenders[1]===defender;
        playAttack(-.54,right?.56:0,resolveHologramMonsterProfile(attacker).attack);
      }
      if(cue===1&&t>=1.08){
        cue++;
        const {attackerDestroyed:a,defenderDestroyed:d}=focus.duel.result;
        if(a||d)playExplosion(a?d?0:-.54:.56,true);else playClick();
      }
      if(cue===2&&t>=1.76){cue=-1;if(focus.signed)playHarbourSound('bell');}
    }};
}
