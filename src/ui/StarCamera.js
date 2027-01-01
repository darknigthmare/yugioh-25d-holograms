import * as T from 'three';
import { valleyStops } from '../content/StarValley.js';
import { forecasts } from './StarRain.js';
import { cycleTime } from './CampaignCycle.js';
import { optics } from './CampaignLens.js';
import { aquariumCamera } from './StarAquariumLens.js';

export const lighting=[['story','Tournoi'],['day','Jour'],['sunset','Crépuscule'],['night','Minuit']];
export const viewpoints=[
  ['here','Ici'],
  ['eyes','À hauteur des yeux'],
  ['square','Parvis'],
  ['harbour','Port des lanternes'],
  ['garden','Jardins de verre'],
  ['clock','Place de l’Horloge'],
  ['aquarium','Spectacle de l’aquarium'],
  ['lagoon','Bassin tropical'],
  ['west','Cour des origines'],
  ['east','Cour de l’Extra Deck'],
  ['gallery','Club de Duel'],
  ['walkway','Passerelle'],
  ['train','Monorail'],
  ['office','Siège du tournoi'],
  ['bay','Vue aérienne'],
  ['flight','Dirigeable du tournoi'],
  ['tower','Tour de Duel'],
  ['overpass','Viaduc des championnats'],
  ...valleyStops.map(v=>['field-'+v.id,v.title])
];

export function timeOfDay(state,light='story'){
  if(light==='day')return 0;
  if(light==='sunset')return .49;
  if(light==='night')return 1;
  const count=Array.isArray(state.fragments)?state.fragments.length:state.fragments;
  return state.dawn?.26:state.champion?1:state.semi?.82:.14+.078*count;
}

// A saved viewpoint is purely photographic. It never relocates the player,
// visits a site or reveals an arena that requires the tournament title.
export function cameraView(name,eye,aim,portrait,aspect=portrait?.46:1.777) {
  function shot(x,y,z,look,alt,depth){
    eye.set(x,y,z);aim.set(look,alt,depth);
    return true;
  }
  const site=valleyStops.find(v=>'field-'+v.id===name);
  if(site){
    if(!site.steps)return shot(-.96,6.93,portrait?-69.4:-80.9,0,4.78,-94);
    return shot(site.x+2.42,portrait?5.25:4.29,portrait?-52.78:-56.24,site.x,4.43,-73.8);
  }
  switch(name){
    case 'aquarium':case 'lagoon':
      aquariumCamera(eye,aim,portrait,name==='lagoon'?0:3.3,{panel:name==='lagoon'?2:1},aspect);
      return true;
    case 'square':return shot(-2.7,3.8,14,0,portrait?4.7:3.64,-6);
    case 'harbour':return shot(-117.9,3.32,15.8,-123.35,3.58,-10);
    case 'garden':return shot(125.4,2.7,16.3,129.44,2.8,-6.8);
    case 'clock':return shot(portrait?92.74:94.11,portrait?2.16:2.41,portrait?50.83:47.92,87,portrait?5.27:4.54,36);
    case 'west':case 'east':{
      const s=name==='west'?-1:1;
      return shot(s*34.54,3.5,portrait?38:34.21,s*33,3.13,22);
    }
    case 'gallery':return shot(-.03,3.5,22.64,1.08,3.63,41.26);
    case 'walkway':return shot(47.24,2.16,11.8,21,3.95,10.48);
    case 'train':return shot(42.4,12.76,-4.43,18.1,7.32,-15.86);
    case 'office':{
      if(portrait)shot(45.671,24.62,26.7,32.59,32.08,-25.46);
      else shot(40.778,26.367,-2.678,33.925,21.078,-20.47);
      // Keep the nearest wing and the terrace in frame on square tablets.
      const span=portrait?.42:1.11;
      if(aspect>0&&aspect<span)eye.lerp(aim,1-span/aspect);
      return true;
    }
    case 'overpass':return shot(55.57,portrait?10.16:8.87,-31.13,39.12,8.49,-21.6);
    case 'tower':return shot(portrait?44:42,portrait?35:51,portrait?-148:-146,51,43,-258);
    case 'bay':return shot(58.1,portrait?49.6:32.7,49.05,1.8,3.56,6.42);
    default:return false;
  }
}

export function photoTools(button,prefs){
  const times=prefs.minute==null?lighting:[['visit','Ici · '+cycleTime(prefs.minute)],...lighting];
  const sky=prefs.weather==='cycle'?{cycle:'Ici · variable',...forecasts}:forecasts;
  const options=(list,id)=>list.map(([key,title])=>
    `<option value="${key}" ${key===id?'selected':''}>${title}</option>`).join('');
  return `<div class="city-focus" ${prefs.optic==='portrait'?'':'hidden'}>
      <span>Toucher pour faire le point · Flèches pour ajuster</span><i></i>
    </div><div class="city-camera">
    <label>Point de vue<select name="city-shot">${options(viewpoints,prefs.shot)}</select></label>
    <label>Éclairage<select name="city-time">${options(times,prefs.light)}</select></label>
    <label>Météo<select name="city-weather">${options(Object.entries(sky),prefs.weather)}</select></label>
    <label>Rendu<select name="city-optic">${options(Object.entries(optics),prefs.optic)}</select></label>
    <label>Focale<input name="city-focal" type="range" min="0.76" max="1.85" step="0.01" value="${prefs.focal}"></label>
    <label>Joueur<input name="city-avatar" type="checkbox" ${prefs.avatar?'checked':''} ${prefs.shot==='here'?'':'disabled'}></label>
    <nav>${button('photo-freeze',prefs.frozen?'Animer':'Figer')}${button('photo-save','Photo PNG','primary')}${button('walk','Fermer')}</nav>
  </div>`;
}

export function movePhoto(camera,yaw,pitch,aspect,focal,first=false){
  camera.rotateY(-yaw);
  camera.rotateX(pitch);
  const fov=first?aspect<.85?75:69:aspect<.84?65:57;
  camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(fov/2))/focal));
  camera.updateProjectionMatrix();
}
