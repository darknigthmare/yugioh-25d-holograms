import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { plans } from './audit-star-signatures.mjs';
import { ceremonies, duelHarness } from './star-duel-audit-harness.mjs';
import { allLoadouts, encodeCircuit, freshCircuit, hasFinish, readCircuit, valleyVenues } from '../src/content/StarCircuit.js';
import { degrees } from '../src/content/StarValley.js';

// Use the same opening procedures as the signature audit. Only the shuffle
// seed changes. Both Decks, starting side and the AI come from the mission.
const first=[0,2,2,1,0,1];
const rematches=[3,0,1,5,4,2];
// Rows follow the Valley route, columns follow the six club Decks.
export const seeds=[
  [131096,131096,131096,131096,131096,131101],
  [131437,131096,131096,131101,131101,131101],
  [131096,131131,131096,131096,131096,131096],
  [131096,131096,131096,131101,131096,131101],
  [131096,131096,131096,131107,131096,131107],
  [131096,131096,131096,131096,131096,131101]
];

export async function auditStarValleyDuels(season=null,full=false){
  let state=season?readCircuit(JSON.stringify(season.circuit)):{...freshCircuit(),intro:true,seals:[...degrees]};
  assert.ok(state);
  const {decks,playRound}=await duelHarness(valleyVenues);
  const rows=[];
  const rounds=[first,rematches];
  if(full){
    for(let n=0;n<4;n++)rounds.push(valleyVenues.map((_,i)=>
      plans.map((_,p)=>p).filter(p=>p!==first[i]&&p!==rematches[i])[n]));
  }
  for(const run of rounds)for(const [i,plan] of run.entries()){
    const {next,row}=await playRound(state,valleyVenues[i],[...plans[plan],seeds[i][plan]]);
    rows.push(row);
    state=next;
  }
  assert.equal(new Set(rows.map(r=>r.id)).size,full?36:12);
  assert.ok(allLoadouts.every(([id])=>hasFinish(state,id)));
  for(const {field} of decks)assert.ok(rows.some(r=>r.field===field&&r.stats.some(s=>s.bonus===200)),field);
  const combined=[...(season?.rows??[]),...rows];
  const total=name=>combined.reduce((n,r)=>n+r[name],0);
  const totals={duels:combined.length,ceremonies:ceremonies(state),turns:total('turns'),
    steps:total('steps'),replayed:total('replayed')};
  assert.equal(totals.duels,totals.ceremonies);
  return {engine:'ocgcore-wasm',rows,decks,totals,circuit:JSON.parse(encodeCircuit(state))};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),path=args.find(arg=>arg!=='--full');
  const season=path&&JSON.parse(await readFile(path,'utf8'));
  console.log(JSON.stringify(await auditStarValleyDuels(season,args.includes('--full')),null,2));
}
