import { venues,loadouts,rounds,gate,unlocked,nextVenue,streetMove,cityRoute,distance,
  cityEntry,encodeCircuit,readCircuit,freshCircuit } from '../content/StarCircuit.js';
import { createCityStage } from './StarCityStage.js';
import { playClick,playHarbourSound,playActivation } from '../audio.js';

const pad=n=>String(n).padStart(2,'0');
const button=(id,label,style='')=>`<button type="button" class="${style}" data-city="${id}">${label}</button>`;
const starBar=n=>Array.from({length:10},(_,i)=>`<i class="${i<n?'full':''}">★</i>`).join('');
const legend=(s,v)=>v.index<6?s.fragments.includes(v.index)?'Fragment obtenu':'Fragment à gagner':
  unlocked(s,v)?'Accès ouvert':v.index===6?'10 ★ et 6 fragments requis':'Gagner la demi-finale';
const saveButtons=button('export','Exporter')+button('import','Importer')+button('reset','Nouvelle inscription');

function minimap(state) {
  const x=state.spot.x,z=state.spot.z;
  return `<svg viewBox="-35 -34 70 61" aria-hidden="true">
    <path d="M-18 17V-17H-4V-29H4V-17H18V-4H29V4H18V17ZM-18 4H-29V-4H-18" fill="#192942" stroke="#7186a8"/>
    <path d="M-25 0H25M0 16V-24" stroke="#8eb5df" stroke-opacity=".5" stroke-width="1.1"/>
    ${venues.map(v=>`<circle cx="${v.x}" cy="${v.z}" r="2" fill="${unlocked(state,v)?state.fragments.includes(v.index)?'#7ef3ee':'#ffc769':'#647597'}"/>`).join('')}
    <circle class="runner" cx="${x}" cy="${z}" r="1.7" fill="white" stroke="#1973a5" stroke-width=".66"/>
  </svg>`;
}

export function startCity(root,state,result,actions){
  root.innerHTML=`
    <canvas aria-label="Tournoi urbain en trois dimensions"></canvas>
    <div class="city-hud">
      <header><div><small>La cité des dix étoiles</small><h2></h2></div>
        <nav>${button('map','Plan')}${button('account','Carnet')}${button('exit','Quitter')}</nav>
      </header>
      <button class="city-stars" data-city="glove"></button>
      <button data-city="target" class="city-target"></button>
      <button data-city="map" class="city-radar" aria-label="Plan de la ville"></button>
      <div class="city-stick" aria-hidden="true"><i></i></div>
      <footer>${button('action','Rejoindre','primary')}<span>ZQSD / WASD · Marcher　 E · Interagir　 M · Plan　 G · Gant</span></footer>
    </div>
    <div class="city-layer" hidden></div>
    <p class="city-message" role="status"></p>
    <input type="file" accept=".json,application/json" hidden>`;
  const $=sel=>root.querySelector(sel);
  const canvas=$('canvas'), hud=$('.city-hud'), layer=$('.city-layer'), alert=$('.city-message'), stick=$('.city-stick');
  const controller=new AbortController();
  const on=(el,event,handler,params={})=>el.addEventListener(event,handler,{...params,signal:controller.signal});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const keys=new Set();
  let view, focus, destination, path=[], frame, last=0, elapsed=0, stride=0, drag, joystick, stage;
  let yaw=0,zoom=1, stake=1, lost=false, dead=false, dirty=true;
  const save=()=>{
    actions.save();
    if(!lost)alert.textContent=actions.warning();
  };
  function release(){
    keys.clear();drag=joystick=null;
    stick.firstElementChild.style.transform='';
  }
  function show(mode,content='',v=null) {
    release();
    if(!lost)alert.textContent=actions.warning();
    view=mode; focus=v; destination=null; path=[]; elapsed=0;dirty=true;
    root.dataset.view=mode;
    hud.hidden=mode!=='walk';
    layer.hidden=mode==='walk';
    layer.innerHTML=content;
    layer.scrollTop=0;
    (layer.querySelector('button')||root).focus({preventScroll:true});
  }
  const nearest=()=>venues.find(v=>distance(v,state.spot)<3.15);
  function update(){
    const p=state.spot, n=nearest(), goal=destination||nextVenue(state);
    const set=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
    const place=p.x>19?'Salle des horloges':p.x< -19?'Hall du musée':p.z< -19?'Dôme des finales':
      n?.title || (p.z< -8?'Boulevard des finales':'Place centrale');
    set($('header h2'),place);
    set($('.city-target'),goal.title?goal.title+'  ·  '+Math.round(distance(p,goal))+' m':'Trajet en cours');
    set($('[data-city="action"]'),destination?'Arrêter le trajet':n?'Parler · '+n.opponent.opponentName:'Rejoindre l’objectif');
    $('.runner').setAttribute('cx',p.x);
    $('.runner').setAttribute('cy',p.z);
  }
  function walk(){
    if(!stage){plan();return;}
    state.intro=true;
    show('walk');
    $('.city-stars').innerHTML=`<b>Gant · ${state.stars}/10</b><span>${starBar(state.stars)}</span><b>Plan · ${state.fragments.length}/6</b>`;
    $('.city-radar').innerHTML=minimap(state);
    update();
    save();
  }
  function film(v=null){
    const title=v?(v.index===7?'Champion de la Cité':v.index===6?'La dernière rame':'Le signal de '+v.title):'La cité des dix étoiles';
    const text=v?v.after:'Deux étoiles sur ton gant. Six fragments dispersés en ville. À minuit, le monorail emmènera les finalistes sous le Dôme.';
    show('film',`<section class="city-caption"><small>${v?'Victoire · '+rounds[v.index]:'Campagne II  /  Prologue'}</small><h2>${title}</h2><p>${text}</p>
      ${button('walk','Continuer ›','primary')}<progress max="7" value="0"></progress></section>`,v);
    playActivation('field');
  }
  function plan(){
    show('map',`<section class="city-sheet"><small>Tournoi · ${state.stars}/10 ★　 ${state.fragments.length}/6 fragments</small><h2>Plan des rencontres</h2>
      <p>${stage?'Choisissez un lieu pour vous y rendre.':'Mode sans 3D. Choisissez un lieu pour parler à son adversaire.'} Les qualifications se jouent dans l’ordre de votre choix.</p>
      <div class="city-stops">${venues.map(v=>`<button data-visit="${v.index}"><small>${pad(v.index+1)} / ${rounds[v.index]}</small>
        <strong>${v.title}</strong><span>${legend(state,v)}</span></button>`).join('')}</div>
      <nav>${stage?button('walk','Explorer','primary'):''}${button('account','Carnet')}${button('exit','Quitter')}</nav></section>`);
  }
  function account(){
    const history=state?.history.slice(-6).reverse().map(row=>{
      const v=cityEntry(row.id).venue;
      return `<li>${v.title} · ${{player:'Victoire',opponent:'Défaite',draw:'Égalité'}[row.winner]} · ${row.stake} ★</li>`;
    }).join('');
    show('account',`<section class="city-sheet"><small>Campagne II / Progression locale</small><h2>${state?.champion?'Champion de la Cité':'Carnet du tournoi'}</h2>
      ${state?`<p>Départ avec 2 ★. Chaque victoire en qualification gagne la mise, chaque défaite la perd. En cas d’égalité, la mise est rendue. À zéro, le tournoi repart avec 2 ★ et un plan vierge.</p>
      <p>Battez les six adversaires pour compléter le plan. Rejouez pour atteindre 10 ★. La demi-finale puis la finale se jouent sans mise. Une fois la demi-finale gagnée, les qualifications deviennent libres.</p>
      <p>Flèches, ZQSD ou WASD pour marcher, Maj pour courir. Glissez pour tourner, ou utilisez J et L. Touchez la rue pour avancer. E pour parler, G pour voir le gant et M pour ouvrir le plan.</p>
      <details><summary>${state.history.length} duel(s) · ${state.restarts} réinscription(s)</summary><ul>${history||'Aucun Duel enregistré.'}</ul></details>`:
      '<p>Sauvegarde illisible. Le fichier existant est conservé. Importez une sauvegarde valide ou réinscrivez-vous.</p>'}
      <p>Le fichier contient le tournoi et la position. La sauvegarde du Duel en cours reste séparée.</p>
      <nav>${state?saveButtons:button('import','Importer')+button('reset','Nouvelle inscription')}</nav>
      <nav>${state?button('walk','Retour','primary')+button('map','Plan')+(stage?button('intro','Prologue'):''):''}${button('exit','Quitter')}</nav></section>`);
  }
  function talk(v,note=''){
    const open=unlocked(state,v);
    stake=state.semi||v.index>=6?0:1;
    const rematch=state.fragments.includes(v.index)||(v.index===6?state.semi:v.index===7&&state.champion);
    const briefing=!open?(v.index===6?'L’accès à la rame est réservé aux duellistes munis du plan complet et des dix étoiles.':'Je te retrouverai sous la coupole quand tu auras gagné ta place à la gare aérienne.'):
      rematch?'La piste est à toi. On rejoue ?':v.brief;
    show('talk',`<section class="city-caption"><small>${rounds[v.index]} · ${v.title}</small><h2>${v.opponent.opponentName}</h2>
      <p>${note||briefing}</p>${!open?`<p>${legend(state,v)}</p>`:''}
      <nav>${open?button('prepare','Préparer le Duel','primary'):button('map','Voir le plan','primary')}${button('walk','Repartir')}</nav></section>`,v);
    playClick();
  }
  function prepare(v){
    const free=state.semi||v.index>=6;
    show('prepare',`<section class="city-sheet"><small>${v.title} / ${state.stars} ★ en poche</small>
      <h2>${v.opponent.opponentName}</h2><p>${v.opponent.opponentPlan}</p>
      <fieldset><legend>Votre Deck · TCG strict</legend>${loadouts.map(([deck,name,info])=>`<label><input type="radio" name="city-deck" value="${deck}" ${state.deck===deck?'checked':''}><span><b>${name}</b> · ${info}</span></label>`).join('')}</fieldset>
      ${free?'<p>Sans mise. Votre qualification est conservée.</p>':`<fieldset><legend>Étoiles en jeu</legend><div class="city-bets">
        ${[1,2].map(n=>`<label><input name="stake" type="radio" value="${n}" ${n===stake?'checked':''} ${state.stars<n?'disabled':''}> ${n} ★</label>`).join('')}</div>
        <p data-risk></p></fieldset>`}
      <p>${v.index%2?'L’adversaire commence.':'Vous commencez.'} ${legend(state,v)}.</p>
      <nav>${button('duel','Lancer le Duel','primary')}${button('talk','Retour')}</nav></section>`,v);
    describeRisk();
  }
  function describeRisk(){
    const el=$('[data-risk]');
    if(el)el.textContent='Victoire → '+Math.min(10,state.stars+stake)+' ★. Défaite → '+
      (stake===state.stars?'gant vide, retour à 2 ★ et perte des fragments.':(state.stars-stake)+' ★.');
  }
  function travel(v) {
    if(!v)return;
    const end=v.title?gate(v):v;
    if(!stage){
      state.spot=end;
      save(); talk(v); return;
    }
    walk();
    path=cityRoute(state.spot,end);
    destination=v;
    update();
    playClick();
  }
  function interact(){
    if(destination){destination=null;path=[];update();return;}
    const v=nearest();
    if(v)talk(v);
    else travel(nextVenue(state));
  }
  function back(){
    if(!state||view==='walk'||(!stage&&view==='map')) actions.back();
    else if(view==='prepare')talk(focus);
    else walk();
  }
  function restore(next){
    if(!next){alert.textContent='Fichier de tournoi invalide. Progression conservée.';return;}
    if(!actions.restore(next))alert.textContent='Import annulé. En cas de Duel suspendu, seul le carnet de ce tournoi est compatible.';
  }
  function command(id){
    switch(id){
      case 'exit':actions.back();break;
      case 'walk':walk();break;
      case 'intro':film();break;
      case 'map':plan();break;
      case 'account':account();break;
      case 'prepare':prepare(focus);break;
      case 'talk':talk(focus);break;
      case 'action':interact();break;
      case 'target':travel(destination||nextVenue(state));break;
      case 'glove':
        show('glove',`<section class="city-caption"><small>Gant de qualification</small><h2>${state.stars} / 10 étoiles</h2>
         <p>${state.fragments.length} fragments sur 6 · ${state.champion?'Titre remporté':nextVenue(state).title}</p>${button('walk','Retour','primary')}</section>`);
        playActivation('quick');break;
      case 'duel':
        save(); actions.launch('city-'+focus.index+'-'+state.deck,stake);break;
      case 'reset':restore(freshCircuit());break;
      case 'export':{
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob([encodeCircuit(state)],{type:'application/json'}));
        a.download='tournoi-dix-etoiles.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);break;
      }
      case 'import':$('input[type=file]').click();break;
    }
  }
  on(root,'click',e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.visit!==undefined)travel(venues[Number(b.dataset.visit)]);
    else command(b.dataset.city);
  });
  on(root,'change',async e=>{
    const el=e.target;
    if(el.type==='file'){
      const f=el.files[0];el.value='';
      if(!f)return;
      let next;
      try{next=f.size<=2_000_000&&readCircuit(await f.text());}catch{next=null;}
      if(!dead&&view==='account')restore(next);
    }else if(el.name==='city-deck'){state.deck=el.value;save();}
    else if(el.name==='stake'){stake=Number(el.value);describeRisk();}
  });
  on(root,'keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const key=e.key.toLowerCase();
    if(key==='escape'){e.preventDefault();if(!e.repeat)back();return;}
    if(!state||!stage||e.repeat&&['e','m','g'].includes(key))return;
    if(key==='m'&&view==='map'||key==='g'&&view==='glove'){walk();return;}
    if(view!=='walk')return;
    if(key==='m')plan();else if(key==='g')command('glove');else if(key==='e')interact();
    else if(['w','a','s','d','z','q','arrowleft','arrowup','arrowright','arrowdown','shift','j','l'].includes(key)){
      keys.add(key);e.preventDefault();
    }
  });
  function dispose(){
    dead=true;
    controller.abort(); cancelAnimationFrame(frame);
    if(state)save();
    stage?.dispose(); root.replaceChildren();
  }
  if(!state){account();return {dispose};}
  try { stage=createCityStage(canvas,state,reduced); }
  catch{plan();return {dispose};}
  const moveStick=e=>{
    const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2;
    const scale=Math.max(r.width*.38,Math.hypot(x,z));
    joystick={id:e.pointerId,x:x/scale,z:z/scale};
    stick.firstElementChild.style.transform='translate('+joystick.x*25+'px,'+joystick.z*25+'px)';
  };
  on(stick,'pointerdown',e=>{root.focus();stick.setPointerCapture(e.pointerId);moveStick(e);});
  on(stick,'pointermove',e=>{if(joystick?.id===e.pointerId)moveStick(e);});
  on(stick,'lostpointercapture',()=>{joystick=null;stick.firstElementChild.style.transform='';});
  on(canvas,'pointerdown',e=>{
    if(view!=='walk')return;
    root.focus();drag={x:e.clientX,y:e.clientY,yaw,id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
  });
  on(canvas,'pointermove',e=>{if(drag?.id===e.pointerId)yaw=drag.yaw+(e.clientX-drag.x)*.007;});
  on(canvas,'pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)travel(stage.pick(e.clientX,e.clientY));
    drag=null;
  });
  on(canvas,'lostpointercapture',()=>{drag=null;});
  on(canvas,'wheel',e=>{zoom=Math.max(.58,Math.min(1.63,zoom+e.deltaY*.001));});
  on(window,'keyup',e=>keys.delete(e.key.toLowerCase()));
  on(window,'blur',release);
  on(window,'pagehide',save);
  on(document,'visibilitychange',()=>{release();save();refresh();});
  on(canvas,'webglcontextlost',e=>{
    e.preventDefault();lost=true;release();save();refresh();
    alert.textContent='Affichage interrompu. Votre position est conservée.';
  });
  on(canvas,'webglcontextrestored',()=>{lost=false;dirty=true;save();refresh();});
  function move(dt){
    const press=(...names)=>Number(names.some(k=>keys.has(k)));
    yaw+=(press('j')-press('l'))*dt*2;
    const dx=press('arrowright','d')-press('arrowleft','q','a')+(joystick?.x||0);
    const dz=press('arrowdown','s')-press('arrowup','z','w')+(joystick?.z||0);
    const p=state.spot;
    if(dx||dz){
      destination=null;path=[];
      const speed=(keys.has('shift')?8.8:5.7)*dt/Math.max(1,Math.hypot(dx,dz));
      const c=Math.cos(yaw),s=Math.sin(yaw);
      state.spot=streetMove(p,(c*dx+s*dz)*speed,(c*dz-s*dx)*speed);
    }else if(destination){
      const q=path[0],d=distance(p,q),speed=dt*10;
      if(d<=speed){
        state.spot=path.shift();
        if(!path.length){
          const v=destination; destination=null;
          if(v.title){yaw=0;save();talk(v);return;}
        }
      }else{
        const x=q.x-p.x,z=q.z-p.z;
        if(!reduced){const a=Math.atan2(-x,-z)-yaw;yaw+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*3));}
        state.spot={x:p.x+x*speed/d,z:p.z+z*speed/d};
      }
    }
    stride+=distance(p,state.spot);
    if(stride>=1.8){stride%=1.8;playHarbourSound('step');}
    update();
  }
  function refresh(){last=0;cancelAnimationFrame(frame);if(!document.hidden&&!lost)frame=requestAnimationFrame(animate);}
  function animate(now){
    if(dead||lost||document.hidden)return;
    const dt=last?Math.min(.15,(now-last)/1000):0;
    last=now;elapsed+=dt;
    if(view==='walk')move(dt);
    if(view==='film'){
      $('progress').value=elapsed;
      if(elapsed>=7)walk();
    }
    if(dirty||['walk','talk','film','glove'].includes(view)){
      stage.draw(view,focus,yaw,zoom,elapsed,dt);
      dirty=false;
    }
    frame=requestAnimationFrame(animate);
  }
  const v=cityEntry(result?.id)?.venue;
  if(v&&result.winner==='player')film(v);
  else if(v)talk(v,result.summary);
  else if(!state.intro)film();
  else walk();
  refresh();
  return {dispose};
}
