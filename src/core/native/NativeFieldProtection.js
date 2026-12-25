import { keepNativeHandTrap } from './NativeDisruptionStrategy.js';

// Public Field Zone coordinates per link. The native query exposes the chain
// but not its targets. Record neither card identities nor face-down contents.
export function createFieldTargetTracker() {
  const links = new Map();
  let collecting = null;
  return {
    observe(message, { OcgMessageType:M, OcgLocation:L }) {
      const link = message.chain_size;
      switch (message.type) {
        case M.CHAINING:
          if (link === 1) links.clear();
          collecting = Number.isInteger(link) && link > 0 ? link : null;
          if (collecting) links.set(collecting, 0);
          break;
        case M.BECOME_TARGET:
          if (!collecting) break;
          for (const ref of message.cards ?? []) {
            if (ref.location === L.SZONE && ref.sequence === 5 && ref.overlay_sequence == null
              && (ref.controller === 0 || ref.controller === 1)) {
              links.set(collecting, links.get(collecting) | (1 << ref.controller));
            }
          }
          break;
        case M.CHAINED:
        case M.CHAIN_SOLVING:
          collecting = null;
          break;
        case M.CHAIN_DISABLED:
        case M.CHAIN_NEGATED:
        case M.CHAIN_SOLVED:
          links.delete(link);
          if (link === collecting) collecting = null;
          break;
        case M.CHAIN_END:
        case M.NEW_TURN:
        case M.WIN:
          links.clear();
          collecting = null;
          break;
      }
    },
    targets(link) { return links.get(link) ?? 0; }
  };
}

const REASON_EFFECT = 0x40;
const REASON_REPLACE = 0x1000000;
const BLOCKOUT_CURTAIN = 53167658;
const CURTAIN_GY_EFFECT = (BigInt(BLOCKOUT_CURTAIN) << 20n) + 1n;

// The core sets STATUS_DESTROY_CONFIRMED before it offers destruction
// replacements. Only the AI's own Field is inspected. A different card
// may now occupy a targeted slot, or the effect may have no targets at all.
export function fieldProtectionState(ownField, confirmedFlag, targets) {
  const status = ownField?.nativeQuery?.status;
  const reason = ownField?.nativeQuery?.reason;
  // A prior replacement restores the saved reason immediately, but the
  // confirmed bit survives until all competing replacements have run.
  const byEffect = !Number.isInteger(reason) || (reason & (REASON_EFFECT | REASON_REPLACE)) === REASON_EFFECT;
  const threatened = confirmedFlag && Number.isInteger(status)
    ? Boolean(status & confirmedFlag) && byEffect : undefined;
  return { occupied:Boolean(ownField), threatened, targets };
}

// Multi-Universe and Autumn can save either player's Field. The core has
// already checked GY eligibility. Older queries without a status flag can
// still use the public targets recorded for the current link.
export function fieldProtectionChoice(prompt, field) {
  if (!field || prompt.controller !== prompt.player || prompt.location !== 16
    || prompt.overlay_sequence != null) return undefined;
  // Blockout Curtain's GY effect can only save the rival's cards. Its
  // on-field replacement for our own cards is a separate effect.
  if (prompt.code === BLOCKOUT_CURTAIN && (prompt.description === CURTAIN_GY_EFFECT
    || prompt.description === Number(CURTAIN_GY_EFFECT))) return false;
  if ((prompt.code !== 885016 && prompt.code !== 101403071)
    || (prompt.description !== 96n && prompt.description !== 96)) return undefined;
  if (!field.occupied) return false;
  if (typeof field.threatened === 'boolean') return field.threatened;
  return !field.targets || Boolean(field.targets & (1 << prompt.player));
}

const SANCTUARY = 65305978;
const ULCANIX = 44455560, PONIX = 90681088, BARONG = 69000994;

// The destruction-replacement hint (521) is shared by many unrelated Lua
// scripts. Retain only the controller of this exact accepted offer.
export function sanctuaryReplacementPlayer(prompt, response, constants) {
  if (prompt?.type !== constants.OcgMessageType?.SELECT_EFFECTYN ||
      response?.type !== constants.OcgResponseType?.SELECT_EFFECTYN || response.yes !== true ||
      prompt.location !== 8 || prompt.controller !== prompt.player || prompt.overlay_sequence != null ||
      prompt.code !== SANCTUARY || ![96,96n].includes(prompt.description)) return null;
  return prompt.player;
}

// Eligibility (including any changed attributes) belongs to the core.
// Prefer a useful destruction trigger to losing an attacker, then preserve
// hand responses. Resolve ties by printed combat power and offered order.
export function sanctuaryReplacementTarget(prompt, { selectionHint, sanctuaryPlayer, cardReader }) {
  if (sanctuaryPlayer !== prompt.player || ![521,521n].includes(selectionHint) ||
      prompt.min !== 1 || prompt.max !== 1 || prompt.can_cancel || typeof cardReader !== 'function' ||
      !Array.isArray(prompt.selects) || prompt.selects.length < 2) return null;
  if (!prompt.selects.every(ref => ref.controller === prompt.player && ref.overlay_sequence == null &&
      (ref.location === 2 || (ref.location === 4 && [1,4,5].includes(ref.position))) &&
      Number.isInteger(ref.code) && ref.code > 0)) return null;
  const ranked = prompt.selects.map((ref,index) => {
    const data = cardReader(ref.code);
    // Ulcanix may immediately summon Garunix. Ponix returns and Barong
    // searches next Standby Phase. No Deck contents are inspected.
    const priority = ref.code === ULCANIX ? 0 : ref.code === PONIX ? 1 : ref.code === BARONG ? 2
      : keepNativeHandTrap(ref,cardReader) ? 4 : 3;
    const power = Math.max(0,data?.attack ?? 0,data?.defense ?? 0);
    return { index,priority,power };
  });
  ranked.sort((a,b) => a.priority - b.priority || a.power - b.power || a.index - b.index);
  return [ranked[0].index];
}
