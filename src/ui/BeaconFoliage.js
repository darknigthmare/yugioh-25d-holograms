import { botanicalAtlas } from './StarOrchard.js';
import { bough,evergreen,leafSpray,leafyVolume } from './BeaconBranches.js';
import { canopy,twigSurface,windfall } from './BeaconLeaves.js';

export { leafSpray } from './BeaconBranches.js';

const tau=Math.PI*2;

// All trees, from the little ones in the nursery to the one holding the
// garden lamps, enter the same four instanced batches. Fine shoots have
// a shorter viewing distance than the branch they cover.
export function islandGarden(scene,sky,eco,reduced,put){
  const wood=canopy(sky,eco,reduced,true);
  const atlas=botanicalAtlas(scene,eco);
  const leaves=canopy(sky,eco,reduced,false,atlas);
  const twigs=twigSurface(atlas,sky,eco,reduced);
  const trunk=bough(eco),cloud=leafyVolume(eco),needles=evergreen(eco);
  const spray=leafSpray();
  const trees=[];
  const twig=(c,x,y,z,w,h,d,az=0,tilt=0,roll=0)=>put(spray,c,x,y,z,w,h,d,az,tilt,roll,twigs);

  function limb(c,x,y,z,u,v,q,w){
    const dx=u-x,dy=v-y,dz=q-z;
    put(trunk,c,(x+u)*.5,(y+v)*.5,(z+q)*.5,w,Math.hypot(dx,dy,dz)+w*1.28,w,
      Math.atan2(dx,dz),Math.atan2(Math.hypot(dx,dz),dy),0,wood);
  }

  function pine(c,x,y,z,w,h,d,a){
    // Each whorl has a different azimuth. Its hanging tips still fit
    // inside the original planting bed even at the edge of the pier.
    const az=a+Math.sin(x*.77+z*2.319+y*1.841)*1.116;
    put(needles,c,x,y,z,w,h,d,az,0,0,leaves);
    const count=eco?2:3;
    for(let i=0;i<count;i++){
      const angle=az+i*tau/count;
      twig(c,x+.49*w*Math.sin(angle),y-.112*h,z+.49*d*Math.cos(angle),
        .88*w,.836*h,.898*d,angle,2.104,.219);
    }
  }

  // The wide, illuminated oak gets more overlapping levels around the
  // underside, visible from the path below the lanterns and the pontoon.
  function oak(c,x,y,z,w,h,d,az){
    put(cloud,c,x,y,z,w*.88,h*.791,d*.882,az,0,0,leaves);
    const count=eco?8:13;
    const sunlit=h<2;
    if(!sunlit)trees.push({x,y,z,r:w,palette:[c,0x92be68]});
    for(let i=0;i<count;i++){
      const a=i*tau/count+az;
      const r=.772+.076*Math.sin(5.1*i+az);
      const bx=x+w*r*Math.sin(a),bz=z+d*r*Math.cos(a);
      const by=y+h*(.286*Math.sin(2.42*i+az)-(sunlit?-.04:.192));
      const dye=i%4?c:sunlit?0x9aca6b:0x468349;
      twig(dye,bx,by,bz,w*.779,h*1.19,d*.811,a,sunlit?.74:1.615,.387);
      if(!sunlit)twig(c,x+(bx-x)*.63,by-.436*h,z+(bz-z)*.63,w*.697,h*.99,d*.674,
        a+1.3,2.433,-.427);
      if(!eco)twig(dye,x+(bx-x)*.787,y+(sunlit?.39:-.23)*h,z+(bz-z)*.787,
        w*.589,h*1.174,d*.687,a+2.55,sunlit?.449:1.039,-.214);
    }
  }

  function plant(shape,c,x,y,z,w,h,d,az=0,tilt=0,roll=0){
    switch(shape){
      case 'stone': oak(c,x,y,z,w,h,d,az);break;
      case 'cone': pine(c,x,y,z,w,h,d,az);break;
      case 'shard':
        twig(c,x,y,z,w*2.24,h*1.84,d*1.748,az,tilt,roll);
        break;
      case 'bough': put(trunk,c,x,y,z,w,h,d,az,tilt,roll,wood);break;
      case 'spray': twig(c,x,y,z,w,h,d,az,tilt,roll);break;
    }
  }

  function tree(x,z,s,palette,region,random){
    const bloom=[0xffbd5a,0x9acf67,0xffb0d7][region];
    const bark=region===1?0x634336:0x643445;
    const bias=Math.sin(.4*x+z*1.22);
    const u=x+.164*s*bias,v=z+.095*s*Math.cos(.91*x);
    limb(bark,x,-.06,z,u,1.82*s,v,.234*s);
    limb(bark,u,1.62*s,v,x,3.719*s,z,.132*s);
    trees.push({x,y:3.76*s,z,r:1.77*s,palette});
    for(let i=0;i<3;i++){
      const a=i*2.09;
      twig(bloom,x+.32*Math.cos(a),.385,z+.34*Math.sin(a),.82,.686,.739,a,0,.24);
      if(!eco)limb(bark,x+.32*s*Math.sin(a),.061,z+.32*s*Math.cos(a),x,.692*s,z,.113*s);
    }
    for(let i=0;i<4;i++) {
      const t=i*2.4+bias,r=s*(i===0?0:1.181);
      const y=(i===0?3.7:2.4+random()*.66)*s;
      const bx=x+r*Math.sin(t),bz=z+r*Math.cos(t);
      if(i){
        const tx=u+(bx-u)*.742,tz=v+(bz-v)*.742;
        const ty=y*.731;
        const base=(1.27+.102*i)*s;
        limb(bark,u,base,v,tx,ty,tz,.133*s);
        limb(bark,tx,ty,tz,bx,y+.131*s,bz,.071*s);
        if(!eco)limb(bark,tx*.83+u*.17,ty*.83+base*.17,tz*.83+v*.17,
          bx+.426*s*Math.cos(t),y+.128*s,bz-.417*s*Math.sin(t),.064*s);
      }
      // Preserve the landscape seed stream. The next lamp, rock and
      // planting beds have the same location as in older saves.
      for(let j=0;j<(eco?2:4);j++){
        const a=t+j*1.694;
        const px=bx+(random()-.5)*s*.858;
        const py=y+random()*s*.47;
        const pz=bz+(random()-.5)*s*.858;
        const w=(.817+random()*.347)*s,h=(.535+.242*random())*s;
        const az=random()*tau,tilt=(random()-.5)*.371;
        const c=palette[(i+j)%3];
        const high=region===1;
        if(j===0){
          put(cloud,c,px,py,pz,w*.833,h*(high?1.137:.959),s*.817,az,tilt,0,leaves);
          if(high)pine(c,px,py+.53*s,pz,w*.632,h*2.13,s*.646,a);
        }
        const count=eco?3:4;
        for(let l=0;l<count;l++){
          const angle=a+l*tau/count;
          const by=py+h*(l===1?.426:l===2?-.642:-.138);
          const length=high?1.573:1.251;
          const shade=j>1&&l===2?bloom:c;
          twig(shade,px+Math.sin(angle)*w*.572,by,pz+Math.cos(angle)*s*.571,
            w*1.233,s*length,s*1.173,angle,l===1?.443:l===2?2.176:1.123,.387*Math.sin(a+angle));
        }
      }
    }
  }
  return {tree,plant,wood,leaves,spray,twigs,finish:()=>windfall(scene,sky,trees,eco,reduced)};
}
