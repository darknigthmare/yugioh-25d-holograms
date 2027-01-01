import {playActivation,playHarbourSound,playClick} from '../audio.js';
import {escapeHtml as esc} from '../security.js';
import {millenniumItems,shadowTrials,shadowRoom,shadowSpawn,shadowAction,loadShadow,saveShadow,shadowPath,shadowApproach,moveShadow,shadowWalkable} from '../content/MillenniumTrials.js';

export function shadowVisit({show,walk,button,layer,reduced=false,has3D=()=>false,window:win=globalThis.window,challenge,soundOn=()=>true}){
 let focus=null,panel=null,stored=true,lastRoom=null,saveTime=0,clock=0;
 const $=selector=>layer?.querySelector(selector);
 const near=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)<2.15;
 const current=()=>shadowRoom(focus.p);
 const item=id=>millenniumItems.find(v=>v.id===id);
 function persist(){stored=saveShadow(focus.progress,focus.p,win);return stored;}
 function map(){
  return `<svg viewBox="-29 -64 58 84" role="img" aria-label="Plan des sept chambres"><path d="M0 13V-54M-19 10H19M-19-10H19M-19-30H19" fill="none" stroke="#796c99" stroke-width="2"/>
   ${shadowTrials.map(t=>`<g><rect x="${t.x-7}" y="${t.z-7}" width="14" height="14" rx="1" fill="${focus.progress.solved.includes(t.id)?'#4d573c':'#2c233f'}" stroke="#cfac6b"/><text x="${t.x}" y="${t.z+1.5}" text-anchor="middle" fill="#ffdf94" font-size="4">${t.index+1}</text></g>`).join('')}
   <circle cx="${focus.p.x}" cy="${focus.p.z}" r="1.1" fill="#7ee4ff"/></svg>`;
 }
 function menu(){
  if(panel==='inventory')return `<aside class="shadow-sheet"><header><h2>Les sept Objets Millénium</h2>${button('shadow-close','Revenir')}</header>
   <p>Chaque pouvoir agit dans sa chambre. Les informations révélées appartiennent à cette aventure.</p>
   <div class="shadow-inventory">${millenniumItems.map(v=>`<button data-city="shadow-equip-${v.id}" aria-pressed="${focus.progress.equipped===v.id}" ${!focus.progress.acquired.includes(v.id)?'disabled':''}><b>${v.label}</b><span>${focus.progress.acquired.includes(v.id)?v.power:'À trouver dans sa chambre'}</span><small>${v.description}</small></button>`).join('')}</div></aside>`;
  if(panel==='map')return `<aside class="shadow-sheet shadow-plan"><header><h2>Labyrinthe de l’esprit</h2>${button('shadow-close','Revenir')}</header>${map()}
   <nav>${shadowTrials.map(t=>button('shadow-route-'+t.id,(t.index+1)+' · '+t.title+(focus.progress.solved.includes(t.id)?' · Sceau acquis':''))).join('')}</nav><p>Le point bleu indique ta position. Les trajets guidés passent par les couloirs.</p></aside>`;
  if(panel==='reset')return `<aside class="shadow-sheet"><h2>Recommencer les sept épreuves</h2><p>Cette action efface uniquement la progression locale de cette aventure.</p><nav>${button('shadow-reset-confirm','Recommencer')}${button('shadow-close','Conserver les sceaux','primary')}</nav></aside>`;
  return '';
 }
 function objective(){
  const room=current(),s=focus.progress;
  if(s.won)return 'Les sept sceaux sont réunis. Tu peux reprendre l’exploration ou revenir en ville.';
  if(!room)return 'Rejoins une chambre. Son piédestal contient l’Objet Millénium nécessaire.';
  if(s.solved.includes(room.id))return 'Ce sceau est acquis. Les autres chambres restent accessibles.';
  if(room.id==='puzzle'&&s.solved.length<6)return 'Réunis les six autres sceaux pour ouvrir l’épreuve du Puzzle ('+s.solved.length+'/6).';
  if(!s.acquired.includes(room.id))return 'Approche du piédestal pour prendre '+item(room.id).label+'.';
  if(s.equipped!==room.id)return 'Équipe '+item(room.id).label+' pour employer son pouvoir.';
  if(!s.hints[room.id])return 'Utilise le pouvoir de '+item(room.id).label+' pour lire la prochaine trace.';
  return room.hints[s.steps[room.id]||0];
 }
 function render(inPlace=false){
  const s=focus.progress,room=current(),available=room&&s.acquired.includes(room.id)&&s.equipped===room.id&&!s.solved.includes(room.id)&&(room.id!=='puzzle'||s.solved.length>=6);
  const content=`<section class="shadow-hud ${panel?'shadow-menu-open':''}"><header><div><small>Jeux des Ombres · ${s.solved.length}/7 sceaux · Concentration ${'◆'.repeat(s.focus)}${'◇'.repeat(3-s.focus)}</small><h2 data-shadow-place>${room?.title||'Le vestibule'}</h2></div>
   <nav>${button('shadow-inventory','Reliques')}${button('shadow-map','Plan')}${button('shadow-exit','Ville')}</nav></header>
   ${!has3D()?`<div class="shadow-flat"><h3>Parcourir les chambres</h3>${map()}<nav>${shadowTrials.map(t=>button('shadow-route-'+t.id,(t.index+1)+' · '+t.title)).join('')}</nav></div>`:''}
   ${menu()}<footer><p data-shadow-objective>${objective()}</p><div class="shadow-message" role="status">${esc(s.last)}</div>
    <div class="shadow-actions">${has3D()?'<div class="sea-stick shadow-stick" aria-hidden="true"><i></i></div>':''}
     <div><small class="shadow-keys">ZQSD / WASD · E Interagir · F Pouvoir · V Vue · M Plan</small><span data-shadow-distance></span>
      <nav>${button('shadow-interact','Interagir','primary')}${available?button('shadow-power',item(room.id).power):''}${has3D()?button('shadow-view',focus.p.first?'Vue extérieure':'Vue subjective'):''}${has3D()&&focus.p.first?button('shadow-turn-left','↶')+button('shadow-turn-right','↷'):''}</nav></div></div>
    ${room&&!s.solved.includes(room.id)&&s.acquired.includes(room.id)?`<div class="shadow-choices" role="group" aria-label="Réponses de la chambre">${room.choices.map((label,i)=>`<button data-city="shadow-choice-${i}" ${!available||!s.hints[room.id]?'disabled':''}>${i+1} · ${label}</button>`).join('')}</div>`:''}
    ${s.won?`<nav>${button('shadow-portal','Franchir le passage')}${challenge?button('shadow-duel','Duel TCG dans les Ombres'):''}${button('shadow-reset','Recommencer les épreuves')}</nav>`:''}
    ${!stored?'<small role="status">Sauvegarde indisponible sur cet appareil. La session reste jouable.</small>':''}
   </footer></section>`;
  const hud=inPlace&&layer?.querySelector('.shadow-hud');
  if(hud&&layer.ownerDocument){
   // Crossing a room updates its signs without releasing held movement or
   // replacing the joystick that owns the current pointer capture.
   const template=layer.ownerDocument.createElement('template');template.innerHTML=content;
   const next=template.content.querySelector('.shadow-hud');
   for(const selector of ['[data-shadow-place]','[data-shadow-objective]','.shadow-message']){
    const present=hud.querySelector(selector),replacement=next.querySelector(selector);if(present&&replacement)present.textContent=replacement.textContent;
   }
   const controls=hud.querySelector('.shadow-actions>div:last-child'),freshControls=next.querySelector('.shadow-actions>div:last-child');
   if(controls&&freshControls)controls.replaceWith(freshControls);
   const choices=hud.querySelector('.shadow-choices'),freshChoices=next.querySelector('.shadow-choices');
   if(choices&&freshChoices)choices.replaceWith(freshChoices);
   else if(choices)choices.remove();
   else if(freshChoices)hud.querySelector('footer').append(freshChoices);
  }else show('shadow',content,focus);
  lastRoom=room?.id||null;
 }
 function enter(){
  const saved=loadShadow(win);focus={...saved,moving:false,elapsed:0};panel=null;saveTime=0;clock=0;render();return focus;
 }
 function commit(next){
  if(!next)return false;
  if(soundOn()){if(next.failures>focus.progress.failures)playHarbourSound('wind');else if(next.solved.length>focus.progress.solved.length)playHarbourSound('bell');else playClick();}
  if(next.failures>focus.progress.failures){Object.assign(focus.p,shadowSpawn,{aim:null,pending:null});}
  focus.progress=next;persist();render();return true;
 }
 function apply(type,id,index){return commit(shadowAction(focus.progress,{type,id,index}));}
 function route(point,pending=null){
  panel=null;
  if(pending||shadowTrials.some(t=>t.altar===point)){point=shadowApproach(focus.p,point,focus.progress);if(!point)return false;}
  if(!has3D()){
   if(!shadowWalkable(point.x,point.z,focus.progress)){focus.progress.last='Le passage est fermé. Le pouvoir de la Clé ouvre la porte.';render();return false;}
   Object.assign(focus.p,{x:point.x,z:point.z,aim:null,pending:null});persist();render();if(pending)perform(pending);return true;
  }
  const path=shadowPath(focus.p,point,focus.progress);
  if(!path){focus.progress.last='Le passage est fermé. Utilise le pouvoir de la chambre pour l’ouvrir.';render();return false;}
  focus.p.aim=path;focus.p.pending=pending;panel=null;render();return true;
 }
 function perform(target){
  if(target.exit){if(focus.progress.won&&near(focus.p,{x:0,z:-59.4})){persist();walk();return true;}return false;}
  const trial=shadowTrials.find(t=>t.id===target.trial);if(!trial)return false;
  const s=focus.progress;
  if(target.choice!==undefined){
   if(!near(focus.p,trial.nodes[target.choice]))return false;
   if(!s.hints[trial.id]){s.last='Utilise d’abord le pouvoir de '+item(trial.id).label+'.';render();return false;}
   return apply('choose',trial.id,target.choice);
  }
  if(!near(focus.p,trial.altar))return false;
  if(!s.acquired.includes(trial.id))return apply('claim',trial.id);
  if(s.equipped!==trial.id)return apply('equip',trial.id);
  if(s.solved.includes(trial.id)){s.last='Le sceau de cette chambre est déjà acquis.';render();return true;}
  return power();
 }
 function interact(){
  let nearest=null,distance=2.15;
  for(const trial of shadowTrials){
   const altar=Math.hypot(focus.p.x-trial.altar.x,focus.p.z-trial.altar.z);
   if(altar<distance){nearest={trial:trial.id};distance=altar;}
   for(const node of trial.nodes){const value=Math.hypot(focus.p.x-node.x,focus.p.z-node.z);if(value<distance){nearest={trial:trial.id,choice:node.choice};distance=value;}}
  }
  if(nearest)return perform(nearest);
  focus.progress.last='Rejoins un piédestal ou une trace lumineuse pour interagir.';render();return false;
 }
 function power(){
  const room=current();if(!room)return false;
  const result=apply('power',room.id);
  if(result&&soundOn())playActivation('ritual');
  if(!result){focus.progress.last=objective();render();}return result;
 }
 function command(id,view){
  if(id==='shadow'||id==='shadow-enter'){enter();return true;}
  if(view!=='shadow'||!focus||typeof id!=='string'||!id.startsWith('shadow-'))return false;
  if(id==='shadow-exit'){persist();walk();}
  else if(id==='shadow-inventory'){panel='inventory';render();}
  else if(id==='shadow-map'){panel='map';render();}
  else if(id==='shadow-close'){panel=null;render();}
  else if(id==='shadow-reset'){panel='reset';render();}
  else if(id==='shadow-reset-confirm'){focus=loadShadow({});panel=null;persist();render();}
  else if(id==='shadow-view'){focus.p.first=!focus.p.first;render();}
  else if(id==='shadow-turn-left'||id==='shadow-turn-right'){focus.p.yaw+=(id.endsWith('left')?-1:1)*Math.PI/4;}
  else if(id==='shadow-interact')interact();
  else if(id==='shadow-power')power();
  else if(id==='shadow-portal'&&focus.progress.won)route({x:0,z:-59.4},{exit:true});
  else if(id==='shadow-duel'&&focus.progress.won)challenge?.({id:'shadow-final',origin:'shadow',title:'Duel dans les Ombres'});
  else if(id.startsWith('shadow-equip-'))apply('equip',id.slice(13));
  else if(id.startsWith('shadow-route-')){const t=shadowTrials.find(t=>t.id===id.slice(13));if(t)route(t.altar);}
  else if(id.startsWith('shadow-choice-')){
   const index=Number(id.slice(14)),room=current();if(room&&Number.isInteger(index)&&index>=0&&index<3){const target={trial:room.id,choice:index};if(near(focus.p,room.nodes[index]))perform(target);else route(room.nodes[index],target);}
  }
  return true;
 }
 function tick(candidate,dt,keys=new Set(),stick=null){
  if(!focus||candidate!==focus)return false;
  if(panel){focus.moving=false;return false;}
  const manual=keys.size||stick?.x||stick?.z;if(manual)focus.p.pending=null;
  const moved=moveShadow(focus.p,dt,keys,stick,focus.progress);focus.moving=moved;clock+=dt;focus.elapsed=clock;
  if(!focus.p.aim&&focus.p.pending){const pending=focus.p.pending;focus.p.pending=null;perform(pending);}
  if((current()?.id||null)!==lastRoom)render(true);
  const distance=$('[data-shadow-distance]');
  if(distance&&focus.p.aim?.length){const goal=focus.p.aim.at(-1);distance.textContent='Trajet guidé · '+Math.round(Math.hypot(goal.x-focus.p.x,goal.z-focus.p.z))+' m';}
  else if(distance)distance.textContent='';
  if(moved&&(saveTime+=dt)>1.5){persist();saveTime=0;}
  return moved;
 }
 function keypress(key){
  if(!focus)return false;
  const k=key.toLowerCase();
  if(k==='escape'){if(panel){panel=null;render();}else{persist();walk();}return true;}
  if(panel)return false;
  if(['j','l','i','k'].includes(k)){if(k==='j'||k==='l')focus.p.yaw+=(k==='j'?-1:1)*Math.PI/12;else focus.p.pitch=Math.max(-.7,Math.min(.7,(focus.p.pitch||0)+(k==='i'?.1:-.1)));return true;}
  if(k==='e'){interact();return true;}
  if(k==='f'){power();return true;}
  if(k==='m'){panel='map';render();return true;}
  if(k==='v'){focus.p.first=!focus.p.first;render();return true;}
  if(['1','2','3'].includes(k)){command('shadow-choice-'+(Number(k)-1),'shadow');return true;}
  return false;
 }
 function pickTarget(hit){
  if(!focus||!hit?.shadow||panel)return false;
  if(hit.exit)return focus.progress.won?route({x:0,z:-59.4},{exit:true}):false;
  if(hit.point)return route(hit.point);
  const trial=shadowTrials.find(t=>t.id===hit.trial);if(!trial)return false;
  const target=hit.choice!==undefined?trial.nodes[hit.choice]:trial.altar;
  if(!target)return false;
  if(near(focus.p,target))return perform(hit);
  return route(target,hit);
 }
 return {enter,command,tick,keypress,pickTarget,change:()=>false,get focus(){return focus;}};
}
