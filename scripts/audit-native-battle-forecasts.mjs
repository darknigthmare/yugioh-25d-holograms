import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { duel } from './audit-native-combat-responses.mjs';
import { session } from './audit-native-public-effects.mjs';

const blue = 89631139, ultimate = 23995346, celtic = 91152256, alex = 43096270, mokey = 27288416;
const skillDrain = 82732705, marsh = 31305911, evacuation = 94192409, pierce = 55410871, garura = 11765832;
const sanctuary = 56433456, damage = 20735371, barrier = 53239672, mst = 5318639;
const wombat = 9637706, prime = 12298909, hole = 53129443, raigeki = 12580477;
const jammer = 77414722, wiretap = 34507039, judgment = 41420027, drain = 59344077;
const vanity = 24838456, thunder = 12682213, upstart = 70368879;
const sweepers = [2134346,10526791,11443677,12307878,13076804,15894048,18940556,
  36717258,51788412,63972571,75840616,85605684,95793022,98630720];

// Remove a defender at declaration, before the optional replay. The
// native engine alone decides which attackers and targets remain legal.
function reply(inputs,trap,location,sequence,controller=0) {
  const M = inputs.coreModule.OcgMessageType;
  return (p,request,messages) => {
    if (!messages.some(m=>m.type===M.ATTACK)) return;
    if (p.type===M.SELECT_CHAIN) {
      const index = p.selects.findIndex(r=>r.code===trap);
      if (index >= 0) return index;
    }
    if (p.type===M.SELECT_CARD) {
      const slot = sequence ?? messages.find(m=>m.type===M.ATTACK).target.sequence;
      const i = p.selects.findIndex(r=>r.controller===controller && r.location===location && r.sequence===slot);
      assert.ok(i>=0);
      return [request.candidates[i].uid];
    }
  };
}

async function fourth(inputs,core,trial) {
  const {source,reverse,replay,allies} = trial;
  return duel(inputs,core,trial,async ({game,add,all,M,links})=>{
    const lead=Number(reverse), follow=1-lead;
    add(source,'opponent',4,lead);
    add(ultimate,'opponent',4,follow);
    if (allies) {
      add(blue,'opponent',4,2);
      add(alex,'opponent',4,3);
    }
    add(celtic,'player',4,0,4);
    add(alex,'player',4,1,4);
    add(mokey,'player',4,2,4);
    if (replay) {
      add(alex,'player',4,3,4);
      add(evacuation,'player',8,0,8);
    }
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('end'),true);
    const attacks = all(M.ATTACK).map(m => [m.card.sequence,m.target?.sequence ?? null]);
    const replays = all(M.SELECT_YESNO).filter(m=>m.description===30n).length;
    const cleared = game.playerMonsters.every(card=>!card);
    const last = attacks.slice(Number(replay));
    const passed = cleared && replays===Number(replay) && last.length===4
      && (allies ? new Set(last.map(([index])=>index)).size===4 : last.slice(0,3).every(([index])=>index===lead))
      && (!replay || attacks[0][1]!==last[0][1]) && last[3][0]===follow
      && last[3][1]===null && game.playerLP<=trial.lp-4500 && game.opponentLP===8000;
    return {trial,attacks,replays,cleared,lp:game.playerLP,links:links(),passed};
  },replay?reply(inputs,evacuation,4):null);
}

async function switchTarget(inputs,core,trial) {
  const {source,reverse,protection,expected} = trial;
  const slot = Number(reverse);
  return duel(inputs,core,trial,async ({game,add,all,M,links})=>{
    add(source,'opponent',4);
    add(alex,'player',4,slot,source===pierce?4:1);
    add(marsh,'player',4,1-slot,4);
    add(evacuation,'player',8,0,8);
    if (protection) add(protection,'player',8,2);
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('end'),true);
    const attacks = all(M.ATTACK).map(m => m.target?.sequence);
    const replays = all(M.SELECT_YESNO).filter(m=>m.description===30n).length;
    const removed = !game.playerMonsters[1-slot];
    const change = expected!==8000 || protection===skillDrain;
    const passed = replays===1 && attacks[0]===slot && attacks.length===(change?2:1)
      && removed===(protection===skillDrain)
      && (attacks.length===1 || attacks[1]===1-slot) && game.playerLP===expected && game.opponentLP===8000;
    return {trial,attacks,replays,removed,lp:game.playerLP,links:links(),passed};
  },reply(inputs,evacuation,4,slot));
}

async function combat(inputs,core,trial) {
  const {source,target,position,reverse,protection,remove,expected,activate} = trial;
  const slot = Number(reverse);
  const zone = [prime,wombat].includes(protection)?4:8;
  const seq = protection===sanctuary?5:2;
  return duel(inputs,core,trial,async ({game,add,all,M,links})=>{
    add(source,'player',4);
    add(target,'opponent',4,slot,position);
    add(damage,'opponent',8,slot,8);
    add(protection,zone===4?'player':'opponent',zone,seq);
    if (remove) add(mst,'player',8,0,8);
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('battle'),true);
    assert.equal(await game.executeAttack(0,slot),true);
    const actual = [game.playerLP,game.opponentLP];
    const activated = links().includes(damage);
    const passed = activated===activate && String(actual)===String(expected)
      && (expected[0]!==0 || expected[1]!==0 || game.winner==='draw') && all(M.BATTLE).length===1
      && all(M.DAMAGE_STEP_START).length===1 && links().includes(mst)===remove;
    return {trial,activated,actual,links:links(),passed};
  },remove?reply(inputs,mst,8,seq,0):null);
}

async function exchange(inputs,core,trial) {
  const {ai,first,reverse,counter} = trial;
  const foe = 1-ai, second = first===hole?raigeki:hole;
  const left=Number(reverse);
  const cards = [[blue,ai,4,0],[first,foe,8,0],[wiretap,foe,8,2],
    [jammer,ai,8,left],[counter,ai,8,1-left],[celtic,ai,2]];
  cards.push([second,foe,8,1],[judgment,ai,8,3]);
  if (counter===drain) cards.push([upstart,foe,8,3]);
  for (const controller of [0,1]) for (const code of [blue,celtic,hole,raigeki]) cards.push([code,controller,1]);
  const { OcgMessageType:M,OcgResponseType:R } = inputs.coreModule;
  return session(inputs,core,ai,cards,async ({runtime,messages,activate,end})=>{
    if (!ai) await end();
    await activate(first);
    const middle = runtime.queryField().players[ai].lp;
    const remaining = runtime.queryCount(ai,2);
    if (counter===drain) await activate(upstart);
    await activate(second);
    const links = messages.filter(m=>m.type===M.CHAINING).map(m=>m.code);
    const negated = messages.filter(m=>m.type===M.CHAIN_NEGATED).length;
    const saved = runtime.queryCount(ai,4)===1;
    const hand = runtime.queryCount(ai,2);
    const lp = runtime.queryField().players[ai].lp;
    const passed = saved && middle===4000 && (counter===drain
      ? lp===5000 && hand===0 && remaining===1 && negated===3
        && String(links)===String([first,drain,wiretap,judgment,upstart,second,jammer])
      : lp===2000 && hand===0 && negated===(counter===vanity?4:3)
        && String(links)===String(counter===vanity?[first,jammer,wiretap,vanity,second,judgment]
          :[first,jammer,wiretap,judgment,second,thunder]));
    return {trial,links,middle,lp,remaining,hand,negated,saved,passed};
  },(p,messages,runtime)=>{
    if (p.type!==M.SELECT_CHAIN || p.player!==foe || runtime.queryField().chain.length!==2) return;
    const index = p.selects.findIndex(r=>r.code===wiretap);
    if (index>=0) return {type:R.SELECT_CHAIN,index};
  });
}

export async function auditNativeBattleForecasts() {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows = [];
  async function add(fn,trial) {
    try { rows.push(await fn(inputs,core,trial)); }
    catch (error) { rows.push({trial,passed:false,error:String(error.message),location:error.stack.split('\n').find(l=>l.includes('file://'))}); }
  }
  for (const difficulty of ['normal','hard']) for (const reverse of [false,true]) {
    const turn = {difficulty,reverse};
    for (const source of sweepers) await add(fourth,{...turn,source,family:'fourth',replay:false,lp:20000});
    for (const source of [2134346,10526791,36717258,75840616])
      await add(fourth,{...turn,source,family:'fourthReplay',replay:true,lp:20000});
    for (const source of [celtic,46986414]) for (const replay of [false,true])
      await add(fourth,{...turn,source,family:'allies',replay,lp:20000,allies:true});
    for (const [source,protection,expected] of [[blue,null,8000],[ultimate,null,8000],[pierce,barrier,8000],
      [pierce,null,1000],[blue,skillDrain,8000]])
      await add(switchTarget,{...turn,source,protection,expected,family:'replay'});
    for (const [source,target,position,lp,protection,remove,activate,expected] of [
      [pierce,celtic,4,5000,wombat,false,false,[8000,0]],
      [pierce,celtic,4,5000,prime,false,false,[8000,0]],
      [pierce,marsh,4,8000,wombat,false,false,[8000,1000]],
      [pierce,marsh,4,8000,prime,false,false,[8000,1000]],
      [pierce,marsh,4,8000,sanctuary,false,false,[8000,8000]],
      [pierce,marsh,4,8000,sanctuary,true,true,[0,1000]],
      [pierce,celtic,4,5000,barrier,true,true,[0,0]],
      [garura,mokey,1,2000,sanctuary,false,true,[8000,2000]],
      [garura,mokey,1,2000,sanctuary,true,false,[8000,0]]
    ]) await add(combat,{...turn,source,target,position,lp,protection,remove,activate,expected,defending:true,family:'damage'});
  }
  for (const ai of [0,1]) for (const first of [hole,raigeki]) for (const reverse of [false,true])
    for (const counter of [drain,vanity,thunder]) await add(exchange,{family:'chains',ai,first,reverse,counter});
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = await auditNativeBattleForecasts();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(r => !r.passed)) process.exitCode = 1;
}
