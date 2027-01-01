import { duelEquipment,readDuelEquipment,saveDuelEquipment } from '../content/DuelEquipment.js';
import { lifeDisplays,readLifeDisplay,saveLifeDisplay } from './DuelLifeDisplay.js';

export function equipmentVisit({show,walk,button,has3D,apply,window:win=globalThis.window}){
  let angle=0,opened=true,selected=readDuelEquipment(win);
  function enter(message=''){
    const item=duelEquipment.find(e=>e.id===selected)||duelEquipment[0];
    const focus={equipment:item.id,angle,opened};
    apply?.(item.id);
    show('equipment',`<section class="city-sheet equipment-sheet"><small>Équipements de Duel</small>
      <h2>${item.label}</h2><p>${item.series}</p>
      <div class="equipment-options" role="group" aria-label="Équipement porté">${duelEquipment.map(e=>
        `<button data-city="equipment-use-${e.id}" aria-pressed="${item.id===e.id}">${e.label}<small>${e.series}</small></button>`).join('')}</div>
      <p class="equipment-description">${item.description}</p>
      <label class="equipment-life">Compteur de points de vie<select name="equipment-life">${lifeDisplays.map(e=>
        `<option value="${e.id}" ${readLifeDisplay(win)===e.id?'selected':''}>${e.label}</option>`).join('')}</select></label>
      <small>L’affichage suit les points de vie de la partie. Les règles restent celles du mode choisi.</small>
      ${has3D()?`<nav aria-label="Vue de l’équipement">${button('equipment-left','Tourner à gauche')}${button('equipment-right','Tourner à droite')}
      ${item.foldable===false?'':`<button data-city="equipment-fold" aria-pressed="${opened}">${opened?'Replier':'Déployer'}</button>`}</nav>`:
      '<p>La sélection sera portée lorsque l’affichage 3D sera disponible.</p>'}
      <p role="status">${message||'Choix conservé sur cet appareil. Le gant affiche les étoiles réellement gagnées.'}</p>
      <nav>${button('walk','Retour en ville','primary')}${button('map','Plan')}</nav>
      <details><summary>Référence de l’équipement</summary><p><a href="${item.reference}" target="_blank" rel="noopener noreferrer">${item.label} · Documentation de référence</a></p>
      <p>Les modèles sont reconstruits en 3D. Leur fidélité visuelle reste à comparer aux plans de la série.</p></details>
    </section>`,focus);
  }
  return {enter,
    change(target){if(target?.name!=='equipment-life')return false;saveLifeDisplay(win,target.value);return true;},
    command(id,view){
      if(id==='equipment'){angle=0;opened=true;enter();return true;}
      if(view!=='equipment')return false;
      if(id?.startsWith('equipment-use-')){
        const next=id.slice(14);
        if(duelEquipment.some(e=>e.id===next)){
          selected=next;
          const saved=saveDuelEquipment(win,next);
          enter(saved===false?'Ce navigateur ne permet pas de conserver le choix.':'Équipement sélectionné.');
        }
        return true;
      }
      if(id==='equipment-left'||id==='equipment-right'){angle+=(id.endsWith('left')?-1:1)*Math.PI/8;enter();return true;}
      if(id==='equipment-fold'){opened=!opened;enter();return true;}
      return false;
    },
    keypress(key){
      if(key!=='arrowleft'&&key!=='arrowright')return false;
      this.command(key==='arrowleft'?'equipment-left':'equipment-right','equipment');return true;
    }
  };
}
