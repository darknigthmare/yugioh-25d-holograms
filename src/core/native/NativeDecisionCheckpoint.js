import { nativeDecisionKind } from './NativeDuelDecisions.js';

// Older saves mark just the native kind, and only for the human selector.
const LEGACY = new Set(['SELECT_CARD','SELECT_TRIBUTE','SELECT_SUM','SELECT_PLACE',
  'SELECT_DISFIELD','SELECT_COUNTER','SORT_CARD','SORT_CHAIN','SELECT_CHAIN']);

// Only a short, fixed vocabulary may cross into the launcher. In particular,
// hints sometimes hold packed card identifiers and must not be persisted here.
function action(kind, hint) {
  if (kind === 'SELECT_TRIBUTE') return 'tribute';
  if (!['SELECT_CARD','SELECT_UNSELECT_CARD'].includes(kind)) return 'choice';
  switch (Number(hint)) {
    case 500: case 531: return 'tribute';
    case 501: return 'discard';
    case 519: return 'detach';
    case 549: case 551: return 'target';
    default: return 'choice';
  }
}

export function decisionCheckpoint(prompt, player, chain, resolving, hint, confirmed) {
  const kind = nativeDecisionKind(prompt);
  if (!kind || (kind === 'SELECT_CHAIN' && !prompt.selects?.length)) return null;
  const side = prompt.player === player ? 'player' : 'opponent';
  const link = resolving || (chain.chainStatus === 'building' ? chain.links.length : 0);
  // Automated priorities are already saved before either side responds. Only
  // save automated answers for real decisions within an active Chain.
  if (side === 'opponent' && (!confirmed || !link)) return null;
  const detail = side === 'player' && hint?.player === player ? action(kind,hint.id) : action(kind);
  return { [confirmed ? 'confirmed' : 'pending']:prompt.type,
    decision:{side,link,resolving:!!resolving,action:side === 'player' ? detail : 'choice'} };
}

export function validDecisionCheckpoint(record) {
  const {confirmed,pending,decision,transition} = record;
  if (transition !== undefined) return pending === undefined && confirmed === undefined && decision === undefined
    && record.priority === undefined && validChainTransition(transition);
  if (pending === undefined && confirmed === undefined) return decision === undefined;
  if (record.priority !== undefined || (pending !== undefined && confirmed !== undefined)) return false;
  const kind = nativeDecisionKind({type:confirmed === undefined ? pending : confirmed});
  if (!kind) return false;
  if (confirmed !== undefined && (!record.steps.length || record.steps.at(-1)?.[0] !== record.trace)) return false;
  if (decision === undefined) return pending === undefined && LEGACY.has(kind);
  if (!decision || Object.keys(decision).length !== 4
    || !Number.isInteger(decision.link) || decision.link < 0 || decision.link > 255
    || typeof decision.resolving !== 'boolean' || (decision.resolving && !decision.link)) return false;
  if (decision.side === 'opponent') {
    return confirmed !== undefined && decision.link > 0 && decision.action === 'choice';
  }
  if (decision.side !== 'player') return false;
  return ['SELECT_CARD','SELECT_UNSELECT_CARD'].includes(kind)
    ? ['choice','tribute','discard','target','detach'].includes(decision.action)
    : decision.action === action(kind);
}

export function matchesDecision(record, expected) {
  if (!expected || expected.confirmed !== record.confirmed || expected.pending !== record.pending) return false;
  if (!record.decision) return expected.decision.side === 'player'; // validated legacy save
  return Object.entries(expected.decision).every(([key,value]) => record.decision[key] === value);
}

// An authoritative batch may contain several automatic resolutions with no
// new decision, including the end of one Chain and the start of the next.
// Keep the public location in the message stream, never the events themselves.
export function chainTransition(message, types, chain, offset) {
  const {type, chain_size:link} = message;
  if (type === types.CHAINING && link === 1) return {chain:chain+1,link,stage:'start',offset};
  if (!chain) return null;
  if (type === types.CHAIN_END) return {chain,link:0,stage:'end',offset};
  if (!Number.isInteger(link) || link<1 || link>255) return null;
  if (type === types.CHAIN_SOLVING) return {chain,link,stage:'solving',offset};
  if (type === types.CHAIN_SOLVED) return {chain,link,stage:'resolved',offset};
  if (type === types.CHAIN_NEGATED) return {chain,link,stage:'negated',offset};
  if (type === types.CHAIN_DISABLED) return {chain,link,stage:'disabled',offset};
  return null;
}

function validChainTransition(point) {
  if (!point || Object.keys(point).length!==4 || !Number.isSafeInteger(point.chain) || point.chain<1
    || !Number.isSafeInteger(point.offset) || point.offset<0 || !Number.isInteger(point.link)) return false;
  if (point.stage==='end') return point.link===0;
  if (point.stage==='start') return point.link===1;
  return ['solving','resolved','negated','disabled'].includes(point.stage) && point.link>=1 && point.link<=255;
}

export function sameChainTransition(a,b) {
  return !!a && !!b && a.chain===b.chain && a.link===b.link && a.stage===b.stage && a.offset===b.offset;
}
