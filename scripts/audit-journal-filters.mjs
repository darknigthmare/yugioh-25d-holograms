import { pathToFileURL } from 'node:url';
import { auditTokenJournal } from './audit-token-journal.mjs';
import * as visual from '../src/core/native/NativeDuelVisualEvents.js';
import { DuelHUD } from '../src/ui/DuelHUD.js';

// Expected from the native fixture sequence, independently of the timeline's
// side and turn metadata. Only swap and control cross the two players' fields.
const later = { 'share-rule':2, 'lava-golem':2, control:2, tribute:3 };
function check(id,timeline) {
  const rows = timeline.rows.filter(row=>row.lines.some(line=>line.includes('Jeton Fluffy')));
  const turn = later[id] || 1;
  const both = id==='swap' || id==='control';
  const tests = [];
  function query(scope) {
    const expected = rows.filter(row=>{
      const summon = row.title==='Jeton invoqué';
      if (scope.side==='opponent' && (summon || !both)) return false;
      return scope.turn==null || scope.turn===(summon?1:turn);
    });
    const matches = timeline.entries('token',scope);
    const passed = matches.length===expected.length && expected.every((row,i)=>row===matches[i]);
    tests.push({id,...scope,expected:expected.length,actual:matches.length,passed});
  }
  for (const side of ['player','opponent']) query({side});
  for (const n of new Set([1,turn])) {
    query({turn:n});
    for (const side of ['player','opponent']) query({side,turn:n});
  }
  return tests;
}

export async function auditJournalFilters(previous) {
  const reports = {current:[]};
  if (previous) reports.previous=[];
  // The token audit's original V26 and V25 keys denote the current and
  // optional comparison implementation respectively.
  await auditTokenJournal(previous && {...visual,DuelHUD,...previous}, (id,timeline,version)=>{
    reports[version==='V26'?'current':'previous'].push(...check(id,timeline));
  });
  for (const [version,tests] of Object.entries(reports)) {
    const score = group=>({passed:group.filter(t=>t.passed).length,total:group.length});
    reports[version]={
      ...score(tests),
      side:score(tests.filter(t=>!t.turn)),
      turn:score(tests.filter(t=>!t.side)),
      combined:score(tests.filter(t=>t.side && t.turn)),
      failures:tests.filter(t=>!t.passed)
    };
  }
  return reports;
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const previous = process.argv[2] && await import(pathToFileURL(process.argv[2]).href);
  const report = await auditJournalFilters(previous);
  console.log(JSON.stringify(report,null,2));
  if (report.current.failures.length) process.exitCode = 1;
}
