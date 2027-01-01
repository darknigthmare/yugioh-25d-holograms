export const duelGazerKey='ygo_duel_gazer_v1';
export const duelGazerEvent='duel-gazer-changed';
export function readDuelGazer(win=globalThis.window){
  try{return win?.localStorage?.getItem(duelGazerKey)==='on';}catch{return false;}
}
export function saveDuelGazer(win,enabled){
  if(typeof enabled!=='boolean')return false;
  let saved=false;
  try{win.localStorage.setItem(duelGazerKey,enabled?'on':'off');saved=true;}catch{}
  if(win?.dispatchEvent&&win?.CustomEvent)win.dispatchEvent(new win.CustomEvent(duelGazerEvent,{detail:{enabled}}));
  return saved;
}
