import test from 'node:test';
import assert from 'node:assert/strict';
import { battleTargets, battleAimLabel, bindBattleTargeting } from '../src/ui/BattleTargeting.js';

function element(dataset = {}, left = 0, names = []) {
  const listeners = new Map(), classes = new Set(names), attrs = new Map();
  return {
    dataset, children: [], clicks: 0, isConnected: true, hidden: false,
    getBoundingClientRect: () => ({ left, right: left + 70, top: 20, bottom: 110 }),
    classList: { add: name => classes.add(name), remove: name => classes.delete(name), contains: name => classes.has(name) },
    addEventListener: (key, fn) => listeners.set(key, fn),
    getAttribute: key => attrs.get(key),
    setAttribute: (key, value) => attrs.set(key, value),
    removeAttribute: key => attrs.delete(key),
    appendChild(child) { this.children.push(child); },
    contains(child) { return child === this || this.children.includes(child); },
    closest() { return null; },
    click() { this.clicks++; listeners.get('click')?.({}); },
    key(key, target) {
      const event = { key, target, preventDefault() { this.prevented = true; }, stopImmediatePropagation() {} };
      listeners.get('keydown')(event);
      return event.prevented;
    },
    focus() { this.focused = true; },
    scrollIntoView() {}
  };
}

function fixture(stadium) {
  const doc = element(), field = element(), board = element(), direct = element({ attacker: 'first' });
  field.after = bar => { field.bar = bar; };
  doc.getElementById = id => id === 'parallax-container' ? field : direct;
  doc.createElement = () => element();
  direct.id = 'btn-attack-direct';
  const zone = (side, zoneType, index, left) => element({ side, zoneType, index }, left,
    [side === 'player' ? 'attacker-active' : 'can-target']);
  const source = zone('player', 'monster', 0, 5), main = zone('opponent', 'monster', 3, 8);
  const extra = zone('opponent', 'extra-monster', 1, 90);
  const attacker = { uid: 'first', currentAtk: 1800 };
  const defenders = { main: { name: 'Défenseur', currentDef: 2000, position: 'defense' },
    extra: { name: 'Lien', currentAtk: 0 } };
  const game = {
    turnCount: 4, currentPhase: 'battle', currentTurn: 'player',
    getMonsterEntry: (side, slot) => ({ card: side === 'player' ? attacker : defenders[slot.zoneType] })
  };
  board.ownerDocument = doc;
  board.querySelector = () => source;
  board.querySelectorAll = () => [extra, main];
  board.appendChild(source);
  let blocked = false;
  const targeting = bindBattleTargeting({ board, stadium, currentGame: () => game, blocked: () => blocked,
    cancel: () => source.classList.remove('attacker-active') });
  targeting.refresh();
  const [prev, summary, next, attack, cancel] = field.bar.children;
  return { board, direct, main, extra, attacker, defenders, source, doc, game, targeting, bar: field.bar,
    prev, summary, next, attack, cancel, block: () => { blocked = true; } };
}

test('aim cycles through physical targets and the direct button without submitting until the chosen action', () => {
  const f = fixture();
  assert.deepEqual(battleTargets(f.board, f.direct), [f.main, f.extra, f.direct]);
  assert.equal(f.summary.children[1].textContent, 'ATK 1800 → DEF 2000');
  f.next.click();
  assert.equal(f.summary.children[1].textContent, 'ATK 1800 → ATK 0');
  assert.equal(f.extra.classList.contains('battle-aimed'), true);
  f.targeting.refresh();
  assert.equal(f.extra.classList.contains('battle-aimed'), true);
  f.next.click();
  assert.equal(f.summary.children[1].textContent, 'ATK 1800 → Attaque directe');
  assert.equal(f.direct.clicks, 0);
  f.prev.click();
  f.attack.click();
  assert.deepEqual([f.main.clicks, f.extra.clicks, f.direct.clicks], [0, 1, 0]);
});

test('five red direct slots collapse into one aim and no missing permission is inferred', () => {
  const f = fixture();
  f.board.querySelectorAll = () => Array.from({ length: 5 }, () => element({ side: 'opponent', directTarget: 'true' }));
  f.targeting.refresh();
  assert.equal(f.next.hidden, true);
  assert.equal(f.direct.classList.contains('battle-aimed'), true);
  f.direct.disabled = true;
  f.attack.click();
  assert.equal(f.direct.clicks, 0);
  assert.equal(f.bar.hidden, true);
});

test('a face-down defender exposes only its public position and its zone', () => {
  const f = fixture();
  f.defenders.main = new Proxy({ isSetFaceDown: true }, {
    get(value, key) { assert.equal(key, 'isSetFaceDown'); return value[key]; }
  });
  assert.deepEqual(battleAimLabel(f.game, f.source, f.main), { name: 'Zone 4', readout: 'ATK 1800 → Carte face cachée' });
  f.targeting.refresh();
  assert.match(f.attack.getAttribute('aria-label'), /Zone 4 · ATK 1800 → Carte face cachée/);
  f.attack.click();
  assert.equal(f.main.clicks, 1);
});

test('Escape clears aim and returns to the attacker. Arrows move focus to the declaration button only', () => {
  const f = fixture();
  assert.ok(f.doc.key('End', f.source));
  assert.equal(f.attack.focused, true);
  assert.equal(f.direct.classList.contains('battle-aimed'), true);
  assert.ok(f.doc.key('ArrowLeft', f.attack));
  assert.equal(f.extra.classList.contains('battle-aimed'), true);
  assert.ok(f.doc.key('Escape', f.attack));
  assert.equal(f.bar.hidden, true);
  assert.equal(f.extra.classList.contains('battle-aimed'), false);
  assert.equal(f.source.focused, true);
  assert.equal(f.main.clicks + f.extra.clicks + f.direct.clicks, 0);
});

test('neither a reused slot, an expired battle nor a secondary dialog may submit an old selection', () => {
  for (const change of [
    f => { f.attacker.uid = 'new'; },
    f => { f.defenders.main = { ...f.defenders.main }; },
    f => { delete f.defenders.main; },
    f => { f.game.turnCount++; },
    f => { f.game.currentPhase = 'main2'; },
    f => { f.game.isResolvingAction = true; },
    f => { f.game.hasMonsterAttacked = () => true; },
    f => { f.block(); assert.equal(f.doc.key('Escape', f.attack), undefined); }
  ]) {
    const f = fixture();
    change(f);
    f.attack.click();
    assert.equal(f.main.clicks + f.extra.clicks + f.direct.clicks, 0);
  }
});
function arena(){
  let viewer;
  const f=fixture({available:()=>true,active:()=>true,choose:c=>{viewer=c;}});
  const actions={attackCardUids:['first'],directAttackCardUids:['first']};
  const open=f.bar.children.at(-1);
  assert.ok(open.hidden);
  Object.assign(f.game,{engine:'ocgcore-wasm',playerLP:7300,opponentLP:120,getAvailableActions:()=>actions});
  Object.assign(f.attacker,{id:'46986414',name:'Magicien Sombre',attribute:'DARK'});
  f.defenders.main={id:'89631139',name:'Dragon Blanc aux Yeux Bleus',currentDef:2100,position:'defense'};
  f.defenders.extra={id:'77637979',name:'Araignée Lien',currentAtk:1000,position:'attack'};
  f.targeting.refresh();
  assert.ok(!open.hidden);
  open.click();
  return {f,open,actions,viewer};
}

test('the arena uses the existing public targets and rechecks every slot and direct permission on commit',()=>{
  for(const n of [0,1,2]){
    const {f,viewer}=arena();
    assert.equal(viewer.index,0);
    assert.equal(viewer.count,3);
    const shot=viewer.lens(n);
    assert.equal(shot.attacker.id,'46986414');
    assert.deepEqual(shot.life,[7300,120]);
    assert.deepEqual(shot.slots,[0,n===0?3:-1]);
    assert.ok(!JSON.stringify(shot).includes('first'));
    assert.equal(shot.defender?.id,['89631139','77637979',undefined][n]);
    assert.equal(f.main.clicks+f.extra.clicks+f.direct.clicks,0);
    viewer.declare(n);
    assert.equal([f.main,f.extra,f.direct][n].clicks,1);
    viewer.declare(n);
    assert.equal(f.main.clicks+f.extra.clicks+f.direct.clicks,1);
  }
  for(const change of [
    ({f})=>{f.defenders.main={...f.defenders.main};},
    ({f})=>{f.attacker.uid='other';},
    ({f})=>{f.game.isResolvingAction=true;},
    ({f})=>{f.game.turnCount++;},
    ({f})=>{f.targeting.clear();},
    ({actions})=>{actions.attackCardUids=[];},
    ({actions})=>{actions.directAttackCardUids=[];},
    ({open})=>open.click(),
    ({f})=>f.block()
  ]){
    const sample=arena(),{f,viewer}=sample;
    change(sample);
    viewer.declare(2);
    assert.equal(f.main.clicks+f.extra.clicks+f.direct.clicks,0);
  }
});

test('the lens cannot read an opposing card back, even when opened from a different target',()=>{
  const {f,open}=arena();
  f.defenders.extra=new Proxy({isSetFaceDown:true},{
    get(obj,key){assert.equal(key,'isSetFaceDown');return obj[key];}
  });
  let view;
  const rig=fixture({available:()=>true,active:()=>true,choose:c=>{view=c;}});
  Object.assign(rig.attacker,f.attacker);
  rig.defenders.extra=f.defenders.extra;
  rig.game.engine='ocgcore-wasm';
  rig.game.getAvailableActions=f.game.getAvailableActions;
  rig.targeting.refresh();
  rig.bar.children.at(-1).click();
  assert.deepEqual(view.lens(1).defender,{name:'Carte face cachée',back:true});
  rig.defenders.extra={...f.defenders.main};
  view.declare(1);
  assert.equal(rig.extra.clicks,0);
});
