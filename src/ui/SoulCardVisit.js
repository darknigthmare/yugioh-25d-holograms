import {escapeHtml as esc} from '../security.js';
import {renderDuelistAvatarPortrait} from './DuelistAvatarPortrait.js';
import {playClick,playHarbourSound,playSummon} from '../audio.js';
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

export function soulCardVisit({show,walk,back=walk,button,layer,has3D=()=>false,challenge,readCircuit=()=>({history:[]}),window:win=globalThis.window,soundOn=()=>true}){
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
   <details><summary>Repères de l’histoire</summary><p>${entry.canon}</p><p>Cette aventure facultative évoque le Royaume des Duellistes depuis la ville. Les positions d’entraînement et les Duels TCG sont adaptés pour ce jeu.</p><a href="${entry.source}" target="_blank" rel="noopener noreferrer">Source du personnage et de son histoire</a></details>
   ${!stored?'<p role="alert">Sauvegarde locale indisponible. Le carnet des Duels reste la source des sauvetages.</p>':''}
   <nav>${button('soul-close','Retour à la ville')}</nav></section>`,focus);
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
  if(id==='souls'||id==='soul'){enter();return true;}
  if(id.startsWith('soul-open-')){const entry=soulEncounter(id.slice(10));if(entry)enter(entry.id);return true;}
  if(view!=='soul'||!focus||!id.startsWith('soul-'))return false;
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
 return {enter,command,tick(){if(focus)focus.progress=progress();},keypress(key){if(key.toLowerCase()!=='escape'||!focus)return false;if(focus.phase==='study'||focus.phase==='loading'){closeAttempt();restoring=false;seal();}else{closeAttempt();persist();back?.();}return true;},dispose:closeAttempt,get focus(){return focus;}};
}
