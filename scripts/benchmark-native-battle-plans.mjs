import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chooseBattleCommand } from '../src/core/native/NativeBattleStrategy.js';

// Isolate the public choice after a native offer. Lua, rendering and
// synchronization are measured separately in actual WASM duels.
export function benchmarkNativeBattlePlans(count=80) {
  const {rows} = JSON.parse(readFileSync(new URL('../public/native/card-data.json',import.meta.url)));
  const cards = new Map(rows.map(row=>[row[0],row]));
  function project(code,index,attacking) {
    const row = cards.get(code);
    return {nativeCode:code,currentAtk:row[5],currentDef:row[6],nativeStatus:0x400,
      nativeRef:{sequence:index},position:attacking || index===0?'attack':'defense',
      controllerId:attacking?'opponent':'player'};
  }
  const metrics = {};
  for (const [family,sources] of [
    ['standard',[46986414,89631139,38999506,43096270,11321183,23995346]],
    ['multiple',[10526791,12307878,74157028,82035781,21015833,23995346]]
  ]) {
    const attackers=sources.map((code,i)=>project(code,i,true));
    const targets=[17238333,91152256,43096270,27288416,48202661,86805855].map((code,i)=>project(code,i,false));
    const board={rows:[],monsters:[...attackers,...targets],ranks:0};
    const prompt={attacks:attackers,to_ep:true};
    const choose = () => chooseBattleCommand(prompt,r=>r,targets,'hard',20000,false,board);
    const index = choose();
    if (!Number.isInteger(index)) throw Error('Missing attacker');
    for (let i=0;i<15;i++) choose();
    // Aggregate CPU across the entire sample. Per-call thread clocks
    // are too coarse for sub-millisecond results on some hosts.
    const samples=[];
    const clock = process.threadCpuUsage ?? process.cpuUsage;
    const usage = clock();
    for (let i=0;i<count;i++) {
      const start = process.hrtime.bigint();
      const actual = choose();
      const elapsed = process.hrtime.bigint()-start;
      if (index!==actual) throw Error('Non-deterministic choice');
      samples.push(Number(elapsed)/1e6);
    }
    const consumed = clock(usage);
    function stats(values) {
      const sorted=[...values].sort((a,b)=>a-b);
      const percentile = n => sorted[Math.ceil(n*count)-1];
      return {medianMs:percentile(.5),p95Ms:percentile(.95),maxMs:percentile(1),samplesMs:values};
    }
    metrics[family]={sources,targets:targets.map(r=>r.nativeCode),selected:sources[index],count,
      ...stats(samples),cpuClock:process.threadCpuUsage ? "thread" : "process",
      meanCpuMs:(consumed.user+consumed.system)/(count*1000)};
  }
  return metrics;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(benchmarkNativeBattlePlans(),null,2));
