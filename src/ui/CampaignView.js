import {MathUtils} from 'three';

// Both campaigns use the same walking axes. An eye camera at the player's
// feet in XZ avoids tunnelling through the rail on the far side of a bend.
// Keep it level and disable camera bob, including when sprinting.
export function eyeCamera(eye,aim,p,yaw,pitch){
  const level=1.69,down=MathUtils.clamp(pitch,-1.13,1.14);
  const reach=6*Math.cos(down);
  eye.set(p.x,level,p.z);
  aim.set(p.x-Math.sin(yaw)*reach,level-Math.sin(down)*6,p.z-Math.cos(yaw)*reach);
}

export const switchView=key=>`<button type="button" class="view-switch" data-${key}="eyes"
  aria-pressed="false" aria-label="Vue à la première personne" title="Vue à la première personne (V)">
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">
    <path d="M1.5 12Q12 -2 22.5 12Q12 26 1.5 12Z"/><circle cx="12" cy="12" r="3.85"/>
    <path d="M12 2V4M12 20V22"/></svg></button>`;

export function viewControl(root){
  const control=root.querySelector('.view-switch');
  let first=false,tilt=0;
  const setTilt=v=>{tilt=MathUtils.clamp(v,-1.13,1.14);};
  function turn(){
    first=!first;
    tilt=0;
    control.setAttribute('aria-pressed',String(first));
    control.title=(first?'Revenir derrière le duelliste':'Vue à la première personne')+' (V)';
    root.dataset.eyes=String(first);
  }
  root.dataset.eyes='false';
  return {
    get first(){return first;},get pitch(){return tilt;},
    turn,
    drag(start,dy){setTilt(start+dy*.0042);},
    keys(held,dt){
      if(!first)return;
      if(held.has('home'))tilt=0;
      else setTilt(tilt+dt*1.35*(Number(held.has('k'))-Number(held.has('i'))));
    }
  };
}
