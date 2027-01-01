import { calculationResponse, damageProtectionIndex, optionalXyzBattleEffect, primeDetachTarget, attackDefenseTarget, nativeAttackResponse, useNativeAttackTrigger, useNativeBattleBoost } from './NativeBattleStrategy.js';
import { fieldProtectionChoice, sanctuaryReplacementTarget, sanctuaryRestrictions } from './NativeFieldProtection.js';
import { liveDrawSource, nativeDrawCount, nativeRemovalProtection } from './NativeRemovalProtection.js';
import { scriptCode, minorDraw, counterActivationIndex, shouldChainDisruption, disruptionTargets, setSpellTrap,
  offersRemovalTrigger, useRemovalTrigger, valuableHandResponse, isShaddollRecovery, recoveryTarget } from './NativeDisruptionStrategy.js';
import { nativeCandidateContext, nativeCandidateLabel, nativeCandidateName, nativeCandidateSource,
  nativeEffectStringReference } from '../../ui/NativeDuelPresentationModel.js';
import { cardIdentity } from '../../ui/CardIdentity.js';
import { getNativeCardTemplate } from './NativeCardRegistry.js';
import { nativeChainDecisionInfo, nativeTriggerOrder } from './NativeChainDecisionInfo.js';
import { nativeNumberLabel, nativeSelectionHint, nativeSystemOption, nativeSystemQuestion } from './NativeSelectionHints.js';
import { nativeBoardReference } from '../../ui/NativeDuelBoardInteractionModel.js';

/**
 * Translate core-owned decisions into the existing decision modal contract.
 * No duel state is changed here: only a validated, typed core response escapes.
 * Prompts arrive in core order, so payment, targeting and resolution stay under
 * the core's authority. Card labels are private to the choosing side; this module
 * never writes them to logs or queries either player's hidden cards.
 */
const MESSAGE = Object.freeze({
  SELECT_EFFECTYN: 12, SELECT_YESNO: 13, SELECT_OPTION: 14, SELECT_CARD: 15,
  SELECT_CHAIN: 16, SELECT_PLACE: 18, SELECT_POSITION: 19, SELECT_TRIBUTE: 20,
  SORT_CHAIN: 21, SELECT_COUNTER: 22, SELECT_SUM: 23, SELECT_DISFIELD: 24,
  SORT_CARD: 25, SELECT_UNSELECT_CARD: 26, ROCK_PAPER_SCISSORS: 132,
  ANNOUNCE_RACE: 140, ANNOUNCE_ATTRIB: 141, ANNOUNCE_CARD: 142, ANNOUNCE_NUMBER: 143
});
const RESPONSE = Object.freeze({
  SELECT_EFFECTYN: 2, SELECT_YESNO: 3, SELECT_OPTION: 4, SELECT_CARD: 5,
  SELECT_UNSELECT_CARD: 7, SELECT_CHAIN: 8, SELECT_DISFIELD: 9, SELECT_PLACE: 10,
  SELECT_POSITION: 11, SELECT_TRIBUTE: 12, SELECT_COUNTER: 13, SELECT_SUM: 14,
  SORT_CARD: 15, ANNOUNCE_RACE: 16, ANNOUNCE_ATTRIB: 17, ANNOUNCE_CARD: 18,
  ANNOUNCE_NUMBER: 19, ROCK_PAPER_SCISSORS: 20
});
export const NATIVE_DECISION_PROMPT_KINDS = Object.freeze(Object.keys(MESSAGE));
const POSITION_LABELS = new Map([
  [1, 'ATTAQUE FACE RECTO'], [2, 'ATTAQUE FACE VERSO'],
  [4, 'DÉFENSE FACE RECTO'], [8, 'DÉFENSE FACE VERSO']
]);
const ATTRIBUTE_LABELS = ['TERRE', 'EAU', 'FEU', 'VENT', 'LUMIÈRE', 'TÉNÈBRES', 'DIVIN'];
const RACE_LABELS = ['Guerrier', 'Magicien', 'Elfe', 'Démon', 'Zombie', 'Machine', 'Aqua',
  'Pyro', 'Rocher', 'Bête Ailée', 'Plante', 'Insecte', 'Tonnerre', 'Dragon', 'Bête',
  'Bête-Guerrier', 'Dinosaure', 'Poisson', 'Serpent de Mer', 'Reptile', 'Psychique',
  'Bête Divine', 'Dieu Créateur', 'Wyrm', 'Cyberse', 'Illusion', 'Cyborg',
  'Chevalier Magique', 'Grand Dragon', 'Oméga Psychique', 'Guerrier Céleste', 'Galaxie'];

export { kindOf as nativeDecisionKind };
function kindOf(prompt, constants) {
  const messages = constants?.OcgMessageType ?? MESSAGE;
  return NATIVE_DECISION_PROMPT_KINDS.find(kind => messages[kind] === prompt?.type) ?? null;
}
function responseType(kind, constants) {
  return (constants?.OcgResponseType ?? RESPONSE)[kind === 'SORT_CHAIN' ? 'SORT_CARD' : kind];
}
const integer = (value, min = 0, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value)
  && value >= min && value <= max;
const unique = values => new Set(values).size === values.length;
// Array#every skips holes. The response encoder iterates every slot, so a
// missing index would otherwise reach the native core as an unintended zero.
const dense = values => Array.isArray(values) && !values.includes(undefined);
function validIndices(values, size) {
  return dense(values) && unique(values) && values.every(value => integer(value, 0, size - 1));
}
// The prompt uses u16 for amounts. The bridge writes i16 and operations.cpp
// removes only positive i16 values. Higher amounts must be split if possible.
const counterCapacity = card => Math.min(0x7fff, card.count);
function validCounterPrompt(prompt) {
  return integer(prompt.counter_type, 0, 0xffff) && integer(prompt.count, 1, 0xffff) && dense(prompt.cards)
    && prompt.cards.every(card => integer(card?.count, 1, 0xffff))
    && prompt.cards.reduce((sum, card) => sum + counterCapacity(card), 0) >= prompt.count;
}
// Both sort prompts read one signed byte per original index. -1 in byte 0
// means no reordering. It is distinct from an unanswered decision.
function validSortPrompt(prompt) {
  return validCards(prompt.cards) && prompt.cards.length > 0;
}
function validRanks(values, size) {
  return size <= 128 && validIndices(values, size) && values.length === size;
}
function readMetadata(metadata, code) {
  if (!metadata) return null;
  if (metadata instanceof Map) return metadata.get(code) ?? metadata.get(String(code)) ?? null;
  if (Array.isArray(metadata)) return metadata.find(card => Number(card.code ?? card.id) === code) ?? null;
  if (typeof metadata.getCard === 'function') return metadata.getCard(code) ?? null;
  if (typeof metadata.get === 'function') return metadata.get(code) ?? metadata.get(String(code)) ?? null;
  return readMetadata(metadata.cards ?? metadata.byCode ?? metadata.catalogue, code)
    ?? metadata[code] ?? null;
}
function* metadataCards(metadata) {
  if (!metadata) return;
  if (metadata instanceof Map) { yield* metadata; return; }
  if (Array.isArray(metadata)) {
    for (const card of metadata) if (card) yield [card.code ?? card.id, card];
    return;
  }
  const catalogue = metadata.cards ?? metadata.byCode ?? metadata.catalogue;
  if (catalogue) yield* metadataCards(catalogue);
  else for (const [key, card] of Object.entries(metadata)) {
    if (card && typeof card === 'object') yield [card.code ?? card.id ?? key, card];
  }
}
function optionsFor(prompt, options = {}) {
  return { ...options, side: options.side ?? options.sideForPlayer?.(prompt.player)
    ?? (prompt.player === 1 ? 'opponent' : 'player') };
}
function mayLabelReference(ref, prompt, options) {
  // Tribute/counter wire references omit position. A synchronized public board
  // projection may confirm visibility without returning a hidden identity.
  // An explicit facedown position or any opposing hand/deck stays private.
  // Check zones and face position before reading code/description. In addition
  // to hiding labels, this prevents private getters and resolvers being called.
  if (ref.controller === prompt.player) return true;
  if (ref.location & (1 | 2)) return false;
  if (!(ref.location & (64 | 32 | 4 | 8))) return true;
  if (ref.position != null) return (ref.position & 5) !== 0 && (ref.position & 10) === 0;
  // A visible Xyz host cannot establish a missing material's identity.
  if (ref.overlay_sequence != null) return false;
  // Tribute / counter messages can omit position on the field. Never consult
  // a mirrored pile to infer a missing face or a private card's illustration.
  return (ref.location === 4 || ref.location === 8) && typeof options.isPublicCard === 'function'
    && integer(ref.code, 1) && options.isPublicCard(ref) === true;
}
function cardCandidate(ref, index, prompt, options, known = mayLabelReference(ref, prompt, options) && integer(ref.code, 1)) {
  // In particular, never resolve code=0 against a mirror containing its real code.
  const card = known ? options.resolveCard?.(ref) ?? readMetadata(options.metadata, ref.code) : null;
  const name = known ? nativeCandidateName(card, ref) ?? `Carte ${ref.code}` : 'Carte face verso';
  const effectText = known && ref.description != null ? descriptionLabel(ref.description, options, ref.code, '') : '';
  return { uid: String(index), name, label: nativeCandidateLabel(name, effectText, ref, prompt.player),
    ...(known && ([1, 16, 32, 64].includes(ref.location)
      || (ref.location === 4 && integer(ref.overlay_sequence))) ? { artId: String(ref.code) } : {}),
    ...(ref.location === 4 && integer(ref.overlay_sequence, 0, 0xffffffff)
      ? { materialNumber: ref.overlay_sequence + 1 } : {}),
    source: nativeCandidateSource(ref), boardRef: nativeBoardReference(ref, {
      choosingPlayer: prompt.player, side: options.side, sideForPlayer: options.sideForPlayer
    }) };
}
function candidateChoice(candidate, value, label = candidate.label) {
  return { value, label, boardRef: candidate.boardRef, ...(candidate.artId ? { artId: candidate.artId } : {}) };
}
function descriptionLabel(description, options, code, fallback = 'Choix de l’effet') {
  const text = options.resolveDescription?.(description, code);
  if (typeof text === 'string' && text) return text;
  try {
    const value = BigInt(description);
    const reference = nativeEffectStringReference(value);
    const card = reference && readMetadata(options.metadata, reference.code);
    const label = card?.strings?.[reference.index] ?? card?.effects?.[reference.index];
    if (typeof label === 'string' && label) return label;
  } catch { /* Invalid descriptions cannot supply a private label. */ }
  return fallback;
}
function selectionToIndices(choice, size) {
  if (!Array.isArray(choice)) return null;
  const values = choice.map(value => typeof value === 'string' && /^(0|[1-9]\d*)$/.test(value) ? Number(value) : value);
  return validIndices(values, size) ? values : null;
}
function maskValues(mask, count, bigint = false) {
  try {
    const bits = BigInt(mask);
    return Array.from({ length: count }, (_, index) => 1n << BigInt(index))
      .filter(value => (bits & value) !== 0n).map(value => bigint ? value : Number(value));
  } catch { return []; }
}

// ocgapi_constants.h allows the 32 low bits plus RACE_YOKAI (bit 62).
// The legacy wrapper enum does not list the latter. Keep all choices gated
// by the actual mask, including the much narrower TCG RACE_ALL.
const YOKAI = 1n << 62n;
function raceValues(mask) {
  const values = maskValues(mask, 32, true);
  if (typeof mask === 'bigint' && (mask & YOKAI)) values.push(YOKAI);
  return values;
}

function announcementValues(kind, { player, count, available }) {
  if (!integer(player, 0, 1)) return null;
  const race = kind === 'ANNOUNCE_RACE';
  if (race) {
    if (typeof available === 'bigint' ? (available & ~(YOKAI | 0xffffffffn)) !== 0n
      : !integer(available, 1, 0xffffffff)) return null;
  } else if (!integer(available, 1, 0x7f)) return null;
  const values = race ? raceValues(available) : maskValues(available, 7);
  return integer(count, 1, values.length) ? values : null;
}
// AnnounceNumber, AnnounceCard and SelectOption send a u8 count followed by u64s.
// Do not round an opcode, passcode or number that came in as an unsafe double.
function validAnnouncementList(player, values) {
  return integer(player, 0, 1) && dense(values) && integer(values.length, 1, 255)
    && values.every(value => typeof value === 'bigint' ? value >= 0n && value <= 0xffffffffffffffffn : integer(value));
}

/** Zero bits are selectable; mask halves are relative to the prompt's player. */
export function nativeSelectablePlaces(prompt) {
  if (![0, 1].includes(prompt?.player) || !integer(prompt?.field_mask, -0x80000000, 0xffffffff)) return [];
  const mask = prompt.field_mask >>> 0;
  const places = [];
  for (let relativePlayer = 0; relativePlayer < 2; relativePlayer += 1) {
    for (const [location, start, length] of [[4, 0, 7], [8, 8, 8]]) {
      for (let sequence = 0; sequence < length; sequence += 1) {
        const bit = relativePlayer * 16 + start + sequence;
        if (((mask >>> bit) & 1) === 0) places.push({ player: prompt.player ^ relativePlayer, location, sequence });
      }
    }
  }
  return places;
}
const placeKey = place => `${place?.player}:${place?.location}:${place?.sequence}`;
function placeLabel(place, prompt) {
  return nativeCandidateContext({ controller: place.player, location: place.location, sequence: place.sequence }, prompt.player);
}

// A missing entry must never turn into a selectable index or an implicit
// zero. In particular, the native encoder writes every element of a list.
const CARD_SELECTIONS = new Set(['SELECT_CARD', 'SELECT_SUM', 'SELECT_TRIBUTE', 'SELECT_UNSELECT_CARD']);
const validCards = cards => dense(cards) && cards.every(card => card && typeof card === 'object' && !Array.isArray(card));
const validFlag = value => value === undefined || typeof value === 'boolean';
function validCardPrompt(prompt, kind) {
  if (!validFlag(prompt.can_cancel)) return false;
  if (kind === 'SELECT_UNSELECT_CARD') {
    return validFlag(prompt.can_finish) && validCards(prompt.select_cards) && validCards(prompt.unselect_cards)
      && prompt.select_cards.length + prompt.unselect_cards.length > 0;
  }
  if (!validCards(prompt.selects) || !integer(prompt.min, 0, 0xffffffff) || !integer(prompt.max, 0, 0xffffffff)) return false;
  // Tribute min counts release value. Max counts physical cards, so one
  // card can satisfy a minimum of two or three.
  if (kind === 'SELECT_TRIBUTE') return prompt.selects.every(card => integer(card.release_param, 1, 0xff));
  if (kind === 'SELECT_CARD') return prompt.min <= prompt.max && prompt.min <= prompt.selects.length;
  const validWeight = card => integer(card.amount, 1, 0xffffffff);
  const must = prompt.selects_must ?? [];
  return [0, 1, false, true].includes(prompt.select_max) && integer(prompt.amount, 1, 0xffff)
    && validCards(must) && must.every(validWeight) && prompt.selects.every(validWeight)
    && (Boolean(prompt.select_max) || prompt.min <= prompt.max);
}

// Do not display phantom options or accept their indices through a typed
// policy. An empty optional chain really is sent by the core to pass priority.
function validDecisionPrompt(prompt, kind) {
  if (!kind || !integer(prompt?.player, 0, 1)) return false;
  if (CARD_SELECTIONS.has(kind)) return validCardPrompt(prompt, kind);
  switch (kind) {
    case 'SELECT_OPTION': return validAnnouncementList(prompt.player, prompt.options);
    case 'SELECT_CHAIN': return typeof prompt.forced === 'boolean' && validCards(prompt.selects)
      && (!prompt.forced || prompt.selects.length > 0);
    case 'SELECT_PLACE': case 'SELECT_DISFIELD':
      return integer(prompt.count, 1, nativeSelectablePlaces(prompt).length);
    case 'SELECT_POSITION': return integer(prompt.positions, 1, 0xf);
    default: return true;
  }
}

function sumAmounts(card) {
  const encoded = Number(card.amount) >>> 0;
  const low = encoded & 0xffff;
  // playerop.cpp reads the packed parameter as int32_t. An upper half
  // with its sign bit set is never a positive alternate exact payment.
  const high = encoded >> 16;
  return high && high !== low ? [low, high] : [low];
}
function exactSumPossible(cards, amount) {
  if (!cards.length || !integer(amount, 1)) return false;
  let totals = new Set(sumAmounts(cards.at(-1)).filter(value => value > 0 && value <= amount));
  for (let index = cards.length - 2; index >= 0; index -= 1) {
    const next = new Set();
    for (const total of totals) for (const value of sumAmounts(cards[index])) {
      if (value >= 0 && total + value <= amount) next.add(total + value);
    }
    totals = next;
    if (!totals.size) return false;
  }
  return totals.has(amount);
}
function validSumSelection(prompt, indices) {
  const must = prompt.selects_must ?? [];
  const optional = prompt.selects ?? [];
  // The response addresses optional cards only; the core appends must cards.
  if (!validIndices(indices, optional.length)) return false;
  const cards = [...must, ...indices.map(index => optional[index])];
  if (!prompt.select_max) return indices.length >= prompt.min && indices.length <= prompt.max
    && cards.length > 0 && exactSumPossible(cards, prompt.amount);
  // Greater-or-equal mode uses upper and lower weight bounds (including must
  // cards) and imposes no min/max count constraint, exactly as playerop.cpp.
  const values = cards.map(card => Math.min(...sumAmounts(card)));
  if (!values.length || values.some(value => !Number.isFinite(value))) return false;
  const total = values.reduce((a, b) => a + b, 0);
  const maximum = cards.reduce((sum, card) => sum + Math.max(...sumAmounts(card)), 0);
  return maximum >= prompt.amount && total - Math.min(...values) < prompt.amount;
}
function validTributeSelection(prompt, indices) {
  return validIndices(indices, prompt.selects?.length ?? 0)
    && indices.length <= prompt.max
    && indices.reduce((total, index) => total + prompt.selects[index].release_param, 0) >= prompt.min;
}

function minimumPaymentCount(prompt, kind) {
  const sum = kind === 'SELECT_SUM';
  const upper = card => sum ? Math.max(...sumAmounts(card)) : card.release_param;
  const must = sum ? prompt.selects_must ?? [] : [];
  let remaining = (sum ? prompt.amount : prompt.min) - must.reduce((total, card) => total + upper(card), 0);
  const weights = prompt.selects.map(upper).sort((a, b) => b - a);
  let count = 0;
  while (remaining > 0 && count < weights.length) remaining -= weights[count++];
  return Math.max(count, sum && !prompt.select_max ? prompt.min : 0);
}

// Fix the tentative picks as additional required cards. Ask the same solver
// as the AI whether any subset of the rest could complete this payment.
// Equal weights are interchangeable here: never read a name, zone or Level.
function paymentExtensionCheck(prompt, kind) {
  const cards = prompt.selects;
  const sum = kind === 'SELECT_SUM';
  const weights = cards.map(card => sum ? card.amount : card.release_param);
  const exact = sum && !prompt.select_max;
  let previous = null;
  const results = new Map();
  // The processor sorts its answer by card pointer. Its exact validator
  // treats a packed zero lower value differently on the final card. That
  // ordering is not part of a public prompt, so never prune on this corner.
  // A signed negative alternate also defeats monotonic lower bounds in
  // greater-or-equal mode. Leave final acceptance to the full validator.
  const uncertain = sum && [...(prompt.selects_must ?? []), ...cards].some(card =>
    exact ? (card.amount & 0xffff) === 0 : card.amount >= 0x80000000);
  return (selectedUids, uid) => {
    const selected = selectionToIndices(selectedUids, cards.length);
    const candidate = selectionToIndices([uid], cards.length)?.[0];
    if (!selected || candidate === undefined) return false;
    if (selected.includes(candidate)) return true; // Always allow removal.
    if ((!sum || exact) && selected.length >= prompt.max) return false;
    if (uncertain) return true;
    const key = selected.join(',');
    if (previous !== key) { previous = key; results.clear(); }
    const weight = weights[candidate];
    if (results.has(weight)) return results.get(weight);
    const fixed = [...selected, candidate];
    const included = new Set(fixed);
    const remaining = cards.filter((_, index) => !included.has(index));
    const locked = fixed.map(index => cards[index]);
    let possible;
    if (!sum) {
      const paid = locked.reduce((total, card) => total + card.release_param, 0);
      const extra = remaining.map(card => card.release_param).sort((a, b) => b - a)
        .slice(0, prompt.max - fixed.length).reduce((a, b) => a + b, 0);
      possible = paid + extra >= prompt.min;
    } else {
      const rest = { amount: prompt.amount, select_max: prompt.select_max, selects: remaining,
        selects_must: [...(prompt.selects_must ?? []), ...locked],
        min: Math.max(0, prompt.min - fixed.length), max: Math.max(0, prompt.max - fixed.length) };
      possible = findLegalSubset(rest, kind) !== null;
    }
    results.set(weight, possible);
    return possible;
  };
}

const ANNOUNCE_OPCODE = Object.fromEntries([
  ['ADD', 0], ['SUB', 1], ['MUL', 2], ['DIV', 3], ['AND', 4], ['OR', 5], ['NEG', 6], ['NOT', 7],
  ['BAND', 8], ['BOR', 9], ['BNOT', 16], ['BXOR', 17], ['LSHIFT', 18], ['RSHIFT', 19],
  ['ALLOW_ALIASES', 20], ['ALLOW_TOKENS', 21], ['ISCODE', 256], ['ISSETCARD', 257], ['ISTYPE', 258],
  ['ISRACE', 259], ['ISATTRIBUTE', 260], ['GETCODE', 261], ['GETSETCARD', 262], ['GETTYPE', 263],
  ['GETRACE', 264], ['GETATTRIBUTE', 265]
].map(([key, value]) => [key, 0x4000000000000000n + (BigInt(value) << 32n)]));

/** Card declarations use public database records, never either player's deck. */
export function nativeCardMatchesAnnounceOpcode(card, opcodes, constants = {}) {
  card = card?.nativeData ?? card?.data ?? card;
  if (!card || !integer(Number(card.code ?? card.id), 1) || !Array.isArray(opcodes)) return false;
  const opcode = constants.OcgOpCode ?? ANNOUNCE_OPCODE;
  const stack = [];
  let aliases = false, tokens = false;
  const pop = () => { if (!stack.length) throw new Error('Opcode stack underflow'); return stack.pop(); };
  const binary = fn => { if (stack.length < 2) return; const right = pop(), left = pop(); stack.push(BigInt.asIntN(64, fn(left, right))); };
  const unary = fn => { if (stack.length) stack.push(BigInt.asIntN(64, fn(pop()))); };
  const code = Number(card.code ?? card.id);
  try {
    for (const raw of opcodes) {
      const value = BigInt(raw);
      switch (value) {
        case opcode.ADD: binary((a, b) => a + b); break;
        case opcode.SUB: binary((a, b) => a - b); break;
        case opcode.MUL: binary((a, b) => a * b); break;
        case opcode.DIV: binary((a, b) => a / b); break;
        case opcode.AND: binary((a, b) => a !== 0n && b !== 0n ? 1n : 0n); break;
        case opcode.OR: binary((a, b) => a !== 0n || b !== 0n ? 1n : 0n); break;
        case opcode.NEG: unary(value => -value); break;
        case opcode.NOT: unary(value => value === 0n ? 1n : 0n); break;
        case opcode.BAND: binary((a, b) => a & b); break;
        case opcode.BOR: binary((a, b) => a | b); break;
        case opcode.BNOT: unary(value => ~value); break;
        case opcode.BXOR: binary((a, b) => a ^ b); break;
        case opcode.LSHIFT: binary((a, b) => { if (b < 0n || b > 63n) throw new Error('Invalid shift'); return a << b; }); break;
        case opcode.RSHIFT: binary((a, b) => { if (b < 0n || b > 63n) throw new Error('Invalid shift'); return a >> b; }); break;
        case opcode.ALLOW_ALIASES: aliases = true; break;
        case opcode.ALLOW_TOKENS: tokens = true; break;
        case opcode.ISCODE: unary(value => BigInt(code) === BigInt.asUintN(32, value) ? 1n : 0n); break;
        case opcode.ISSETCARD: {
          if (!stack.length) break;
          const setcode = Number(BigInt.asUintN(16, pop()));
          stack.push((card.setcodes ?? []).some(set => (set & 0xfff) === (setcode & 0xfff)
            && (set & setcode & 0xf000) === (setcode & 0xf000)) ? 1n : 0n);
          break;
        }
        case opcode.ISTYPE: unary(value => BigInt(card.type ?? 0) & value); break;
        case opcode.ISRACE: unary(value => BigInt(card.race ?? 0) & value); break;
        case opcode.ISATTRIBUTE: unary(value => BigInt(card.attribute ?? 0) & value); break;
        case opcode.GETCODE: stack.push(BigInt(code)); break;
        case opcode.GETTYPE: stack.push(BigInt(card.type ?? 0)); break;
        case opcode.GETRACE: stack.push(BigInt(card.race ?? 0)); break;
        case opcode.GETATTRIBUTE: stack.push(BigInt(card.attribute ?? 0)); break;
        default: stack.push(BigInt.asIntN(64, value)); break;
      }
    }
    return stack.length === 1 && stack[0] !== 0n
      && ([78734254, 13857930].includes(code) || ((aliases || !card.alias)
        && (tokens || ((Number(card.type) & 0x4001) !== 0x4001))));
  } catch { return false; }
}
// Crossout Designator emits a pure disjunction of ISCODE tests. Restrict the
// scan only for this exact postfix shape. The core predicate still checks each
// candidate, including the ordinary restrictions on aliases and Tokens.
function declaredCodeFilter(opcodes, opcode = ANNOUNCE_OPCODE) {
  if (opcodes.length % 3 !== 2) return null;
  const codes = new Set();
  // [code, ISCODE, code, ISCODE, OR, code, ISCODE, OR, ...]
  for (let i = 0; i < opcodes.length; i += i === 0 ? 2 : 3) {
    const code = Number(opcodes[i]);
    if (!integer(code, 1, 0x7fffffff) || opcodes[i + 1] !== opcode.ISCODE) return null;
    if (i > 0 && opcodes[i + 2] !== opcode.OR) return null;
    codes.add(code);
  }
  return codes;
}

const publicName = value => typeof value === 'string' && value.trim() ? value.trim() : undefined;
function declarationChoice(value, card) {
  const binding = card.canonicalBinding;
  const passcode = String(binding?.canonicalCode ?? value);
  const template = getNativeCardTemplate(passcode);
  const name_en = publicName(card.name_en) ?? publicName(binding?.name) ?? publicName(card.name) ?? template?.name_en;
  const name_fr = publicName(card.name_fr)
    ?? (card.name_en && card.name !== name_en ? publicName(card.name) : undefined)
    ?? (template?.name_en === name_en && template?.name !== name_en ? template?.name : undefined);
  const name = name_fr ?? name_en ?? `Carte ${passcode}`;
  const label = binding ? `${binding.name} · ${passcode}` : publicName(card.name) ?? name;
  return { value, label, name, name_en, name_fr, artId: passcode, passcode, aliases: [] };
}

function declarationChoices(prompt, options) {
  // Four catalogue entries point at prerelease rows in the pinned CDB. The
  // public search should find their printed passcodes only once. Scripts like
  // Crossout compare the announced integer to the code actually in the duel.
  const filter = declaredCodeFilter(prompt.opcodes, options.constants?.OcgOpCode);
  const records = new Map();
  for (const [key, card] of metadataCards(options.metadata ?? options.cards)) {
    if (!card) continue;
    const code = Number(card.canonicalBinding?.sourceCode ?? key);
    if (!integer(code, 1, 0x7fffffff)) continue;
    if (card.canonicalBinding || !records.has(code)) records.set(code, card);
  }
  const eligible = new Map();
  for (const [code, card] of records) {
    if (filter && !filter.has(code)) continue;
    if (isDeclarableCard(code, prompt, options)) eligible.set(code, declarationChoice(code, card));
  }
  // Cards always treated as another name (e.g. A Legendary Ocean → Umi)
  // are searchable synonyms only. Never turn one into a separate legal
  // response unless the script itself permits it. No duel mirror is queried.
  for (const [code, card] of records) {
    // Do not index internal placeholder names in unscoped database rows.
    if (eligible.has(code) || card.ot === 0) continue;
    const data = options.cardReader?.(code) ?? card.nativeData ?? card.data ?? card;
    const target = eligible.get(data.alias);
    if (!target || (options.isPublicDeclaration && !options.isPublicDeclaration(code))) continue;
    const { name_en, name_fr, passcode } = declarationChoice(code, card);
    // Distinct printed cards treated as another name retain their own
    // passcodes. Adjacent CDB codes are alternate illustrations, not prints.
    // Some prerelease IDs have nine digits and a verified public number.
    // The alternate artwork row must not inherit that print's identity.
    if (Math.abs(data.alias - code) >= 10 && (passcode.length <= 8 || cardIdentity(passcode)?.passcode)) {
      (target.aliasPasscodes ??= []).push(passcode);
    }
    for (const alias of [name_en, name_fr]) {
      if (alias && alias !== target.name_en && alias !== target.name_fr
        && !target.aliases.includes(alias)) target.aliases.push(alias);
    }
  }
  return [...eligible.values()];
}
function isDeclarableCard(code, prompt, options) {
  if (options.isPublicDeclaration && !options.isPublicDeclaration(code)) return false;
  if (typeof options.isCardDeclarable === 'function') return options.isCardDeclarable(code, prompt.opcodes) === true;
  const data = options.cardReader?.(code) ?? readMetadata(options.cards ?? options.metadata, code);
  const row = data?.nativeData ?? data?.data ?? data;
  return Number(data?.canonicalBinding?.sourceCode ?? row?.code ?? row?.id) === code
    && nativeCardMatchesAnnounceOpcode(data, prompt.opcodes, options.constants);
}

/** Validate both UI decisions and custom AI responses before the core sees them. */
export function validateNativeDuelResponse(prompt, response, options = {}) {
  const kind = kindOf(prompt, options.constants);
  if (!validDecisionPrompt(prompt, kind) || !response || response.type !== responseType(kind, options.constants)) return false;
  switch (kind) {
    case 'SELECT_EFFECTYN': case 'SELECT_YESNO': return typeof response.yes === 'boolean';
    case 'SELECT_OPTION': return integer(response.index, 0, (prompt.options?.length ?? 0) - 1);
    case 'SELECT_CHAIN': return response.index === null ? !prompt.forced
      : integer(response.index, 0, (prompt.selects?.length ?? 0) - 1);
    case 'SELECT_CARD': return response.indicies === null ? prompt.can_cancel === true
      : validIndices(response.indicies, prompt.selects?.length ?? 0)
        && response.indicies.length >= prompt.min && response.indicies.length <= prompt.max;
    case 'SELECT_TRIBUTE': return response.indicies === null ? prompt.can_cancel === true
      : validTributeSelection(prompt, response.indicies);
    case 'SELECT_SUM': return validSumSelection(prompt, response.indicies);
    case 'SELECT_UNSELECT_CARD': return response.index === null ? Boolean(prompt.can_finish || prompt.can_cancel)
      : integer(response.index, 0, (prompt.select_cards?.length ?? 0) + (prompt.unselect_cards?.length ?? 0) - 1);
    case 'SELECT_POSITION': return POSITION_LABELS.has(response.position) && (prompt.positions & response.position) !== 0;
    case 'SELECT_PLACE': case 'SELECT_DISFIELD': {
      const allowed = new Set(nativeSelectablePlaces(prompt).map(placeKey));
      return dense(response.places) && response.places.length === prompt.count
        && response.places.every(place => integer(place?.player, 0, 1)
          && [4, 8].includes(place.location) && integer(place.sequence, 0, 7) && allowed.has(placeKey(place)))
        && unique(response.places.map(placeKey));
    }
    case 'SELECT_COUNTER': return validCounterPrompt(prompt) && dense(response.counters)
      && response.counters.length === prompt.cards.length
      && response.counters.every((value, index) => integer(value, 0, counterCapacity(prompt.cards[index])))
      && response.counters.reduce((a, b) => a + b, 0) === prompt.count;
    case 'SORT_CHAIN': case 'SORT_CARD': return validSortPrompt(prompt)
      && (response.order === null || validRanks(response.order, prompt.cards.length));
    case 'ANNOUNCE_RACE': case 'ANNOUNCE_ATTRIB': {
      const values = response[kind === 'ANNOUNCE_RACE' ? 'races' : 'attributes'];
      const allowed = announcementValues(kind, prompt);
      return allowed !== null && dense(values) && unique(values) && values.length === prompt.count
        && values.every(value => allowed.includes(value));
    }
    case 'ANNOUNCE_CARD': return validAnnouncementList(prompt.player, prompt.opcodes) && integer(response.card, 1, 0x7fffffff)
      && isDeclarableCard(response.card, prompt, options);
    // The core asks for an option INDEX, not the announced number itself.
    case 'ANNOUNCE_NUMBER': return validAnnouncementList(prompt.player, prompt.options)
      && integer(response.value, 0, prompt.options.length - 1);
    case 'ROCK_PAPER_SCISSORS': return [1, 2, 3].includes(response.value);
    default: return false;
  }
}

const transferHost = host => ['player','opponent'].includes(host?.owner) && !host.hidden && !host.private && !host.faceDown
  && !host.isHidden && !host.isSetFaceDown
  && ['main','extra'].includes(host.zoneType) && integer(host.zoneIndex,0,host.zoneType === 'main' ? 4 : 1);
const transferSlot = ({owner,zoneType,zoneIndex}) => Object.freeze({owner,zoneType,zoneIndex});
const transferLabel = host => (host.owner === 'opponent' ? 'Adv. ' : '')
  + (host.zoneType === 'main' ? 'M' : 'Extra ') + (host.zoneIndex + 1);
const routeLabel = (from,to) => transferLabel(from)+' → '+transferLabel(to);

function previewTransfer(request, routes) {
  request.xyzRoutes = Object.freeze(routes.map(({from,to}) => Object.freeze({
    from:transferSlot(from), to:transferSlot(to), label:routeLabel(from,to)
  })));
  request.selectionSummary = values => {
    const index = request.candidates.findIndex(c => c.uid === values[0]);
    return index < 0 ? '' : request.xyzRoutes[index].label + '.';
  };
}

// Overlay Eater selects its destination at resolution. An empty field does
// not imply a failed target. The core can simply omit both selections.
function describeTransferDestination(request, origin, hint) {
  if (!transferHost(origin) || origin.owner !== 'opponent' || request.side !== 'player'
    || ![81816475 * 2 ** 20 + 1,81816475n * 2n ** 20n + 1n].includes(hint) || request.minimum !== 1 || request.maximum !== 1) return;
  const routes = [];
  for (const {boardRef:ref} of request.candidates) {
    if (ref?.side !== 'player' || ref.material || !['monster','extra-monster'].includes(ref.zoneType)) return;
    const to = Object.freeze({ owner:ref.side, zoneType:ref.zoneType === 'monster' ? 'main' : 'extra', zoneIndex:ref.zoneIndex });
    if (!transferHost(to) || (origin.zoneType === 'extra' && to.zoneType === 'extra' && origin.zoneIndex === to.zoneIndex)) return;
    routes.push({from:origin,to});
  }
  if (!routes.length) return;
  request.title = 'PILE D’ARRIVÉE';
  request.description = 'Choisissez quel monstre recevra le Matériel de ' + transferLabel(origin) + '.';
  request.confirmLabel = 'TRANSFÉRER';
  previewTransfer(request,routes);
}

// Only two public Xyz targets announced for this resolving link can
// establish a route. Generic attachment and detachment prompts stay generic.
function describeTransfer(request, hosts, hint, controls, exchanges) {
  const material = [578,578n].includes(hint);
  if (!material && ![532,532n].includes(hint)) return;
  if (request.minimum !== 1 || request.maximum !== 1 || request.side !== 'player'
    || hosts?.length !== 2 || !hosts.every(transferHost)) return;
  const [a,b] = hosts;
  if (a.zoneType === b.zoneType && a.zoneIndex === b.zoneIndex && (a.owner === b.owner || a.zoneType === 'extra')) return;
  const sources = request.candidates.map(({ boardRef:ref }) => hosts.find(host =>
    host.owner === ref?.side && host.zoneIndex === ref.zoneIndex && !!ref.material === material
      && ref.zoneType === (host.zoneType === 'main' ? 'monster' : 'extra-monster')));
  if (!sources.length || sources.includes(undefined)) return;
  const swaps = integer(exchanges,2,255) ? 'Zones échangées sur ' + exchanges + ' Maillons. '
    : exchanges === 1 ? 'Zones échangées. ' : '';
  const update = (integer(controls,2,255) ? 'Contrôle modifié sur ' + controls + ' Maillons. '
    : swaps && controls === 1 ? 'Contrôle modifié. ' : '') + swaps;
  if (!material) {
    previewTransfer(request,sources.map(from => ({from,to:from === a ? b : a})));
    request.title = 'PILE DE DÉPART';
    request.description = update + 'Choisissez le monstre qui cède un Matériel Xyz à l’autre cible.';
    return;
  }
  if (!sources.every(source => source === sources[0])) return;
  request.xyzRoute = routeLabel(sources[0],sources[0] === a ? b : a);
  request.title = 'TRANSFERT XYZ · ' + request.xyzRoute;
  request.description = update + 'Choisissez le Matériel à transférer puis confirmez.';
  request.confirmLabel = 'TRANSFÉRER';
}

/** One-shot descriptors are compatible with requestUiDecision's choices/multi UI. */
export function translateNativePrompt(prompt, inputOptions = {}) {
  const kind = kindOf(prompt, inputOptions.constants);
  if (!validDecisionPrompt(prompt, kind)) return null;
  const options = optionsFor(prompt, inputOptions);
  const type = responseType(kind, options.constants);
  const hint = nativeSelectionHint(options.selectionHint, kind);
  const request = { type: 'native-duel-decision', nativeKind: kind, side: options.side,
    title: 'CHOISIR POUR LE DUEL', description: hint ?? 'Sélectionnez une option autorisée.', required: true };
  let convert;
  const choices = (items, mapper, title) => {
    request.choices = items.map(mapper);
    if (title) request.title = title;
  };
  switch (kind) {
    case 'SELECT_EFFECTYN': case 'SELECT_YESNO': {
      choices([true, false], value => ({ value, label: value ? 'OUI' : 'NON' }), 'ACTIVER OU CONFIRMER ?');
      const visible = kind === 'SELECT_YESNO' || (mayLabelReference(prompt, prompt, options) && integer(prompt.code, 1));
      if (kind === 'SELECT_EFFECTYN') request.card = cardCandidate(prompt, 0, prompt, options, visible);
      if (!visible) {
        request.description = 'Confirmer cet effet.';
      } else {
        const question = nativeSystemQuestion(prompt.description);
        request.description = question && request.card
          ? `${request.card.name} — ${question}`
          : question ?? descriptionLabel(prompt.description, options, prompt.code, 'Confirmer cet effet ?');
      }
      convert = yes => typeof yes === 'boolean' ? { type, yes } : null;
      break;
    }
    case 'SELECT_OPTION': case 'ANNOUNCE_NUMBER':
      if (kind === 'ANNOUNCE_NUMBER') {
        if (!validAnnouncementList(prompt.player, prompt.options)) return null;
        request.description = hint ?? 'Annoncez un nombre parmi les valeurs proposées.';
      }
      choices(prompt.options ?? [], (value, index) => ({ value: index, label: kind === 'ANNOUNCE_NUMBER'
        ? nativeNumberLabel(value, options.selectionHint)
        : nativeSystemOption(value) ?? descriptionLabel(value, options, undefined, `Option ${index + 1}`) }),
        kind === 'ANNOUNCE_NUMBER' ? 'ANNONCER UN NOMBRE' : 'CHOISIR UN EFFET');
      // IdleCommand offers this exact pair when Main Phase 1 is skipped.
      if (kind === 'SELECT_OPTION' && prompt.options.length === 2
        && Number(prompt.options[0]) === 80 && Number(prompt.options[1]) === 81) {
        request.title = 'CHOISIR LA PHASE';
        request.description = 'La Main Phase 1 est sautée. Passez en Battle Phase ou directement en End Phase.';
      }
      convert = index => ({ type, [kind === 'ANNOUNCE_NUMBER' ? 'value' : 'index']: index });
      break;
    case 'SELECT_CHAIN': {
      const info = nativeChainDecisionInfo(prompt);
      // Closing a generic modal must not decline a whole group of triggers.
      // Optional groups retain an explicit, typed null choice.
      request.required = info.forced || Boolean(info.declineLabel);
      request.description = info.description;
      choices(prompt.selects ?? [], (ref, index) => {
        const candidate = cardCandidate(ref, index, prompt, options);
        return candidateChoice(candidate, index);
      }, info.title);
      if (!prompt.forced) request.choices.push({ value: null, label: info.declineLabel ?? 'PASSER LA PRIORITÉ' });
      convert = index => ({ type, index });
      break;
    }
    case 'SELECT_CARD': case 'SELECT_TRIBUTE': case 'SELECT_SUM': {
      const must = kind === 'SELECT_SUM' ? prompt.selects_must ?? [] : [];
      const refs = prompt.selects ?? [];
      request.multiple = true;
      request.required = kind === 'SELECT_SUM' || !prompt.can_cancel;
      request.minimum = kind === 'SELECT_CARD' ? prompt.min : minimumPaymentCount(prompt, kind);
      request.maximum = kind === 'SELECT_SUM' && prompt.select_max
        ? refs.length : Math.min(prompt.max, refs.length);
      request.title = kind === 'SELECT_TRIBUTE' ? 'CHOISIR LES SACRIFICES'
        : kind === 'SELECT_SUM' ? 'CHOISIR LES MATÉRIELS' : 'CHOISIR LES CARTES';
      if (kind === 'SELECT_CARD' && [501, 501n].includes(options.selectionHint)) {
        request.discard = true;
        request.title = 'CARTES À DÉFAUSSER';
        request.confirmLabel = 'DÉFAUSSER';
      }
      const weightedCandidate = (ref, index) => {
        const candidate = cardCandidate(ref, index, prompt, options);
        if (kind === 'SELECT_SUM') {
          candidate.nativeWeights = sumAmounts(ref);
          candidate.label += ` — Valeur : ${candidate.nativeWeights.join(' ou ')}`;
        } else if (kind === 'SELECT_TRIBUTE') {
          candidate.nativeWeights = [ref.release_param];
          candidate.label += ` — Sacrifices : ${ref.release_param}`;
        }
        return candidate;
      };
      request.candidates = refs.map(weightedCandidate);
      if (kind === 'SELECT_CARD' && options.transferOrigin) describeTransferDestination(request, options.transferOrigin, options.selectionHint);
      if (kind === 'SELECT_CARD' && options.transferHosts) describeTransfer(request, options.transferHosts, options.selectionHint, options.transferControls, options.transferExchanges);
      if (must.length) {
        request.includedCandidates = must.map(weightedCandidate);
        const included = must.length === 1 ? 'Une carte obligatoire est déjà incluse.'
          : `${must.length} cartes obligatoires sont déjà incluses.`;
        request.description = `${hint ? hint + ' ' : ''}${included}`;
      }
      if (kind === 'SELECT_SUM' || kind === 'SELECT_TRIBUTE') {
        request.canAddToSelection = paymentExtensionCheck(prompt, kind);
        const target = kind === 'SELECT_SUM' ? prompt.amount : prompt.min;
        request.paymentTarget = target;
        request.paymentExact = kind === 'SELECT_SUM' && !prompt.select_max;
        const requirement = request.paymentExact ? 'exactement' : 'au moins';
        request.description = `${request.description} La valeur totale doit atteindre ${requirement} ${target}.`;
        if (kind === 'SELECT_SUM' && prompt.select_max) {
          request.description += ' Évitez les cartes superflues.';
        }
        // Only wire weights are displayed. Printed Levels, private mirrors and
        // the summary never decide legality; validateSelection remains authoritative.
        request.selectionSummary = choice => {
          const indices = selectionToIndices(choice, refs.length);
          if (!indices) return '';
          const selected = [...must, ...indices.map(index => refs[index])];
          const weights = selected.map(ref => kind === 'SELECT_SUM' ? sumAmounts(ref) : [ref.release_param]);
          const low = weights.reduce((total, values) => total + Math.min(...values), 0);
          const high = weights.reduce((total, values) => total + Math.max(...values), 0);
          const summary = `${low === high ? `Valeur totale : ${low}` : `Valeur minimale : ${low} · maximale : ${high}`} · Objectif : ${requirement} ${target}.`;
          if (high < target) return `${summary} Il manque ${low === high ? '' : 'au moins '}${target - high}.`;
          if (kind !== 'SELECT_SUM' || !selected.length) return summary;
          if (prompt.select_max && !validSumSelection(prompt, indices)) return `${summary} Retirez une carte en trop.`;
          if (!prompt.select_max && !exactSumPossible(selected, target)) {
            return `${summary} Cette combinaison ne donne pas le total exact.`;
          }
          return summary;
        };
      }
      convert = choice => {
        if (choice === null && kind !== 'SELECT_SUM') return { type, indicies: null };
        const indices = selectionToIndices(choice, refs.length);
        return indices ? { type, indicies: indices } : null;
      };
      request.validateSelection = choice => {
        const response = convert(choice);
        return response !== null && validateNativeDuelResponse(prompt, response, options);
      };
      break;
    }
    case 'SELECT_UNSELECT_CARD': {
      // Null is an explicit confirmation when finishable. A generic Escape /
      // Cancel action must never commit the currently selected materials.
      request.required = Boolean(prompt.can_finish || !prompt.can_cancel);
      if (!hint) request.description = 'Ajoutez ou retirez une carte pour ajuster votre sélection.';
      // Group.SelectUnselect may advertise 1/1 on every step of a Link
      // Summon. Only can_finish authorizes committing the current group.
      const count = prompt.unselect_cards.length;
      if (count) {
        request.description += count === 1 ? ' Une carte sélectionnée.' : ` ${count} cartes sélectionnées.`;
        if (prompt.can_finish) request.description += ' Vous pouvez confirmer.';
      }
      // Arktos XII offers a sequence swap, not a Summon. The second
      // choice must be one of the slots still offered by the native core.
      const exchange = Number(options.selectionHint) === 50687050 * 2 ** 20 + 5
        && prompt.min === 2 && prompt.max === 2
        && [...prompt.select_cards, ...prompt.unselect_cards].every(c => c.location === 4
          && integer(c.sequence,0,4) && c.overlay_sequence == null);
      const materials = !exchange && (!hint || [511, 512, 513, 519, 533].includes(Number(options.selectionHint)));
      if (exchange) request.description = count
        ? 'Choisissez le second monstre du même camp pour échanger leurs zones.'
        : 'Choisissez deux monstres du même camp pour échanger leurs zones.';
      choices([...(prompt.select_cards ?? []), ...(prompt.unselect_cards ?? [])], (ref, index) => {
        const candidate = cardCandidate(ref, index, prompt, options);
        const selected = index >= prompt.select_cards.length;
        return { ...candidateChoice(candidate, index, `${selected ? 'RETIRER' : 'AJOUTER'} — ${candidate.label}`),
          selected, name: candidate.name };
      }, exchange ? 'ÉCHANGER LES ZONES' : materials ? 'CHOISIR LES MATÉRIELS' : 'CHOISIR LES CARTES');
      if (prompt.can_finish || prompt.can_cancel) {
        const confirm = materials ? 'CONFIRMER LES MATÉRIELS' : 'CONFIRMER LA SÉLECTION';
        request.choices.push({ value: null, label: prompt.can_finish ? confirm : 'ANNULER' });
      }
      convert = index => ({ type, index });
      break;
    }
    case 'SELECT_POSITION':
      choices([...POSITION_LABELS].filter(([value]) => (prompt.positions & value) !== 0), ([value, label]) => ({ value, label }), 'CHOISIR LA POSITION');
      convert = position => ({ type, position });
      break;
    case 'SELECT_PLACE': case 'SELECT_DISFIELD': {
      const places = nativeSelectablePlaces(prompt);
      request.title = kind === 'SELECT_DISFIELD' && Number(options.selectionHint) === 570
        ? 'CHOISIR LES ZONES À CONDAMNER' : prompt.count > 1 ? 'CHOISIR LES ZONES' : 'CHOISIR LA ZONE';
      if (!hint) request.description = prompt.count === 1 ? 'Choisissez une zone disponible.'
        : `Choisissez ${prompt.count} zones disponibles.`;
      request.multiple = true;
      request.minimum = prompt.count;
      request.maximum = prompt.count;
      request.candidates = places.map((place, index) => ({ uid: String(index), name: placeLabel(place, prompt),
        label: placeLabel(place, prompt), boardRef: nativeBoardReference({ controller: place.player,
          location: place.location, sequence: place.sequence }, { choosingPlayer: prompt.player,
          side: options.side, sideForPlayer: options.sideForPlayer }) }));
      convert = choice => {
        const indices = selectionToIndices(choice, places.length);
        return indices ? { type, places: indices.map(index => places[index]) } : null;
      };
      break;
    }
    case 'ANNOUNCE_RACE': case 'ANNOUNCE_ATTRIB': {
      const race = kind === 'ANNOUNCE_RACE';
      const values = announcementValues(kind, prompt);
      if (!values) return null;
      request.multiple = true; request.minimum = prompt.count; request.maximum = prompt.count;
      const plural = prompt.count > 1;
      request.title = plural ? `ANNONCER ${prompt.count} ${race ? 'TYPES' : 'ATTRIBUTS'}`
        : race ? 'ANNONCER UN TYPE' : 'ANNONCER UN ATTRIBUT';
      request.description = plural ? `Choisissez ${prompt.count} ${race ? 'Types de monstre' : 'Attributs'} différents.`
        : hint ?? (race ? 'Déclarez un Type de monstre.' : 'Déclarez un Attribut.');
      request.validateSelection = choice => selectionToIndices(choice, values.length)?.length === prompt.count;
      request.candidates = values.map((value, index) => {
        const name = value === YOKAI ? 'Yōkai' : (race ? RACE_LABELS : ATTRIBUTE_LABELS)[Math.log2(Number(value))];
        return { uid: String(index), name, label: name };
      });
      convert = choice => {
        const indices = selectionToIndices(choice, values.length);
        return indices ? { type, [race ? 'races' : 'attributes']: indices.map(index => values[index]) } : null;
      };
      break;
    }
    case 'ANNOUNCE_CARD': {
      if (!validAnnouncementList(prompt.player, prompt.opcodes)) return null;
      request.choices = declarationChoices(prompt, options);
      request.description = hint ?? 'Annoncez un nom de carte.';
      const offered = new Set(request.choices.map(choice => choice.value));
      request.title = 'ANNONCER UNE CARTE';
      request.searchable = true;
      convert = card => offered.has(card) ? { type, card } : null;
      break;
    }
    case 'ROCK_PAPER_SCISSORS':
      choices([1, 2, 3], (value, index) => ({ value, label: ['CISEAUX', 'PIERRE', 'FEUILLE'][index] }), 'PIERRE, FEUILLE, CISEAUX');
      convert = value => ({ type, value });
      break;
    case 'SELECT_COUNTER': {
      if (!validCounterPrompt(prompt)) return null;
      request.sequence = 'counters';
      request.title = prompt.counter_type === 1 ? 'RETIRER LES COMPTEURS MAGIE' : 'RETIRER LES COMPTEURS';
      request.candidates = prompt.cards.map((ref, index) => cardCandidate(ref, index, prompt, options));
      const sources = request.candidates.map(({ uid, label, boardRef }, index) => {
        const ref = prompt.cards[index], count = counterCapacity(ref);
        return { uid, label, boardRef, count, ...(ref.count > count ? { available: ref.count } : {}) };
      });
      request.counter = counterStep(prompt, sources, 0, prompt.count);
      convert = counters => ({ type, counters });
      break;
    }
    case 'SORT_CARD': case 'SORT_CHAIN':
      if (!validSortPrompt(prompt)) return null;
      request.sequence = 'order';
      // In the bundled processor.cpp, Processors::SortChain orders multiple
      // EFFECT_ATTACK_COST operations. Trigger links use SELECT_CHAIN instead.
      request.title = kind === 'SORT_CHAIN' ? 'ORDRE DES COÛTS D’ATTAQUE' : 'ORDONNER LES CARTES';
      request.candidates = prompt.cards.map((ref, index) => cardCandidate(ref, index, prompt, options));
      request.sort = { index: 0, total: prompt.cards.length, chosen: [], canKeepOrder: true };
      // Direct adapter clients (including typed AI policies) supply wire ranks.
      // The human bridge below takes click order and inverts it exactly once.
      convert = order => ({ type, order });
      break;
    default: return null;
  }
  return { request, validate: response => validateNativeDuelResponse(prompt, response, options),
    toResponse: choice => {
      const response = convert(choice);
      return response && validateNativeDuelResponse(prompt, response, options) ? response : null;
    } };
}

// In "at least" mode the core rejects a redundant material, including a
// mandatory one. A greedy choice of 12 for a target of 8 with 1 required
// fails this check even if another available card weighs exactly 7.
function findMinimalOverage(prompt) {
  const must = (prompt.selects_must ?? []).map(sumAmounts);
  const minimum = Math.min(...must.map(values => Math.min(...values)));
  const low = must.reduce((total, values) => total + Math.min(...values), 0);
  const high = must.reduce((total, values) => total + Math.max(...values), 0);
  if (high >= prompt.amount) return validSumSelection(prompt, []) ? [] : null;

  // Process optional cards by decreasing lower weight. At every extension
  // the smallest weight is min(required minimum, new weight), independent
  // of the preceding path. At equal lower totals only the greatest upper
  // total can improve a future choice. Keep at most target distinct states.
  const ordered = prompt.selects.map((card, index) => {
    const values = sumAmounts(card);
    return { index, low: Math.min(...values), high: Math.max(...values) };
  }).sort((a, b) => b.low - a.low);
  const states = new Map([[low, { high, path: [] }]]);
  for (const material of ordered) {
    for (const [total, state] of [...states]) {
      const lower = total + material.low;
      if (lower - Math.min(minimum, material.low) >= prompt.amount) continue;
      const upper = state.high + material.high;
      if (states.get(lower)?.high >= upper) continue;
      const path = [...state.path, material.index];
      if (upper >= prompt.amount) return path.sort((a, b) => a - b);
      states.set(lower, { high: upper, path });
    }
  }
  return null;
}

function findLegalSubset(prompt, kind) {
  const optional = prompt.selects ?? [];
  if (kind === 'SELECT_SUM' && prompt.select_max) {
    // Start with the fewest cards whose upper values reach the target.
    // A reverse deletion pass in native order can spend a whole hand even
    // when one later card would suffice. Required cards may invalidate that
    // greedy choice, in which case the lower-bound solver remains necessary.
    const upper = card => Math.max(...sumAmounts(card));
    let total = (prompt.selects_must ?? []).reduce((sum, card) => sum + upper(card), 0);
    const ordered = optional.map((card, index) => ({ index, value: upper(card) }))
      .sort((a, b) => b.value - a.value);
    const indices = [];
    for (const { index, value } of ordered) {
      if (total >= prompt.amount) break;
      indices.push(index);
      total += value;
    }
    if (total < prompt.amount) return null;
    indices.sort((a, b) => a - b);
    return validSumSelection(prompt, indices) ? indices : findMinimalOverage(prompt);
  }
  const maximum = Math.min(prompt.max, optional.length);
  const minimum = kind === 'SELECT_SUM' ? prompt.min : 0;
  const amount = kind === 'SELECT_SUM' ? prompt.amount : prompt.min;
  // Dynamic programming keeps one legal path per cardinality and total rather
  // than enumerating an exponential catalogue of material combinations.
  let mustTotals = new Set([0]);
  if (kind === 'SELECT_SUM') for (const card of prompt.selects_must ?? []) {
    const next = new Set();
    for (const total of mustTotals) for (const value of sumAmounts(card)) {
      if (value >= 0 && total + value <= amount) next.add(total + value);
    }
    if (!next.size) return null;
    mustTotals = next;
  }
  const states = Array.from({ length: maximum + 1 }, () => new Map());
  for (const total of mustTotals) states[0].set(total, []);
  const check = indices => kind === 'SELECT_SUM' ? validSumSelection(prompt, indices) : validTributeSelection(prompt, indices);
  if (!minimum && mustTotals.has(amount) && check([])) return [];
  for (let index = 0; index < optional.length; index += 1) {
    const weights = kind === 'SELECT_SUM' ? sumAmounts(optional[index]) : [optional[index].release_param];
    for (let count = Math.min(index + 1, maximum); count >= 1; count -= 1) {
      for (const [total, path] of states[count - 1]) for (const weight of weights) {
        const next = kind === 'SELECT_SUM' ? total + weight : Math.min(amount, total + weight);
        if (weight < 0 || next > amount || states[count].has(next)) continue;
        // Reaching the exact total before the last card is forbidden by
        // select_sum_check1, including when the last card could count as 0.
        if (next === amount && weight === 0) continue;
        const candidate = [...path, index];
        if (next === amount && count === Math.max(1, minimum) && check(candidate)) return candidate;
        states[count].set(next, candidate);
      }
    }
  }
  for (let count = minimum; count <= maximum; count += 1) {
    const path = states[count].get(amount);
    if (path && check(path)) return path;
  }
  return null;
}

// These scripts all offer exactly one activation from the specified zone.
// Check its native description as well as its code so a different granted
// effect on the same card cannot be mistaken for the intended response.
const HAND_NEGATES = new Set([14558127, 73642296, 67750322]); // Ash Blossom, Ghost Belle, Skull Meister
// These effects can benefit from a discard even as a cost or by rule.
// Effects requiring a discard *by card effect* (e.g. Dark World) do not
// qualify. The Lua scripts decide whether a trigger actually becomes legal.
const DISCARD_SUMMONS = new Set([82888408, 18282103, 97651498]); // Cerburrel, Ganashia, Lurrie
const DANGER_TRIGGERS = new Set([99745551, 43694650, 16209941, 43316238, 90807199, 70711847, 26302107]);
// The same optional effect can arrive alone via SELECT_EFFECTYN or inside
// an ordered group. In a group a pass forfeits every remaining trigger.
// Match the specific GY effect, never a Flip, hand or granted effect.
const GRAVE_TRIGGERS = new Map([
  [3717252, 1], [4939890, 1], [37445295, 1], // Shaddoll Beast, Hedgehog, Falco
  [30328508, 1], [51023024, 1],             // Shaddoll Squamata, Reeshaddoll Wendi
  [20758643, 1], [57143342, 1],             // Graff and Cir
  [61901281, 0], [99234526, 0],             // Collapserpent and Wyverburster
  [44455560, 1],                            // Fire King Courtier Ulcanix
  [50720316, 1]                             // Elemental HERO Shadow Mist
]);
const VEILER = 97268402, IMPERMANENCE = 10045474;
const END_PHASE_TRIGGERS = new Set([71039903, 84764038]); // White Stone of Ancients, Scarm

function chooseDiscardIndices(prompt, cardReader) {
  // Only evaluate identities explicitly offered from the choosing side's
  // own hand. Never look up a hidden card or reconstruct a hand from a pile.
  const own = prompt.selects.every(ref => ref.controller === prompt.player
    && ref.location === 2 && ref.overlay_sequence == null && integer(ref.code, 1));
  if (!own) return null;
  const seen = new Set();
  const ranked = prompt.selects.map((ref, index) => {
    const code = scriptCode(ref.code, cardReader);
    const duplicate = seen.has(code);
    seen.add(code);
    // Danger! discard effects are once per name. Prefer spreading them
    // across names. Keep one copy of each offered hand defense if possible.
    const value = DISCARD_SUMMONS.has(code) ? 0
      : DANGER_TRIGGERS.has(code) && !duplicate ? 1
      : duplicate ? 2
      : code === 14558127 ? 5
      : valuableHandResponse(code) ? 4 : 3;
    return { index, value };
  });
  return ranked.sort((a, b) => a.value - b.value).slice(0, prompt.min)
    .map(entry => entry.index).sort((a, b) => a - b);
}

function graveTrigger(ref, code) {
  if (ref.location !== 16 && ref.location !== 32) return false;
  const index = DANGER_TRIGGERS.has(code) ? 1 : ref.location === 16 ? GRAVE_TRIGGERS.get(code) : undefined;
  return index !== undefined && ref.description === (BigInt(code) << 20n) + BigInt(index);
}

// A cost may already have removed the activating monster. Require both
// the activation coordinates and its current public coordinates. Never use
// a hand, GY or face-down identity to infer an on-field target.
function opposingMonsterLink(link, player) {
  return link?.triggering_controller === 1 - player && link.triggering_location === 4
    && link.controller === 1 - player && link.location === 4 && link.overlay_sequence == null
    && [1, 4].includes(link.position) && integer(link.sequence, 0, 6)
    && link.sequence === link.triggering_sequence;
}

function negationTarget(prompt, { chain, selectionHint, cardReader }) {
  if (prompt.min !== 1 || prompt.max !== 1 || !Array.isArray(chain) || chain.length < 2) return null;
  const own = chain.at(-1), target = chain.at(-2);
  if (own?.triggering_controller !== prompt.player || own.controller !== prompt.player
    || !opposingMonsterLink(target, prompt.player)) return null;
  // While the cost/target is chosen the new link is already in the chain.
  // Veiler has paid its GY cost. Impermanence has entered a Spell/Trap Zone.
  const veiler = own.triggering_location === 2 && own.location === 16
    && [514, 514n].includes(selectionHint) && own.description === (BigInt(VEILER) << 20n)
    && scriptCode(own.code, cardReader) === VEILER;
  const impermanence = own.triggering_location === 8 && own.location === 8
    && [575, 575n].includes(selectionHint) && own.description === 0n && own.code === IMPERMANENCE;
  if (!veiler && !impermanence) return null;
  const index = prompt.selects.findIndex(ref => ref.controller === target.controller && ref.location === 4
    && ref.sequence === target.sequence && ref.overlay_sequence == null && [1, 4].includes(ref.position));
  return index < 0 ? null : [index];
}

// Timing is supplied by the trigger-order prompt, never inferred from
// the turn or card text. Reserve draws already committed by an earlier
// mandatory or optional link so we do not empty the Deck mid-chain.
const battleDraws = new Map([
  [3370104,[16,0n]], // Cyber Phoenix
  [41386308,[16,1n]], // Mathematician
  [601193,[16,1n]], // Virgil
  [22093873,[4,0n]], // Masked HERO Divine Wind
  [69461394,[4,0n]], // Ally of Justice Field Marshal
  [69394324,[4,1n]], // Destiny HERO - Dominance
  [43413875,[4,2n]] // Flower Cardian Zebra Grass with Moon
]);
const pendingDraws = new Set([17626381,1945387,1102515,7736719,60161788,62437709,...battleDraws.keys()]);

// These public GY effects recover their own card instead of the normal
// draw. Wait for the core's actual offer. In particular, they cannot
// rescue an already empty Deck, so never discount a future draw for them.
const TIGER=66499018, ASTRAL=45950291, SKULL_FLAME=99899504;
const replaceDraw = new Map([
  [91819979,0n], [56856951,0n], // Magical Blast, Meteor Flare
  [36623431,0n], [50418970,2n], // Iron Core of Koa'ki Meiru, Spirit Burner
  [ASTRAL,0n], [TIGER,0n] // Astral Force, Flame Tiger (summons itself)
]);
// These effects consume the draw only at resolution. If negated, the
// native Draw Phase continues normally. Never reserve a second recovery.
const replaceOnField = new Map([
  [88851326,1n], [27979109,0n] // Legacy of the Duelist, Gearbreed
]);
function offersDraw(ref,player,cardReader) {
  if (ref.controller!==player || ![4,8,16].includes(ref.location)
    || ref.overlay_sequence!=null || ![1,4,5].includes(ref.position)) return false;
  const code=scriptCode(ref.code,cardReader);
  if (ref.location===8) return replaceOnField.has(code);
  return battleDraws.get(code)?.[0]===ref.location || (ref.location===16 && replaceDraw.has(code))
    || (ref.location===4 && code===SKULL_FLAME);
}
function drawReplacement(ref,player,{pendingDraw,drawReserve=0,ownDeckSize,cardReader,chain,liveDraw},single=false) {
  if (pendingDraw==null || ref.controller!==player || ![4,8,16].includes(ref.location)
    || ref.overlay_sequence!=null || ![1,4,5].includes(ref.position)) return null;
  const code=scriptCode(ref.code,cardReader);
  const field=ref.location!==16;
  const index=ref.location===4 ? (code===SKULL_FLAME ? 1n : undefined)
    : (field ? replaceOnField : replaceDraw).get(code);
  if (index===undefined || ref.description!==(single ? 221n : (BigInt(code)<<20n)+index)) return null;
  if (field && liveDraw && !liveDraw(ref)) return false;
  // More than one retrieval can resolve if the player would draw two.
  // Do not assume what a different replacement already on Chain permits.
  return pendingDraw>0 && ownDeckSize>0 && ownDeckSize<=pendingDraw+drawReserve && (chain?.length ?? 0)<(field?1:pendingDraw)
    && (!chain || chain.every(link=>{
      if (link.triggering_controller!==player || link.controller!==player || link.location!==16
        || ![1,4,5].includes(link.position) || link.overlay_sequence!=null) return false;
      const source=scriptCode(link.code,cardReader);
      // Astral Force forbids Special Summons except by its own effect.
      // Both orders leave Flame Tiger unable to return.
      if ((source===ASTRAL && code===TIGER) || (source===TIGER && code===ASTRAL)) return false;
      const effect=replaceDraw.get(source);
      return effect!==undefined && link.description===(BigInt(source)<<20n)+effect;
    }));
}

export function battleDrawChoice(ref,player,{chain,ownDeckSize,cardReader,nextDraw=0,drawReserve=0},single=false) {
  if (ref.controller!==player || ref.overlay_sequence!=null || ![1,4,5].includes(ref.position)
    || ![4,16].includes(ref.location)) return null;
  const code=scriptCode(ref.code,cardReader);
  const effect=battleDraws.get(code);
  if (!effect || ref.location!==effect[0]
    || ref.description!==(single ? 221n : (BigInt(code)<<20n)+effect[1])) return null;
  const reserved = (chain ?? []).filter(link=>link.triggering_controller===player
    && [4,8,16].includes(link.location) && [1,4,5].includes(link.position)
    && pendingDraws.has(scriptCode(link.code,cardReader))).length;
  // Reserve the next regular draw as well. A legal optional draw can
  // otherwise leave no way to survive the next Draw Phase.
  return ownDeckSize > reserved + nextDraw + drawReserve;
}

function optionalChainIndex(prompt, options) {
  const { chain, cardReader } = options;
  if (!Array.isArray(chain)) return null;
  const opposingLink = chain.at(-1)?.triggering_controller === 1 - prompt.player;
  const timing = integer(prompt.hint_timing_other, 0, 0xffffffff) ? prompt.hint_timing_other : 0;
  const ownTiming = integer(prompt.hint_timing, 0, 0xffffffff) ? prompt.hint_timing : 0;
  const triggers = nativeTriggerOrder(prompt);
  if (triggers && options.pendingDraw>0) {
    // Graveyard replacements consume the draw even when subsequently
    // negated. Secure them before a Continuous Spell that pays on resolution.
    // Prefer a free body, then a recovery with no Special Summon lock.
    let best=null,rank=0;
    for (const [i,ref] of prompt.selects.entries()) {
      if (ref.location!==16 || ref.client_mode!==0 || !drawReplacement(ref,prompt.player,options)) continue;
      const code=scriptCode(ref.code,cardReader);
      const value=code===TIGER ? 3 : code===ASTRAL ? 1 : 2;
      if (value>rank) { best=i; rank=value; }
    }
    if (best!==null) return best;
  }
  if (!triggers && options.battle) {
    const response = calculationResponse(prompt,options);
    if (response!==null) return response;
  }
  const index = prompt.selects.findIndex(ref => {
    if (ref.controller !== prompt.player || ref.client_mode !== 0 || ref.overlay_sequence != null) return false;
    // SelectEffectYesNo handles one optional trigger. When several occur
    // together the core instead asks repeatedly via SelectChain. A pass here
    // would also lose subsequent opportunities from this event.
    const code = scriptCode(ref.code, cardReader);
    if (!chain.length && optionalXyzBattleEffect(ref, prompt.player, options)) return true;
    if (triggers) return drawReplacement(ref,prompt.player,options) ?? battleDrawChoice(ref,prompt.player,options) ?? (graveTrigger(ref, code)
      || (code === 90681088 && ref.description === (BigInt(code) << 20n) + (ref.location === 4 ? 1n : 0n)
        && [2, 4].includes(ref.location))); // Ponix, summon from hand or search on summon
    // A second Crow may cover a distinct earlier link, even when our
    // first Crow is on top. Direct negations still require an opposing link.
    if ((opposingLink || code === 24508238) && shouldChainDisruption(ref, prompt.player, options)) return true;
    if (ref.location === 16 && !chain.length && ((ownTiming | timing) & 0x20)) {
      return END_PHASE_TRIGGERS.has(code) && ref.description === (BigInt(code) << 20n) + 1n;
    }
    if (opposingMonsterLink(chain.at(-1), prompt.player)) {
      if (ref.location === 2 && code === VEILER && ref.description === (BigInt(VEILER) << 20n)) return true;
      if ((ref.location === 2 || setSpellTrap(ref))
        && code === IMPERMANENCE && ref.description === 0n) return true;
    }
    if (ref.location === 2) {
      if (!chain.length && ((timing | ownTiming) & 0x2000)
        && useNativeBattleBoost(code, ref.description, options.battle)) return true;
      if (!integer(code, 1) || ref.description !== (BigInt(code) << 20n)) return false;
      if (opposingLink) return HAND_NEGATES.has(code)
        && !(code===14558127 && minorDraw(chain,prompt.player,cardReader));
      // Kuriboh's script checks positive incoming damage at damage calculation.
      return !chain.length && (timing & 0x4000) !== 0 && code === 40640057;
    }
    return false;
  });
  if (index >= 0) {
    // When a single opposing Spell or Trap can be answered in two
    // different ways, use the narrow counter first. Ash remains usable
    // on a later monster effect this turn. Never guess a future card.
    const response = prompt.selects[index];
    if (!triggers && opposingLink && response.location===2
      && scriptCode(response.code,cardReader)===14558127 && prompt.selects.length>1) {
      const narrow = counterActivationIndex(prompt,{...options,preserveAsh:true});
      if (narrow!==null) return narrow;
    }
    return index;
  }
  // Let the actual trigger group open with Deck effects before adding
  // GY recovery links. Closing this window would decline the entire group.
  if (triggers) {
    const recovery = prompt.selects.findIndex(ref => ref.controller === prompt.player && ref.client_mode === 0
      && ref.location === 16 && [1, 4, 5].includes(ref.position) && ref.overlay_sequence == null
      && isShaddollRecovery(ref, scriptCode(ref.code, cardReader)));
    if (recovery >= 0) return recovery;
    const removal = prompt.selects.findIndex(ref => ref.client_mode === 0
      && useRemovalTrigger(ref, prompt.player, options));
    if (removal >= 0) return removal;
  }
  const defense = damageProtectionIndex(prompt, options) ?? nativeAttackResponse(prompt, options, triggers);
  if (defense !== null || triggers) return defense;
  if (opposingLink) return counterActivationIndex(prompt, options);
  // A "would be Summoned" window precedes the success timing flags. Require
  // both a public native announcement and an empty chain. Monster Reborn,
  // for instance, can be countered on activation, never midway through it.
  if (!chain.length && !ownTiming && !timing && options.summoningPlayer === 1 - prompt.player) {
    return counterActivationIndex(prompt, options, true);
  }
  return null;
}

// Transmission Gear repeats tied rounds. Sample a fresh, unbiased move
// independently of both the other hand and the core's shuffle/dice stream.
function randomHand() {
  let byte;
  do { byte = globalThis.crypto.getRandomValues(new Uint8Array(1))[0]; } while (byte === 255);
  return 1 + byte % 3;
}

// For a single release, compare only our own exposed monsters actually
// offered as payment. Cost selection precedes CHAINING, so do not infer
// the paying card from the previous Chain Link.
function releaseIndex(cards,player,options) {
  if (![500,500n].includes(options.selectionHint) || !cards.length || cards.some(ref =>
    ref.controller!==player || ref.location!==4 || ![1,4].includes(ref.position)
    || ref.overlay_sequence!=null)) return null;
  let best = null;
  for (const [index,ref] of cards.entries()) {
    const live = options.resolveCard?.(ref);
    const atk = live?.currentAtk ?? options.cardReader?.(ref.code)?.attack;
    if (!Number.isFinite(atk)) return null;
    if (!best || atk<best.atk) best = {index,atk};
  }
  return best.index;
}

/** Legal fallback using only offered choices and the public chain. */
export function chooseNativeAIResponse(prompt, options = {}) {
  const translated = translateNativePrompt(prompt, { ...options, side: 'opponent', resolveCard: undefined });
  if (!translated) return null;
  const kind = kindOf(prompt, options.constants);
  const type = responseType(kind, options.constants);
  let response;
  switch (kind) {
    case 'SELECT_EFFECTYN':
      response = { type, yes: fieldProtectionChoice(prompt, options.fieldProtection)
        ?? drawReplacement(prompt,prompt.player,options,true)
        ?? battleDrawChoice(prompt,prompt.player,options,true)
        ?? useRemovalTrigger(prompt, prompt.player, options, true)
        ?? optionalXyzBattleEffect(prompt, prompt.player, options, true)
        ?? useNativeAttackTrigger(prompt, options) };
      break;
    case 'SELECT_YESNO': response = { type, yes: true }; break;
    case 'SELECT_OPTION': response = { type, index: 0 }; break;
    case 'ANNOUNCE_NUMBER': response = { type, value: 0 }; break;
    case 'SELECT_CHAIN': response = { type, index: prompt.forced ? 0 : optionalChainIndex(prompt, options) }; break;
    case 'SELECT_CARD': {
      const discard = translated.request.discard ? chooseDiscardIndices(prompt, options.cardReader) : null;
      const release = prompt.min===1 && prompt.max===1 ? releaseIndex(prompt.selects,prompt.player,options) : null;
      response = { type, indicies: release!==null ? [release] : discard ?? sanctuaryReplacementTarget(prompt, options)
        ?? negationTarget(prompt, options) ?? disruptionTargets(prompt, options)
        ?? recoveryTarget(prompt, options)
        ?? primeDetachTarget(prompt, options)
        ?? attackDefenseTarget(prompt, options)
        ?? Array.from({ length: prompt.min }, (_, index) => index) };
      break;
    }
    case 'SELECT_TRIBUTE': case 'SELECT_SUM': {
      const indicies = findLegalSubset(prompt, kind);
      response = indicies ? { type, indicies } : kind === 'SELECT_TRIBUTE' && prompt.can_cancel ? { type, indicies: null } : null;
      break;
    }
    case 'SELECT_UNSELECT_CARD': {
      const release = !prompt.can_finish && prompt.max===1
        ? releaseIndex(prompt.select_cards,prompt.player,options) : null;
      response = { type, index: prompt.can_finish ? null : prompt.select_cards.length ? release ?? 0
        : prompt.can_cancel ? null : prompt.unselect_cards.length ? 0 : null };
      break;
    }
    case 'SELECT_POSITION': response = { type, position: [...POSITION_LABELS.keys()].find(value => (prompt.positions & value) !== 0) }; break;
    case 'SELECT_PLACE': case 'SELECT_DISFIELD': response = { type, places: nativeSelectablePlaces(prompt).slice(0, prompt.count) }; break;
    case 'SELECT_COUNTER': {
      let remaining = prompt.count;
      const counters = prompt.cards.map(card => { const take = Math.min(counterCapacity(card), remaining); remaining -= take; return take; });
      response = { type, counters }; break;
    }
    case 'SORT_CARD': case 'SORT_CHAIN': response = { type,
      order: prompt.cards.length <= 128 ? prompt.cards.map((_, index) => index) : null }; break;
    case 'ANNOUNCE_RACE': response = { type, races: raceValues(prompt.available).slice(0, prompt.count) }; break;
    case 'ANNOUNCE_ATTRIB': response = { type, attributes: maskValues(prompt.available, 7).slice(0, prompt.count) }; break;
    case 'ANNOUNCE_CARD': response = { type, card: translated.request.choices[0]?.value }; break;
    case 'ROCK_PAPER_SCISSORS': response = { type, value: randomHand() }; break;
    default: return null;
  }
  return validateNativeDuelResponse(prompt, response, options) ? response : null;
}

function counterStep(prompt, sources, index, remaining) {
  const capacityAfter = sources.slice(index + 1).reduce((sum, source) => sum + source.count, 0);
  const minimum = Math.max(0, remaining - capacityAfter);
  const maximum = Math.min(sources[index].count, remaining);
  return { type: prompt.counter_type, total: prompt.count, remaining, index, minimum, maximum, sources };
}

/** Await explicit human choices; cancellation and stale answers never advance. */
export async function resolveNativeDuelPrompt({ prompt, runtime, side, metadata, resolveCard,
  onDecision, legalAI, generation, isCurrent, ...otherOptions } = {}) {
  const options = { ...otherOptions, side, metadata, resolveCard, constants: runtime?.constants ?? otherOptions.constants };
  if (prompt && runtime?.pendingPrompt === prompt && runtime?.selectionHint?.player === prompt.player) {
    options.selectionHint = runtime.selectionHint.id;
    options.sanctuaryPlayer = runtime.sanctuaryPlayer;
  }
  options.cardReader ??= runtime?.options?.cardReader;
  options.isCardDeclarable ??= typeof runtime?.isCardDeclarable === 'function'
    ? runtime.isCardDeclarable.bind(runtime) : undefined;
  const initialGeneration = runtime?.generation;
  const initialPromptGeneration = runtime?.promptGeneration;
  const tracked = runtime && 'pendingPrompt' in runtime;
  const current = () => (!tracked || runtime.pendingPrompt === prompt) && !runtime?.closed && !runtime?.ended
    && runtime?.generation === initialGeneration && runtime?.promptGeneration === initialPromptGeneration
    && (typeof isCurrent !== 'function' || isCurrent(generation));
  if (!current()) return null;
  const translated = translateNativePrompt(prompt, options);
  if (!translated || !current()) return null;
  const kind = translated.request.nativeKind;
  if (translated.request.side === 'opponent') {
    // Capture the first legal code before handing the descriptor to a custom
    // policy. Reuse it after validation instead of rebuilding a 14k-card list.
    const declaration = kind === 'ANNOUNCE_CARD';
    const firstCode = declaration ? translated.request.choices[0]?.value : undefined;
    if (typeof legalAI === 'function') {
      // Custom AI gets a private decision descriptor, never a runtime or a hand
      // mirror. Unknown cards remain generic in that descriptor.
      let suggested;
      try { suggested = await legalAI({ request: translated.request, side: 'opponent' }); }
      catch { /* A failed policy falls back to an independently legal choice. */ }
      if (!current()) return null;
      // Typed announcements must pass the very same immutable offered-code
      // check as a human choice, even when a larger database is available.
      if (!declaration && translated.validate(suggested)) return suggested;
      const converted = translated.toResponse(declaration && suggested?.type === responseType(kind, options.constants)
        ? suggested.card : suggested);
      if (converted) return converted;
    }
    if (!current()) return null;
    if (declaration) return translated.toResponse(firstCode);
    const target = kind === 'SELECT_CARD' && [502, 502n, 503, 503n, 506, 506n, 514, 514n, 519, 519n, 575, 575n].includes(options.selectionHint);
    const single = kind === 'SELECT_EFFECTYN';
    const group = kind === 'SELECT_CHAIN' && !prompt.forced && nativeTriggerOrder(prompt);
    const singleDraw = single && offersDraw(prompt,prompt.player,options.cardReader);
    const groupDraw = group && prompt.selects.some(ref=>offersDraw(ref,prompt.player,options.cardReader));
    const removal = (single || group) && offersRemovalTrigger(prompt, options.cardReader, single);
    const sanctuary = kind === 'SELECT_CARD' && options.sanctuaryPlayer === prompt.player
      && [521, 521n].includes(options.selectionHint);
    if (((kind === 'SELECT_CHAIN' && !prompt.forced && prompt.selects.length) || target || removal || sanctuary || singleDraw)
      && runtime?.pendingPrompt === prompt) {
      const field = runtime.queryField?.();
      options.chain = field?.chain;
      options.opposingZones = field?.players?.[1 - prompt.player];
      options.ownZones = field?.players?.[prompt.player];
      if (sanctuary) options.sanctuaryRestrictions = sanctuaryRestrictions(runtime, field, prompt.player);
      if (removal) {
        options.removalProtection = nativeRemovalProtection(runtime, 1 - prompt.player, options.opposingZones, options.cardReader);
      }
      options.lifePoints = field?.players?.[prompt.player]?.lp;
      options.ownDeckSize = field?.players?.[prompt.player]?.deck_size;
      const team = prompt.player ? runtime.options?.team2 : runtime.options?.team1;
      const base = team?.drawCountPerTurn ?? 1;
      const regular = singleDraw || groupDraw ? nativeDrawCount(runtime,prompt.player,options.ownZones,base) : base;
      options.nextDraw = runtime.turnEffects?.nextDraw?.(prompt.player,regular) ?? regular;
      options.pendingDraw = runtime.turnEffects?.pendingDraw?.(prompt.player,regular);
      if (singleDraw || groupDraw) {
        // Recompute the three-turn horizon on each actual offer. A public
        // continuous effect may have been destroyed or disabled since the
        // last draw. A pending draw occupies the first turn and still caps
        // the number of replacements available right now.
        if (options.aiDifficulty==='hard') {
          const future = offset => runtime.turnEffects?.nextDraw?.(prompt.player,regular,offset) ?? regular;
          options.drawReserve = future(1) + (options.pendingDraw!=null ? options.nextDraw : future(2));
        }
        options.liveDraw = ref => liveDrawSource(runtime,prompt.player,options.ownZones,ref);
      }
      // Inspect a single card only in the choosing AI's own hand and
      // only with a real choice involving Magic Jammer. Do not copy
      // identities into the prompt, the history or external policies.
      const flags = runtime.constants?.OcgQueryFlags?.CODE;
      if (flags && kind==='SELECT_CHAIN' && options.ownZones?.hand_size===1 && prompt.selects.length>1
        && prompt.selects.some(ref=>ref.controller===prompt.player && setSpellTrap(ref) && ref.code===77414722)) {
        const last = runtime.queryCard?.({controller:prompt.player,location:2,sequence:0,flags});
        options.lastHandResponse = valuableHandResponse(scriptCode(last?.code,options.cardReader));
      }
      options.graveTargets = runtime.graveTargets;
      options.summoningPlayer = runtime.summonAttempt?.announced ? runtime.summonAttempt.player : null;
    }
    return current() ? chooseNativeAIResponse(prompt, options) : null;
  }
  if (typeof onDecision !== 'function') return null;
  const ask = async request => {
    if (!current()) return undefined;
    const answer = await onDecision(request);
    return current() ? answer : undefined;
  };
  if (kind === 'SELECT_COUNTER') {
    const counts = [];
    const { sources } = translated.request.counter;
    let remaining = prompt.count;
    for (let index = 0; index < prompt.cards.length; index += 1) {
      const counter = counterStep(prompt, sources, index, remaining);
      const { minimum, maximum } = counter;
      if (minimum > maximum) return null;
      const answer = await ask({ ...translated.request, sequence: undefined, candidates: undefined,
        counter, boardRef: sources[index].boardRef,
        description: `${sources[index].label} — ${remaining} ${remaining === 1 ? 'compteur restant' : 'compteurs restants'}.`,
        choices: Array.from({ length: maximum - minimum + 1 }, (_, offset) => ({ value: minimum + offset, label: String(minimum + offset) })) });
      if (index === 0 && dense(answer)) return current() ? translated.toResponse([...answer]) : null;
      if (!integer(answer, minimum, maximum)) return null;
      counts.push(answer); remaining -= answer;
    }
    return current() ? translated.toResponse(counts) : null;
  }
  if (kind === 'SORT_CARD' || kind === 'SORT_CHAIN') {
    const { candidates, sort } = translated.request;
    const available = candidates.map((_, index) => index);
    const option = index => candidateChoice(candidates[index], index);
    const chosen = [];
    while (available.length) {
      const position = chosen.length + 1;
      const answer = await ask({ ...translated.request, sequence: undefined, candidates: undefined,
        sort: { ...sort, index: chosen.length, canKeepOrder: sort.canKeepOrder && !chosen.length, chosen: chosen.map(option) },
        description: kind === 'SORT_CHAIN'
          ? `Choisissez le coût à payer en position ${position} sur ${sort.total} avant de déclarer l’attaque.`
          : `Choisissez la carte en position ${position} sur ${sort.total}.`,
        choices: available.map(option) });
      if (answer === null && !chosen.length && sort.canKeepOrder && current()) return translated.toResponse(null);
      if (chosen.length === 0 && validRanks(answer, sort.total)) {
        chosen.push(...answer);
        break;
      }
      const index = available.indexOf(answer);
      if (index < 0) return null;
      chosen.push(answer); available.splice(index, 1);
    }
    // Wire order maps each original card to its destination rank.
    const order = [];
    chosen.forEach((index, rank) => { order[index] = rank; });
    return current() ? translated.toResponse(order) : null;
  }
  const answer = await ask(translated.request);
  return current() ? translated.toResponse(answer) : null;
}
