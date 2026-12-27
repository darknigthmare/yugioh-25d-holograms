import * as T from 'three';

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

// The same footprints keep the covered paving dry, stop drops passing
// through the ceiling and soften the effects bus when walking indoors.
// [centre X, centre Z, half width, half depth, roof line]
const canopies=[
  [0,34,13.4,13.25,8.7],[0,19.5,2.1,1.9,6.6],
  [0,-23.45,7.15,5.8,12.9],
  [23.45,0,5.85,7.15,7.1],[-23.45,0,5.85,7.15,7.1],
  [-120,23.45,7.15,5.8,7.1],[120,23.45,7.15,5.8,7.1],
  [-96.65,0,5.72,7.15,7.1],
  ...[-1,1].flatMap(s=>[[s*18.6,29.85,6.01,2.9,7.7],[s*46.37,29.85,5.04,2.9,7.7]])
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

// A tile of falling, wind-leaning ribbons in world space. Only the outer
// edge wraps, where opacity has already fallen to zero. The same seeds
// keep a frozen photo independent of its pixel dimensions.
export function cityRain(scene,eco){
  const count=eco?940:3140;
  let seed=846;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const buffer=new T.InstancedBufferGeometry();
  buffer.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));
  buffer.setIndex([0,1,2,2,1,3]);
  buffer.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:count*4},rand),4));
  const uniforms={seconds:{value:0},night:{value:0}};
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false,
    uniforms,
    vertexShader:`
      attribute vec4 seed;
      uniform float seconds;
      varying float strength;
      varying vec2 uvDrop;
      ${roofShader}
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
        strength=(underCanopy(p)?0.:fade)*mix(.14,.54,seed.w);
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
  return {drops,draw(show,t,night,level){
    drops.visible=show;
    if(!show)return;
    buffer.instanceCount=level>1?Math.floor(count*.52):count;
    uniforms.seconds.value=t;
    uniforms.night.value=night;
  }};
}
