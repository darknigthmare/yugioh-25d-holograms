import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {nativeRidingSpellHarness} from './native-riding-spell-harness.mjs';
import {nativeRidingProfile} from '../src/core/native/NativeRidingFormat.js';
import {ridingAnimeDecks} from '../src/content/RidingFormat.js';
import {encodeReplay,decodeReplay} from '../src/core/native/NativeDuelReplay.js';

// These are controlled positions using exact loan lists, not 42 complete
// games. Both players gain counters through the Standby Phases of real turns.
export async function auditRidingLoans(){
  const h=await nativeRidingSpellHarness(),{L,P,M,R}=h,rows=[];
  const warrior=9365703,junk=63977008,synchro=60800381,gardna=4906301,dragon=51925772;
  const has=(s,location,code,player=0)=>s.cards(player,location).some(c=>c.code===code);
  for(const format of [1,2]){
    const run=async(loan,code,threshold,setup,check,prepare,select)=>{
      const options={format,playerDeck:ridingAnimeDecks[loan],enemyDeck:ridingAnimeDecks.resonator,
        lp:[4000,4000],...setup,hand:[code,...(setup.hand??[])]};
      const s=await h.create(options);
      try{
        prepare?.(s);
        s.until(threshold);
        const before=s.counts();
        s.cast(code,{select:select?.(s)});
        assert.ok(has(s,L.GRAVE,code),'Spell not in the GY');
        check(s,before);
        assert.deepEqual(s.r.errors,[]);
        const replay=await h.create(options);
        try{
          replay.replay(decodeReplay(encodeReplay(s.decisions)));
          assert.equal(encodeReplay(replay.events),encodeReplay(s.events));
          assert.deepEqual(replay.counts(),s.counts());
          assert.deepEqual(replay.life(),s.life());
          assert.deepEqual(replay.r.errors,[]);
        }finally{replay.close();}
        rows.push({format,loan,code,turn:s.turn,decisions:s.decisions.length,replayed:true});
      }catch(e){throw new Error('SW'+format+' / '+loan+' / '+code+' · '+e.message,{cause:e});}
      finally{s.close();}
    };
    await run('synchron',513000145,2,{},s=>{
      assert.equal(s.cards(0,L.DECK).length,37);
      assert.equal(s.cards(0,L.HAND).length,1);
      assert.equal(s.cards(0,L.GRAVE).length,2);
    });
    await run('synchron',513000158,2,{grave:[warrior]},s=>{
      assert.equal(s.monster().code,warrior);
      s.pass();assert.ok(has(s,L.GRAVE,warrior));
    });
    await run('synchron',513000154,2,{own:[warrior]},(s,before)=>{
      assert.equal(s.monster().attack,900+200*before[0]);
      s.pass();assert.equal(s.monster().attack,900);
    });
    await run('synchron',513000152,5,{own:[warrior]},s=>{
      s.battle();assert.equal(s.monster().attack,1900);
      s.main2();assert.equal(s.monster().attack,900);
    });

    await run('overdrive',513000146,2,{own:[warrior]},s=>{
      assert.equal(s.monster().counters[0x1042],2);
      s.cast(warrior);assert.equal(s.life()[1],3550);
      s.battle();assert.equal(s.prompt.attacks.length,0);
    });
    await run('overdrive',511000093,2,{enemy:[{code:dragon,position:P.FACEUP_DEFENSE}]},
      s=>assert.equal(s.monster(1).position,P.FACEUP_ATTACK));
    await run('overdrive',513000148,8,{own:[warrior]},s=>{
      assert.equal(s.monster().attack,1800);
      s.battle();assert.equal(s.prompt.attacks.length,0);
      s.pass();assert.ok(has(s,L.GRAVE,warrior));
    });
    await run('overdrive',513000150,3,{own:[warrior]},s=>{
      assert.equal(s.monster().attack,450);assert.equal(s.life()[0],4450);
    });
    await run('overdrive',513000153,4,{own:[warrior]},s=>assert.equal(s.life()[1],3550));
    await run('overdrive',511000977,4,{own:[warrior,junk]},s=>assert.equal(s.life()[1],3400),s=>{
      s.until(4);assert.ok(!s.prompt.activates.some(c=>c.code===511000977));s.battle();s.main2();
    });

    await run('recovery',511000780,4,{grave:[warrior,12607053]},s=>{
      assert.equal(s.counts()[0],0);
      assert.ok(has(s,L.HAND,warrior)&&has(s,L.HAND,12607053));
      for(let n=0;n<3;n++){s.pass();assert.equal(s.counts()[0],0);}
      s.pass();assert.equal(s.counts()[0],1);
    });
    await run('recovery',511600294,3,{own:[gardna],hand:[junk]},s=>{
      assert.ok(has(s,L.GRAVE,gardna));assert.equal(s.monster().code,junk);
    });
    await run('recovery',513000149,5,{grave:[junk,warrior]},s=>{
      assert.ok(has(s,L.MZONE,synchro));
      assert.ok(has(s,L.REMOVED,junk)&&has(s,L.REMOVED,warrior));
      s.pass();assert.ok(has(s,L.REMOVED,synchro));
    });
    await run('recovery',100100525,7,{own:[junk,warrior],hand:[32441317]},s=>{
      const revived=s.cards(0,L.MZONE).find(c=>c.code===synchro);
      assert.ok(revived.status&1);assert.equal(revived.attack,0);
      s.pass();assert.ok(has(s,L.REMOVED,synchro));
    },s=>{
      s.synchro(synchro);s.cast(32441317,{select:s.selectCard(0,L.MZONE,synchro)});
      assert.equal(s.life()[0],2000);
      s.until(6);assert.ok(!s.prompt.activates.some(c=>c.code===100100525));
    });

    await run('impact',511000972,2,{own:[warrior]},s=>assert.ok(has(s,L.GRAVE,warrior)));
    await run('impact',513000159,3,{own:[warrior],hand:[511000972]},s=>{
      assert.equal(s.monster().code,warrior);assert.equal(s.monster().attack,0);
    },s=>{s.until(4);s.cast(511000972,{select:s.selectCard(0,L.MZONE,warrior)});});
    await run('impact',513000155,4,{own:[warrior],opponentTraps:[44095762]},s=>{
      s.battle();let chain=false;
      s.attack(0,p=>{
        if(p.type!==M.SELECT_CHAIN||p.player!==1)return;
        const index=p.selects.findIndex(c=>c.code===44095762);
        if(index>=0){chain=true;return {type:R.SELECT_CHAIN,index};}
      });
      assert.ok(chain&&has(s,L.GRAVE,44095762,1));
      assert.ok(has(s,L.MZONE,warrior));assert.equal(s.life()[1],3100);
    });
    await run('impact',513000156,4,{hand:[warrior]},s=>{
      assert.ok(has(s,L.GRAVE,warrior));
      assert.equal(s.cards(0,L.HAND).length,1);
    });
    await run('impact',511000978,4,{},(s,before)=>{
      assert.ok(has(s,L.GRAVE,nativeRidingProfile(format).worldCode,1));
      assert.equal(s.life()[0],4000+100*before[1]);
    },null,s=>s.selectCard(1,L.SZONE,nativeRidingProfile(format).worldCode));
    await run('impact',513000147,10,{own:[warrior,junk],enemy:[dragon]},s=>{
      assert.deepEqual(s.life(),[3400,3700]);
      assert.equal(s.cards(0,L.MZONE).length+s.cards(1,L.MZONE).length,0);
    });
    await run('impact',513000157,10,{own:[warrior],hand:[511000972]},s=>{
      s.cast(511000972,{select:s.selectCard(0,L.MZONE,warrior)});
      assert.ok(has(s,L.MZONE,warrior));
    });
    assert.deepEqual(new Set(rows.filter(r=>r.format===format).map(r=>r.code)),h.resources.ridingSpeedSpells);
  }
  return rows;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.table(await auditRidingLoans());
