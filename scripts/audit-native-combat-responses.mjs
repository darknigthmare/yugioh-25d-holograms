import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';

const team = { startingDrawCount: 0, drawCountPerTurn: 0 };
const magician = 46986414, blue = 89631139, ultimate = 23995346, celtic = 91152256;
const mist = 55727845, shark = 37279508, prime = 31801517, lightning = 56832966, splash = 96864105;
const galaxy = 93717133, utopia = 84013237, waboku = 12607053, drain = 82732705;
const mirror = 44095762, wiretap = 34507039, jammer = 19252988, bribe = 77538567, tools = 3819470;
const tenyi = 39730727, mound = 269012, soul = 48680970, catastor = 26593852, drill = 71218746;
const falcon = 86221741, chaos = 55410871, beelze = 34408491, ehren = 44178886;
export const xyzMaterials = new Map([
  [mist, [15401633,15401633,15401633]], [shark, [85639257,85639257]],
  [prime, [blue,galaxy]], [lightning, [celtic,celtic]], [splash, [70781052,70781052,70781052]]
]);

export async function duel({resources,coreModule:C}, core, trial, run, choose = null) {
  const { OcgMessageType:M } = C;
  const messages = [];
  const all = type => messages.filter(m => m.type === type);
  const aiTeam = trial.drawPerTurn == null ? team : {...team,drawCountPerTurn:trial.drawPerTurn};
  const human = trial.playerDrawPerTurn == null ? team : {...team,drawCountPerTurn:trial.playerDrawPerTurn};
  const teams = [{...(trial.defending ? aiTeam : human),startingLP:trial.lp ?? 8000},trial.defending ? human : aiTeam];
  const game = new NativeDuelGame({
    onDecision(request) {
      const p = game.pendingNativeDecision;
      const decision = choose?.(p,request,messages,game);
      if (decision !== undefined) return decision;
      if (p.type === M.SELECT_CHAIN) {
        const last = game.runtime.queryField().chain.at(-1);
        if (trial.depth && last?.triggering_controller === game.controllerForSide('opponent')) return 0;
        if (trial.waboku && game.currentTurn === 'opponent') {
          const index = p.selects.findIndex(r => r.code === waboku);
          if (index >= 0) return index;
        }
        return p.forced ? 0 : null;
      }
      if (p.type === M.SELECT_EFFECTYN || p.type === M.SELECT_YESNO) return false;
      if (p.type === M.SELECT_CARD) return [request.candidates[0].uid];
      assert.fail('Unexpected ' + request.nativeKind);
    }
  }, {
    rulesMode:'native', nativeResources:resources, aiDifficulty:trial.difficulty, aiDelay:0,
    seed:[1n,2n,3n,4n], teams,
    validateDeck:()=>({valid:true,issues:[]}),
    runtimeOptions:{coreModule:C,createCore:()=>core,onMessages:batch=>messages.push(...batch)}
  });
  const add = (code,side,location,sequence=0,position=1) =>
    game.runtime.addCard({code,controller:game.controllerForSide(side),location,sequence,position});
  const links = () => all(M.CHAINING).map(m => m.code);
  try {
    const deck = [magician,blue,magician,blue].map(id=>({id}));
    const extra = trial.xyz === lightning ? [utopia,lightning] : trial.xyz ? [trial.xyz] : [];
    const startingPlayer = trial.defending ? 'opponent' : 'player';
    const aiDeck = trial.deckSize == null ? deck : Array.from({length:trial.deckSize},()=>({id:blue}));
    assert.equal(await game.initDecks(deck,aiDeck,[],extra.map(id=>({id})),{startingPlayer}),true);
    const result = await run({game,add,all,links,M});
    assert.equal(game.nativeError,null);
    assert.deepEqual(game.runtime.errors,[]);
    assert.deepEqual(all(M.RETRY),[]);
    assert.equal(game.runtime.options.flags,NATIVE_TCG_DUEL_FLAGS);
    return result;
  } finally { game.dispose(); }
}

// No pre-attached cards. The AI must first summon the Xyz monster
// using actual materials from its own board and Extra Deck.
async function payment(inputs, core, trial) {
  const { xyz, reverse, target, defending, cost, damage, attack, lp=8000 } = trial;
  return duel(inputs,core,trial,async ({game,add,all,links,M}) => {
    const cards = [...xyzMaterials.get(xyz)];
    if (reverse) cards.reverse();
    cards.forEach((code,i) => add(code,'opponent',4,i));
    add(target,'player',4);
    if (trial.disabled) add(drain,'player',8);
    if (trial.waboku) add(waboku,'player',8,0,8);
    if (trial.tenyi) add(tenyi,'player',8,5);
    assert.equal(await game.start(),true);
    if (defending) {
      assert.equal(await game.changePhase('battle'),true);
      assert.equal(await game.executeAttack(0,0),true);
    } else assert.equal(await game.changePhase('end'),true);
    const host = game.opponentMonsters.find(card => card?.nativeCode === xyz);
    const remaining = host?.xyzMaterials.map(card=>card.nativeCode);
    const initial = xyz === lightning ? 3 : cards.length;
    const spent = remaining && initial - remaining.length;
    const attacks = all(M.ATTACK).length;
    const actualLP = game.playerLP;
    const expectedLP = Math.max(0,lp-damage);
    const paid = links().filter(code => code === xyz).length;
    const passed = spent === cost && paid === Number(cost > 0) && attacks === Number(attack)
      && (xyz !== prime || remaining.includes(galaxy))
      && actualLP === expectedLP && game.opponentLP === 8000
      // A lethal hit ends the duel before battle destruction is processed.
      && (expectedLP === 0 ? game.winner === 'opponent' : Boolean(game.playerMonsters[0]) === !attack);
    return {family:'xyz',...trial,expectedLP,actualLP,spent,attacks,remaining,links:links(),passed};
  });
}

function payments() {
  const trials = [];
  // The target exceeds the printed ATK. A successful Xyz payment
  // reverses the outcome both when attacking and when attacked.
  for (const [xyz,target,cost,damage] of [[mist,blue,1,100],[shark,blue,1,600],
    [prime,ultimate,1,1100],[lightning,ultimate,2,500],[splash,ultimate,1,3000]]) {
    for (const defending of [false,true]) trials.push({name:'turnaround',xyz,target,cost,damage,attack:true,defending});
    if (xyz !== mist) {
      const base = new Map([[shark,1200],[prime,2600],[lightning,1100],[splash,1600]]).get(xyz);
      trials.push({name:'hold',xyz,target:celtic,cost:0,damage:base,attack:true});
      trials.push({name:'finish',xyz,target:celtic,cost,damage:base+100,lp:base+100,attack:true});
    }
    trials.push({name:'disabled',xyz,target,cost:0,damage:0,attack:false,disabled:true},
      {name:'waboku',xyz,target,cost:0,damage:0,attack:false,waboku:true});
    if (xyz === mist || xyz === shark) {
      trials.push({name:'monster-immune',xyz,target:blue,cost:0,damage:0,attack:false,tenyi:true});
      trials.push({name:'all-immune',xyz,target:falcon,cost:0,damage:0,attack:false});
    }
  }
  return trials;
}

const protections = [
  {name:'all-effects',attacker:catastor,target:falcon},
  {name:'dragon',attacker:drill,target:chaos},
  {name:'beelze',attacker:drill,target:beelze},
  {name:'return',attacker:ehren,target:beelze,clear:true},
  {name:'tenyi',attacker:catastor,target:blue,field:tenyi},
  {name:'tenyi-other',attacker:catastor,target:blue,field:tenyi,own:true},
  {name:'tenyi-effect',attacker:catastor,target:galaxy,field:tenyi,clear:true},
  {name:'mound',attacker:catastor,target:ultimate,field:mound},
  {name:'mound-other',attacker:catastor,target:ultimate,field:mound,own:true},
  {name:'mound-low',attacker:catastor,target:blue,field:mound,clear:true},
  {name:'mound-return',attacker:ehren,target:ultimate,field:mound,clear:true},
  {name:'soul',attacker:drill,target:magician,soul:true},
  {name:'soul-other',attacker:drill,target:magician,soul:true,own:true,clear:true},
  {name:'soul-set',attacker:drill,target:magician,soul:true,set:true,clear:true},
  {name:'both',attacker:drill,target:magician,soul:true,field:tenyi},
  {name:'soul-disabled',attacker:drill,target:magician,soul:true,decree:true,clear:true}
];

async function immunity(inputs,core,trial) {
  const {attacker,target,field,own,reverse,clear=false} = trial;
  return duel(inputs,core,trial,async ({game,add,all,links,M}) => {
    const slot = Number(reverse), side = own ? 'opponent' : 'player';
    add(attacker,'opponent',4);
    add(target,'player',4,slot,attacker===catastor?1:4);
    add(magician,'player',4,1-slot);
    if (field) add(field,side,8,5);
    if (trial.soul) add(soul,side,8,1,trial.set?8:1);
    if (trial.decree) add(51452091,'player',8,2);
    const protect = !trial.decree;
    if (protect) add(waboku,'player',8,0,8);
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('end'),true);
    const attacks = all(M.ATTACK).map(m => m.target?.sequence);
    const removed = !game.playerMonsters[slot];
    const passed = removed === clear && !!game.playerMonsters[1-slot] && attacks.length === Number(clear)
      && (!clear || attacks[0] === slot) && game.playerLP === 8000 && game.opponentLP === 8000
      && (!protect || links()[0] === waboku);
    return {family:'immunity',...trial,clear,removed,attacks,links:links(),passed};
  });
}

async function exchange(inputs,core,trial) {
  const {depth,reverse,opening,limited} = trial;
  return duel(inputs,core,trial,async ({game,add,all,links,M}) => {
    const cards = limited ? [bribe,jammer] : [bribe,wiretap,jammer,tools];
    if (reverse) cards.reverse();
    [opening,...cards].forEach((code,i)=>add(code,'opponent',8,i,8));
    const replies = [wiretap,wiretap,wiretap,jammer].slice(0,depth);
    replies.forEach((code,i)=>add(code,'player',8,i,8));
    // When the Battle Phase ends, only the more general answer can
    // negate the subsequent Spell. A successful Bribe grants one draw.
    const greed = 55144522;
    if (trial.follow) add(greed,'player',8,4,8);
    add(blue,'player',4);
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('battle'),true);
    assert.equal(await game.executeAttack(0,null),true);
    const answers = (limited ? [jammer,bribe] : [jammer,wiretap,bribe,tools]).slice(0,depth);
    const expected = [opening,...replies.flatMap((card,i)=>[card,answers[i]])];
    const expectedNegated = replies.map((_,i)=>2*(depth-i));
    if (trial.follow) {
      assert.equal(await game.changePhase('main2'),true);
      assert.equal(await game.activateSetSpellTrap(4),true);
      expected.push(greed,bribe);
      expectedNegated.push(1);
    }
    const negated = all(M.CHAIN_NEGATED).map(m=>m.chain_size);
    const draws = all(M.DRAW).filter(m=>m.player===game.playerController).length;
    const passed = String(links()) === String(expected)
      && String(negated) === String(expectedNegated)
      && game.opponentLP === (answers.includes(tools) ? 7000 : 8000)
      && draws === Number(expected.includes(bribe))
      && !!game.playerMonsters[0] === (opening === waboku);
    return {family:'counter',...trial,expected,links:links(),negated,draws,lp:game.opponentLP,passed};
  });
}

export async function auditNativeCombatResponses() {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows = [];
  async function add(fn,trial) {
    try { rows.push(await fn(inputs,core,trial)); }
    catch (error) { rows.push({trial,passed:false,error:String(error.message),location:error.stack.split('\n').find(l=>l.includes('file://'))}); }
  }
  for (const difficulty of ['normal','hard']) {
    for (const trial of payments()) {
      for (const reverse of trial.xyz === prime ? [false,true] : [false]) await add(payment,{...trial,difficulty,reverse});
    }
    for (const reverse of [false,true]) {
      for (const trial of protections) await add(immunity,{...trial,difficulty,reverse,waboku:!trial.decree});
      for (const opening of [mirror,waboku]) for (const limited of [false,true]) {
        for (const depth of limited ? [1,2] : [1,2,3,4]) {
          await add(exchange,{opening,difficulty,reverse,limited,depth,defending:true});
          if (depth <= (limited ? 1 : 2)) {
            await add(exchange,{opening,difficulty,reverse,limited,depth,defending:true,follow:true});
          }
        }
      }
    }
  }
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = await auditNativeCombatResponses();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(r => !r.passed)) process.exitCode = 1;
}
