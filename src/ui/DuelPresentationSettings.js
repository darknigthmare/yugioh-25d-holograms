import {lifeDisplays,readLifeDisplay,saveLifeDisplay,applyLifeDisplay} from './DuelLifeDisplay.js';
import {readDuelGazer,saveDuelGazer} from '../content/DuelGazer.js';

export function initDuelPresentationSettings(doc,win,{onGazer=()=>{}}={}){
  const select=doc.getElementById('select-life-display');
  const gazer=doc.getElementById('toggle-duel-gazer');
  const preview=doc.getElementById('life-display-preview');
  const status=doc.getElementById('duel-presentation-status');
  if(!select||!gazer)return null;
  select.replaceChildren(...lifeDisplays.map(({id,label})=>{
    const option=doc.createElement('option');option.value=id;option.textContent=label;return option;
  }));
  function refresh(){
    select.value=readLifeDisplay(win);gazer.checked=readDuelGazer(win);
    if(preview)preview.dataset.duelDisplay=select.value;
  }
  select.addEventListener('change',()=>{
    const saved=saveLifeDisplay(win,select.value);
    if(preview)preview.dataset.duelDisplay=select.value;
    if(status)status.textContent=saved?'Affichage enregistré sur cet appareil.':'Affichage appliqué, stockage local indisponible.';
  });
  gazer.addEventListener('change',()=>{
    const saved=saveDuelGazer(win,gazer.checked);
    Promise.resolve(onGazer(gazer.checked)).catch(()=>{
      if(status)status.textContent='Préférence conservée. La vision AR nécessite un affichage 3D disponible.';
    });
    if(status)status.textContent=gazer.checked?'Duel Gazer activé. Les projections utilisent les cartes publiques disponibles.':
      saved?'Duel Gazer désactivé.':'Duel Gazer désactivé, stockage local indisponible.';
  });
  refresh();applyLifeDisplay(doc.querySelector('.app-container'),select.value);
  return {refresh};
}
