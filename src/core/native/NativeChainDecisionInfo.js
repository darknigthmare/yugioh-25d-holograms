/** Display the window reported by the core, without deriving legal effects from
 * printed cards or reading private identities. Hints describe a timing window;
 * only the core's offered selections decide what may be activated in it. */
const TIMINGS = Object.freeze([
  [0x4000, 'Calcul des dommages'], [0x2000, 'Damage Step'],
  [0x1000, 'Déclaration d’attaque'], [0x8000000, 'Après le combat'],
  [0x4000000, 'Fin de la Battle Step'], [0x100, 'Après une Invocation Flip'],
  [0x80, 'Après une Invocation Spéciale'], [0x40, 'Après une Invocation Normale'],
  [0x8000, 'Après la résolution de la Chaîne'], [0x200, 'Après la Pose d’un monstre'],
  [0x400, 'Après la Pose d’une Magie ou d’un Piège'], [0x800, 'Après un changement de position'],
  [0x20, 'End Phase'], [0x10, 'Fin de la Battle Phase'], [0x8, 'Début de la Battle Phase'],
  [0x4, 'Fin de la Main Phase'], [0x2, 'Standby Phase'], [0x1, 'Draw Phase'],
  [0x10000, 'Après une pioche'], [0x20000, 'Après des dommages'],
  [0x40000, 'Après un gain de LP'], [0x80000, 'Après une destruction'],
  [0x100000, 'Après un bannissement'], [0x200000, 'Après un ajout à la main'],
  [0x400000, 'Après un retour au Deck'], [0x800000, 'Après un envoi au Cimetière'],
  [0x2000000, 'Après un équipement'], [0x1000000, 'Battle Phase']
]);

// PointEvent uses this sentinel for ordering triggers. A normal QuickEffect
// window carries an actual count, which cannot exceed its candidate list.
export function nativeTriggerOrder(prompt) {
  return prompt?.spe_count === 0x7f && prompt.selects?.length > 0 && prompt.selects.length < 0x7f;
}

export function nativeChainDecisionInfo(prompt) {
  // SelectChain serializes the chooser's timing first, then the other
  // player's. Attack declarations commonly set only the second mask.
  // Missing timing is distinct from the core's explicit zero.
  const valid = value => Number.isInteger(value) && value >= 0 && value <= 0xffffffff;
  const mask = valid(prompt?.hint_timing) ? prompt.hint_timing : 0;
  const other = prompt?.hint_timing === 0 && valid(prompt.hint_timing_other) ? prompt.hint_timing_other : 0;
  const windowLabel = TIMINGS.find(([bit]) => ((mask | other) & bit) !== 0)?.[1] ?? '';
  const forced = prompt?.forced === true;
  const count = Array.isArray(prompt?.selects) ? prompt.selects.length : 0;
  if (!forced && nativeTriggerOrder(prompt)) {
    // In TCG_SEGOC_FIRSTTRIGGER, passing here drops the remaining optional
    // effects for this player and event, not simply priority (PointEvent step 6).
    const description = count === 1
      ? 'Ajouter cet effet déclencheur à la Chaîne ? Un refus écarte cet effet pour cet événement.'
      : 'Choisissez le prochain Maillon. Le dernier se résout en premier. Un refus écarte tous vos effets encore proposés pour cet événement.';
    return Object.freeze({ forced, count, windowLabel, title: 'EFFETS DÉCLENCHEURS OPTIONNELS',
      declineLabel: count === 1 ? 'RENONCER À CET EFFET' : 'RENONCER AUX EFFETS RESTANTS',
      description: windowLabel ? `${windowLabel} — ${description}` : description });
  }
  const description = forced
    ? 'Cet effet est obligatoire. Choisissez le prochain effet à ajouter à la Chaîne. Les Maillons se résolvent dans l’ordre inverse de leur activation.'
    : 'Activez un effet proposé ou passez la priorité à l’autre joueur. Les Maillons se résolvent dans l’ordre inverse de leur activation.';
  return Object.freeze({ forced, count, windowLabel,
    title: forced ? 'PLACER UN EFFET OBLIGATOIRE' : 'RÉPONDRE À LA CHAÎNE',
    description: windowLabel ? `${windowLabel} — ${description}` : description });
}
