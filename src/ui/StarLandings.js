import * as T from 'three';
import { docks,nearestDock } from '../content/StarWalkways.js';
import { beam } from './StarCityPromenades.js';

const sides=[-1,1], brass=0xcb8d47, railing=0x20344c, cream=0xffe7b5;
const districtColors=[0x304767,0x79394a,0x196364];

// All three landings share a waterline. The gangways line up with real
// doorways, so you can also turn around and walk back to the Club.
export function landings({add,addLabel,eco}){
  const box=(...args)=>add('box',...args);
  for(const {x,index,title,hue} of docks){
    const paint=districtColors[index];
    function rail(cx,cz,w,d,n){
      for(const [y,h,shade] of [[.14,.28,railing],[.58,.05,brass],[.93,.085,hue],[1,.09,paint]]){
        box(cx,y,cz,w+.115,h,d+.115,shade,0,shade===hue);
      }
      for(let i=0;i<=n;i++){
        const u=cx+w*(i/n-.5),v=cz+d*(i/n-.5);
        box(u,.01,v,.227,2.4,.227,paint);
        box(u,1.17,v,.307,.14,.307,brass);
        if(!eco)box(u,1.066,v,.24,.082,.24,hue,0,true);
      }
    }
    function lamp(u,v){
      add('column',u,-.28,v,.31,3.54,.31,railing);
      add('column',u,2.46,v,.108,2.55,.108,brass);
      for(const y of [1.32,3.14,3.86])add('column',u,y,v,y<2?.36:.478,.096,y<2?.36:.478,brass);
      add('column',u,3.51,v,.328,.724,.328,hue,0,true);
      for(let j=0;j<4;j++){
        const a=j*Math.PI/2;
        box(u+.334*Math.cos(a),3.51,v+.334*Math.sin(a),.067,.72,.066,railing);
      }
      add('cone',u,4.14,v,.521,.56,.521,paint);
      add('rock',u,4.57,v,.115,.287,.115,cream,0,true);
    }
    box(x,-.62,51.58,20.64,1.11,4.88,railing);
    for(let i=0;i<8;i++){
      const v=49.47+i*.608;
      for(const s of sides)add('tile',x+s*5.12,-.033,v,10.22,.065,.593,i%2?0x945847:0x81514a);
    }
    if(index){
      box(x,-.51,43.18,6.53,.92,12.12,paint);
      for(let j=0;j<14;j++){
        const v=37.6+.856*j;
        add('tile',x,-.035,v,6.43,.068,.836,j%2?0x805047:0x966149);
        if(j%2)box(x,.016,v,.22,.022,.22,cream,Math.PI/4,true);
      }
      for(const s of sides){
        rail(x+s*3.13,43.13,0,12.2,6);
        for(const z of [40.3,46.84])lamp(x+s*3.13,z);
        box(x+s*2.39,.018,43.13,.089,.03,12.2,hue,0,true);
        for(const z of [39.34,43.48,47.73]){
          box(x+s*3.26,-1,z,.5,2.76,.49,railing);
          box(x+s*3.26,.34,z,.57,.17,.57,brass);
        }
      }
    }else{
      for(const s of sides){
        box(s*8.31,-.54,48.26,3.39,.97,2.33,paint);
        for(const z of [47.56,48.21,48.86])add('tile',s*8.31,-.04,z,3.27,.079,.647,0x684d48);
        for(const u of [6.9,9.78])rail(s*u,48.62,0,1.5,1);
      }
      rail(0,49.34,13.55,0,9);
      // The changing displays inside the gallery sit on the other side.
      box(0,3.48,48.31,9.28,3.17,.23,paint);
      for(const y of [1.94,5.06])box(0,y,48.4,9.41,.138,.3,brass);
      addLabel(0,4.05,48.48,6.57,1.14,'CLUB DE DUEL',hue);
      for(let i=0;i<10;i++)add('star',i*.78-3.51,2.86,48.51,.273,.273,.41,hue,0,true);
    }
    for(const s of sides){
      rail(x+s*10,51.61,0,4.4,3);
      rail(x+s*6.58,53.79,6.79,0,4);
      if(index)rail(x+s*6.59,49.31,6.83,0,4);
      lamp(x+s*9.92,53.78);
      box(x+s*3.48,2.09,53.81,.377,6.74,.374,paint);
      for(const y of [.27,1.18,4.09,5.38])box(x+s*3.48,y,53.81,.542,.15,.546,brass);
      beam(add,[x+s*3.48,3.22,53.8],[x+s*2.29,4.4,53.81],.184,brass);
      add('cone',x+s*3.48,5.92,53.81,.5,.97,.5,paint);
      add('rock',x+s*3.48,6.61,53.81,.138,.36,.138,hue,0,true);
      for(let i=0;i<4;i++){
        const u=x+s*(4.7+1.49*i);
        box(u,-.44,54,.43,1.98,.43,paint);
        box(u,.52,54,.55,.13,.55,brass);
        // Rubber fenders sit outside the last plank, inside the berth.
        box(u,-.529,54.245,.329,1.27,.138,0x0d1527);
        if(!eco)for(const y of [-.87,-.57,-.27])box(u,y,54.318,.34,.047,.048,brass);
      }
      const cleat=x+s*2.7;
      box(cleat,.098,53.79,.402,.163,.239,railing);
      box(cleat,.211,53.79,.605,.085,.244,brass);
      // Alternating cork and linen wraps echo the launch's lifebuoy.
      if(!eco){
        const buoy=i=>[x+s*5.31+.416*Math.sin(i*Math.PI/6),.61+.416*Math.cos(i*Math.PI/6),54.031];
        for(let i=0;i<12;i++)beam(add,buoy(i),buoy(i+1),.137,i%3?0xe35237:cream);
      }
      box(x,.06,51.43+s*1.91,5.86,.04,.05,hue,0,true);
    }
    box(x,4.85,53.8,7.44,1.25,.362,brass);
    for(const s of sides){
      addLabel(x,4.85,53.8+s*.195,7.21,1.11,title.toUpperCase(),hue,s<0?Math.PI:0);
      box(x,4.09,53.84+s*.024,6.93,.08,.51,hue,0,true);
    }
    add('coin',x,.04,51.5,1.39,.056,1.39,brass);
    add('coin',x,.084,51.5,1.325,.044,1.325,paint);
    add('star',x,.1,51.5,1.12,1.12,.19,hue,0,true,-Math.PI/2);
  }
  const boundary=new T.Box3();
  return (ray,p)=>{
    if(p.z<29)return;
    const dock=nearestDock(p);
    if(Math.abs(p.x-dock.x)>19)return;
    boundary.min.set(dock.x-3.3,0,52.4);
    boundary.max.set(dock.x+3.3,5.5,54.32);
    return ray.intersectsBox(boundary)?dock:null;
  };
}
