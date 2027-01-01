import * as T from 'three';
import { cityLetters } from './StarMedia.js';
import { posters } from '../content/StarPosters.js';
import { onExhibitClose } from './CampaignResources.js';

const teal=0x116769,enamel=0xefe9d5,frame=0x203547,gold=0xd2a561;
const sea='#006968',paper='#fff6d8',red='#bc2940';
const badge=[0,137,241,241],up=[251,137,234,241],plate=[491,137,526,103];
const banner=[0,0,1024,130],hours=[491,249,526,122];
const cards=[5,4,0,3,7,9,1,2,6,8];
const print=i=>[1+i%5*204,382+Math.floor(i/5)*318,202,311];
const ink='#152835';
const side=[-1,1];

// The little shell appears on the street canopy and both sides of the
// projecting light box. Nothing in the window represents a new card.
function shell(ctx,cx,cy,r){
  ctx.save();
  ctx.translate(cx,cy);ctx.scale(r,r);
  const ellipse=(x,y,a,b,angle,color)=>{
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.ellipse(x,y,a,b,angle,0,Math.PI*2);
    ctx.fill();
  };
  ellipse(0,0,1,1,0,paper);
  ellipse(0,0,.948,.948,0,sea);
  ellipse(0,0,.852,.852,0,paper);
  ellipse(.536,-.304,.244,.191,-.55,sea);
  ellipse(.603,-.359,.036,.036,0,paper);
  for(const s of side){
    ellipse(.278,s*.441,.248,.111,s*.843,sea);
    ellipse(-.424,s*.355,.162,.098,-s*.59,sea);
  }
  ellipse(-.556,.025,.202,.078,-.196,sea);
  ellipse(-.045,0,.586,.466,0,paper);
  ellipse(-.045,0,.537,.41,0,sea);
  ctx.strokeStyle=paper;ctx.lineWidth=.037;
  ctx.beginPath();
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,dx=Math.cos(a),dy=Math.sin(a);
    const x=-.04+.287*dx,y=.211*dy;
    if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    ctx.moveTo(-.04+.536*dx,.41*dy);ctx.lineTo(x,y);
  }
  ctx.lineTo(.247,0);ctx.stroke();
  ellipse(-.04,0,.12,.12,0,'#ffd77d');
  ctx.restore();
}

function paint(ctx,jp,images){
  const block=([x,y,w,h],color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  const text=(s,x,y,px,color,width)=>{
    ctx.font=`900 ${px}px CityJP, Arial, sans-serif`;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
    ctx.fillText(s,x,y,width);
  };
  block([0,0,1024,1024],ink);
  block(banner,sea);block([0,5,1024,3],paper);block([0,121,1024,3],paper);
  shell(ctx,79,64,53);
  text(jp?'ゲーム':'JEUX',281,64,88,paper,268);
  block([435,28,2,76],paper);
  text('BOUTIQUE DE CARTES',679,53,43,paper,426);
  text(jp?'カードショップ   ·   DUEL':'CARTES   ·   TOURNOIS',677,94,23,'#ffde87',401);
  block([913,13,100,103],red);text('2F',962,62,54,paper,83);
  block(badge,paper);shell(ctx,120,258,116);
  block(up,red);text('2F',366,227,111,paper,192);text(jp?'ゲーム':'JEUX',368,329,56,paper,202);
  block(plate,sea);text('↑  BOUTIQUE  •  1ᵉʳ',752,189,49,paper,463);
  block(hours,red);text(jp?'営業中   •   OUVERT':'OUVERT',753,308,54,paper,477);
  images.forEach((art,i)=>{
    const dst=print(i),[x,y,w,h]=dst;
    block(dst,ink);
    if(art)ctx.drawImage(art,x+2,y+2,w-4,h-4);
  });
}

function printMesh(scene,eco,exhibits){
  const cv=globalThis.document?.createElement('canvas'),ctx=cv?.getContext('2d');
  const pos=[],data=[],uv=[],idx=[];
  if(ctx)cv.width=cv.height=eco?512:1024;
  function panel(x,y,z,w,h,rect,dir=0,type=0){
    const base=pos.length/3, [u,v,r,b]=rect;
    for(const dy of side)for(const dx of side){
      pos.push(x-(dir?0:dx*w*.5),y+dy*h*.5,z-dir*dx*w*.5);
      uv.push((u+r*.5+dx*(r*.5-2))/1024,1-(v+b*.5-dy*(b*.5-2))/1024);
      data.push(type,dx,dy);
    }
    idx.push(base,base+1,base+2,base+2,base+1,base+3);
  }
  function finish(){
    if(!ctx)return;
    const map=new T.CanvasTexture(cv);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=eco?1:6;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('pane',new T.Float32BufferAttribute(data,3));
    g.setIndex(idx);
    const uniforms={sheet:{value:map},open:{value:0},night:{value:0}};
    const mat=new T.ShaderMaterial({uniforms,toneMapped:false,
      vertexShader:`
        attribute vec3 pane;
        uniform float open;
        varying vec2 pic;
        varying vec3 type,direction;
        void main(){
          vec3 point=position;
          if(abs(pane.x)==1.)point.x+=pane.x*open*.717;
          direction=cameraPosition-point;
          pic=uv;type=pane;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
        }`,
      fragmentShader:`
        varying vec2 pic;
        varying vec3 type,direction;
        uniform sampler2D sheet;
        uniform float night;
        void main(){
          vec3 col=texture2D(sheet,pic).rgb;
          if(abs(abs(type.x)-1.)<.1){
            vec2 q=type.yz;
            float band=abs(q.y+.13);
            if(abs(q.x)<.935&&abs(q.y)<.969&&band>.043){
              float bar=abs(q.x-type.x*.763);
              if(bar>.049||abs(q.y+.087)>.14){
                vec3 r=normalize(direction);
                float glint=fract(r.x*.91+r.y*.56+q.x*.108+q.y*.064);
                if(glint<.745||glint>.79)discard;
                col=vec3(.44,.62,.68);
              }else col=vec3(.92,.56,.19);
            }else col=band<.043?vec3(.83,.79,.64):vec3(.016,.049,.062);
          }
          if(type.x>1.5){
            vec3 d=normalize(direction);
            float f=1.-abs(d.z);
            float gloss=pow(max(0.,cos(15.*(d.x-.48*d.y)+type.y+type.z*.55)),24.);
            col=col*(.98-.17*night)+(.065+.48*f*f+gloss*.081)*vec3(.51,.76,.98);
          }
          gl_FragColor=vec4(col,1.);
          #include <colorspace_fragment>
        }`});
    const mesh=new T.Mesh(g,mat);
    mesh.name='Boutique · enseigne, vitrines et porte coulissante';
    mesh.visible=false;
    scene.add(mesh);
    let stopped=false,loaded=false;
    onExhibitClose(map,()=>{stopped=true;});
    ctx.scale(cv.width/1024,cv.height/1024);
    const image=async i=>{
      const url=posters[i]?.icon;
      if(!url||!globalThis.Image)return;
      const pic=new Image();
      pic.src=url;
      try{await pic.decode();return pic;}catch{return;}
    };
    const ready=Promise.all([cityLetters(),...cards.map(image)]).then(([jp,...images])=>{
      if(stopped)return;
      paint(ctx,jp,images);map.needsUpdate=true;
      loaded=mesh.visible=true;
    });
    exhibits?.push(ready);
    return (eye,night,amount)=>{
      uniforms.open.value=amount;
      uniforms.night.value=night;
      mesh.visible=loaded&&Math.abs(eye.x-10)<64&&eye.z>-67&&eye.z<22;
    };
  }
  return {panel,finish};
}
export function hobbyShop(scene,add,eco,exhibits,{x}){
  const {panel,finish}=printMesh(scene,eco,exhibits);
  const box=(a,b,c,w,h,d,paint,lit=false)=>add('box',a,b,c,w,h,d,paint,0,lit);
  // A lit canopy and a blade sign can be read from either end of the arcade.
  box(10.49,4.374,18.16,12.81,1.043,.305,frame);
  box(10.49,4.925,18.096,12.86,.078,.469,gold);
  box(10.49,4.264,19.294,12.78,1.232,2.12,teal);
  panel(10.49,4.38,17.982,12.57,1.005,banner);
  box(6.09,6.42,19.074,.167,3.54,1.74,teal);
  for(const s of side){
    panel(6.09+s*.088,7.22,19.074,1.596,1.615,badge,s);
    panel(6.09+s*.088,5.566,19.074,1.599,1.61,up,s);
    box(6.09,6.423+s*1.76,19.08,.246,.064,1.787,enamel);
    box(6.09,6.423+s*1.62,20.05,.094,.093,1.12,frame);
  }
  // Existing local Tournament Deck cards, shown at their printed proportions.
  const window=(cx,z,width,n,first)=>{
    box(cx,1.63,z+.233,width,3.17,.303,frame);
    box(cx,.393,z-.029,width,.721,.33,teal);
    box(cx,.379,z-.219,width*.8,.052,.059,gold);
    for(const s of side)box(cx+s*(width*.5-.057),1.642,z-.063,.114,3.27,.303,enamel);
    const step=(width-.241)/n;
    for(let i=0;i<n;i++){
      const center=cx+(i-(n-1)*.5)*step;
      for(let j=0;j<2;j++){
        const w=Math.min(.737,step*.89),h=w*1.462,y=1.38+1.182*j;
        box(center,y,z-.017,w+.059,h+.052,.066,0x897041);
        panel(center,y,z-.054,w,h,print((first+i+j*n)%cards.length),0,2);
      }
    }
    for(const y of [.774,1.966,3.163]){
      box(cx,y,z-.064,width-.14,.058,.346,gold);
      box(cx,y-.04,z-.186,width-.21,.024,.044,0xffe7ac,true);
    }
  };
  window(5.262,18.29,2.176,2,0);
  window(10.49,19.989,3.96,5,4);
  window(14.79,19.989,3.96,5,9);
  // The door has a solid surround. Both sliding glass panels and their
  // handles are animated in the same shader as the static prints.
  for(const s of side){
    const j=x+s*.823;
    box(j,1.626,19.478,.168,3.256,2.924,teal);
    box(j,1.61,18.001,.13,3.221,.105,enamel);
    box(x+s*.763,1.49,18.045,.037,2.934,.054,0xf5c67a,true);
    panel(x+s*.361,1.378,18.012,.721,2.75,plate,0,s);
    box(x+s*.698,1.74,19.87,.046,.048,2.06,gold);
    if(!eco)for(let k=0;k<8;k++)box(j,1.698,18.35+k*.29,.19,2.86,.035,0xdec99d);
  }
  box(x,2.975,18.036,1.47,.473,.123,frame);
  panel(x,2.975,17.962,1.427,.414,plate);
  box(x,1.64,20.819,1.51,3.27,.108,0xb47448);
  box(x,2.612,20.68,1.28,.431,.091,teal);
  panel(x,2.612,20.628,1.24,.386,hours);
  box(x,.042,18.298,1.58,.084,.631,0x97344c);
  for(let i=0;i<10;i++){
    box(x,.128+i*.155,18.716+i*.226,1.485,.17,.24,0xbe8a5a);
    box(x,.209+i*.155,18.622+i*.226,1.465,.019,.068,0xffcf82,true);
  }
  // Rails, sliding panes and a few planter boxes over the shop and market.
  for(const s of side)for(const y of [5.28,7.056]){
    box(s*11.52,y,20.223,12.76,.089,.092,frame);
    box(s*11.52,y-.164,20.234,12.76,.033,.075,enamel);
    if(eco)continue;
    for(let i=-7;i<=7;i++){
      const cx=11*s+.966*i;
      if(Math.abs(cx)<5.22)continue;
      if(cx>14&&cx<16)continue;
      box(cx,y-.176,20.108,.039,.434,.057,frame);
      if((i*s+y|0)%4)continue;
      box(cx+.11,y+.014,20.036,.76,.201,.217,0xab5b46);
      for(let j=-1;j<2;j++)add('rock',cx+.11+j*.214,y+.167,20.018,.157,j?.119:.197,.153,j?0x47754f:0x859440);
    }
  }
  const update=finish();
  let amount=0;
  return (p,eye,view,dt,night,reduced)=>{
    const target=view==='walk'&&Math.abs(p.x-x)<.701&&p.z>=15.45&&p.z<18?1:0;
    amount=reduced?target:T.MathUtils.damp(amount,target,8,Math.max(0,dt));
    update?.(eye,night,amount);
    return amount;
  };
}
