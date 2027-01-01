// Only rank activations and targets the engine has actually offered.
// No queries against the opponent's hand, Deck or concealed identities.
const MST = 5318639, COSMIC = 8267140, TWISTERS = 43898403;
const CALLED = 24224830, CROW = 24508238;
const HAND = 2, MONSTER_ZONE = 4, SPELL_TRAP = 8, GRAVE = 16;
const PERSISTENT_TYPES = 0x20000 | 0x40000 | 0x80000; // Continuous, Equip and Field
const HAND_TRAPS = new Set([CROW, 14558127, 73642296, 67750322, 40640057, 97268402,
  37742478, 26914168, 85215458, 18964575, 19665973]); // Honest, Dark Honest, Kalut, Scarecrow, Fader
const removals = new Set([MST, COSMIC, TWISTERS]);
const revivalSpells = new Set([83764718, 97077563, 59919307, 68334074]); // Reborn, Call, Back to the Front, Miracle Restoring
const selfRevival = new Map([[37445295, 1], [99745551, 1], [14785765, 0]]); // Falco, Tsuchinoko, Zephyros
// The six El Shaddoll Fusion GY effects that target one Shaddoll Spell/Trap.
// Apkallone searches at resolution and does not declare this target.
const shaddollRecovery = new Map([
  [20366274, 2], [94977269, 0], [74009824, 1], // Construct, Winda, Wendigo
  [74822425, 1], [48424886, 1], [19261966, 0] // Shekhinaga, Grysta, Anoyatyllis
]);
// The core uses FACEDOWN (10) for an ordinary Spell/Trap Set. A card
// initialized in FACEDOWN_DEFENSE (8) can also be offered from this zone.
export const setSpellTrap = ref => ref.location === SPELL_TRAP && (ref.position === 8 || ref.position === 10);
const faceUp = position => position === 1 || position === 4 || position === 5;
const stringId = (code, index = 0) => (BigInt(code) << 20n) + BigInt(index);
const sameSlot = (ref, target) => ref.controller === target.controller
  && ref.location === target.location && ref.sequence === target.sequence && ref.overlay_sequence == null;

// Alternate illustrations keep the physical code on the wire while Lua
// uses the nearby CDB alias in Stringid. Distant name aliases (e.g. Umi)
// have separate scripts. Call only for public or own cards.
export function scriptCode(code, cardReader) {
  if (!Number.isSafeInteger(code) || code < 1 || typeof cardReader !== 'function') return code;
  const alias = cardReader(code)?.alias;
  return Number.isSafeInteger(alias) && alias > 0 && Math.abs(code - alias) < 10 ? alias : code;
}

export function isShaddollRecovery(ref, code) {
  const index = shaddollRecovery.get(code);
  return index !== undefined && ref.location === GRAVE && faceUp(ref.position)
    && ref.overlay_sequence == null && ref.description === stringId(code, index);
}

// Each target belongs to its link. Two copies of the same Spell remain
// different targets, so compare GY slots instead of codes. Nothing is
// reserved after resolution and nothing changes the human player's choices.
export function recoveryTarget(prompt, { chain, graveTargets, selectionHint, cardReader }) {
  if (![506, 506n].includes(selectionHint) || prompt.min !== 1 || prompt.max !== 1
    || !Array.isArray(chain) || chain.length < 2 || !Array.isArray(graveTargets)) return null;
  const ours = link => link?.controller === prompt.player && link.triggering_controller === prompt.player
    && link.triggering_location === GRAVE && link.location === GRAVE && faceUp(link.position)
    && isShaddollRecovery(link, scriptCode(link.code, cardReader));
  if (!ours(chain.at(-1))) return null;
  const claimed = chain.slice(0, -1).flatMap((link, i) => ours(link) ? graveTargets[i] ?? [] : []);
  const index = prompt.selects.findIndex(ref => ref.controller === prompt.player && ref.location === GRAVE
    && faceUp(ref.position) && ref.overlay_sequence == null && !claimed.some(slot => sameSlot(ref, slot)));
  return index < 0 ? null : [index];
}

function disruptionCode(ref, cardReader) {
  const code = scriptCode(ref.code, cardReader);
  if (code === CROW || code === MST) return ref.description === stringId(code) ? code : null;
  if (code === CALLED || code === COSMIC || code === TWISTERS) return ref.description === 0n ? code : null;
  return null;
}

export function keepNativeHandTrap(ref, cardReader) {
  return ref.location === HAND && HAND_TRAPS.has(scriptCode(ref.code, cardReader));
}

export function valuableHandResponse(code) {
  return HAND_TRAPS.has(code) || code === CALLED || code === 10045474; // Infinite Impermanence
}

// A proactive activation would force the AI to destroy its own back row or
// spend the only copy of a response before an opposing GY effect is on chain.
export function reserveNativeResponse(ref, opposingBackRow, cardReader) {
  if (ref.location !== HAND && ref.location !== SPELL_TRAP) return false;
  if (ref.location === SPELL_TRAP && ref.code === 12607053 && ref.description === 0n) return true; // Waboku
  const code = disruptionCode(ref, cardReader);
  return code === CROW || code === CALLED || (removals.has(code) && !opposingBackRow);
}

function opposingContinuousSource(link, player, cardReader) {
  if (link?.triggering_controller !== 1 - player || link.controller !== 1 - player
    || link.triggering_location !== SPELL_TRAP || link.location !== SPELL_TRAP
    || !faceUp(link.position) || link.overlay_sequence != null || link.sequence !== link.triggering_sequence) return false;
  // Removing a Normal or Quick-Play Spell generally does not stop its effect.
  // Fields, Equip and Continuous cards need to remain face-up at resolution.
  const type = cardReader?.(link.code)?.type;
  return Boolean(type & PERSISTENT_TYPES);
}

function graveTarget(code, link, player, targets, cardReader) {
  if (link?.triggering_controller !== 1 - player || link.controller !== 1 - player
    || link.overlay_sequence != null || !faceUp(link.position)) return null;
  if (link.location === SPELL_TRAP && link.triggering_location === SPELL_TRAP
    && revivalSpells.has(scriptCode(link.code, cardReader))) {
    // Only the last link's declared GY target. If Reborn targets our own
    // graveyard neither response can remove that card.
    return targets?.find(target => target.controller === 1 - player && target.location === GRAVE) ?? null;
  }
  if (link.location !== GRAVE || ![HAND, MONSTER_ZONE, GRAVE].includes(link.triggering_location)) return null;
  // Called by the Grave negates by original name, including cards paid as
  // cost. Crow only removes a card and cannot stop an ordinary GY search.
  if (code === CALLED) return (cardReader?.(link.code)?.type & 1) ? link : null;
  const original = scriptCode(link.code, cardReader);
  // Crow removes the declared Spell/Trap. Banishing the Fusion itself
  // would leave its recovery effect live, unlike Called by the Grave.
  if (link.triggering_location === GRAVE && isShaddollRecovery(link, original)) {
    return targets?.find(target => target.controller === 1 - player && target.location === GRAVE) ?? null;
  }
  const index = selfRevival.get(original);
  return link.triggering_location === GRAVE && index != null && link.description === stringId(original, index)
    ? link : null;
}

const DRAGON = 77723643, ARIEL = 97518132;

function removalTrigger(ref, player, cardReader, single) {
  if (ref.controller !== player || ref.location !== GRAVE || !faceUp(ref.position)
    || ref.overlay_sequence != null) return null;
  const code = scriptCode(ref.code, cardReader);
  if (code !== DRAGON && code !== ARIEL) return null;
  // A lone optional "if sent" trigger uses the core's generic question.
  if (ref.description !== (single ? 221n : stringId(code, 1))) return null;
  return code;
}

export function offersRemovalTrigger(prompt, cardReader, single) {
  if (single) return removalTrigger(prompt, prompt.player, cardReader, true) !== null;
  return prompt.selects.some(ref => ref.client_mode === 0 && removalTrigger(ref, prompt.player, cardReader, false));
}

// A legal optional activation may leave only friendly targets. Public zone
// counts rule out an empty opposing zone before committing to the effect.
// The core alone determines which occupied slots can actually be targeted.
export function useRemovalTrigger(ref, player, { cardReader, opposingZones, removalProtection }, single = false) {
  if (!opposingZones) return null;
  const code = removalTrigger(ref, player, cardReader, single);
  if (code === DRAGON && Array.isArray(opposingZones.spells)) {
    return !removalProtection?.spells && opposingZones.spells.some(Boolean);
  }
  if (code === ARIEL && Number.isInteger(opposingZones.grave_size)) {
    return !removalProtection?.grave && opposingZones.grave_size > 0;
  }
  return null;
}

function removalTriggerTargets(prompt, own, { chain, graveTargets, cardReader, selectionHint }) {
  const player = prompt.player;
  const code = removalTrigger(own, player, cardReader, false);
  if (code === DRAGON && prompt.max === 1 && [502, 502n].includes(selectionHint)) {
    return backRowTargets(prompt, null, 1);
  }
  if (code !== ARIEL || prompt.max > 3 || ![503, 503n].includes(selectionHint)) return null;
  // Earlier links may include several pending recoveries and a revival.
  // Removing the actual GY targets matters more than removing a searcher.
  const threats = chain.slice(0, -1).map((link, index) =>
    graveTarget(CROW, link, player, graveTargets?.[index], cardReader)).filter(Boolean);
  const targets = prompt.selects.flatMap((ref, index) => {
    if (ref.controller !== 1 - player || ref.location !== GRAVE
      || !faceUp(ref.position) || ref.overlay_sequence != null) return [];
    const rank = threats.some(slot => sameSlot(ref, slot)) ? 0
      : selfRevival.has(scriptCode(ref.code, cardReader)) ? 1 : 2;
    return [{ index, rank }];
  });
  return rankedTargets(targets, prompt.max);
}

function rankedTargets(targets, count) {
  if (!targets.length) return null;
  return targets.sort((a, b) => a.rank - b.rank).slice(0, count).map(t => t.index).sort((a, b) => a - b);
}

// Crow is a free-chain effect. An intervening draw trigger does not
// prevent banishing a recovery target lower in the chain. Reserve the
// exact slots already handled by our own links, including duplicate prints.
// Never walk backwards through an incomplete target history.
function crowTargets(chain, player, graveTargets, cardReader) {
  const claimed = [], candidates = [];
  const full = Array.isArray(graveTargets) && graveTargets.length === chain.length
    && chain.every((_, i) => Array.isArray(graveTargets[i]));
  for (let i = chain.length - 1; i >= (full ? 0 : chain.length - 1); i--) {
    const link = chain[i];
    if (link?.triggering_controller === player) {
      if (link.controller !== player || !faceUp(link.position) || link.overlay_sequence != null) break;
      const code = scriptCode(link.code, cardReader);
      if (code !== CROW && code !== ARIEL && code !== CALLED) break;
      if (!full) break;
      claimed.push(...graveTargets[i]);
      continue;
    }
    const target = graveTarget(CROW, link, player, graveTargets?.[i], cardReader);
    if (target && !claimed.some(slot => sameSlot(target, slot))) candidates.push(target);
  }
  return candidates;
}

export function shouldChainDisruption(ref, player, { chain, graveTargets, cardReader }) {
  if (!Array.isArray(chain) || !chain.length || ref.controller !== player || ref.client_mode !== 0 || ref.overlay_sequence != null
    || (ref.location !== HAND && !setSpellTrap(ref))) return false;
  const code = disruptionCode(ref, cardReader);
  if (code === CROW) return ref.location === HAND && crowTargets(chain, player, graveTargets, cardReader).length > 0;
  if (!code) return false;
  const link = chain.at(-1);
  return removals.has(code) ? opposingContinuousSource(link, player, cardReader)
    : Boolean(graveTarget(code, link, player, graveTargets?.[chain.length - 1], cardReader));
}

export function disruptionTargets(prompt, { chain, selectionHint, graveTargets, cardReader }) {
  if (!Array.isArray(chain) || !chain.length || prompt.min !== 1) return null;
  const own = chain.at(-1);
  const player = prompt.player;
  if (own?.controller !== player || own.triggering_controller !== player
    || own.overlay_sequence != null || !faceUp(own.position)) return null;
  if (own.triggering_location === GRAVE && own.location === GRAVE) {
    return removalTriggerTargets(prompt, own, { chain, graveTargets, cardReader, selectionHint });
  }
  const code = disruptionCode(own, cardReader);
  if (!code) return null;
  if (code === CROW) {
    if (own.triggering_location !== HAND || own.location !== GRAVE) return null;
  } else if (own.triggering_location !== SPELL_TRAP || own.location !== SPELL_TRAP) return null;
  const prior = chain.at(-2);
  if (code === CROW || code === CALLED) {
    if (![503, 503n].includes(selectionHint) || prompt.max !== 1) return null;
    if (code === CROW) {
      const earlier = chain.slice(0, -1);
      const targets = crowTargets(earlier, player, graveTargets?.slice(0, earlier.length), cardReader);
      for (const target of targets) {
        const index = prompt.selects.findIndex(ref => sameSlot(ref, target));
        if (index >= 0) return [index];
      }
      return null;
    }
    const target = graveTarget(code, prior, player, graveTargets?.[chain.length - 2], cardReader);
    const index = target && prompt.selects.findIndex(ref => sameSlot(ref, target));
    return index != null && index >= 0 ? [index] : null;
  }
  const hint = code === COSMIC ? 503 : 502;
  if (selectionHint !== hint && selectionHint !== BigInt(hint)) return null;
  const source = opposingContinuousSource(prior, player, cardReader) ? prior : null;
  return backRowTargets(prompt, source, code === TWISTERS ? Math.min(2, prompt.max) : 1);
}

function backRowTargets(prompt, source, count) {
  const player = prompt.player;
  // Target an opposing resolving source first, then face-up cards. For
  // Twin Twisters, a second opposing target is optional. Never fill a spare
  // slot by sacrificing a friendly card.
  const targets = prompt.selects.flatMap((ref, index) => {
    if (ref.controller !== 1 - player || ref.location !== SPELL_TRAP || ref.overlay_sequence != null) return [];
    const rank = source && sameSlot(ref, source) ? 0 : faceUp(ref.position) ? 1 : 2;
    return [{ index, rank }];
  });
  return rankedTargets(targets, count);
}

// These Counter Traps have separate activation and summon effects.
// Lua checks the action, available resources and restrictions (for instance,
// Scolding must be the player's only Set card in the Spell & Trap Zone).
const MAGIC_DRAIN = 59344077, GIFT = 5915629;
const IRON_THUNDER = 12682213, VANITY = 24838456, MAGIC_JAMMER = 77414722;
const halfLP = new Set([41420027,IRON_THUNDER,VANITY]);
const JUDGMENT = 41420027, JAMMER = 19252988, BRIBE = 77538567, WIRETAP = 34507039;
// These Counter Traps release exactly one monster. Lua applies the
// race, archetype and activation restrictions to each offer.
const releases = new Set([91078716,59718521,47360060,56984514,2572890]);
const sharedCounters = [
  [91078716,0], [59718521,0], [2572890,0], // Pollinosis, Mind Over Matter, Majespecter Tempest
  [JUDGMENT, 0], [84749824, 2000], [40605147, 1500], // Judgment, Warning, Strike
  [92512625, 3000], [82382815, 0] // Scolding, Champion's Vigilance
];
const activationCosts = new Map([
  ...sharedCounters,
  [47360060,0], [56984514,0], // Hieratic Seal of Reflection, Golden Land Forever!
  [3819470, 1000], [WIRETAP, 0], [JAMMER, 0], [BRIBE, 0],
  [IRON_THUNDER, 0], [VANITY, 0], [MAGIC_JAMMER, 0], [49010598, 0], [MAGIC_DRAIN, 0] // Jammer, Divine Wrath and Magic Drain
]);
const summonCosts = new Map([
  ...sharedCounters,
  [43340443, 0], [50323155, 0], [1637760, 0], // Forced Back, Black Horn, Grand Horn
  [11593137, 2000], [30888983, 1000], // Chaos Trap Hole and The Selection
  [44901281, 0], [68477598, 0], // Saber Hole and Pendulum Hole
  [3167439, 0], [84965420, 0] // Dark World Punishment and Drytron Meteor Shower
]);

function monsterCounter(code, description, summon) {
  if (!summon) return (code === 84815190 && description === stringId(code, 1)) // Baronne
    || (code === 74294676 && description === stringId(code)); // Evolzar Laggia
  switch (code) {
    case 74294676: return description === stringId(code, 1) || description === stringId(code, 2);
    case 97836203: return [0, 1, 2].some(index => description === stringId(code, index)); // Halberd Cannon
    case 14309486: return description === stringId(code, 3); // Koa'ki Meiru Overload
    case 71564252: // Thunder King Rai-Oh
    case 37926346: return description === stringId(code); // Steelswarm Roach
    default: return false;
  }
}

// Only use Iron Thunder when the opposite column is clear on our
// side. Read occupancy, never the identity of a concealed card. This
// Counter Trap itself is explicitly excluded by its resolution.
function safeColumn(link, ref, zones) {
  if (!zones?.monsters || !zones.spells || link?.controller !== 1-ref.controller
    || link.triggering_controller !== link.controller || link.triggering_location !== link.location
    || link.triggering_sequence !== link.sequence || link.overlay_sequence != null
    || !faceUp(link.position) || ![MONSTER_ZONE,SPELL_TRAP].includes(link.location)) return false;
  const col = 4 - link.sequence;
  if (!Number.isInteger(col) || col < 0 || col > 4) return false;
  const extra = col === 1 ? 5 : col === 3 ? 6 : null;
  return !zones.monsters[col] && (extra === null || !zones.monsters[extra])
    && (!zones.spells[col] || ref.sequence === col);
}

// Vanity's Call also negates friendly activations. Restrict its use to
// defending against an opponent's opening play and their counter to our
// single-use answer. Never erase our own opening play or a teammate's
// persistent monster effect. The core decides if a fourth link is legal.
function safeMassNegation(chain, player, cardReader) {
  return chain?.length === 3 && chain.every((link,index) => {
    const owner = index === 1 ? player : 1-player;
    return link?.controller === owner && link.triggering_controller === owner && faceUp(link.position)
      && link.location === SPELL_TRAP && link.triggering_location === SPELL_TRAP
      && link.overlay_sequence == null && (owner !== player || activationCosts.has(scriptCode(link.code,cardReader)));
  });
}

// A single replacement draw can be left alone when the next effect
// may search or summon. A second link changes the situation entirely.
export function minorDraw(chain,player,cardReader) {
  const top = chain?.length===1 && chain[0];
  return top?.controller===1-player && top.triggering_controller===1-player
    && top.triggering_location===SPELL_TRAP && top.location===SPELL_TRAP
    && faceUp(top.position) && top.overlay_sequence==null && top.description===0n
    && [83968380,70368879].includes(scriptCode(top.code,cardReader));
}

// Fixed Spell damage is public. Do not spend a scarce answer when
// the payment alone would cost more than the damage we can absorb.
const fixedDamage = new Map([[76103675,200], [46130346,500], [19523799,800], [46918794,1000]]);

// Only rank offers from the live prompt. A negation of the summon itself
// cannot be chained as an additional response to the first Counter Trap.
export function counterActivationIndex(prompt, { cardReader, lifePoints, attack, chain, opposingZones, ownZones, ownDeckSize, lastHandResponse, preserveAsh }, summon = false) {
  if (summon && (prompt.hint_timing !== 0 || prompt.hint_timing_other !== 0)) return null;
  const costs = summon ? summonCosts : activationCosts;
  // A single replacement draw rarely merits a discard, half our LP,
  // or giving the opponent that same draw via Dark Bribe. Preserve those
  // answers for the next chain. Do not waive a response to a larger chain.
  const top = chain?.length === 1 && chain[0];
  const visible = !summon && top?.triggering_controller === 1 - prompt.player
    && top.controller === 1 - prompt.player && top.location === SPELL_TRAP && faceUp(top.position)
    && top.triggering_location === SPELL_TRAP && top.overlay_sequence == null;
  const source = visible && top.description === 0n ? scriptCode(top.code,cardReader) : null;
  // A draw offered to us can unlock a discard payment on the next
  // Chain. Never accept it blindly with fewer than two cards in Deck.
  if (source === GIFT && ownDeckSize >= 2) return null;
  // The actual counter offer establishes legality. Some activations
  // (Foolish Burial) have a non-zero native description.
  if (preserveAsh && !visible) return null;
  const damage = fixedDamage.get(source);
  const minor = minorDraw(chain,prompt.player,cardReader)
    || (damage && lifePoints > 2 * damage);
  let best = null;
  prompt.selects.forEach((ref, index) => {
    if (ref.controller !== prompt.player || ref.client_mode !== 0 || ref.overlay_sequence != null) return;
    const code = scriptCode(ref.code, cardReader);
    const monster = ref.location === MONSTER_ZONE && faceUp(ref.position)
      && monsterCounter(code, ref.description, summon);
    if (!monster) {
      if (attack?.decree || !setSpellTrap(ref) || !costs.has(code)) return;
      if (code === IRON_THUNDER && !safeColumn(chain?.at(-1),ref,ownZones)) return;
      if (code === VANITY && !safeMassNegation(chain,prompt.player,cardReader)) return;
      const description = code === 3167439 || code === 84965420 || code === IRON_THUNDER ? stringId(code) : 0n;
      if (ref.description !== description) return;
    }
    // A guaranteed counter restricted to Spells or Traps leaves Ash
    // available. Do not spend LP, tribute a monster, risk Magic Drain
    // against a hand, or discard the only copy of Ash for this purpose.
    if (preserveAsh && !(code===WIRETAP || code===BRIBE
      || (code===MAGIC_DRAIN && opposingZones?.hand_size===0)
      || (code===MAGIC_JAMMER && ownZones?.hand_size>1))) return;
    const cost = monster ? 0 : halfLP.has(code) ? Math.floor(lifePoints / 2) : costs.get(code);
    if (cost !== 0 && !(lifePoints > cost)) return;
    // A one-shot monster effect or Vigilance can protect the board later.
    if (minor && (monster || releases.has(code) || cost > 0 || [BRIBE,MAGIC_JAMMER,82382815,MAGIC_DRAIN].includes(code))) return;
    // Re-evaluate the remaining public offers each time priority returns.
    // Use a battle-only answer first, keeping a general counter for the
    // next exchange. Dark Bribe gives a draw even on a successful negate.
    // With no opposing hand, Drain cannot be bought off. Prefer it
    // over paying a discard and losing the next offered Magic Jammer.
    // If Jammer would consume the only hand response, prefer another
    // certain zero-LP answer such as Bribe. A lone Jammer still fires.
    const rank = code===MAGIC_JAMMER && lastHandResponse ? 2
      : code === JAMMER ? -2 : code === WIRETAP || code === 82382815
      || (code === MAGIC_DRAIN && opposingZones?.hand_size === 0) ? -1
      : code === BRIBE || code === IRON_THUNDER ? 1 : 0;
    // Magic Drain allows a Spell discard. Only the opponent's public
    // hand size is known. Recheck after each draw or activation cost.
    // Keep a fielded monster while a cheaper certain answer exists.
    // Once LP are low, a tribute beats giving up half of the remainder.
    // An uncertain Drain is last regardless of its nominal zero cost.
    const risk = code === MAGIC_DRAIN && opposingZones?.hand_size > 0 ? 2
      : releases.has(code) ? 1 : Number(cost>0 && lifePoints-cost<1500);
    if (!best || risk < best.risk || (risk === best.risk &&
      (cost < best.cost || (cost === best.cost && rank < best.rank)))) best = { index, cost, rank, risk };
  });
  return best?.index ?? null;
}
