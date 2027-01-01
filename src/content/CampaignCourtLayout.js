import { arenaBounds } from './StarDuelArena.js';

export function courtDimensions(site={},flight=null,island=false){
  if(site.battleCity||site.soul)return {scale:.213,height:.23,ground:.05};
  if(site.shadow)return {scale:.213,height:.18,ground:-.01};
  const indoors=!island&&!flight&&(site.index===3||site.index===4);
  const dome=!island&&!flight&&site.index===7;
  const ground=island?.162:flight?.068:dome?arenaBounds.y:.075;
  const scale=flight?(site.locator?.tower?.48:.193):dome?.174:indoors?.165:.213;
  return {
    scale,
    height:ground+.18,
    ground,end:dome?4.35/scale:14.8,angle:dome?0:undefined
  };
}

export function castCourtDimensions(kind='centre',role=0){
  if(kind==='battle-city'||kind==='soul')return {scale:.213,height:.23,ground:.05};
  if(kind==='shadow')return {scale:.213,height:.18,ground:-.01};
  const island=kind==='coast',tower=kind==='tower',air=kind==='airship';
  return courtDimensions({index:role,locator:tower?{tower:true}:null},tower||air?{}:null,island);
}

