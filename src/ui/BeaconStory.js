import { TRAVEL_KEY, islands, stops, pier, posts, beacon, archives, endings, approach,
  distance, landAt, step, routeTo, nextPost, travelState, errandsOf, sendLetter, receiveLetter, postscript, finalWatch } from '../content/BeaconStory.js';
import { encodeVoyage, readVoyage, restoreVoyage, travelFileLimit } from '../content/BeaconBackup.js';
import { getMissionStatus } from '../content/SoloCampaign.js';
import { allLoadouts,cityEntry } from '../content/StarCircuit.js';
import { playClick, playActivation, playDrawCard, playHarbourSound } from '../audio.js';
import { campaignSound,islandAcoustics,transportAcoustics } from './CampaignSound.js';
import { createBeaconStage,islandCycleKey } from './BeaconStage.js';
import { islandQualityKey,renderModes } from './StarCityProfile.js';
import { cinemaPanel,applyCinema } from './CampaignCinema.js';
import { cameraPanel,changeCampaignCamera } from './CampaignCamera.js';
import { cyclePanel,cycleChange,saveCycle } from './CampaignCycle.js';
import { switchView,viewControl } from './CampaignView.js';
import { createBeaconChart } from './BeaconChart.js';
import { rememberVenue } from './CampaignTable.js';
import { encounterCaption,encounterTime } from './CampaignEncounter.js';
import { sailingTime } from './BayLink.js';
import { islandClues,islandNote,stub,title as ticketTitle } from './BayTicket.js';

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
        ${switchView('do')}
        <button data-do="back" aria-label="Quitter l’archipel" title="Quitter l’archipel"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M5 19L19 5"/></svg></button>
      </nav>
    </header>
    <div class="voyage-count"></div>
    <div class="voyage-stick" aria-hidden="true"><i></i></div>
    <button class="voyage-radar" data-do="map" aria-label="Localisation et voyages">
      <svg viewBox="-54 -70 108 108"></svg>
    </button>
    <footer><button data-do="act"></button>
      <div class="voyage-keys">ZQSD / WASD · Marcher &nbsp; &nbsp; V · Vue &nbsp; &nbsp; E · Interagir &nbsp; &nbsp; M · Carte</div>
    </footer>
  </div>
  <div class="voyage-cut" hidden>
    <article aria-live="polite"></article>
    <button data-do="abort" hidden>Retour au quai</button>
    <button data-do="deck" hidden>Depuis le pont</button>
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
  const phase=()=>actions.passage?.()||0;
  const clues=()=>islandClues(state,wins);
  const series=()=>actions.series?.();
  const islandRound=()=>series()?.heats.find(item=>item.island);
  const ticketGoal=()=>phase()===1?(clues().first&&!clues().manifest?archives[0]:posts[0]):
    series()?.next?.island?posts[0]:pier;
  const nextTicket=()=>[phase()===1?'ticket-go':'ticket-pier','Rejoindre · '+ticketGoal().title];
  const ticketText=()=>{
    const journey=series();
    if(!journey)return islandNote(phase(),clues());
    if(journey.souvenir)return journey.title+' · Souvenir du détroit · '+journey.souvenir+'.';
    const heat=journey.next;
    return journey.title+' · '+journey.tally+'/2. '+(heat.island?'Le Cadet de la salle vous attend sur les quais d’ambre.':'Rejoignez le Quai des départs dans la Cité pour affronter '+heat.rival+'.');
  };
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
  let canvas=$('canvas'),canvasEvents;
  const map=$('.voyage-radar svg');
  let view, focus, elapsed=0, duration=0, morningFilm=false, nextWake=0,deckView=null;
  let finalId=null,finalScene=null;
  const deckButton=film.querySelector('[data-do=deck]');
  let yaw=0,zoom=1,waypoints=[],destination=null,nearest=null,frame,previous=0;
  let drag=null,joystick=null,stage,lost=false,disposed=false;
  const keys=new Set();
  const eyes=viewControl(root);
  const scenery=campaignSound(window);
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
    if(next!=='versus')finalId=null;
    if(next!=='film')finalScene=null;
    scenery.silence();
    release();
    view=next; focus=d; elapsed=0;
    root.dataset.view=next;
    game.hidden=next!=='walk';
    film.hidden=next!=='film'&&next!=='strait'&&next!=='versus';
    const abort=film.querySelector('[data-do="abort"]');
    abort.hidden=next!=='strait'&&next!=='versus';
    deckButton.hidden=next!=='strait';
    deckView=null;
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
      <h2>${d.title}</h2><p>${text}</p>
      ${!stage.chart&&buttons.some(([id])=>id==='duel'||id.startsWith('strait-deck-'))?cameraPanel(window):''}`;
    talk.querySelector('div').innerHTML=[...buttons,['walk','Repartir']].map(([id,title])=>
      `<button data-do="${id}">${title}</button>`).join('');
    show('talk',d);
    playClick();
  }
  function speak(d) {
    if(d===pier){
      const links=actions.cityOpen?[['city','Rejoindre le tournoi']]:[];
      if(phase()===1||series()?.next?.island)links.unshift(nextTicket());
      dialogue(d,actions.cityOpen?ticketText()||'Le bac rejoint le ponton du couchant. Les lentilles et les lettres de l’archipel restent dans votre carnet.':
        'Le carnet de la Cité doit être restauré depuis le menu avant la traversée.',
        links,'Campagne II · La cité des dix étoiles');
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
      const links=[['letter',hint]];
      if(phase()===1&&d===archives[0])links.unshift(nextTicket());
      dialogue(d,d.text+note,links,`Archive · ${state.found.length} sur 3`);
    } else {
      const status=getMissionStatus(progress,d.id);
      const quest=quests.find(q=>!q.delivered && q.route?.post===d);
      const replies=quest?[['deliver',`Remettre la lettre · ${quest.title}`]]:[];
      if(phase()&&d===posts[0])replies.unshift(['ticket-show',phase()===1?'Montrer le billet de nuit':'Le signal du détroit']);
      if(d===posts[0]&&islandRound()&&islandRound().leg<=series().tally+1)
        replies.unshift(['strait-brief','Finales du détroit · '+islandRound().title]);
      if (!status.unlocked) dialogue(d,`Le poste est fermé. Remportez d’abord « ${current.mission.title} » auprès de l’adversaire indiqué sur la carte.`,replies);
      else dialogue(d,postscript(state,d)||(status.completed?d.lines[2]:d.lines[0]),
        [...replies,['brief',status.completed?'Relever le défi':'Écouter la suite'],['tip','Conseil de duel']],d.mission.title);
    }
  }
  function showTicket(){
    const n=phase(),evidence=clues();
    const reply=n===1&&evidence.first&&evidence.manifest?
      [['signal-amber','Allumer les fanaux d’ambre'],['signal-tide','Baliser sous les vagues']]:
      n===1&&!evidence.first?[['brief','Préparer le Duel']]:[nextTicket()];
    const cost=n===1&&reply.length===2?'<p>Après le retour, le signal fixe l’ordre des Duels du détroit. Les fanaux donnent le départ à la Cité, les balises aux îles. Les fins de l’archipel restent libres.</p>':'';
    if(series()?.next?.island)reply.unshift(['strait-brief','Finales du détroit']);
    dialogue(posts[0],islandNote(n,evidence,true),[...reply,['speak','Retour au dialogue']],ticketTitle);
    talk.querySelector('article').insertAdjacentHTML('beforeend',stub(n)+cost);
  }
  function prepareFinal(note=''){
    const heat=islandRound(),journey=series();
    if(!heat||heat.leg>journey.tally+1||distance(posts[0],state.spot)>3.15)return;
    const choices=[['strait-deck','Choisir mon Deck']];
    if(journey.tally>=heat.leg)choices.push(['strait-replay','Revoir la scène']);
    choices.push(['ticket-pier','Rejoindre le ponton']);
    dialogue(posts[0],note||heat.intro,choices,heat.series+' · '+heat.leg+'/2');
  }
  function signalFilm(heat){
    if(!heat||heat.leg>series().tally)return;
    finalScene=heat;
    cut(posts[0],[heat.title,heat.outro]);
    duration=Math.max(duration,9);
    film.querySelector('small').textContent=heat.series+' · '+heat.leg+'/2'+(heat.leg===2?' · '+heat.souvenir:'');
  }
  function ticketNotice(){
    if(!phase())return '';
    return `<section class="voyage-ticket"><h3>${ticketTitle}</h3>${stub(phase())}
      <p>${ticketText()} Le billet est enregistré dans le carnet de la Cité.</p>
      <button data-go="${ticketGoal().id}">${nextTicket()[1]}</button></section>`;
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
      (tab==='quests'?ticketNotice()+notices():tab==='backup'?`
      <p>Transférez la position, les archives, les lettres, les souvenirs, le dénouement et les médailles du parcours solo. Les duels en cours, les Decks et la collection restent sur cet appareil.</p>
      <p>Pour changer d’appareil, exportez le fichier JSON, puis importez-le dans le carnet de destination. L’import remplace le voyage et les résultats du parcours après confirmation.</p>
      <button data-do="export">Exporter le voyage</button> <button data-do="import">Importer un voyage</button>
      <input type="file" accept=".json,application/json" aria-label="Fichier du voyage" hidden>
      <p class="voyage-notice" role="status"></p>`:tab==='help'?`
      <p>Déplacez-vous avec les flèches, ZQSD, WASD ou le joystick tactile. Maintenez Maj pour courir. ${stage.chart?'La carte est orientée au nord. Touchez un numéro pour rencontrer un duelliste ou un losange pour examiner une archive.':'Glissez sur le décor pour tourner la caméra ou utilisez J et L. La molette règle le recul. V ou le bouton en forme d’œil donne la vue à la première personne. Regardez en haut ou en bas avec I et K. La touche Début remet la vue à plat.'}</p>
      <p>Appuyez sur E près d’une personne ou d’une archive. Touchez une silhouette, la destination dorée ou un lieu du carnet pour vous y rendre. Un mouvement manuel interrompt le trajet.</p>
      <p>M ouvre le carnet. Échap revient à l’exploration. Les douze duels et médailles sont partagés avec le parcours solo. L’onglet Sauvegarde permet de transférer le voyage.</p>
      ${stage.chart?'':`<fieldset class="island-quality"><legend>Image de l’archipel</legend>
        <div>${Object.entries(renderModes).map(([id,name])=>
          `<button data-mode="${id}" aria-pressed="${stage.mode===id}">${name}</button>`).join('')}</div>
        <p>En Ultra, l’eau reflète les quais pendant la marche et la lumière diffuse autour des phares. En Adaptatif, le jeu ajuste la résolution et les ombres. Ce choix ne concerne que les îles.</p>
        <span role="status"></span></fieldset>
        ${cinemaPanel(stage.cinema,reduced)}
        ${cameraPanel(window)}
        ${cyclePanel(stage.cycle)}
        <fieldset class="island-quality"><legend>Son de la baie</legend>
          ${scenery.button('do')}
          <p>Les bruits du paysage et des transports suivent le volume des effets. Ce réglage s’applique aux deux campagnes.</p>
        </fieldset>`}
      <button data-do="intro">Revoir le prologue</button> <button data-do="classic">Défis et médailles</button>`:`
      <p>${wins}/12 lentilles · ${state.found.length}/3 archives · ${quests.filter(q=>q.delivered).length}/3 souvenirs${state.ending?' · '+endings[state.ending][0]:''}</p>
      <p>Choisissez une destination. Le trajet est libre. Les duels se débloquent dans l’ordre des victoires.</p>
      ${ticketNotice()}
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
    else if(view==='versus'&&finalId)prepareFinal();
    else if(view==='versus')command('brief');
    else if(view==='strait')speak(pier);
    else if(view==='landing'&&!state.intro)cut(null,intro);
    else explore();
  }
  function begin(){
    saved();
    if(finalId){
      rememberVenue(finalId,stage,posts[0],state);
      if(!actions.finalDuel(finalId)){
        prepareFinal('Le carnet a changé. Vérifiez la prochaine rive avant de reprendre.');
        refreshFrame();
      }
      return;
    }
    rememberVenue(focus.id,stage,focus,state);
    actions.launch(focus.id);
  }
  function command(id) {
    if(id?.startsWith('strait-')&&view==='talk'&&focus===posts[0]){
      const heat=islandRound();
      if(!heat||heat.leg>series().tally+1||distance(focus,state.spot)>3.15)return;
      if(id==='strait-brief')prepareFinal();
      else if(id==='strait-replay')signalFilm(heat);
      else if(id==='strait-deck'){
        const choices=allLoadouts.map(([deck,name])=>['strait-deck-'+deck,'Jouer · '+name]);
        dialogue(focus,heat.opponent.opponentPlan+' Duel sans mise. '+
          (heat.firstPlayerId==='player'?'Vous commencez.':'Le Cadet commence.'),
          [...choices,['strait-brief','Retour']],'TCG strict · '+heat.title);
      }else if(id.startsWith('strait-deck-')){
        const entry=cityEntry(heat.key+id.slice('strait-deck-'.length));
        if(!entry)return;
        finalId=entry.id;
        if(stage.chart||reduced||lost){begin();return;}
        duration=encounterTime;
        nextWake=.67;
        film.querySelector('progress').value=0;
        film.querySelector('article').innerHTML=encounterCaption(finalId);
        show('versus',focus);
        playHarbourSound('bell');
      }
      return;
    }
    switch(id) {
      case 'scenery':
        if(view==='help'&&!stage.chart)scenery.toggle(panel.querySelector('[data-do=scenery]'));
        break;
      case 'eyes':
        if(view==='walk'&&!stage.chart){release();eyes.turn();}
        break;
      case 'back': case 'abort': back(); break;
      case 'deck':
        if(view==='strait'){
          deckView=!(deckView??(!reduced&&elapsed>duration*.67));
          deckButton.textContent=deckView?'Extérieur':'Depuis le pont';
          playClick();
        }
        break;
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
      case 'ticket-go': case 'ticket-pier':
        if(view==='landing'&&phase()){state.spot=approach(pier);yaw=0;explore();}
        if(phase())travel(id==='ticket-pier'&&view==='talk'&&focus===posts[0]?pier:ticketGoal());
        break;
      case 'ticket-show':
        if(phase()&&view==='talk'&&focus===posts[0])showTicket();
        break;
      case 'signal-amber': case 'signal-tide':
        if(view==='talk'&&focus===posts[0]&&distance(state.spot,focus)<=3.15&&
           phase()===1&&actions.signal(id.slice(7),clues())){
          saved();
          playHarbourSound('bell');
          showTicket();
          if(actions.cityWarning?.())alert.textContent=actions.cityWarning();
        }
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
    eyes.keys(keys,dt);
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
  const footfall=p=>{
    if(scenery.enabled)playHarbourSound(landAt(p)<0?'bridge':'step');
  };
  let still=false,nextRain=0;
  function surroundings(){
    if(view==='walk')return islandAcoustics(state.spot,yaw);
    if(view==='landing')return {kind:'water',pan:-.14,level:.71};
    return transportAcoustics(view,focus,elapsed);
  }
  function animate(now) {
    if(disposed || document.hidden || lost) return;
    const cycleDt=previous?Math.min(1,Math.max(0,(now-previous)/1000)):0;
    const interval=Math.min(.45,cycleDt);
    const dt=Math.min(.15,interval);
    previous=now;
    elapsed+=view==='versus'||view==='strait'?interval:dt;
    if (view==='walk') move(dt);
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
      const label=(deckView??(!reduced&&elapsed>duration*.67))?'Extérieur':'Depuis le pont';
      if(deckButton.textContent!==label)deckButton.textContent=label;
      if(elapsed>=duration){actions.toCity();return;}
      if(elapsed>=nextWake){if(scenery.enabled)playHarbourSound('surf');nextWake=elapsed+2.35;}
    }else if (view==='film') {
      film.querySelector('progress').value=elapsed/duration;
      if(elapsed>=duration) explore();
    }
    // Pause the world under the opaque journal or the controls.
    if(!stage.chart&&panel.hidden)scenery.sample(now,surroundings);
    if(view==='walk'&&scenery.enabled&&stage.conditions?.rain>.04&&now>=nextRain){
      nextRain=now+1040+(1-stage.conditions.rain)*2050;
      playHarbourSound('rain');
    }
    if(panel.hidden || !still) stage.draw({spot:state.spot,yaw,focus,view,elapsed,dt,cycleDt,zoom,ending:state.ending,questPosts,
      target:destination||goal(),waypoints,passagePhase:phase(),deckView,first:eyes.first,pitch:eyes.pitch,
      finalId,finalScene,morning:view==='film'?morningFilm:!!state.morning});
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
    stage=createBeaconStage(canvas,wins,state.found,reduced,undefined,footfall);
  } catch { /* Continue the same story on the map. */ }
  if(!stage){
    const surface=canvas.cloneNode(false);
    canvas.replaceWith(surface);
    canvas=surface;
    stage=createBeaconChart(canvas,wins,state.found);
    $('.view-switch').hidden=true;
    $('.voyage-keys').textContent='ZQSD / WASD · Marcher　 E · Interagir　 M · Carnet';
  }
  on(talk,'change',e=>changeCampaignCamera(e.target,window));
  on(panel,'change',e=>{
    if(changeCampaignCamera(e.target,window))return;
    if(e.target.type==='file')void upload(e.target);
    if(view!=='help'||stage.chart)return;
    const next=cycleChange(e.target,stage.cycle);
    if(!next)return;
    // Keep the sun in the same position while changing only the weather
    // or the speed of a simulated day.
    const keep=['period','weather'].includes(e.target.dataset.cycle);
    stage.setCycle(next,keep?stage.cycleElapsed*next.period/stage.cycle.period:0);
    $('.island-quality [role=status]').textContent=saveCycle(window,islandCycleKey,next)?
      'Heure et météo enregistrées pour les îles.':'Réglage actif pour cette session seulement.';
    still=false;
  });
  on(root,'click',event=>{
    const button=event.target.closest('button');
    if(!button) return;
    const {go,do:id,mode}=button.dataset;
    if(button.dataset.cinema&&view==='help')applyCinema(button,stage,window,reduced);
    else if(mode)changeQuality(mode);
    else if(go) travel(go==='goal'?(destination||goal()):stops.find(d=>d.id===go));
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
    if(key==='v'){e.preventDefault();if(!e.repeat)command('eyes');return;}
    if(eyes.first&&['i','k','home'].includes(key)){keys.add(key);e.preventDefault();return;}
    if(key==='e') { e.preventDefault(); if(!e.repeat) interact(); }
    if(['w','a','s','d','z','q','arrowleft','arrowup','arrowright','arrowdown','shift','j','l'].includes(key)) {
      keys.add(key); e.preventDefault();
    }
  });
  on(window,'keyup',e=>keys.delete(e.key.toLowerCase()));
  on(window,'blur',release);
  on(window,'pagehide',()=>{scenery.silence(); saved();});
  on(document,'visibilitychange',()=>{scenery.silence(); release(); saved(); refreshFrame();});
  on(stick,'pointerdown',e=>{root.focus({preventScroll:true}); stick.setPointerCapture(e.pointerId); dragStick(e);});
  on(stick,'pointermove',e=>{if(joystick?.id===e.pointerId) dragStick(e);});
  on(stick,'lostpointercapture',()=>{joystick=null; stick.firstElementChild.style.transform='';});
  function bindCanvas(){
    canvasEvents?.abort();
    canvasEvents=new AbortController();
    const connect=(type,fn)=>canvas.addEventListener(type,fn,{signal:canvasEvents.signal});
    connect('webglcontextlost',event=>{
      scenery.silence();
      event.preventDefault(); lost=true; release(); saved(); refreshFrame();
      alert.textContent='Affichage 3D interrompu. Position conservée.';
    });
    connect('webglcontextrestored',()=>{
      lost=false; alert.textContent=''; saved(); refreshFrame();
    });
    connect('pointerdown',e=>{
      if(view!=='walk') return;
      root.focus({preventScroll:true});
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch:eyes.pitch};
      canvas.setPointerCapture(e.pointerId);
    });
    connect('pointermove',e=>{
      if(stage.chart||drag?.id!==e.pointerId)return;
      yaw=drag.yaw+(e.clientX-drag.x)*.007;
      if(eyes.first)eyes.drag(drag.pitch,e.clientY-drag.y);
    });
    connect('pointerup',e=>{
      if(drag?.id!==e.pointerId) return;
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6) travel(stage.pick(e.clientX,e.clientY));
      drag=null;
    });
    connect('lostpointercapture',()=>{drag=null;});
    connect('wheel',e=>{if(view==='walk'&&!eyes.first)zoom=Math.max(.56,Math.min(1.7,zoom+e.deltaY*.001));});
  }
  bindCanvas();
  function changeQuality(mode){
    if(view!=='help'||stage.chart||stage.mode===mode||!Object.hasOwn(renderModes,mode))return;
    const notice=$('.island-quality [role=status]');
    const next=canvas.cloneNode(false);
    canvas.before(next);
    let replacement;
    try{
      replacement=createBeaconStage(next,wins,state.found,reduced,mode,footfall);
      replacement.setCycle(stage.cycle,stage.cycleElapsed);
      replacement.setCinema(stage.cinema);
      replacement.draw({view:'walk',spot:state.spot,dt:0,elapsed:0,yaw,zoom,
        first:eyes.first,pitch:eyes.pitch,questPosts,ending:state.ending,morning:state.morning,passagePhase:phase()});
      if(replacement.context().isContextLost())throw new Error('WebGL');
    }catch{
      replacement?.dispose();
      next.remove();
      notice.textContent='Ce mode est indisponible. Le réglage précédent est conservé.';
      return;
    }
    const prior=stage,original=canvas;
    stage=replacement;
    canvas=next;
    bindCanvas();
    original.remove();
    prior.dispose();
    release();
    lost=still=false;
    refreshFrame();
    for(const node of panel.querySelectorAll('button[data-mode]'))
      node.setAttribute('aria-pressed',String(node.dataset.mode===mode));
    try{
      localStorage.setItem(islandQualityKey,mode);
      notice.textContent='Mode '+renderModes[mode]+' activé pour les îles.';
    }catch{
      notice.textContent='Réglage actif pour cette session seulement.';
    }
  }
  const returning=posts.find(p=>p.id===result?.id);
  const heat=cityEntry(result?.id)?.venue.heat;
  if(heat?.island&&heat===islandRound()){
    state.spot=approach(posts[0]);state.intro=true;
    saved();
    if(result.winner==='player'&&series().tally>=heat.leg)signalFilm(heat);
    else prepareFinal(result.summary);
  }else if(result?.arrival){
    talk.querySelector('article').innerHTML='<small>Traversée du détroit · Campagne I</small><h2>Les quais d’ambre</h2><p>Trois îles, douze lentilles à rallumer. Sur la place, le premier poste de Duel ouvre la voie vers les phares.</p>';
    talk.querySelector('div').innerHTML=`<button data-do="ashore">Débarquer sur le quai</button><button data-do="back">${state.intro?'Reprendre à ma position':'Voir le prologue'}</button>`;
    if(phase()){
      talk.querySelector('article p').textContent=ticketText();
      if(phase()===1||series()?.next?.island)talk.querySelector('div').insertAdjacentHTML('afterbegin',
        `<button data-do="ticket-go">Débarquer et rejoindre · ${ticketGoal().title}</button>`);
    }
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
    scenery.silence();
    disposed=true; cancelAnimationFrame(frame); cancel.abort(); canvasEvents.abort();
    saved(); stage.dispose(); root.replaceChildren();
  }};
}
