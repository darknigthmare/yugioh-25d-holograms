import * as T from 'three';
import { valleys } from '../content/StarValley.js';
import { beam } from './StarCityPromenades.js';
import { fieldPanels } from './StarQuarterMedia.js';
import { sealLamps } from './StarValleyGallery.js';
import { canalJets } from './StarRiver.js';
import { trees } from './StarPlaceTrees.js';

const sides=[-1,1],half=Math.PI/2;
const white=0xe6e9e3,alloy=0x9cadb8,slate=0x4d6376,ink=0x162e43,steel=0x40516a;
const red=0xb7243a,amber=0xffac55,ivory=0xffe6b3,mint=0x74ffe0,glass=0x406780;

function screens({scene,add,addLabel,eco}){
  const lamps=sealLamps(scene,'Vallées',fieldPanels.length*3);
  const pivot=new T.Object3D();
  for(const {x,z,yaw,i} of fieldPanels){
    const s=Math.sin(yaw),c=Math.cos(yaw);
    const {steps:marks,hue,title}=valleys[i];
    const box=(u,y,v,w,h,d,tint,lit=false)=>add('box',x+c*u+s*v,y,z-s*u+c*v,w,h,d,tint,yaw,lit);
    box(0,1.66,-.32,2.38,6.11,.36,slate);
    box(0,2.523,-.127,2.181,4.212,.189,ink);
    box(0,4.788,-.15,2.64,.13,.86,white);
    box(0,4.691,.18,2.49,.044,.094,ivory,true);
    box(0,2.778,-.492,1.998,3.244,.025,ink);
    box(0,4.655,-.518,2.386,.053,.088,ivory,true);
    box(0,.71,-.503,2.359,.119,.046,steel);
    for(const dir of sides){
      box(dir*1.171,1.52,-.126,.097,6.46,.256,alloy);
      box(dir*1.172,2.58,.018,.036,4.08,.042,hue,true);
      box(dir*1.147,1.59,-.518,.079,6.13,.061,alloy);
      box(dir*1.029,2.697,-.513,.051,3.661,.04,hue,true);
    }
    addLabel(x+s*.022,1.21,z+c*.022,2.095,.395,title.toUpperCase(),white,yaw);
    for(let k=0;k<3;k++){
      const u=(k-1)*.517;
      box(u,4.403,.026,.478,.203,.07,steel);
      pivot.position.set(x+c*u+s*.072,4.403,z-s*u+c*.072);
      pivot.scale.set(.406,.118,.043);
      pivot.rotation.y=yaw;pivot.updateMatrix();
      lamps.add(marks[k],pivot.matrix);
    }
    if(!eco)for(let j=-5;j<=5;j++)box(j*.19,.68,-.08,.074,.624,.153,alloy);
  }
  return (eye,seals)=>lamps.draw(Math.abs(Math.abs(eye.x)-54)<31&&eye.z<8&&eye.z>-68,seals);
}

function riverBank({scene,add,addLabel,eco},s){
  const x=s*54,west=s<0;
  const accent=west?amber:mint,colour=west?red:0x167572;
  const garden=trees(scene,eco);
  const service=west?['ÉCLUSES','JETÉE','ATELIER','GALERIE']:['RIVIÈRE','ORANGERIE','VERRIÈRE','GALERIE'];
  for(const d of sides){
    const outside=d===s;
    const u=x+d*8.46;
    // The entire stream and its splash remain between the quay wall
    // and the span. Shorter bays on the inner bank face the office towers.
    let setback=0;
    const box=(v,y,z,w,h,depth,tint,lit=false,tilt=0)=>
      add('box',u+d*(v+setback),y,z,w,h,depth,tint,-d*half,lit,tilt);
    box(.76,-.734,-29.44,20.387,1.62,2.922,steel);
    box(-.719,-.103,-29.44,20.44,.411,.14,alloy);
    box(-.796,-.175,-29.44,20.39,.071,.047,accent,true);
    box(-.612,.962,-29.44,20.12,.071,.051,alloy);
    for(let i=0;i<11;i++){
      const z=-19.64-i*1.98;
      box(-.618,.373,z,.051,1.27,.063,slate);
      if(i%2===0)box(-.75,-.624,z,.343,1.97,.238,ink);
    }
    if(outside){
      // A low row of transit shops. The upper roof is below the river
      // flyover, even at the opening frame of the portrait cinematic.
      box(3.21,-.659,-29.44,20.38,1.41,6.09,slate);
      for(let j=0;j<4;j++){
        const z=-22.06-j*4.954;
        // Two recessed bays give the concrete piers a clear foundation.
        setback=j<2?3.14:0;
        if(setback)box(3.2,-.63,z,4.954,1.32,6.07,slate);
        const wall=j%2?0xa4a69e:white,h=3.92+.413*((j+ +west)%3);
        box(3.295,h*.5,z,4.84,h,5.092,wall);
        box(.646,h-.162,z,4.88,.336,.262,ink);
        box(.579,h+.008,z,4.946,.069,.28,alloy);
        box(.658,1.58,z,4.47,2.58,.222,slate);
        const paint=j%2?colour:0x155992;
        for(let i=-2;i<=2;i++){
          const zz=z+i*.819;
          const lit=(i+j)%3!==0;
          box(.535,1.621,zz,.766,2.21,.087,lit?(west?0xe8a355:0xb8decc):glass,lit);
          box(.462,2.19,zz,.827,.048,.077,ink);
          if(!eco)box(.406,.83,zz,.724,.421,.08,steel);
        }
        box(.461,2.921,z,4.771,.141,.87,paint);
        box(.384,3.407,z,4.486,.698,.29,ink);
        addLabel(u+d*(.207+setback),3.407,z,4.2,.614,service[j],accent,-d*half);
        box(.081,2.874,z,4.672,.059,.046,white,true);
        box(3.23,h+.41,z,1.684,.782,1.467,steel);
        if(!eco){
          for(let k=0;k<4;k++)box(2.48,h+.19+.14*k,z,1.59,.05,.077,alloy);
          for(const dir of sides)box(.453,1.62,z+dir*2.23,.14,3.11,.273,paint);
        }
        if(j%2===0){
          box(-.019,.389,z-.82,1.61,.876,.735,slate);
          garden.crown(u+d*setback,.972,z-.82,.836,.641,west?'rose':'jade');
        }
      }
    }else{
      // The bank below the offices has planters in front of the pipes.
      for(let j=4;j<10;j++){
        const z=-20.54-j*1.93;
        box(.269,.413,z,1.81,.68,.834,alloy);
        if(j%3===0)garden.plant(add,u+d*.358,z,4.42+j*.109,west,'oak');
        garden.border(u,.591,z,.975,.754,5,0x378c54,0);
        garden.crown(u+d*.1,.854,z+.42,.65,.538,west?'rose':'jade');
      }
    }
    // Suspended light strips and cast-steel uprights. Keep the centre
    // of the bridge open inside the six-metre navigation corridor.
    for(const z of [-20.25,-41.55]){
      const px=x+d*4.77;
      add('box',px,1.718,z,.266,6.968,1.537,ink);
      add('box',px,5.25,z,.718,.182,1.761,white);
      add('box',px-.27*d,5.152,z,.084,.061,1.269,accent,0,true);
    }
    const p=x+d*3.539;
    for(const z of [-37.98,-11.411]){
      add('column',p,1.638,z,.097,5.73,.097,steel);
      add('column',p,4.637,z,.16,.624,.16,ivory,0,true);
      add('box',p,4.97,z,.555,.102,.557,ink);
      add('rock',p,4.676,z,.126,.184,.131,accent,0,true);
      beam(add,[p,4.313,z],[p+d*.53,5.06,z],.086,slate);
    }
    for(const j of [1.971,2.117,2.263])add('box',x+d*j,5.46,-15.388,.062,.85,.042,accent,0,true);
    for(const z of [-2.84,-44.12]){
      const post=x+d*3.74;
      add('box',post,5.52,z,.291,1.471,.651,white);
      if(z<-3){
        add('box',post,6.982,z,.153,1.83,.147,steel);
        add('box',post,7.973,z,.337,.1,.326,accent,0,true);
        add('box',x+d*2.42,6.89,z,.147,1.198,.567,alloy);
        beam(add,[post,6.337,z],[x+d*2.429,7.527,z],.124,white);
      }
    }
  }
  // Facing lanterns on the city side of the river portal.
  for(const z of [-2.84,-44.12]){
    add('box',x,4.804,z,7.97,.088,.63,white);
    add('box',x,4.737,z,7.63,.036,.089,accent,0,true);
    if(z<-3)add('box',x,7.471,z,5.413,.145,.864,white);
  }
  const shade=garden.finish(scene,west?'Quai occidental':'Quai oriental');
  return (t,eye,night)=>shade(t,night,(eye.x-x)**2+(eye.z+29)**2);
}

export function valleyStreet(options){
  // The tilted lip follows the initial tangent of the water sheet.
  canalJets((x,z,d)=>{
    options.add('box',x-d*.084,.084,z,.394,.387,.361,ink);
    options.add('column',x-d*.056,.289,z,.107,.342,.107,alloy,d*half,false,.378);
    options.add('column',x,.431,z,.129,.072,.129,x>0?mint:amber,d*half,true,.378);
  });
  const arcades=sides.map(s=>riverBank(options,s));
  const animate=screens(options);
  return (t,eye,night,seals)=>{
    for(const update of arcades)update(t,eye,night);
    animate(eye,seals);
  };
}
