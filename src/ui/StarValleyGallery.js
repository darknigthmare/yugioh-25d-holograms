import * as T from 'three';
import { valleys } from '../content/StarValley.js';
import { cityLetters } from './StarMedia.js';
import { onExhibitClose } from './CampaignResources.js';
import { fieldNames,fieldPanels } from './StarQuarterMedia.js';

const dark=0x172b3b,inox=0x91a6b0,enamel=0x37536b,ivory=0xffecd3;
const height=3.494,width=2.278,y=3.039,z=-88.367;
export const fieldExhibits=valleys.map(place=>({
  place,x:place.x+Math.sign(place.x)*7.52,y,z,width,height,
  art:`/environments/field-art/${place.id}.jpg`
}));

// The same guide is reachable from a station gallery or the reverse of
// the court. Only actual visible panels respond. A screen on the far
// side of a second panel may never steal the closest hit.
export function fieldPick(ray,p){
  const origin=ray.origin,dir=ray.direction;
  if(p.z<=-89&&origin.z<z&&dir.z>.001){
    const t=(z-origin.z)/dir.z;
    if(t>0&&t<12&&Math.abs(origin.y+t*dir.y-y)<height*.5+.147){
      const x=origin.x+t*dir.x;
      return fieldExhibits.find(e=>Math.abs(x-e.x)<e.width*.5+.108)?.place;
    }
  }
  if(p.z< -42||p.z> -17||Math.abs(Math.abs(p.x)-54)>3.01)return;
  let closest=16,result=null;
  for(const {x,z,yaw,i,front,back} of fieldPanels){
    if(Math.abs(x-p.x)>8)continue;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const depth=dir.x*s+dir.z*c;
    if(Math.abs(depth)<.02)continue;
    const t=((x-origin.x)*s+(z-origin.z)*c+(depth<0?front:back))/depth;
    if(t<=0||t>=closest)continue;
    const u=(origin.x+t*dir.x-x)*c-(origin.z+t*dir.z-z)*s;
    const h=origin.y+t*dir.y;
    const plaque=Math.abs(u-Math.sign(s)*1.568)<.508&&Math.abs(h-3.988)<.61;
    if(plaque||Math.abs(u)<=1.11&&h>=.954&&h<=4.54){
      closest=t;
      result=valleys[i];
    }
  }
  return result;
}

function illuminate(ctx,entry,i,jp,art){
  const {place}=entry;
  const accent='#'+place.hue.toString(16);
  ctx.save();
  ctx.translate(i%3*428,Math.floor(i/3)*656);
  const rect=(x,y,w,h,tint)=>{
    ctx.fillStyle=tint;
    ctx.fillRect(x,y,w,h);
  };
  const print=(s,x,y,px,colour,w=296,glyph=false)=>{
    ctx.fillStyle=colour;
    ctx.font=`700 ${px}px ${glyph?'CityJP, ':''}sans-serif`;
    ctx.fillText(s,x,y,w);
  };
  rect(0,0,428,656,'#0e2031');
  rect(9,8,410,402,accent);
  rect(14,12,400,394,'#101928');
  if(art)ctx.drawImage(art,17,12,394,394);
  else print(place.title,51,221,42,accent,321);
  rect(9,412,410,48,accent);
  print(place.title.toUpperCase(),19,448,33,'#0e2031',304);
  if(jp)print(fieldNames[i],332,449,36,'#0e2031',75,true);
  print('MAGIE DE TERRAIN',18,488,20,accent,235);
  print(place.id,314,488,20,accent,96);
  rect(16,499,396,3,'#598199');
  // The text is the existing official rules entry, including losses as
  // well as gains. The long Umi entry must fit without cutting a word.
  const text=place.field.rulesText;
  const words=text.split(' '),lines=[];
  let px=26;
  for(;px>=16;px--){
    ctx.font=`500 ${px}px sans-serif`;
    lines.length=0;
    let line='';
    for(const word of words){
      const next=line?line+' '+word:word;
      if(line&&ctx.measureText(next).width>391){
        lines.push(line);
        line=word;
      }else line=next;
    }
    lines.push(line);
    if(lines.length*(px+4)<=139)break;
  }
  ctx.fillStyle='#f6f7ed';
  lines.forEach((s,j)=>ctx.fillText(s,19,507+px+j*(px+4),391));
  ctx.restore();
}

function pictures({scene,eco,exhibits}){
  const canvas=globalThis.document?.createElement('canvas'),ctx=canvas?.getContext('2d');
  if(!ctx||!globalThis.Image)return;
  const k=eco?.5:1;
  canvas.width=1284*k;canvas.height=1312*k;
  ctx.scale(k,k);
  const atlas=new T.CanvasTexture(canvas);
  atlas.colorSpace=T.SRGBColorSpace;
  atlas.anisotropy=eco?1:4;
  const positions=[],indices=[],uv=[];
  for(const [i,{x}] of fieldExhibits.entries()){
    const n=positions.length/3;
    for(const dy of [-1,1])for(const dx of [-1,1]){
      positions.push(x-dx*width*.5,y+dy*height*.5,z);
      uv.push((i%3+.5+dx*.494)/3,1-(Math.floor(i/3)+.5-dy*.496)/2);
    }
    indices.push(n,n+1,n+2,n+2,n+1,n+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  const exhibition=new T.Mesh(geo,new T.MeshBasicMaterial({map:atlas,toneMapped:false}));
  exhibition.name='Aqueduc · six Magies de Terrain';
  scene.add(exhibition);
  exhibition.visible=false;
  let live=true;
  onExhibitClose(atlas,()=>{live=false;});
  // One upload on the first walk in the northern district. Images that
  // are unavailable retain the official name and effect as a fallback.
  const ready=Promise.all([cityLetters(),...fieldExhibits.map(async e=>{
    const picture=new Image();
    picture.src=e.art;
    try{await picture.decode();return picture;}catch{return null;}
  })]).then(([jp,...art])=>{
    if(!live)return;
    for(const [i,e] of fieldExhibits.entries())illuminate(ctx,e,i,jp,art[i]);
    atlas.needsUpdate=true;
  });
  exhibits?.push(ready);
  return exhibition;
}

// Share the colour and append-only update logic at both ends of a route.
export function sealLamps(scene,title,count){
  const steps=[];
  const indicators=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({toneMapped:false}),count);
  indicators.name=title+' · progression des six Terrains';
  scene.add(indicators);
  const gold=new T.Color(0xffde88),dim=new T.Color(0x274159);
  let length=-1;
  return {
    add(id,matrix){
      indicators.setMatrixAt(steps.length,matrix);
      steps.push(id);
    },
    draw(seen,seals){
      indicators.visible=seen;
      if(!seen||length===(seals?.length??0))return;
      length=seals?.length??0;
      for(const [j,key] of steps.entries())indicators.setColorAt(j,seals?.includes(key)?gold:dim);
      indicators.instanceColor.needsUpdate=true;
    }
  };
}

export function fieldGallery(options){
  const {scene,add,eco}=options;
  const displays=pictures(options);
  const lamps=sealLamps(scene,'Aqueduc',fieldExhibits.length*3);
  const matrix=new T.Matrix4();
  for(const entry of fieldExhibits){
    const {x,place}=entry;
    const box=(dx,dy,dz,w,h,d,c,lit=false)=>add('box',x+dx,y+dy,z+dz,w,h,d,c,0,lit);
    // Behind the rail and below the skyline of the six actual courts.
    box(0,.01,.238,2.649,3.914,.387,dark);
    box(0,1.923,.033,2.833,.129,.474,inox);
    box(0,1.857,-.074,2.539,.048,.155,ivory,true);
    box(0,-1.837,.153,2.66,.138,.526,inox);
    for(const d of [-1,1]){
      box(1.254*d,-1.174,.259,.196,6.214,.349,enamel);
      box(1.255*d,.01,.036,.113,3.664,.124,inox);
      box(1.255*d,.01,-.039,.028,3.484,.04,place.hue,true);
      if(!eco)for(let j=0;j<4;j++)box(1.263*d,-1.36+j*.894,-.038,.072,.077,.081,dark);
      box(1.095*d,2.016,.139,.217,.149,.213,place.hue,true);
    }
    box(0,2.147,.169,1.784,.317,.302,dark);
    for(const [i,key] of place.steps.entries()){
      lamps.add(key,matrix.makeScale(.425,.161,.046).setPosition(x+(1-i)*.549,y+2.146,z-.007));
    }
  }
  return (eye,seals)=>{
    const seen=eye.z<z&&eye.z>z-29;
    if(displays)displays.visible=seen;
    lamps.draw(seen,seals);
  };
}
