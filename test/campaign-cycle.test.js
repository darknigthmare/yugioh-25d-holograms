import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cycleOptions,readCycle,saveCycle,cycleFrame,cycleTime,cyclePanel,cycleChange
} from '../src/ui/CampaignCycle.js';

test('time and weather preferences are local, bounded and independent for both campaigns',()=>{
  const values=new Map();
  const win={localStorage:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}};
  const defaults={mode:'story',minute:610,period:300,weather:'story'};
  const choices={mode:'fixed',minute:1439,period:120,weather:'after'};
  assert.deepEqual(readCycle(win,'street'),defaults);
  assert.equal(saveCycle(win,'street',{...choices,winner:true}),true);
  assert.deepEqual(readCycle(win,'street'),choices);
  assert.deepEqual(readCycle(win,'bay'),defaults);
  for(const entry of [{mode:'__proto__',period:10,minute:1440,weather:'  rain'},
    {mode:['cycle'],weather:['rain'],minute:-1},{mode:true,period:'900',minute:NaN},null,'x']){
    values.set('bay',JSON.stringify(entry));
    assert.deepEqual(readCycle(win,'bay'),defaults);
  }
  values.set('bay','{');
  assert.deepEqual(readCycle(win,'bay'),defaults);
  assert.equal(saveCycle({},'street',choices),false);
  assert.deepEqual(readCycle({},'street'),defaults);
});

test('story keeps its precise light and forecast values at every real elapsed time',()=>{
  const options=Object.freeze(cycleOptions());
  for(const night of [0,.14,.26,.49,.82,1])for(const weather of ['clear','rain','after']){
    const frame=cycleFrame(options,0,night,weather);
    assert.deepEqual(cycleFrame(options,1000000000,night,weather),frame);
    assert.equal(frame.night,night);
    assert.equal(frame.weather,weather);
    assert.equal(frame.rain,weather==='rain'?1:0);
    assert.equal(frame.wet,weather==='rain'?1:weather==='after'?.86:0);
    assert.equal(frame.dawn,0);
  }
});

test('one cycle wraps at midnight with continuous sunrise, rain, drainage and a stable forecast',()=>{
  for(const period of [120,300,900]){
    const options=cycleOptions({mode:'cycle',period,minute:1439,weather:'cycle'});
    const frame=t=>cycleFrame(options,t,.14,'rain');
    const before=frame(0);
    assert.deepEqual(frame(period*2),before);
    assert.equal(before.night,1);
    assert.equal(cycleTime(before.minute),'23:59');
    assert.equal(cycleTime(frame(period/1440).minute),'00:00');
    const phases=new Set(),skies=new Set();
    let previous=frame(0),fronts=0;
    for(let i=1;i<=1440;i++){
      const now=frame(i*period/1440);
      phases.add(now.phase);
      skies.add(now.weather);
      for(const field of ['night','wet','clouds','dawn','rain']){
        assert.ok(now[field]>=0&&now[field]<=1,field);
        assert.ok(Math.abs(previous[field]-now[field])<.054,field);
      }
      if(now.weather==='rain'&&previous.weather!=='rain'){
        assert.ok(now.clouds>.41&&now.wet>0);
        fronts++;
      }
      if(previous.weather==='rain'&&now.weather!=='rain'){
        assert.equal(now.weather,'after');
        assert.ok(now.wet>.74);
      }
      previous=now;
    }
    assert.equal(fronts,2);
    assert.deepEqual([...phases].sort(),['day','night','sunset']);
    assert.deepEqual([...skies].sort(),['after','clear','rain']);
  }
});

test('the same clock can drive weather alone while the user holds the hour fixed',()=>{
  const options=cycleOptions({mode:'fixed',minute:375,period:120,weather:'cycle'});
  const dawn=cycleFrame(options,0,.92);
  assert.equal(dawn.phase,'sunset');
  assert.equal(dawn.dawn,1);
  assert.equal(dawn.weather,'rain');
  const later=cycleFrame(options,60,.16);
  assert.equal(later.minute,375);
  assert.equal(later.night,dawn.night);
  assert.equal(later.weather,'after');
  const timeOnly=cycleOptions({mode:'cycle',minute:1199,period:900,weather:'clear'});
  assert.equal(cycleFrame(timeOnly,450,0,'rain').weather,'clear');
});

test('a shared accessible panel accepts only valid changes and keeps native focus',()=>{
  const initial=cycleOptions();
  const make=(key,value)=>({dataset:{cycle:key},value});
  const html=cyclePanel(initial);
  assert.ok(html.includes('type="time"'));
  for(const field of Object.keys(initial))assert.ok(html.includes('data-cycle="'+field+'"'));
  assert.ok(!cyclePanel(initial,{weather:false}).includes('data-cycle="weather"'));
  assert.equal(cycleChange({},initial),null);
  for(const [key,value] of [['mode','unknown'],['weather','warm'],['period','1'],['minute','24:20'],['minute','12:60']])
    assert.equal(cycleChange(make(key,value),initial),null);
  const fixed=cycleChange(make('minute','00:05'),initial);
  assert.deepEqual(fixed,{...initial,mode:'fixed',minute:5});
  const cycle=cycleChange(make('mode','cycle'),fixed);
  const updated=cycleChange(make('minute','18:19'),cycle);
  assert.equal(updated.mode,'cycle');
  assert.equal(updated.minute,1099);
  assert.equal(cycleChange(make('period','900'),updated).period,900);
  assert.equal(cycleChange(make('weather','cycle'),initial).weather,'cycle');
});
