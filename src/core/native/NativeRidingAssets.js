import { createNativeCardDataMaps,loadNativeCardResources } from './NativeCardData.js';
import {correctNativeRidingScript,NATIVE_RIDING_CORRECTION_REVISION,NATIVE_RIDING_PANIC_CORRECTION} from './NativeRidingScriptCorrections.js';

export const NATIVE_RIDING_ASSET_HASHES=Object.freeze({
  'cards.json':'b95f52363ee18e03758135f135d17824616d8169645c5873fde57151f79a99b7',
  'scripts.json':'596cfa032ad8ee0f0070dff39eb6db5f1569b87e999c0ba55064886296904d0e'
});
export const NATIVE_RIDING_WORLD_CODES=Object.freeze([511600373,511600374]);
const cache=new WeakMap();
async function sha256(text){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
}
async function json(fetch,url,expected){
  const response=await fetch(url);
  if(!response.ok)throw new Error(`Riding assets unavailable: ${url} (${response.status})`);
  const text=await response.text();
  if(expected){
    const hash=await sha256(text);
    if(hash!==expected)throw new Error(`Riding asset integrity mismatch: ${url}`);
  }
  return JSON.parse(text);
}
/** Pinned existing anime cards. Base TCG maps and source archives stay unchanged. */
export async function loadNativeRidingResources(options={}){
  const base=options.nativeResources??await loadNativeCardResources();
  if(base.ridingManifest)return base;
  const standard=options.fetch===undefined&&options.baseUrl===undefined;
  if(standard&&cache.has(base))return cache.get(base);
  const load=async()=>{
    const fetch=options.fetch??globalThis.fetch,url=(options.baseUrl??'/native/riding').replace(/\/$/,'');
    const [payload,archive,manifest]=await Promise.all([
      json(fetch,url+'/cards.json',NATIVE_RIDING_ASSET_HASHES['cards.json']),
      json(fetch,url+'/scripts.json',NATIVE_RIDING_ASSET_HASHES['scripts.json']),
      json(fetch,url+'/manifest.json')
    ]);
    if(manifest.format!=='project-ignis-riding-v1'||manifest.cards!==23||manifest.scripts!==23)throw new Error('Invalid Riding manifest');
    for(const [name,hash] of Object.entries(NATIVE_RIDING_ASSET_HASHES))if(manifest.files?.[name]?.sha256!==hash)throw new Error('Invalid Riding provenance');
    const extra=createNativeCardDataMaps(payload),cards=new Map(base.cards),metadata=new Map(base.metadata),scripts=new Map(base.scripts);
    const speedSpells=new Set(),sourceAliases=new Map(),normalizations=[];
    for(const [code,data] of extra.cards){
      const meta=extra.metadata.get(code);
      if(!(meta.ot&4)||(!meta.name.startsWith('Speed Spell - ')&&!NATIVE_RIDING_WORLD_CODES.includes(code))||cards.has(code))throw new Error(`Invalid Riding card ${code}`);
      let native={...data,setcodes:[...data.setcodes]};sourceAliases.set(code,data.alias);
      if(meta.name.startsWith('Speed Spell - ')){
        speedSpells.add(code);
        // Upstream anime uses 0x200; Speed World scripts recognize 0x500.
        if(!native.setcodes.includes(0x500)){native.setcodes.push(0x500);normalizations.push({code,kind:'speed-spell-setcode-alias',added:0x500});}
      }else{
        // Nearby game-version aliases make the core load the wrong Lua file.
        if(data.alias!==code-2)throw new Error('Unexpected Speed World source alias');
      }
      // Other game aliases also replace the anime card's set/name identity.
      if(data.alias){native.alias=0;normalizations.push({code,kind:'functional-anime-variant',sourceAlias:data.alias,runtimeAlias:0});}
      const filename='c'+code+'.lua',source=archive.scripts?.[filename];
      if(typeof source!=='string')throw new Error(`Missing Riding script ${filename}`);
      const sourceHash=code===NATIVE_RIDING_PANIC_CORRECTION.code?await sha256(source):null;
      const effective=correctNativeRidingScript(filename,source,sourceHash);
      if(effective!==source)normalizations.push({code,kind:'anime-script-correction',sourceSha256:sourceHash,revision:NATIVE_RIDING_CORRECTION_REVISION});
      cards.set(code,native);metadata.set(code,{...meta,sourceAlias:data.alias,printedPasscode:null,labelledPasscode:null,simulatorId:code,formatLabel:'Anime · identifiant EDOPro',animeRiding:true});scripts.set(filename,effective);
    }
    if(speedSpells.size!==21||extra.cards.size!==23||Object.keys(archive.scripts).length!==23)throw new Error('Incomplete Riding assets');
    return {...base,cards,metadata,scripts,ridingManifest:manifest,ridingSpeedSpells:speedSpells,ridingSourceAliases:sourceAliases,
      ridingNormalizations:Object.freeze(normalizations),ridingAssetRevision:Object.values(NATIVE_RIDING_ASSET_HASHES).join('/')+'/'+NATIVE_RIDING_CORRECTION_REVISION};
  };
  const promise=load();
  if(standard){cache.set(base,promise);promise.catch(()=>cache.delete(base));}
  return promise;
}
