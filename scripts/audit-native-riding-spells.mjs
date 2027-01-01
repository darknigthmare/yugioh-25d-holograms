import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {nativeRidingSpellHarness} from './native-riding-spell-harness.mjs';

export async function nativeRidingSpellsAudit(){
  const h=await nativeRidingSpellHarness(),{L,P,M,R}=h,rows=[];
  const run=async(code,config,body)=>{
    let s;
    try{s=await h.create({hand:[code,...(config.hand??[])],...config});const detail=await body(s);
      assert.deepEqual(s.r.errors,[]);rows.push({code,name:h.resources.metadata.get(code).name,resolved:true,turn:s.turn,counters:s.counts(),detail});}
    catch(e){rows.push({code,name:h.resources.metadata.get(code).name,resolved:false,error:e.message,errors:s?.r.errors??[],turn:s?.turn,prompt:s?.prompt});}
    finally{s?.close();}
  };
  const blue=89631139,warrior=9365703,junk=63977008;
  await run(513000145,{},s=>{s.until(2);const n=s.cards(0,L.DECK).length;s.cast(513000145);assert.equal(s.cards(0,L.DECK).length,n-2);assert.equal(s.cards(0,L.GRAVE).length,2);return {draw:2,discard:1};});
  await run(513000146,{own:[blue]},s=>{s.until(2);s.cast(513000146);assert.equal(s.monster().counters[0x1042],2);s.cast(blue);assert.equal(s.monster().counters[0x1042],1);assert.equal(s.life()[1],18500);s.battle();assert.equal(s.prompt.attacks.length,0);return {cursed:2,spent:1,damage:1500,cannotAttack:true};});
  await run(511000093,{enemy:[{code:blue,position:P.FACEUP_DEFENSE}]},s=>{s.until(2);s.cast(511000093);assert.equal(s.monster(1).position,P.FACEUP_ATTACK);return {defenseToAttack:true};});
  await run(513000148,{own:[blue]},s=>{s.until(8);s.cast(513000148);assert.equal(s.monster().attack,6000);s.battle();assert.equal(s.prompt.attacks.length,0);s.pass();assert.equal(s.cards(0,L.MZONE).length,0);assert.ok(s.cards(0,L.GRAVE).some(c=>c.code===blue));return {attack:6000,cannotDirect:true,endDestruction:true};});
  await run(513000150,{own:[blue]},s=>{s.until(3);s.cast(513000150);assert.equal(s.monster().attack,1500);assert.equal(s.life()[0],21500);return {attack:1500,recovery:1500};});
  await run(511000972,{own:[blue]},s=>{s.until(2);s.cast(511000972,{select:s.selectCard(0,L.MZONE,blue)});assert.equal(s.cards(0,L.MZONE).length,0);return {destroyed:blue};});
  await run(511000780,{grave:[warrior,12607053]},s=>{s.until(4);s.cast(511000780);assert.equal(s.counts()[0],0);assert.equal(s.cards(0,L.HAND).length,2);const blocked=[];for(let i=0;i<4;i++){s.pass();blocked.push(s.counts()[0]);}assert.deepEqual(blocked,[0,0,0,1]);return {recovered:2,nextStandby:blocked};});
  await run(511600294,{own:[90357090],hand:[511600294,junk]},s=>{s.until(3);s.cast(511600294);assert.equal(s.monster().code,junk);assert.ok(s.cards(0,L.GRAVE).some(c=>c.code===90357090));return {tributed:90357090,summoned:junk};});
  await run(511000977,{own:[blue,46986414]},s=>{s.until(4);s.battle();s.main2();s.cast(511000977);assert.equal(s.life()[1],19400);return {unattackingMonsters:2,damage:600,mainPhase2:true};});
  await run(513000152,{own:[76812113]},s=>{s.until(5);s.cast(513000152);assert.equal(s.monster().attack,1300);s.battle();assert.equal(s.monster().attack,2300);s.main2();assert.equal(s.monster().attack,1300);return {wind:76812113,battleBonus:1000,endsOutsideBattle:true};});
  await run(513000153,{own:[blue]},s=>{s.until(4);s.cast(513000153);assert.equal(s.life()[1],18500);return {damage:1500};});
  await run(513000154,{own:[blue]},s=>{s.until(2);const gain=s.counts()[0]*200;s.cast(513000154);assert.equal(s.monster().attack,3000+gain);s.pass();assert.equal(s.monster().attack,3000);return {gain,resetsAtEnd:true};});
  await run(513000155,{own:[blue],enemy:[46986414],opponentHand:[53129443,53129443]},s=>{s.until(4);s.cast(513000155);s.pass();s.cast(53129443,{controller:1});assert.equal(s.cards(0,L.MZONE).length,1);s.pass();s.pass();s.cast(53129443,{controller:1});assert.equal(s.cards(0,L.MZONE).length,0);return {enemySpellProtection:true,expiresAtNextOwnEnd:true};});
  await run(513000156,{hand:[513000156,blue,76103675],opponentGrave:[warrior],opponentTraps:[97077563]},s=>{s.until(4);const n=s.cards(0,L.DECK).length;s.cast(513000156,{select:s.selectCard(0,L.HAND,blue)});assert.equal(s.cards(0,L.DECK).length,n-1);assert.ok(s.cards(0,L.GRAVE).some(c=>c.code===blue));const previous=s.prompts.length;s.cast(76103675);const after=s.prompts.slice(previous);assert.ok(!after.some(p=>p.type===M.SELECT_CHAIN&&p.player===1&&p.selects.some(c=>c.code===97077563)));s.pass();s.cast(97077563,{controller:1});assert.equal(s.monster(1).code,warrior);return {discard:1,draw:1,opponentSpecialBlockedThisTurn:true,expiresAtEnd:true};});
  await run(511000978,{},s=>{s.until(4);const amount=s.counts()[1];s.cast(511000978,{select:s.selectCard(1,L.SZONE,511600374)});assert.equal(s.cards(1,L.SZONE).length,0);assert.equal(s.life()[0],20000+amount*100);return {destroyedEnemyWorld:true,counters:amount,recovery:amount*100};});
  await run(513000147,{own:[blue],enemy:[46986414]},s=>{s.until(10);s.cast(513000147);assert.equal(s.cards(0,L.MZONE).length+s.cards(1,L.MZONE).length,0);assert.deepEqual(s.life(),[19700,19700]);return {destroyed:2,damageEach:300};});
  await run(513000157,{own:[blue],enemy:[blue],hand:[513000157,511000972]},s=>{s.until(10);s.cast(513000157);s.cast(511000972,{select:s.selectCard(0,L.MZONE,blue)});assert.equal(s.cards(0,L.MZONE).length,1);s.battle();s.attack();assert.equal(s.cards(0,L.MZONE).length,1);assert.equal(s.cards(1,L.MZONE).length,0);assert.equal(s.life()[1],19700);return {effectProtection:true,battleProtection:true,destructionBurn:300};});
  await run(513000158,{grave:[warrior]},s=>{s.until(2);s.cast(513000158);assert.equal(s.monster().code,warrior);s.pass();assert.equal(s.cards(0,L.MZONE).length,0);assert.ok(s.cards(0,L.GRAVE).some(c=>c.code===warrior));return {revived:warrior,endDestruction:true};});
  await run(513000159,{own:[blue],hand:[513000159,511000972]},s=>{s.until(3);s.cast(511000972,{select:s.selectCard(0,L.MZONE,blue)});s.cast(513000159);assert.equal(s.monster().code,blue);assert.equal(s.monster().attack,0);assert.equal(s.monster().position,P.FACEUP_ATTACK);return {destroyedAndRevivedSameTurn:true,attack:0};});
  await run(513000149,{grave:[junk,warrior],extra:[60800381]},s=>{s.until(5);s.cast(513000149);assert.equal(s.monster().code,60800381);assert.equal(s.cards(0,L.REMOVED).length,2);s.pass();assert.equal(s.cards(0,L.MZONE).length,0);assert.ok(s.cards(0,L.REMOVED).some(c=>c.code===60800381));return {realGraveSynchro:60800381,materialsBanished:2,endBanished:true};});
  await run(100100525,{own:[junk,warrior],extra:[60800381],hand:[100100525,32441317]},s=>{
    s.synchro(60800381);s.cast(32441317,{select:s.selectCard(0,L.MZONE,60800381)});
    s.until(4);const offeredBelowPrinted=s.prompt.activates.some(c=>c.code===100100525);
    s.until(7);s.cast(100100525);const summoned=s.cards(0,L.MZONE).find(c=>c.code===60800381);
    assert.ok(summoned);assert.equal(summoned.attack,0);assert.ok(summoned.status&1);s.pass();assert.ok(!s.cards(0,L.MZONE).some(c=>c.code===60800381));
    assert.ok(s.cards(0,L.REMOVED).some(c=>c.code===60800381));
    return {properSynchroBeforeReturn:true,resummoned:true,attack:0,effectsNegated:true,endBanished:true,sourceThresholdMismatch:offeredBelowPrinted?{printed:7,nativeOfferedAt:4}:null};
  });
  return {scope:'one native resolution per delivered Speed Spell; interaction coverage is not exhaustive',revision:h.resources.ridingAssetRevision,delivered:21,resolved:rows.filter(r=>r.resolved).length,rows};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const report=await nativeRidingSpellsAudit();if(process.argv[2]){await mkdir(process.argv[2],{recursive:true});await writeFile(process.argv[2]+'/native-riding-spells.json',JSON.stringify(report,(_,v)=>typeof v==='bigint'?String(v)+'n':v,2));}
  console.log(JSON.stringify(report,(_,v)=>typeof v==='bigint'?String(v)+'n':v,2));
  if(report.resolved!==report.delivered)process.exitCode=1;
}
