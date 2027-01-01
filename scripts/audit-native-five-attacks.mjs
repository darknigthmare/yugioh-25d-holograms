import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { duel } from './audit-native-combat-responses.mjs';
import { session } from './audit-native-public-effects.mjs';

const blue=89631139, ultimate=23995346, celtic=91152256, alex=43096270, mokey=27288416;
const magician=46986414, queen=38999506, ghost=17238333;
const guard=21615956, lily=79575620, roar=66518841, half=6799227, damage=20735371;
const cipher=79853073, lind=52339733, warrior=11321183;
const judgment=41420027, jammer=77414722, hole=53129443, raigeki=12580477;
const fissure=66788016, hammer=26412047, smashing=97169186;
const sweepers=[2134346,10526791,11443677,13076804,36717258,63972571,75840616,85605684,95793022,98630720];

async function offense(inputs,core,trial) {
  const {source,reverse,family} = trial;
  return duel(inputs,core,trial,async ({game,add,all,M})=>{
    const lead=Number(reverse), strike=1-lead;
    add(source,'opponent',4,lead);
    add(ultimate,'opponent',4,strike);
    if (family==='allies') {
      add(blue,'opponent',4,2);
      add(magician,'opponent',4,3);
      add(queen,'opponent',4,4);
    }
    add(celtic,'player',4,0,4);
    add(alex,'player',4,1,4);
    add(mokey,'player',4,2,4);
    add(ghost,'player',4,3,1);
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('end'),true);
    const attacks = all(M.ATTACK).map(m => [m.card.sequence,m.target?.sequence ?? null]);
    const cleared = game.playerMonsters.every(card=>!card);
    const passed = cleared && attacks.length===5 && attacks[4][1]===null
      && (family==='allies' ? new Set(attacks.map(a=>a[0])).size===5 && game.playerLP===trial.lp-6950
        : attacks.slice(0,4).every(a=>a[0]===lead) && attacks[4][0]===strike)
      && game.playerLP<=trial.lp-4500 && game.opponentLP===8000;
    return {trial,attacks,cleared,lp:game.playerLP,passed};
  });
}

async function combat(inputs,core,trial) {
  const {source,target,position,reverse,field,expected,counter,activate} = trial;
  const slot = Number(reverse);
  return duel(inputs,core,trial,async ({game,add,all,M,links})=>{
    add(source,'player',4);
    add(target,'opponent',4,slot,position);
    if (counter) add(counter,'opponent',8,slot,8);
    if (field) add(field,'opponent',4,2);
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('battle'),true);
    assert.equal(await game.executeAttack(0,slot),true);
    const actual = [game.playerLP,game.opponentLP];
    const survived = actual[1]>0 && Boolean(game.opponentMonsters[slot]);
    const passed = String(links())===String(activate) && String(actual)===String(expected)
      && survived===trial.survive && all(M.BATTLE).length===1 && all(M.DAMAGE_STEP_START).length===1;
    return {trial,actual,links:links(),survived,passed};
  });
}

async function exchange(inputs,core,trial) {
  const {ai,reverse,counter,donors,order} = trial;
  const foe = 1-ai;
  const cards = [[blue,ai,4,0],[jammer,ai,8,Number(reverse)],[counter,ai,8,Number(!reverse)],
    [judgment,ai,8,2],[judgment,ai,8,3],[celtic,ai,2]];
  const spells = order===0 ? [hammer,fissure,hole,raigeki] : [smashing,hammer,raigeki,hole];
  spells.forEach((code,i)=>cards.push([code,foe,8,i]));
  donors.forEach((code,i)=>cards.push([code,ai,4,reverse ? donors.length-i : i+1]));
  for (const controller of [0,1]) for (const code of [blue,celtic,hole,raigeki]) cards.push([code,controller,1]);
  return session(inputs,core,ai,cards,async ({runtime,messages,activate,end,M})=>{
    if (!ai) await end();
    const resources = [];
    for (const spell of spells) {
      await activate(spell);
      resources.push([runtime.queryField().players[ai].lp,runtime.queryCount(ai,2),runtime.queryCount(ai,4)]);
    }
    const links = messages.filter(m=>m.type===M.CHAINING).map(m=>m.code);
    const negated = messages.filter(m=>m.type===M.CHAIN_NEGATED).length;
    const saved = runtime.queryCount(ai,4)===donors.length;
    const flags = runtime.constants.OcgQueryFlags.CODE;
    const released = runtime.queryLocation({controller:ai,location:16,flags})
      .filter(card=>donors.includes(card?.code)).map(card=>card.code);
    const expected = spells.flatMap((code,i)=>[code,[jammer,judgment,judgment,counter][i]]);
    const passed = saved && String(links)===String(expected) && negated===4 && String(released)===String([donors[0]])
      && String(resources)===String([[8000,0,1+donors.length],[4000,0,1+donors.length],[2000,0,1+donors.length],[2000,0,donors.length]]);
    return {trial,links,resources,released,negated,saved,passed};
  });
}

export async function auditNativeFiveAttacks() {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows = [];
  async function add(fn,trial) {
    try { rows.push(await fn(inputs,core,trial)); }
    catch (error) { rows.push({trial,passed:false,error:String(error.message),location:error.stack.split('\n').find(l=>l.includes('file://'))}); }
  }
  for (const difficulty of ['normal','hard']) for (const reverse of [false,true]) {
    const turn = {difficulty,reverse};
    for (const source of sweepers) await add(offense,{...turn,source,family:'fifth',lp:20000});
    for (const source of [celtic,alex,warrior]) await add(offense,{...turn,source,family:'allies',lp:20000});
    for (const [source,target,position,lp,field,counter,activate,expected,survive] of [
      ...[25955164,62340868,98434877].flatMap((target,i)=>[
        [blue,target,1,8000,null,damage,[target],[8000-[2600,2400,2500][i],8000],true],
        [blue,target,4,8000,null,damage,[target],[8000-[2200,2200,2400][i],8000],true]
      ]),
      [blue,lily,1,8000,null,null,[lily],[7600,6000],true],
      [blue,lily,1,2000,null,null,[],[8000,0],false],
      [blue,magician,1,8000,null,half,[half],[7000,8000],true],
      [blue,celtic,1,8000,null,roar,[roar],[7700,6400],true],
      [blue,celtic,1,1600,null,roar,[],[8000,0],false],
      [warrior,cipher,1,8000,null,half,[cipher],[6450,8000],true],
      [25833572,cipher,1,8000,null,half,[cipher,half],[6525,8000],true],
      [25833572,cipher,4,8000,null,roar,[cipher],[7950,8000],true],
      [warrior,cipher,4,8000,lind,half,[cipher,lind],[5700,8000],true],
      [warrior,cipher,1,8000,lind,roar,[cipher,lind],[5700,8000],true],
      [blue,guard,4,8000,lind,damage,[lind],[8000,8000],false]
    ]) await add(combat,{...turn,family:'damage',source,target,position,lp,field,counter,activate,expected,survive,defending:true});
  }
  for (const ai of [0,1]) for (const order of [0,1]) for (const reverse of [false,true])
    for (const [counter,donors] of [[91078716,[84990171,23635815]],[59718521,[89547299,1834753]],
      [47360060,[13140300,41639001]],[56984514,[32274490,95440946]]])
      await add(exchange,{family:'chains',ai,order,reverse,counter,donors});
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = await auditNativeFiveAttacks();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(r => !r.passed)) process.exitCode = 1;
}
