import * as T from 'three';
import { cityLetters } from './StarMedia.js';
import { onExhibitClose } from './CampaignResources.js';
import { locatorRecord,locatorSlots } from '../content/StarLocator.js';

// One sheet for the entire plaza. Its lower right corner is reserved for
// the café television, which follows the saved tournament ledger.
const cells={
  clock:[0,0,644,154],rail:[0,160,644,149],ticket:[0,315,644,154],
  cafe:[0,475,644,150],cards:[0,631,644,150],models:[0,787,644,150],
  admission:[0,943,644,81],
  java:[652,0,117,505],toys:[775,0,117,505],games:[898,0,117,505],
  red:[1021,0,117,505],meeting:[1144,0,117,505],
  coffee:[1267,0,268,283],menu:[1267,290,268,364],
  ledger:[652,511,494,164],shutters:[652,681,244,338],blinds:[902,681,244,338],
  tv:[1152,681,383,338]
};
const navy='#10273e',rice='#fffaec',marine='#065987',vermillion='#bd2035',ginger='#e8a247';
const coffee='#472224',green='#006354',teal='#74efea';
const sides=[-1,1];

function signPainter(ctx,jp){
  function rect(x,y,w,h,tint){
    ctx.fillStyle=tint;ctx.fillRect(x,y,w,h);
  }
  function text(str,x,y,size,color=rice,width=620,family='sans-serif',align='center'){
    ctx.fillStyle=color;
    ctx.textBaseline='middle';
    ctx.textAlign=align;
    ctx.font=`700 ${size}px ${jp?'CityJP, ':''}${family}`;
    ctx.fillText(str,x,y,width);
  }
  function disc(x,y,r,color){
    ctx.fillStyle=color;
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
  }
  function line(x,y,a,b,w,color){
    ctx.lineWidth=w;ctx.lineCap='round';ctx.strokeStyle=color;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();
  }
  function paint(area,tint,fn){
    const [x,y,w,h]=cells[area];
    ctx.save();ctx.translate(x,y);
    ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    rect(0,0,w,h,tint);
    fn(w,h);
    ctx.restore();
  }
  function emblem(x,y,color){
    for(let i=0;i<5;i++){
      const a=i*Math.PI*.4;
      line(x+43*Math.cos(a),y+43*Math.sin(a),x+27*Math.cos(a+.659),y+27*Math.sin(a+.659),9,color);
      line(x+27*Math.cos(a+.659),y+27*Math.sin(a+.659),x+43*Math.cos(a+1.257),y+43*Math.sin(a+1.257),9,color);
    }
    disc(x,y,11,color);
  }
  const header=(area,tint,title,translation,sub)=>{
    paint(area,tint,(w,h)=>{
      rect(10,9,w-20,4,rice);
      rect(10,h-13,w-20,4,rice);
      rect(492,22,3,h-44,rice);
      text(jp?title:translation,244,h*.5,jp?76:57,rice,435);
      text(sub,563,h*.5,36,rice,109);
    });
  };
  function signs(){
    paint('clock',navy,()=>{
      rect(0,142,644,12,teal);
      disc(77,70,53,rice);disc(77,70,46,navy);
      line(77,70,77,39,7,rice);line(77,70,101,83,7,rice);
      text(jp?'時計広場':'HORLOGE',331,47,63,rice,341);
      text(jp?'PLACE DE L’HORLOGE':'PLACE DES DUELS',330,106,32,'#aceaff',348);
      line(561,108,561,39,9,rice);
      for(const d of sides)line(561,39,561+29*d,67,9,rice);
    });
    paint('rail',rice,()=>{
      rect(0,0,161,149,green);rect(0,136,644,13,green);
      disc(78,74,56,rice);disc(78,74,49,green);
      text('M05',78,76,37,rice,85);
      text(jp?'ガラス庭園':'JARDINS',352,49,57,navy,302);
      text('MONORAIL',352,105,34,green,311);
      line(590,66,526,66,8,navy);
      for(const d of sides)line(590,66,561,66+29*d,8,navy);
    });
    paint('ticket',vermillion,()=>{
      rect(0,113,644,41,navy);
      emblem(81,57,rice);
      text(jp?'決闘者大会':'TOURNOI',340,58,77,rice,373);
      text(jp?'予選':'01',572,58,46,rice,98);
      text('QUALIFICATIONS     /     DUEL',322,135,31,rice,556);
    });
    paint('cafe',coffee,(w,h)=>{
      for(const d of sides){
        rect(13,h/2+d*56,w-26,3,ginger);
        rect(31,h/2+d*49,w-62,1.5,rice);
      }
      text('CAFÉ  DE  L’HORLOGE',322,77,58,'#ffe9c9',580,'Georgia, serif');
    });
    header('cards',marine,'カードショップ','CARTES','1F');
    header('models','#ae3037','模型店','MAQUETTES','1F');
    paint('admission',navy,()=>text(jp?'予選受付   /   INSCRIPTION':'INSCRIPTIONS',320,42,49,rice,576));
    for(const [area,tint,title,fr] of [
      ['java',coffee,'珈琲','CAFÉ'],['toys',marine,'玩具','JEUX'],['games',navy,'大会','DUEL'],
      ['red',vermillion,'予選','DUEL'],['meeting',green,'待合所','CAFÉ']
    ]){
      paint(area,tint,()=>{
        const chars=[...(jp?title:fr)],step=386/chars.length;
        for(const [i,c] of chars.entries())text(c,59,61+step*(.5+i),Math.min(96,step*.86),rice,91);
        for(const y of [27,475])rect(20,y,77,5,rice);
      });
    }
    paint('coffee',coffee,()=>{
      disc(134,141,118,rice);disc(134,141,113,coffee);
      disc(181,141,24,rice);disc(181,141,17,coffee);
      ctx.fillStyle=rice;
      ctx.beginPath();ctx.arc(127,121,52,0,Math.PI);ctx.fill();
      rect(55,179,161,7,rice);
      for(const i of [1,2,3]){
        const x=70+i*28;
        ctx.lineWidth=7;ctx.strokeStyle=ginger;
        ctx.beginPath();ctx.moveTo(x,106);ctx.bezierCurveTo(x-25,74,x+24,94,x,59);ctx.stroke();
      }
      text(jp?'喫茶店':'CAFÉ',134,215,34,rice,131);
    });
    paint('menu',navy,(w,h)=>{
      rect(5,6,w-10,h-12,ginger);rect(9,10,w-18,h-20,'#153e39');
      text(jp?'カフェ':'CAFÉ',134,51,46,rice,195);
      rect(22,86,224,3,ginger);
      const drinks=['EXPRESSO','MOKA','CAFÉ AU LAIT','THÉ VERT','MATCHA','TOAST'];
      for(const [i,t] of drinks.entries()){
        const y=118+35*i;
        text(t,24,y,20,rice,151,'serif','left');
        text([250,390,350,240,310,360][i],243,y,21,'#ffdea2',53,'serif','right');
      }
    });
    paint('ledger',navy,(w,h)=>{
      text(jp?'大会情報':'TOURNOI',171,55,61,rice,274);
      line(25,107,472,107,4,teal);
      text('CARTES  DE  LOCALISATION',246,137,28,'#b1ebff',467);
      rect(352,21,117,70,vermillion);text('TV',411,58,51,rice,86);
    });
    for(const [name,dark] of [['shutters',false],['blinds',true]])paint(name,navy,(w,h)=>{
      const light=ctx.createLinearGradient(0,0,w,h);
      light.addColorStop(0,dark?'#7295ae':'#fff3d3');
      light.addColorStop(.51,dark?'#35567a':'#d99b69');
      light.addColorStop(1,dark?'#152842':'#65413d');
      rect(0,0,w,h,light);
      for(let j=0;j<21;j++)rect(0,8+14*j,w,7,dark?'#131a3255':'#69492e68');
      for(const d of sides)rect(w/2+68*d,0,4,h,'#14283d85');
      rect(0,0,w,9,dark?'#b8e4ed':'#fff0c1');
      rect(0,253,w,85,'#17192a46');
    });
  }
  function television(record){
    const count=record.pieces.length;
    paint('tv','#171f2c',(w,h)=>{
      rect(3,3,w-6,h-6,'#064478');
      rect(3,4,w-6,52,'#112947');
      text(jp?'大会情報':'TOURNOI',83,31,31,rice,145);
      rect(274,7,98,43,vermillion);text('LIVE',323,32,28,rice,81);
      text('ÉDITION   '+String(record.eliminations+1).padStart(2,'0'),211,32,21,'#ffcc7b',101);
      rect(0,56,w,4,teal);
      rect(0,258,w,75,navy);
      for(const [i,slot] of locatorSlots.entries()){
        const l=17+(slot%3)*59,y=slot<3?74:163,held=record.pieces.includes(i);
        rect(l,y,54,81,held?teal:'#7e94b4');
        rect(l+3,y+3,48,75,held?'#126669':'#213950');
        if(held)for(let k=0;k<4;k++)line(l+6,y+k*12+30,l+41,y+k*12+8,3,'#6deadf72');
        text('0'+(i+1),l+27,y+43,29,held?rice:'#a8bdd1',47);
      }
      text(record.knockout===3?'TITRE':count===6?'FINALES':'CARTES',286,102,31,'#afedff',157);
      text(count+' / 6',284,172,54,rice,158);
      text('LOCALISATION',284,223,21,teal,169);
      const stage=record.knockout===3?'CHAMPION':count===0?'INSCRIPTION':count===6?
        ['QUART DE FINALE','DEMI-FINALE','FINALE'][record.knockout]:'QUALIFICATIONS';
      text(stage,190,295,31,'#ffdd8a',344);
      for(let i=0;i<82;i++)rect(0,i*4,w,1,'#00000022');
      const fog=ctx.createRadialGradient(191,169,74,191,169,225);
      fog.addColorStop(0,'#00000000');fog.addColorStop(1,'#040f25a6');
      rect(0,0,w,h,fog);
    });
  }
  return {signs,television};
}

export function printPlaza(scene,eco,state={history:[]},exhibits=[]){
  const canvas=globalThis.document?.createElement('canvas'),ctx=canvas?.getContext('2d');
  if(!ctx)return {panel(){},finish:()=>()=>{}};
  const scale=eco?.5:1,width=1536,height=1024;
  canvas.width=width*scale;canvas.height=height*scale;
  ctx.scale(scale,scale);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=eco?1:4;
  const points=[],indices=[],uv=[];
  const surface=new T.MeshBasicMaterial({map:texture,toneMapped:false});
  function panel(key,x,y,z,w,h,angle=0){
    const [u,v,a,b]=cells[key],n=points.length/3,c=Math.cos(angle),s=Math.sin(angle);
    for(const dy of sides)for(const dx of sides){
      points.push(x+dx*w*.5*c,y+dy*h*.5,z-dx*w*.5*s);
      uv.push((u+a*.5+dx*(a*.5-2))/width,1-(v+b*.5-dy*(b*.5-2))/height);
    }
    indices.push(n,n+1,n+2,n+2,n+1,n+3);
  }
  let live=true,last=-1,paint;
  function refresh(){
    if(!live||!paint||state.history.length===last)return;
    last=state.history.length;
    paint.television(locatorRecord(state));
    texture.needsUpdate=true;
  }
  onExhibitClose(texture,()=>{live=false;});
  exhibits.push(cityLetters().then(ok=>{
    if(!live)return;
    paint=signPainter(ctx,ok);
    paint.signs();
    refresh();
  }));
  function finish(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    const mesh=new T.Mesh(geo,surface);
    mesh.name='Place de l’Horloge · enseignes et résultats';
    scene.add(mesh);
    return range=>{
      mesh.visible=range<(eco?69:93);
      if(range<28)refresh();
    };
  }
  return {panel,finish};
}
