export const NATIVE_RIDING_CORRECTION_REVISION='native-riding-panic7-v1';
export const NATIVE_RIDING_PANIC_CORRECTION=Object.freeze({
  code:100100525,filename:'c100100525.lua',
  sourceSha256:'9def90e51ffde4aee0b29aa4e59048786024542f7fa5a2e2300f9d80d4ab7530',
  before:'return Duel.GetCounter(tp,1,0,0x91)>=3',
  after:'return Duel.GetCounter(tp,1,0,0x91)>=7',
  references:Object.freeze([
    'https://w.atwiki.jp/lucs/pages/1010.html',
    'https://yugipedia.com/index.php?title=Speed_Spell_-_Synchro_Panic&oldid=5667238'
  ])
});
/** Correct the anime's printed seven-counter condition; retain the raw archive. */
export function correctNativeRidingScript(filename,source,sourceSha256){
  const c=NATIVE_RIDING_PANIC_CORRECTION;
  if(filename!==c.filename)return source;
  if(sourceSha256!==c.sourceSha256||source.split(c.before).length!==2)throw new Error('Unrecognized Synchro Panic source; review the correction');
  return source.replace(c.before,c.after);
}
