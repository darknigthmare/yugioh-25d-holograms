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
