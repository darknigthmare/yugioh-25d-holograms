export const lifeDisplays=Object.freeze([
  ['tcg','TCG'],['dm','Duel Monsters'],['gx','GX'],['5ds',"5D’s"],['zexal','ZEXAL']
].map(([id,label])=>Object.freeze({id,label})));
export const lifeDisplayKey='ygo_duel_life_display_v1';
export function readLifeDisplay(win=globalThis.window){
  try{
    const id=win?.localStorage?.getItem(lifeDisplayKey);
    return lifeDisplays.some(e=>e.id===id)?id:'dm';
  }catch{return 'dm';}
}
export function applyLifeDisplay(app,id=readLifeDisplay()){
  if(app?.dataset)app.dataset.duelDisplay=lifeDisplays.some(e=>e.id===id)?id:'dm';
}
export function saveLifeDisplay(win,id){
  if(!lifeDisplays.some(e=>e.id===id))return false;
  applyLifeDisplay(win?.document?.querySelector('.app-container'),id);
  try{win.localStorage.setItem(lifeDisplayKey,id);return true;}catch{return false;}
}
