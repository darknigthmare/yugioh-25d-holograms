import test from 'node:test';
import assert from 'node:assert/strict';
import { translateNativePrompt } from '../src/core/native/NativeDuelDecisions.js';
import { createNativeVisualContext, translateNativeVisualEvents } from '../src/core/native/NativeDuelVisualEvents.js';
import { DuelTimeline } from '../src/ui/DuelRecap.js';
import { TOKEN_MONSTER_PROFILES } from '../src/ui/TokenMonsterProfiles.js';
import { tokenFrenchNameById } from '../src/ui/TokenNames.js';

const secret = () => assert.fail('Read private identity');
const monster = { controller:1, location:4, sequence:2, position:4 };
const code = 73915053;
const ref = { ...monster, code };
const sheep = Object.freeze({ id:code, name:'Sheep Token', isToken:true, currentNameCode:73915052 });
const prompt = { player:0, min:1, max:1, type:15, selects:[ref] };

test('all Token labels follow the effect names for both sides, retaining variant codes and typed responses', () => {
  for (const {code, name, nativeAliasCode} of TOKEN_MONSTER_PROFILES) {
    const expected = tokenFrenchNameById(code) ?? name;
    const projected = Object.freeze({ id:code, name, isToken:true, currentNameCode:nativeAliasCode || code });
    for (const controller of [0,1]) {
      const shown = { ...monster, code, controller };
      const d = translateNativePrompt({ ...prompt, selects:[shown] }, { resolveCard:() => projected });
      const c = d.request.candidates[0];
      assert.equal(c.name, expected);
      assert.ok(c.label.startsWith(expected + ' — '));
      assert.equal(c.artId, undefined);
      assert.deepEqual(d.toResponse(['0']), {type:5, indicies:[0]});
      const u = translateNativePrompt({ player:0, type:26, select_cards:[], unselect_cards:[shown] },
        { metadata:new Map([[code, {code,name}]]) });
      assert.equal(u.request.choices[0].name, expected);
      assert.ok(u.request.choices[0].label.startsWith('RETIRER — ' + expected + ' — '));
      assert.deepEqual(u.toResponse(0), {type:7, index:0});
    }
  }
});

test('missing positions need public authorization, and effect changes take precedence over a French alias', () => {
  const tribute = { ...prompt, type:20, selects:[{ ...ref, position:undefined, release_param:1 }] };
  const hidden = translateNativePrompt(tribute, { resolveCard:secret });
  assert.equal(hidden.request.candidates[0].name, 'Carte face verso');
  const shown = translateNativePrompt(tribute, { isPublicCard:() => true, resolveCard:() => sheep });
  assert.match(shown.request.candidates[0].label, /^Jeton Mouton .*Sacrifices : 1$/);
  assert.deepEqual(shown.toResponse(['0']), {type:12, indicies:[0]});
  const changed = { ...sheep, currentNameCode:89631139, name:'Blue-Eyes White Dragon' };
  const d = translateNativePrompt(prompt, {resolveCard:() => changed});
  assert.equal(d.request.candidates[0].name, changed.name);
  for (const location of [1,2,4,8,32,64]) {
    const concealed = { ...monster, location, position:8, get code(){ return secret(); } };
    const x = translateNativePrompt({...prompt,selects:[concealed]}, {resolveCard:secret,isPublicCard:secret});
    assert.equal(x.request.candidates[0].name, 'Carte face verso');
  }
});

function replay() {
  const timeline = new DuelTimeline();
  const context = createNativeVisualContext({
    getCardMetadata:() => sheep,
    getCardAt:loc => loc.controller === 0 ? {id:89631139,name:'Blue-Eyes White Dragon'} : sheep,
    queryCard:loc => loc.controller === 1 ? {code, type:0x4001, alias:sheep.currentNameCode} : null
  });
  const push = (...messages) => {
    for (const msg of messages) {
      for (const event of translateNativeVisualEvents(msg,context).events) timeline.receive(event);
    }
  };
  return {timeline,push};
}

test('the public journal requires confirmation and only calls a Token destroyed when the native reason says so', () => {
  for (const reason of [0x41,0x40]) {
    const {timeline,push} = replay();
    push({type:62,...ref});
    assert.equal(timeline.rows.length,0);
    push({type:63});
    assert.equal(timeline.rows[0].title,'Jeton invoqué');
    assert.deepEqual(timeline.rows[0].lines,['Adversaire · Monstre 3 · Jeton Mouton']);
    push({type:50,card:code,from:monster,to:{controller:1, location:0, sequence:0, position:0}, reason});
    assert.equal(timeline.rows.length,2);
    assert.equal(timeline.rows[0].title,reason===0x41 ? 'Jeton détruit' : 'Jeton retiré du Terrain par un effet');
    assert.doesNotMatch(JSON.stringify(timeline.rows),/Sheep|7391505|runtimeInstanceId|native-public/);
  }
});

test('a Token lost in battle stays in the corresponding Damage Step without duplicating destruction', () => {
  const {timeline,push} = replay();
  const attacker = {controller:0,location:4,sequence:1,position:1};
  push({type:62,...ref},{type:63},{type:10},{type:110,card:attacker,target:monster},{type:113},
    {type:111,card:{...attacker,attack:3000},target:{...monster,defense:0,destroyed:true}},
    {type:50,card:code,from:monster,to:{controller:1,location:0,sequence:0,position:0},reason:0x21},{type:114});
  assert.deepEqual(timeline.rows[0].step.destroyed,['Adversaire · Monstre 3 · Jeton Mouton']);
  assert.equal(timeline.rows.length,2);
});

test('private or unconfirmed events do not resolve names or the former occupant of a zone', () => {
  const timeline = new DuelTimeline();
  const event = { type:'summon', summonType:'special', nativeSummonConfirmed:true, target:'player',
    zoneType:'main', zoneIndex:0, hidden:false, faceDown:false };
  for (const patch of [{private:true},{hidden:true},{isHidden:true},{faceDown:true},{isSetFaceDown:true},
    {nativeSummonConfirmed:false},{zoneType:'hand'},{zoneIndex:5},{faceDown:undefined},{type:'inspect'}]) {
    assert.equal(timeline.receive({...event,...patch,get card(){return secret();}}), null);
  }
  for (const patch of [{hidden:true},{private:true},{isSetFaceDown:true},{isToken:false},{controllerId:'opponent'}]) {
    const card = {isToken:true,controllerId:'player',isSetFaceDown:false,...patch,
      get name(){return secret();},get id(){return secret();}};
    assert.equal(timeline.receive({...event,card}), null);
  }
  assert.deepEqual(timeline.rows,[]);
});
