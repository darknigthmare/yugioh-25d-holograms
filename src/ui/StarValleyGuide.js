import { aqueduct,valleys,valleyStops,cleared,litSeals,nextLand } from '../content/StarValley.js';
import { lessons,solveLesson } from '../content/StarValleyLab.js';
import { valleyVenues,beaten } from '../content/StarCircuit.js';
import { getContinuousFieldSpellStatModifier } from '../core/ClassicFieldSpellEffects.js';
import { playClick,playHarbourSound,playActivation } from '../audio.js';

const tags=['Les Types','Deux Terrains','Combat'];
const color=v=>'#'+v.hue.toString(16).padStart(6,'0');
export function valleyMap(state,button){
  return `<fieldset id="city-valley"><legend>Vallée des Terrains · ${state.seals.length}/18</legend>
    <p>Résolvez trois épreuves pour allumer un sceau et défier un invité avec le Deck du lieu. Victoires en Duel · ${valleyVenues.filter(v=>beaten(state,v)).length}/6</p>
    <div class="valley-index">${valleys.map((v,i)=>`<button data-city="land-${v.id}" style="--ore:${color(v)}">
      <img src="${v.src}" alt=""><span>${v.title}<b>${cleared(state,v)}/3${beaten(state,valleyVenues[i])?' · ◆':''}</b></span></button>`).join('')}</div>
    <nav>${button('land-aqueduct',aqueduct.title+' · '+litSeals(state).size+'/6','primary')}</nav>
  </fieldset>`;
}

const active=(e,c)=>{
  const mods=[e.field,e.opponentField].filter(Boolean).map(f=>getContinuousFieldSpellStatModifier(c,f));
  const result=key=>Math.max(0,mods.reduce((n,m)=>n+m[key],c[key]));
  return `${result('atk')} / ${c.def===null?'—':result('def')}`;
};
const portrait=(c,kind)=>`<figure><img src="${c.src}" alt=""><figcaption>${kind} · ${c.name}</figcaption></figure>`;
function row(e,side){
  return `<div class="valley-row">${e.slots.map(({card:c,zone,race,side:s,attribute,position},i)=>{
    if(s!==side)return '';
    const tag=e.step===3?'div':'button',key=tag==='button'?`data-city="mark-${i}" aria-pressed="false"`:'';
    return `<${tag} class="valley-card" data-facing="${position}" ${key}>
      <img src="${c.src}" alt="">
      <span><em>${zone}</em><strong>${c.name}</strong>${race} · ${attribute}
        <b data-values="${i}">${c.atk} / ${c.def??'—'}</b>
      </span>
    </${tag}>`;
  }).join('')}</div>`;
}

export function valleyGuide({state,show,travel,button,layer,save,has3D,reduced,face}){
  let current,activeLesson,won=false;
  const selected=new Set();
  function invitation(v){
    const rival=valleyVenues.find(q=>q.valley===v);
    if(!rival||cleared(state,v)!==3)return '';
    return button('challenge-'+rival.index,beaten(state,rival)?'Revanche':'Duel sans mise','primary');
  }
  function menu(v=current){
    if(!v)return;
    face(0);
    current=v;
    activeLesson=null;
    const complete=litSeals(state).size;
    const first=nextLand(state);
    const next=button('land-'+first.id,first===aqueduct?'Rejoindre l’aqueduc':'Poursuivre · '+first.title,'primary');
    const exit=button('walk','Repartir')+button('map','Plan');
    if(v===aqueduct){
      show('valley',`<section class="city-caption"><small>Vallée des Terrains · ${complete}/6 sceaux</small>
        <h2>${v.title}</h2><p>${state.sluice?'Les arches déversent leur eau dans la baie. Retrouvez les jets aux couleurs des six Terrains sur la place du marché.':complete===6?'Les six pierres ont retrouvé leur éclat. Le courant attend un dernier signal pour rejoindre les fontaines de la ville.':
        'Le conduit est à sec. Remportez les trois épreuves de chaque Terrain pour en rallumer la pierre et rétablir le courant.'}</p>
        <nav>${complete===6?button('flow',state.sluice?'Revoir le retour des eaux':'Libérer les eaux','primary'):next}${exit}</nav></section>`,v);
      return;
    }
    const items=v.steps.map((id,i)=>button('test-'+id,(state.seals.includes(id)?'✓ ':i+1+' · ')+tags[i]));
    show('valley',`<section class="city-caption"><small>Vallée · ${cleared(state,v)}/3 épreuves · ${complete}/6 sceaux</small>
      <div class="valley-sign"><img src="${v.src}" alt="Magie de Terrain"><div><h2>${v.title}</h2>
      <p>${v.story}</p></div></div>
      <nav>${invitation(v)}${items.join('')}${cleared(state,v)===3?next:''}${exit}</nav></section>`,v);
  }
  function board(e){
    selected.clear();
    activeLesson=e;
    won=false;
    const fight=e.step===3;
    const fields=[e.replacedField,e.field,e.opponentField].filter(Boolean);
    const opponent=e.opponentField,replaced=e.replacedField;
    show('field-test',`<section class="city-sheet valley-lab" style="--ore:${color(current)}">
      <small>${current.title} · Épreuve ${e.step}/3 · ${e.title}</small><h2>${e.goal}</h2>
      <div class="valley-fields">
        ${replaced?portrait(replaced,'Retiré')+'<span aria-hidden="true">→</span>':''}
        ${portrait(e.field,'Vous')}${opponent?portrait(opponent,'Adversaire'):''}
        <p>${e.setup} Valeurs imprimées en ATK / DEF.</p></div>
      <div class="valley-table ${fight?'valley-fight':''}" role="group" aria-label="Monstres sur le Terrain">
        ${row(e,1)}${row(e,0)}
      </div>
      ${fight?`<div class="valley-choices">${e.choices.map((choice,i)=>`<button data-city="mark-${i}" aria-pressed="false">${choice}</button>`).join('')}</div>`:''}
      <p class="drill-readout" role="status">${fight?'Choisissez une issue, puis validez.':'Touchez les cartes concernées, dans les deux camps.'}</p>
      <div class="drill-actions"><nav>${button('valley-check','Valider','primary')}${button('valley-hint','Indice')}${button('valley-back','Retour')}</nav></div>
      <details class="drill-info"><summary>Consulter les effets des Terrains</summary>
      ${fields.filter((f,i)=>fields.findIndex(c=>c.id===f.id)===i).map(f=>`<p><b>${f.name}</b> · ${f.rulesText||f.desc}</p>`).join('')}
      </details></section>`,current);
    playClick();
  }
  function note(message,success=false){
    const status=layer.querySelector('.drill-readout');
    status.textContent=message;
    status.classList.toggle('correct',success);
  }
  function check(){
    const e=activeLesson;
    if(!solveLesson(e,selected)){
      note(selected.size?'Vérifiez les effets actifs et la position des monstres. Vous pouvez modifier vos choix ou demander un indice.':'Choisissez d’abord une réponse.');
      return;
    }
    won=true;
    if(!state.seals.includes(e.id)){
      state.seals.push(e.id);
      save();
    }
    const sealed=cleared(state,current)===3;
    const total=litSeals(state).size;
    if(sealed)playHarbourSound('bloom');else playActivation('field');
    layer.querySelectorAll('[data-city^="mark-"]').forEach(el=>{el.disabled=true;});
    for(const node of layer.querySelectorAll('[data-values]')){
      node.textContent=active(e,e.slots[Number(node.dataset.values)].card);
    }
    layer.querySelector('.valley-lab').classList.add('valley-cleared');
    layer.querySelector('.valley-fields p').textContent='Après résolution · ATK / DEF sur le Terrain.';
    note((sealed?'Sceau allumé · '+total+'/6. ':'Bonne réponse. ')+e.explanation,true);
    const next=current.steps.find(id=>!state.seals.includes(id));
    const goal=nextLand(state);
    const actions=layer.querySelector('.drill-actions nav');
    actions.innerHTML=(next?button('test-'+next,'Épreuve suivante','primary'):
      button('land-'+goal.id,goal===aqueduct?'Aqueduc · Libérer les eaux':'Continuer · '+goal.title,'primary'))+
      invitation(current)+button('test-'+e.id,'Rejouer')+button('valley-back','Retour');
    actions.querySelector('button').focus({preventScroll:true});
    layer.querySelector('.drill-readout').scrollIntoView({block:'nearest'});
  }
  const chapters=[
    ['Le retour des eaux','Les six pierres s’alignent. Sous les arches, les premières cascades tombent dans la baie.'],
    ['Les écluses','Le courant suit les passerelles du monorail vers les quais de la Cité.'],
    ['Les fontaines du marché','Sur la place, les trois bassins reflètent les couleurs des six Terrains.']
  ];
  let chapter=0;
  function flow(step=0){
    chapter=step;
    const live=!reduced&&has3D();
    show('confluence',`<section class="city-caption"><small>Vallée des Terrains · Six sceaux</small>
      <h2>${chapters[step][0]}</h2><p>${chapters[step][1]}</p>
      <nav>${!live&&step<2?button('flow-next','Suite ›','primary'):''}${button('valley-back','Retour au belvédère')}</nav>
      ${live?'<progress aria-label="Le retour des eaux" value="0" max="12"></progress>':''}</section>`,{step});
    playHarbourSound(step===2?'bloom':'surf');
  }
  function command(id,view){
    if(id==='valley-map'){
      const fields=layer.querySelector('#city-valley');
      fields?.querySelector('button').focus({preventScroll:true});
      fields?.scrollIntoView({block:'start'});
    }else if(id?.startsWith('land-')){
      const place=valleyStops.find(v=>'land-'+v.id===id);
      if(place)travel(place);
    }else if(id==='flow'&&view==='valley'&&current===aqueduct&&litSeals(state).size===6){
      if(!state.sluice){
        state.sluice=true;
        if(state.trail==='valley')delete state.trail;
        save();
      }
      flow();
    }else if(id==='flow-next'&&view==='confluence'&&chapter<2&&(reduced||!has3D())){
      flow(chapter+1);
    }else if(!['valley','field-test','confluence'].includes(view))return false;
    else if(id==='valley-back')menu();
    else if(id?.startsWith('test-')&&current?.steps?.includes(id.slice(5)))board(lessons.find(x=>x.id===id.slice(5)));
    else if(view!=='field-test'||won||!activeLesson)return false;
    else if(id==='valley-check')check();
    else if(id==='valley-hint')note(activeLesson.hint);
    else if(id?.startsWith('mark-')){
      const e=activeLesson,i=Number(id.slice(5)),single=!!e.choices.length;
      const choices=single?e.choices:e.slots;
      if(!choices[i])return false;
      if(!selected.delete(i)){
        if(single)selected.clear();
        selected.add(i);
      }
      for(const el of layer.querySelectorAll('[data-city^="mark-"]')){
        el.setAttribute('aria-pressed',String(selected.has(Number(el.dataset.city.slice(5)))));
      }
      note(single?selected.size?e.choices[i]:'Aucune issue sélectionnée.':selected.size+' / '+choices.length+' · '+e.slots[i].card.name+' · '+e.slots[i].race);
      playClick();
    }else return false;
    return true;
  }
  return {menu,command,tick(t){
    const clock=layer.querySelector('progress');
    if(!clock)return;
    clock.value=t;
    if(t>=12){menu();return;}
    const step=Math.floor(t/4);
    if(step!==chapter){
      chapter=step;
      layer.querySelector('h2').textContent=chapters[step][0];
      layer.querySelector('p').textContent=chapters[step][1];
      playHarbourSound(step===2?'bloom':'surf');
    }
  }};
}
