import { badges,distance,gate,pedestrianRoute } from '../content/StarCircuit.js';
import { inValley } from '../content/StarWalkways.js';
import { valleys,litSeals } from '../content/StarValley.js';
import { posters } from '../content/StarPosters.js';

const degrees=angle=>angle*180/Math.PI;
const color=({hue})=>'#'+hue.toString(16).padStart(6,'0');

// A bearing to the next walkable turn, not a straight line across the bay.
// In camera space east is to the right at yaw 0, and south at yaw -π/2.
export function bearing(origin,path,yaw){
  let metres=0,last=origin,next;
  for(const point of path){
    const len=distance(last,point);
    metres+=len;
    if(!next&&len>.055)next=point;
    last=point;
  }
  if(metres<.55||!next)return {metres,angle:null};
  const angle=Math.atan2(next.x-origin.x,origin.z-next.z)+yaw;
  return {metres,angle:Math.round(degrees(Math.atan2(Math.sin(angle),Math.cos(angle))))};
}

export function markerImage(point){
  if(point.valley)return point.valley.src;
  if(point.kind==='valley')return point.src;
  if(point.opponent||point.kind==='meeting')return posters[point.index]?.icon;
}

const dial=`<svg viewBox="-20 -20 40 40" class="city-bearing" aria-hidden="true">
  <circle r="18" fill="#071729" stroke="#fdcc84" stroke-opacity=".62"/>
  <path d="M0 -18v2M0 16v2M-18 0h2M16 0h2" stroke="#ffdfa1" stroke-width="1.5"/>
  <path d="M-12 -12l1.5 1.5M-12 12l1.5 -1.5M12 12l-1.5 -1.5M12 -12l-1.5 1.5" stroke="#8bd3f4"/>
  <path class="bearing-needle" d="M0 -13L8 9L0 5L-8 9Z" fill="#ffe5ae"/>
  <path class="bearing-here" d="M-8 1l5 5L8 -6" stroke="#92ffdf" stroke-width="3" fill="none"/>
</svg>`;
function ribbon(state,land){
  if(!land){
    const stars=Array.from({length:10},(_,i)=>`<i class="${i<state.stars?'full':''}">★</i>`).join('');
    return `<b>Gant · ${state.stars}/10</b><span aria-hidden="true">${stars}</span><b>Plan · ${state.fragments.length}/6</b>`;
  }
  const stones=badges(state);
  return `<b>Sceaux · ${litSeals(state).size}/6</b><span class="city-stones" aria-hidden="true">${valleys.map((v,i)=>
    `<i style="--ore:${color(v)}" class="${stones[i]?'set':''}"></i>`).join('')}</span><b>Pierres · ${stones.filter(Boolean).length}/6</b>`;
}

export function compass(hud,state){
  const button=hud.querySelector('.city-target'),strip=hud.querySelector('.city-stars');
  button.innerHTML=dial+`<span><small></small><b></b></span><strong></strong><img alt="" hidden>`;
  const needle=button.querySelector('.bearing-needle'), name=button.querySelector('b');
  const label=button.querySelector('small'), metres=button.querySelector('strong'), card=button.querySelector('img');
  let previous,from,route,land,src,guided;
  const set=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
  return {
    reset(){previous=from=land=undefined;},
    point(p,yaw,goal,trail,path){
      if(inValley(p)!==land){
        land=inValley(p);
        strip.innerHTML=ribbon(state,land);
        strip.setAttribute('aria-label','Inspecter le gant. '+[...strip.querySelectorAll('b')].map(b=>b.textContent).join('. '));
      }
      if(goal!==previous){
        const image=markerImage(goal);
        if(src!==image){
          src=image;
          if(image)card.src=image;
          else card.removeAttribute('src');
          card.hidden=!image;
        }
        set(name,goal.title||'Point choisi');
      }
      if(path)route=path;
      else if(guided||goal!==previous||from!==p)route=pedestrianRoute(p,gate(goal),state.champion);
      guided=!!path;
      from=p;
      previous=goal;
      const b=bearing(p,route,yaw);
      const here=b.angle===null;
      const pinned=goal===trail?.place;
      if(here!==(button.dataset.here==='yes'))button.dataset.here=here?'yes':'no';
      if(!here)needle.setAttribute('transform','rotate('+b.angle+')');
      set(metres,Math.round(b.metres)+' m');
      set(label,here?'À proximité':path?'En chemin':pinned?trail.title:goal.opponent?'Prochain Duel':'Destination');
      const tip=path?'Arrêter le trajet':'Rejoindre '+name.textContent;
      if(button.title!==tip)button.title=tip;
      return route;
    }
  };
}
