import test from 'node:test';
import assert from 'node:assert/strict';
import { CampaignQuality,cityControls,controlsKey,renderControls } from '../src/ui/CampaignQuality.js';
import { benchmarkViews,cityProfile,citySurvey,readSurvey,recommendSurvey,surveyAdvice,settingsPanel,surveyTable } from '../src/ui/StarCityProfile.js';

function measure(mode='standard',times=[16,16,16,16],controls={}){
  const stage={
    viewport:()=>({width:1024,height:576,dpr:1}),
    context:()=>null,geometryBytes:()=>4096,
    controls:mode==='adaptive'?renderControls(controls):undefined,
    metrics:()=>({mode,width:1024,height:576,detail:0,shadows:true,calls:79,triangles:12144,geometries:40,textures:8,
      reflection:{width:512,height:288}})
  };
  const survey=citySurvey(stage);
  let t=0;
  for(let i=0;i<2000;i++){
    survey.begin();
    const result=survey.end(t+=times[benchmarkViews.indexOf(survey.view)]);
    if(result)return result;
  }
  assert.fail('all views should finish');
}
const button=(id,label)=>`<button data-city="${id}">${label}</button>`;

test('timing works when WebGL rejects both optional extensions, without hardware claims or partial results',()=>{
  const stage={
    viewport:()=>({width:390,height:844,dpr:3}),geometryBytes:()=>4096,
    context:()=>({getExtension(){throw new Error('restricted');}}),
    metrics:()=>({mode:'eco',width:390,height:844,detail:3,shadows:false,calls:34,triangles:18141,geometries:20,textures:9})
  };
  const walk=cityProfile(stage);
  for(let i=0;i<60;i++){
    walk.begin();
    assert.equal(walk.end(i*100),null);
    assert.equal(walk.progress,i*100/6000);
  }
  const free=walk.end(6000);
  assert.equal(walk.progress,1);
  assert.equal(free.backend,'unknown');
  assert.equal(free.gpu,null);
  assert.equal(free.frame.frames,60);
  walk.dispose();
  const survey=citySurvey(stage);
  let result;
  for(let i=0;i<150&&!result;i++){
    survey.begin();
    result=survey.end(i*100);
    if(result)assert.equal(survey.progress,4);
  }
  assert.ok(result.runs.every(r=>r.gpu===null&&r.backend==='unknown'));
  assert.equal(result.advice.frames,100);
  assert.doesNotMatch(surveyTable(result),/GPU|P95 GPU|matériel|certifié/i);
  assert.match(surveyAdvice({...result,backend:'software'},30,'eco',{},button),/rendu logiciel/);
  survey.dispose();
});

test('whole-millisecond animation clocks do not mark normal 30 and 60 Hz frames as late',()=>{
  for(const target of [30,60]){
    const stage={
      viewport:()=>({width:390,height:844,dpr:3}),geometryBytes:()=>4096,context:()=>null,
      metrics:()=>({mode:'standard',width:390,height:844,detail:0,shadows:true,calls:49,triangles:18141,geometries:20,textures:9})
    };
    const survey=citySurvey(stage,target);
    let report;
    for(let i=0;i<800&&!report;i++)report=survey.end(Math.round(i*1000/target));
    assert.equal(report.advice.passed,4);
    assert.ok(report.runs.every(r=>r.frame.slowPercent===0&&r.frame.p95Ms===Math.ceil(1000/target)));
    report.runs[1].frame.p95Ms+=1;
    assert.equal(recommendSurvey(report).passed,3);
    report.runs[2].frame.fps=target*.9;
    assert.equal(recommendSurvey(report).passed,2);
    survey.dispose();
  }
});

test('four local shots determine the target advice without promising unmeasured quality',()=>{
  const smooth=measure('standard');
  const advice=recommendSurvey(smooth,60);
  assert.equal(advice.passed,4);
  assert.equal(advice.mode,'standard');
  assert.equal(advice.small,false);
  assert.equal(recommendSurvey(measure('eco'),60).mode,'eco');
  const medium=measure('ultra',[16,38,19,17]);
  assert.equal(medium.advice.passed,3);
  assert.equal(medium.advice.worst,1);
  assert.equal(medium.advice.mode,'adaptive');
  assert.ok(medium.advice.reset);
  const borderline=measure('standard',[25,25,25,25]);
  assert.equal(borderline.runs[0].frame.slowPercent,0);
  assert.equal(measure('adaptive',[25,25,25,25],{target:60}).runs[0].frame.slowPercent,100);
  assert.equal(recommendSurvey(borderline,30).mode,'standard');
  assert.equal(recommendSurvey(borderline,60).mode,'adaptive');
  const slow=measure('adaptive',[210,150,240,40],{target:60,shadows:'on'});
  assert.equal(slow.advice.small,true);
  assert.equal(slow.advice.mode,'eco');
  assert.equal(slow.advice.target,60);
  assert.equal(slow.advice.worst,2);
  const card=surveyAdvice(slow,60,'adaptive',slow.controls,button);
  assert.match(card,/20 images/);
  assert.match(card,/Jardins/);
  assert.match(card,/apply-advice/);
  assert.doesNotMatch(surveyAdvice(slow,60,'eco',slow.controls,button),/apply-advice/);
  assert.equal(recommendSurvey({...slow,runs:slow.runs.slice(0,3)}),null);
  assert.equal(recommendSurvey({...slow,runs:slow.runs.toReversed()}),null);
  assert.equal(recommendSurvey({...slow,runs:[null,...slow.runs.slice(1)]}),null);
  assert.equal(recommendSurvey({...slow,runs:{length:4}}),null);
  assert.equal(recommendSurvey(slow,120),null);
});

test('a successful adaptive run preserves the measured overrides, a failed run restores automatic passes',()=>{
  const custom={target:60,shadows:'off',reflections:'on'};
  const smooth=measure('adaptive',[16,16,16,16],custom);
  assert.deepEqual(recommendSurvey(smooth).controls,custom);
  assert.doesNotMatch(surveyAdvice(smooth,60,'adaptive',custom,button),/apply-advice/);
  assert.match(surveyAdvice(smooth,60,'adaptive',renderControls(),button),/effets du relevé/);
  const mixed=measure('adaptive',[16,16,16,25],custom);
  assert.equal(mixed.advice.passed,3);
  assert.deepEqual(mixed.advice.controls,renderControls({target:60}));
  assert.match(surveyAdvice(mixed,60,'adaptive',custom,button),/effets automatiques/);
  assert.equal(surveyTable(mixed).match(/data-pass="true"/g).length,3);
  assert.equal(surveyTable(mixed).match(/data-pass="false"/g).length,1);
});

test('exports retain effective controls and render passes, imports are inert sanitized comparisons',()=>{
  const sample=measure('adaptive',[17,17,17,17],{target:60,reflections:'on'});
  assert.equal(sample.runs[1].settings[0].reflection,512);
  assert.equal(sample.runs[0].settings[0].shadows,true);
  assert.deepEqual(sample.runs[0].controls,sample.controls);
  assert.equal(sample.controls.reflections,'on');
  const parse=v=>readSurvey(JSON.stringify(v));
  const safe=parse({...sample,advice:{mode:'ultra'},arbitrary:'<script>'});
  assert.deepEqual(safe.controls,sample.controls);
  assert.equal(safe.target,60);
  assert.equal(safe.advice,undefined);
  assert.equal(recommendSurvey(safe),null);
  assert.doesNotMatch(surveyTable(sample,safe),/script|conditions diffèrent/);
  assert.doesNotMatch(surveyTable(safe),/Détails du rendu local/);
  assert.match(surveyTable(sample,parse(measure('standard'))),/conditions diffèrent/);
  assert.match(surveyTable(sample),/reflets 512 px/);
  assert.equal(parse({...sample,target:30}),null);
  assert.equal(parse({...sample,target:90}),null);
  assert.equal(parse({...sample,controls:{...sample.controls,shadows:'<script>'}}),null);
  assert.equal(parse({...sample,mode:'eco'}),null);
  const old=measure();
  delete old.target;delete old.advice;
  assert.ok(parse(old));
});

test('sustained load drops reflections before shadows, then both return gradually',()=>{
  const q=new CampaignQuality();
  let t=0;
  function draw(n,ms,cost=10){for(let i=0;i<n;i++)q.sample(t+=ms,cost);}
  draw(1,16);draw(1,550);draw(1,16);draw(1,12000);draw(3,40);
  assert.equal(q.reflections,true);
  draw(1,40);
  assert.equal(q.reflections,false);
  assert.equal(q.shadows,true);
  draw(5,41);
  assert.equal(q.shadows,false);
  draw(160,16,5);
  assert.equal(q.level,0);
  assert.equal(q.shadows,false);
  draw(33,16,5);
  assert.equal(q.shadows,true);
  assert.equal(q.reflections,false);
  draw(200,16,5);
  assert.ok(q.reflections);
  draw(4,45);
  assert.equal(q.reflections,false);
  draw(315,16,5);
  assert.equal(q.reflections,false,'short-lived recovery should extend hysteresis');
  draw(70,16,5);
  assert.ok(q.reflections);
});

test('time spent reading a menu or waiting between isolated redraws does not count as rendering load',()=>{
  const q=new CampaignQuality();
  let t=0;
  for(let i=0;i<20;i++){q.sample(t+=500,3);q.pause();}
  assert.equal(q.level,0);
  assert.ok(q.reflections&&q.shadows);
  for(let i=0;i<4;i++)q.sample(t+=130,3);
  assert.equal(q.level,3);
  assert.ok(!q.reflections&&!q.shadows);
  for(let i=0;i<12;i++){q.pause();q.sample(t+=500,3);}
  assert.equal(q.level,3);
  assert.ok(!q.reflections&&!q.shadows);
});

test('manual passes override adaptive decisions and 60 fps responds earlier than 30',()=>{
  const a=new CampaignQuality(),b=new CampaignQuality({target:60});
  for(let i=0;i<14;i++){a.sample(i*23,6);b.sample(i*23,6);}
  assert.equal(a.level,0);
  assert.equal(b.level,3);
  assert.ok(a.shadows&&a.reflections);
  assert.ok(!b.shadows&&!b.reflections);
  b.configure({target:60,shadows:'on',reflections:'on'});
  for(let i=14;i<35;i++)b.sample(i*200,12);
  assert.ok(b.shadows&&b.reflections);
  b.configure({target:60,shadows:'off',reflections:'off'});
  for(let i=0;i<1200;i++)b.sample(7000+i*16,5);
  assert.ok(!b.shadows&&!b.reflections);
  b.configure({});
  assert.ok(b.shadows&&b.reflections);
  const severe=new CampaignQuality();
  for(let i=0;i<4;i++)severe.sample(i*350,12);
  assert.ok(!severe.shadows&&!severe.reflections);
});

test('only bounded local preferences survive storage, without identifiers or imported advice',()=>{
  const stored={target:60,shadows:'off',reflections:'on'};
  const win={localStorage:{getItem:key=>{assert.equal(key,controlsKey);return JSON.stringify({...stored,name:'private'});}}};
  assert.deepEqual(cityControls(win),stored);
  const baseline={target:30,shadows:'auto',reflections:'auto'};
  assert.deepEqual(cityControls({get localStorage(){throw new Error('denied');}}),baseline);
  assert.deepEqual(renderControls({target:'60',shadows:null,reflections:'<img>'}),baseline);
  assert.match(settingsPanel('adaptive',stored,button,true),/tune-restore/);
  assert.match(settingsPanel('adaptive',stored,button,false),/tune-shadows-off" aria-pressed="true/);
  assert.doesNotMatch(settingsPanel('standard',stored,button,false),/tune-shadows/);
});
