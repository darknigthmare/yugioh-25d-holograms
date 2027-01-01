import { boardRiding,ridingStep,ridingTelemetry,ridingMachines,ridingLaneLimit } from '../content/StarRiding.js';
import { speedWorldLab } from './SpeedWorldLab.js';

const title='Circuit de Riding Duel';
const inspectionViews=['Avant','Profil droit','Arrière','Trois quarts'];
const recognized=new Set(['v','p',' ','enter','escape','arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','z','q']);
// City saves never own this state. The callback launches the existing
// native Duel and retains its own validation, Deck and resumption logic.
export function ridingVisit({show,walk,button,layer,reduced=false,has3D=()=>true,challenge=()=>{},window:win=globalThis.window}){
  let state,controls={gas:false,brake:false,steer:0},readouts,pressed=new Map(),lifetime,reported=-1;
  const reset=()=>{controls={gas:false,brake:false,steer:0};pressed.clear();};
  const lab=speedWorldLab({show,button,returnTo:()=>open(),window:win});
  function refresh(){
    if(!readouts)return;
    const data=ridingTelemetry(state);
    const value=data.speed+' km/h';if(readouts.speed.textContent!==value)readouts.speed.textContent=value;
    const progress='Tour '+data.lap+' · '+data.progress+' %';if(readouts.lap.textContent!==progress)readouts.lap.textContent=progress;
    if(readouts.dimensions&&state.measurement){
      const m=state.measurement,format=n=>n.toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2})+' m';
      const label='L '+format(m.length)+' · l '+format(m.width)+' · h '+format(m.height);
      if(readouts.dimensions.textContent!==label)readouts.dimensions.textContent=label;
    }
    readouts.pause?.setAttribute('aria-pressed',String(state.paused));
    if(readouts.pause)readouts.pause.textContent=state.paused?'Reprendre':'Pause';
    if(readouts.cruise){readouts.cruise.setAttribute('aria-pressed',String(state.cruise));readouts.cruise.textContent=state.cruise?'Couper le régulateur':'Régulateur';}
  }
  function dispose(){reset();lifetime?.abort();lifetime=null;readouts=null;lab.leave();}
  function enter(){
    dispose();
    let machine;
    try{machine=win?.localStorage?.getItem('ygo_riding_machine_v1');}catch{}
    state=boardRiding(machine);state.paused=Boolean(reduced);reported=-1;
    return open();
  }
  function open(){
    dispose();
    const current=ridingMachines.find(m=>m.id===state.machine);
    const inspection=!!state.inspection;
    if(!has3D()){
      show('riding',`<section class="city-sheet"><small>Yu-Gi-Oh! 5D’s · D-Wheels</small><h2>${title}</h2>
        <p>La conduite nécessite le rendu 3D. Le Duel d’exhibition reste disponible avec les règles TCG et les Decks du Club.</p>
        <p>Speed World et Speed World 2 disposent de modes anime séparés : compteurs et effets sont résolus par le moteur natif. Aucun format anime ne modifie les règles TCG.</p>
        <nav>${button('ride-native-1','Riding · Speed World')}${button('ride-native-2','Riding · Speed World 2','primary')}${button('ride-duel','Exhibition TCG')}${button('ride-speed-lab','Atelier Speed World')}${button('ride-exit','Revenir dans la ville')}</nav></section>`,state);
      return;
    }
    show('riding',`<section class="riding-hud" data-inspection="${inspection}" aria-label="${inspection?'Inspection de la moto':'Conduite sur le circuit'}">
      <header><div><small>${current.series} · Circuit d’entraînement</small><h2>${current.name}</h2>
        <label class="ride-machine-picker"><span>Machine</span><select data-ride-machine aria-label="Choisir une D-Wheel">${[...new Set(ridingMachines.map(m=>m.series))].map(series=>
          `<optgroup label="${series}">${ridingMachines.filter(m=>m.series===series).map(m=>`<option value="${m.id}" ${m.id===state.machine?'selected':''}>${m.name} · ${m.owner}</option>`).join('')}</optgroup>`).join('')}</select></label></div>
        <nav>${button('ride-inspect',inspection?'Retour au circuit':'Examiner la moto')}${button('ride-bike','Changer de D-Wheel')}${button('ride-view',inspection?(state.first?'Afficher le pilote':'Masquer le pilote'):(state.first?'Vue extérieure':'Vue pilote'))}${button('ride-exit','Ville')}</nav></header>
      <footer>
        ${inspection?`<div class="ride-inspection-readout"><strong>${inspectionViews[state.inspectionView||0]}</strong><span data-ride-dimensions>Lecture des mesures…</span>
          <small>Mesures du maillage, sans le pilote. Focale longue, perspective conservée.</small></div>
          <nav class="ride-inspection-actions">${inspectionViews.map((name,i)=>button('ride-angle-'+i,name)).join('')}
            ${button('ride-zoom-in','Rapprocher')}${button('ride-zoom-out','Éloigner')}${button('ride-inspect-reset','Recentrer')}</nav>`:''}
        <div class="ride-instruments"><strong data-ride-speed aria-live="off">0 km/h</strong><span data-ride-lap>Tour 1 · 0 %</span>
          <small>${reduced?'Mouvements réduits · Démarrage en pause':'ZQSD / WASD ou flèches · Espace pour freiner · V pour la vue'}</small></div>
        <div class="ride-pedals" aria-label="Commandes de conduite">
          <button type="button" data-ride-hold="left" aria-label="Braquer à gauche">◀</button>
          <button type="button" data-ride-hold="right" aria-label="Braquer à droite">▶</button>
          <button type="button" data-ride-hold="brake">Freiner</button>
          <button type="button" data-ride-hold="gas">Accélérer</button>
        </div>
        <nav>${button('ride-pause',state.paused?'Reprendre':'Pause')}${button('ride-cruise','Régulateur')}${button('ride-native-2','Riding · Speed World 2','primary')}</nav>
        <details class="ride-rules"><summary>Règles du Duel</summary>
          <p>${ridingMachines.length} machines et variantes officielles sont répertoriées. La conduite est un entraînement libre. Elle ne modifie ni les étoiles ni les cartes de localisation.</p>
          <p>${current.note} ${current.dimensionsEstimated?'Dimensions estimées pour cette reconstitution.':'Dimensions publiées de Yusei Go utilisées comme référence d’échelle.'} La fidélité visuelle reste à valider.</p>
          ${current.visualReference?`<figure class="ride-source-reference"><img loading="lazy" src="${current.visualReference.assetPath}" alt="Ren sauve Sora sur sa première machine, vue du manga"><figcaption>Vue source conservée en entier. Couleurs non documentées ; arrière et dimensions estimés. <a href="${current.visualReference.sourcePage}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">Référence</a></figcaption></figure>`:''}
          <p>L’exhibition emploie les règles TCG. Les deux modes anime utilisent cinq colonnes, les procédures MR1 et 4 000 LP par défaut. Les compteurs commencent au deuxième tour. Les 21 Magies de Vitesse disponibles sont des cartes anime existantes.</p>
          <nav>${button('ride-native-1','Riding · Speed World')}${button('ride-native-2','Riding · Speed World 2')}${button('ride-duel','Exhibition TCG')}${button('ride-speed-lab','Atelier de compteurs Speed World')}</nav>
        </details>
      </footer></section>`,state);
    readouts={speed:layer.querySelector('[data-ride-speed]'),lap:layer.querySelector('[data-ride-lap]'),pause:layer.querySelector('[data-city=ride-pause]'),cruise:layer.querySelector('[data-city=ride-cruise]'),dimensions:layer.querySelector('[data-ride-dimensions]')};
    refresh();
    const Abort=win?.AbortController||globalThis.AbortController;lifetime=new Abort();
    const listen=(target,type,handler,options={})=>target?.addEventListener(type,handler,{...options,signal:lifetime.signal});
    listen(layer,'change',event=>{if(event.target.matches?.('[data-ride-machine]'))choose(event.target.value);});
    const updateControls=()=>{
      const active=new Set(pressed.values());controls.gas=active.has('gas');controls.brake=active.has('brake');controls.steer=Number(active.has('right'))-Number(active.has('left'));
      for(const b of layer.querySelectorAll('[data-ride-hold]'))b.setAttribute('aria-pressed',String(active.has(b.dataset.rideHold)));
    };
    listen(layer,'pointerdown',event=>{
      const target=event.target.closest?.('[data-ride-hold]');if(!target)return;
      event.preventDefault();target.setPointerCapture?.(event.pointerId);pressed.set(event.pointerId,target.dataset.rideHold);updateControls();
    });
    const release=event=>{if(pressed.delete(event.pointerId))updateControls();};
    listen(layer,'pointerup',release);listen(layer,'pointercancel',release);listen(layer,'lostpointercapture',release);
    listen(layer,'keydown',event=>{
      if(event.target.matches?.('[data-ride-machine]')){event.stopPropagation();return;}
      if(event.target.closest?.('[data-city],summary,a')&&[' ','Enter'].includes(event.key)){
        event.stopPropagation();return;
      }
      const target=event.target.closest?.('[data-ride-hold]');if(!target||![' ','Enter'].includes(event.key))return;
      event.preventDefault();event.stopPropagation();pressed.set('keyboard',target.dataset.rideHold);updateControls();
    });
    listen(layer,'keyup',event=>{if([' ','Enter'].includes(event.key)&&pressed.delete('keyboard')){event.preventDefault();event.stopPropagation();updateControls();}});
    listen(win,'blur',()=>{reset();state.paused=true;refresh();});
    listen(win?.document,'visibilitychange',()=>{if(win.document.hidden){reset();state.paused=true;refresh();}});
  }
  function choose(id){
    if(!ridingMachines.some(m=>m.id===id))return false;
    state.machine=id;state.paused=true;state.speed=0;
    delete state.measurement;
    const edge=ridingLaneLimit(id);state.lane=Math.max(-edge,Math.min(edge,state.lane));
    try{win?.localStorage?.setItem('ygo_riding_machine_v1',id);}catch{}
    open();return true;
  }
  function command(id,view){
    if(lab.command(id,view))return true;
    if(id==='ride-enter'){enter();return true;}
    if(!id?.startsWith('ride-')||view!=='riding')return false;
    if(id==='ride-exit'){dispose();walk();}
    else if(id==='ride-duel'){dispose();state.paused=true;challenge();}
    else if(id==='ride-native-1'||id==='ride-native-2'){dispose();state.paused=true;challenge(Number(id.slice(-1)));}
    else if(id==='ride-pause'){state.paused=!state.paused;reset();refresh();}
    else if(id==='ride-cruise'){state.cruise=!state.cruise;state.paused=false;refresh();}
    else if(id==='ride-speed-lab'){dispose();state.paused=true;lab.open(state);}
    else if(id==='ride-view'){state.first=!state.first;open();}
    else if(id==='ride-inspect'){state.inspection=!state.inspection;state.first=false;state.paused=true;open();}
    else if(state.inspection&&/^ride-angle-[0-3]$/.test(id)){state.inspectionView=Number(id.slice(11));open();}
    else if(state.inspection&&id==='ride-inspect-reset'){state.inspectionView=0;state.inspectionZoom=1;open();}
    else if(state.inspection&&(id==='ride-zoom-in'||id==='ride-zoom-out')){
      state.inspectionZoom=Math.max(.65,Math.min(1.4,(state.inspectionZoom??1)+(id==='ride-zoom-in'?-.15:.15)));open();
    }
    else if(id==='ride-bike'){
      const index=ridingMachines.findIndex(m=>m.id===state.machine);choose(ridingMachines[(index+1)%ridingMachines.length].id);
    }else if(id.startsWith('ride-choose-'))choose(id.slice(12));
    return true;
  }
  function tick(focus,dt,keys=new Set()){
    if(focus!==state)return false;
    const moved=ridingStep(state,dt,keys,controls);
    const now=Math.floor(state.elapsed*8);
    if(now!==reported||state.inspection){reported=now;refresh();}
    return moved;
  }
  function keypress(key,view){
    if(lab.active)return lab.keypress(key,view);
    if(view==='riding'&&state?.inspection){
      if(key==='escape')command('ride-inspect',view);
      else if(key==='v')command('ride-view',view);
      else if(['1','2','3','4'].includes(key))command('ride-angle-'+(Number(key)-1),view);
      else if(key==='arrowleft'||key==='arrowright')command('ride-angle-'+(((state.inspectionView||0)+(key==='arrowleft'?3:1))%4),view);
      else if(key==='+'||key==='=')command('ride-zoom-in',view);
      else if(key==='-')command('ride-zoom-out',view);
      else return false;
      return true;
    }
    if(view!=='riding'||!state||!recognized.has(key))return false;
    if(key==='escape')command('ride-exit',view);
    else if(key==='v')command('ride-view',view);
    else if(key==='p')command('ride-pause',view);
    else if(key==='enter')command('ride-duel',view);
    return true;
  }
  function back(view){if(lab.back(view))return true;if(view!=='riding')return false;if(state?.inspection){command('ride-inspect',view);return true;}dispose();walk();return true;}
  return {enter,command,tick,keypress,back,dispose,get state(){return state;}};
}
