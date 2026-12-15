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

export function chooseBattleCommand(prompt, resolve, defenders, difficulty, lp) {
  const forced = !prompt.to_m2 && !prompt.to_ep;
  let best = null;
  for (const [index, ref] of prompt.attacks.entries()) {
    const card = resolve(ref);
    if (!card) continue;
    const attack = card.currentAtk;
    const direct = ref.can_direct === true;
    const visible = defenders.map(defender => matchup(attack, defender, difficulty));
    const promising = direct || visible.some(v => v.margin > 0);
    if (difficulty !== 'easy' && !forced && !promising) continue;
    // In hard mode, a direct finish comes first. Otherwise leave the
    // strongest attacker for later if a weaker one can clear a blocker.
    const priority = difficulty !== 'hard' ? attack
      : direct && attack >= lp ? Infinity
      : visible.some(v => v.damage >= lp) ? Number.MAX_SAFE_INTEGER
      : promising ? -attack : -Infinity;
    if (!best || priority > best.priority) best = { index, priority };
  }
  return best?.index ?? (forced && prompt.attacks.length ? 0 : null);
}

export function chooseBattleTarget(prompt, attacker, resolve, difficulty, lp) {
  const attack = attacker.currentAtk;
  let best;
  for (const [index, ref] of prompt.selects.entries()) {
    // Only compare actual targets offered by the core. A hidden card is
    // scored uniformly without reading its passcode or consulting a mirror.
    const target = ref.position === 1 || ref.position === 4 ? resolve(ref) : null;
    const { margin, damage, hidden } = matchup(attack, target, difficulty);
    // Clear a public monster ahead of an unknown one. On hard, eliminate
    // the strongest manageable threat unless battle damage can end the duel.
    const priority = margin <= 0 ? margin : damage >= lp ? Infinity
      : hidden ? 1 : 2 + (difficulty === 'hard' ? target.currentAtk : damage);
    if (!best || priority > best.priority) best = { index, priority };
  }
  return best?.index;
}

// The core offers this yes/no choice only for optional replays. There is
// no new list of legal targets yet. Reassess public stats and the original
// direct-attack permission, then let the next native prompt choose a target.
export function continueNativeAttack(attacker, defenders, direct, difficulty) {
  return direct || !defenders.length || defenders.some(card => matchup(attacker.currentAtk, card, difficulty).margin > 0);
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
