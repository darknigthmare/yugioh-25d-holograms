import { scriptCode, setSpellTrap } from './NativeDisruptionStrategy.js';

// The engine supplies attackers first, then legal defenders after costs.
// The board is only an estimate while deciding whether to initiate a battle.
// Only a face-up defender can expose stats to this policy.
function matchup(attack, defender, difficulty) {
  if (!defender || defender.isSetFaceDown) {
    const estimate = difficulty === 'hard' ? 1800 : 1200;
    return { margin: attack - estimate, damage: 0, hidden: true };
  }
  const defense = defender.position === 'defense';
  const margin = attack - (defense ? defender.currentDef : defender.currentAtk);
  return { margin, damage: defense ? 0 : Math.max(0, margin), hidden: false };
}

const MIST = 55727845, SHARK = 37279508, PRIME = 31801517, LIGHTNING = 56832966, SPLASH = 96864105;
const GALAXY_EYES = 93717133;
const active = card => card && !card.isSetFaceDown && !card.effectNegated &&
  (card.nativeStatus & 0x400) && !(card.nativeStatus & 0x4000001);

// Public continuous effects may be supplied by either player. Eternal
// Soul only protects the controller's monsters with the specified name.
// Do not identify a Set card, even when testing for an archetype.
function immunity(card, board, attacking = false) {
  if (!card || card.isSetFaceDown) return {};
  const code = active(card) ? card.nativeCode : null;
  const rows = board?.rows ?? [];
  const soul = card.currentNameCode === 46986414 && rows.some(row => active(row)
    && row.nativeCode === 48680970 && row.controllerId === card.controllerId);
  const mound = card.currentLevel >= 10 && rows.some(row => active(row) && row.nativeCode === 269012);
  const tenyi = card.isEffectMonster === false && rows.some(row => active(row) && row.nativeCode === 39730727);
  // Check each current face-up source on the same side. A protection
  // disappears as soon as its source leaves, flips or changes sides.
  const protectedByMonster = board?.monsters?.some(source => {
    if (source.controllerId !== card.controllerId || !active(source)) return false;
    switch (source.nativeCode) {
      case 60181553: return card.currentLevel > 0 && card.currentLevel <= 4; // Mira
      case 19000848: return [0,4].includes(card.nativeRef?.sequence); // Buio
      case 59969392: return card.currentRace === 'Zombie'; // Archfiend Zombie-Skull
      case 12163590: return card.currentRace === 'Dragon' && card.extra_type === 'fusion'; // Cehrmba
      default: return false;
    }
  });
  const all = soul || effectImmune.has(code) && (attacking || !attackOnly.has(code));
  return { all, monster: all || tenyi, destroy: mound || protectedByMonster || destructionImmune.has(code) };
}

// Estimate the benefit of one payment, without assuming the core will
// offer it. At activation the live prompt and the current stats are checked
// again, so a change of position or a negation can save the materials.
function usefulPayment(own, other, attacking, lp, board) {
  if (!active(own) || !other || other.isSetFaceDown || own.position === 'defense') return false;
  const materials = own.xyzMaterials;
  if (!materials?.length) return false;
  const defense = attacking && other.position === 'defense';
  const power = defense ? other.currentDef : other.currentAtk;
  const margin = own.currentAtk - power;
  let gain, factor = 1, afterFactor = 1;
  switch (own.nativeCode) {
    case MIST:
      if (immunity(other, board, !attacking).monster) return false;
      gain = defense ? Math.floor(other.currentAtk / 2) : other.currentAtk;
      break;
    case SHARK:
      if (defense || immunity(other, board, !attacking).monster) return false;
      gain = Math.min(1000, other.currentAtk);
      break;
    case PRIME: {
      gain = (board?.ranks ?? own.rank) * 200;
      const dragons = materials.filter(m => m.nativeCode === GALAXY_EYES).length;
      if (!dragons) factor = 0.5;
      if (!dragons || materials.length === 1) afterFactor = 0.5;
      break;
    }
    case LIGHTNING:
      if (materials.length < 2 || !materials.some(m => m.nativeCode === UTOPIA)) return false;
      gain = 5000 - own.currentAtk;
      break;
    case SPLASH:
      gain = other.currentAtk;
      break;
    default: return false;
  }
  if (!(gain > 0) || !(margin + gain > 0)) return false;
  return margin <= 0 || (!defense && margin * factor < lp && (margin + gain) * afterFactor >= lp);
}

export function optionalXyzBattleEffect(ref, player, {attack, battle}, single = false) {
  if (ref.controller !== player || ref.location !== 4 || ref.overlay_sequence != null || ![1,4].includes(ref.position)) return null;
  const code = ref.code;
  const declaration = code === MIST || code === SHARK;
  if (!declaration && ![PRIME, LIGHTNING, SPLASH].includes(code)) return null;
  const context = declaration ? attack?.duel : battle;
  if (!context || (single && code !== SHARK)) return null;
  const { own, other, attacking, opposingLP, board } = context;

  const description = single ? 221n : (BigInt(code) << 20n) + (code === LIGHTNING ? 1n : 0n);
  if (ref.description !== description) return null;
  if (code === SHARK && (own?.nativeCode !== code || own.nativeRef?.sequence !== ref.sequence)) {
    // Spider Shark can support a different battler. Only pay when that
    // battle actually changes outcome or the added damage ends the duel.
    const host = board?.monsters?.find(card => card.controllerId === own?.controllerId
      && card.nativeCode === code && card.nativeRef?.sequence === ref.sequence);
    if (!active(host) || !host.xyzMaterials?.length || attack.protectedByWaboku || !other
      || other.isSetFaceDown || other.position === 'defense' || immunity(other,board,!attacking).monster) return false;
    const defense = own.position === 'defense';
    const margin = (defense ? own.currentDef : own.currentAtk) - other.currentAtk;
    const after = margin + Math.min(1000,other.currentAtk);
    return defense ? margin < 0 && after >= 0
      : after > 0 && (margin <= 0 || (margin < opposingLP && after >= opposingLP));
  }
  if (own?.nativeCode !== code || own.nativeRef?.sequence !== ref.sequence) return null;
  return !attack?.protectedByWaboku && usefulPayment(own, other, attacking, opposingLP, board);
}

// Prime Photon Dragon deals half battle damage without Galaxy-Eyes.
// Pay with another material when possible, using only the actual host.
export function primeDetachTarget(prompt, { selectionHint, chain }) {
  if (![519,519n].includes(selectionHint) || prompt.min !== 1 || prompt.max !== 1) return null;
  const link = chain?.at(-1);
  if (link?.controller !== prompt.player || link.triggering_controller !== prompt.player
    || link.location !== 4 || link.code !== PRIME || link.description !== BigInt(PRIME) << 20n) return null;
  if (!prompt.selects.every(ref => ref.controller === prompt.player && ref.location === 4
    && ref.sequence === link.sequence && Number.isInteger(ref.overlay_sequence))) return null;
  const index = prompt.selects.findIndex(ref => ref.code !== GALAXY_EYES);
  return index < 0 ? null : [index];
}

// These mandatory effects remove the target independently of combat
// damage or battle destruction. Only a public position is used for Sets.
function effectAttack(attacker, defender, board) {
  if (!defender || attacker.effectNegated || attacker.isSetFaceDown
    || !(attacker.nativeStatus & 0x400) || (attacker.nativeStatus & 0x4000001)) return false;
  const protection = immunity(defender, board);
  if (protection.monster || (protection.destroy && attacker.nativeCode !== 44178886)) return false;
  const defense = defender.position === 'defense';
  switch (attacker.nativeCode) {
    case 26593852: // Ally of Justice Catastor
      return !defender.isSetFaceDown && !!defender.currentAttribute && defender.currentAttribute !== 'DARK';
    case 71218746: // Drillroid
    case 44178886: // Ehren, Lightsworn Monk
      return defense;
    case 4041838: // Ninja Grandmaster Sasuke
      return defense && !defender.isSetFaceDown;
    case 16222645: // Sasuke Samurai
    case 47507260: // Mystic Swordsman LV2, LV4 and LV6
    case 74591968:
    case 60482781:
      return defense && defender.isSetFaceDown;
    default: return false;
  }
}

// Estimate only unconditional extra attacks. The core decides whether
// a second declaration is actually offered, including after a replay.
const twice = new Set([12296376,21015833,22609617,23274061,32548609,82035781,
  3912064,24550676,24672164,74157028,93709215,96897184]);
const twiceOnMonsters = new Set([2129638,5614808,86520461,88106656]);
const piercing = new Set([5614808,93709215,96897184]);
function extraAttack(card) {
  return active(card) && !card.hasAttacked && !card.attacksDeclaredThisTurn
    && (twice.has(card.nativeCode) || twiceOnMonsters.has(card.nativeCode));
}

// Search at most three declarations. Reassess public stats and offers
// after every resolution. A monster-only second attack cannot go direct.
function attackPlan(attacker, target, followers, targets, lp, board) {
  function outcome(card, defender, board) {
    if (!defender || defender.isSetFaceDown) return null;
    if (effectAttack(card, defender, board)) return { damage:0, cost:0 };
    const defense = defender.position === 'defense';
    const margin = card.currentAtk - (defense ? defender.currentDef : defender.currentAtk);
    if (margin > 0) {
      const noDamage = defense && !(active(card) && piercing.has(card.nativeCode));
      const half = active(card) && card.nativeCode === PRIME
        && !card.xyzMaterials?.some(m => m.nativeCode === GALAXY_EYES);
      return { damage:noDamage ? 0 : Math.floor(margin / (half ? 2 : 1)), cost:0 };
    }
    if (!usefulPayment(card, defender, true, lp, board)) return null;
    const gain = card.nativeCode === SHARK ? Math.min(1000,defender.currentAtk)
      : card.nativeCode === LIGHTNING ? 5000 - card.currentAtk
      : card.nativeCode === PRIME ? (board?.ranks ?? card.rank) * 200 : defender.currentAtk;
    const half = card.nativeCode === PRIME && (card.xyzMaterials.length === 1
      || !card.xyzMaterials.some(m => m.nativeCode === GALAXY_EYES));
    return { damage:defense ? 0 : Math.floor((margin + gain) / (half ? 2 : 1)),
      cost:card.nativeCode === LIGHTNING ? 2 : 1 };
  }
  let best = 0;
  function search(card, defender, waiting, remaining, state, depth, damage, cost) {
    const hit = defender ? outcome(card,defender,state) : { damage:card.currentAtk, cost:0 };
    if (!hit) return;
    damage += hit.damage;
    cost += hit.cost;
    const left = remaining.filter(other => other !== defender);
    const cleared = targets.length - left.length;
    const finish = damage >= lp;
    // Prefer a finish, then removals, material savings, and damage.
    const rank = finish ? 7 - depth : cleared;
    best = Math.max(best, rank * 100 - cost + Math.min(0.99, damage / 100000));
    if (finish || depth === 3) return;
    if (defender && state?.monsters) state = { ...state,
      monsters:state.monsters.filter(other => other !== defender),
      ranks:state.ranks - (defender.rank || 0) };
    for (const other of new Set(waiting)) {
      const index = waiting.indexOf(other);
      const rest = waiting.filter((_,i) => i !== index);
      if (!left.length) {
        if (!(active(other) && twiceOnMonsters.has(other.nativeCode)) || rest.includes(other))
          search(other,null,rest,left,state,depth+1,damage,cost);
      } else {
        for (const victim of left) search(other,victim,rest,left,state,depth+1,damage,cost);
      }
    }
  }
  const waiting = followers.flatMap(card => extraAttack(card) ? [card,card] : [card]);
  if (extraAttack(attacker)) waiting.push(attacker);
  search(attacker,target,waiting,targets,board,1,0,0);
  return best;
}

export function chooseBattleCommand(prompt, resolve, defenders, difficulty, lp, protectedByWaboku = false, board = null) {
  const forced = !prompt.to_m2 && !prompt.to_ep;
  const protectedBattle = protectedByWaboku && difficulty !== 'easy';
  const offered = prompt.attacks.map(ref => resolve(ref));
  const plan = difficulty !== 'easy' && !protectedBattle && offered.length > 1 && defenders.length
    && defenders.every(card => card && !card.isSetFaceDown);
  let best = null;
  for (const [index, ref] of prompt.attacks.entries()) {
    const card = offered[index];
    if (!card) continue;
    const attack = card.currentAtk;
    const direct = ref.can_direct === true;
    const visible = defenders.map(defender => matchup(attack, defender, difficulty));
    const removes = defenders.some(target => effectAttack(card, target, board));
    const paid = !protectedBattle && defenders.some(target => usefulPayment(card, target, true, lp, board));
    const promising = paid || removes || (!protectedBattle && (direct || visible.some(v => v.margin > 0)));
    if (difficulty !== 'easy' && !forced && !promising) continue;
    // In hard mode, a direct finish comes first. Otherwise leave the
    // strongest attacker for later if a weaker one can clear a blocker.
    const priority = difficulty !== 'hard' ? attack
      : !protectedBattle && !removes && direct && attack >= lp ? Infinity
      : !protectedBattle && visible.some((v,i) => v.damage >= lp && !effectAttack(card, defenders[i], board)) ? Number.MAX_SAFE_INTEGER
      : promising ? -attack : -Infinity;
    const followers = plan ? offered.filter(other => other && other !== card) : [];
    const score = priority === Infinity ? Infinity : plan ? Math.max(...defenders.map(target =>
      attackPlan(card,target,followers,defenders,lp,board) ?? 0)) : 0;
    if (!best || score > best.score || (score === best.score && priority > best.priority)) best = { index, priority, score };
  }
  return best?.index ?? (forced && prompt.attacks.length ? 0 : null);
}

export function chooseBattleTarget(prompt, attacker, resolve, difficulty, lp, protectedByWaboku = false, board = null) {
  const attack = attacker.currentAtk;
  const targets = prompt.selects.map(ref => [1,4].includes(ref.position) ? resolve(ref) : null);
  const plan = !protectedByWaboku && (board?.followers?.length || extraAttack(attacker))
    && targets.length > 1 && targets.every(card => card && !card.isSetFaceDown);
  let best;
  for (const [index, ref] of prompt.selects.entries()) {
    // Only compare actual targets offered by the core. A hidden card is
    // scored uniformly without reading its passcode or consulting a mirror.
    const target = targets[index];
    const { margin, damage, hidden } = matchup(attack, target, difficulty);
    // Clear a public monster ahead of an unknown one. On hard, eliminate
    // the strongest manageable threat unless battle damage can end the duel.
    const removes = effectAttack(attacker, target ?? (ref.position === 8 ? { isSetFaceDown: true, position: 'defense' } : null), board);
    const paid = !protectedByWaboku && usefulPayment(attacker, target, true, lp, board);
    const priority = removes ? 1e6 + (hidden ? 0 : target.currentAtk)
      : paid ? 1e5 + target.currentAtk
      : protectedByWaboku ? Math.min(0, margin)
      : margin <= 0 ? margin : damage >= lp ? Infinity
      : hidden ? 1 : 2 + (difficulty === 'hard' ? target.currentAtk : damage);
    const score = plan ? attackPlan(attacker,target,board?.followers ?? [],targets,lp,board) ?? 0 : 0;
    if (!best || score > best.score || (score === best.score && priority > best.priority)) best = { index, priority, score };
  }
  return best?.index;
}

// The core offers this yes/no choice only for optional replays. There is
// no new list of legal targets yet. Reassess public stats and the original
// direct-attack permission, then let the next native prompt choose a target.
export function continueNativeAttack(attacker, defenders, direct, difficulty, protectedByWaboku = false, board = null) {
  if (defenders.some(target => effectAttack(attacker, target, board))) return true;
  if (protectedByWaboku) return false;
  return direct || !defenders.length || defenders.some(card => matchup(attacker.currentAtk, card, difficulty).margin > 0
    || usefulPayment(attacker, card, true, Infinity, board));
}

// At the last pre-calculation window use only a boost that changes the
// outcome, including a lethal attack. The Lua script checks attributes,
// archetype, timing and costs. No hidden defender or private ID is queried.
export function useNativeBattleBoost(code, description, battle) {
  if (!battle || ![37742478, 26914168, 85215458].includes(code)) return false;
  const { own, other, attacking, opposingLP } = battle;
  if (!own || own.isSetFaceDown || other?.isSetFaceDown) return false;
  const kalut = code === 85215458, dark = code === 26914168;
  if (description !== (BigInt(code) << 20n) + (kalut ? 0n : 1n)) return false;
  const defending = !attacking && own.position === 'defense';
  const vsDefense = attacking && other?.position === 'defense';
  // Dark Honest affects the opposing monster, Honest and Kalut our own.
  // Read the live Damage Step board, after any changes since declaration.
  if (immunity(dark ? other : own, battle.board, dark ? !attacking : attacking).monster) return false;
  if ((!dark && defending) || (dark && vsDefense) || (!other && !kalut)) return false;
  const ours = defending ? own.currentDef : own.currentAtk;
  const theirs = vsDefense ? other.currentDef : other?.currentAtk ?? 0;
  const margin = ours - theirs;
  const after = margin + (kalut ? 1400 : other.currentAtk);
  if (after <= margin) return false;
  if (margin <= 0 && after > 0) return true;
  if (defending && margin < 0 && after === 0) return true;
  return !defending && !vsDefense && margin < opposingLP && after >= opposingLP;
}

// Bye Bye Damage protects the attacked monster for this calculation
// only. A reflected hit still needs its controller to survive damage.
export function damageProtectionIndex(prompt, { battle, chain, lifePoints, cardReader }) {
  if (!battle || battle.attacking || chain?.length !== 0 || !(lifePoints > 0)) return null;
  const { own, other, board } = battle;
  if (!own || !other || own.isSetFaceDown || other.isSetFaceDown
    || board?.rows?.some(row => active(row) && row.nativeCode === ROYAL_DECREE)) return null;
  const defense = own.position === 'defense';
  const difference = other.currentAtk - (defense ? own.currentDef : own.currentAtk);
  const damage = defense && !(active(other) && piercing.has(other.nativeCode)) ? 0 : difference;
  if (difference < 0 || (!difference && (defense || !other.currentAtk)) || damage >= lifePoints) return null;
  const protectedCard = immunity(own,board).all || (active(own)
    && (trapImmune.has(own.nativeCode) || [31305911,23205979,34408491,2129638].includes(own.nativeCode)));
  if (protectedCard && !damage) return null;
  const index = prompt.selects.findIndex(ref => ref.controller === prompt.player && ref.client_mode === 0
    && ref.overlay_sequence == null && setSpellTrap(ref) && ref.description === 0n
    && scriptCode(ref.code,cardReader) === 20735371);
  return index < 0 ? null : index;
}

// These are the only optional attack triggers used below. Utopia can
// legally negate its controller's own attack. Do not spend a material on it.
const UTOPIA = 84013237, FADER = 19665973, SCARECROW = 18964575;
const WABOKU = 12607053, ROYAL_DECREE = 51452091, WIDESPREAD_RUIN = 77754944;
const LUMENIZE = 57115864, JAVELIN = 96355986;

// Tactical estimates for public continuous effects at attack declaration.
// The engine still offers every legal response and resolves the actual effect.
// Never infer how a monster was Summoned from its name or card type.
const trapImmune = new Set([
  86188410, 41589166, 72144675, 72566043, 11443677, 44968687 // Wildheart, Shien, Troposphere, Litmus, Tyrant, Fisherman III
]);
const attackOnly = new Set([19700943, 41517789, 86274272]);
const effectImmune = new Set([
  10000090, 10669138, 11738489, 27240101, 67547370, 71222868, 76815942, 86221741, 87182127, 101403030,
  19700943, 41517789, 86274272 // Dododo Bot, Star Eater and Ulti-Apelio only while attacking
]);
const destructionImmune = new Set([34408491, 55410871, 20654247, 37818794]); // Beelze, Chaos MAX, Chaos Dragon, Dragoon
const destructionTraps = new Set([89041555, 44095762, 75902998, 56120475, WIDESPREAD_RUIN, 22047978]);

export function nativeAttackDefenses(attacker, backRows, enabled, cardReader) {
  const active = card => card && !card.isSetFaceDown && !card.effectNegated && (card.nativeStatus & enabled);
  const code = card => scriptCode(card.nativeCode ?? card.id, cardReader);
  const decree = backRows.some(card => active(card) && code(card) === ROYAL_DECREE);
  const id = active(attacker) ? code(attacker) : null;
  const protection = immunity(attacker, { rows: backRows }, true);
  const allEffects = effectImmune.has(id) || protection.all;
  const materials = [1688285, 6511113, 59071624].includes(id) && attacker.xyzMaterials?.length > 0;
  return {
    decree, allEffects, trapsIneffective: allEffects || trapImmune.has(id) || materials,
    indestructible: destructionImmune.has(id) || protection.destroy, nonTargetDestruction: id === 50939127
  };
}

// A tie on highest ATK is decided during resolution. Prefer the actual
// attacker. Lumenize can still strengthen the attacked LIGHT monster even
// if the attack itself cannot be negated. Use only offered, visible slots.
export function attackDefenseTarget(prompt, { attack, chain, selectionHint, cardReader }) {
  if (!attack?.defending || prompt.min !== 1 || prompt.max !== 1 || !Array.isArray(chain)) return null;
  const link = chain.at(-1);
  if (link?.triggering_controller !== prompt.player || link.triggering_location !== 8
    || link.controller !== prompt.player || link.location !== 8 || link.description !== 0n) return null;
  const code = scriptCode(link.code, cardReader);
  let slot;
  if (code === WIDESPREAD_RUIN && [502, 502n].includes(selectionHint)) slot = attack.attackerSlot;
  if (code === LUMENIZE && [514, 514n].includes(selectionHint)) slot = attack.defenderSlot;
  if (!slot) return null;
  const index = prompt.selects.findIndex(ref => ref.controller === slot.controller && ref.location === 4
    && ref.sequence === slot.sequence && ref.overlay_sequence == null && [1, 4].includes(ref.position));
  return index < 0 ? null : [index];
}

function threatened(attack) {
  if (!attack) return true;
  if (!attack.defending || attack.protectedByWaboku) return false;
  if (!attack.inAttackPosition) return true; // Some monsters use DEF to attack.
  if (attack.direct) return attack.atk > 0;
  if (attack.defender == null) return true;
  return attack.atk > attack.defender
    || (attack.defendingInAttack && attack.atk > 0 && attack.atk === attack.defender);
}

export function useNativeAttackTrigger(ref, { attack, cardReader }) {
  // A single optional trigger comes through SelectEffectYesNo. The
  // description there is the system question, not the Lua effect string.
  if (ref.controller !== ref.player || ref.overlay_sequence != null || !attack) return true;
  const code = scriptCode(ref.code, cardReader);
  if (code === UTOPIA && ref.location === 4 && [1, 4].includes(ref.position)) return !attack.allEffects && threatened(attack);
  if (code === FADER && ref.location === 2) return Boolean(attack.direct && threatened(attack));
  return true;
}

// Higher ranks win. Prefer a lethal Cylinder, then cards clearing several
// attackers. Against just one monster conserve mass removal when possible.
// Only evaluate cards already offered by the native scripts. In particular
// Drowning, Trap Hole of Spikes and Blast Held by a Tribute each have
// different requirements on the declared attack.
function defensiveTrapRank(code, attack) {
  if (attack?.decree) return 0;
  // Protects the player and their monsters, without affecting the attacker.
  if (code === WABOKU) return attack?.defending && !attack.protectedByWaboku ? 3 : 0;
  // Javelin only reads ATK to gain LP. Lumenize applies its boost to
  // another card independently of the success of the attack negation.
  if (attack?.trapsIneffective && code !== JAVELIN && code !== LUMENIZE) return 0;
  if (destructionTraps.has(code) && (attack?.indestructible
    || (attack?.nonTargetDestruction && code !== 56120475))) return 0;
  const multiple = attack?.attackers > 1;
  switch (code) {
    case 62279055: return attack?.atk >= attack?.opposingLP ? 10 : 4; // Magic Cylinder
    case 89041555: return 9; // Blast Held by a Tribute
    case 47475363: // Drowning Mirror Force
    case 5650082: // Storming Mirror Force
    case 44095762: return multiple ? 8 : 5; // Mirror Force
    case 40838625: return attack?.canSet === false ? 0 : multiple ? 8 : 5; // Quaking
    case 75902998: // Trap Hole of Spikes
    case 70342110: return 7; // Dimensional Prison
    case 56120475: return 6; // Sakuretsu Armor
    case WIDESPREAD_RUIN: return attack?.highest > attack?.atk ? 1 : 6;
    case 14315573: return multiple ? 6 : 3; // Negate Attack
    case 98427577: // Scrap-Iron Scarecrow
    case 43250041: // Draining Shield
    case 25642998: // Poseidon Wave
    case LUMENIZE:
    case 93138457: return 4; // Sonic Stun
    case 94561645: return attack?.deckSize === 0 ? 0 : 4; // Counter Gate
    case 26533075: return 3; // Security Orb
    case 58169731: // Wall of Disruption
    case JAVELIN: return 2;
    case 22047978: return 1; // Battle Break
    default: return 0;
  }
}

export function nativeAttackResponse(prompt, { attack, chain, cardReader }, triggers) {
  if (attack?.defending === false || attack?.protectedByWaboku || !Array.isArray(chain)) return null;
  // A mandatory attack trigger can open the chain first, clearing the
  // timing bits. In this case require an active opposing attack on the
  // synchronized board. Never stack a second defense behind our own.
  const window = prompt.hint_timing === 0 && (prompt.hint_timing_other === 0x1000
    || (prompt.hint_timing_other === 0 && chain.length > 0 && attack?.defending));
  if (!window || chain.some(link => link?.triggering_controller !== 1 - prompt.player)) return null;
  let best = null;
  for (const [index, ref] of prompt.selects.entries()) {
    if (ref.controller !== prompt.player || ref.client_mode !== 0 || ref.overlay_sequence != null) continue;
    const code = scriptCode(ref.code, cardReader);
    let rank = 0;
    if (!triggers && setSpellTrap(ref) && ref.description === 0n) {
      rank = defensiveTrapRank(code, attack);
    } else if (triggers && !attack?.allEffects && code === UTOPIA && ref.location === 4 && [1, 4].includes(ref.position)
      && ref.description === (BigInt(UTOPIA) << 20n)) rank = 3;
    else if (ref.location === 2 && (triggers || !attack?.allEffects) && code === (triggers ? FADER : SCARECROW)
      && ref.description === (BigInt(code) << 20n)) rank = 4;
    if (rank > (best?.rank ?? 0)) best = { index, rank };
  }
  // With an opposing trigger pending, the visible stats may still change.
  return best && (chain.length || best.rank === 10 || threatened(attack)) ? best.index : null;
}
