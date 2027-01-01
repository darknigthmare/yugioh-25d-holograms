import * as T from 'three';
import { beam } from './StarCityPromenades.js';
import { trees } from './StarPlaceTrees.js';
import { facets } from './StarPavilions.js';

const sides=[-1,1],tau=Math.PI*2;
const brass=0xa9855b,steel=0x456372,aluminium=0xbfd2d1,jade=0x216860,mint=0x93f1d8;

// The UVs are measured along each pane. A raindrop or salt fleck has
// the same scale on the vault, clerestory and vertical display windows.
export function glazing(scene,eco,name='Verrière · vitrage et pluie'){
  const pos=[],indices=[],rgb=[],uv=[];
  const point=new T.Vector3(),v=new T.Vector3();
  function pane(a,b,c,d,shade){
    const n=pos.length/3,color=new T.Color(shade).convertLinearToSRGB();
    pos.push(...a,...b,...c,...d);
    const w=point.fromArray(a).distanceTo(v.fromArray(b));
    const h=point.distanceTo(v.fromArray(c));
    // At the two springing points of the arch the pane is triangular.
    const h2=point.fromArray(b).distanceTo(v.fromArray(d));
    if(h>.0001)indices.push(n,n+1,n+2);
    if(h2>.0001)indices.push(n+2,n+1,n+3);
    uv.push(0,0,w,0,0,h,w,h2);
    for(let i=0;i<4;i++)rgb.push(color.r,color.g,color.b);
  }
  function finish(){
    const shell=new T.BufferGeometry();
    shell.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    shell.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    shell.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    shell.setIndex(indices);
    shell.computeVertexNormals();
    const uniforms={seconds:{value:0},night:{value:0},wet:{value:0}};
    const glass=new T.ShaderMaterial({
      uniforms,defines:{ECO:eco},transparent:true,toneMapped:false,
      side:T.DoubleSide,depthWrite:false,forceSinglePass:true,vertexColors:true,
      vertexShader:`
        uniform float night;
        varying vec3 tint;
        varying vec2 coord;
        varying vec2 reflection;
        varying float opacity;
        void main(){
          vec3 ray=normalize(position-cameraPosition);
          vec3 n=faceforward(normal,ray,normal);
          vec3 r=reflect(ray,n);
          vec3 paint=mix(color,vec3(.21,.56,.67),.224);
          float zenith=smoothstep(.03,.61,r.y);
          vec3 sky=mix(vec3(.78,.917,.971),vec3(.322,.594,.849),zenith);
          float fresnel=pow(1.-abs(dot(ray,n)),3.);
          float sun=pow(max(.0,dot(r,normalize(vec3(.48,.49,-.84)))),29.);
          tint=mix(paint,sky,.24+.49*fresnel)*(1.-.543*night)+sun*(1.-night);
          opacity=.217+.33*fresnel+.33*sun;
          coord=uv;
          reflection=vec2(r.x+.78*r.z-.0118*position.x,r.y);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform float seconds,night,wet;
        varying vec3 tint;
        varying vec2 coord;
        varying vec2 reflection;
        varying float opacity;
        float randomTile(vec2 p){
          vec3 q=fract(p.xyx*vec3(.4551,.1934,.1287));
          q+=dot(q,q.yxz+18.65);
          return fract((q.x+q.y)*q.z);
        }
        void main(){
          vec3 c=tint;
          float a=opacity;
          float tower=floor(reflection.x*11.);
          float line=randomTile(vec2(tower,19.))*.39-.081;
          float horizon=1.-smoothstep(line-.015,line+.028,reflection.y);
          c*=1.-.36*horizon;
          vec2 light=reflection*vec2(61.,47.);
          float pane=step(.49,fract(light.x))*step(.63,fract(light.y));
          c+=vec3(.62,.42,.31)*horizon*night*pane*step(.42,randomTile(floor(light)));
          #ifndef ECO
            float streak=abs(fract(.672*coord.x+coord.y*.128)-.24);
            c+=.091*(1.-smoothstep(.043,.061,streak));
          #endif
          if(wet>.03){
            // A few fixed droplets and fresh trails on the sloping glazing.
            vec2 grid=coord*vec2(43.,21.);
            float drop=randomTile(floor(grid));
            vec2 p=fract(grid)-vec2(.5,.46+.11*sin(drop*6.28));
            p.y*=(1.68-.71*drop);
            float keep=smoothstep(.56,.85,drop);
            float bead=(1.-smoothstep(.088,.267,length(p)))*keep;
            float light=smoothstep(.02,.17,p.y-p.x);
            c+=bead*vec3(.61,.74,.87)*light;
            a+=.29*bead;
            #ifndef ECO
              float u=coord.x*12.;
              float seed=randomTile(vec2(floor(u),32.));
              float v=coord.y*.764+seconds*(.337+seed*.307);
              float trail=fract(v+seed*3.1);
              float dist=abs(fract(u+sin(v*33.)*.031)-.5);
              a+=.218*step(.58,seed)*(1.-smoothstep(.022,.11,dist))*pow(1.-trail,4.);
            #endif
          }
          gl_FragColor=vec4(c,min(.72,a));
        }`
    });
    const mesh=new T.Mesh(shell,glass);
    mesh.name=name;
    scene.add(mesh);
    return (t,night,range,wet)=>{
      mesh.visible=range<64**2;
      uniforms.seconds.value=t;
      uniforms.night.value=night;
      uniforms.wet.value=wet;
    };
  }
  return {pane,finish};
}

export function greenhouse({scene,add,x,eco}){
  const {pane,finish}=glazing(scene,eco);
  const garden=trees(scene.parent||scene,eco);
  const point=(i,z)=>[x+7.13*Math.cos(i*Math.PI/16),6.62+4.16*Math.sin(i*Math.PI/16),z];
  for(let i=0;i<16;i++){
    for(let j=0;j<7;j++){
      const z=17.88+j*1.66;
      const a=point(i,z),b=point(i+1,z),c=point(i,z+1.66),d=point(i+1,z+1.66);
      pane(a,b,c,d,i%2?0x8beeec:0x77bbcd);
      if(!eco||j%2===0)beam(add,a,b,j===0?.146:.111,j===0?mint:jade,j===0);
      if(!j&&(!eco||i%2===0))beam(add,a,point(i,29.5),i%2?.054:.146,i%2?brass:aluminium);
    }
    for(const z of [18.5,29.49]){
      const a=point(i,z),b=point(i+1,z);
      pane(a,b,[a[0],6.62,z],[b[0],6.62,z],facets[i%6]);
      beam(add,a,[x,6.85,z],.086,steel);
      beam(add,a,b,.124,aluminium);
      // The triangular catchlights echo the moving prism rose below.
      for(const ratio of [.34,.589]){
        const end=([u,y])=>[x+(u-x)*ratio,6.85+(y-6.85)*ratio,z];
        const from=end(a),to=end(b);
        beam(add,from,to,.085,brass);
        if(!eco)beam(add,[...from.slice(0,2),z-.054],[...to.slice(0,2),z-.054],.035,facets[i%6],true);
      }
    }
  }
  add('box',x,3.41,29.47,13.81,6.83,.56,0x183754);
  for(const s of sides){
    const dx=x+s*6.86,left=x+s*3.81;
    pane([left,0,18.016],[dx,0,18.016],[left,5.42,18.016],[dx,5.42,18.016],0x64afa7);
    pane([dx,0,18.5],[dx,0,29.5],[dx,6.62,18.5],[dx,6.62,29.5],0x75bbc9);
    for(const h of [.57,5.34,6.42]){
      add('box',dx,h,24,.26,.26,11.36,jade);
      if(h<6)add('box',x+s*5.25,h,18.5,3.18,.27,.39,jade);
    }
    for(const z of [19,21.6,24,26.44,29]){
      add('column',dx,3.24,z,.163,6.61,.163,jade);
      for(const h of [.51,3.8,6.37])add('column',dx,h,z,.29,.26,.29,brass);
      for(let j=0;j<3;j++){
        const a=tau*j/3+z,bx=dx+s*(1.09+.58*Math.sin(a)),bz=z+.54*Math.cos(a);
        garden.crown(bx,1.108+.637*Math.cos(a),bz,.813,1.55,j===0?'lime':'jade');
        garden.border(bx,2.127+.637*Math.cos(a),bz,1.08,1.07,j%2?7:2,0x758749,0);
      }
      garden.crown(dx+s*.571,5.716,z,.639,1.29,z<21?'rose':'jade');
      beam(add,[dx,5.33,z],[x+s*5.879,7.901,z],.113,aluminium);
    }
    // A continuous planted bed replaces the flat cap below the walls.
    add('box',dx+s*.779,-.547,24.034,1.737,1.979,10.762,steel);
    add('box',dx+s*.779,.416,24.034,1.894,.163,10.792,aluminium);
    add('box',dx+s*.779,.533,24.034,1.714,.081,10.637,0x4c3a35);
    add('box',x+s*5.231,.262,18.471,2.98,.483,.836,jade);
    for(let j=0;j<5;j++){
      const u=x+s*(4.196+j*.528);
      garden.crown(u,.744,18.437,.456,.471,j%2?'lime':'jade');
      garden.border(u,.962,18.358,.404,.757,2,0x76a849,0);
    }
  }
  const shade=garden.finish(scene,'Serre des prismes');
  const glass=finish();
  return (t,night,range,wet)=>{
    shade(t,night,range);
    glass(t,night,range,wet);
  };
}
