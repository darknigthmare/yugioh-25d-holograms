import { TRAVEL_KEY, islands, stops, pier, posts, beacon, archives, endings, approach,
  distance, landAt, step, routeTo, nextPost, travelState, errandsOf, sendLetter, receiveLetter, postscript, finalWatch } from '../content/BeaconStory.js';
import { encodeVoyage, readVoyage, restoreVoyage, travelFileLimit } from '../content/BeaconBackup.js';
import { getMissionStatus } from '../content/SoloCampaign.js';
import { playClick, playActivation, playDrawCard, playHarbourSound } from '../audio.js';
import { createBeaconStage } from './BeaconStage.js';
import { createBeaconChart } from './BeaconChart.js';
import { rememberVenue } from './CampaignTable.js';
import { encounterCaption,encounterTime } from './CampaignEncounter.js';
import { sailingTime } from './BayLink.js';

const intro = ['Les feux du détroit', 'Le dernier bac a disparu dans la brume. Sur les trois îles, les douze lentilles des phares se sont éteintes. Au loin, une cloche répond.'];
const pad = n => String(n).padStart(2,'0');
let notebook;
export function importedJourney(travel){notebook=travel;}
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
    <button data-do="abort" hidden>Retour au quai</button>
    <button data-do="next">Passer ›</button><progress aria-label="Durée du plan" max="1"></progress>
  </div>
  <div class="voyage-talk" hidden><article aria-live="polite"></article><div></div></div>
  <div class="voyage-panel" hidden></div>
  <p class="voyage-alert" role="status"></p>`;

export function startStory(root, progress, result, actions) {
  const $ = sel => root.querySelector(sel);
  root.innerHTML=layout;
  let storage = true, replaced = false;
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
    if(replaced) return;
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
  const alert=$('.voyage-alert'),stick=$('.voyage-stick'), action=$('[data-do="act"]');
  let canvas=$('canvas');
  const map=$('.voyage-radar svg');
  let view, focus, elapsed=0, duration=0, morningFilm=false, nextWake=0;
  let yaw=0,zoom=1,waypoints=[],destination=null,nearest=null,frame,previous=0;
  let drag=null,joystick=null,stage,lost=false,disposed=false;
  const keys=new Set();
  let quests, questPosts;
  const goal = () => state.ending ? quests.find(q=>!q.delivered)?.target || beacon : current;
  function refresh() {
    quests=errandsOf(state);
    questPosts=quests.filter(q=>q.route && !q.delivered).map(q=>q.target.index);
    $('.voyage-count').textContent=`${pad(wins)} / 12 lentilles   ·   ${state.found.length} / 3 archives`;
    const plot=d=>`cx="${d.x}" cy="${d.z}"`;
    map.innerHTML=`<path d="M0 0L-30 -33H30Z" fill="none" stroke="#fdd396" stroke-width="2"/>
      ${islands.map(i=>`<circle ${plot(i)} r="15" fill="#435365" stroke="#afaaa0"/>`).join('')}
      ${stops.map(d=>`<circle ${plot(d)} r="${d===goal()?3.7:1.55}" fill="${d===goal()?'#ffd060':d.kind==='archive'||questPosts.includes(d.index)?'#95fff4':'#e0e6ea'}"/>`).join('')}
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
    film.hidden=next!=='film'&&next!=='strait'&&next!=='versus';
    const abort=film.querySelector('[data-do="abort"]');
    abort.hidden=next!=='strait'&&next!=='versus';
    abort.textContent=next==='versus'?'Retour':'Retour au quai';
    talk.hidden=next!=='talk'&&next!=='landing';
    panel.hidden=!['map','help','quests','backup'].includes(next);
    if(!panel.hidden) panel.scrollTop=0;
    if(!talk.hidden) talk.scrollTop=0;
    if(next!=='walk') { destination=null; waypoints=[]; }
    const target=next==='walk'?root:root.querySelector(
      !film.hidden?'.voyage-cut [data-do="next"]':!talk.hidden?'.voyage-talk button':'.voyage-panel button');
    target?.focus({preventScroll:true});
  }
  function explore() {
    state.intro=true;
    saved(); refresh(); show('walk'); updateHud();
  }
  function cut(d,[title,text],morning=false) {
    morningFilm=morning;
    const label=d===beacon?'Épilogue':d?`Acte ${islands[d.region].act}  /  ${pad(d.index+1)}`:'Prologue';
    film.querySelector('article').innerHTML=`<small>${label}</small><h2>${title}</h2><p>${text}</p>`;
    duration=Math.max(6,text.length/17);
    film.querySelector('progress').value=0;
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
    if(d===pier){
      dialogue(d,actions.cityOpen?'Le bac rejoint le ponton du couchant. Les lentilles et les lettres de l’archipel restent dans votre carnet.':
        'Le carnet de la Cité doit être restauré depuis le menu avant la traversée.',
        actions.cityOpen?[['city','Rejoindre le tournoi']]:[],'Campagne II · La cité des dix étoiles');
    }else if(d===beacon) {
      if(wins!==12) dialogue(d,`Il reste ${12-wins} lentilles à rallumer. Rendez-vous auprès de l’adversaire indiqué sur la carte.`);
      else {
        const choices=[['dawn','Allumer le grand feu']];
        if(state.found.length===3) choices.push(['tide','Suivre les archives']);
        const bonus=finalWatch(state);
        if(bonus) choices.unshift(['watch',(state.morning?'Revoir · ':'')+bonus[0]]);
        dialogue(d,(state.ending?'Les navires sont rentrés. Vous pouvez revoir le dénouement.':'Le port attend. Quel signal faut-il envoyer ?')+
          (state.found.length<3?' Il manque des archives pour comprendre le code des bâtisseurs.':'')+
          (bonus?' Vos trois souvenirs racontent la suite.':''),choices);
      }
    } else if (d.kind==='archive') {
      if(!state.found.includes(d.id)) {
        state.found.push(d.id); saved(); refresh(); playDrawCard();
      }
      const q=quests[d.region];
      const hint=q.delivered?`Souvenir reçu · ${q.route.reward}`:q.route?`Destinataire · ${q.target.title}`:'Choisir un destinataire';
      const note=q.delivered?'':q.route?' Votre lettre attend sa remise.':' Vous pouvez confier une lettre à un poste de l’île.';
      dialogue(d,d.text+note,[['letter',hint]],`Archive · ${state.found.length} sur 3`);
    } else {
      const status=getMissionStatus(progress,d.id);
      const quest=quests.find(q=>!q.delivered && q.route?.post===d);
      const replies=quest?[['deliver',`Remettre la lettre · ${quest.title}`]]:[];
      if (!status.unlocked) dialogue(d,`Le poste est fermé. Remportez d’abord « ${current.mission.title} » auprès de l’adversaire indiqué sur la carte.`,replies);
      else dialogue(d,postscript(state,d)||(status.completed?d.lines[2]:d.lines[0]),
        [...replies,['brief',status.completed?'Relever le défi':'Écouter la suite'],['tip','Conseil de duel']],d.mission.title);
    }
  }
  function letter() {
    const q=quests[focus.region];
    if(q.delivered) {
      dialogue(focus,q.route.answer,[],`Souvenir · ${q.route.reward}`);
      return;
    }
    const replies=q.routes.map((route,i)=>['route-'+i,route.action+' · '+route.post.title]);
    if(q.route) replies.unshift(['follow','Rejoindre · '+q.target.title]);
    dialogue(focus,q.prompt+' Vous pouvez changer de destinataire ici avant la remise.',replies,q.title);
  }
  function deliver() {
    const q=quests.find(item=>!item.delivered && item.route?.post===focus);
    if(!q || !receiveLetter(state,focus)) return;
    saved(); refresh(); playHarbourSound('bell');
    const bonus=finalWatch(state);
    dialogue(focus,q.route.answer+(bonus?' Les trois souvenirs sont réunis. Retrouve le feu central.':''),
      [['quests','Mes souvenirs'],['speak','Poursuivre la discussion']],`Souvenir reçu · ${q.route.reward}`);
  }
  function notices() {
    const count=quests.filter(q=>q.delivered).length;
    const hint=count===3?'Toutes les lettres ont été remises. Vous pouvez retourner auprès des destinataires ou relire les archives.':
      'Lisez chaque archive, choisissez un destinataire et apportez-lui la lettre. Les étoiles turquoise indiquent les livraisons. Même un poste fermé accepte son courrier.';
    return `<p>${count}/3 souvenirs · ${hint}</p>
      <div class="voyage-itinerary voyage-letters">${quests.map(q=>`<section>
        <small>${q.delivered?'Souvenir reçu':q.route?'Lettre en route':q.discovered?'À confier':'À découvrir'}</small>
        <h3>${q.title}</h3>
        ${q.delivered?`<strong>${q.route.reward}</strong><p>${q.route.answer}</p>`:`<p>${q.discovered?q.prompt:islands[q.archive.region].title}</p>`}
        ${q.route?`<button data-go="${q.route.post.id}"><b>${q.delivered?'✓':'★'}</b>${q.route.post.title}</button>`:''}
        <button data-go="${q.archive.id}"><b>◇</b>${q.archive.title}</button></section>`).join('')}</div>
      <p>${state.morning?'Retournez au feu central pour revoir « Le premier matin ».':state.ending && count===3?'Le premier matin · Une scène vous attend au feu central.':'Réunissez trois souvenirs et terminez l’histoire pour découvrir une scène au feu central.'}</p>
      ${state.ending && count===3?'<button data-go="beacon">Rejoindre le feu central</button>':''}`;
  }
  function journal(tab='map') {
    const mark=d=>d.kind==='duel'?questPosts.includes(d.index)?'★':d.index<wins?'✓':pad(d.index+1):d===beacon?'✧':d===pier?'⇆':state.found.includes(d.id)?'✓':'◇';
    const tabs={map:'Carte',quests:'Quêtes',backup:'Sauvegarde',help:'Aide'};
    panel.innerHTML=`<section><button class="voyage-close" data-do="walk" aria-label="Reprendre l’exploration">×</button>
      <small>Les feux du détroit</small><h2>Carnet de voyage</h2>
      <nav class="voyage-tabs" aria-label="Carnet">${Object.entries(tabs).map(([id,title])=>
        `<button data-do="${id}" aria-pressed="${id===tab}">${title}</button>`).join('')}</nav>`+
      (tab==='quests'?notices():tab==='backup'?`
      <p>Transférez la position, les archives, les lettres, les souvenirs, le dénouement et les médailles du parcours solo. Les duels en cours, les Decks et la collection restent sur cet appareil.</p>
      <p>Pour changer d’appareil, exportez le fichier JSON, puis importez-le dans le carnet de destination. L’import remplace le voyage et les résultats du parcours après confirmation.</p>
      <button data-do="export">Exporter le voyage</button> <button data-do="import">Importer un voyage</button>
      <input type="file" accept=".json,application/json" aria-label="Fichier du voyage" hidden>
      <p class="voyage-notice" role="status"></p>`:tab==='help'?`
      <p>Déplacez-vous avec les flèches, ZQSD, WASD ou le joystick tactile. Maintenez Maj pour courir. ${stage.chart?'La carte est orientée au nord. Touchez un numéro pour rencontrer un duelliste ou un losange pour examiner une archive.':'Glissez sur le décor pour tourner la caméra ou utilisez J et L.'} La molette règle le recul.</p>
      <p>Appuyez sur E près d’une personne ou d’une archive. Touchez une silhouette, la destination dorée ou un lieu du carnet pour vous y rendre. Un mouvement manuel interrompt le trajet.</p>
      <p>M ouvre le carnet. Échap revient à l’exploration. Les douze duels et médailles sont partagés avec le parcours solo. L’onglet Sauvegarde permet de transférer le voyage.</p>
      <button data-do="intro">Revoir le prologue</button> <button data-do="classic">Défis et médailles</button>`:`
      <p>${wins}/12 lentilles · ${state.found.length}/3 archives · ${quests.filter(q=>q.delivered).length}/3 souvenirs${state.ending?' · '+endings[state.ending][0]:''}</p>
      <p>Choisissez une destination. Le trajet est libre. Les duels se débloquent dans l’ordre des victoires.</p>
      <div class="voyage-itinerary">${islands.map((i,r)=>`<section><small>Acte ${i.act} · ${i.chapter}</small><h3>${i.title}</h3>
        ${stops.filter(d=>d.region===r).map(d=>`<button data-go="${d.id}" ${d===goal()?'aria-current="step"':''}>
          <b>${mark(d)}</b>${d.title}${d.index>wins?' · fermé':''}</button>`).join('')}</section>`).join('')}</div>
      <button data-do="classic">Défis et médailles</button> <button data-do="intro">Revoir le prologue</button>`)+`</section>`;
    show(tab);
    panel.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  }
  function download() {
    const notice=$('.voyage-notice');
    try {
      const link=document.createElement('a');
      link.href=URL.createObjectURL(new Blob([encodeVoyage(state,progress)],{type:'application/json'}));
      link.download='les-feux-du-detroit-'+new Date().toISOString().slice(0,10)+'.json';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),1000);
      notice.textContent='Fichier préparé. Conservez-le pour retrouver votre voyage.';
    } catch {notice.textContent='Impossible de préparer le fichier. Réessayez depuis ce carnet.';}
  }
  async function upload(input) {
    const file=input.files?.[0], notice=$('.voyage-notice');
    input.value='';
    if(!file) return;
    if(file.size>travelFileLimit) {notice.textContent='Fichier trop volumineux. Maximum 1,5 Mo.'; return;}
    let backup;
    try {backup=readVoyage(await file.text());} catch {backup=null;}
    if(disposed || !panel.contains(input)) return;
    if(!backup) {notice.textContent='Fichier de voyage invalide ou incompatible. Utilisez l’export du carnet.'; return;}
    let status;
    try {status=restoreVoyage(backup,actions,localStorage,question=>window.confirm(question));}
    catch {status='failed';}
    if(status==='saved') {
      replaced=true;
      notebook=backup.travel;
      actions.solo.renderSummary();
      actions.reopen();
    } else notice.textContent=status==='blocked'?'Terminez le duel en cours ou suspendu avant l’import.':
      status==='cancelled'?'Import annulé. Votre voyage reste inchangé.':'Échec de l’import. Vérifiez le stockage du navigateur.';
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
    if(view==='walk') actions.back();
    else if(view==='versus')command('brief');
    else if(view==='strait')speak(pier);
    else if(view==='landing'&&!state.intro)cut(null,intro);
    else explore();
  }
  function begin(){
    saved();
    rememberVenue(focus.id,stage,focus,state);
    actions.launch(focus.id);
  }
  function command(id) {
    switch(id) {
      case 'back': case 'abort': back(); break;
      case 'next':
        if(view==='strait')actions.toCity();
        else if(view==='versus')begin();
        else back();
        break;
      case 'city':
        if(view!=='talk'||focus!==pier||distance(pier,state.spot)>3.15||!actions.cityOpen)return;
        saved();
        if(stage.chart){actions.toCity();return;}
        duration=sailingTime(reduced);
        nextWake=.67;
        film.querySelector('progress').value=0;
        film.querySelector('article').innerHTML='<small>Campagne II · Traversée du détroit</small><h2>Vers la Cité</h2><p>Le dernier train attend ses finalistes.</p>';
        show('strait',pier);
        playHarbourSound('bell');
        break;
      case 'ashore':
        if(view==='landing'){state.spot=approach(pier);yaw=0;explore();}
        break;
      case 'walk': explore(); break;
      case 'map': case 'help': case 'quests': case 'backup': journal(id); break;
      case 'export': download(); break;
      case 'import': panel.querySelector('input').click(); break;
      case 'letter': letter(); break;
      case 'route-0': case 'route-1':
        if(sendLetter(state,focus,id==='route-0'?0:1)) {
          saved(); refresh();
          const q=quests[focus.region];
          dialogue(focus,`Rendez-vous au poste « ${q.target.title} ». Votre choix sera définitif à la remise.`,
            [['follow','Rejoindre le destinataire'],['letter','Changer de destinataire']],q.title);
        }
        break;
      case 'follow': travel(quests[focus.region].target); break;
      case 'deliver': deliver(); break;
      case 'speak': speak(focus); break;
      case 'watch': {
        const bonus=finalWatch(state);
        if(focus===beacon && bonus) {
          state.morning=true;
          saved(); cut(beacon,bonus,true);
        }
        break;
      }
      case 'classic': actions.classic(); break;
      case 'intro': cut(null,intro); break;
      case 'act': interact(); break;
      case 'tip': dialogue(focus,focus.mission.strategy,[['brief','Préparer le duel']]); break;
      case 'brief': dialogue(focus,focus.lines[1],[['duel','Lancer le duel'],['tip','Conseil de duel']],focus.mission.title); break;
      case 'duel':
        if (view==='talk'&&focus?.mission&&getMissionStatus(progress,focus.id).unlocked) {
          if(stage.chart||reduced||lost){begin();return;}
          duration=encounterTime;
          nextWake=.67;
          film.querySelector('progress').value=0;
          film.querySelector('article').innerHTML=encounterCaption(focus.id);
          show('versus',focus);
          playHarbourSound('bell');
        }
        break;
      case 'dawn': case 'tide':
        if(focus===beacon && wins===12 && (id==='dawn'||state.found.length===3)) {
          if(state.ending!==id) delete state.morning;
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
    nearest=stops.find(d=>distance(state.spot,d)<(d===pier?2.75:3.15));
    label($('[data-go="goal"] span'),`${target.title} · ${Math.round(distance(state.spot,target))} m`);
    label(action,destination?'Arrêter le trajet':nearest?`${nearest.mission?'Parler':'Examiner'} · ${nearest.title}`:'Rejoindre l’objectif');
    const angle=Math.atan2(target.x-state.spot.x,state.spot.z-target.z)+yaw;
    $('.voyage-goal i').style.transform=`rotate(${angle}rad)`;
    $('[data-player]').setAttribute('transform',`translate(${state.spot.x},${state.spot.z}) rotate(${-yaw*180/Math.PI})`);
  }
  function move(dt) {
    const press=(...list)=>Number(list.some(k=>keys.has(k)));
    if(!stage.chart)yaw+=(press('j')-press('l'))*dt*2;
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
      if(!reduced&&!stage.chart) yaw+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*3));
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
    const interval=previous?Math.min(.45,(now-previous)/1000):0;
    const dt=Math.min(.15,interval);
    previous=now;
    elapsed+=view==='versus'||view==='strait'?interval:dt;
    if (view==='walk') {
      const start=state.spot;
      move(dt);
      stride+=distance(start,state.spot);
      if(stride>=1.55) {
        stride%=1.55;
        playHarbourSound(landAt(state.spot)<0?'bridge':'step');
      }
    }
    if(view==='versus'){
      film.querySelector('progress').value=elapsed/duration;
      if(elapsed>=duration){begin();return;}
      if(elapsed>=nextWake){
        if(nextWake<1){playActivation('quick',-.41);nextWake=1.13;}
        else if(nextWake<3){playActivation('field',.41);nextWake=3.55;}
        else {playHarbourSound('bloom');nextWake=Infinity;}
      }
    }else if(view==='strait'){
      film.querySelector('progress').value=elapsed/duration;
      if(elapsed>=duration){actions.toCity();return;}
      if(elapsed>=nextWake){playHarbourSound('surf');nextWake=elapsed+2.35;}
    }else if (view==='film') {
      film.querySelector('progress').value=elapsed/duration;
      if(elapsed>=duration) explore();
    }
    // Pause the world under the opaque journal or the controls.
    if(panel.hidden || !still) stage.draw({spot:state.spot,yaw,focus,view,elapsed,dt,zoom,ending:state.ending,questPosts,
      target:destination||goal(),waypoints,
      morning:view==='film'?morningFilm:!!state.morning});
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
  } catch { /* Continue the same story on the map. */ }
  if(!stage){
    const surface=canvas.cloneNode(false);
    canvas.replaceWith(surface);
    canvas=surface;
    stage=createBeaconChart(canvas,wins,state.found);
    $('.voyage-keys').textContent='ZQSD / WASD · Marcher　 E · Interagir　 M · Carnet';
  }
  on(panel,'change',e=>{ if(e.target.type==='file') void upload(e.target); });
  on(root,'click',event=>{
    const button=event.target.closest('button');
    if(!button) return;
    const {go,do:id}=button.dataset;
    if(go) travel(go==='goal'?(destination||goal()):stops.find(d=>d.id===go));
    else command(id);
  });
  on(root,'keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey) return;
    const key=e.key.toLowerCase();
    if(key==='escape') { e.preventDefault(); if(!e.repeat) back(); return; }
    if(key==='m' && (view==='walk'||!panel.hidden)) {
      e.preventDefault(); if(!e.repeat) panel.hidden?journal():explore(); return;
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
  on(canvas,'pointermove',e=>{if(!stage.chart&&drag?.id===e.pointerId) yaw=drag.yaw+(e.clientX-drag.x)*.007;});
  on(canvas,'pointerup',e=>{
    if(drag?.id!==e.pointerId) return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6) travel(stage.pick(e.clientX,e.clientY));
    drag=null;
  });
  on(canvas,'lostpointercapture',()=>{drag=null;});
  on(canvas,'wheel',e=>{if(view==='walk') zoom=Math.max(.56,Math.min(1.7,zoom+e.deltaY*.001));});
  const returning=posts.find(p=>p.id===result?.id);
  if(result?.arrival){
    talk.querySelector('article').innerHTML='<small>Traversée du détroit · Campagne I</small><h2>Les quais d’ambre</h2><p>Trois îles, douze lentilles à rallumer. Sur la place, le premier poste de Duel ouvre la voie vers les phares.</p>';
    talk.querySelector('div').innerHTML=`<button data-do="ashore">Débarquer sur le quai</button><button data-do="back">${state.intro?'Reprendre à ma position':'Voir le prologue'}</button>`;
    show('landing',pier);
    playHarbourSound('bell');
  }else if(returning) {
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
