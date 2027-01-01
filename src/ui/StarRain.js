import * as T from 'three';
import { tank,lagoon } from '../content/StarAquarium.js';

export const weatherKey='ygo_city_weather';
export const forecasts={story:'Tournoi',clear:'Sec',rain:'Averse',after:'Après la pluie'};

export function cityWeather(win){
  try{
    const id=win.localStorage.getItem(weatherKey);
    if(Object.hasOwn(forecasts,id))return id;
  }catch{ /* continue in tournament time */ }
  return 'story';
}
export function forecast(id,state){
  if(id!=='story')return id==='after'||id==='rain'?id:'clear';
  const n=Array.isArray(state.fragments)?state.fragments.length:state.fragments;
  if(state.champion||state.semi||state.dawn)return 'clear';
  return n===3?'rain':n===4?'after':'clear';
}

// Scripted lighting and still photos use the named conditions. A moving
// front supplies the continuous water film independently of the drops.
export function wetSurface(weather,after=.86){
  return weather?.wet??(weather==='rain'?1:weather==='after'?after:0);
}

// The same footprints keep the covered paving dry, stop drops passing
// through the ceiling and soften the effects bus when walking indoors.
// [centre X, centre Z, half width, half depth, roof line]
const canopies=[
  [0,34,13.4,13.25,8.7],[0,19.5,2.1,1.9,6.6],
  [0,-23.45,7.15,5.8,12.9],
  [23.45,0,5.85,7.15,7.1],[-23.45,0,5.85,7.15,7.1],
  [-120,23.99,7.15,6.39,9.81],[120,23.69,7.15,5.81,10.81],
  [-96.65,0,5.72,7.15,7.1],
  [72.67,43.72,3.83,5.07,3.31],
  [82.54,24.61,8.107,.822,3.694],[99.456,38.09,.629,13.686,3.124],
  [-94,18.742,4.163,1.63,5.83],[-89.54,24.156,8.64,1.99,6.91],
  ...[-1,1].flatMap(s=>[
    [-87+s*12.628,38.25,3.836,12.112,8.12],
    [s*18.6,29.85,6.01,2.9,7.7],[s*46.37,29.85,5.04,2.9,7.7],
    [s*54,-15.58,10.42,2.26,7.46],[s*120,-15.58,10.42,2.26,7.46],
    [s*64.28,-24.33,38.97,3.997,6.66]
  ])
];
export function sheltered({x,z,y=0}){
  return canopies.some(([u,v,w,d,h])=>Math.abs(x-u)<=w&&Math.abs(z-v)<=d&&y<h);
}
const f=n=>n.toFixed(3);
export const roofShader=`bool underCanopy(vec3 p){
  ${canopies.map(([x,z,w,d,h])=>
    `if(p.y<${f(h)} && all(lessThanEqual(abs(p.xz-vec2(${f(x)},${f(z)})),vec2(${f(w)},${f(d)}))))return true;`
  ).join('\n  ')}
  return false;
}`;

// Keep rain above each waterline. The gallery itself is in the open,
// so the deck, the ambient rain and the far side of the glass stay wet.
const aquaria=[tank,lagoon].map(({x,z,rx,rz,surface})=>
  `if(p.y<${f(surface)} && length((p.xz-vec2(${f(x)},${f(z)}))/vec2(${f(rx)},${f(rz)}))<1.)return true;`
).join('\n  ');

// A tile of falling, wind-leaning ribbons in world space. Only the outer
// edge wraps, where opacity has already fallen to zero. The same seeds
// keep a frozen photo independent of its pixel dimensions.
export function cityRain(scene,eco,island=false){
  const count=eco?940:3140;
  let seed=846;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const buffer=new T.InstancedBufferGeometry();
  buffer.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));
  buffer.setIndex([0,1,2,2,1,3]);
  buffer.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:count*4},rand),4));
  const uniforms={seconds:{value:0},night:{value:0},intensity:{value:1}};
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false,
    uniforms,
    vertexShader:`
      attribute vec4 seed;
      uniform float seconds,intensity;
      varying float strength;
      varying vec2 uvDrop;
      ${island?'bool underCanopy(vec3 p){return false;}':roofShader}
      bool belowWaterline(vec3 p){
        ${island?'':aquaria}
        return false;
      }
      void main(){
        float height=max(14.,cameraPosition.y+8.);
        float speed=mix(9.,14.,seed.w);
        vec2 landing=mod(seed.xy*31.-cameraPosition.xz+15.5,31.)-15.5;
        float fall=mod(seed.z*height-seconds*speed,height);
        vec3 p=vec3(landing.x+cameraPosition.x,fall,landing.y+cameraPosition.z);
        p.y+=position.y*(.18+seed.w*.26);
        p.xz+=p.y*vec2(-.112,.037);
        float d=distance(cameraPosition,p);
        float fade=(1.-smoothstep(8.,14.,d))*smoothstep(.85,2.63,d);
        strength=(underCanopy(p)||belowWaterline(p)?0.:fade)*mix(.14,.54,seed.w)*intensity;
        uvDrop=position.xy;
        vec4 v=viewMatrix*vec4(p,1.);
        v.x+=position.x*(.004+d*.0014);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      uniform float night;
      varying float strength;
      varying vec2 uvDrop;
      void main(){
        float opacity=(1.-abs(uvDrop.x))*(1.-uvDrop.y*.92);
        gl_FragColor=vec4(mix(vec3(.79,.90,1.),vec3(.62,.85,1.),night),opacity*strength);
      }`
  });
  const drops=new T.Mesh(buffer,material);
  drops.name='Bay · rainfall';
  drops.frustumCulled=false;
  drops.visible=false;
  drops.renderOrder=65;
  scene.add(drops);
  return {drops,draw(show,t,night,level,intensity=1){
    drops.visible=show&&intensity>0;
    if(!drops.visible)return;
    buffer.instanceCount=level>1?Math.floor(count*.52):count;
    uniforms.intensity.value=Math.min(intensity,1);
    uniforms.seconds.value=t;
    uniforms.night.value=night;
  }};
}
