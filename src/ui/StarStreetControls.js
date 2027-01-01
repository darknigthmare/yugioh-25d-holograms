import { unlocked,beaten } from '../content/StarCircuit.js';
import { collected } from '../content/StarMeetings.js';

function control(id,title,path){
  return `<button type="button" data-city="${id}" title="${title}" aria-label="${title}">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>
    <span>${title}</span></button>`;
}
export function streetControls(eye){
  const map=control('map','Plan','M2 5l7-2 6 3 7-2v15l-7 2-6-3-7 2ZM9 3v15M15 6v15');
  const log=control('account','Carnet','M6 3h13v18H6zM4 8h4M4 12h4M4 16h4M11 8h5M11 12h4');
  const leave=control('exit','Quitter','M14 4H4v16h10M10 12h12m-5-5 5 5-5 5');
  return map+log+eye+leave;
}

// Use a single label with a stable click target. Stay clear of navigation
// controls on portrait, desktop, and compact landscape screens.
export function pinLayout({width:w,height:h,x,y}){
  const small=w<=680||h<=500;
  const width=small?146:184,height=small?43:48;
  if(!(x>5&&x<w-5&&y>=85&&y<=h-90))return null;
  const fits=(left,top)=>{
    if(left<6||left+width>w-6||top<(small?57:82))return false;
    if(small&&top<106&&(left<Math.min(w-102,246+w*.023+5)||left+width>w-110))return false;
    if(!small&&(left<306+w*.022&&top<183||left+width>w-200&&top<93))return false;
    return top+height<h-90;
  };
  const left=Math.round(x-width*.5),above=Math.round(y-height-6);
  if(fits(left,above))return {left,top:above,side:'top'};
  // On a short screen the objective can sit directly above the speaker.
  // Point at the speaker from the side that still has room.
  const top=Math.max(small?106:82,Math.round(y-height*.35));
  const gap=Math.min(50,Math.round(h*.078));
  for(const sign of x<w/2?[1,-1]:[-1,1]){
    const side=Math.round(x+sign*gap-(sign<0?width:0));
    if(fits(side,top))return {left:side,top,side:sign===1?'right':'left'};
  }
  return null;
}
export function invitationLabel(state,v,close){
  if(v.locator?.double)return {tone:'duel',who:v.opponent.opponentName,
    action:!close?'Rejoindre':unlocked(state,v)?'Miser deux cartes':'Spectacle de l’aquarium'};
  if(v.locator)return {tone:'duel',who:v.opponent.opponentName,
    action:!close?'Rejoindre':'Tournoi de la ville'};
  if(v.kind==='meeting'){
    return {tone:'street',who:v.title,
      action:!close?'Rejoindre':collected(state,v.index)?'Rejouer l’attaque':'Jouer une attaque'};
  }
  const open=unlocked(state,v);
  return {tone:open?'duel':'locked',who:v.opponent.opponentName,
    action:!close?'Rejoindre':!open?'Accès requis':beaten(state,v)?'Revanche':'Préparer le Duel'};
}

export function watchInvitation(hud,state){
  const button=hud.querySelector('.city-invitation');
  const who=button.querySelector('span'),action=button.querySelector('b');
  let current=null,close;
  function hide(){
    if(current)button.hidden=true;
    current=null;
  }
  function update(point){
    const place=point&&pinLayout(point);
    if(!place){hide();return;}
    const {post,gap}=point;
    if(post!==current||close!==(gap<3.15)){
      close=gap<3.15;
      current=post;
      const label=invitationLabel(state,post,close);
      button.dataset.tone=label.tone;
      who.textContent=label.who;
      action.textContent=label.action;
      button.title=label.who+' · '+label.action+' (R)';
      button.hidden=false;
    }
    const transform=`translate(${place.left}px, ${place.top}px)`;
    if(button.dataset.side!==place.side)button.dataset.side=place.side;
    if(button.style.transform!==transform)button.style.transform=transform;
  }
  return {update,hide,get current(){return current;}};
}
