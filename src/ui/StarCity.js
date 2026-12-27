import { venues,loadouts,rounds,gate,unlocked,nextVenue,streetMove,cityRoute,distance,
  techniques,hasFinish,cityEntry,encodeCircuit,readCircuit,freshCircuit } from '../content/StarCircuit.js';
import { districtOf,localStops,districts } from '../content/StarTransit.js';
import { createTransitUI } from './StarTransitUI.js';
import { cityProfile } from './StarCityProfile.js';
import { createCityStage } from './StarCityStage.js';
import { playClick,playHarbourSound,playActivation } from '../audio.js';

const pad=n=>String(n).padStart(2,'0');
const button=(id,label,style='')=>`<button type="button" class="${style}" data-city="${id}">${label}</button>`;
const starBar=n=>Array.from({length:10},(_,i)=>`<i class="${i<n?'full':''}">★</i>`).join('');
const legend=(s,v)=>v.index<6?s.fragments.includes(v.index)?'Fragment obtenu':'Fragment à gagner':
  unlocked(s,v)?'Accès ouvert':v.index===6?'10 ★ et 6 fragments requis':'Gagner la demi-finale';
const saveButtons=button('export','Exporter')+button('import','Importer')+button('reset','Nouvelle inscription');

function minimap(state) {
  const d=districtOf(state.spot);
  const x=state.spot.x-d.x,z=state.spot.z;
  const stops=localStops(state.spot,state.champion).map(s=>`<rect x="${s.x-d.x-2}" y="${s.z-2}" width="4" height="4" rx=".7" fill="${s.kind==='station'?'#ff8b76':state.discoveries.includes(s.id)?'#7ef3ee':'#ffc769'}"/>`).join('');
  const quarter=`${state.champion&&d.index===1?'<path d="M17 3H19V6H29V-6H19V-3H17" fill="#192942" stroke="#7186a8"/>':''}<path d="M-18 17V-17H18V17H4V19H7V29H-7V19H-4V17Z" fill="#192942" stroke="#7186a8"/>
    <path d="M0 -15V24M0 2H${d.sites[0]?.x-d.x||0}" stroke="#8eb5df" stroke-width="1.1"/>`;
  return `<svg viewBox="-35 -34 70 66" aria-hidden="true">
    ${d.index?quarter:`<path d="M-18 17V-17H-4V-29H4V-17H18V-4H29V4H18V17ZM-18 4H-29V-4H-18" fill="#192942" stroke="#7186a8"/>
    <path d="M-25 0H25M0 16V-24" stroke="#8eb5df" stroke-opacity=".5" stroke-width="1.1"/>
    ${venues.map(v=>`<circle cx="${v.x}" cy="${v.z}" r="2" fill="${unlocked(state,v)?state.fragments.includes(v.index)?'#7ef3ee':'#ffc769':'#647597'}"/>`).join('')}
    `}
    ${stops}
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
  let profile,report;
  let yaw=0,zoom=1, stake=1, lost=false, dead=false, dirty=true;
  const save=()=>{
    actions.save();
    if(!lost)alert.textContent=actions.warning();
  };
  const transit=createTransitUI({state,show,travel,walk,save,button,layer,reduced,has3D:()=>!!stage,face:a=>{yaw=a;}});
  function release(){
    keys.clear();drag=joystick=null;
    stick.firstElementChild.style.transform='';
  }
  function stopMeasurement(){
    profile?.dispose();
    profile=null;
  }
  function show(mode,content='',v=null) {
    release();
    stopMeasurement();
    if(!lost)alert.textContent=actions.warning();
    view=mode; focus=v; destination=null; path=[]; elapsed=0;dirty=true;
    root.dataset.view=mode;
    hud.hidden=mode!=='walk';
    layer.hidden=mode==='walk';
    layer.innerHTML=content;
    layer.scrollTop=0;
    (layer.querySelector('button')||root).focus({preventScroll:true});
  }
  function nearest(){
    let best,range=3.15;
    for(const point of [...localStops(state.spot,state.champion),...venues]){
      const r=distance(point,state.spot);
      if(r<range){best=point;range=r;}
    }
    return best;
  }
  function update(){
    const p=state.spot, n=nearest(), d=districtOf(p), goal=destination||(d.index?d.station:nextVenue(state));
    const set=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
    const place=d.index?(d.index===1&&p.x>d.x+17.6?'Tour du dernier train':p.z>19?d.sites[1].title:n?.title||d.title):p.x>19?'Salle des horloges':p.x< -19?'Hall du musée':p.z< -19?'Dôme des finales':
      n?.title || (p.z< -8?'Boulevard des finales':'Place centrale');
    set($('header h2'),place);
    set($('.city-target'),goal.title?goal.title+'  ·  '+Math.round(distance(p,goal))+' m':'Trajet en cours');
    set($('[data-city="action"]'),destination?'Arrêter le trajet':n?.kind?n.title:n?'Parler · '+n.opponent.opponentName:'Rejoindre l’objectif');
    $('.runner').setAttribute('cx',p.x-d.x);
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
      ${v&&result?.summary?`<p class="city-prize">${result.summary}</p>`:''}
      ${button('walk','Continuer ›','primary')}<progress max="7" value="0"></progress></section>`,v);
    playActivation('field');
  }
  function plan(){
    show('map',`<section class="city-sheet"><small>Tournoi · ${state.stars}/10 ★　 ${state.fragments.length}/6 fragments</small><h2>Plan des rencontres</h2>
      <p>${stage?'Choisissez un lieu pour vous y rendre.':'Mode sans 3D. Choisissez un lieu pour parler à son adversaire.'} Les qualifications se jouent dans l’ordre de votre choix.</p>
      <nav>${button('stations','Monorail · '+districtOf(state.spot).title)}${button('workshop','Atelier du gant')}</nav>
      <div class="city-stops">${venues.map(v=>`<button data-visit="${v.index}"><small>${pad(v.index+1)} / ${rounds[v.index]}</small>
        <strong>${v.title}</strong><span>${legend(state,v)}</span></button>`).join('')}</div>
      ${transit.menu()}
      <nav>${stage?button('walk','Explorer','primary'):''}${button('account','Carnet')}${button('exit','Quitter')}</nav></section>`);
  }
  function workshop(){
    const choices=[['classic','Cuir d’origine'],...loadouts];
    show('workshop',`<section class="city-sheet"><small>Gant · ${loadouts.filter(([id])=>hasFinish(state,id)).length}/3 finitions gagnées</small>
      <h2>Atelier du gant</h2><p>Remportez un Duel avec le Deck indiqué après au moins une Invocation de la technique demandée. La finition reste acquise si vous perdez vos étoiles.</p>
      <div class="city-stops">${choices.map(([id,name])=>{
        const ready=hasFinish(state,id),selected=id===state.finish;
        return `<button data-city="equip-${id}" aria-pressed="${selected}" ${ready?'':'disabled'}>
        <small>${selected?'Équipée':ready?'Disponible':'Défi · '+name}</small>
        <strong>${techniques[id]?.finish||name}</strong>
        <span>${ready?(selected?'Sur le gant':'Équiper'):'Invocation '+techniques[id].action+' puis victoire'}</span></button>`;
      }).join('')}</div>
      <nav>${stage?button('glove','Voir le gant','primary'):''}${button('walk','Retour')}${button('account','Carnet')}</nav></section>`);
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
      <nav>${button('workshop','Atelier du gant')}${stage?button('profile','Fluidité en ville'):''}</nav>
      <p>Souvenirs · ${state.discoveries.length}/4　${districts.flatMap(d=>d.sites).filter(s=>state.discoveries.includes(s.id)).map(s=>s.souvenir).join(' · ')}</p>
      <details><summary>${state.history.length} duel(s) · ${state.restarts} réinscription(s)</summary><ul>${history||'Aucun Duel enregistré.'}</ul></details>`:
      '<p>Sauvegarde illisible. Le fichier existant est conservé. Importez une sauvegarde valide ou réinscrivez-vous.</p>'}
      <p>Le fichier contient le tournoi et la position. Pour transférer aussi un Duel suspendu, utilisez le menu d’accueil.</p>
      <nav>${state?saveButtons:button('import','Importer')+button('reset','Nouvelle inscription')}</nav>
      <nav>${state?button('walk','Retour','primary')+button('map','Plan')+(stage?button('intro','Prologue'):''):''}${button('exit','Quitter')}</nav></section>`);
  }
  const replies=[
    'Tu as trouvé le premier fragment. Le marchand et la gardienne des fontaines portent la même marque que moi.',
    'Un billet de nuit ? Regarde du côté de la jetée, au Port. Je te garde une place au marché pour ton retour.',
    'La nuit, les reflets des fenêtres se confondent avec les lucioles. Va voir le belvédère, tu comprendras.',
    'Ce vieux gant porte encore des traces de cuivre. Les outils de l’Atelier des marées laissent les mêmes.',
    'Les aiguilles indiquent toutes minuit. Seule l’horloge de la Serre des prismes affiche encore le jour.',
    'Si tu as les six fragments, vérifie tes étoiles. On peut encore jouer pour compléter ton gant.',
    'Je t’ai vu passer les portillons. Le Dôme est ouvert. Veux-tu répéter une dernière fois avant de monter ?',
    'La foule est partie, mais la Tour du dernier train veille encore sur le Port. Prends le monorail, champion.'
  ];
  function talk(v,note=''){
    if(transit.interact(v))return;
    const open=unlocked(state,v);
    stake=state.semi||v.index>=6?0:1;
    const rematch=state.fragments.includes(v.index)||(v.index===6?state.semi:v.index===7&&state.champion);
    const briefing=!open?(v.index===6?'L’accès à la rame est réservé aux duellistes munis du plan complet et des dix étoiles.':'Je te retrouverai sous la coupole quand tu auras gagné ta place à la gare aérienne.'):
      rematch?replies[v.index]:v.brief;
    show('talk',`<section class="city-caption"><small>${rounds[v.index]} · ${v.title}</small><h2>${v.opponent.opponentName}</h2>
      <p>${note||briefing}</p>${!open?`<p>${legend(state,v)}</p>`:''}
      ${open?`<details><summary>Conseil de jeu</summary><p>${v.opponent.opponentPlan}</p><p>${hasFinish(state,state.deck)?'Tu as déjà la marque de cette technique. Essaie un autre Deck pour compléter ton gant.':'Tente une Invocation '+techniques[state.deck].action+' et gagne avec ton Deck actuel pour orner ton gant.'}</p></details>`:''}
      <nav>${open?button('prepare','Préparer le Duel','primary'):button('map','Voir le plan','primary')}${button('walk','Repartir')}</nav></section>`,v);
    playClick();
  }
  function prepare(v){
    const free=state.semi||v.index>=6;
    show('prepare',`<section class="city-sheet"><small>${v.title} / ${state.stars} ★ en poche</small>
      <h2>${v.opponent.opponentName}</h2><p>${v.opponent.opponentPlan}</p>
      <fieldset><legend>Votre Deck · TCG strict</legend>${loadouts.map(([deck,name,info])=>`<label><input type="radio" name="city-deck" value="${deck}" ${state.deck===deck?'checked':''}><span><b>${name}</b> · ${info}</span></label>`).join('')}</fieldset>
      <p data-prize aria-live="polite"></p>
      ${free?'<p>Sans mise. Votre qualification est conservée.</p>':`<fieldset><legend>Étoiles en jeu</legend><div class="city-bets">
        ${[1,2].map(n=>`<label><input name="stake" type="radio" value="${n}" ${n===stake?'checked':''} ${state.stars<n?'disabled':''}> ${n} ★</label>`).join('')}</div>
        <p data-risk></p></fieldset>`}
      <p>${v.index%2?'L’adversaire commence.':'Vous commencez.'} ${legend(state,v)}.</p>
      <nav>${button('duel','Lancer le Duel','primary')}${button('talk','Retour')}</nav></section>`,v);
    describeRisk();
    describePrize();
  }
  function describePrize(){
    const {action,finish}=techniques[state.deck];
    $('[data-prize]').textContent=hasFinish(state,state.deck)?'Finition acquise · '+finish:
      'Bonus facultatif · Gagnez après une Invocation '+action+' pour obtenir la finition « '+finish+' ».';
  }
  function describeRisk(){
    const el=$('[data-risk]');
    if(el)el.textContent='Victoire → '+Math.min(10,state.stars+stake)+' ★. Défaite → '+
      (stake===state.stars?'gant vide, retour à 2 ★ et perte des fragments.':(state.stars-stake)+' ★.');
  }
  function travel(v) {
    if(!v||transit.route(v))return;
    const end=v.title?gate(v):v;
    if(!stage){
      state.spot=end;
      save(); talk(v); return;
    }
    walk();
    path=cityRoute(state.spot,end,state.champion);
    if(!path.length)return;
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
    if(view==='rail'){transit.arrive();return;}
    if(!state||view==='walk'||(!stage&&view==='map')) actions.back();
    else if(view==='prepare')talk(focus);
    else walk();
  }
  function restore(next){
    if(!next){alert.textContent='Fichier de tournoi invalide. Progression conservée.';return;}
    if(!actions.restore(next))alert.textContent='Import annulé. En cas de Duel suspendu, seul le carnet de ce tournoi est compatible.';
  }
  function diagnostics(){
    const mb=n=>(n/1048576).toFixed(2).replace('.',',')+' Mio';
    show('profile',`<section class="city-sheet"><small>Rendu 3D · Cet appareil</small><h2>Fluidité en ville</h2>
      ${report?`<p>${report.mode} · ${report.width} × ${report.height} px · ${report.frame.frames} images</p>
        <p data-prize>${report.frame.fps} i/s en moyenne · 95 % des images en ${report.frame.p95Ms} ms ou moins.</p>
        <p>${report.gpu?'Temps GPU au 95ᵉ percentile · '+report.gpu.p95Ms+' ms':'Chronométrage GPU indisponible sur cet appareil.'}</p>
        <p>Maximum par image · ${report.max.calls} appels de dessin et ${report.max.triangles.toLocaleString('fr-FR')} triangles.</p>
        <p>${report.max.geometries} géométries et ${report.max.textures} textures. Données de géométrie · ${mb(report.geometryBufferBytes)}.
        Mémoire JavaScript de la page · ${report.jsHeapBytes?mb(report.jsHeapBytes):'indisponible'}. La mémoire vidéo exacte reste inconnue.</p>`:''}
      <p>Marchez ou tournez la caméra pendant six secondes. Ouvrir un autre écran interrompt la mesure. Les résultats restent sur cet appareil.</p>
      <nav>${button('measure','Mesurer pendant 6 s','primary')}${report?button('report','Exporter en JSON'):''}${button('account','Carnet')}${button('walk','Retour')}</nav></section>`);
  }
  function download(name,text){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));
    a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  function command(id){
    if(state&&transit.command(id))return;
    if(id?.startsWith('equip-') && view==='workshop'){
      const deck=id.slice(6);
      if(hasFinish(state,deck)){state.finish=deck; save(); if(stage)command('glove');else workshop();}
      return;
    }
    switch(id){
      case 'stations':{
        const rail=$('.city-sheet fieldset');
        rail.querySelector('button').focus({preventScroll:true});
        rail.scrollIntoView({block:'start'});
        break;
      }
      case 'profile':diagnostics();break;
      case 'measure':
        walk(); profile=cityProfile(stage);
        alert.textContent='Mesure de fluidité pendant 6 secondes…';break;
      case 'report':download('fluidite-ville.json',JSON.stringify(report,null,2));break;
      case 'workshop':workshop();break;
      case 'exit':actions.back();break;
      case 'walk':walk();break;
      case 'intro':film();break;
      case 'map':plan();break;
      case 'account':account();break;
      case 'prepare':prepare(focus);break;
      case 'talk':talk(focus);break;
      case 'action':interact();break;
      case 'target':travel(destination||(districtOf(state.spot).index?districtOf(state.spot).station:nextVenue(state)));break;
      case 'glove':
        show('glove',`<section class="city-caption"><small>Gant de qualification</small><h2>${state.stars} / 10 étoiles</h2>
         <p>${state.fragments.length} fragments sur 6 · ${state.champion?'Titre remporté':nextVenue(state).title}</p>
         <p>${techniques[state.finish]?.finish||'Cuir d’origine'}</p><nav>${button('walk','Retour','primary')}${button('workshop','Atelier du gant')}</nav></section>`);
        playActivation('quick');break;
      case 'duel':
        save(); actions.launch('city-'+focus.index+'-'+state.deck,stake);break;
      case 'reset':restore(freshCircuit());break;
      case 'export':download('tournoi-dix-etoiles.json',encodeCircuit(state));break;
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
    }else if(el.name==='city-deck'){state.deck=el.value;describePrize();save();}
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
    stopMeasurement();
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
  on(document,'visibilitychange',()=>{stopMeasurement();release();save();refresh();});
  on(canvas,'webglcontextlost',e=>{
    e.preventDefault();stopMeasurement();lost=true;release();save();refresh();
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
      state.spot=streetMove(p,(c*dx+s*dz)*speed,(c*dz-s*dx)*speed,state.champion);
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
    if(view==='rail')transit.tick(elapsed);
    if(view==='walk')move(dt);
    if(view==='film'){
      $('progress').value=elapsed;
      if(elapsed>=7)walk();
    }
    if(dirty||['walk','talk','film','glove','rail','site','station'].includes(view)){
      profile?.begin();
      stage.draw(view,focus,yaw,zoom,elapsed,dt);
      dirty=false;
      const sample=profile?.end(now);
      if(sample){report=sample;diagnostics();}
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
