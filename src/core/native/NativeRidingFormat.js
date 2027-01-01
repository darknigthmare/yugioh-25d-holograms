import { OcgDuelMode,OcgLocation,OcgPosition,OcgQueryFlags,OcgType } from './vendor/ocgcore/index.js';
import { createNativeDuelRuntime } from './NativeDuelRuntime.js';
import { createNativeCardPresentationTemplate } from './NativeCardCatalogue.js';
import { validateCustomDeck } from '../../ui/DeckBuilderRules.js';

export const NATIVE_RIDING_COUNTER=0x91;
const forbidden=OcgType.XYZ|OcgType.LINK|OcgType.PENDULUM|OcgType.TOKEN;
export function nativeRidingProfile(version=2){
  if(version!==1&&version!==2)throw new RangeError('Riding version must be 1 or 2');
  return Object.freeze({id:'riding-anime-'+version,version,worldCode:version===1?511600373:511600374,
    flags:OcgDuelMode.MODE_MR1&~OcgDuelMode.ONE_FACEUP_FIELD,startingLP:4000,
    label:version===1?'Riding anime · Speed World':'Riding anime · Speed World 2'});
}
export function nativeRidingTemplate(resources,value){
  const code=Number(value?.id??value?.code??value),data=resources.cards.get(code),meta=resources.metadata.get(code);
  if(!data||!meta||(data.type&forbidden)||(!resources.ridingSpeedSpells.has(code)&&!(meta.ot&2)))return null;
  const template=createNativeCardPresentationTemplate(resources,code);
  if(!template)return null;
  return resources.ridingSpeedSpells.has(code)?Object.freeze({...template,nativeDeckEligible:true,printedPasscode:null,simulatorId:code,formatLabel:'Anime · identifiant EDOPro'}):template;
}
/** MR1 pool, three copies and normal section sizes. No claim of a dated banlist. */
export function validateNativeRidingDeck(resources,deck){
  return validateCustomDeck({...deck,sideDeck:deck.sideDeck??[]},'native',{
    native:true,format:'RIDING_ANIME',resolveCard:id=>nativeRidingTemplate(resources,id),
    isSupportedCard:(card,section)=>Boolean(nativeRidingTemplate(resources,card))&&
      (!section||section==='side'||Boolean(card.extra_type)===(section==='extra')),
    getCopyIdentity:card=>{
      const code=Number(card.id),sourceAlias=resources.ridingSourceAliases.get(code);
      return String(sourceAlias||resources.cards.get(code)?.alias||code);
    }
  });
}
export async function createNativeRidingRuntime(options={},profile=nativeRidingProfile(options.ridingVersion??2)){
  const runtime=await createNativeDuelRuntime({...options,flags:profile.flags});
  try{
    for(const controller of [0,1])runtime.addCard({controller,team:controller,code:profile.worldCode,
      location:OcgLocation.SZONE,sequence:5,position:OcgPosition.FACEUP_ATTACK});
    runtime.ridingProfile=profile;return runtime;
  }catch(error){runtime.close();throw error;}
}
export function nativeRidingCounters(runtime){
  if(!runtime?.ridingProfile||runtime.closed)return null;
  return [0,1].map(controller=>{
    const card=runtime.queryCard({controller,location:OcgLocation.SZONE,sequence:5,flags:OcgQueryFlags.CODE|OcgQueryFlags.COUNTERS});
    return Object.freeze({controller,code:card?.code??null,present:card?.code===runtime.ridingProfile.worldCode,count:card?.counters?.[NATIVE_RIDING_COUNTER]??0});
  });
}
