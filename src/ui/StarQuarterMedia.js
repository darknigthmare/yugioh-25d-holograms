import { outposts } from '../content/StarCircuit.js';
import { posters } from '../content/StarPosters.js';
import { valleys } from '../content/StarValley.js';

// Reuse the city's display atlas and the actual lists of each opponent.
// The final 512 pixels to the right and below the plaza are for the bay.
const land=i=>[1540+i%3*168,4+Math.floor(i/3)*248,163,239];
const feature=i=>[1540+i*127,502,123,181];
const strip=i=>[1540,698+i*101,502,95];
const flag=i=>[1540+i*127,1520,121,368];
const glyph=i=>[1540+i*84,1901,80,138];
// Official short titles in the same west-to-east order as the cards.
export const fieldNames=['闇','海','荒野','草原','森','山'];
const headline=i=>[4+i*381,1541,375,135];
const windowBay=i=>[4+i*217,1690,211,352];
const sides=[-1,1];
const white='#fbfaf3',ink='#0b2338',blue='#116496',red='#b21429',jade='#00675b';
const stations=[
  ['灯籠港','PORT','M01','#9a372c'],['西谷','VALLÉE OUEST','M02','#a65a14'],
  ['東谷','VALLÉE EST','M04','#056760'],['ガラス庭園','JARDINS','M05','#308251']
];

export const shoreImages=[...valleys.map(area=>area.src),...outposts.map(v=>posters[v.index]?.icon)];

// Each case is fitted halfway between successive sluice spouts, facing
// the station. The player can identify a card, its title and three seals.
function panels(){
  const panels=[];
  for(const s of sides)for(const d of sides)for(let j=0;j<3;j++){
    const i=(s>0?3:0)+(d>0?j:2-j);
    panels.push({x:s*54+d*4.68,z:-24.695-j*4.43,yaw:-d*1.08,i,front:.149,back:-.512});
  }
  return panels;
}
export const fieldPanels=panels();

export function shoreDisplays({screen,club,ad,card,poster}){
  const half=Math.PI/2;
  // The registration desk and hobby shop share the existing physical
  // cards and letterpress. No new artwork or texture download.
  screen(78.55,9.42,23.722,6.127,2.035,0,club,true);
  screen(99.486,6.273,28.974,5.753,2.246,-half,poster,true);
  screen(91.029,3.682,18.176,1.151,6.12,half,ad(7),true);
  screen(99.641,1.086,47.87,1.123,1.896,-half,windowBay(5),true);
  screen(99.641,1.086,49.29,1.123,1.896,-half,windowBay(6),true);
  if(card){
    for(const s of sides){
      screen(82.54+s*4.584,1.729,24.337,1.103,1.621,0,card(s<0?5:2));
      screen(99.596,10.867,36.732+2.271*s,3.722,5.453,-half,card(s<0?1:0),true);
      screen(100.776,9.074,46.94+1.654*s,2.642,3.894,-half,card(s<0?6:7),true);
    }
    for(let i=0;i<6;i++)for(let j=0;j<2;j++){
      const z=34.599+i*.825,y=1.293+j*.831;
      screen(99.762,y,z,.431,.628,-half,card((j*6+i+2)%8));
    }
  }
  for(const {x,z,i,yaw,front,back} of fieldPanels){
    const s=Math.sin(yaw),c=Math.cos(yaw);
    screen(x+front*s,2.846,z+front*c,1.757,2.573,yaw,land(i),true);
    screen(x+back*s,2.846,z+back*c,1.757,2.573,yaw+Math.PI,land(i));
    const u=Math.sign(s)*1.568;
    screen(x+u*c+.029*s,3.988,z-u*s+.029*c,.648,1.12,yaw,glyph(i),true);
    screen(x+u*c-.204*s,3.988,z-u*s-.204*c,.648,1.12,yaw+Math.PI,glyph(i));
  }
  // The same enamel seal marks both ends of a route to the aqueduct.
  for(const [i,{x}] of valleys.entries()){
    if(x<0)for(const d of sides)screen(x+d*4.64,6.042,-78.286,.844,1.451,0,glyph(i));
    else screen(x+5.906,1.107,-76.56,.942,1.639,0,glyph(i),true);
    screen(Math.round(x/8.64)*8.64,4.319,-94.106,1.396,2.391,0,glyph(i),true);
  }
  for(const s of sides){
    const east=s>0,mid=s*120;
    const west=east?2:0,index=east?3:0;
    for(const dir of sides){
      const i=west+ +(dir>0);
      // The public title is readable even when the portrait is seen edge on.
      const z=dir>0?11:-7;
      screen(s*143.257,4.474,z,6.06,1.079,-s*half,strip(i));
      screen(s*143.236,7.438,z,4.76,.897,-s*half,strip(6+ +east));
      // Opposite signs on the columns face the station square. Their
      // lower edge is well above the pedestrian path behind the planter.
      const u=mid+dir*11.972;
      screen(u,5.19,-17.939,.928,3.988,0,flag(i),true);
      screen(mid+7.299*dir,5.548,-13.682,4.709,1.584,0,dir<0?headline(index):club,true);
      // Two tall signs fitted to the screen wall of the ticket desks.
      screen(mid+dir*3.154,2.089,-17.898,.72,3.376,0,ad(dir>0?1:0),true);
      // The same real cards that the rival showcases in the conversation.
      screen(mid+dir*9.094,3.588,17.936,2.658,3.897,Math.PI,feature(i),true);
      screen(mid+dir*9.094,5.979,17.924,2.912,.558,Math.PI,strip(6+ +east));

      const first=mid+dir*7.37,second=mid+dir*16.91;
      for(const [x,front,outer] of [[first,-22.94,0],[second,-23.48,1]]){
        const floors=outer&&dir===s?3:outer||dir<0?2:1;
        for(let j=0;j<floors;j++)for(let k=-1;k<=1;k++){
          const pane=(k+1+j*2+outer+ +east)%5;
          screen(x+1.84*k,5.56+j*2.35,front+.278,1.219,1.591,0,windowBay(pane));
        }
        // Keep muntins, an open counter and a glass door in front.
        for(let k=-2;k<=2;k++)if(k!==dir){
          screen(x+1.087*k,1.75,front+.256,.94,1.741,0,windowBay(east?4:3));
        }
        if(outer)screen(x+dir*3.188,5.84,front+1.466,1.044,4.472,0,flag(i),true);
      }
    }
    // A glazed vending cabinet, set into the gap between the shops.
    screen(mid-s*12.01,1.088,-21.848,1.117,1.882,0,windowBay(5),true);
    screen(mid+s*12.01,1.088,-21.848,1.117,1.882,0,windowBay(6),true);
    screen(mid,3.418,-19.703,4.16,.842,0,strip(4+ +east),true);

    // The waterfront pavilion is also seen from the ferry. Use the same
    // rival cards on the exhibition wall and keep the corners clear.
    if(east){
      screen(74.842,12.029,19.56,5.314,7.823,-half,feature(west+1),true);
      screen(74.321,4.913,19.65,6.557,1.261,-half,strip(7),true);
      screen(82.57,4.333,15.236,8.461,2.837,Math.PI,club,true);
    }else{
      screen(-75.229,12.76,20.15,5.314,7.823,half,feature(west+1),true);
      screen(-75.162,4.913,20.15,7.421,1.378,half,strip(6),true);
      screen(-77.606,11.86,24.779,3.456,5.068,0,land(1),true);
      screen(-85.55,4.333,15.283,7.641,2.562,Math.PI,club,true);
    }

    const centre=s*54;
    const station=east?2:1;
    screen(centre,5.46,-15.363,3.413,1.17,Math.PI,headline(station));
    // The river school shows the three Field Spells on its side of
    // the aqueduct, in the same order as the walk from west to east.
    for(const dir of sides){
      const outer=dir===s;
      screen(centre+dir*7.299,5.548,-13.682,4.709,1.584,0,outer?club:headline(station),true);
      screen(centre+dir*4.398,2.646,-20.25,1.12,4.8,-dir*half,ad(1),true);
      screen(centre+dir*4.398,2.646,-41.55,1.12,4.8,-dir*half,ad(4),true);
      // Recessed sponsor strip across the back of the river portal.
      screen(centre,6.88,-44.12+dir*.336,4.733,.927,dir>0?0:Math.PI,strip(6+ +east),true);

      // Direction is fixed in world coordinates, independent of the
      // angle from which the two suspension spans are approached.
      const far=dir*s>0;
      for(const x of [s*46.9,s*73.1]){
        const to=dir>0?Math.PI/2:-Math.PI/2;
        screen(x+dir*.24,5.821,11,4.612,.938,to,far?strip(4+ +east):headline(index),true);
      }
    }
  }
}

export function paintShore({ctx,jp,text,background,icons}){
  const rect=(x,y,w,h,tint)=>background([x,y,w,h],tint);
  icons.forEach((art,i)=>{
    const area=i<6?land(i):feature(i-6);
    if(art)ctx.drawImage(art,...area);
    else background(area,ink);
  });
  outposts.forEach((v,i)=>{
    const [x,y,w]=strip(i);
    const color=i>1?jade:red;
    background(strip(i),ink);
    for(const d of sides)rect(x+w/2+d*(w/2-19),y,11,95,color);
    text(v.title.toUpperCase(),x+w/2,y+47,39,white,425);
  });
  for(const [i,[glyphs,name,tint]] of [
    ['灯籠港','PORT',red],['港市場','MARCHÉ',blue],['植物園','JARDINS',jade],['花屋','FLEURS','#b52857']
  ].entries()){
    const [x,y,w,h]=flag(i);
    background(flag(i),tint);
    const chars=[...(jp?glyphs:name)],step=(h-62)/chars.length;
    chars.forEach((c,j)=>text(c,x+w/2,y+31+(j+.5)*step,Math.min(85,step*.87),white,98,jp));
    for(const dy of [22,h-29])rect(x+15,y+dy,w-30,7,white);
  }
  for(const [i,name] of fieldNames.entries()){
    const [x,y,w,h]=glyph(i),tint='#'+valleys[i].hue.toString(16);
    background(glyph(i),tint);
    rect(x+6,y+6,w-12,h-12,ink);
    const chars=jp?[...name]:[String(i+1).padStart(2,'0')];
    if(chars.length===1)for(const dy of [19,h-23])rect(x+22,y+dy,w-44,4,tint);
    const step=(h-16)/chars.length;
    chars.forEach((c,j)=>text(c,x+w*.5,y+7+(j+.5)*step,chars.length===1?58:49,tint,60,jp));
  }
  for(const [i,[glyphs,name,code,tint]] of stations.entries()){
    const [x,y,w,h]=headline(i);
    background(headline(i),white);
    rect(x,y,105,h,tint);
    rect(x+105,y+h-14,w-105,14,tint);
    text(code,x+53,y+68,38,white,95);
    text(jp?glyphs:name,x+237,y+44,44,ink,248,jp);
    text(jp?name:'MONORAIL',x+237,y+94,33,tint,241);
  }
  for(let i=0;i<4;i++){
    const [x,y,w,h]=strip(4+i),tint=i%2?jade:red;
    background(strip(4+i),i<2?ink:tint);
    const main=i<2?'CENTRE   ·   M03':'DUEL';
    const kanji=i<2?'中央駅':'決闘者大会';
    const start=i<2?x+116:x+150;
    text(jp?kanji:i<2?'GARE':'ARÈNE',start,y+48,52,white,i<2?172:249,jp);
    rect(start+(i<2?97:142),y+18,3,h-36,white);
    text(main,x+w-(i<2?143:102),y+48,i<2?39:47,i<2?'#ffcf68':white,i<2?241:175);
  }
  for(let i=0;i<7;i++){
    const [x,y,w,h]=windowBay(i);
    const tint=i<2?'#193950':i===2?'#78292d':i===3?'#74452f':jade;
    background(windowBay(i),tint);
    if(i<5){
      const g=ctx.createLinearGradient(x,y,x+w,y+h);
      g.addColorStop(0,i===0?'#99b6bb':'#ffe6b4');
      g.addColorStop(.65,i===0?'#355972':'#af8167');
      g.addColorStop(1,tint);
      rect(x+7,y+6,w-14,h-12,g);
      if(i<3){
        for(let j=0;j<13;j++)rect(x+9,y+13+11*j,w-18,5,i?'#754d3b88':'#163462a6');
        rect(x+7,y+156,w-14,6,'#183142');
        for(const d of sides)rect(x+w/2+d*81-16,y+11,31,h-22,'#17171b4a');
      }else{
        for(let j=0;j<4;j++){
          const top=y+131+j*65;
          for(let k=0;k<8;k++){
            const l=top-(21+(j+k)%3*8);
            const c=['#e87c38','#f1cd7a','#4e9991','#ffe9b5','#963924'][(i+j+k)%5];
            rect(x+16+23*k,l,17,top-l,c);
            rect(x+16+23*k,l+9,17,11,'#ffffff8a');
            rect(x+20+23*k,l-5,8,7,c);
          }
          rect(x+6,top,w-12,9,'#29212b');
        }
      }
      rect(x+11,y+9,w-22,5,'#fff6d8');
      continue;
    }
    const hue=i===5?red:blue;
    background(windowBay(i),hue);
    text(jp?'自動販売機':'BOISSONS',x+w/2,y+28,31,white,182,jp);
    rect(x+9,y+53,w-18,159,white);
    for(let j=0;j<3;j++)for(let k=0;k<8;k++){
      const left=x+k*23+17,top=y+61+j*51;
      const tint=[red,blue,'#a5cf46',jade,'#ee782c'][(3*i+k+j)%5];
      rect(left,top,15,28,tint);rect(left,top+7,15,8,'#fff8c673');
      rect(left,top+31,15,5,ink);
    }
    rect(x+126,y+219,72,49,ink);rect(x+137,y+225,47,9,'#61ff9a');
    rect(x+23,y+278,163,46,'#172337');rect(x+27,y+277,155,8,'#6e828e');
  }
}
