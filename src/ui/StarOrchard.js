import * as T from 'three';
import { blossoms,localBreeze } from './StarBreeze.js';

const tau=Math.PI*2;
const atlases=new WeakMap();

// All four gardens use the same eight home-grown botanical motifs.
// The red channel is the value of the underlying pigment. The two
// remaining channels carry light caught by a leaf or a coloured petal.
export function botanicalAtlas(scene,eco){
  if(atlases.has(scene))return atlases.get(scene);
  if(!globalThis.document)return null;
  const n=eco?96:192,canvas=document.createElement('canvas');
  canvas.width=n*4;
  canvas.height=n*2;
  const pen=canvas.getContext('2d');
  if(!pen)return null;
  let seed=914;
  const sample=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  function paint(value,gold=0,flower=0){
    return 'rgb('+Math.round(value)+','+Math.round(gold)+','+Math.round(flower)+')';
  }
  function line(a,b,x,y,width,color){
    pen.beginPath();
    pen.moveTo(a,b);
    pen.lineTo(x,y);
    pen.lineWidth=width;
    pen.strokeStyle=color;
    pen.stroke();
  }
  function leaf(x,y,angle,length,width,v,b=0){
    pen.save();
    pen.translate(x,y);
    pen.rotate(angle);
    // Two different halves delineate the midrib, even in a small mip.
    pen.beginPath();
    pen.moveTo(0,0);
    pen.bezierCurveTo(-width*.73,-length*.2,-width,-length*.55,0,-length);
    pen.lineTo(0,0);
    pen.fillStyle=paint(v,v*.25,b);
    pen.fill();
    pen.beginPath();
    pen.moveTo(0,0);
    pen.bezierCurveTo(width*.78,-length*.2,width,-length*.55,0,-length);
    pen.lineTo(0,0);
    pen.fillStyle=paint(v*.77,v*.03,b*.86);
    pen.fill();
    if(!eco)line(0,0,0,-length*.72,.87,paint(v+29,v*.52,b));
    pen.restore();
  }
  function flower(x,y,r){
    const a=sample()*tau;
    for(let i=0;i<5;i++)leaf(x,y,a+i*tau/5,r,r*.49,225,230);
    pen.beginPath();
    pen.arc(x,y,r*.332,0,tau);
    pen.fillStyle=paint(219,232);
    pen.fill();
  }
  function spray(tile){
    const pink=tile===2, pine=tile===3;
    const trunk=paint(65,62);
    line(100,190,103,34,3.8,trunk);
    for(let j=0;j<7;j++){
      const side=j%2?1:-1;
      const x=101+j*.31,y=171-j*18;
      const dx=side*(21+sample()*19+29*(1-j/7)),dy=-(22+sample()*17);
      const tx=x+dx,ty=y+dy;
      line(x,y,tx,ty,2.4,trunk);
      for(let k=1;k<=5;k++){
        const d=k%2?-1:1;
        const u=x+dx*(k-.5)/5,v=y+dy*(k-.5)/5;
        const offX=side*(3+sample()*11),offY=d*(9+sample()*12);
        line(u,v,u+offX,v+offY,1.3,trunk);
        const angle=Math.atan2(offX,-offY);
        for(let l=-1;l<=1;l++){
          const len=11+sample()*12;
          const light=98+104*(1-v/200)+sample()*59;
          leaf(u+offX*.5,v+offY*.5,angle+l*.765,len,pine?2.54:len*(tile===1?.54:.384),light,pine&&d===-1?174:0);
        }
        if(pink&&sample()>.39)flower(u+offX,v+offY,7+sample()*6);
      }
    }
    for(let j=0;j<14;j++){
      const x=85+sample()*29,y=47+sample()*84;
      leaf(x,y,j%2?-1.31:1.31,23,11,154+sample()*87);
    }
    if(pink)flower(105,41,11);
  }
  for(let tile=0;tile<8;tile++){
    pen.setTransform(n/200,0,0,n/200,tile%4*n,Math.floor(tile/4)*n);
    pen.save();
    pen.beginPath();
    pen.rect(5,5,190,190);
    pen.clip();
    pen.lineCap='round';
    if(tile<4)spray(tile);
    else if(tile===7){
      for(let i=0;i<6;i++){
        const a=(i-2.5)*.436;
        const dx=85*Math.sin(a),dy=-144*Math.cos(a);
        line(100,190,100+dx,190+dy,2.7,paint(130,87));
        for(let j=0;j<10;j++){
          const t=(j+1)/11;
          leaf(100+dx*t,190+dy*t,a+(j%2?1:-1)*.84,58-29*t,11.38,114+92*t);
        }
      }
    }else{
      const grain=tile===6;
      for(let i=0;i<(grain?19:28);i++){
        const x=42+117*sample(),h=49+sample()*107;
        const direction=(x-100)*.53+31*sample()-16;
        pen.beginPath();
        pen.moveTo(x-3,195);
        pen.quadraticCurveTo(x-5,196-h*.746,x+direction,195-h);
        pen.quadraticCurveTo(x+2,196-h*.746,x+4,195);
        pen.fillStyle=paint(75+sample()*131,14+sample()*65);
        pen.fill();
      }
      if(tile!==4)for(let j=0;j<(grain?11:7);j++){
        const x=30+j*(grain?13:21),y=51+sample()*66;
        const dx=sample()*21-10;
        line(x+dx,195,x,y,1.954,paint(174,100));
        if(!grain)flower(x,y,9+sample()*6);
        else for(let k=0;k<8;k++)leaf(x,y-k*3.86,(k%2?1:-1)*.47,13,5,193+k*7,193);
      }
    }
    pen.restore();
  }
  const texture=new T.CanvasTexture(canvas);
  texture.name='Sprigs, petals and blades';
  texture.minFilter=T.LinearMipmapLinearFilter;
  atlases.set(scene,texture);
  return texture;
}

function leaves(map,wind){
  const material=new T.ShaderMaterial({
    uniforms:{time:{value:0},night:{value:0},garden:{value:map},
      gust:wind?.gust||{value:new T.Vector4(1,0,0,1)},gardenSun:wind?.gardenSun||{value:new T.Vector3(.84,.34,.48)}},
    toneMapped:false,side:T.DoubleSide,
    vertexShader:`
      attribute vec4 anchor,span;
      attribute vec4 tone;
      uniform float time,night;
      uniform vec4 gust;
      uniform vec3 gardenSun;
      varying vec2 coord;
      varying vec3 dye,accent,ambient;
      varying float mist;
      void main(){
        float tile=anchor.w;
        coord=(vec2(mod(tile,4.),1.-floor(tile*.25))+uv)/vec2(4.,2.);
        float t=uv.y,angle=span.z,tilt=span.w;
        vec2 axis=vec2(cos(angle),sin(angle));
        vec3 p=anchor.xyz;
        // A branch seen exactly edge-on can shrink to a bright line
        // across empty sky. Fold its tips back into the crown, and clear
        // the lens when a player orbits beside a planter.
        vec3 direction=vec3(-axis.y*cos(tilt),-sin(tilt),axis.x*cos(tilt));
        vec3 eye=(modelViewMatrix*vec4(p,1.)).xyz;
        float distanceToEye=max(length(eye),.01);
        float grazing=abs(dot(normalMatrix*direction,eye))/distanceToEye;
        float focus=smoothstep(.92,2.52,distanceToEye);
        float openness=smoothstep(.017,.123,grazing)*focus;
        t*=openness;
        p.xz+=axis*(uv.x-.5)*span.x*openness+vec2(-axis.y,axis.x)*t*span.y*sin(tilt);
        p.y+=t*span.y*cos(tilt);
        float wind=sin(1.71*time+p.x*.87+p.z*.48)+.45*sin(time*2.52+p.z*2.08);
        float reach=min(span.y,1.72)*t;
        p.xz+=vec2(.034,-.012)*reach*wind*gust.x;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float sun=.51+.49*dot(axis,gardenSun.xz);
        vec3 light=mix(vec3(1.),vec3(.499,.577,.782),night);
        // Leaves are thin. Backlit tips catch sunlight passing through
        // their blades. Thicker stems stay dark. Clouds soften the effect.
        float back=max(0.,-dot(normalMatrix*direction,mat3(viewMatrix)*gardenSun));
        float transmission=back*back*(.27+.73*t)*(1.-gust.y)*(1.-night);
        light*=1.+transmission*vec3(.331,.248,.082)-.081*gust.y;
        dye=tone.rgb*light*(.75+.328*t+.169*sun);
        accent=tile==6.?vec3(1.,.817,.362):tile==3.?vec3(.909,.972,1.)
          :tile==2.?vec3(1.,.764,.817):tone.w<.5?vec3(1.,.464,.417):vec3(1.,.933,.634);
        accent*=light*(.896+.185*t);
        ambient=mix(vec3(.74,.717,.79),vec3(.184,.193,.342),night);
        mist=smoothstep(42.,122.,-mv.z)*.7;
      }`,
    fragmentShader:`
      uniform sampler2D garden;
      varying vec2 coord;
      varying vec3 dye,accent,ambient;
      varying float mist;
      void main(){
        vec4 plant=texture2D(garden,coord);
        if(plant.a<.352)discard;
        // Correct the dark contour after sampling non-opaque mip levels.
        plant.rgb=min(plant.rgb/plant.a,vec3(1.));
        vec3 c=dye*(plant.r*1.099+.196)+vec3(.158,.129,.036)*plant.g;
        c=mix(c,accent,plant.b);
        gl_FragColor=vec4(mix(c,ambient,mist),1.);
      }`
  });
  // Expose the atlas to the scene's existing material disposal pass.
  material.map=map;
  return material;
}

// The geometry buffer contains fixed axes in world space. There are no
// camera-facing sprites. Only the free end of each sprig bends in the wind.
export function orchard(scene,eco,field=0){
  const lots=[[],[],[]];
  const bloom=[];
  let seed=77265;
  const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  function stem(lod,x,y,z,tile,w,h,a,tilt,c,origin=z){
    // Fit the entire swaying branch into the land beyond the path.
    // Avoid even the free tips of the leaves floating across a road.
    if(field&&y+h>.097){
      const north=origin< -76,south=origin> -47;
      const x0=north?3.12:south?(field===54?4.26:.148):12.536;
      const x1=16.48;
      const z0=north?-88.42:south?-46.86:z< -60?-76.8:-56.42;
      const z1=north?-76.11:south?-40.4:z< -60?-63.62:-46.74;
      const right=Math.cos(a),front=Math.sin(a);
      const dx=-front*h*Math.sin(tilt)*Math.sign(x),dz=right*h*Math.sin(tilt);
      const rx=Math.abs(right)*w*.5+.054*Math.min(h,1.72);
      const rz=Math.abs(front)*w*.5+.021*Math.min(h,1.72);
      const fit=Math.min(1,(x1-x0)/(2*rx+Math.abs(dx)),(z1-z0)/(2*rz+Math.abs(dz)));
      x=Math.sign(x)*T.MathUtils.clamp(Math.abs(x),x0+fit*(rx-Math.min(dx,0)),x1-fit*(rx+Math.max(dx,0)));
      z=T.MathUtils.clamp(z,z0+fit*(rz-Math.min(dz,0)),z1-fit*(rz+Math.max(dz,0)));
      h*=fit;
      w*=fit;
    }
    lots[lod].push({x,y,z,tile,w,h,a,tilt,c});
  }
  function crown(x,y,z,r,h,style){
    const pink=style==='rose',pine=style==='pine',oak=style==='oak';
    if(pink&&y>1.634&&r>.38)bloom.push([x,y,z,r]);
    const palette=pink?[0x972d53,0xe44c7e,0xff8bab]:pine?[0x143948,0x23505b,0x397976]
      :oak?[0x145742,0x2b874a,0x75b848]:style==='lime'?[0x467226,0x7da727,0xadd444]
      :[0x105341,0x228260,0x3daa71];
    const branch=(lod,xx,yy,zz,w,v,a,tilt,k)=>{
      const tile=pine?3:pink?2:rand()>.42?1:0;
      stem(lod,x+xx*r,y+yy*h,z+zz*r,tile,w*r,v*h,a,tilt,palette[k],z);
    };
    const turn=rand()*tau;
    if(pine){
      const n=eco?5:7;
      for(let j=0;j<n;j++){
        const a=turn+j*tau/n;
        branch(1,-1.088*Math.sin(a),-1.189,1.088*Math.cos(a),1.713,1.824,a,-.421,j%2+1);
      }
      return;
    }
    for(let j=0;j<5;j++){
      const a=turn+j*tau/5;
      branch(0,0,-.896,0,1.79,1.84,a,.254,j%2);
    }
    // A ring of boughs and several offsets above and below give the
    // foliage volume from above, from the ground and from the monorail.
    for(let row=0;row<3;row++){
      const n=row===2?6:8;
      for(let j=0;j<n;j++){
        const a=turn+row*.697+tau*j/n;
        const d=(row===2?.233:row===1?.497:.184)+.149*rand();
        const u=-d*Math.sin(a),v=d*Math.cos(a);
        const tilt=.493-row*.241+rand()*.296;
        const tier=-.775+row*.416+(rand()-.5)*.342;
        const yaw=a+(rand()-.5)*1.219;
        branch(row===0&&j%2?0:1,u,tier,v,.836+.49*rand(),.796+.398*rand(),yaw,tilt,row);
        if(!eco)branch(2,u*1.045,tier+.051,v*1.045,.826,.894,yaw+1.052,-.32+rand()*.721,row);
      }
    }
  }
  function border(x,y,z,r,h,tile,c,lod=1){
    const a=rand()*tau;
    stem(lod,x,y,z,tile,r,h,a,(rand()-.5)*.367,c);
    if(!eco)stem(2,x,y,z,tile,r*.88,h*.94,a+1.57,(rand()-.5)*.445,c);
  }
  function finish(root,name){
    const list=lots.flat(),count=list.length;
    const g=new T.InstancedBufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,-.5,1,0,.5,1,0],3));
    g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));
    g.setIndex([0,1,2,2,1,3]);
    const anchor=new Float32Array(count*4),span=new Float32Array(count*4),tone=new Uint8Array(count*4);
    const box=new T.Box3(),point=new T.Vector3();
    for(let i=0;i<count;i++){
      const {x,y,z,tile,w,h,a,tilt,c}=list[i];
      anchor.set([x,y,z,tile],4*i);
      span.set([w,h,a,tilt],4*i);
      tone.set([c>>16,(c>>8)&255,c&255,rand()>.5?255:0],4*i);
      const d=w/2+Math.abs(h*Math.sin(tilt))+.09;
      box.expandByPoint(point.set(x-d,y,z-d));
      box.expandByPoint(point.set(x+d,y+h,z+d));
    }
    g.boundingSphere=box.getBoundingSphere(new T.Sphere());
    g.setAttribute('anchor',new T.InstancedBufferAttribute(anchor,4));
    g.setAttribute('span',new T.InstancedBufferAttribute(span,4));
    g.setAttribute('tone',new T.InstancedBufferAttribute(tone,4,true));
    g.instanceCount=count;
    const wind=localBreeze(root)||localBreeze(scene);
    const drift=blossoms(root,name,bloom,eco,wind);
    const mesh=new T.Mesh(g,leaves(botanicalAtlas(scene,eco),wind));
    mesh.renderOrder=1;
    mesh.name='Branches · '+name;
    root.add(mesh);
    const far=lots[0].length,mid=far+lots[1].length;
    // Keep only the lowest-cost sprigs at distance. The mountain pines
    // retain a solid conical core beneath their sprays of needles.
    const cutoff=(field===94?39:field?142:57)**2;
    return (t,night,range)=>{
      drift?.(t,range);
      mesh.visible=range<cutoff;
      if(!mesh.visible)return;
      g.instanceCount=range>32*32&&far?far:range>23*23?mid:count;
      const u=mesh.material.uniforms;
      u.time.value=t;
      u.night.value=night;
    };
  }
  return {crown,border,finish};
}
