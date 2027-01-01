import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { duel } from './audit-native-combat-responses.mjs';
import { session } from './audit-native-public-effects.mjs';

const blue = 89631139, ultimate = 23995346, queen = 38999506, magician = 46986414, celtic = 91152256;
const ox = 5053103, dragon = 67724379, elf = 69140098, laJinn = 97590747, drill = 71218746;
const mystical = 15025844, alex = 43096270, cyber = 74157028, whale = 5614808, twin = 2129638;
const damage = 20735371, decree = 51452091, tenyi = 39730727, darkHonest = 26914168;
const jar = 83968380, upstart = 70368879, hole = 53129443, raigeki = 12580477;
const vigilance = 82382815, judgment = 41420027, bribe = 77538567, jammer = 77414722;

async function attackers(inputs,core,trial) {
  const {ally,targets,reverse,repeat,direct} = trial;
  return duel(inputs,core,trial,async ({game,add,all,M})=>{
    ally.forEach((card,i)=>add(card,'opponent',4,i));
    (reverse ? targets.toReversed() : targets).forEach(([card,pos],i)=>add(card,'player',4,i,pos));
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('end'),true);
    const attacks = all(M.ATTACK).map(m => [m.card.sequence,m.target?.sequence ?? null]);
    const cleared = game.playerMonsters.every(card=>!card);
    const passed = cleared && attacks.length === 3 && game.opponentLP === 8000
      && attacks.filter(a=>a[0]===0).length === (repeat ? 2 : 1)
      && (direct == null || attacks.at(-1)[0]===direct && attacks.at(-1)[1]===null);
    return {family:repeat?'double':'triple',...trial,attacks,cleared,lp:game.playerLP,passed};
  });
}

async function protect(inputs,core,trial) {
  const {target,reverse,defense,source,after,immune,second} = trial;
  return duel(inputs,core,trial,async ({game,add,all,links,M})=>{
    add(source,'player',4);
    if (second) add(blue,'player',4,1);
    add(target,'opponent',4,0,defense?4:1);
    if (after) add(after,'opponent',8,after===tenyi?5:2);
    if (immune) add(darkHonest,'opponent',2,0,8);
    else add(damage,'opponent',8,Number(reverse),8);
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('battle'),true);
    assert.equal(await game.executeAttack(0,0),true);
    const survived = !game.winner && game.opponentMonsters[0]?.nativeCode===target;
    const secondAttack = Boolean(second && survived && await game.executeAttack(1,0));
    const hits = all(M.BATTLE).length;
    const span = all(M.DAMAGE_STEP_START).length;
    const protection = all(M.CHAINING).filter(m=>m.code===damage).length;
    const lp = [game.playerLP,game.opponentLP];
    const preserved = game.opponentHand.some(c=>c.id===darkHonest);
    const passed = survived===trial.survive && String(lp)===String(trial.expected)
      && protection===Number(trial.activate) && (!immune || preserved)
      && secondAttack===!!second && (!second || !game.opponentMonsters[0])
      && hits===span && span===1+Number(!!second);
    return {family:'damage',...trial,survived,secondAttack,hits,span,links:links(),lp,preserved,passed};
  });
}

async function exchange(inputs,core,trial) {
  const {ai,first,second,third,counter,amount,reverse,extra} = trial;
  const foe = 1-ai;
  const cards = [[blue,ai,4],[first,foe,8,0],[second,foe,8,1],[third,foe,8,2],[counter,ai,8,Number(reverse)]];
  if (extra) cards.push([extra,ai,8,Number(!reverse)]);
  if (counter===jammer || extra===jammer) cards.push([celtic,ai,2]);
  for (const controller of [0,1]) for (const card of [blue,queen,celtic]) cards.push([card,controller,1]);
  return session(inputs,core,ai,cards,async ({runtime,messages,activate,end,M})=>{
    if (!ai) await end();
    for (const spell of [first,second,third]) await activate(spell);
    const links = messages.filter(m=>m.type===M.CHAINING).map(m=>m.code);
    const expected = [first,second,third,counter];
    const saved = runtime.queryCount(ai,4)===1;
    const lp = runtime.queryField().players[ai].lp;
    const expectedLP = (8000+(first===upstart?1000:0)-amount)/(counter===judgment?2:1);
    const passed = String(expected)===String(links) && saved && lp===expectedLP
      && messages.filter(m=>m.type===M.CHAIN_NEGATED).length===1
      && messages.filter(m=>m.type===M.CHAIN_END).length===3 && runtime.queryCount(ai,8)===Number(!!extra);
    return {family:'chains',...trial,links,lp,expectedLP,saved,passed};
  });
}

export async function auditNativeBattleSequences() {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows = [];
  async function add(fn,trial) {
    try { rows.push(await fn(inputs,core,trial)); }
    catch (error) { rows.push({trial,passed:false,error:String(error.message),location:error.stack.split('\n').find(l=>l.includes('file://'))}); }
  }
  for (const difficulty of ['normal','hard']) for (const reverse of [false,true]) {
    const turn = {difficulty,reverse};
    for (const ally of [[blue,elf,dragon],[blue,dragon,elf],[elf,dragon,blue]])
      await add(attackers,{...turn,ally,targets:[[queen,1],[ox,1],[celtic,1]]});
    for (const ally of [[drill,laJinn,elf],[laJinn,drill,elf],[laJinn,elf,drill]])
      await add(attackers,{...turn,ally,targets:[[mystical,4],[alex,4],[celtic,1]]});
    for (const repeat of [cyber,whale,twin]) {
      await add(attackers,{...turn,ally:[repeat,blue],repeat,targets:[[blue,4],[queen,4]],direct:1});
      await add(attackers,{...turn,ally:[repeat,dragon],repeat,targets:[[blue,4],[queen,4],[celtic,1]]});
    }
    for (const sample of [
      {source:blue,target:magician,lp:500,survive:false,activate:false,expected:[8000,0]},
      {source:blue,target:celtic,survive:true,activate:true,expected:[4800,6400]},
      {source:blue,target:magician,survive:true,activate:true,expected:[7000,7500]},
      {source:blue,target:mystical,defense:true,survive:true,activate:true,expected:[8000,8000]},
      {source:blue,target:magician,survive:true,activate:true,second:true,expected:[7000,7000]},
      {source:blue,target:mystical,defense:true,survive:true,activate:true,second:true,expected:[8000,8000]},
      {source:blue,target:magician,after:decree,survive:false,activate:false,expected:[8000,7500]},
      {source:dragon,target:magician,survive:true,activate:false,expected:[7000,8000]},
      {source:ultimate,target:magician,after:tenyi,immune:true,survive:false,activate:false,expected:[8000,6000]},
      {source:41517789,target:magician,immune:true,survive:false,activate:false,expected:[8000,7300]}
    ]) await add(protect,{...turn,...sample,defending:true});
  }
  for (const ai of [0,1]) for (const first of [upstart,jar]) for (const third of [hole,raigeki])
    for (const [second,amount] of [[76103675,200],[46130346,500],[19523799,800],[46918794,1000]])
      for (const [counter,extra] of [[judgment],[bribe],[jammer],[vigilance,judgment],[vigilance,jammer],[jammer,bribe]])
        for (const reverse of [false,true]) await add(exchange,{ai,first,second,third,counter,extra,amount,reverse});
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = await auditNativeBattleSequences();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(r => !r.passed)) process.exitCode = 1;
}
