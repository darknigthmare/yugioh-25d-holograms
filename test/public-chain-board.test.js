import test from 'node:test';
import { chainCurve, chainRoutes, ChainTargetGuide } from '../src/ui/ChainTargetGuide.js';
import assert from 'node:assert/strict';
import { disabledBoardZones, PublicChain, BoardDuelEvents } from '../src/ui/BoardDuelEvents.js';
import { createNativeVisualContext, translateNativeVisualEvents } from '../src/core/native/NativeDuelVisualEvents.js';
import { nativeBoardTargetSelector } from '../src/ui/NativeDuelBoardInteractionModel.js';

test('FIELD_DISABLED uses absolute team order and coalesces shared zones, including from the second seat', () => {
  const mask = 1 | 1 << 8 | 1 << 13 | 1 << 5 | 1 << 22 | 1 << 20 | 1 << 27;
  for (const controller of [0, 1]) {
    const first = controller ? 'opponent' : 'player', second = controller ? 'player' : 'opponent';
    assert.deepEqual(disabledBoardZones(mask, controller), [
      { side: first, zoneType: 'monster', zoneIndex: 0 },
      { side: first, zoneType: 'extra-monster', zoneIndex: controller },
      { side: first, zoneType: 'spell', zoneIndex: 0 },
      { side: first, zoneType: 'field', zoneIndex: 0 },
      { side: second, zoneType: 'monster', zoneIndex: 4 },
      { side: second, zoneType: 'spell', zoneIndex: 3 }
    ]);
    const all = disabledBoardZones(0xffffffff, controller);
    assert.equal(all.length, 24);
    assert.equal(new Set(all.map(nativeBoardTargetSelector)).size, 24);
  }
  for (const mask of [-1, '0', 4.5, NaN, 2 ** 32]) assert.equal(disabledBoardZones(mask, 0), null);
  assert.equal(disabledBoardZones(1, 2), null);
  assert.deepEqual(disabledBoardZones(0, 1), []);
});

function protocol(controller = 0) {
  const ctx = createNativeVisualContext({ playerController: controller,
    getCardMetadata: id => ({ name: 'Source ' + id, privateValue: 'unrelated' }) });
  const chain = new PublicChain();
  const project = msg => {
    for (const event of translateNativeVisualEvents(msg, ctx).events) chain.receive(event);
  };
  const link = (n, player, zone) => project({ type: 70, controller: player, location: 8,
    sequence: zone, position: 1, code: 1000 + n, chain_size: n });
  return { chain, project, link };
}

for (const negation of [75, 76]) {
  test('two different public targets, reverse resolution and native negation ' + negation, () => {
    const { project, link, chain } = protocol(1);
    link(1, 1, 4);
    project({ type: 83, cards: [{ location: 4, controller: 0, sequence: 5, position: 8,
      get code() { assert.fail('Hidden card identity'); } }] });
    project({ type: 71, chain_size: 1 });
    link(2, 0, 0);
    project({ type: 83, cards: [{ location: 8, controller: 1, sequence: 4 }] });
    project({ type: 71, chain_size: 2 });
    // The target of a previous activation cannot be rebound by later events.
    project({ type: 83, cards: [{ location: 4, controller: 0, sequence: 0 }] });
    let [second, first] = chain.rows();
    assert.equal(first.source.side, 'player');
    assert.equal(first.targets[0].name, 'Extra 2');
    assert.equal(second.targets[0].selector, first.source.selector);
    assert.equal(second.targets.length, 1);
    assert.equal(second.source.side, 'opponent');
    assert.equal(second.name, 'Source 1002');
    assert.ok(!JSON.stringify(chain.rows()).includes('unrelated'));
    project({ type: 72, chain_size: 2 });
    assert.equal(chain.rows()[0].state, 'Résolution');
    project({ type: negation, chain_size: 1 });
    project({ type: 73, chain_size: 2 });
    project({ type: 72, chain_size: 1 });
    project({ type: 73, chain_size: 1 });
    project({ type: 74 });
    [second, first] = chain.rows();
    assert.equal(second.status, 'resolved');
    assert.equal(first.status, negation === 75 ? 'activation' : 'effect');
    assert.equal(first.live, false);
    assert.equal(chain.finished, true);
    link(1, 1, 1);
    assert.equal(chain.rows().length, 1);
    assert.equal(chain.rows()[0].targets.length, 0);
  });
}

test('no private observation or hand order is retained, moved slots cannot mark a replacement', () => {
  const chain = new PublicChain();
  const hidden = { get name() { assert.fail('hidden name'); }, hidden: true };
  const secret = { type: 'chain-pop', private: true, linkNumber: 1, get card() { assert.fail('private'); } };
  assert.equal(chain.receive(secret), false);
  assert.equal(chain.receive({ ...{ type: 'chain-pop', linkNumber: 2 }, card: hidden }), false);
  chain.receive({ type: 'chain-pop', linkNumber: 1, target: 'opponent', zoneType: 'hand', card: hidden,
    get zoneIndex() { assert.fail('hand order'); } });
  assert.equal(chain.rows()[0].name, 'Effet');
  assert.equal(chain.rows()[0].source.selector, null);
  const zone = { owner: 'player', zoneType: 'main', zoneIndex: 2 };
  chain.receive({ type: 'target', ...zone, linkNumber: 1 });
  assert.ok(chain.rows()[0].targets[0].selector);
  chain.receive({ type: 'move', from: zone, to: null, hidden: true });
  assert.equal(chain.rows()[0].targets[0].selector, null);
  assert.equal(chain.rows()[0].targets[0].name, 'Monstre 3');
  chain.reset();
  assert.deepEqual(chain.rows(), []);
});

test('a zero mask releases every formerly locked zone, a malformed event cannot release any', () => {
  const locked = new Set();
  const zones = new Map();
  const events = new BoardDuelEvents({ getElementById() {}, querySelector(selector) {
    if (!zones.has(selector)) zones.set(selector, {
      setAttribute() { locked.add(selector); }, removeAttribute() { locked.delete(selector); },
      classList: { remove() {} }
    });
    return zones.get(selector);
  } });
  const update = mask => events.handle({ type: 'field-disabled', fieldMask: mask }, 0);
  update(3);
  assert.equal(locked.size, 2);
  update(4);
  assert.equal(locked.size, 1);
  update(null);
  assert.equal(locked.size, 1);
  update(0);
  assert.equal(locked.size, 0);
});


test('a public chain draws only live source-target pairs and invalidates a moved target immediately', () => {
  const { chain, project, link } = protocol();
  link(1, 0, 3);
  const target = { location:4, controller:1, sequence:1, position:8 };
  project({ type:83, cards:[target,target,{location:2,controller:1,sequence:1}] });
  project({ type:71, chain_size:1 });
  link(2, 1, 2);
  project({ type:83, cards:[target] });
  const routes = () => chainRoutes(chain.rows());
  assert.deepEqual(routes().map(r => [r.n,r.side]), [[2,'opponent'],[1,'player']]);
  assert.equal(routes()[0].to,routes()[1].to);
  project({type:76, chain_size:2});
  assert.deepEqual(routes().map(r=>r.n),[1]);
  chain.receive({type:'move', from:{owner:'opponent',zoneType:'main',zoneIndex:1}});
  assert.deepEqual(routes(),[]);
  assert.equal(chain.rows()[0].targets[0].name,'Monstre 2');
  project({type:74});
  assert.deepEqual(routes(),[]);
});

test('projected targeting curves distinguish links and skip concealed or collapsed rectangles', () => {
  const a = {left:4,top:15,width:40,height:60};
  const b = {left:100,top:15,width:40,height:60};
  assert.notEqual(chainCurve(a,b,1).d,chainCurve(a,b,2).d);
  assert.match(chainCurve(a,b,1).tip,/^translate\(1/);
  for (const other of [null,a,{...b,height:0},{...b,left:NaN}]) assert.equal(chainCurve(a,other,1),null);
});

test('the last projected connection stops its camera tracking on reset, end or negation', () => {
  const nodes = new Set(), frames = new Set();
  const rect = left => ({ getBoundingClientRect:()=>({width:90,height:60,left,top:100}),isConnected:true });
  const doc = {getElementById:()=>rect(0), querySelector:s=>rect(s==='a'?100:260),
    createElementNS:()=>({isConnected:true, setAttribute(){},removeAttribute(){},appendChild(){},style:{},
      remove(){ nodes.delete(this); this.isConnected = false; }}),
    body:{appendChild:n=>nodes.add(n)}, defaultView:{
      requestAnimationFrame:cb=>{frames.add(cb);return cb;},cancelAnimationFrame:cb=>frames.delete(cb)
    }};
  const layer = new ChainTargetGuide(doc);
  const active = {live:true,n:1,source:{selector:'a'},targets:[{selector:'b'}],status:'pending'};
  for (const patch of [{live:false},{status:'activation'},{status:'effect'},{targets:[]},{source:null}]) {
    layer.show([active]);
    assert.deepEqual([nodes.size,frames.size],[1,1]);
    layer.show([{...active,...patch}]);
    assert.deepEqual([nodes.size,frames.size],[0,0]);
  }
  layer.show([active]);
  layer.clear();
  assert.deepEqual([nodes.size,frames.size],[0,0]);
});
