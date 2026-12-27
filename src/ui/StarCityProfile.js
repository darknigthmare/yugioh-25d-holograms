import { frameSummary,gpuTimer } from './ArenaBenchmark.js';

// Size of the typed arrays owned by the scene. The driver may allocate,
// compress and cache different amounts on each device.
export function sceneBytes(scene){
  const buffers=new Set();
  const add=attribute=>{
    const data=attribute?.array ?? attribute?.data?.array;
    if(data?.buffer)buffers.add(data.buffer);
  };
  scene.traverse(object=>{
    const g=object.geometry;
    if(!g)return;
    for(const a of Object.values(g.attributes))add(a);
    add(g.index);
    add(object.instanceMatrix);
    add(object.instanceColor);
  });
  return [...buffers].reduce((n,b)=>n+b.byteLength,0);
}

export function cityProfile(stage,minimumMs=6000){
  const timer=gpuTimer(stage.context()), intervals=[];
  const max={calls:0,triangles:0,geometries:0,textures:0};
  const settings=[];
  let last, duration=0;
  return {
    begin(){timer?.begin();},
    end(now){
      timer?.end();
      const sample=stage.metrics();
      for(const field of Object.keys(max))max[field]=Math.max(max[field],sample[field]);
      const {detail,width,height,shadows}=sample;
      const level=settings.find(r=>r.detail===detail&&r.width===width&&r.height===height&&r.shadows===shadows);
      if(level)level.samples++;
      else if(settings.length<32)settings.push({detail,width,height,shadows,samples:1});
      if(last!==undefined&&now>last){
        intervals.push(now-last);
        duration+=now-last;
      }
      last=now;
      if(duration<minimumMs || intervals.length<3)return null;
      return {format:'star-city-render',version:1,mode:sample.mode,width:sample.width,height:sample.height,
        detail,shadows,settings,includesShadowPass:true,
        frame:frameSummary(intervals),gpu:timer?.summary()??null,max,
        geometryBufferBytes:stage.geometryBytes(),jsHeapBytes:globalThis.performance?.memory?.usedJSHeapSize??null};
    },
    dispose(){timer?.dispose();}
  };
}

// A repeatable circuit that never moves the player's feet. Keep the
// scene and light sequence fixed even when the save is very different.
export const benchmarkViews=[
  {shot:'square',title:'Parvis',light:'day'},
  {shot:'bay',title:'Baie',light:'sunset'},
  {shot:'garden',title:'Jardins',light:'sunset'},
  {shot:'harbour',title:'Port',light:'night'}
];
export const renderModes={ultra:'Ultra',standard:'Standard',adaptive:'Adaptatif',eco:'Éco'};
export const cityQualityKey='ygo_city_quality';
export const islandQualityKey='ygo_isles_quality';
export function preference(win,key=cityQualityKey){
  try{
    const id=win.localStorage.getItem(key);
    if(Object.hasOwn(renderModes,id))return id;
  }catch{ /* Same fallback when storage is disabled. */ }
  return null;
}

function hardware(gl){
  // Record only a broad software vs. unverified distinction. The report
  // never stores vendor, device name, user agent or a device identifier.
  try{
    const info=gl?.getExtension('WEBGL_debug_renderer_info');
    if(info&&/swiftshader|llvmpipe|softpipe|software rasterizer|warp renderer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))return 'software';
  }catch{}
  return 'unknown';
}

export function citySurvey(stage){
  const gl=stage.context(),backend=hardware(gl);
  const runs=[];
  let sample=null,last=null,elapsed=0,frames=0;
  let fixed;
  function reset(){
    sample?.dispose();
    sample=null;
    last=null;
    elapsed=0;
    frames=0;
  }
  return {
    get view(){return benchmarkViews[runs.length];},
    get progress(){return runs.length+Math.min(1,elapsed/2500);},
    begin(){sample?.begin();},
    end(now){
      const size=stage.viewport();
      if(fixed&&(size.width!==fixed.width||size.height!==fixed.height||size.dpr!==fixed.dpr)){
        reset();
        return {changed:true};
      }
      fixed=size;
      // Three consecutive slow intervals are only detected on frame 4.
      // Give the new buffer one render before starting an adaptive sample.
      if(!sample){
        if(++frames===(stage.metrics().mode==='adaptive'?5:3))sample=cityProfile(stage,2500);
        return null;
      }
      const result=sample.end(now);
      if(last!==null&&now>last)elapsed+=now-last;
      last=now;
      if(!result)return null;
      const view=benchmarkViews[runs.length];
      runs.push({shot:view.shot,light:view.light,...result});
      reset();
      if(runs.length<benchmarkViews.length)return null;
      return {format:'star-city-tour',version:1,mode:result.mode,viewport:fixed,backend,runs};
    },
    dispose:reset
  };
}

export function readSurvey(raw) {
  // Comparison files are user-controlled. Accept only the known sequence
  // and copy a short, numeric subset for the table.
  try{
    if(typeof raw!=='string'||raw.length>65536)return null;
    const {format,version,mode,viewport,backend,runs}=JSON.parse(raw);
    const valid=(n,max=1e6)=>Number.isFinite(n)&&n>0&&n<=max;
    if(format!=='star-city-tour'||version!==1||typeof mode!=='string'||!Object.hasOwn(renderModes,mode)
      ||!valid(viewport?.width)||!valid(viewport.height)||!valid(viewport.dpr,128)
      ||!['unknown','software'].includes(backend)
      ||!Array.isArray(runs)||runs.length!==benchmarkViews.length)return null;
    const rows=[];
    for(const [i,r] of runs.entries()){
      const {shot,light}=benchmarkViews[i];
      if(r.shot!==shot||r.light!==light||r.mode!==mode||!valid(r.width)||!valid(r.height)
        ||!valid(r.frame?.fps)||!valid(r.frame.p95Ms)||!valid(r.frame.elapsedMs)||r.frame.elapsedMs<2499.9
        ||!Number.isSafeInteger(r.frame.frames)||r.frame.frames<3||!valid(r.max?.calls)||!valid(r.max.triangles,1e9))return null;
      rows.push({shot,light,frame:{fps:r.frame.fps,p95Ms:r.frame.p95Ms}});
    }
    const {width,height,dpr}=viewport;
    return {mode,backend,viewport:{width,height,dpr},runs:rows};
  }catch{return null;}
}

export function surveyTable(report,other){
  const identity=({mode,backend,viewport:v})=>renderModes[mode]+' · '+v.width+' × '+v.height+
    ' · densité '+v.dpr+(backend==='software'?' · rendu logiciel':'');
  const number=n=>n.toLocaleString('fr-FR',{maximumFractionDigits:1});
  const result=r=>number(r.frame.fps)+' i/s<br><span>'+number(r.frame.p95Ms)+' ms</span>';
  const before=other&&identity(other);
  return `<p>Mesure locale · ${identity(report)}</p>
    ${before?`<p>Fichier importé · ${before}</p>`:''}
    <table class="city-measures"><thead><tr><th>Vue</th><th>Cet appareil</th>${other?'<th>Fichier</th>':''}</tr></thead>
      <tbody>${report.runs.map((r,i)=>`<tr><th scope="row">${benchmarkViews[i].title}</th>
      <td>${result(r)}</td>${other?`<td>${result(other.runs[i])}</td>`:''}</tr>`).join('')}</tbody></table>
    <p>Pour chaque vue, la première ligne donne la moyenne. La seconde indique le temps que 95 % des images ont respecté.</p>
    ${other&&(before!==identity(report))?'<p>Les conditions diffèrent. Comparez les résultats à résolution et réglages proches.</p>':''}`;
}
