import * as T from 'three';
import { orchard } from './StarOrchard.js';
import { gallery } from './StarGalleries.js';
import { workshop,lamp,metal,crystal } from './StarRelief.js';
import { venues } from '../content/StarCircuit.js';
import { valleys,cleared } from '../content/StarValley.js';
import { quayZ,bridgeHalfWidth } from '../content/StarWalkways.js';
import { districts } from '../content/StarTransit.js';

const tau=Math.PI*2;
const sides=[-1,1];
const obsidian=0x172339, lapis=0x243b53, ivory=0xc6be9d, bronze=0x9f653a, brass=0xf1ad52;
const glass=0x116c89, gold=0xffd489, cyan=0x60edfa, red=0x972b43;
const venueColors=[gold,0xff858b,cyan,0xffc674,0xc0adff,0x6efab7,0x9ddaff,gold];
const bridgeHue=side=>side>0?0x69fcf2:0xffbf66;

// Local +z faces the square, so the same lintels and lights fit all façades.
function facade(add,addLabel,x,z,angle=0){
  const c=Math.cos(angle),s=Math.sin(angle);
  function put(shape,u,y,v,w,h,d,color,yaw=0,lit=false,tilt=0) {
    add(shape,x+u*c+v*s,y,z+v*c-u*s,w,h,d,color,angle+yaw,lit,tilt);
  }
  function bar(x1,y1,x2,y2,z,width,depth,color,lit=false){
    const dx=x2-x1,dy=y2-y1;
    put('box',(x1+x2)/2,(y1+y2)/2,z,depth,Math.hypot(dx,dy),width,color,Math.PI/2,lit,Math.atan2(dx,dy));
  }
  const box=(...p)=>put('box',...p);
  const light=(u,y,v,w,h,d,color)=>put('box',u,y,v,w,h,d,color,0,true);
  function sign(u,y,v,width,height,text,color=gold){
    box(u,y,v,width+.2,height+.2,.14,brass);
    addLabel?.(x+u*c+(v+.08)*s,y,z+(v+.08)*c-u*s,width,height,text,color,angle);
  }
  return {put,bar,box,light,sign,x,z,angle};
}

function paving(add,state,eco) {
  add('box',0,-1.035,0,38,1.93,38,obsidian);
  for(let x=-18;x<=18;x+=2)for(let z=-18;z<=18;z+=2) {
    const road=Math.abs(x)<=2||Math.abs(z)<=2;
    const edge=Math.abs(x)===4||Math.abs(z)===4;
    add('tile',x,-.054,z,1.975,.1,1.975,road?0x59798b:edge?0x294058:(x+z)%4===0?0x345268:0x416578);
  }
  for(const s of sides){
    for(const w of [3.19,3.54]){
      const color=w===3.19?0xd4a365:0x75889a;
      add('box',s*w,.004,0,.069,.014,36,color);
      add('box',0,.007,s*w,36,.014,.069,color);
    }
    for(let i=-16;i<=16;i+=2){
      if(Math.abs(i)>3) {
        add('box',i,.015,s*3.35,.17,.022,.17,gold,.785,true);
        add('box',s*3.35,.015,i,.17,.022,.17,gold,.785,true);
      }
    }
    // Guide lights surround the entrances to the two bridges.
    for(const d of sides)add('box',s*16.88,.006,quayZ+d*bridgeHalfWidth,3.26,.012,.097,bridgeHue(s),0,true);
  }
  for(const v of venues) {
    if(v.index>=8)continue;
    const {x,z,index}=v;
    const color=venueColors[index];
    const winner=index===7?state.champion:index===6?state.semi:state.fragments.includes(index);
    const rim=winner?0x92ffe9:color;
    const base=index===0?0x214258:0x223550;
    add('tube',x,.006,z,3.3,.03,3.3,bronze);
    add('tube',x,.023,z,3.23,.019,3.23,obsidian);
    add('tube',x,.034,z,2.99,.012,2.99,rim,0,true);
    add('tube',x,.044,z,2.95,.016,2.95,base);
    for(let j=0;j<20;j++){
      const a=j*tau/20;
      const at=(d,w,l,c,r=a,lit=false)=>add('box',x+Math.sin(a)*d,.055,z+Math.cos(a)*d,w,.012,l,c,r,lit);
      at(3.1,.056,j%2?.089:.19,rim,a,true);
      if(j%2===0) {
        at(2.69,.176,.176,rim,a+.785,true);
        at(2.33,.047,.35,brass);
      }
      if(!eco&&j%2===0) {
        // Draw an unbroken five-point inlay, alternating inner and outer radii.
        const b=a+tau/10;
        const r=j%4?.87:1.88,next=j%4?1.88:.87;
        const x1=r*Math.sin(a),z1=r*Math.cos(a),x2=next*Math.sin(b),z2=next*Math.cos(b);
        add('box',x+(x1+x2)/2,.054,z+(z1+z2)/2,.049,.012,Math.hypot(x2-x1,z2-z1)+.031,
          winner?0x66ccbf:0x9ca5c3,Math.atan2(x2-x1,z2-z1));
      }
    }
  }
}

function tree(f,x,z,scale,eco,pink=false) {
  const {put,garden}=f;
  const recessed=f.z===-18;
  if(recessed)z=-.524;
  put('coin',x,.39,z,.84,.78,.84,0x866044);
  put('coin',x,.77,z,.91,.16,.91,brass);
  put('coin',x,.137,z,.871,.132,.871,obsidian);
  if(!eco)put('coin',x,.234,z,.86,.066,.86,brass);
  put('coin',x,.845,z,.74,.08,.74,0x345440);
  // Winter garden planters are recessed into the arena wall. Bring
  // the trunk to the lip of the bowl so it clears the dark glazing.
  const v=z+(recessed?.694:0);
  const c=Math.cos(f.angle),s=Math.sin(f.angle);
  const u=f.x+x*c+v*s,w=f.z+v*c-x*s;
  const crown=1.044+scale*2.617;
  put('trunk',x,.84+scale*1.174,v,.162*scale,2.4*scale,.162*scale,0x5c362a);
  garden.crown(u,crown,w,1.292*scale,1.284*scale,pink?'rose':'jade');
  for(let i=0;i<5;i++){
    const a=i*tau/5;
    const dx=Math.cos(a)*scale,dz=Math.sin(a)*scale;
    put('trunk',x+dx*.347,crown-.737*scale,v+dz*.347,.093*scale,1.351*scale,.093*scale,
      i%2?0x805034:0x5c362a,Math.PI/2-a,false,.599);
  }
  for(let j=0;j<(eco?8:14);j++){
    const a=j*2.4;
    const dx=recessed?(j%2?1:-1)*(.126+.322*(j/14)):Math.cos(a)*.426;
    const dz=recessed?.654-.037*Math.sin(a):Math.sin(a)*.426;
    garden.border(f.x+(x+dx)*c+(z+dz)*s,.848,f.z+(z+dz)*c-(x+dx)*s,
      recessed?.328:.529,.351+(j%3)*.106,j%3?7:5,0x468f5f);
  }
}

function lantern(f,x,z,h,color) {
  const {put,box,light}=f;
  box(x,h/2,z,.17,h,.17,obsidian);
  box(x,.33,z,.42,.66,.42,bronze);
  box(x,h-.16,z,.67,.15,.67,brass);
  light(x,h+.18,z,.43,.62,.43,color);
  for(const s of sides)box(x+.216*s,h+.18,z+.23,.045,.66,.04,obsidian);
  put('cone',x,h+.68,z,.58,.42,.58,lapis);
  put('rock',x,h+.95,z,.12,.19,.12,color,0,true);
}

function dial(f,x,y,z,r,color,eco) {
  const {put,bar}=f;
  put('tube',x,y,z,r,.19,r,brass,0,false,Math.PI/2);
  put('tube',x,y,z+.101,r*.933,.04,r*.933,obsidian,0,false,Math.PI/2);
  const n=eco?12:36;
  for(let i=0;i<n;i++){
    const a=i*tau/n,major=i%(n/12)===0;
    const p=(major?.693:.795)*r;
    bar(x+p*Math.sin(a),y+p*Math.cos(a),x+.865*r*Math.sin(a),y+.865*r*Math.cos(a),z+.147,
      (major?.048:.015)*r,.042,major?color:brass,major);
  }
}

function hall(f,i){
  const {box,light,put,bar,sign}=f;
  const champion=i===7, accent=venueColors[i];
  const roof=champion?7.34:6.8;
  box(0,-1.035,-6.18,14.4,1.93,12.58,obsidian);
  for(let x=-6;x<=6;x+=2)for(let z=-1;z>=-11;z-=2)
    put('tile',x,-.066,z,1.975,.1,1.975,Math.abs(x)<4?0x414b65:0x25394b);
  box(0,roof/2,-11.21,14.2,roof,.6,lapis);
  box(0,roof,-5.71,14.26,.42,11.43,obsidian);
  for(const s of sides){
    box(s*6.92,roof/2,-5.5,.51,roof,11.6,obsidian);
    box(s*5.45,roof/2,-.48,3.37,roof,.85,lapis);
    box(s*5.45,.54,-.48,3.55,1.08,1.01,ivory);
    light(s*3.754,3.29,-.04,.086,6.52,.184,accent);
    for(const y of [1.32,5.64,6.31])box(s*5.5,y,-.04,3.54,.145,.27,brass);
    // Recessed red standards with luminous diamond medallions.
    box(s*5.44,3.52,-.003,2.06,3.89,.16,champion?red:0x204664);
    for(const dir of sides){
      bar(5.44*s,2.48,5.44*s+dir*.82,3.54,.116,.07,.07,brass);
      bar(5.44*s,4.6,5.44*s+dir*.82,3.54,.116,.07,.07,brass);
      light(5.44*s+dir*.93,3.52,.089,.03,3.7,.03,accent);
    }
    put('star',s*5.44,3.54,.165,.49,.49,.65,accent,0,true);
    light(s*2.33,roof-.23,-5.65,.16,.11,10.36,accent);
    box(s*3.35,.005,-5.54,.17,.02,11.12,brass);
    box(s*3.57,.006,-5.54,.063,.02,11.12,ivory);
  }
  box(0,6.67,-.44,14.4,1.51,1.1,obsidian);
  box(0,7.36,-.45,14.68,.22,1.29,brass);
  light(0,5.91,-.44,14.16,.087,1.06,accent);
  if(champion){
    box(0,5.55,-.33,7.53,1.05,.74,obsidian);
    sign(0,5.59,.18,5.95,.93,'ARÈNE DU DUEL',accent);
    for(let i=-5;i<=5;i++)light(i*.58,6.88,.124,.31,.053,.089,gold);
  }else{
    sign(0,6.63,.205,6.23,.97,i===3?'MUSÉE':'HORLOGES',accent);
  }
  if(i===4)put('orb',0,3.64,-10.08,.22,.22,.12,gold,0,true);
}

// Long wings of sandstone and lapis frame the arena and its mechanical crown.
function arena(f,state,eco) {
  const {box,light,bar,put,sign}=f;
  box(0,7.92,-5.7,14.18,1.05,10.94,lapis);

  for(const s of sides) {
    // Radial crown motif with ten light cells reflecting the player's stars.
    for(let i=0;i<5;i++){
      const x=s*(2.93+i*.818);
      const h=11.11-i*.385;
      box(x,(h+7.61)/2,-1.15,.789,h-7.57,.96,obsidian);
      box(x,h+.04,-1.15,.865,.21,.97,brass);
      bar(x-.43,h-.01,x+.43,h-.01,-.62,.085,.12,ivory);
      const lit=(s<0?4-i:i+5)<state.stars;
      put('star',x,h-.52,-.601,.288,.288,.38,lit?gold:0x5c6e86,0,lit);
    }
    // Side towers, stepped parapets and an elevated gallery.
    const x=s*11.4;
    box(x,-1,-5.55,8.64,1.93,11.38,obsidian);
    box(x,4.08,-5.55,8.67,8.21,10.85,lapis);
    for(const dy of [1.01,4.84,8.11]) {
      box(x,dy,-5.49,8.87,.32,11.1,ivory);
      light(x,dy-.27,-.031,8.76,.08,.19,dy<2?cyan:gold);
    }
    for(let i=-3;i<=3;i++) {
      const px=x+i*1.12;
      box(px,2.77,-.102,.96,2.74,.12,glass);
      if(!eco)for(let k=0;k<3;k++)light(px,1.99+k*.74,.003,.48,.17,.041,(i+k)%3?0x5ba3bf:gold);
    }
    // Both live scoreboards use the same progress as the glove and journal.
    const color=s<0?gold:cyan;
    const litCells=s<0?state.stars:state.fragments.length;
    const total=s<0?10:6;
    const caption=s<0?litCells+'/10 ÉTOILES':'FRAGMENTS '+litCells+'/6';
    box(x,6.45,.002,5.86,2.28,.25,obsidian);
    // Keep both scores below the monorail platform from the spawn point.
    sign(x+.48*s,6.08,.09,4.08,1.12,caption,color);
    for(let i=0;i<total;i++) {
      const on=i<litCells;
      box(x+.39*s+((i+.5)/total-.5)*4.37,7.19,.145,3.8/total,.26,.058,on?color:lapis,0,on);
    }
    for(const d of sides){
      const tx=x+3.26*d;
      box(tx,5.22,-.58,1.21,10.45,1.63,ivory);
      box(tx,5.22,.222,.82,10.48,.19,bronze);
      light(tx,5.18,.335,.16,9.44,.095,gold);
      put('cone',tx,11.11,-.58,.95,1.5,.95,brass);
      box(tx,10.42,-.57,1.51,.21,1.83,obsidian);
    }
    for(let row=0;row<3;row++){
      const height=8.67+row*.86;
      box(x,height,-5.55,7.56-row*.95,.83,9-row,0x38596b);
      light(x,height+.25,-1.02-row*.5,7.63-row*.95,.11,.08,gold);
    }
    for(const j of [0,1,2]) {
      const px=s*(15.9+1.79*j);
      box(px,3.69,-4.76,1.65,7.38,9,lapis);
      box(px,7.43,-4.76,1.84,.147,9.25,brass);
      for(let y=1;y<7;y+=1.3)light(px,y,-.235,1.35,.27,.12,0x82bbcb);
    }
    tree(f,s*9.39,-.56,1.12,eco,s===-1);
    tree(f,s*13.47,-.5,.95,eco);
    lantern(f,s*15.94,.04,3.73,gold);
  }
  dial(f,0,10.34,-1.58,2.92,gold,eco);
  put('star',0,10.34,-1.21,1.46,1.46,.82,gold,0,true);
  for(const s of sides) {
    box(s*2.83,9.42,-1.95,.49,4.72,1.29,bronze);
    put('cone',s*2.83,12.41,-1.95,.495,1.45,.495,brass);
  }
}

// The west gallery recalls the steps of the museum. Across the square a
// high clock tower marks the east passage even when its doors are offscreen.
function roofline(f,east,eco){
  const {box,light,put}=f;
  for(const s of sides){
    const u=s*5.45;
    box(u,7.84,-3.39,2.52,1.52,6.32,lapis);
    box(u,8.64,-3.32,2.64,.18,6.73,brass);
    for(let i=-1;i<=1;i++)light(u+i*.58,7.99,-.208,.24,.68,.064,east?cyan:gold);
    if(!eco)for(let j=0;j<3;j++)
      put('rock',s*(4.68+.7*j),8.94,-1.03,.47,.59,.63,0x297557);
  }
  if(east) {
    box(0,9.12,-4.25,5.55,4.52,5.58,obsidian);
    for(const s of sides) {
      box(s*2.52,9.52,-1.23,.29,5.16,.54,ivory);
      light(s*2.5,9.52,-.939,.077,5.16,.11,cyan);
    }
    dial(f,0,9.31,-1.31,1.83,gold,eco);
    put('orb',0,9.31,-.82,.126,.126,.074,gold,0,true);
    box(0,11.49,-4.25,5.89,.34,5.89,brass);
    put('cone',0,13.4,-4.26,3.54,3.51,3.54,glass);
    put('rock',0,15.2,-4.25,.25,.36,.25,gold,0,true);
  }else{
    for(let i=0;i<5;i++){
      const side=9.6-i*1.52,y=7.68+i*.79;
      box(0,y,-5.43,side,.84,side,ivory);
      box(0,y+.34,-5.43,side+.13,.14,side+.13,bronze);
      box(0,y,-5.37+side/2,1.46,.63,.1,obsidian);
      light(0,y,-5.28+side/2,.27,.54,.11,gold);
    }
    put('cone',0,12.37,-5.43,1.92,2.58,1.92,brass);
  }
}

function shops(f,eco){
  const {box,put,light,sign}=f;
  box(0,-1.035,-4.29,36,1.93,8.67,obsidian);
  for(const s of sides)box(s*10.1,2.43,-3.56,15.7,4.86,1.08,0x414359);
  for(let i=-5;i<=5;i++){
    if(!i)continue;
    box(i*3.13,2.14,-3.04,2.81,3.92,.1,glass);
    if(!eco)for(let j=0;j<3;j++)light(i*3.13,1.52+j*.95,-2.974,2.34,.19,.093,i%2?gold:cyan);
  }
  // Two floors of apartments over the arcades. Keep the centre clear for
  // the descending prologue camera, which passes above this street.
  for(const s of sides){
    const u=11*s;
    box(u,6.56,-3.26,13.94,3.6,1.26,lapis);
    for(const y of [4.86,6.62,8.44]){
      box(u,y,-3.06,14.12,.21,1.88,ivory);
      light(u,y-.11,-2.14,13.79,.084,.085,gold);
    }
    for(let k=-3;k<=3;k++)for(let row=0;row<2;row++){
      const x=u+1.93*k,y=5.8+1.73*row;
      box(x,y,-2.62,1.55,1.31,.15,glass);
      light(x,y+.21,-2.53,1.31,.29,.056,(k+row)%3?0x6da9c7:gold);
      if(!eco)box(x,y,-2.46,.09,1.29,.12,bronze);
    }
    for(const d of sides) {
      box(u+5.23*d,6.61,-2.66,.47,3.57,.54,brass);
      box(u+5.23*d,8.76,-2.66,.61,.77,.71,lapis);
    }
  }
  for(const u of [15,10.5,6]) {
    const stripe=u===10.5?0x1e8688:red;
    box(u,.56,-.92,4.32,1.12,1.52,0x5b3842);
    box(u,1.16,-.92,4.42,.16,1.7,brass);
    box(u,.65,-.132,3.9,.45,.095,lapis);
    for(const s of sides){
      box(u+s*1.99,1.64,-.91,.121,3.28,.14,bronze);
      put('orb',u+s*1.59,2.41,-.285,.275,.418,.275,gold,0,true);
      for(const y of [2.01,2.81])put('column',u+s*1.59,y,-.285,.163,.099,.163,obsidian);
    }
    for(let k=-4;k<=4;k++) {
      const col=k%2===0?stripe:ivory;
      put('box',u+k*.478,3.15,-1.19,.47,.13,2.4,col,0,false,.27);
      box(u+k*.478,2.78,-.079,.47,.25,.115,col);
    }
    if(u!==10.5)for(let k=-1;k<=1;k++){
      const x=u+.81*k;
      box(x,1.43,-.69,.67,.39,.61,lapis);
      light(x,1.49,-.375,.54,.046,.048,cyan);
      box(x,1.64,-.69,.69,.085,.64,bronze);
    }
  }
  sign(10.5,4.08,-1.85,6.54,1.04,'MARCHÉ DE NUIT');
  sign(0,3.76,-2.59,6.06,1.13,'CLUB DE DUEL',cyan);
  // The visitor passes between two open doors into the gallery.
  for(const s of sides){
    box(s*1.824,1.46,-2.77,.27,2.98,.32,brass);
    box(s*1.87,1.46,-3.32,.22,2.98,1.1,glass);
    light(s*1.65,1.44,-2.65,.042,2.58,.075,cyan);
  }
  box(0,3.06,-2.08,6.13,.14,1.86,lapis);
  light(0,3.07,-1.11,6.15,.063,.071,cyan);
  sign(-10.49,6.65,-2.01,6.82,1.02,'GALERIE DES CARTES');
  for(const u of [-6.19,-10.49,-14.79]){
    box(u,1.74,-2.56,4.2,3.46,.72,lapis);
    box(u,1.83,-2.13,3.65,2.68,.125,glass);
    box(u,3.44,-2.61,4.25,.25,2.04,red);
    light(u,3.29,-1.675,4.1,.092,.18,gold);
    for(const s of sides){
      box(u+s*1.98,1.64,-2.12,.136,3.28,.45,ivory);
      box(u+s*1.65,1.82,-2.04,.034,2.56,.04,brass);
    }
    // The display cases present unopened chests, never fabricated cards.
    for(let i=0;i<3;i++){
      const y=.63+.86*i;
      box(u,y,-1.97,3.42,.07,.45,brass);
      if(!eco||i===1)for(let j=0;j<4;j++){
        const d=u+(j-1.5)*.732;
        box(d,y+.27,-2.01,.57,.45,.33,[red,obsidian,0x4c3a7f][i]);
        box(d,y+.4,-1.829,.58,.055,.051,brass);
        light(d,y+.31,-1.821,.098,.128,.075,gold);
      }
    }
  }
  for(const u of [-9.18,-12.24,-15.31]){
    put('coin',u,.37,-1.09,1.3,.74,1.14,bronze);
    put('coin',u,.8,-1.09,1.38,.162,1.22,ivory);
    put('coin',u,.891,-1.09,1.21,.063,1.08,0x48a6cc,0,true);
    put('column',u,1.97,-1.09,.164,2.34,.16,brass);
    put('coin',u,2.69,-1.09,.81,.19,.79,brass);
    put('rock',u,3.24,-1.09,.265,.53,.27,cyan,0,true);
  }
  for(const s of sides)lantern(f,s*3.38,-.16,3.26,gold);
}

function promenade(f,eco,east){
  const {put,box,light,sign}=f;
  const dir=east?1:-1;
  box(-dir*13.5,-1.035,-5.12,12.69,1.93,10.25,obsidian);
  box(-dir*13.5,2.53,-5.98,12.64,5.06,8.45,lapis);
  for(let i=0;i<6;i++) {
    const u=-dir*(8.28+i*1.95);
    box(u,2.58,-1.64,1.66,3.39,.22,glass);
    for(let y=1.44;y<4.2;y+=.89)light(u,y,-1.523,1.43,.17,.092,east?cyan:gold);
  }
  box(-dir*13.5,5.08,-5.95,12.73,.19,8.64,ivory);
  // The ticket windows overlook the semi-finalist.
  if(east) {
    sign(-11.82,4.67,-1.3,5.88,.8,'GARE AÉRIENNE',cyan);
    for(const x of [-9.4,-12.11,-14.85]){
      box(x,1.19,-1.1,1.96,2.38,.75,obsidian);
      box(x,1.61,-.71,1.51,1.05,.15,0x176194);
      for(const i of [0,1,2])light(x-.15,1.43+.2*i,-.609,.89,.059,.042,i===1?gold:cyan);
      box(x,.85,-.56,1.59,.18,.36,brass);
      light(x,.57,-.69,.59,.064,.053,gold);
    }
  } else {
    sign(11.61,5.51,-1.28,6.33,.87,'JARDIN SUSPENDU',0x7affbb);
    for(const u of [8.44,11.65,15.28])tree(f,u,-1.03,u===11.65?.91:.94,eco,true);
  }
  tree(f,16.58*dir,-.39,.9,eco,east);
}

// The return approach looks straight into the side of each hall. Carry
// the corresponding bridge lights along that wall, up to the two-way arch.
function waterside(wall,front,s,eco) {
  const hue=bridgeHue(s), origin=18*s, u=quayZ*s;
  for(const d of sides){
    const x=u+d*3.71;
    front.box(x,2.94,-.39,.52,5.88,.75,lapis);
    front.light(x,2.91,.001,.12,5.64,.045,hue);
    front.put('cone',x,6.38,-.39,.51,1.14,.51,brass);
  }
  front.box(u,5.52,-.39,7.71,.97,.74,obsidian);
  front.sign(u,5.49,.045,5.85,.69,districts[s<0?1:2].title.toUpperCase(),hue);
  const back=wall(origin,0,s*Math.PI/2);
  back.sign(-u,5.49,.82,5.85,.69,districts[0].title.toUpperCase(),hue);
  const side=wall(origin,7.175);
  for(const h of [.9,5.89,6.81]){
    side.box(5.55*s,h,0,11.25,.17,.27,brass);
    side.light(5.55*s,h-.13,0,11.25,.043,.245,hue);
  }
  for(let i=0;i<4;i++){
    const x=s*(1.71+2.56*i);
    side.box(x,3.39,.026,2.28,4.52,.157,glass);
    side.box(x,3.39,.134,.087,4.52,.112,brass);
    side.box(x,4.81,.134,2.28,.116,.112,brass);
    if(!eco)for(const d of sides){
      side.light(x+d*.53,5.26,.118,.63,.21,.057,i%2?hue:gold);
    }
  }
}

// The islands look over the other side of the arena. All window bays,
// skylights and the seal mosaic on this bank form a single static relief.
function northBank(work,eco){
  const plane=z=>work.plane((x,y,d)=>[x,y,z-d]);
  const roof=y=>work.plane((x,z,d)=>[x,y+d,z]);
  const face=plane(-29.516);
  face.panel(0,4.267,.012,14.22,8.52,obsidian);
  face.plaque(0,4.236,.03,13.89,7.77,.151,lapis);
  for(const y of [.29,1.14,7.32,8.139]){
    face.panel(0,y,.251,14.12,.152,brass,metal);
    face.panel(0,y+.142,.253,14.11,.064,gold,lamp);
  }
  // The six facets follow the aqueduct's order from west to east,
  // starting at the top. An unfinished trial keeps its stone dark.
  const y=4.22,n=eco?16:36;
  face.ring(0,y,.277,2.994,2.994,obsidian,0,0,n);
  for(const [r,w] of [[2.981,.162],[2.65,.066],[1.764,.116]]){
    face.ring(0,y,.32,r,w,brass,metal,.09,n);
  }
  face.ring(0,y,.312,1.634,1.634,glass,crystal,0,n);
  face.star(0,y,.431,1.53,.229,gold,lamp);
  for(const [i,place] of valleys.entries()){
    const a=tau*i/6,x=-2.211*Math.sin(a),v=y+2.211*Math.cos(a);
    face.cut(x,v,.389,.842,.838,.079,brass,metal);
    face.cut(x,v,.472,.632,.644,.144,place.hue,6+i);
  }
  for(const s of sides){
    const accent=bridgeHue(s);
    // Layered enamel feathers. Each one follows the outside of the disc.
    for(let i=0;i<5;i++){
      const top=5.604-i*.653,end=6.112-i*.517;
      const inner=Math.sqrt(3.043**2-(top-y-.24)**2);
      const wing=work.plane((x,y,z)=>[x*s,y,-29.52-z]);
      face.face([s*inner,top,-29.778],[s*end,top+.48,-29.778],[s*(end-.411),top-.061,-29.778],
        [s*inner,top-.485,-29.778],i%2?0x2479a0:0x36b5b7,crystal);
      wing.strip(inner,top,end,top+.48,.293,.114,brass,metal);
      if(!eco)wing.strip(inner,top-.164,end-.273,top+.248,.297,.047,gold,lamp);
    }
    for(const x of [6.481,7.082]){
      face.plaque(s*x,4.354,.09,.459,8.43,.284,bronze);
      face.panel(s*x,4.359,.39,.115,7.99,accent,lamp);
    }
    const wings=plane(-29.052);
    const u=s*11.4;
    for(const [v,h] of [[2.954,3.239],[6.469,2.739]]){
      for(let i=-2;i<=2;i++){
        const x=u+1.482*i;
        wings.panel(x,v,.046,1.389,h,obsidian);
        wings.panel(x,v,.069,1.192,h-.302,glass,crystal);
        wings.panel(x,v+.19*h,.091,1.13,.113,brass,metal);
        wings.panel(x,v+.338*h,.093,.927,.264,(i+2)%3?accent:gold,lamp);
        if(!eco)wings.panel(x,v-.11*h,.089,.057,h*.644,brass,metal);
      }
    }
    for(const a of sides){
      const x=u+a*3.925;
      wings.plaque(x,4.159,.089,.478,8.51,.321,bronze);
      wings.panel(x,4.18,.419,.142,7.933,accent,lamp);
    }
    for(const y of [.16,1.057,4.88,8.095]){
      wings.panel(u,y,.097,8.44,.125,brass,metal);
    }
    // The three lateral return walls step back from the north front.
    const terminal=plane(-27.298);
    for(let i=0;i<3;i++){
      const x=s*(15.9+1.79*i);
      terminal.panel(x,3.822,.02,1.597,6.85,glass,crystal);
      terminal.frame(x,3.812,.061,1.636,6.986,.128,bronze);
      for(const y of [2.019,3.588,5.155,6.739]){
        terminal.panel(x,y,.086,1.224,.242,accent,lamp);
      }
    }
    const station=plane(-19.876);
    const wall=work.plane((z,y,d)=>[s*(20.313+d),y,z]);
    for(let i=0;i<4;i++){
      const z=-19.967-i*1.857;
      wall.panel(z,3.756,.043,1.712,6.574,glass,crystal);
      wall.frame(z,3.756,.067,1.784,6.779,.097,bronze);
      for(const y of [2.412,4.568,6.64]){
        wall.panel(z,y,.077,1.483,.219,accent,lamp);
        wall.panel(z,y-.239,.074,1.712,.136,brass,metal);
      }
    }
    const returns=work.plane((z,y,d)=>[s*(15.739+d),y,z]);
    returns.panel(-28.121,4.066,.021,1.649,7.82,glass,crystal);
    returns.panel(-28.124,4.069,.026,.29,7.85,accent,lamp);
    for(let i=0;i<4;i++){
      const x=s*(20.926+1.99*i);
      station.panel(x,2.507,.039,1.836,4.482,glass,crystal);
      station.panel(x,2.916,.061,.126,4.012,brass,metal);
      for(const y of [1.777,3.783]){
        station.panel(x,y,.089,1.76,.154,brass,metal);
        station.panel(x,y+.367,.096,1.427,.212,accent,lamp);
      }
    }
    // Narrow bronze ribs enliven the flat roofs below the monorail.
    for(const [x,z,height,width,depth] of [[17.891,-22.76,7.51,4.81,8.61],[23.954,-13.503,5.182,7.86,11.876]]){
      const top=roof(height);
      top.panel(s*x,z,.021,width,depth,obsidian);
      top.rim(s*x,z,.023,width-.327,depth-.39,.49,.379,bronze);
      top.panel(s*x,z,.41,width-1.304,depth-1.369,glass,crystal);
      for(let i=-2;i<=2;i++)top.panel(s*x,z+i*(depth-1.48)/5,.433,width-1.329,.134,brass,metal);
      for(const d of sides)top.panel(s*x+d*(width-1.58)*.5,z,.44,.087,depth-1.543,accent,lamp);
    }
    for(let i=0;i<3;i++){
      const z=-28.065+.5*i,width=7.56-i*.95,v=8.67+i*.86;
      const top=plane(z);
      top.panel(u,v,.013,width-.285,.682,obsidian);
      top.panel(u,v+.161,.02,width-.484,.111,accent,lamp);
      const side=work.plane((z,y,d)=>[s*(11.41+width*.5+d),y,z]);
      side.panel(-23.56,v+.16,.018,8.86-i,.094,accent,lamp);
      if(!eco)side.panel(-23.56,v-.236,.02,8.86-i,.12,brass,metal);
    }
  }
}

// Turn the exposed shop backs into a second glazed arcade. Leave a
// recess for the actual Deck displays on the Club side of the partition.
function marketBank(work,eco){
  const inside=work.plane((x,y,d)=>[x,y,22.113+d]);
  const upper=work.plane((x,y,d)=>[x,y,22.015+d]);
  for(const s of sides){
    const accent=bridgeHue(s);
    const awning=s<0?red:0x168484;
    for(let i=0;i<3;i++){
      const x=s*(7.499+i*1.791);
      inside.panel(x,2.486,.006,1.708,4.421,obsidian);
      inside.rim(x,2.486,.018,1.71,4.31,.137,.109,bronze);
      inside.panel(x,2.486,.023,1.431,4.053,glass,crystal);
      inside.panel(x,2.532,.052,1.237,2.93,awning);
      for(const d of sides){
        inside.strip(x,1.221,x+.582*d,2.53,.066,.059,brass);
        inside.strip(x,3.83,x+.582*d,2.53,.066,.059,brass);
        inside.panel(x,2.531+1.768*d,.068,1.234,.117,accent,lamp);
      }
      if(i===1)inside.star(x,2.53,.092,.441,.042,gold,lamp);
      else inside.cut(x,2.53,.086,.693,1.173,.046,accent,crystal);
    }
    // The upper cornice passes above each real illustration and its frame.
    for(let i=0;i<5;i++){
      const x=s*(4.955+i*1.609);
      upper.panel(x,7.489,.021,1.56,1.743,glass,crystal);
      upper.frame(x,7.489,.03,1.58,1.759,.089,bronze);
      upper.panel(x,7.811,.055,1.113,.153,accent,lamp);
      if(!eco)upper.panel(x,7.23,.047,.061,1.057,brass,metal);
    }
    for(const y of [.123,1.318,4.396,4.833]){
      inside.panel(15.993*s,y,.059,4.027,.149,bronze);
    }
    for(const d of sides){
      const x=s*(16.032+d*.951);
      for(const y of [2.83,5.726,7.565]){
        const h=y<3?2.846:1.518;
        inside.panel(x,y,.021,1.819,h,glass,crystal);
        inside.panel(x,y,.073,.118,h,brass,metal);
        inside.panel(x,y+.24*h,.084,1.773,.167,accent,lamp);
      }
      if(!eco){
        // Lanterns hang beneath the striped canopy, in front of the glass.
        const x=s*(16.032+d*1.387);
        inside.panel(x,3.664,1.169,.048,1.039,bronze);
        inside.cut(x,3.101,1.172,.387,.836,.188,gold,lamp);
        for(const y of [2.762,3.445])inside.panel(x,y,1.213,.311,.087,bronze);
        inside.panel(x,2.569,1.18,.071,.276,red);
      }
      inside.panel(x,.736,.054,1.798,.773,obsidian);
      inside.frame(x,.736,.097,1.709,.617,.057,bronze);
      for(let j=-1;j<2;j++)inside.cut(x+.357*j,.736,.104,.229,.291,.106,accent,j?crystal:lamp);
      inside.plaque(s*(16.014+1.887*d),4.189,.028,.231,8.459,.148,bronze);
      inside.panel(s*(16.014+1.887*d),4.176,.199,.073,8.347,accent,lamp);
    }
    // A fluted canopy and its narrow light line run above the display.
    for(let i=-3;i<=3;i++){
      const x=16.02*s+i*.539,c=i%2?awning:ivory;
      inside.face([x-.269,4.769,22.173],[x+.269,4.769,22.173],
        [x+.269,4.189,23.467],[x-.269,4.189,23.467],c);
      inside.panel(x,4.101,1.354,.536,.196,c);
    }
    inside.panel(16.02*s,3.964,1.354,3.718,.078,accent,lamp);
    const base=work.plane((x,z,y)=>[x,y,z]);
    for(let i=0;i<3;i++){
      base.panel(16.04*s,22.901+i*1.432,-.024,3.839,1.391,i%2?lapis:0x294867);
    }
    // The island-facing parapet turns the corners of the service deck.
    inside.panel(16.014*s,.137,4.427,3.912,.452,lapis);
    inside.panel(16.014*s,.921,4.427,3.912,.147,brass,metal);
    for(const d of sides)inside.plaque((16.014+d*1.813)*s,.509,4.362,.159,1.189,.155,bronze);
    const end=work.plane((z,y,d)=>[s*(18.071+d),y,z]);
    for(const z of [20.829,21.347,21.872]){
      end.panel(z,4.324,0,.444,7.95,z===21.347?glass:bronze,crystal);
      end.panel(z,4.343,.021,.073,7.86,accent,lamp);
    }
  }
}

function cityBanks(scene,eco,state){
  const seals={value:new Float32Array(6)};
  const material=new T.MeshLambertMaterial({side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.uniforms.seals=seals;
    const bridge='varying vec3 enamel,shine;\n';
    shader.vertexShader=bridge+'attribute vec4 finish; uniform float seals[6];\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 pigment=finish.rgb/255.;
        enamel=pigment*pigment;
        float glow=finish.w==5.?1.:finish.w==2.?.179:finish.w==1.?.19:.082;
        if(finish.w==2.){
          float pane=position.x*.024+position.y*.182+position.z*.024;
          float reflection=smoothstep(.71,.91,sin(18.36*pane));
          enamel*=.518+.11*sin(pane*6.28)+.229*reflection;
        }
        if(finish.w>=6.){
          float passed=seals[int(finish.w)-6];
          glow=.096+.664*passed;
          enamel*=.072+.928*passed;
          enamel*=enamel;
        }
        shine=enamel*glow;
      `);
    shader.fragmentShader=bridge+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        diffuseColor.rgb*=enamel;
        totalEmissiveRadiance+=shine;
      `);
  };
  material.customProgramCacheKey=()=>'city-banks';
  function mesh(name,build){
    const work=workshop(eco);
    build(work,eco);
    const geometry=work.geometry();
    // The drafting workshop stores inward normals.
    const normal=geometry.attributes.normal.array;
    for(let i=0;i<normal.length;i++)normal[i]=-normal[i];
    const panel=new T.Mesh(geometry,material);
    panel.name=name;
    scene.add(panel);
    return panel;
  }
  const north=mesh('Seal mosaic · North bank',northBank);
  const south=mesh('Waterfront market · South bank',marketBank);
  let count;
  return (p,view)=>{
    const x=Math.abs(p.x);
    // Remote shots supply the camera position. Rail shots use the
    // departure position throughout, including after leaving the Centre.
    north.visible=view==='rail'||x<115&&(p.z< -16||x>18&&p.z<21||p.y>8);
    south.visible=x<86&&(p.z>17.6||x>18&&p.z>4||p.y>12);
    if(north.visible&&count!==state.seals?.length){
      count=state.seals?.length;
      for(const [i,place] of valleys.entries())seals.value[i]=+(cleared(state,place)===3);
    }
  };
}

// One draw for both rooftop displays. Each star traces a short golden
// trail on the way up, then drifts outward under gravity as the light dims.
function fireworks(group,champion,eco) {
  const shape=new T.Shape();
  for(let i=0;i<10;i++){
    const a=i*tau/10,r=i%2?.46:1;
    shape[i?'lineTo':'moveTo'](-r*Math.sin(a),r*Math.cos(a));
  }
  shape.closePath();
  const rays=eco?10:20,trail=eco?3:5;
  const burst=new T.InstancedMesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false
  }),rays*trail*2);
  burst.name='Rooftop fireworks';
  burst.visible=false;
  burst.material.forceSinglePass=true;
  burst.instanceMatrix.setUsage(T.DynamicDrawUsage);
  burst.boundingSphere=new T.Sphere(new T.Vector3(0,12.4,-20.3),16.7);
  group.add(burst);
  const mark=new T.Object3D();
  const amber=new T.Color(gold),blue=new T.Color(cyan),white=new T.Color(0xfff9d4);
  for(let i=0;i<burst.count;i++){
    const k=i%trail;
    const c=champion&&Math.floor(i/trail)%2?blue:k?amber:white;
    burst.setColorAt(i,c.clone().multiplyScalar(1-.17*k));
  }
  return t=>{
    const time=t%23-1.6;
    burst.visible=time>0&&time<5.4;
    if(!burst.visible)return;
    let n=0;
    for(const s of sides)for(let i=0;i<rays;i++){
      const a=i*tau/rays,dx=Math.sin(a),dy=Math.cos(a);
      for(let j=0;j<trail;j++){
        const age=time-(s===1?.59:0)-.071*j;
        const u=Math.max(0,age-1.27);
        const fall=u*u*.49;
        const radius=u*(i%2?.81:1.26);
        const grow=T.MathUtils.smoothstep(age,0,1.27);
        const fade=1-T.MathUtils.smoothstep(u,1.5,2.95);
        const size=fade*grow*(j===0?.261:.142-.018*j);
        mark.position.set(s*10.79+dx*radius,10.64+2.17*grow+dy*radius-fall,-20.3+.32*Math.sin(a*3));
        mark.rotation.z=s*(a+u*.88);
        mark.scale.setScalar(size);
        mark.updateMatrix();
        burst.setMatrixAt(n++,mark.matrix);
      }
    }
    burst.instanceMatrix.needsUpdate=true;
  };
}

function mechanisms(scene,eco,state) {
  const group=new T.Group();
  scene.add(group);
  const display=state.semi||state.champion?fireworks(group,state.champion,eco):null;
  const goldMetal=new T.MeshStandardMaterial({color:0xfabe60,metalness:.6,roughness:.28});
  // Only the top half is glazed. A full sphere cuts through the final hall.
  const domeShape=new T.SphereGeometry(1,48,12,0,tau,0,Math.PI/2);
  const pigment=[], ribs=new T.Color(brass), glazing=new T.Color(glass);
  for(let i=0;i<domeShape.attributes.position.count;i++) {
    pigment.push(...((i%49)%4===0?ribs:glazing).toArray());
  }
  domeShape.setAttribute('color',new T.Float32BufferAttribute(pigment,3));
  const dome=new T.Mesh(domeShape,new T.MeshStandardMaterial({vertexColors:true,metalness:.43,roughness:.18}));
  dome.scale.set(6.52,4.35,4.98);
  dome.position.set(0,8.35,-23.9);
  dome.name='Tournament dome';
  dome.castShadow=true;
  scene.add(dome);
  const outer=new T.Mesh(new T.TorusGeometry(2.94,.142,8,56),goldMetal);
  outer.position.set(0,10.34,-19.52);
  outer.name='Astrolabe';
  const inner=new T.Mesh(new T.TorusGeometry(2.47,.077,8,48),goldMetal);
  inner.position.copy(outer.position);
  group.add(outer,inner);
  const hand=new T.BoxGeometry(1,1,1).translate(0,.5,0);
  const hands=new T.InstancedMesh(hand,goldMetal,4);
  hands.name='Synchronized clocks';
  hands.boundingSphere=new T.Sphere(new T.Vector3(23.6,6.6,0),8.6);
  hands.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(hands);
  const drops=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
    new T.MeshBasicMaterial({color:0x80eaff,toneMapped:false}),eco?54:144);
  drops.name='Fountain spray';
  const dummy=new T.Object3D();
  const clock=new T.Object3D();
  // One bound for the complete trajectories, not just the first frame.
  drops.boundingSphere=new T.Sphere(new T.Vector3(12.24,2,19.09),5.2);
  drops.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(drops);
  return (t,p,view)=>{
    group.visible=Math.abs(p.x)<52||view==='rail';
    // Keep the skyline over the mosaic without updating distant clocks,
    // fireworks or spray while the player is in the valley.
    dome.visible=group.visible||Math.abs(p.x)<115&&(p.z< -16||p.y>8);
    if(!group.visible)return;
    display?.(t);
    outer.rotation.y=Math.sin(.64*t)*.54;
    inner.rotation.x=Math.sin(.47*t+.9)*.79;
    for(let i=0;i<4;i++){
      const minute=i%2, tower=i>1, scale=tower?.64:1;
      clock.position.set((tower?19.06:28.32)-minute*.16,tower?9.31:3.64,0);
      clock.scale.set(.128*scale,(minute?2.06:1.54)*scale,.12*scale);
      clock.rotation.set(0,-Math.PI/2,minute?-3.19-t*Math.PI/30:-.49-t*Math.PI/360,'YXZ');
      clock.updateMatrix();
      hands.setMatrixAt(i,clock.matrix);
    }
    hands.instanceMatrix.needsUpdate=true;
    drops.visible=Math.hypot(p.x-12,p.z-19)<36;
    if(!drops.visible)return;
    const steps=drops.count/18;
    for(let i=0;i<drops.count;i++){
      const a=Math.floor(i/steps)*tau/6;
      const k=(i/steps+t*1.18)%1;
      const radius=.68+.42*k;
      const x=9.18+3.065*Math.floor(i/(6*steps))+radius*Math.cos(a);
      const z=19.09+radius*Math.sin(a);
      dummy.position.set(x,2.81+.7*k-2.59*k*k,z);
      dummy.scale.set(.044,.075+.093*k,.046);
      dummy.updateMatrix();
      drops.setMatrixAt(i,dummy.matrix);
    }
    drops.instanceMatrix.needsUpdate=true;
  };
}

// Walkable floor alone cannot detect lintels, display cases, or the pylons
// at the station. Test a few solid envelopes in metres rather than raycasting
// the thousands of individual decorative meshes on every camera move.
function portalCamera() {
  const solids=[],ray=new T.Ray(),hit=new T.Vector3();
  function block(x,z,w,d) {
    solids.push(new T.Box3(new T.Vector3(x-w/2,0,z-d/2),new T.Vector3(x+w/2,7,z+d/2)));
  }
  for(const s of sides) {
    // At the three portals, the 7.4 m opening narrows to a 6.8 m walking lane.
    for(const k of sides) {
      block(s*18.49,k*5.45,1.38,3.54);
      block(s*23.93,k*6.79,10,.66);
    }
    block(s*5.45,-18.49,3.54,1.38);
    block(s*6.79,-23.93,.66,10);
    block(s*28.88,0,.91,13.2);
    block(6+s*2.35,-14.86,.8,1);
    block(s*18.39,quayZ+3.71,.82,.59);
  }
  block(0,-28.82,13.2,1.48);
  block(-28.19,0,1.67,2.77);
  block(28.56,0,1.5,4.59);
  return (p,eye)=>{
    if(Math.abs(p.x)>43)return;
    // Ease down ahead of the north rail, the halls, or the bridge arches.
    // The lowest crossbar hangs at 4.70 m over the station entrance.
    const proximity=Math.max(Math.abs(eye.x)-13,Math.abs(p.x)-13,-eye.z-10,-p.z-10);
    const falloff=Math.max(0,Math.abs(p.x)-36);
    eye.y=Math.min(eye.y,4.39+2.6*(Math.max(0,3.9-proximity)+falloff));
    ray.origin.set(p.x,1.6,p.z);
    ray.direction.subVectors(eye,ray.origin);
    let range=ray.direction.length();
    ray.direction.normalize();
    for(const box of solids) {
      if(box.containsPoint(ray.origin)||!ray.intersectBox(box,hit))continue;
      range=Math.min(range,Math.max(.06,ray.origin.distanceTo(hit)-.16));
    }
    ray.at(range,eye);
  };
}

export function buildMetropolis({add,addLabel,scene,state,eco}) {
  const garden=orchard(scene,eco);
  function wall(x,z,angle){return {...facade(add,addLabel,x,z,angle),garden};}
  paving(add,state,eco);
  const front=wall(0,-18);
  hall(front,7);
  const galleries=[gallery(scene,front,7,eco,state)];
  arena(front,state,eco);
  for(const s of sides){
    const side=wall(s*18,0,-s*Math.PI/2);
    const index=s<0?3:4;
    hall(side,index);
    galleries.push(gallery(scene,side,index,eco,state));
    roofline(side,s>0,eco);
    promenade(side,eco,s>0);
    waterside(wall,side,s,eco);
  }
  shops(wall(0,18,Math.PI),eco);
  const banks=cityBanks(scene,eco,state);
  const animate=mechanisms(scene,eco,state);
  const foliage=garden.finish(scene,'Jardin suspendu');
  function update(t,p,view,dt,night=0,eye=p){
    foliage(t,night,eye.x*eye.x+eye.z*eye.z);
    banks(p,view);
    animate(t,p,view);
    for(const draw of galleries)draw(t,p,view);
  }
  return {update,limitCamera:portalCamera()};
}
