import { TRAVEL_KEY, islands, destinations, posts, beacon, archives, endings, approach,
  distance, landAt, step, routeTo, nextPost, travelState } from '../content/BeaconStory.js';
import { getMissionStatus } from '../content/SoloCampaign.js';
import { playClick, playActivation, playDrawCard, playHarbourSound } from '../audio.js';
import { createBeaconStage } from './BeaconStage.js';

const intro = ['Les feux du détroit', 'Le dernier bac a disparu dans la brume. Sur les trois îles, les douze lentilles des phares se sont éteintes. Au loin, une cloche répond.'];
const pad = n => String(n).padStart(2,'0');
let notebook;
const layout = `
  <canvas aria-label="Archipel en trois dimensions"></canvas>
  <div class="voyage-shadow"></div>
  <div class="voyage-game">
    <header>
      <section><small data-act></small><h2 data-place></h2>
        <button data-go="goal" class="voyage-goal"><i></i><span></span></button>
      </section>
      <nav aria-label="Exploration">
        <button data-do="map" aria-label="Carte et journal" title="Carte et journal (M)">
          <svg viewBox="0 0 24 24"><path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17"/></svg><span>Carte</span></button>
        <button data-do="help" aria-label="Commandes" title="Commandes">?</button>
        <button data-do="back" aria-label="Quitter l’archipel" title="Quitter l’archipel"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M5 19L19 5"/></svg></button>
      </nav>
    </header>
    <div class="voyage-count"></div>
    <div class="voyage-stick" aria-hidden="true"><i></i></div>
    <button class="voyage-radar" data-do="map" aria-label="Localisation et voyages">
      <svg viewBox="-54 -70 108 108"></svg>
    </button>
    <footer><button data-do="act"></button>
      <div class="voyage-keys">ZQSD / WASD · Marcher &nbsp; &nbsp; Glisser · Caméra &nbsp; &nbsp; E · Interagir &nbsp; &nbsp; M · Carte</div>
    </footer>
  </div>
  <div class="voyage-cut" hidden>
    <article aria-live="polite"></article>
    <button data-do="next">Passer ›</button><progress aria-label="Durée du plan" max="1"></progress>
  </div>
  <div class="voyage-talk" hidden><article aria-live="polite"></article><div></div></div>
  <div class="voyage-panel" hidden></div>
  <p class="voyage-alert" role="status"></p>`;

export function startStory(root, progress, result, actions) {
  const $ = sel => root.querySelector(sel);
  root.innerHTML=layout;
  let storage = true;
  try {
    const raw=localStorage.getItem(TRAVEL_KEY);
    if(raw) {
      const loaded=JSON.parse(raw);
      if(loaded?.version===1) notebook ??= loaded;
      else storage=false;
    }
  } catch { storage=false; }
  const state=travelState(notebook,progress);
  const current=nextPost(progress);
  const wins=current.index??posts.length;
  const saved = () => {
    notebook=state;
    try {
      if(storage) localStorage.setItem(TRAVEL_KEY, JSON.stringify(state));
    } catch { storage=false; }
    if(!storage) $('.voyage-alert').textContent='Carnet conservé en mémoire uniquement.';
  };
  const cancel=new AbortController();
  const on=(node,type,fn,opts={})=>node.addEventListener(type,fn,{...opts,signal:cancel.signal});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const game=$('.voyage-game'), film=$('.voyage-cut'), talk=$('.voyage-talk'), panel=$('.voyage-panel');
  const alert=$('.voyage-alert'),canvas=$('canvas'),stick=$('.voyage-stick'), action=$('[data-do="act"]');
  const map=$('.voyage-radar svg');
  let view, focus, elapsed=0, followUp, duration=0;
  let yaw=0,zoom=1,waypoints=[],destination=null,nearest=null,frame,previous=0;
  let drag=null,joystick=null,stage,lost=false,disposed=false;
  const keys=new Set();
  const goal = () => state.ending ? archives.find(a=>!state.found.includes(a.id)) || beacon : current;
  function refresh() {
    $('.voyage-count').textContent=`${pad(wins)} / 12 lentilles   ·   ${state.found.length} / 3 archives`;
    const plot=d=>`cx="${d.x}" cy="${d.z}"`;
    map.innerHTML=`<path d="M0 0L-30 -33H30Z" fill="none" stroke="#fdd396" stroke-width="2"/>
      ${islands.map(i=>`<circle ${plot(i)} r="15" fill="#435365" stroke="#afaaa0"/>`).join('')}
      ${destinations.map(d=>`<circle ${plot(d)} r="${d===goal()?3.7:1.55}" fill="${d===goal()?'#ffd060':d.kind==='archive'?'#95fff4':'#e0e6ea'}"/>`).join('')}
      <path data-player d="M0 -5L-3.7 4L0 2L3.7 4Z" fill="white" stroke="#192238" stroke-width="1"/>`;
  }
  refresh();
  function release() {
    keys.clear(); drag=null; joystick=null;
    stick.firstElementChild.style.transform='';
  }
  function show(next,d=null) {
    release();
    view=next; focus=d; elapsed=0;
    root.dataset.view=next;
    game.hidden=next!=='walk';
    film.hidden=next!=='film';
    talk.hidden=next!=='talk';
    panel.hidden=next!=='map' && next!=='help';
    if(!panel.hidden) panel.scrollTop=0;
    if(!talk.hidden) talk.scrollTop=0;
    if(next!=='walk') { destination=null; waypoints=[]; }
    const target=next==='walk'?root:root.querySelector(
      next==='film'?'.voyage-cut button':next==='talk'?'.voyage-talk button':'.voyage-panel button');
    target?.focus({preventScroll:true});
  }
  function explore() {
    state.intro=true;
    saved(); refresh(); show('walk'); updateHud();
  }
  function cut(d,[title,text],done=explore) {
    const label=d===beacon?'Épilogue':d?`Acte ${islands[d.region].act}  /  ${pad(d.index+1)}`:'Prologue';
    film.querySelector('article').innerHTML=`<small>${label}</small><h2>${title}</h2><p>${text}</p>`;
    duration=Math.max(6,text.length/17);
    film.querySelector('progress').value=0;
    followUp=done;
    show('film',d);
    playHarbourSound('bell');
    playActivation(d?'field':'quick');
  }
  function dialogue(d,text,buttons=[],eyebrow) {
    talk.querySelector('article').innerHTML=`<small>${eyebrow||islands[d.region].title}</small>
      <h2>${d.title}</h2><p>${text}</p>`;
    talk.querySelector('div').innerHTML=[...buttons,['walk','Repartir']].map(([id,title])=>
      `<button data-do="${id}">${title}</button>`).join('');
    show('talk',d);
    playClick();
  }
  function speak(d) {
    if(d===beacon) {
      if(wins!==12) dialogue(d,`Il reste ${12-wins} lentilles à rallumer. Rendez-vous auprès de l’adversaire indiqué sur la carte.`);
      else dialogue(d,'Le port attend. Quel signal faut-il envoyer ?'+
        (state.found.length<3?' Il manque des archives pour comprendre le code des bâtisseurs.':''),
        [['dawn','Allumer le grand feu'],...(state.found.length===3?[['tide','Suivre les archives']]:[])]);
    } else if (d.kind==='archive') {
      if(!state.found.includes(d.id)) {
        state.found.push(d.id); saved(); refresh(); playDrawCard();
      }
      dialogue(d,d.text,[],`Archive · ${state.found.length} sur 3`);
    } else {
      const status=getMissionStatus(progress,d.id);
      if (!status.unlocked) dialogue(d,`Le poste est fermé. Remportez d’abord « ${current.mission.title} » auprès de l’adversaire indiqué sur la carte.`);
      else dialogue(d,status.completed?d.lines[2]:d.lines[0],
        [['brief',status.completed?'Relever le défi':'Écouter la suite'],['tip','Conseil de duel']],d.mission.title);
    }
  }
  function journal(help=false) {
    const mark=d=>d.kind==='duel'?d.index<wins?'✓':pad(d.index+1):d===beacon?'✧':state.found.includes(d.id)?'✓':'◇';
    panel.innerHTML=`<section><button class="voyage-close" data-do="walk" aria-label="Reprendre l’exploration">×</button>
      <small>Les feux du détroit</small><h2>${help?'Commandes':'Carnet de voyage'}</h2>`+(help?`
      <p>Déplacez-vous avec les flèches, ZQSD, WASD ou le joystick tactile. Maintenez Maj pour courir. Glissez sur le décor pour tourner la caméra ou utilisez J et L. La molette règle le recul.</p>
      <p>Appuyez sur E près d’une personne ou d’une archive. Touchez une silhouette, la destination dorée ou un lieu du carnet pour vous y rendre. Un mouvement manuel interrompt le trajet.</p>
      <p>M ouvre le carnet. Échap revient à l’exploration. Les douze duels et médailles sont partagés avec le parcours solo. La position et les archives restent dans ce navigateur.</p>
      <button data-do="intro">Revoir le prologue</button> <button data-do="classic">Défis et médailles</button>`:`
      <p>${wins}/12 lentilles · ${state.found.length}/3 archives${state.ending?' · '+endings[state.ending][0]:''}</p>
      <p>Choisissez une destination. Le trajet est libre. Les duels se débloquent dans l’ordre des victoires.</p>
      <div class="voyage-itinerary">${islands.map((i,r)=>`<section><small>Acte ${i.act} · ${i.chapter}</small><h3>${i.title}</h3>
        ${destinations.filter(d=>d.region===r).map(d=>`<button data-go="${d.id}" ${d===goal()?'aria-current="step"':''}>
          <b>${mark(d)}</b>${d.title}${d.index>wins?' · fermé':''}</button>`).join('')}</section>`).join('')}</div>
      <button data-do="classic">Défis et médailles</button> <button data-do="intro">Revoir le prologue</button>`)+`</section>`;
    show(help?'help':'map');
  }
  function travel(d) {
    if (!d) return;
    show('walk');
    if(distance(d,state.spot)<3.15) { speak(d); return; }
    const route=routeTo(state.spot,d);
    if (!route.length) {
      alert.textContent='Passage bloqué. Faites un pas puis relancez le trajet.';
      return;
    }
    destination=d; waypoints=route;
    playClick();
    updateHud();
  }
  function interact() {
    if(destination) { destination=null; waypoints=[]; updateHud(); }
    else if(nearest) speak(nearest);
    else travel(goal());
  }
  function back() {
    if(view==='film') followUp();
    else if(view==='walk') actions.back();
    else explore();
  }
  function command(id) {
    switch(id) {
      case 'back': case 'next': back(); break;
      case 'walk': explore(); break;
      case 'map': journal(); break;
      case 'help': journal(true); break;
      case 'classic': actions.classic(); break;
      case 'intro': cut(null,intro); break;
      case 'act': interact(); break;
      case 'tip': dialogue(focus,focus.mission.strategy,[['brief','Préparer le duel']]); break;
      case 'brief': dialogue(focus,focus.lines[1],[['duel','Lancer le duel'],['tip','Conseil de duel']],focus.mission.title); break;
      case 'duel':
        if (focus?.mission && getMissionStatus(progress,focus.id).unlocked) {
          saved(); actions.launch(focus.id);
        }
        break;
      case 'dawn': case 'tide':
        if(focus===beacon && wins===12 && (id==='dawn'||state.found.length===3)) {
          state.ending=id; saved(); cut(beacon,endings[id]);
        }
        break;
    }
  }
  function updateHud() {
    const island=islands[landAt(state.spot)], target=destination||goal();
    function label(node,value) { if (node.textContent!==value) node.textContent=value; }
    label($('[data-act]'),island?`Acte ${island.act}  /  ${island.chapter}`:'Traversée');
    label($('[data-place]'),island?.title || 'Le détroit');
    nearest=destinations.find(d=>distance(state.spot,d)<3.15);
    label($('[data-go="goal"] span'),`${target.title} · ${Math.round(distance(state.spot,target))} m`);
    label(action,destination?'Arrêter le trajet':nearest?`${nearest.mission?'Parler':'Examiner'} · ${nearest.title}`:'Rejoindre l’objectif');
    const angle=Math.atan2(target.x-state.spot.x,state.spot.z-target.z)+yaw;
    $('.voyage-goal i').style.transform=`rotate(${angle}rad)`;
    $('[data-player]').setAttribute('transform',`translate(${state.spot.x},${state.spot.z}) rotate(${-yaw*180/Math.PI})`);
  }
  function move(dt) {
    const press=(...list)=>Number(list.some(k=>keys.has(k)));
    yaw+=(press('j')-press('l'))*dt*2;
    const dx=press('arrowright','d')-press('arrowleft','q','a')+(joystick?.x||0);
    const dz=press('arrowdown','s')-press('arrowup','z','w')+(joystick?.z||0);
    if(dx||dz) {
      destination=null; waypoints=[];
      const stride=dt*(keys.has('shift')?7:4.7)/Math.max(1,Math.hypot(dx,dz));
      const c=Math.cos(yaw),s=Math.sin(yaw);
      state.spot=step(state.spot,(dx*c+dz*s)*stride,(dz*c-dx*s)*stride);
    } else if(destination) {
      const p=waypoints[0], d=distance(p,state.spot);
      const dx=p.x-state.spot.x,dz=p.z-state.spot.z;
      const diff=Math.atan2(-dx,-dz)-yaw;
      if(!reduced) yaw+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*3));
      if(d<=dt*7) {
        state.spot=waypoints.shift();
        if(!waypoints.length) { yaw=0; saved(); speak(destination); return; }
      } else state.spot={x:state.spot.x+dx/d*dt*7,z:state.spot.z+dz/d*dt*7};
    }
    updateHud();
  }
  let stride=0;
  let still=false;
  function animate(now) {
    if(disposed || document.hidden || lost) return;
    const dt=previous?Math.min(.15,(now-previous)/1000):0;
    previous=now;
    elapsed+=dt;
    if (view==='walk') {
      const start=state.spot;
      move(dt);
      stride+=distance(start,state.spot);
      if(stride>=1.55) {
        stride%=1.55;
        playHarbourSound(landAt(state.spot)<0?'bridge':'step');
      }
    }
    if (view==='film') {
      film.querySelector('progress').value=elapsed/duration;
      if(elapsed>=duration) followUp();
    }
    // Pause the world under the opaque journal or the controls.
    if(panel.hidden || !still) stage.draw({spot:state.spot,yaw,focus,view,elapsed,dt,zoom,ending:state.ending});
    still=!panel.hidden;
    frame=requestAnimationFrame(animate);
  }
  function refreshFrame() {
    cancelAnimationFrame(frame); previous=0;
    if (!lost && !document.hidden) frame=requestAnimationFrame(animate);
  }
  function dragStick(event) {
    const r=stick.getBoundingClientRect(),x=event.clientX-r.left-r.width/2,z=event.clientY-r.top-r.height/2;
    const scale=Math.max(r.width*.36,Math.hypot(x,z));
    joystick={id:event.pointerId,x:x/scale,z:z/scale};
    stick.firstElementChild.style.transform=`translate(${joystick.x*30}px,${joystick.z*30}px)`;
  }
  try {
    stage=createBeaconStage(canvas,wins,state.found,reduced);
  } catch {
    root.textContent='';
    const el=document.createElement('button');
    el.textContent='3D indisponible · Ouvrir les défis en 2D';
    root.append(el);
    on(el,'click',actions.classic); el.focus();
    on(root,'keydown',e=>{ if(e.key==='Escape') actions.back(); });
    return {dispose(){cancel.abort();root.replaceChildren();}};
  }
  on(root,'click',event=>{
    const button=event.target.closest('button');
    if(!button) return;
    const {go,do:id}=button.dataset;
    if(go) travel(go==='goal'?(destination||goal()):destinations.find(d=>d.id===go));
    else command(id);
  });
  on(root,'keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey) return;
    const key=e.key.toLowerCase();
    if(key==='escape') { e.preventDefault(); if(!e.repeat) back(); return; }
    if(key==='m' && (view==='walk'||view==='map')) {
      e.preventDefault(); if(!e.repeat) view==='map'?explore():journal(); return;
    }
    if(view!=='walk') return;
    if(key==='e') { e.preventDefault(); if(!e.repeat) interact(); }
    if(['w','a','s','d','z','q','arrowleft','arrowup','arrowright','arrowdown','shift','j','l'].includes(key)) {
      keys.add(key); e.preventDefault();
    }
  });
  on(window,'keyup',e=>keys.delete(e.key.toLowerCase()));
  on(window,'blur',release);
  on(window,'pagehide',saved);
  on(document,'visibilitychange',()=>{release(); saved(); refreshFrame();});
  on(canvas,'webglcontextlost',event=>{
    event.preventDefault(); lost=true; release(); saved(); refreshFrame();
    alert.textContent='Affichage 3D interrompu. Position conservée.';
  });
  on(canvas,'webglcontextrestored',()=>{
    lost=false; alert.textContent=''; saved(); refreshFrame();
  });
  on(stick,'pointerdown',e=>{root.focus({preventScroll:true}); stick.setPointerCapture(e.pointerId); dragStick(e);});
  on(stick,'pointermove',e=>{if(joystick?.id===e.pointerId) dragStick(e);});
  on(stick,'lostpointercapture',()=>{joystick=null; stick.firstElementChild.style.transform='';});
  on(canvas,'pointerdown',e=>{
    if(view!=='walk') return;
    root.focus({preventScroll:true});
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw};
    canvas.setPointerCapture(e.pointerId);
  });
  on(canvas,'pointermove',e=>{if(drag?.id===e.pointerId) yaw=drag.yaw+(e.clientX-drag.x)*.007;});
  on(canvas,'pointerup',e=>{
    if(drag?.id!==e.pointerId) return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6) travel(stage.pick(e.clientX,e.clientY));
    drag=null;
  });
  on(canvas,'lostpointercapture',()=>{drag=null;});
  on(canvas,'wheel',e=>{if(view==='walk') zoom=Math.max(.56,Math.min(1.7,zoom+e.deltaY*.001));});
  const returning=posts.find(p=>p.id===result?.id);
  if(returning) {
    state.spot=approach(returning); state.intro=true;
    const won=result.winner==='player'&&getMissionStatus(progress,returning.id).completed;
    saved();
    if(won) cut(returning,[returning.mission.title,returning.lines[2]]);
    else dialogue(returning,returning.mission.strategy,[['duel','Réessayer le duel']],result.winner==='draw'?'Égalité':'Nouvel essai');
  } else if(!state.intro) cut(null,intro);
  else explore();
  refreshFrame();
  return {dispose(){
    disposed=true; cancelAnimationFrame(frame); cancel.abort();
    saved(); stage.dispose(); root.replaceChildren();
  }};
}
