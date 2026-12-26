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
  const {confirmed,pending,decision} = record;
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
