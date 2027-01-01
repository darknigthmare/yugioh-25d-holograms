import { createCostReturnTracker } from './NativeCostReturns.js';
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
    case 503: return 'banish';
    case 526: return 'show';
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
    ? ['choice','tribute','discard','target','detach','banish','show'].includes(decision.action)
    : decision.action === action(kind);
}

export function matchesDecision(record, expected) {
  if (!expected || expected.confirmed !== record.confirmed || expected.pending !== record.pending) return false;
  if (!record.decision) return expected.decision.side === 'player'; // validated legacy save
  // V38 described a banishment or a card to show as a generic choice.
  return Object.entries(expected.decision).every(([key,value]) => record.decision[key] === value
    || (key==='action' && record.decision.action==='choice' && ['banish','show'].includes(value)));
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

const paymentStage = stage => stage === 'payment' || stage === 'paid';
const COST_REASON = 0x80, DISCARD_REASON = 0x4000;

// Only the core knows whether a move is a cost. Keep the active link across
// prompts (discard, tribute, targets) but close it at CHAINED, before any
// resolution moves. Never derive costs from the card or a selection hint.
export function createChainCheckpointTracker() {
  const observeReturn=createCostReturnTracker();
  let chain=0, activating=0, payments=0, removedCounters=false, own=false;
  return (message,types,offset,player) => {
    const {type,chain_size:link}=message;
    const returned=observeReturn(message,types);
    if (chain && returned) return {chain,link:returned.link,stage:'costReturn',offset};
    const point=chainTransition(message,types,chain,offset);
    if (point) chain=point.chain;
    if (type === types.CHAINING) {
      activating=Number.isInteger(link) && link>0 && link<=255 ? link : 0;
      payments=0;
      removedCounters=false;
      own=[0,1].includes(player) && message.triggering_controller===player;
    } else if (type === types.CHAINED) {
      const completed=link===activating && chain>0;
      activating=0;
      if (completed && payments) return {chain,link,stage:'paid',offset,payments};
      if (completed && removedCounters) return {chain,link,stage:'counterEnd',offset};
    } else if (type === types.CHAIN_SOLVING || type === types.CHAIN_END || type === types.NEW_TURN) {
      activating=0;
    } else if (chain && activating) {
      // REMOVE_COUNTER carries no reason. Mark each actual removal without
      // inferring a cost, persisting its amount or renumbering older saves
      // when a tribute or LP payment follows in the very same activation.
      if (type === types.REMOVE_COUNTER && Number.isInteger(message.count) && message.count>0) {
        removedCounters=true;
        return {chain,link:activating,stage:'counter',offset};
      }
      // A player can show a hand card before paying anything. Track the
      // checkpoint separately from payment numbers and private inspections.
      if (own && type===types.CONFIRM_CARDS && message.player===1-player && message.cards?.length
        && message.cards.every(c=>c.controller===player && c.location===2)) {
        return {chain,link:activating,stage:'shown',offset};
      }
      const cost = type === types.PAY_LPCOST && Number.isInteger(message.amount) && message.amount>0;
      const move = type === types.MOVE && Number.isInteger(message.reason) && (message.reason & COST_REASON);
      if (cost || move) {
        const point={chain,link:activating,stage:'payment',offset,payments:++payments};
        if (own && cost && message.player===player) point.cost='lp';
        if (own && move && message.from?.controller===player) {
          // A material can be redirected to banishment. Its origin still
          // identifies a detach, unlike rule cleanup after the host leaves.
          if (message.from.location===4 && Number.isInteger(message.from.overlay_sequence)
            && message.from.overlay_sequence>=0 && message.from.overlay_sequence<=0xffff) point.cost='detach';
          else if (message.from.location===2 && (message.reason & DISCARD_REASON)) point.cost='discard';
          // Some hand costs send to the GY without discarding. Use the
          // explicit plain cost reason, never a card code or a hand index.
          else if (message.reason===COST_REASON && message.from.location===2 && message.to?.location===16
            && message.to.overlay_sequence==null) point.cost='send';
          else if (message.to?.location===32 && message.to.overlay_sequence==null) point.cost='banish';
        }
        return point;
      }
    }
    return point;
  };
}

function validChainTransition(point) {
  if (!point || !Number.isSafeInteger(point.chain) || point.chain<1
    || !Number.isSafeInteger(point.offset) || point.offset<0 || !Number.isInteger(point.link)) return false;
  if (paymentStage(point.stage)) {
    const detailed=point.stage==='payment' && ['banish','discard','lp','detach','send'].includes(point.cost);
    return Object.keys(point).length===(detailed?6:5) && point.link>=1 && point.link<=255
      && Number.isSafeInteger(point.payments) && point.payments>=1;
  }
  if (Object.keys(point).length!==4) return false;
  if (point.stage==='end') return point.link===0;
  if (point.stage==='start') return point.link===1;
  return ['solving','resolved','negated','disabled','counter','counterEnd','shown','costReturn'].includes(point.stage) && point.link>=1 && point.link<=255;
}

export function sameChainTransition(a,b) {
  return !!a && !!b && a.chain===b.chain && a.link===b.link && a.stage===b.stage
    // A V38 payment omits the label. The trace and ordinal must still match.
    && a.offset===b.offset && a.payments===b.payments && (a.cost===undefined || a.cost===b.cost);
}
