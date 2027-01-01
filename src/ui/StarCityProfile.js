import { frameSummary,gpuTimer } from './ArenaBenchmark.js';
import { renderControls,toggles } from './CampaignQuality.js';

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

export function cityProfile(stage,minimumMs=6000,target=stage.controls?.target??30,backend=hardware(stage.context())){
  const timer=gpuTimer(stage.context()), intervals=[];
  const max={calls:0,triangles:0,geometries:0,textures:0};
  const settings=[];
  let last, duration=0;
  return {
    get progress(){return Math.min(1,duration/minimumMs);},
    begin(){timer?.begin();},
    end(now){
      timer?.end();
      const sample=stage.metrics();
      for(const field of Object.keys(max))max[field]=Math.max(max[field],sample[field]);
      const {detail,width,height,shadows}=sample;
      const reflection=sample.reflection?.width||0;
      const level=settings.find(r=>r.detail===detail&&r.width===width&&r.height===height&&r.shadows===shadows&&
        (r.reflection||0)===reflection);
      if(level)level.samples++;
      else if(settings.length<32)settings.push({detail,width,height,shadows,...(reflection?{reflection}:{}),samples:1});
      if(last!==undefined&&now>last){
        intervals.push(now-last);
        duration+=now-last;
      }
      last=now;
      if(duration<minimumMs || intervals.length<3)return null;
      return {format:'star-city-render',version:1,mode:sample.mode,width:sample.width,height:sample.height,
        detail,shadows,settings,includesShadowPass:true,backend,
        ...(stage.controls?{controls:renderControls(stage.controls)}:{}),
        target:validTarget(target)?target:30,frame:frameSummary(intervals,frameLimit(target)),gpu:timer?.summary()??null,max,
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
const validTarget=target=>target===30||target===60;
// Some browsers round RAF timestamps to whole milliseconds. An exact
// 60 Hz sequence then alternates 16 and 17 ms, a 30 Hz one 33 and 34.
export const frameLimit=target=>Math.ceil(1000/(validTarget(target)?target:30));
const meetsTarget=(f,target)=>f.p95Ms<=frameLimit(target)&&f.fps>=target*.97;

// A target is a frame-time budget, never an FPS promise or an estimate
// of the performance of a preset which was not tested. No device name,
// driver string or GPU query result influences this recommendation.
export function recommendSurvey(report,target=report?.target??30){
  if(!validTarget(target)||!Object.hasOwn(renderModes,report?.mode)||
    !Array.isArray(report.runs)||report.runs.length!==benchmarkViews.length)return null;
  const budget=1000/target;
  let worst=0,severe=0,passed=0,small=false,frames=0;
  for(const [i,row] of report.runs.entries()){
    const f=row?.frame;
    if(row?.shot!==benchmarkViews[i].shot||row.light!==benchmarkViews[i].light||
      !Number.isSafeInteger(f?.frames)||f.frames<3||!Number.isFinite(f.p95Ms)||f.p95Ms<=0||
      !Number.isFinite(f.fps)||f.fps<=0||!Number.isFinite(f.elapsedMs)||f.elapsedMs<2499.9)return null;
    if(f.p95Ms>report.runs[worst].frame.p95Ms)worst=i;
    if(meetsTarget(f,target))passed++;
    if(f.fps<target*.6||f.p95Ms>2*budget)severe++;
    if(f.frames<20)small=true;
    frames+=f.frames;
  }
  const current=report.mode;
  const mode=passed===4?current:current==='eco'||severe>=3?'eco':'adaptive';
  const reset=mode==='adaptive'&&passed<4;
  const controls=mode==='adaptive'?renderControls({...(!reset&&report.controls),target}):undefined;
  return {mode,target,frames,passed,small,worst,reset,...(controls?{controls}:{})};
}

export function surveyAdvice(report,target,mode,controls,button){
  const summary=recommendSurvey(report,target);
  if(!summary)return '';
  const {passed,worst,small,frames,reset}=summary;
  const p95=report.runs[worst].frame.p95Ms.toLocaleString('fr-FR');
  const changed=summary.controls&&['shadows','reflections'].some(key=>summary.controls[key]!==controls[key]);
  const proposed=renderModes[summary.mode]+(changed?(reset?' · effets automatiques':' · effets du relevé'):'');
  const same=mode===summary.mode&&!changed;
  const why=passed===4?'Les quatre vues respectent votre objectif.':
    summary.mode==='eco'?'Éco allège le décor, les ombres et les reflets.':
    'Adaptatif ajuste la résolution, puis les reflets et les ombres si les ralentissements se prolongent.';
  return `<section class="city-advice">
    <small>Conseil local · ${frames.toLocaleString('fr-FR')} images${report.backend==='software'?' · rendu logiciel':''}</small>
    <h3>${same?'Conserver':'Essayer'} ${proposed}</h3>
    <p>${passed}/4 vues à ${target} i/s. Sur la vue la plus lente, « ${benchmarkViews[worst].title} », 95 % des images ont pris au plus ${p95} ms. Le seuil est arrondi à ${frameLimit(target)} ms.</p>
    <p>${why}</p>
    ${small?'<p class="city-small-sample">Moins de 20 images sur au moins une vue. Cette indication est à confirmer.</p>':''}
    ${same?'':`<nav>${button('apply-advice','Essayer ce réglage','primary')}</nav>`}
  </section>`;
}

export function settingsPanel(mode,controls,button,canUndo){
  const labels={auto:'Auto',on:'Actifs',off:'Coupés'};
  const radio=(id,name,values,label)=>`<div><b>${name}</b>
    <nav class="city-quality" aria-label="${name}">${values.map(v=>
      `<button type="button" data-city="tune-${id}-${v}" aria-pressed="${v===controls[id]}">${label(v)}</button>`).join('')}</nav></div>`;
  return `<div class="city-tuning">
    ${radio('target','Objectif de fluidité',[30,60],v=>v+' i/s')}
    ${mode==='adaptive'?radio('shadows','Ombres dynamiques',toggles,v=>v==='on'?'Actives':v==='off'?'Coupées':'Auto')+
      radio('reflections','Reflets de la scène',toggles,v=>labels[v]):''}
    </div>
    ${mode==='adaptive'?'<p>Auto suspend les reflets puis les ombres si les images sont trop lentes. Leur retour est progressif après plusieurs secondes stables. Les photos gardent leur qualité.</p>':''}
    ${canUndo?`<nav>${button('tune-restore','Rétablir mes réglages')}</nav>`:''}`;
}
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

export function citySurvey(stage,target=stage.controls?.target??30){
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
        if(++frames===(stage.metrics().mode==='adaptive'?5:3))sample=cityProfile(stage,2500,target,backend);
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
      const report={format:'star-city-tour',version:1,mode:result.mode,viewport:fixed,backend,runs,
        target:validTarget(target)?target:30,...(stage.controls?{controls:renderControls(stage.controls)}:{})};
      return {...report,advice:recommendSurvey(report,report.target)};
    },
    dispose:reset
  };
}

export function readSurvey(raw) {
  // Comparison files are user-controlled. Accept only the known sequence
  // and copy a short, numeric subset for the table.
  try{
    if(typeof raw!=='string'||raw.length>65536)return null;
    const {format,version,mode,viewport,backend,runs,controls,target}=JSON.parse(raw);
    const valid=(n,max=1e6)=>Number.isFinite(n)&&n>0&&n<=max;
    if(format!=='star-city-tour'||version!==1||typeof mode!=='string'||!Object.hasOwn(renderModes,mode)
      ||!valid(viewport?.width)||!valid(viewport.height)||!valid(viewport.dpr,128)
      ||!['unknown','software'].includes(backend)
      ||target!==undefined&&!validTarget(target)
      ||controls!==undefined&&(mode!=='adaptive'||!validTarget(controls?.target)||controls.target!==target||
        !toggles.includes(controls.shadows)||!toggles.includes(controls.reflections))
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
    return {mode,backend,viewport:{width,height,dpr},runs:rows,...(target?{target}:{}),
      ...(controls?{controls:renderControls(controls)}:{})};
  }catch{return null;}
}

export function surveyTable(report,other){
  const status={auto:'auto',on:'oui',off:'non'};
  const identity=({mode,backend,viewport:v,controls:c,target})=>renderModes[mode]+' · '+v.width+' × '+v.height+
    ' · densité '+v.dpr+(backend==='software'?' · rendu logiciel':'')+
    (target?' · objectif '+target+' i/s':'')+(c?' · ombres '+status[c.shadows]+' · reflets '+status[c.reflections]:'');
  const number=n=>n.toLocaleString('fr-FR',{maximumFractionDigits:1});
  const result=(r,target)=>number(r.frame.fps)+' i/s<br><span>'+number(r.frame.p95Ms)+' ms</span>'+
    (validTarget(target)?`<small data-pass="${meetsTarget(r.frame,target)}">${meetsTarget(r.frame,target)?'Objectif tenu':'Sous l’objectif'}</small>`:'');
  const before=other&&identity(other);
  return `<p>Mesure locale · ${identity(report)}</p>
    ${before?`<p>Fichier importé · ${before}</p>`:''}
    <table class="city-measures"><thead><tr><th>Vue</th><th>Ce navigateur</th>${other?'<th>Fichier</th>':''}</tr></thead>
      <tbody>${report.runs.map((r,i)=>`<tr><th scope="row">${benchmarkViews[i].title}</th>
      <td>${result(r,report.target)}</td>${other?`<td>${result(other.runs[i],other.target)}</td>`:''}</tr>`).join('')}</tbody></table>
    <p>Pour chaque vue, la première ligne donne la moyenne. La seconde indique le temps que 95 % des images ont respecté.</p>
    ${report.runs.every(r=>Array.isArray(r.settings))?`<details class="city-profile-detail"><summary>Détails du rendu local</summary>
    ${report.runs.map((r,i)=>`<p><b>${benchmarkViews[i].title}</b> · ${r.frame.frames} images${r.gpu?' · P95 GPU '+number(r.gpu.p95Ms)+' ms':''}<br>${r.settings.map(s=>
      `${s.width} × ${s.height} · ${s.shadows?'ombres dynamiques':'sans ombres dynamiques'} · ${s.reflection?'reflets '+s.reflection+' px':'sans reflets de scène'} · ${s.samples} relevé${s.samples===1?'':'s'}`
    ).join('<br>')}</p>`).join('')}</details>`:''}
    ${other&&(before!==identity(report))?'<p>Les conditions diffèrent. Comparez les résultats à résolution et réglages proches.</p>':''}`;
}
