import {escapeHtml as esc} from '../security.js';
import {renderDuelistAvatarPortrait} from './DuelistAvatarPortrait.js';
import {playClick,playHarbourSound,playSummon} from '../audio.js';
import {kingdomRecord,kingdomStages,kingdomEligible} from '../content/DuelistKingdom.js';
import {loadShadow} from '../content/MillenniumTrials.js';
import {soulEncounters,soulEncounter,loadSoulCards,saveSoulCards,hearSoulCard,recordHeartProof,recordHeartAttempt,reconcileSoulCards} from '../content/SoulCards.js';

const stat=c=>c.linkRating?'Lien '+c.linkRating:c.rank?'Rang '+c.rank:c.level?'Niveau '+c.level:'Magie';
const zoneName=c=>({field:'Terrain',hand:'Main',extra:'Extra Deck',grave:'Cimetière',spell:'Magie activée'}[c.zone]||c.zone);
function heartBoard(frame){
 const actions=new Map(frame.options.map(v=>[v.key,v]));
 const card=c=>{const offered=actions.get(c.key),label=offered?.label||stat(c.card);return `<button data-city="soul-pick-${c.key}" class="soul-playing-card ${offered?'offered':''}" aria-pressed="${!!offered?.selected}" title="${esc(c.card.name)} · ${zoneName(c)}"><img src="${esc(c.card.src)}" alt=""><b>${esc(label)}</b><span>${esc(c.card.name)}</span><small>${stat(c.card)}${c.card.atk!==undefined?' · ATK '+c.card.atk:''}</small></button>`;};
 const groups=['hand','extra','spell','grave'];
 const slot=i=>{const c=frame.cards.find(c=>c.zone==='field'&&c.index===i),key='zone-'+i;
  if(c)return card(c);if(actions.has(key))return `<button data-city="soul-pick-${key}" class="soul-zone offered">＋<span>Zone ${i+1}</span></button>`;
  return `<span class="soul-zone empty" aria-label="Zone ${i+1} vide">${i+1}</span>`;};
 const extra=[5,6].some(i=>actions.has('zone-'+i)||frame.cards.some(c=>c.zone==='field'&&c.index===i));
 return `<div class="soul-heart-board" aria-label="Position publique d’entraînement">${extra?`<div class="soul-extra-field" aria-label="Zones Monstre Extra">${[5,6].map(slot).join('')}</div>`:''}<div class="soul-field">${[0,1,2,3,4].map(slot).join('')}</div>${groups.map(zone=>{const cards=frame.cards.filter(c=>c.zone===zone);return cards.length?`<section class="soul-pile"><h3>${zoneName({zone})}</h3><div>${cards.map(card).join('')}</div></section>`:'';}).join('')}</div>`;
}

export function soulCardVisit({show,walk,back=walk,button,layer,has3D=()=>false,challenge,enterKingdom,readCircuit=()=>({history:[]}),window:win=globalThis.window,soundOn=()=>true}){
 let saved=loadSoulCards(win),focus=null,attempt=null,lesson=null,serial=0,stored=true,restoring=false;
 const verified=new Set();
 const ledger=()=>{const value=readCircuit();return Array.isArray(value)?value:value?.history||[];};
 const progress=()=>reconcileSoulCards(saved,ledger());
 function persist(){stored=saveSoulCards(saved,win);return stored;}
 function closeAttempt(){serial++;attempt?.close();attempt=null;lesson=null;}
 function seal(){
  if(!focus)return;
  focus.phase='seal';focus.frame=null;focus.progress=progress();
  const entry=soulEncounter(focus.id),free=focus.progress.rescued.includes(entry.id),result=focus.progress.results[entry.id],ready=verified.has(entry.id);
  show('soul',`<section class="soul-panel soul-seal-panel" data-flat="${!has3D()}"><small>Souvenirs du Royaume · ${focus.progress.rescued.length}/3 amis libérés</small>
   <h2>${entry.title}</h2><div class="soul-narrative-seal ${free?'rescued':''}">${renderDuelistAvatarPortrait(entry.friendId,{label:entry.friendName})}<div><strong>${entry.friendName}</strong><span>${free?'Âme libérée':'Âme scellée par '+entry.villainName}</span><small>Support de récit · Hors Deck</small></div></div>
   <p role="status">${free?'La victoire enregistrée dans le carnet a brisé ce sceau. '+entry.friendName+' est libre.':restoring?'Vérification de la combinaison sauvegardée…':result?.winner==='opponent'?'Le Duel a été perdu. Le sceau tient encore, une revanche reste disponible.':result?.winner==='draw'?'Le Duel s’est terminé sans vainqueur. Le sceau reste à briser.':'Le souvenir attend un véritable Duel de sauvetage.'}</p>
   ${saved.heard.includes(entry.id)?`<blockquote>${entry.call}</blockquote>`:`<nav>${button('soul-listen','Écouter l’appel','primary')}</nav>`}
   <div class="soul-heart-intro"><h3>Âme des cartes</h3><p>Retrouve une combinaison dans une position publique, puis affronte Pegasus. L’entraînement ne modifie pas les cartes du Duel de sauvetage.</p>
    <nav>${button('soul-study',ready?'Rejouer la combinaison':saved.attempts?.[entry.id]?.length?'Reprendre la combinaison':'Jouer la combinaison')}${ready||free?button('soul-duel',free?'Rejouer ce souvenir':result?'Prendre la revanche':'Lancer le Duel de sauvetage','primary'):''}</nav>
    ${!ready&&!free?'<small>Le moteur doit confirmer l’Invocation avant le premier départ.</small>':''}</div>
   <nav class="soul-friends" aria-label="Les trois amis">${soulEncounters.map(s=>`<button data-city="soul-open-${s.id}" aria-pressed="${s.id===entry.id}">${s.friendName}${focus.progress.rescued.includes(s.id)?' · Libre':''}</button>`).join('')}</nav>
   <nav>${button('soul-eye','Œil Millénium · Revoir les captures')}${button('soul-kingdom','Royaume des Duellistes')}</nav>
   <details><summary>Repères de l’histoire</summary><p>${entry.canon}</p><p>Cette aventure facultative évoque le Royaume des Duellistes depuis la ville. Les positions d’entraînement et les Duels TCG sont adaptés pour ce jeu.</p><a href="${entry.source}" target="_blank" rel="noopener noreferrer">Source du personnage et de son histoire</a></details>
   ${!stored?'<p role="alert">Sauvegarde locale indisponible. Le carnet des Duels reste la source des sauvetages.</p>':''}
   <nav>${button('soul-close','Retour à la ville')}</nav></section>`,focus);
 }
 function kingdom(summary='',memory=null){
  closeAttempt();restoring=false;saved=loadSoulCards(win);
  const glove=memory?.kingdom??kingdomRecord({history:ledger()});
  const eligible=kingdomStages.filter(stage=>kingdomEligible(glove,stage));
  const lead=glove.victory?'Roi des Jeux':glove.stars===10?eligible[0].title:'Les étoiles du gant';
  focus={phase:memory?'kingdom-memory':'kingdom',progress:progress(),id:'solomon'};
  show('soul',`<section class="soul-panel" data-flat="${!has3D()}">
   <small>Royaume des Duellistes · ${memory?'Carnet · Duel '+memory.round:'Campagne solo TCG'}</small><h2>${lead}</h2>
   <div class="kingdom-glove"><b>${glove.stars}/10 ★</b>
    <div aria-hidden="true">${Array.from({length:10},(_,i)=>`<span class="${i<glove.stars?'filled':''}">★</span>`).join('')}</div>
    <small>Éliminations · ${glove.eliminations}</small></div>
   ${summary?`<p role="status">${esc(summary)}</p>`:''}
   ${memory?`<nav>${button('archive','Retour aux cérémonies')}</nav>`:`
    ${glove.victory?'<p>Pegasus vaincu. Solomon, Mokuba et Seto ont retrouvé leur liberté.</p>':
     glove.stars===10?`<p>${glove.round===2?'Ton invitation comprend « Glory of the King’s Opposite Hand ». Tu peux défier Pegasus pour libérer les trois âmes.':'Au château, la demi-finale puis la finale se jouent à élimination directe.'}</p>`:
     `<p>${glove.stars?'Mise tes étoiles contre celles d’un adversaire.':'Tu es éliminé. Commence une nouvelle édition avec deux étoiles.'} À dix étoiles, le château s’ouvre. À zéro, tu es éliminé.</p>`}
    <nav class="kingdom-rivals">${eligible.map(stage=>button('soul-rival-'+stage.id,stage.name+' · '+stage.title,'primary')).join('')}</nav>
    <p>Les Duels utilisent les règles TCG du jeu et des Decks adaptés. Tes étoiles de la Cité, tes cartes de localisation et ta collection sont préservées.</p>
    <details><summary>Du récit au jeu</summary>
      <p>Ce parcours reprend le tableau de Yugi. Le chronomètre de 48 heures et les autres qualifiés ne sont pas simulés. Tu peux reprendre le défi contre Pegasus après une défaite.</p>
      <p>Les qualifications réutilisent les Decks de Terrain du jeu. Les listes de Mai et Joey complètent leurs cartes du Royaume avec des cartes jouées à Battle City.</p>
      <a href="https://yugipedia.com/wiki/Duelist_Kingdom" target="_blank" rel="noopener noreferrer">Tournoi et tableau des finales</a>
    </details>
    <nav>${button('soul-eye','Œil Millénium · Captures')}${button('souls','Sauvetages individuels')}${button('loc-map','Battle City · Localisation')}${button('map','Plan')}</nav>`}
   </section>`,focus);
 }
 function eye(index=0){
  closeAttempt();restoring=false;
  const entry=soulEncounters[index],rescues=progress();
  const free=rescues.rescued.includes(entry.id);
  const trained=loadShadow(win).progress.solved.includes('eye');
  focus={phase:'eye',id:entry.id,index,progress:rescues};
  show('soul',`<section class="soul-panel" data-flat="${!has3D()}">
    <small>Œil Millénium · Souvenir ${index+1}/3</small><h2>La capture des âmes</h2>
    <div class="soul-narrative-seal ${free?'rescued':''}">${renderDuelistAvatarPortrait(entry.friendId,{label:entry.friendName})}
     <div><strong>${entry.friendName}</strong><span>${free?'Sceau brisé':'Âme scellée'}</span><small>Récit · Hors Deck</small></div></div>
    <p role="status">${entry.canon}</p>
    <nav>${index>0?button('soul-eye-prev','Précédent'):''}${index<2?button('soul-eye-next','Capture suivante','primary'):button('soul-kingdom','Défier Pegasus au Royaume','primary')}</nav>
    <p>Dans la série, l’Œil permet aussi à Pegasus de lire les pensées. Aucun pouvoir ne révèle de carte cachée dans un Duel TCG.</p>
    <p>${trained?'Épreuve de l’Œil réussie dans le labyrinthe.':'Explore le labyrinthe pour essayer l’épreuve de mémoire de l’Œil.'}</p>
    <nav>${button('shadow','Jeux des Ombres')}${button('soul-open-'+entry.id,'Souvenir de '+entry.friendName)}${button('soul-kingdom','Royaume')}</nav>
    <a href="https://yugipedia.com/wiki/Millennium_Eye" target="_blank" rel="noopener noreferrer">Pouvoirs et chronologie de l’Œil</a>
   </section>`,focus);
 }
 async function verify(id,proof){
  if(!proof?.length)return false;
  const [{workshops},{openWorkshop}]=await Promise.all([import('../content/StarWorkshops.js'),import('../core/native/NativeWorkshop.js')]);
  const entry=soulEncounter(id),exercise=workshops.find(w=>w.id===entry.lessonId);let runtime;
  try{runtime=await openWorkshop(exercise);for(const key of proof)if(!runtime.play(key))return false;const frame=runtime.snapshot();return frame.kind==='won'&&frame.confirmed;}
  catch{return false;}finally{runtime?.close();}
 }
 function enter(id='solomon'){
  const entry=soulEncounter(id)||soulEncounters[0];closeAttempt();saved=loadSoulCards(win);restoring=!!saved.proofs[entry.id]?.length&&!verified.has(entry.id);
  focus={id:entry.id,phase:'seal',progress:progress(),frame:null};seal();
  if(restoring){const token=serial;void verify(entry.id,saved.proofs[entry.id]).then(ok=>{if(token!==serial||focus?.id!==entry.id)return;restoring=false;if(ok)verified.add(entry.id);seal();});}
  return focus;
 }
 function renderStudy(note=''){
  if(!attempt||!focus)return;
  const frame=attempt.snapshot();focus.phase='study';focus.frame=frame;focus.progress=progress();
  const won=frame.kind==='won'&&frame.confirmed,entry=soulEncounter(focus.id),confirmation=frame.options.find(v=>v.key==='ok');
  show('soul',`<section class="soul-panel soul-study-panel" data-phase="${frame.kind}" data-flat="${!has3D()}"><small>Âme des cartes · Position publique · Moteur TCG</small>
    <h2>${won?'La combinaison est prête':lesson.name}</h2><p>${won?lesson.lesson:lesson.prompt}</p>
    <div class="soul-study-status"><p role="status">${esc(note||frame.message)}</p><nav>${frame.kind==='trigger'?button('soul-pick-yes','Activer','primary')+button('soul-pick-no','Passer'):confirmation?`<button data-city="soul-pick-ok" ${confirmation.disabled?'disabled':''}>Confirmer</button>`:''}</nav></div>
    ${heartBoard(frame)}<details><summary>Indice et règles publiques</summary><p>${lesson.hint}</p><p>Cette position préparée utilise seulement les cartes affichées. Les Invocations, coûts et Matériels sont vérifiés par le moteur.</p></details>
    <nav class="soul-study-actions">${won?button('soul-duel','Duel de sauvetage','primary'):button('soul-tip','Indice')+(frame.moves?button('soul-undo','Annuler le dernier choix'):'')}${button('soul-reset','Recommencer')}${button('soul-seal','Retour au sceau')}</nav>
   </section>`,focus);
 }
 function failStudy(){
  const entry=soulEncounter(focus.id);show('soul',`<section class="soul-panel"><h2>Position interrompue</h2><p role="alert">Impossible de charger ou de poursuivre cette position. Le sceau et les résultats de Duel sont conservés.</p><nav>${button('soul-reset','Recommencer la position','primary')}${button('soul-seal','Retour au souvenir de '+entry.friendName)}</nav></section>`,focus);
 }
 async function study(history=null){
  if(!focus)return;
  const id=focus.id,entry=soulEncounter(id);history=history??saved.attempts?.[id]??[];saved=hearSoulCard(saved,id);saved=recordHeartAttempt(saved,id,history)||saved;persist();closeAttempt();restoring=false;focus.phase='loading';
  show('soul',`<section class="soul-panel"><h2>Âme des cartes</h2><p role="status">Préparation de la position publique…</p><nav>${button('soul-seal','Retour au sceau')}</nav></section>`,focus);
  const token=++serial;let runtime;
  try{
   const [{workshops},{openWorkshop}]=await Promise.all([import('../content/StarWorkshops.js'),import('../core/native/NativeWorkshop.js')]);
   if(token!==serial)return;lesson=workshops.find(w=>w.id===entry.lessonId);runtime=await openWorkshop(lesson);
   if(token!==serial){runtime.close();return;}attempt=runtime;
   for(const key of history)if(!attempt.play(key))throw new Error('Choix périmé');
   renderStudy();
  }catch{runtime?.close();if(token===serial)failStudy();}
 }
 function play(key){
  if(!attempt||focus?.phase!=='study')return false;
  try{
   if(!attempt.play(key)){renderStudy('Cette carte ne correspond pas au choix demandé. Consulte l’indice ou les actions disponibles.');return false;}
   const frame=attempt.snapshot();
   if(frame.kind==='won'&&frame.confirmed){
    const proof=recordHeartProof(saved,focus.id,attempt.history());if(proof){saved=proof;persist();verified.add(focus.id);}
    if(soundOn())playSummon(0,['tribute','ritual','fusion'][soulEncounter(focus.id).lessonDeck]);
   }else{saved=recordHeartAttempt(saved,focus.id,attempt.history())||saved;persist();if(soundOn())playClick();}
   renderStudy();return true;
  }catch{failStudy();return false;}
 }
 function depart(){
  const entry=soulEncounter(focus?.id);if(!entry)return false;
  if(!verified.has(entry.id)&&!progress().rescued.includes(entry.id))return false;
  closeAttempt();persist();challenge?.({captiveId:entry.id,key:entry.key,encounter:entry});return true;
 }
 function command(id,view){
  if(typeof id!=='string')return false;
  if(id==='soul-kingdom'){kingdom();return true;}
  if(id==='souls'||id==='soul'){enter();return true;}
  if(id.startsWith('soul-open-')){const entry=soulEncounter(id.slice(10));if(entry)enter(entry.id);return true;}
  if(view!=='soul'||!focus||!id.startsWith('soul-'))return false;
  if(id==='soul-eye'){eye();return true;}
  if(focus.phase==='eye'){
   if(id==='soul-eye-next'&&focus.index<2)eye(focus.index+1);
   if(id==='soul-eye-prev'&&focus.index>0)eye(focus.index-1);
   return true;
  }
  if(focus.phase.startsWith('kingdom')){
   if(focus.phase==='kingdom'&&id.startsWith('soul-rival-'))enterKingdom?.(id.slice(11));
   return true;
  }
  if(id==='soul-close'){closeAttempt();persist();back?.();}
  else if(id==='soul-listen'){saved=hearSoulCard(saved,focus.id);persist();if(soundOn())playHarbourSound('bell');seal();}
  else if(id==='soul-study')void study();
  else if(id==='soul-reset')void study([]);
  else if(id==='soul-seal'){closeAttempt();restoring=false;seal();}
  else if(id==='soul-tip'){if(lesson)renderStudy(lesson.hint);}
  else if(id==='soul-undo'){const history=attempt?.history()||[];if(history.length)void study(history.slice(0,-1));}
  else if(id==='soul-duel')depart();
  else if(id.startsWith('soul-pick-'))play(id.slice(10));
  return true;
 }
 return {enter,kingdom,command,tick(){if(focus)focus.progress=progress();},keypress(key){if(key.toLowerCase()!=='escape'||!focus)return false;if(focus.phase.startsWith('kingdom')){closeAttempt();walk();}else if(focus.phase==='eye'){enter(focus.id);}else if(focus.phase==='study'||focus.phase==='loading'){closeAttempt();restoring=false;seal();}else{closeAttempt();persist();back?.();}return true;},dispose:closeAttempt,get focus(){return focus;}};
}
