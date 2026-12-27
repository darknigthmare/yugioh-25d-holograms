// These inputs are player gestures, never native replies. All available
// commands, copies, tribute groups and zones come from the same duel core as
// the game. A different final slot must not change the Invocation.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { workshops } from '../src/content/StarWorkshops.js';
import { openWorkshop } from '../src/core/native/NativeWorkshop.js';

export const gestures=[
  '2-1 16-0 zone-4 2-0 4-0 4-4 ok zone-4',
  '2-0 4-0 4-1 ok zone-4',
  '2-2 16-0 zone-4 2-1 2-0 4-0 4-4 ok zone-4',
  '2-1 2-0 2-1 4-0 4-1 ok zone-4',
  '2-3 16-0 zone-4 2-1 64-0 2-0 2-1 4-4 zone-6',
  '2-0 64-0 2-0 4-0 4-2 zone-6',
  '2-0 zone-4 yes 16-0 zone-3 64-0 4-4 4-3 4-0 zone-6',
  '2-0 zone-4 64-0 4-1 4-0 4-4 zone-6',
  '2-0 zone-4 64-0 4-0 4-4 zone-6',
  '2-0 16-0 zone-4 64-0 4-4 4-1 zone-6',
  '2-0 zone-4 64-0 4-0 4-4 zone-6',
  '2-0 16-0 zone-4 64-0 4-4 4-1 zone-6'
].map(seq=>seq.split(' '));

export async function auditWorkshops(){
  const {resources,coreModule,initializer}=await loadNativeAuditInputs();
  const core=await coreModule.default({...initializer,sync:true});
  const setup={resources,runtime:{coreModule,createCore:()=>core}};
  const rows=[];
  const attempt=async (lesson,seq,check)=>{
    const x=await openWorkshop(lesson,setup);
    try{
      assert.equal(x.snapshot().kind,'command');
      for(const k of seq){
        const before=x.snapshot();
        assert.equal(before.confirmed,false);
        for(const v of ['zone-7','16-25',null,...before.options.filter(c=>c.disabled).map(c=>c.key)]){
          assert.equal(x.play(v),false);
          assert.deepEqual(x.snapshot(),before);
        }
        assert.ok(x.play(k),lesson.id+' '+k);
      }
      assert.deepEqual(x.history(),seq);
      return check(x.snapshot(),x);
    }finally{
      x.close();
    }
  };
  for(const [i,lesson] of workshops.entries()){
    const seq=gestures[i];
    const earlier=seq.slice(0,-1);
    const zones=await attempt(lesson,earlier,frame=>{
      assert.equal(frame.kind,'zone');
      const zones=frame.options.map(c=>c.key);
      assert.ok(zones.includes(seq.at(-1)));
      return zones;
    });
    let actions;
    for(const k of zones){
      await attempt(lesson,[...earlier,k],(frame,x)=>{
        assert.equal(frame.kind,'won');
        assert.equal(frame.confirmed,true);
        const card=frame.cards.find(c=>c.zone==='field'&&c.code===Number(lesson.target.id));
        assert.equal(card.index,Number(k.slice(5)));
        assert.equal(card.faceDown,false);
        assert.equal(card.overlay,lesson.deck===4?2:0);
        if(lesson.deck===5)assert.ok(card.index>=5);
        assert.equal(x.play(seq[0]),false);
        if(actions)assert.deepEqual(frame.actions,actions);
        actions=frame.actions;
      });
    }
    rows.push({id:lesson.id,gestures:seq.length,zones,actions});
  }
  await attempt(workshops[1],['2-0','4-0','4-1'],(frame,x)=>{
    const confirm=()=>x.snapshot().options.find(c=>c.key==='ok');
    assert.equal(confirm().disabled,false);
    assert.ok(x.play('4-0'));
    assert.equal(confirm().disabled,true);
    assert.equal(x.play('ok'),false);
    assert.ok(x.play('4-2'));
    assert.equal(confirm().disabled,false);
    assert.ok(x.play('ok')&&x.play('zone-4'));
    assert.equal(x.snapshot().kind,'won');
  });
  const blocked=[
    [4,['2-3','16-1','zone-4']],
    [6,['2-0','zone-4','no']],
    [7,['2-1','zone-4']],
    [8,['2-1','zone-4']],
    [9,['2-0','16-1','zone-4']]
  ];
  for(const [i,seq] of blocked)await attempt(workshops[i],seq,(frame,x)=>{
    assert.equal(frame.kind,'blocked',workshops[i].id+' '+JSON.stringify(frame.options));
    assert.equal(frame.confirmed,false);
    assert.equal(x.play(gestures[i][0]),false);
  });
  return {rows,placements:rows.reduce((n,r)=>n+r.zones.length,0),blocked:blocked.length};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  console.log(JSON.stringify(await auditWorkshops(),null,2));
}
