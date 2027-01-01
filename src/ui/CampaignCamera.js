import { REAL_DUEL_CAMERA_PRESETS } from './RealDuelCameraPresets.js';

// A preference on this device. Saves, imported Decks and replay records
// cannot trigger GPU allocation or choose a camera.
export const cameraKey='ygo_campaign_camera_v1';
const styles=Object.freeze({
  compact:'Compacte',
  arena:'Arène',
  player:'3D · Joueur',
  'diagonal-left':'3D · Diagonale gauche',
  'diagonal-right':'3D · Diagonale droite',
  console:'3D · Console',
  overview:'3D · Vue globale'
});
const valid=id=>typeof id==='string'&&Object.hasOwn(styles,id);
const temporary=new WeakMap();

export function readCampaignCamera(win){
  if(temporary.has(win))return temporary.get(win);
  try{
    const id=win.localStorage.getItem(cameraKey);
    if(valid(id))return id;
  }catch{ /* Unavailable storage leaves manual switching intact. */ }
  return 'compact';
}

export function cameraPanel(win){
  const current=readCampaignCamera(win);
  return `<label class="campaign-camera">
    <span>Vue au début du Duel</span>
    <select name="campaign-camera">${Object.entries(styles).map(([id,title])=>
      `<option value="${id}"${current===id?' selected':''}>${title}</option>`).join('')}</select>
    <small role="status">Pour les deux campagnes, reprises comprises.</small>
  </label>`;
}

export function changeCampaignCamera(node,win){
  if(node?.name!=='campaign-camera'||!valid(node.value))return false;
  const message=node.closest('.campaign-camera')?.querySelector('[role=status]');
  try{
    win.localStorage.setItem(cameraKey,node.value);
    temporary.delete(win);
    if(message)message.textContent='Vue enregistrée pour les deux campagnes.';
  }catch{
    temporary.set(win,node.value);
    if(message)message.textContent='Vue active pour cette session seulement.';
  }
  return true;
}

export function enterCampaignBoard(controller,win){
  if(!controller||controller.getMode()!=='compact')return;
  const id=readCampaignCamera(win);
  if(id==='arena')return controller.setMode(id);
  if(Object.hasOwn(REAL_DUEL_CAMERA_PRESETS,id))return controller.setMode('real',{cameraPreset:id});
}
