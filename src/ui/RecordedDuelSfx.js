const states=new WeakMap();
export const absorptionSfx=Object.freeze({path:'/audio/sfx/banish-absorption.wav',seconds:3.2,
  provenance:'Original non-musical Sound generation; not an anime recording'});

export function prepareRecordedDuelSfx(context,fetcher=globalThis.fetch){
  if(!context||typeof context.decodeAudioData!=='function'||typeof fetcher!=='function')return Promise.resolve(null);
  let state=states.get(context);
  if(state)return state.loading;
  state={buffer:null};states.set(context,state);
  state.loading=Promise.resolve().then(()=>fetcher(absorptionSfx.path)).then(response=>{
    if(!response.ok)throw new Error('Sound unavailable');
    return response.arrayBuffer();
  }).then(bytes=>context.decodeAudioData(bytes)).then(buffer=>{
    if(context.state!=='closed')state.buffer=buffer;
    return state.buffer;
  }).catch(()=>null);
  return state.loading;
}

export function playRecordedDuelSfx(context,output,cue){
  if(cue?.id!=='banish'||!output)return false;
  const buffer=states.get(context)?.buffer;
  if(!buffer){void prepareRecordedDuelSfx(context);return false;}
  let source,gain;
  try{
    source=context.createBufferSource();gain=context.createGain();
    source.buffer=buffer;gain.gain.value=.45;
    source.connect(gain);gain.connect(output);
    source.onended=()=>{source.disconnect();gain.disconnect();};
    source.start(context.currentTime);
    return true;
  }catch{source?.disconnect();gain?.disconnect();return false;}
}
