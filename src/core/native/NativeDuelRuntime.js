/**
 * Isolated authoritative EDOPro runtime. The native core owns all duel rules;
 * callers render its messages and explicitly answer its selection prompts.
 * Assets/readers are injected so initialization never fetches during a duel.
 */
import { createNativeTurnEffects } from './NativeTurnEffects.js';
import { createRemovalProtectionTracker } from './NativeRemovalProtection.js';
import { sanctuaryReplacementPlayer } from './NativeFieldProtection.js';
import { loadNativeCoreWasm } from './NativeCoreAssets.js';
import { applyNativeCardScriptCorrections, getNativeCardScriptCorrection } from './NativeCardScriptCorrections.js';
import { RED_EYES_METAL, nativeRedEyesMetalScript } from './NativeRedEyesMetalScript.js';
import { nativeCardMatchesAnnounceOpcode } from './NativeDuelDecisions.js';
import { NATIVE_LUA_COMPATIBILITY_NAME, NATIVE_LUA_COMPATIBILITY_SOURCE } from './NativeLuaCompatibility.js';
import { NATIVE_TCG_DUEL_FLAGS } from './NativeTCGRuleProfile.js';

export const NATIVE_CORE_PACKAGE = 'ocgcore-wasm';
export const NATIVE_CORE_PACKAGE_VERSION = '0.1.2';
export const NATIVE_CORE_API_VERSION = Object.freeze([11, 0]);

const DEFAULT_TEAM = Object.freeze({
  startingLP: 8000, startingDrawCount: 5, drawCountPerTurn: 1
});

function createSeed() {
  const words = new Uint32Array(8);
  globalThis.crypto.getRandomValues(words);
  const seed = Array.from({ length: 4 }, (_, index) => (
    (BigInt(words[index * 2]) << 32n) | BigInt(words[index * 2 + 1])
  ));
  if (seed.every(value => value === 0n)) seed[0] = 1n;
  return seed;
}

function synchronousReader(reader, label) {
  return key => {
    const value = reader(key);
    if (value && typeof value.then === 'function') {
      throw new TypeError(`${label} must use preloaded synchronous assets`);
    }
    return value ?? null;
  };
}

/** Accept both canonical official/c123.lua paths and core c123.lua requests. */
export function createNativeScriptReader(scripts) {
  if (!(scripts instanceof Map)) throw new TypeError('scripts must be a Map');
  const cache = new Map(), correctionsApplied = new Map();
  const reader = name => {
    const source = scripts.get(name)
      ?? (/^c\d+\.lua$/.test(name) ? scripts.get(`official/${name}`) : null)
      ?? null;
    if (source === null && name === RED_EYES_METAL.filename) return nativeRedEyesMetalScript(scripts);
    if (source === null) return null;
    const correction = getNativeCardScriptCorrection(name);
    if (!correction) return source;
    const previous = cache.get(name);
    if (previous?.source === source) return previous.effective;
    const effective = applyNativeCardScriptCorrections(name, source);
    cache.set(name, { source, effective });
    correctionsApplied.set(correction.filename, correction);
    return effective;
  };
  Object.defineProperty(reader, 'correctionsApplied', { value: correctionsApplied });
  return reader;
}

export async function createNativeDuelRuntime(options = {}) {
  const coreModule = options.coreModule ?? await import('./vendor/ocgcore/index.js');
  const createCore = options.createCore ?? coreModule.default;
  if (typeof createCore !== 'function') throw new TypeError('Missing native core factory');
  const cardReader = options.cardReader ?? (options.cards instanceof Map
    ? code => options.cards.get(Number(code)) ?? options.cards.get(String(code)) ?? null
    : null);
  const scriptReader = options.scriptReader ?? (options.scripts instanceof Map
    ? createNativeScriptReader(options.scripts) : null);
  if (typeof cardReader !== 'function' || typeof scriptReader !== 'function') {
    throw new TypeError('Native duel requires cardReader and scriptReader');
  }
  const initializer = { ...options.initializer, sync: true };
  if (!options.coreModule && !initializer.wasmBinary) {
    initializer.wasmBinary = await loadNativeCoreWasm(options);
  }
  const core = await createCore(initializer);
  const version = core.getVersion();
  if (version[0] !== NATIVE_CORE_API_VERSION[0]) {
    throw new Error(`Unsupported OCG API ${version.join('.')}; expected API 11`);
  }
  const runtime = new NativeDuelRuntime(core, coreModule, {
    ...options,
    flags: options.flags ?? NATIVE_TCG_DUEL_FLAGS,
    cardReader: synchronousReader(cardReader, 'cardReader'),
    scriptReader: synchronousReader(scriptReader, 'scriptReader'),
    scriptCorrectionsApplied: scriptReader.correctionsApplied ?? new Map()
  });
  try {
    runtime.initialize();
    return runtime;
  } catch (error) {
    runtime.close();
    throw error;
  }
}

export class NativeDuelRuntime {
  constructor(core, constants, options) {
    this.core = core;
    this.constants = constants;
    this.options = options;
    this.handle = null;
    this.started = false;
    this.closed = false;
    this.ended = false;
    this.pendingPrompt = null;
    this.promptGeneration = 0;
    this.selectionHint = null;
    this.sanctuaryPlayer = null;
    this.graveTargets = [];
    this.removalProtection = createRemovalProtectionTracker();
    this.turnEffects = createNativeTurnEffects({
      firstTurnDraw: Boolean((options.flags ?? 0n) & (constants.OcgDuelMode?.FIRST_TURN_DRAW ?? 0n))
    });
    this.summonAttempt = null;
    this.errors = [];
  }

  initialize() {
    const seed = this.options.seed ?? createSeed();
    if (!Array.isArray(seed) || seed.length !== 4 || seed.some(value => typeof value !== 'bigint')
      || seed.every(value => value === 0n)) {
      throw new TypeError('seed must contain four BigInts and may not be all zero');
    }
    this.seed = Object.freeze([...seed]);
    this.handle = this.core.createDuel({
      flags: this.options.flags ?? NATIVE_TCG_DUEL_FLAGS,
      seed,
      team1: { ...DEFAULT_TEAM, ...this.options.team1 },
      team2: { ...DEFAULT_TEAM, ...this.options.team2 },
      cardReader: this.options.cardReader,
      scriptReader: this.options.scriptReader,
      errorHandler: (type, text) => {
        const entry = Object.freeze({ type, text });
        this.errors.push(entry);
        this.options.errorHandler?.(type, text);
      }
    });
    if (!this.handle) throw new Error('Native core failed to create duel');
    for (const name of ['constant.lua', 'utility.lua']) {
      const script = this.options.scriptReader(name);
      if (typeof script !== 'string' || !this.core.loadScript(this.handle, name, script)) {
        throw new Error(`Failed to preload ${name}`);
      }
    }
    if (!this.core.loadScript(this.handle, NATIVE_LUA_COMPATIBILITY_NAME, NATIVE_LUA_COMPATIBILITY_SOURCE)) {
      throw new Error(`Failed to preload ${NATIVE_LUA_COMPATIBILITY_NAME}`);
    }
  }

  assertOpen() {
    if (this.closed || !this.handle) throw new Error('Native duel is closed');
  }

  addCard(card) {
    this.assertOpen();
    if (this.started) throw new Error('Cards may only be injected before starting the duel');
    const canonicalCode = Number(card?.code);
    const code = Number(this.options.canonicalCodeToSource?.get(canonicalCode) ?? canonicalCode);
    if (!Number.isInteger(code) || code <= 0 || !this.options.cardReader(code)) {
      throw new Error(`Missing native card data: ${card?.code}`);
    }
    const controller = card.controller ?? card.team;
    if (![0, 1].includes(controller) || ![0, 1].includes(card.team ?? controller)) {
      throw new TypeError('Native card team/controller must be 0 or 1');
    }
    const duelist = card.duelist ?? 0;
    if (!Number.isInteger(duelist) || duelist < 0 || duelist > 0xff) {
      throw new TypeError('Native card duelist must be an unsigned byte');
    }
    // Secondary duelists only have alternate Deck/Extra Deck lists in this
    // core. Other locations are silently ignored by OCG_DuelNewCard.
    if (duelist > 0 && (controller !== (card.team ?? controller)
      || ![this.constants.OcgLocation.DECK, this.constants.OcgLocation.EXTRA].includes(card.location))) {
      throw new TypeError('Secondary native duelists support only their team Deck and Extra Deck');
    }
    this.core.duelNewCard(this.handle, {
      sequence: 0, position: this.constants.OcgPosition.FACEDOWN_DEFENSE,
      ...card, code, controller, team: card.team ?? controller, duelist
    });
    return this;
  }

  addCards(cards) {
    for (const card of cards) this.addCard(card);
    return this;
  }

  start() {
    this.assertOpen();
    if (this.started) throw new Error('Native duel has already started');
    this.core.startDuel(this.handle);
    this.started = true;
    return this;
  }

  /** Advance to the next player decision without making any implicit choices. */
  advance({ maxSteps = 4096 } = {}) {
    this.assertOpen();
    if (!this.started) throw new Error('Native duel has not started');
    if (!Number.isInteger(maxSteps) || maxSteps < 1) throw new TypeError('maxSteps must be positive');
    const { OcgProcessResult } = this.constants;
    if (this.ended) return { status: OcgProcessResult.END, prompt: null, messages: [] };
    if (this.pendingPrompt) {
      return { status: OcgProcessResult.WAITING, prompt: this.pendingPrompt, messages: [] };
    }
    const messages = [];
    for (let step = 0; step < maxSteps; step += 1) {
      const status = this.core.duelProcess(this.handle);
      const batch = this.core.duelGetMessage(this.handle);
      messages.push(...batch);
      // A SELECTMSG may arrive before a processing-budget yield. Keep only
      // the last hint until the next prompt, never across a response. The
      // caller still receives the untouched protocol stream and prompt.
      for (const message of batch) {
        // queryField().chain omits targets. Preserve only the publicly
        // declared graveyard coordinates per link, across process yields.
        const M = this.constants.OcgMessageType;
        if (message.type !== M?.HINT && message.type !== M?.SELECT_CARD) this.sanctuaryPlayer = null;
        this.removalProtection.observe(message, M);
        this.turnEffects.observe(message, M);
        // Both timing hints are zero during summon negation. The controller
        // in SPSUMMONING is the destination (e.g. a Kaiju), not necessarily
        // the summoner. Remember only the command player and procedure.
        // Never attach an identity or expose the procedure before the core
        // actually announces it. A pass by either player keeps it pending.
        if (this.summonAttempt) {
          if (message.type === this.summonAttempt.announcement) this.summonAttempt.announced = true;
          else if ([M.SUMMONED, M.FLIPSUMMONED, M.SPSUMMONED, M.CHAINING, M.CHAIN_SOLVING,
            M.CHAIN_END, M.NEW_TURN, M.NEW_PHASE, M.SELECT_IDLECMD, M.SELECT_BATTLECMD,
            M.RETRY, M.WIN].includes(message.type)) this.summonAttempt = null;
        }
        if (message.type === M?.CHAINING && Number.isInteger(message.chain_size) && message.chain_size > 0) {
          if (message.chain_size === 1) this.graveTargets = [];
          this.graveTargets[message.chain_size - 1] = [];
        } else if (message.type === M?.BECOME_TARGET && this.graveTargets.length) {
          for (const ref of message.cards) {
            if (ref.location === this.constants.OcgLocation.GRAVE && ref.overlay_sequence == null) {
              const { controller, location, sequence } = ref;
              this.graveTargets.at(-1).push({ controller, location, sequence });
            }
          }
        } else if (message.type === M?.MOVE && message.from?.location === this.constants.OcgLocation.GRAVE
          && this.graveTargets.length) {
          // A cost paid while building the chain can remove an earlier
          // target. The remaining public GY slots compact immediately.
          const { controller, sequence } = message.from;
          this.graveTargets = this.graveTargets.map(targets => targets.flatMap(target => {
            if (target.controller !== controller || target.sequence < sequence) return [target];
            if (target.sequence === sequence) return [];
            return [{ ...target, sequence: target.sequence - 1 }];
          }));
        } else if (message.type === M?.SWAP_GRAVE_DECK && this.graveTargets.length) {
          this.graveTargets = this.graveTargets.map(targets => targets.filter(ref => ref.controller !== message.player));
        } else if (message.type === M?.CHAIN_SOLVING || message.type === M?.CHAIN_END
          || message.type === M?.NEW_TURN) this.graveTargets = [];
        if (message.type === this.constants.OcgMessageType?.NEW_TURN
          || message.type === this.constants.OcgMessageType?.NEW_PHASE) this.selectionHint = null;
        if (message.type === this.constants.OcgMessageType?.HINT
          && message.hint_type === this.constants.OcgHintType?.SELECTMSG) {
          this.selectionHint = message.hint === 0n || message.hint === 0
            ? null : { player: message.player, id: message.hint };
        }
      }
      this.options.onMessages?.(batch);
      if (status === OcgProcessResult.END) {
        this.selectionHint = null;
        this.sanctuaryPlayer = null;
        this.graveTargets = [];
        this.removalProtection.reset();
        this.turnEffects.reset();
        this.summonAttempt = null;
        this.ended = true;
        return { status, prompt: null, messages };
      }
      if (status === OcgProcessResult.WAITING) {
        this.pendingPrompt = batch.at(-1);
        if (!this.pendingPrompt) throw new Error('Native core waited without a decision prompt');
        this.promptGeneration += 1;
        if (this.selectionHint?.player !== this.pendingPrompt.player) this.selectionHint = null;
        return { status, prompt: this.pendingPrompt, messages };
      }
      if (status !== OcgProcessResult.CONTINUE) throw new Error(`Unknown native process status: ${status}`);
    }
    // A step budget yields control while preserving every emitted message.
    return { status: OcgProcessResult.CONTINUE, prompt: null, messages };
  }

  respond(response) {
    this.assertOpen();
    if (!this.pendingPrompt || this.ended) throw new Error('Native duel is not awaiting a response');
    if (!response || !Number.isInteger(response.type)) throw new TypeError('Expected typed native response');
    this.core.duelSetResponse(this.handle, response);
    this.sanctuaryPlayer = sanctuaryReplacementPlayer(this.pendingPrompt,response,this.constants);
    const { OcgMessageType: M, SelectIdleCMDAction: I } = this.constants;
    if (I && this.pendingPrompt.type === M?.SELECT_IDLECMD) {
      const announcement = response.action === I.SELECT_SUMMON ? M.SUMMONING
        : response.action === I.SELECT_SPECIAL_SUMMON ? M.SPSUMMONING
        : response.action === I.SELECT_POS_CHANGE ? M.FLIPSUMMONING : null;
      this.summonAttempt = announcement == null ? null
        : { player: this.pendingPrompt.player, announcement, announced: false };
    }
    this.pendingPrompt = null;
    this.selectionHint = null;
    return this;
  }

  queryCard(query) {
    this.assertOpen();
    return this.core.duelQuery(this.handle, { overlaySequence: 0, ...query });
  }

  isCardDeclarable(code, opcodes) {
    this.assertOpen();
    const data = this.options.cardReader(Number(code));
    return Number(data?.code ?? data?.id) === Number(code)
      && nativeCardMatchesAnnounceOpcode(data, opcodes, this.constants);
  }

  queryLocation(query) {
    this.assertOpen();
    return this.core.duelQueryLocation(this.handle, query);
  }

  queryCount(controller, location) {
    this.assertOpen();
    return this.core.duelQueryCount(this.handle, controller, location);
  }

  queryField() {
    this.assertOpen();
    return this.core.duelQueryField(this.handle);
  }

  close() {
    if (this.handle && !this.closed) this.core.destroyDuel(this.handle);
    this.handle = null;
    this.pendingPrompt = null;
    this.sanctuaryPlayer = null;
    this.selectionHint = null;
    this.graveTargets = [];
    this.removalProtection.reset();
    this.turnEffects.reset();
    this.summonAttempt = null;
    this.closed = true;
  }
}
