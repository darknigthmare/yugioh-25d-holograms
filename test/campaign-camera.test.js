import test from 'node:test';
import assert from 'node:assert/strict';
import { DuelViewController } from '../src/ui/DuelViewController.js';
import { REAL_DUEL_CAMERA_PRESET_IDS } from '../src/ui/RealDuelCameraPresets.js';
import { cameraKey,cameraPanel,readCampaignCamera,changeCampaignCamera,enterCampaignBoard } from '../src/ui/CampaignCamera.js';

function device(value=null){
  const storage=new Map([[cameraKey,value]]);
  return {localStorage:{
    getItem:k=>storage.get(k),
    setItem:(k,v)=>storage.set(k,v)
  }};
}

test('device setting accepts only two board views and the five existing cameras',()=>{
  const view={name:'campaign-camera',closest:()=>null};
  for(const id of ['compact','arena',...REAL_DUEL_CAMERA_PRESET_IDS]){
    const win=device();
    assert.equal(readCampaignCamera(win),'compact');
    assert.equal(changeCampaignCamera({...view,value:id},win),true);
    assert.equal(readCampaignCamera(win),id);
    assert.ok(cameraPanel(win).includes(`value="${id}" selected`));
    assert.equal(cameraPanel(win).match(/ selected/g).length,1);
  }
  for(const bad of ['real','constructor','__proto__',null,7,['player'],'<script>']){
    const win=device(bad);
    assert.equal(changeCampaignCamera({...view,value:bad},win),false);
    assert.equal(readCampaignCamera(win),'compact');
    assert.ok(!cameraPanel(win).includes('<script>'));
  }
  const win={get localStorage(){throw new Error('Forbidden');}};
  assert.equal(readCampaignCamera(win),'compact');
  assert.ok(changeCampaignCamera({...view,value:'player'},win));
  assert.equal(readCampaignCamera(win),'player');
  assert.equal(readCampaignCamera(device()),'compact');
});

test('the opening shot uses the current engine and loads no 3D code for the flat modes',async()=>{
  for(const id of ['compact','arena',...REAL_DUEL_CAMERA_PRESET_IDS]){
    const engine={},events=[];
    const controller=new DuelViewController({gameState:engine,autoAttach:false,
      realViewLoader:async()=>({
        update(){},
        setCameraPreset(id,opts){events.push(id);assert.ok(opts.immediate);},
        activate(game){events.push('go');assert.equal(game,engine);}
      })});
    await enterCampaignBoard(controller,device(id));
    const camera=REAL_DUEL_CAMERA_PRESET_IDS.includes(id);
    assert.equal(controller.getMode(),camera?'real':id);
    assert.deepEqual(events,camera?[id,'go']:[]);
    assert.equal(controller.getGameState(),engine);
    controller.dispose();
  }
});

test('a late 3D import never switches a subsequent Duel or overrides a manual change',async()=>{
  let begin,used=false;
  const loader=new Promise(resolve=>{begin=resolve;});
  const controller=new DuelViewController({autoAttach:false,realViewLoader:()=>loader});
  const win=device('console');
  const attempt=enterCampaignBoard(controller,win);
  await controller.setMode('arena');
  begin({update(){},setCameraPreset(){used=true;},activate(){used=true;}});
  assert.equal(await attempt,false);
  assert.equal(enterCampaignBoard(controller,win),undefined);
  assert.equal(controller.getMode(),'arena');
  assert.equal(used,false);
  controller.dispose();
});

test('unavailable WebGL leaves the existing compact board usable',async()=>{
  const engine={},win=device('player'),errors=[];
  const ctl=new DuelViewController({autoAttach:false,gameState:engine,onError:e=>errors.push(e.message),
    realViewLoader:()=>({update(){},activate(){throw new Error('No context');}})});
  assert.equal(await enterCampaignBoard(ctl,win),false);
  assert.equal(ctl.getMode(),'compact');
  assert.equal(ctl.getGameState(),engine);
  assert.deepEqual(errors,['No context']);
  assert.ok(await ctl.setMode('arena'));
  ctl.dispose();
});
