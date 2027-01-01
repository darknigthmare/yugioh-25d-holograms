import { speedWorldLessons,speedWorldReferences } from '../content/SpeedWorldMath.js';

const key='ygo_speed_world_lessons_v1';
export function speedWorldLab({show,button,returnTo,window:win=globalThis.window}){
  let active=false,focus,index=0,picked=null;
  let saved=[];try{saved=JSON.parse(win?.localStorage?.getItem(key)||'[]');}catch{}
  const solved=new Set(Array.isArray(saved)?saved.filter(id=>speedWorldLessons.some(q=>q.id===id)):[]);
  function save(){try{win?.localStorage?.setItem(key,JSON.stringify([...solved]));}catch{}}
  function render(){
    const q=speedWorldLessons[index],correct=picked===q.answer;
    show('riding',`<section class="city-sheet speed-world-lab" aria-label="Atelier de compteurs Speed World">
      <header><small>Atelier didactique · ${solved.size}/${speedWorldLessons.length} notions revues</small><h2>Speed World${q.version===2?' 2':''}</h2>
        <p>Exercices de calcul. Cet atelier ne lance aucun Duel et ne crée aucune carte.</p></header>
      <nav aria-label="Exercices">${speedWorldLessons.map((item,i)=>`<button data-city="speed-lesson-${i}" aria-current="${index===i?'step':'false'}" title="${item.title}">${solved.has(item.id)?'✓ ':''}${i+1}</button>`).join('')}</nav>
      <div class="speed-reserves" aria-label="Compteurs de départ"><span>Votre réserve <b>${q.start[0]}</b></span><span>Autre réserve <b>${q.start[1]}</b></span></div>
      <h3>${q.title}</h3><p>${q.prompt}</p>
      <div class="speed-answers">${q.options.map((label,i)=>`<button data-city="speed-answer-${i}" aria-pressed="${picked===i}">${label}</button>`).join('')}</div>
      ${picked!==null?`<div class="speed-feedback" role="status" data-correct="${correct}"><b>${correct?'Calcul correct.':'Essayez un autre résultat.'}</b><p>${q.explanation}</p></div>`:''}
      <footer><nav>${button('speed-return','Retour à la conduite')}${index>0?button('speed-prev','Précédent'):''}${index<speedWorldLessons.length-1?button('speed-next','Suivant',correct?'primary':''):''}</nav>
        <p>Les modes anime natifs disposent d’un catalogue vérifié de 21 Magies de Vitesse. Cet atelier reste un exercice indépendant. La conduite et les exhibitions TCG conservent leurs règles actuelles.</p>
        <small>Sources ${speedWorldReferences.map((url,i)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">Speed World${i?' 2':''}</a>`).join(' · ')}</small></footer>
    </section>`,focus);
  }
  function open(state){active=true;focus=state;focus.paused=true;picked=null;index=0;render();}
  function leave(){active=false;}
  function close(){leave();returnTo();}
  function move(i){index=Math.max(0,Math.min(speedWorldLessons.length-1,i));picked=null;render();}
  function command(id,view){
    if(!active||view!=='riding'||!id?.startsWith('speed-'))return false;
    if(id==='speed-return')close();
    else if(id==='speed-next')move(index+1);
    else if(id==='speed-prev')move(index-1);
    else if(/^speed-lesson-\d+$/.test(id))move(Number(id.slice(13)));
    else if(/^speed-answer-[0-2]$/.test(id)){
      picked=Number(id.slice(13));const q=speedWorldLessons[index];
      if(picked===q.answer){solved.add(q.id);save();}render();
    }
    return true;
  }
  function keypress(key,view){
    if(!active||view!=='riding')return false;
    if(key==='escape')close();
    else if(['1','2','3'].includes(key))command('speed-answer-'+(Number(key)-1),view);
    else if(key==='arrowleft')move(index-1);
    else if(key==='arrowright')move(index+1);
    else return false;
    return true;
  }
  return {open,leave,command,keypress,get active(){return active;},back(view){if(!active||view!=='riding')return false;close();return true;}};
}
