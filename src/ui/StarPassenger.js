import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { railLine } from './StarRailService.js';
import { seatPassenger } from './TravellerSeats.js';

// Coordinates inside a middle car. The bay, window seals and upholstered
// bench are on the -Z wall. Turning to the other bank mirrors the seat.
const ink=0x102034,slate=0x33536c,enamel=0xc6ceca,brass=0xc78c51,trim=0xffdc90;
const sides=[-1,1];
const glassY=.052,span=.571,height=.267;

// One mesh for the entire bay. The finish attribute selects the reflection
// of the strip lights on chrome, woven moquette or a self-lit diffuser.
export function fitOut(eco,night,occupied=false){
  const vertices=[],normals=[],colors=[],faces=[];
  const point=new T.Vector3(),color=new T.Color();
  function piece(g,x,y,z,tint,finish=0){
    const base=vertices.length/3;
    const {position,normal,finish:paint}=g.attributes;
    color.setHex(tint);
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i);
      vertices.push(x+point.x,y+point.y,z+point.z);
      point.fromBufferAttribute(normal,i);
      normals.push(point.x,point.y,point.z);
      if(paint)colors.push(paint.getX(i),paint.getY(i),paint.getZ(i),paint.getW(i));
      else colors.push(color.r,color.g,color.b,finish);
    }
    const indices=g.index?.array;
    for(let i=0;i<(indices?.length||position.count);i++)faces.push(base+(indices?indices[i]:i));
  }
  function box(x,y,z,w,h,d,c,finish=0,radius=0){
    piece(radius?new RoundedBoxGeometry(w,h,d,1,radius):new T.BoxGeometry(w,h,d),x,y,z,c,finish);
  }
  function rail(x,y,z,r,h,c,along=false){
    const tube=new T.CylinderGeometry(r,r,h,eco?10:16,1,true);
    if(along)tube.rotateZ(Math.PI/2);
    piece(tube,x,y,z,c,1);
  }
  // Sweep a continuous moulding around each opening, including the corners.
  function surround(x,w){
    const r=.067;
    let last;
    for(const [d,z,tint,finish] of [
      [0,-.697,ink,0],[.008,-.676,ink,0],[.015,-.67,brass,1],[.018,-.665,trim,1],
      [.026,-.659,ink,0],[.041,-.626,slate,0],[.048,-.621,enamel,0],[.052,-.62,trim,1],
      [.059,-.62,ink,0],[.085,-.62,slate,0]
    ]){
      const n=eco?3:6,boundary=[];
      for(let j=0;j<4;j++)for(let k=0;k<=n;k++){
        const a=(j+k/n)*Math.PI/2;
        boundary.push([x+(w-r)*(j===0||j===3?1:-1)+(r+d)*Math.cos(a),
          glassY+(height-r)*(j<2?1:-1)+(r+d)*Math.sin(a),z]);
      }
      if(last){
        const g=new T.BufferGeometry(),indices=[];
        const length=boundary.length;
        for(let i=0;i<length;i++){
          const j=(i+1)%length;
          indices.push(i,i+length,j,j,i+length,j+length);
        }
        g.setAttribute('position',new T.Float32BufferAttribute(last.concat(boundary).flat(),3));
        g.setIndex(indices);g.computeVertexNormals();
        piece(g,0,0,0,tint,finish);
      }
      last=boundary;
    }
  }
  surround(0,span);
  box(0,.429,-.618,3.54,.18,.066,enamel);
  box(0,.481,-.31,3.54,.066,.74,slate);
  box(0,.439,-.407,3.54,.028,.132,ink);
  box(0,.425,-.405,3.54,.012,.09,0xffe6ae,3);
  box(0,-.328,-.624,3.54,.154,.124,slate);
  box(0,-.271,-.588,3.54,.044,.138,enamel,0,.01);
  box(0,-.268,-.517,3.54,.009,.006,trim,1);
  box(0,-.343,-.37,3.54,.087,.58,ink);
  rail(0,-.239,-.561,.011,3.54,brass,true);
  for(const s of sides){
    box(s*1.028,.418,-.555,1.47,.015,.021,brass,1);
    box(s*1.028,.415,-.541,1.47,.005,.006,0xffedb5,3);
    surround(s*1.014,.303);
    box(s*.64,glassY,-.624,.056,.69,.038,enamel);
    box(s*.64,glassY,-.602,.029,.69,.009,brass,1);
    box(s*.64,glassY,-.596,.011,.64,.007,0x82e0ed,3);
    box(s*1.541,glassY,-.635,.35,.702,.062,slate);
    // Brass grab poles, socket rings, overhead rails and hanging grips.
    const x=s*.48;
    rail(x,.05,-.488,.012,.789,brass);
    for(const y of [-.238,.331]){
      rail(x,y,-.488,.019,.036,ink);
      rail(x,y+.012,-.488,.02,.005,trim);
      rail(x,y-.012,-.488,.02,.005,brass);
    }
    rail(s*.797,.336,-.483,.01,.651,brass,true);
    for(const grip of [.569,.893]){
      box(s*grip,.298,-.48,.022,.082,.01,0x733e34,2);
      rail(s*grip,.336,-.483,.015,.032,ink,true);
      rail(s*grip,.264,-.48,.011,.035,brass,true);
      piece(new T.TorusGeometry(.035,.007,6,eco?12:20),s*grip,.23,-.48,trim,1);
    }
    // Twin fluted cushions with welting and a polished walnut armrest.
    const seat=s*.462;
    box(seat,-.218,-.462,.398,.224,.103,ink,0,.036);
    box(seat,-.208,-.446,.387,.222,.103,brass,1,.031);
    box(seat,-.208,-.431,.377,.219,.108,0x8c2938,2,.031);
    for(let i=-3;i<=3;i++)
      box(seat+i*.049,-.198,-.39,.047,.154,.046,0xa7373d,2,.015);
    box(seat,-.264,-.335,.385,.079,.236,0x8f2f43,2,.036);
    box(s*.261,-.261,-.341,.034,.15,.273,slate,0,.011);
    box(s*.261,-.18,-.341,.042,.022,.264,brass,1,.011);
    box(s*.261,-.169,-.341,.045,.02,.274,0x793f2c,0,.01);
    if(!eco)for(let k=0;k<15;k++)
      box(s*(.339+.023*k),.393,-.582,.014,.025,.007,ink);
  }
  if(occupied)piece(seatPassenger(eco),-.394,-.224,-.327,0xffffff);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geo.setAttribute('finish',new T.Float32BufferAttribute(colors,4));
  geo.setIndex(faces);
  const material=new T.ShaderMaterial({
    side:occupied?T.DoubleSide:T.FrontSide,
    uniforms:{night,gaze:{value:0}},
    vertexShader:`
      attribute vec4 finish;
      uniform float gaze;
      varying vec4 swatch;
      varying vec3 p,n,ray;
      void main(){
        swatch=finish;
        p=position;
        vec3 dir=normal;
        if(finish.w<0.){
          float t=finish.w< -1.5?gaze:0.;
          vec2 offset=vec2(-.394,-.327);
          mat2 turn=mat2(cos(t),sin(t),-sin(t),cos(t));
          p.xz=turn*(p.xz-offset)+offset;
          dir.xz=turn*dir.xz;
          p.y+=.004*sin(8.*gaze)*max(0.,p.y+.181);
        }
        #ifdef USE_INSTANCING
          mat3 basis=mat3(instanceMatrix);
          vec3 size2=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
          n=normalMatrix*basis*(normal/size2);
          vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);
        #else
          n=normalMatrix*dir;
          vec4 v=modelViewMatrix*vec4(p,1.);
        #endif
        ray=-v.xyz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec4 swatch;
      varying vec3 p,n,ray;
      uniform float night;
      void main(){
        vec3 N=normalize(n),V=normalize(ray);
        float sky=max(0.,dot(N,normalize(vec3(-.2,.7,-.5))));
        float lamp=max(0.,dot(N,normalize(vec3(.1,.76,.44))));
        float spill=exp(-19.*abs(p.y-.403));
        vec3 col=swatch.rgb*(mix(vec3(.37,.45,.57),vec3(.045,.07,.17),night)+
          sky*vec3(.52,.61,.8)*(1.-.77*night)+lamp*vec3(1.,.72,.4)*(.64-.09*night));
        col+=vec3(.46,.29,.12)*spill*(.33+.86*night);
        if(swatch.w<0.)col=col*.65+swatch.rgb*.43;
        else if(swatch.w>2.5)col=swatch.rgb;
        else if(swatch.w>1.5){
          vec2 uv=p.xy*2350.;
          float threads=sin(uv.x)*cos(uv.y);
          col*=1.+.18*threads*(1.-smoothstep(1.,4.,fwidth(uv.x)));
          col+=vec3(.18,.062,.047)*pow(1.-abs(dot(N,V)),3.);
        }else if(swatch.w>.5){
          vec3 a=reflect(-V,N);
          float angle=a.x*.94+a.z*.52;
          float lines=1.-smoothstep(.05,.17,abs(abs(angle)-.61));
          float edge=1.-smoothstep(.06,.12,abs(a.y-.65));
          col+=swatch.rgb*(.13+.48*edge)+vec3(.91,.81,.62)*(lines+.28*edge)*(.8-.29*night);
        }
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  return new T.Mesh(geo,material);
}

function glass(night){
  // Faint reflections of the light trough and the two chrome poles. The
  // view behind them is the ordinary city render, never a second camera.
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{night},
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 p;
      uniform float night;
      void main(){
        float x=abs(p.x),y=p.y;
        float line=1.-smoothstep(.013,.029,abs(y-.211+.041*x));
        float bar=1.-smoothstep(.002,.011,abs(x-.316-.008*y));
        float gloss=1.-smoothstep(.02,.24,abs(x-.51-y*.31));
        float rim=smoothstep(.18,.282,abs(y));
        float glow=.062*line+.058*bar+.073*gloss;
        gl_FragColor=vec4(mix(vec3(.32,.68,.85),vec3(1.,.86,.56),line),
          .021+.044*rim+glow*(.65+.65*night));
      }`
  });
  const window=new T.Mesh(new T.PlaneGeometry(2.74,.56),mat);
  window.position.set(0,glassY,-.702);
  window.renderOrder=8;
  return window;
}

// On the valley side of Centre the elevated line runs immediately against
// the arena wall. Tile the blind section with the station's enamel plaques.
// The strip stays fixed in world space while the carriage travels past it.
function centreWall(){
  const canvas=globalThis.document?.createElement('canvas'),ctx=canvas?.getContext('2d');
  if(!ctx)return;
  canvas.width=1024;
  canvas.height=256;
  const glaze=ctx.createLinearGradient(0,0,0,256);
  glaze.addColorStop(0,'#1a283c');
  glaze.addColorStop(.24,'#245276');
  glaze.addColorStop(1,'#0c182b');
  ctx.fillStyle=glaze;
  ctx.fillRect(0,0,1024,256);
  for(const s of sides){
    ctx.setTransform(s,0,0,1,512,0);
    for(let i=0;i<13;i++){
      ctx.fillStyle=i%2?'#ffffff07':'#06091014';
      ctx.fillRect(i*40,0,40,256);
    }
    ctx.fillStyle='#ffcf80';
    for(const y of [5,243])ctx.fillRect(0,y,512,8);
    ctx.strokeStyle='#e3b976';
    ctx.lineWidth=3;
    for(const d of [0,11]){
      ctx.beginPath();
      ctx.moveTo(0,24+d);
      ctx.lineTo(330-d,24+d);
      ctx.lineTo(394-d,128);
      ctx.lineTo(330-d,232-d);
      ctx.lineTo(0,232-d);
      ctx.stroke();
    }
    ctx.fillStyle='#0a1f39';
    ctx.fillRect(480,13,32,230);
    for(const r of [62,39,23]){
      ctx.beginPath();
      ctx.arc(446,128,r,0,2*Math.PI);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle='#85ecff';
    ctx.beginPath();
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,r=i%2?17:43;
      ctx.lineTo(221+r*Math.sin(a),128-r*Math.cos(a));
    }
    ctx.fill();
  }
  ctx.resetTransform();
  ctx.textAlign='center';
  ctx.font='bold 42px sans-serif';
  ctx.fillStyle='#f9e3b8';
  ctx.fillText('CENTRE',512,127);
  ctx.fillStyle='#94edff';
  ctx.font='bold 18px sans-serif';
  ctx.fillText('DÔME DU TOURNOI',512,158);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.wrapS=T.RepeatWrapping;
  map.repeat.x=10;
  return new T.Mesh(new T.PlaneGeometry(30.4,.76),new T.MeshBasicMaterial({map,toneMapped:false}));
}

// One strip of five station names, uploaded once. Display each station as
// the bay reaches its platform, and the destination between the stops.
function routeSign(signs){
  const stock=new T.MeshBasicMaterial({color:ink,toneMapped:false});
  const canvas=globalThis.document?.createElement('canvas'),ctx=canvas?.getContext('2d');
  if(ctx){
    canvas.width=512;
    canvas.height=96*railLine.length;
    const color=i=>'#'+signs[i].toString(16).padStart(6,'0');
    ctx.textAlign='center';
    ctx.font='bold 60px sans-serif';
    for(const stop of railLine){
      ctx.setTransform(.5,0,0,.5,0,96*stop.index);
      ctx.fillStyle='#0c1929';
      ctx.fillRect(0,0,1024,192);
      ctx.strokeStyle='#a6885a';
      ctx.lineWidth=4;
      ctx.strokeRect(4,4,1016,184);
      ctx.fillStyle=color(stop.index);
      ctx.fillText(stop.title.toUpperCase(),512,77,930);
      ctx.fillStyle='#708ca3';
      ctx.fillRect(102,131,820,9);
      for(const {station,index} of railLine){
        const x=512+station.x*410/120;
        ctx.fillStyle=color(index);
        ctx.beginPath();
        ctx.arc(x,136,stop.index===index?24:16,0,Math.PI*2);
        ctx.fill();
        ctx.fillStyle='#102236';
        ctx.beginPath();
        ctx.arc(x,136,stop.index===index?15:8,0,Math.PI*2);
        ctx.fill();
      }
    }
    stock.color.setHex(0xffffff);
    stock.map=new T.CanvasTexture(canvas);
    stock.map.colorSpace=T.SRGBColorSpace;
    stock.map.repeat.y=1/railLine.length;
  }
  const sign=new T.Mesh(new T.PlaneGeometry(.492,.09225),stock);
  const position=new T.Mesh(new T.PlaneGeometry(.016,.016),
    new T.MeshBasicMaterial({toneMapped:false}));
  position.rotation.z=Math.PI/4;
  sign.add(position);
  return {sign,point(pose,aspect,seat,to){
    const stop=railLine.find(d=>Math.abs(pose.x-d.station.x)<9);
    if(stock.map)stock.map.offset.y=1-(1+(stop?.index??to))/railLine.length;
    sign.scale.setScalar(Math.min(1.16,aspect*1.47));
    sign.position.set(seat,.404-.046125*sign.scale.x,-.565);
    position.position.set(.492*pose.x*410/(1024*120),-.019,.001);
    position.material.color.setHex(pose.closing?0xff8549:pose.open?0x8bffbd:0xfff6cc);
  }};
}

// Nothing is attached or allocated while travelling outside the car. All
// camera and furniture positions use the same car origin as the exterior.
export function cabin(train,carX,eco,signs){
  const room=new T.Group(),night={value:0};
  room.name='Panorama';
  room.position.x=carX;
  const panel=routeSign(signs);
  let wall;
  const bench=fitOut(eco,night,true);
  room.add(bench,glass(night),panel.sign);
  for(const item of train.children)item.visible=false;
  train.add(room);
  return {
    aim(pose,eye,{aim,aspect,light,north,to}){
      night.value=light;
      bench.material.uniforms.gaze.value=.261*Math.sin(.063*pose.x);
      room.rotation.y=north?0:Math.PI;
      // Sit a little further along the bench in portrait. Keep a handrail
      // and the line map in shot without squeezing the world to fit.
      const seat=north?0:Math.max(0,.465-aspect*.4);
      panel.point(pose,aspect,seat,to);
      const side=north?-1:1;
      const back=T.MathUtils.clamp(.164+.087*(aspect-1),.115,.323);
      eye.set(train.position.x+carX-side*seat,train.position.y+.085,train.position.z-side*back);
      aim.set(eye.x,eye.y-.326,eye.z+side*6);
      const centre=north&&Math.abs(eye.x)<20;
      if(centre&&!wall){
        wall=centreWall();
        if(wall)room.add(wall);
      }
      if(wall){
        wall.visible=centre;
        // The middle car aligns with one of the ten repeated motifs.
        wall.position.set(6-pose.x-3.04*2.5,.068,-1.294);
      }
    },
    dispose(){
      room.removeFromParent();
      for(const item of train.children)item.visible=true;
      room.traverse(item=>{
        item.geometry?.dispose();
        item.material?.map?.dispose();
        item.material?.dispose();
      });
    }
  };
}
