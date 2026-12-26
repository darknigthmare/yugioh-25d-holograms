import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { NativeDuelGame, NATIVE_TCG_DUEL_FLAGS } from '../src/core/native/NativeDuelGame.js';

const team = { startingDrawCount: 0, drawCountPerTurn: 0 };
const waboku = 12607053, drain = 82732705, blue = 89631139, magician = 46986414;
const catastor = 26593852, drill = 71218746, ehren = 44178886, ninja = 4041838;
const swordsmen = [16222645,47507260,74591968,60482781];

async function attack({resources,coreModule:C},core,{attacker,difficulty,position,disabled,reverse,useful}) {
  const { OcgMessageType:M, OcgLocation:L } = C;
  const messages = [];
  const all = type => messages.filter(m => m.type === type);
  const game = new NativeDuelGame({
    onDecision(request) {
      const prompt = game.pendingNativeDecision;
      if (prompt.type === M.SELECT_CHAIN) {
        const index = prompt.selects.findIndex(r => r.code === waboku);
        if (index >= 0 && game.currentTurn === 'opponent') return index;
        return prompt.forced ? 0 : null;
      }
      if (prompt.type === M.SELECT_CARD) return [request.candidates[0].uid];
      if (prompt.type === M.SELECT_YESNO) return false;
      assert.fail('Unexpected ' + request.nativeKind);
    }
  },{
    rulesMode:'native',nativeResources:resources,aiDifficulty:difficulty,aiDelay:0,
    seed:[1n,2n,3n,4n],teams:[team,team],validateDeck:()=>({valid:true,issues:[]}),
    runtimeOptions:{coreModule:C,createCore:()=>core,onMessages:batch=>messages.push(...batch)}
  });
  const target = Number(reverse);
  try {
    const deck = [{id:magician},{id:blue},{id:magician},{id:blue}];
    assert.equal(await game.initDecks(deck,deck,[],[],{startingPlayer:'player'}),true);
    const add = (code,owner,location,sequence=0,position=1) =>
      game.runtime.addCard({code,controller:game.controllerForSide(owner),location,sequence,position});
    // The strongest attacker cannot deal battle damage. The public DARK
    // decoy must remain, even when it is offered first in the prompt.
    add(blue,'opponent',L.MZONE);
    add(attacker,'opponent',L.MZONE,1);
    add(blue,'player',L.MZONE,target,position);
    add(magician,'player',L.MZONE,1-target);
    add(waboku,'player',L.SZONE,0,8);
    if (disabled) add(drain,'player',L.SZONE,1);
    assert.equal(await game.start(),true);
    assert.equal(await game.changePhase('end'),true);
    assert.equal(game.nativeError,null);
    assert.deepEqual(game.runtime.errors,[]);
    assert.deepEqual(all(M.RETRY),[]);
    assert.equal(game.runtime.options.flags,NATIVE_TCG_DUEL_FLAGS);
    const attacks = all(M.ATTACK).map(m => [m.card.sequence,m.target?.sequence]);
    const links = all(M.CHAINING).map(m => m.code);
    const removed = all(M.MOVE).some(m => m.from.controller === game.playerController && m.from.location === L.MZONE
      && m.from.sequence === target && (m.reason & 0x40) && [L.DECK,L.GRAVE].includes(m.to.location));
    const passed = game.playerLP === 8000 && game.opponentLP === 8000 && removed === useful
      && !!game.playerMonsters[target] !== useful && !!game.playerMonsters[1-target]
      && attacks.length === Number(useful) && (!useful || String(attacks[0]) === String([1,target]))
      && links[0] === waboku && links.filter(code => code === attacker).length === Number(useful) + Number(attacker === ehren);
    return {family:'battle',attacker,difficulty,position,disabled,reverse,useful,attacks,links,removed,passed};
  } finally { game.dispose(); }
}

export async function auditNativeEffectAttacks() {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({...inputs.initializer,sync:true});
  const rows = [];
  for (const attacker of [catastor,drill,ehren,ninja,...swordsmen]) {
    const position = attacker === catastor ? 1 : swordsmen.includes(attacker) ? 8 : 4;
    const incompatible = attacker === catastor || attacker === ninja ? 8 : 1;
    for (const difficulty of ['normal','hard']) for (const reverse of [false,true]) {
      for (const mode of ['live','disabled','incompatible']) {
        const trial = {attacker,difficulty,reverse,position:mode==='incompatible'?incompatible:position,
          disabled:mode==='disabled',useful:mode==='live'};
        try { rows.push(await attack(inputs,core,trial)); }
        catch (error) { rows.push({trial,passed:false,error:String(error.message),location:error.stack.split('\n').find(l=>l.includes('file://'))}); }
      }
    }
  }
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = await auditNativeEffectAttacks();
  for (const row of rows) console.log(JSON.stringify(row));
  if (rows.some(r => !r.passed)) process.exitCode = 1;
}
