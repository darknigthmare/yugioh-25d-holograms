import { orchard } from './StarOrchard.js';

const tau=Math.PI*2;

// All the promenades use the same local leaf atlas as the arena and the
// eastern valley. Fork the older trees before their first spray of leaves.
export function trees(scene,eco){
  const foliage=orchard(scene,eco);
  function plant(add,x,z,h,bloom,shape='jade'){
    const bark=bloom?0x513a3c:0x49362d;
    const style=bloom?'rose':shape;
    const angle=Math.sin(.7*x+1.79*z)*2.34;
    function limb(u,y,v,px,py,pz,r){
      const dx=px-u,dz=pz-v,dy=py-y;
      add('trunk',(u+px)/2,(y+py)/2,(v+pz)/2,r,Math.hypot(dx,dy,dz)+.048,r,bark,
        Math.atan2(dx,dz),false,Math.atan2(Math.hypot(dx,dz),dy));
    }
    const ax=x+.143*Math.cos(angle),az=z+.086*Math.sin(angle);
    limb(x,-.56,z,ax,h*.364,az,h*.043);
    limb(ax,h*.347,az,x,.8*h,z,h*.026);
    for(let i=0;i<5;i++){
      const a=tau*i/5+angle,r=(.126+.018*Math.sin(i+z))*h;
      const dx=Math.cos(a)*r,dz=Math.sin(a)*r;
      const y=(.492+.066*(i%3))*h;
      limb(ax,h*(.346+.03*i),az,x+dx,y,z+dz,h*.0166);
      if(!eco)limb(x+dx,y,z+dz,x+dx*1.52,y+.101*h,z+dz*1.48,h*.009);
      const color=bloom?[0x9f4065,0xda7898,0xeca5be][i%3]:[0x1e503b,0x38734b,0x54873d][i%3];
      add('rock',x+dx,y+.097*h,z+dz,.099*h,.068*h,.106*h,color,a);
      foliage.crown(x+1.15*dx,y+.1*h,z+1.15*dz,.168*h,.151*h,style);
    }
    foliage.crown(x,h*.79,z,h*.255,h*.204,style);
  }
  return {plant,...foliage};
}
