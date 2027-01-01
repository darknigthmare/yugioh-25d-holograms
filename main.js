import { setupArenaBenchmark } from './src/ui/ArenaBenchmark.js';
import { tokenDisplayName } from './src/ui/TokenNames.js';
import { bindDeckExchange } from './src/ui/DeckExchange.js';
import { duelPhaseActions, requestDuelPhase } from './src/ui/DuelPhaseActions.js';
import { DuelGame } from './src/game.js';
import { NATIVE_CARDS } from './src/core/native/NativeCardRegistry.js';
import { verifiedPlayableCard, verifiedSearchResults } from './src/core/native/VerifiedCards.js';
import { loadNativeCardResources } from './src/core/native/NativeCardData.js';
import { createTcgFormatPolicy } from './src/core/tcg/TcgCardLegality.js';
import { MatchController } from './src/ui/MatchController.js';
import { resumeMatchLabel, resumeCheckpointLabel, encodeDuelSave, readDuelSave, resolveDuelSave, partialSelection, restoredSelection, replayHistory } from './src/ui/DuelResume.js';
import './src/ui/DuelResume.css';
import { renderSideTools } from './src/ui/MatchSideDeck.js';
import { TCGMatchClock } from './src/ui/TCGMatchClock.js';
import { DuelViewController } from './src/ui/DuelViewController.js';
import {
  publicCardAttachments, publicAttachmentDetails, publicAttachmentSummary,
  isPublicBoardCard, findPublicBoardCard, syncPublicCardBadges
} from './src/ui/PublicCardAttachments.js';
import { PrivateCardInspection } from './src/ui/PrivateCardInspection.js';
import './src/ui/BeaconStory.css';
import './src/ui/StarCity.css';
import './src/ui/CampaignCinema.css';
import './src/ui/CampaignCycle.css';
import './src/ui/StarStreetControls.css';
import './src/ui/StarCityProfile.css';
import './src/ui/StarStation.css';
import './src/ui/StarShop.css';
import './src/ui/StarLocator.css';
import './src/ui/StarMuseumVisit.css';
import './src/ui/StarOceanVisit.css';
import './src/ui/StarWorkbench.css';
import './src/ui/StarChainTable.css';
import './src/ui/StarCollectionDesk.css';
import './src/ui/BayTicket.css';
import './src/ui/StarRivals.css';
import './src/ui/StarStreetBattle.css';
import './src/ui/StarHarbour.css';
import './src/ui/StarValley.css';
import { showVenue,clearVenue,scoreStrike } from './src/ui/CampaignTable.js';
import { enterCampaignBoard } from './src/ui/CampaignCamera.js';
import { arenaView } from './src/ui/ArenaView.js';
import './src/ui/ArenaView.css';
import './src/ui/CampaignTable.css';
import './src/ui/CampaignEncounter.css';
import './src/ui/CampaignHub.css';
import './src/ui/BoardOverview.css';
import { revealOverview } from './src/ui/BoardSelectionGuide.js';
import { SoloCampaignController } from './src/ui/SoloCampaignController.js';
import { playableMission as getMission, playableDecks as buildMissionDecks, cityEntry, allVenues, CIRCUIT_KEY,
  readStoredCircuit, circuitFits, encodeCircuit, circuitRevision, canPlay, settle, rounds, techniques, hasFinish, badges,
  changePassage,passagePhase } from './src/content/StarCircuit.js';
import { kingdomRecord } from './src/content/DuelistKingdom.js';
import { locatorRecord } from './src/content/StarLocator.js';
import { seriesProgress } from './src/content/StraitFinals.js';
import { createCampaignDuelTracker } from './src/content/CampaignDuelTracker.js';
import { markConstruction,constructionTrial } from './src/content/StarConstruction.js';
import { chooseAIChainResponse, chooseAIResponseTarget } from './src/content/AIResponsePolicy.js';
import { isHandPlacementDestinationLegal } from './src/ui/HandPlacement.js';
import { isFieldSpellCard } from './src/core/FieldSpellRules.js';
import { isSpellCardActivationPermitted } from './src/core/FieldRuleRuntime.js';
import { normalizeStrictCardId } from './src/core/StrictCardRegistry.js';
import { getDeckCopyIdentity } from './src/core/CardNameRules.js';
import { canAddDeckBuilderCard, getDeckBuilderCopyLimit, validateCustomDeck } from './src/ui/DeckBuilderRules.js';
import {
  initBoardTilt,
  createCardDOM,
  createMonsterHologramDOM,
  updateHologramStats,
  spawnHologram,
  animateAttack,
  createExplosion,
  getLocalCoords,
  findMonsterZoneElement,
  cancelBoardAnimations,
  triggerRaigekiCinematic,
  triggerMirrorForceCinematic,
  triggerRebornCinematic
} from './src/board.js';
import {
  playClick,
  playDrawCard,
  playSummon,
  playAttack,
  playExplosion,
  playLpLoss,
  playDuelCue,
  playActivation,
  getAudioMix,
  setAudioMix,
  startHologramHum,
  stopHologramHum,
  toggleMute,
  startBGM,
  stopBGM,
  setBGMStyle
} from './src/audio.js';
import { searchCards } from './src/api.js';
import {
  STARTER_CARDS,
  EXTRA_DECK_CARDS,
  getCardCroppedImageUrl,
  getInspectionImageUrl,
  getCardImageUrl
} from './src/cards.js';
import { escapeHtml, safeCardBackUrl } from './src/security.js';
import { BROWSE_PILE, nativePileActions } from './src/ui/NativePileActions.js';
import { createCardPrint } from './src/ui/CardPrint.js';
import { animateBoardActivation, publicActivation } from './src/ui/SpellTrapEffects.js';
import { bindAttackDrag, markAttackSources, monsterSlot } from './src/ui/BoardAttackDrag.js';
import { bindBattleTargeting } from './src/ui/BattleTargeting.js';
import { bindHandDrag } from './src/ui/BoardHandDrag.js';
import { handLimitExcess, requestHandLimitDiscard } from './src/ui/BoardHandLimit.js';
import { publicSummonSound } from './src/ui/SummonSounds.js';
import { PublicCardConfirmation } from './src/ui/PublicCardConfirmation.js';
import { createBoardAnnouncement, isBoardAnnouncement } from './src/ui/BoardAnnouncement.js';
import { boardSequenceRequest, createSequenceEditor } from './src/ui/BoardSequenceEditor.js';
import { DuelBoardDecisionController, isBoardDecisionSelectionValid, orderBoardOptions } from './src/ui/DuelBoardDecisionController.js';
import { nativeBoardReference } from './src/ui/NativeDuelBoardInteractionModel.js';
import { getDuelistAvatar, DEFAULT_DUELIST_AVATAR_ID } from './src/content/DuelistAvatarCatalog.js';
import {
  validateDuelistAvatarProfile, collectDuelistAvatarUnlocks,
  getDuelistAvatarUnlockState, selectDuelistAvatar, mergeDuelistAvatarProfiles
} from './src/content/DuelistAvatarProgress.js';
import { DuelistAvatarPicker } from './src/ui/DuelistAvatarPicker.js';
import './src/ui/TokenModelAtlas.css';
import { BoardDuelEvents, renderChainRows } from './src/ui/BoardDuelEvents.js';
import './src/ui/BoardDuelEvents.css';
import { builderMatches, cardIdentity, cardReference, loadJapaneseNames } from './src/ui/CardIdentity.js';
import { deckArtwork, refreshArtwork } from './src/ui/ArtworkStorage.js';
import progress from './src/ui/DuelProgressSnapshot.json';
import { DuelHUD, connectDuelMix, renderDuelCoverage } from './src/ui/DuelHUD.js';
import './src/ui/DuelHUD.css';
import './src/ui/CampaignScore.css';
import './src/ui/DuelLifeDisplay.css';
import {applyLifeDisplay,fitLifeDisplayNumber} from './src/ui/DuelLifeDisplay.js';
import {initDuelPresentationSettings} from './src/ui/DuelPresentationSettings.js';
import './src/ui/DuelGazer.css';
import './src/ui/SoulCardVisit.css';
import './src/ui/BattleCityVisit.css';
import './src/ui/NativeTagVisit.css';
import './src/ui/NativeRidingDuel.css';
import './src/ui/CampaignBoardReal.css';

let game = null;
let matchController = null;
let duelViewController = null;
let duelistAvatarProfile = null;
let duelistAvatarPicker = null;
let duelistAvatarStorageBlocked = false;
let duelistAvatarSelectionRevision = 0;
let duelistAvatarImportGeneration = 0;
let duelistAvatarReturnDialog = null;
let currentOpponentAvatarId = 'kaiba';
const privateCardInspection = new PrivateCardInspection({
  documentRef: document,
  cardDetails: (card, gameState) => gameState?.resources
    ? nativeCatalogueToolkit?.createNativeCardPresentationTemplate(gameState.resources, card.id) : null,
  imageUrl: card => getInspectionImageUrl(card.id)
});
const publicCardConfirmation = new PublicCardConfirmation({
  documentRef: document,
  cardDetails: (card, gameState) => gameState?.resources
    ? nativeCatalogueToolkit?.createNativeCardPresentationTemplate(gameState.resources, card.id) : null,
  imageUrl: card => getInspectionImageUrl(card.id)
});
let pendingMatchLaunch = null;
let lastMatchSave = null;
let staleSideDeck = false;
let duelLaunchGeneration = 0;
let matchClock = null;
let matchClockInterval = null;
let sideDeckDraft = null;
let selectedSideDeckCard = null;
let selectedAttackerIndex = null;
let selectedHandUid = null;
let pendingAction = null;
let previousPendulumAvailable = false;
let duelStartedAt = 0;
let activeDuelInProgress = false;
let lastDuelResult = null;
let activeCampaignMissionId = null;
let campaignTracker = null;
let campaignResultId = null;
let campaignPreviousPreferences = null;
let cityTicket = null;
let clubMatch = null;
const recordedFinishedGames = new WeakSet();
const lpAnimationFrames = new Map();
const uiAnimationTimeouts = new Set();
let lpAnnouncementTimeout = null;
const MAX_LOG_ENTRIES = 180;

const STORAGE_KEYS = Object.freeze({
  muted: 'ygo_muted',
  audioMix: 'ygo_audio_mix_v1',
  voiceCommentary: 'ygo_voice_commentary',
  gameMode: 'ygo_game_mode',
  difficulty: 'ygo_ai_difficulty',
  duelSeries: 'ygo_duel_series',
  matchTimeLimit: 'ygo_match_time_limit',
  customDeck: 'ygo_custom_deck',
  statistics: 'ygo_duel_statistics',
  duelistAvatar: 'ygo_duelist_avatar_v1',
  activeMatch: 'ygo_active_match_v1',
  activeDuel: 'ygo_active_duel_v1',
  realBaseEnvironment: 'ygo_real_base_environment'
});

function readStoredValue(key, fallback = null) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : value;
  } catch {
    return fallback;
  }
}

function writeStoredValue(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function removeStoredValue(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function readStoredJson(key, fallback) {
  try {
    const value = JSON.parse(readStoredValue(key, 'null'));
    return value && typeof value === 'object' ? value : fallback;
  } catch {
    return fallback;
  }
}

function getMotionDuration(duration) {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : duration;
}

function scheduleUiAnimation(callback, duration) {
  const timeoutId = window.setTimeout(() => {
    uiAnimationTimeouts.delete(timeoutId);
    callback();
  }, getMotionDuration(duration));
  uiAnimationTimeouts.add(timeoutId);
  return timeoutId;
}

function cancelUiAnimations() {
  duelHUD.stopEffects();
  uiAnimationTimeouts.forEach(timeoutId => window.clearTimeout(timeoutId));
  uiAnimationTimeouts.clear();
  if (lpAnnouncementTimeout !== null) {
    window.clearTimeout(lpAnnouncementTimeout);
    lpAnnouncementTimeout = null;
  }
  document.querySelectorAll(
    '.chain-notification, .lp-loss-indicator:not(.hidden)'
  ).forEach(element => {
    if (element.classList.contains('lp-loss-indicator')) element.classList.add('hidden');
    else element.remove();
  });
  document.querySelectorAll('.combat-lunge, .combat-recoil, .shake-screen, .glitch-text')
    .forEach(element => element.classList.remove(
      'combat-lunge',
      'combat-recoil',
      'shake-screen',
      'glitch-text'
    ));
}

function announceStatus(message) {
  const announcer = document.getElementById('sr-announcer');
  if (!announcer) return;
  announcer.textContent = '';
  window.setTimeout(() => {
    announcer.textContent = message;
  }, 20);
}

const cancelArenaBenchmark = setupArenaBenchmark(document.getElementById('arena-performance'), writeStoredValue);
let activeDialog = null;
let dialogNavigationRevision = 0;
let dialogReturnFocus = null;
const focusableSelector = [
  'button:not([disabled])',
  '[href]',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'summary',
  '[tabindex]:not([tabindex="-1"])'
].join(',');

function getDialogFocusableElements(dialog) {
  return [...dialog.querySelectorAll(focusableSelector)].filter(element => {
    if (element.tabIndex < 0 || element.matches(':disabled')
      || element.closest('.hidden, [hidden], [inert]')
      || element.getClientRects().length === 0
      || element.checkVisibility?.({ visibilityProperty: true }) === false) return false;
    // Chromium can retain layout rectangles for controls inside closed details.
    // Only its first summary and that summary's children remain reachable.
    for (let ancestor = element.parentElement; ancestor && ancestor !== dialog; ancestor = ancestor.parentElement) {
      if (ancestor.tagName !== 'DETAILS' || ancestor.open) continue;
      const summary = ancestor.querySelector(':scope > summary');
      if (!summary?.contains(element)) return false;
    }
    return true;
  });
}

function openDialog(dialog, preferredFocus = null) {
  if (!dialog) return;
  stadium.close();
  duelHUD.closeRecap?.();
  if (activeDialog !== dialog) {
    cancelArenaBenchmark();
    dialogNavigationRevision += 1;
  }

  if (activeDialog && activeDialog !== dialog) {
    activeDialog.classList.add('hidden');
  }

  dialogReturnFocus = document.activeElement instanceof HTMLElement
    ? document.activeElement
    : null;
  dialog.classList.remove('hidden');
  // Playing a card stays next to the field, with no scrim over the duel.
  const boardAction = dialog.id === 'action-modal';
  document.body.classList.toggle('modal-open', !boardAction);
  document.body.classList.toggle('board-action-active', boardAction);
  const appContainer = document.querySelector('.app-container');
  if (!boardAction && appContainer && !appContainer.contains(dialog)) appContainer.setAttribute('inert', '');
  else appContainer?.removeAttribute('inert');
  activeDialog = dialog;

  requestAnimationFrame(() => {
    const target = preferredFocus
      || dialog.querySelector('[autofocus]')
      || getDialogFocusableElements(dialog)[0]
      || dialog.querySelector('.modal-content')
      || dialog;
    target?.focus({ preventScroll: true });
    if (['start-modal', 'campaign-modal'].includes(dialog.id)) {
      dialog.querySelector('.modal-content')?.scrollTo(0, 0);
    }
  });
}

function closeDialog(dialog, { restoreFocus = true } = {}) {
  if (dialog === startModal) cancelArenaBenchmark();
  if (!dialog) return;
  dialog.classList.add('hidden');

  if (activeDialog === dialog) {
    dialogNavigationRevision += 1;
    activeDialog = null;
    document.body.classList.remove('modal-open');
    document.body.classList.remove('board-action-active');
    document.querySelector('.app-container')?.removeAttribute('inert');
    if (restoreFocus && dialogReturnFocus?.isConnected) {
      dialogReturnFocus.focus();
    }
    dialogReturnFocus = null;
  }
}

function dismissActiveDialog() {
  if (!activeDialog || activeDialog.dataset.dismissible !== 'true') return;

  if (activeDialog.id === 'artwork-modal') {
    artworkLibrary?.dismiss();
    return;
  }
  if (activeDialog.id === 'sealed-modal') {
    sealedRoom?.dismiss();
    return;
  }
  if (activeDialog.id === 'monster-gallery-modal') {
    closeMonsterGallery();
    return;
  }
  if (activeDialog.id === 'sigil-modal') {
    closeSigilGallery();
    return;
  }

  if (activeDialog.id === 'campaign-modal') {
    closeDialog(activeDialog, { restoreFocus: false });
    openDialog(startModal, document.getElementById('btn-open-campaign'));
    return;
  }

  if (activeDialog.id === 'duelist-avatar-modal') {
    duelistAvatarPicker?.close();
    return;
  }

  if (activeDialog.id === 'field-atlas-modal') {
    closeFieldAtlas();
    return;
  }

  if (activeDialog.id === 'token-atlas-modal') {
    tokenModelAtlas?.close();
    return;
  }

  if (activeDialog.id === 'decision-modal') {
    finishDecision(null);
    return;
  }
  if (activeDialog.id === 'action-modal') {
    pendingAction = null;
  }
  closeDialog(activeDialog);
}

document.addEventListener('keydown', event => {
  if (!activeDialog || activeDialog.classList.contains('hidden')) return;

  if (event.key === 'Escape' && activeDialog.dataset.dismissible === 'true') {
    event.preventDefault();
    dismissActiveDialog();
    return;
  }

  if (event.key !== 'Tab' || activeDialog.id === 'action-modal') return;
  const focusable = getDialogFocusableElements(activeDialog);
  if (focusable.length === 0) {
    event.preventDefault();
    activeDialog.focus();
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

// Initialize board tilt
initBoardTilt('#parallax-container', '#duel-board');

const sizeSwitch=document.getElementById('btn-field-size');
const mobileHelp=document.getElementById('mobile-board-help');
let enlarged=readStoredValue('ygo_board_detail')==='large';
sizeSwitch.addEventListener('click',()=>{
  enlarged=!enlarged;
  writeStoredValue('ygo_board_detail',enlarged?'large':'all');
  updateResponsiveBoardScale();
  boardDecision.refresh();
  if(enlarged){
    requestAnimationFrame(()=>{
      const field=document.getElementById('parallax-container');
      if(!field.classList.contains('board-pan-mode')||field.classList.contains('board-overview'))return;
      const zone=field.querySelector('.board-decision-selected,.can-target')||
        field.querySelector('.board-decision-target,.active-zone')||field.querySelector('.player-m-zone[data-index="2"]');
      const frame=field.getBoundingClientRect(),at=zone.getBoundingClientRect();
      field.scrollBy({top:(at.top+at.bottom-frame.top-frame.bottom)/2,left:(at.left+at.right-frame.left-frame.right)/2});
    });
  }
  announceStatus(enlarged?'Plateau agrandi. Faites glisser pour vous déplacer.':'Vue d’ensemble des deux camps.');
});

function updateResponsiveBoardScale() {
  const field = document.getElementById('parallax-container');
  const boardWrapper = document.querySelector('.duel-board-shadow-box');
  if (!field || !boardWrapper) return;
  const compact=field.dataset.duelView==='compact';
  const mobile=window.innerWidth<=600;
  const shortTable=!mobile&&window.innerWidth<=1050&&window.innerHeight<=600&&!!field.dataset.campaignSite;
  const together=compact&&(mobile?!enlarged:shortTable);
  const wasOverview=field.classList.contains('board-overview');
  field.classList.toggle('board-overview',together);
  const sizeLabel=enlarged?'Vue entière':'Agrandir';
  if(sizeSwitch.textContent!==sizeLabel)sizeSwitch.textContent=sizeLabel;
  sizeSwitch.setAttribute('aria-pressed',String(enlarged));
  sizeSwitch.setAttribute('aria-label',enlarged?'Vue entière du plateau':'Agrandir le plateau');
  const help=together?'Les deux camps sont visibles. Agrandir permet de voir les cartes de près.':
    'Faites glisser le plateau pour atteindre les autres zones.';
  if(mobileHelp.textContent!==help)mobileHelp.textContent=help;
  if(together||wasOverview){field.scrollLeft=0;field.scrollTop=0;}
  if(together)requestAnimationFrame(()=>{
    const tray=document.querySelector('.board-selection-guide .board-xyz-stack');
    revealOverview(field,document.getElementById('board-decision-prompt'),tray?.offsetHeight||0);
  });

  // Vue Réelle projects this exact board with the shared Three/CSS3D camera.
  // A second mobile-pan or wrapper transform would desynchronise its hitboxes.
  if (field.classList.contains('real-duel-view-active')) {
    field.classList.remove('board-pan-mode');
    boardWrapper.style.removeProperty('--responsive-board-scale');
    return;
  }

  if (mobile || together) {
    field.classList.add('board-pan-mode');
    boardWrapper.style.removeProperty('--responsive-board-scale');
  } else {
    field.classList.remove('board-pan-mode');
    // Fit the projected perimeter, including side piles and the maximum
    // parallax tilt. The central strip expands in the arena presentation.
    const arena = field.dataset.duelView === 'arena';
    const scale = Math.min(1, (field.clientWidth - 28) / (arena ? 1160 : 1110),
      (field.clientHeight - 24) / (arena ? 850 : 700));
    boardWrapper.style.setProperty('--responsive-board-scale', String(Math.max(0.1, scale)));
  }
}

function positionMobileBoardForPlayer() {
  if (window.innerWidth > 600) return;
  const field = document.getElementById('parallax-container');
  if (!field || field.classList.contains('real-duel-view-active')) return;
  requestAnimationFrame(() => {
    // A view change or resize can occur after this pan was scheduled.
    if (window.innerWidth > 600 || field.classList.contains('real-duel-view-active') ||
      field.classList.contains('board-overview')) return;
    field.scrollLeft = Math.max(0, (field.scrollWidth - field.clientWidth) / 2);
    field.scrollTop = Math.max(0, field.scrollHeight - field.clientHeight);
  });
}

window.addEventListener('resize', updateResponsiveBoardScale, { passive: true });
requestAnimationFrame(updateResponsiveBoardScale);

// Setup Mute Toggle
const muteBtn = document.getElementById('btn-mute');
let uiMuted = readStoredValue(STORAGE_KEYS.muted) === 'true';
let voiceCommentaryPreferred = readStoredValue(STORAGE_KEYS.voiceCommentary, 'true') !== 'false';
let realBaseEnvironmentId = readStoredValue(STORAGE_KEYS.realBaseEnvironment) === 'cave'
  ? 'cave'
  : 'clearing';
let speechAnnouncerEnabled = voiceCommentaryPreferred && !uiMuted;
if (uiMuted) {
  toggleMute();
}

const duelHUD = new DuelHUD(document);
const stadium=arenaView(document,card=>playAttack(-.38,.38,duelViewController?.attackProfile?.(card)?.id));
duelHUD.recap.available=stadium.available;
duelHUD.recap.openCombat=stadium.review;
const mix = connectDuelMix(document, {
  saved: readStoredJson(STORAGE_KEYS.audioMix, {}),
  save: value => writeStoredValue(STORAGE_KEYS.audioMix, JSON.stringify(value)),
  getAudioMix, setAudioMix
});

function updateMuteControl() {
  mix.setMuted(uiMuted);
  muteBtn.textContent = `SON : ${uiMuted ? 'OFF' : 'ON'}`;
  muteBtn.setAttribute('aria-pressed', uiMuted ? 'true' : 'false');
  muteBtn.classList.toggle('btn-magenta', !uiMuted);
}

updateMuteControl();
muteBtn.addEventListener('click', () => {
  uiMuted = toggleMute();
  if (!uiMuted && !activeDuelInProgress) stopBGM();
  writeStoredValue(STORAGE_KEYS.muted, String(uiMuted));
  speechAnnouncerEnabled = voiceCommentaryPreferred && !uiMuted;
  if (uiMuted && window.speechSynthesis !== undefined) {
    window.speechSynthesis.cancel();
  }
  updateMuteControl();
  updateCommentaryControl();
  announceStatus(uiMuted ? 'Son désactivé' : 'Son activé');
});

// Setup Start game trigger (safeguard for Web Audio)
const startModal = document.getElementById('start-modal');
startModal.addEventListener('click',event=>{
  const id=event.target.closest('button[data-home]')?.dataset.home;
  if(!id)return;
  const target=document.getElementById(id);
  if(!target||!startModal.contains(target))return;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'start'});
});
const sealedDialog = document.getElementById('sealed-modal');
const sealedTrigger = document.getElementById('btn-open-sealed');
let sealedRoom = null;
let wearFinish = null;
async function loadWornFinishes() {
  const { restoreFinishes, wearFinish: wear } = await import('./src/sealed/WornFinish.js');
  if (!sealedRoom) restoreFinishes(readStoredValue('ygo_sealed_collection_v1'));
  wearFinish = wear;
}
if (readStoredValue('ygo_sealed_collection_v1')) loadWornFinishes().catch(() => {});
// The venue owns the return focus. Opening a catalogue from town keeps
// the same tournament, position and camera without running a second loop.
let cityVisit;
function resumeCityVisit(dialog){
  if(cityVisit?.dialog!==dialog || activeDialog!==dialog)return false;
  const {session,trigger}=cityVisit;
  cityVisit.returned=true;
  cityVisit=null;
  openDialog(cityModal,trigger);
  session.resume();
  return true;
}
sealedTrigger.addEventListener('click', () => showSealed());
async function showSealed(source=startModal,product=null) {
  const revision = dialogNavigationRevision;
  sealedTrigger.disabled = true;
  try {
    const [{ SealedRoom }] = await Promise.all([import('./src/sealed/SealedRoom.js'), loadWornFinishes()]);
    if (activeDialog !== source || revision !== dialogNavigationRevision) return;
    sealedRoom ??= new SealedRoom(sealedDialog, {
      read: readStoredValue, write: writeStoredValue,
      muted: () => uiMuted, toggle: () => muteBtn.click(),
      hasDeck: () => customDeckMainIds.length + customDeckExtraIds.length + customDeckSideIds.length > 0,
      importDeck: importSealedDeck, addCard: addSealedCard,
      refreshDeck: () => { if (currentSelectedDeckId === 'custom') updateDeckBuilderList(); },
      close(imported) {
        if(resumeCityVisit(sealedDialog))return;
        const target = imported ? document.querySelector('[data-deck-id="custom"]') : sealedTrigger;
        openDialog(startModal, target);
        requestAnimationFrame(() => target.scrollIntoView({block:'center'}));
      }
    });
    if(product){
      const { getSealedProduct }=await import('./src/sealed/Products.js');
      if(activeDialog!==source||revision!==dialogNavigationRevision)return;
      sealedRoom.product=getSealedProduct(product)??sealedRoom.product;
      sealedRoom.kind=sealedRoom.product.kind;
    }
    sealedRoom.open();
    openDialog(sealedDialog, document.getElementById('se-open'));
  } catch {
    sealedTrigger.previousElementSibling.querySelector('p').textContent = 'Chargement interrompu. Réessayez pour accéder à la collection.';
  } finally { sealedTrigger.disabled = false; }
}
const artworkDialog = document.getElementById('artwork-modal');
const artworkTrigger = document.getElementById('btn-open-artwork');
const artworkStatus = document.getElementById('artwork-status');
let artworkLibrary;
function artworkCount(personal) {
  const [, , supplied, total] = progress.metrics.find(([key]) => key === 'art');
  artworkStatus.textContent = (supplied + personal).toLocaleString('fr-FR') + ' images disponibles sur '
    + total.toLocaleString('fr-FR') + ' cartes. Recherche par titre français, anglais ou japonais, numéro et édition.';
}
artworkCount(0);
const artworkReady = refreshArtwork().then(count => {
  artworkCount(count);
  if (count && currentSelectedDeckId === 'custom') initDeckBuilderUI();
  return true;
}, () => false);
const deckArtButton = document.getElementById('builder-images');
artworkTrigger.addEventListener('click', () => showArtwork(artworkTrigger));
deckArtButton.addEventListener('click', () => showArtwork(deckArtButton));
async function showArtwork(trigger,source=startModal) {
  if (artworkTrigger.disabled) return;
  const fromDeck = trigger === deckArtButton;
  const revision = dialogNavigationRevision;
  artworkTrigger.disabled = deckArtButton.disabled = true;
  try {
    const [{ openLibrary }, resources, storageReady] = await Promise.all([
      import('./src/ui/ArtworkLibrary.js'), ensureNativeCatalogue(), artworkReady
    ]);
    if (activeDialog !== source || revision !== dialogNavigationRevision) return;
    artworkLibrary = openLibrary(artworkDialog, resources, nativeCatalogueToolkit, {
      addCard:addSealedCard, storageReady, updateCount:artworkCount, fromDeck,
      deck:() => [...customDeckMainIds,...customDeckExtraIds,...customDeckSideIds],
      close:() => {
        artworkLibrary = null;
        if (currentSelectedDeckId === 'custom') initDeckBuilderUI();
        if(resumeCityVisit(artworkDialog))return;
        openDialog(startModal,trigger);
        requestAnimationFrame(() => trigger.scrollIntoView({block:'center'}));
      }
    });
    openDialog(artworkDialog,artworkDialog.querySelector('#al-search'));
  } catch {
    artworkStatus.textContent = 'Bibliothèque indisponible. Réessayez après le chargement du catalogue.';
  } finally { artworkTrigger.disabled = deckArtButton.disabled = false; }
}

const galleryDialog = document.getElementById('monster-gallery-modal');
const galleryTrigger = document.getElementById('btn-open-gallery');
let gallery = null;
function closeMonsterGallery() {
  gallery?.close();
  if(resumeCityVisit(galleryDialog))return;
  openDialog(startModal, galleryTrigger);
  requestAnimationFrame(() => galleryTrigger.scrollIntoView({block: 'center'}));
}
galleryTrigger.addEventListener('click', () => showMonsterGallery());
async function showMonsterGallery(source=startModal) {
  const revision = dialogNavigationRevision;
  galleryTrigger.disabled = true;
  try {
    const [{ MonsterGallery, galleryCatalogue }, resources] = await Promise.all([
      import('./src/ui/MonsterGallery.js'), ensureNativeCatalogue()
    ]);
    if (activeDialog !== source || revision !== dialogNavigationRevision) return;
    gallery ??= new MonsterGallery(galleryDialog, galleryCatalogue(resources, nativeCatalogueToolkit), {
      close: closeMonsterGallery, addCard: addSealedCard,
      muted: () => uiMuted, toggle: () => muteBtn.click(),
      attack: motif => playAttack(-.35, .35, motif), summon: motif => playSummon(0, motif.replace(/-summon$/, ''))
    });
    gallery.open();
    openDialog(galleryDialog, galleryDialog.querySelector('#mg-close'));
  } catch {
    gallery?.close();
    gallery = null;
    galleryTrigger.previousElementSibling.querySelector('p').textContent = 'Galerie indisponible. Réessayez pour charger le catalogue.';
  } finally { galleryTrigger.disabled = false; }
}
const sigilDialog = document.getElementById('sigil-modal');
const sigilTrigger = document.getElementById('btn-open-sigils');
let sigilGallery;
function closeSigilGallery() {
  sigilGallery?.close();
  if(resumeCityVisit(sigilDialog))return;
  openDialog(startModal, sigilTrigger);
  requestAnimationFrame(() => sigilTrigger.scrollIntoView({block: 'center'}));
}
sigilTrigger.addEventListener('click', () => showSigilGallery());
async function showSigilGallery(source=startModal) {
  const revision = dialogNavigationRevision;
  sigilTrigger.disabled = true;
  try {
    const [{ SigilGallery, sigilCatalogue }, resources] = await Promise.all([
      import('./src/ui/SigilGallery.js'), ensureNativeCatalogue()
    ]);
    if (activeDialog !== source || revision !== dialogNavigationRevision) return;
    sigilGallery ??= new SigilGallery(sigilDialog, sigilCatalogue(resources, nativeCatalogueToolkit), {
      close: closeSigilGallery, addCard: addSealedCard, sound: playActivation,
      muted: () => uiMuted, toggle: () => muteBtn.click()
    });
    sigilGallery.open();
    openDialog(sigilDialog, sigilDialog.querySelector('#sg-close'));
  } catch {
    sigilGallery = null;
    sigilTrigger.previousElementSibling.querySelector('p').textContent = 'Chargement interrompu. Réessayez pour afficher les cartes.';
  } finally { sigilTrigger.disabled = false; }
}
const fieldAtlasDialog = document.getElementById('field-atlas-modal');
let fieldAtlas = null;
let fieldAtlasLoader = null;
function closeFieldAtlas() {
  fieldAtlas?.close();
  if(resumeCityVisit(fieldAtlasDialog))return;
  closeDialog(fieldAtlasDialog, { restoreFocus: false });
  openDialog(startModal, document.getElementById('btn-open-field-atlas'));
}
document.getElementById('btn-close-field-atlas').addEventListener('click', closeFieldAtlas);
document.getElementById('btn-open-field-atlas').addEventListener('click', showFieldAtlas);
async function showFieldAtlas(){
  openDialog(fieldAtlasDialog, document.getElementById('field-atlas-search'));
  try {
    fieldAtlasLoader ||= import('./src/ui/FieldSpellAtlas.js');
    const [{ FieldSpellAtlas }] = await Promise.all([fieldAtlasLoader, loadJapaneseNames(), artworkReady]);
    if (activeDialog !== fieldAtlasDialog) return;
    fieldAtlas ||= new FieldSpellAtlas(fieldAtlasDialog, {
      loadCatalogue: async () => ({ resources: await ensureNativeCatalogue(), toolkit: nativeCatalogueToolkit }),
      isFreeMode: () => selectedGameMode === 'native',
      updateArtworkCount: artworkCount, addCard: addFieldCard, sound: () => playActivation('field', -.65)
    });
    fieldAtlas.open();
  } catch {
    fieldAtlasLoader = null;
    document.getElementById('field-atlas-summary').textContent = 'Le catalogue n’a pas pu se charger. Réessayez en le rouvrant.';
  }
}
let tokenModelAtlas = null;
let tokenModelAtlasLoader = null;
let tokenModelAtlasRequest = 0;
const tokenModelAtlasButtonRequests = new WeakMap();
let tokenModelAtlasReturnDialog = null;
let tokenModelAtlasReturnButton = null;
async function openTokenModelAtlas(button) {
  const sourceDialog = activeDialog;
  if (!sourceDialog || !['start-modal', 'settings-modal', 'city-modal'].includes(sourceDialog.id)) return;
  const sourceNavigationRevision = dialogNavigationRevision;
  const request = ++tokenModelAtlasRequest;
  tokenModelAtlasButtonRequests.set(button, request);
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  try {
    tokenModelAtlasLoader ||= import('./src/ui/TokenModelAtlas.js');
    const [{ TokenModelAtlas }] = await Promise.all([tokenModelAtlasLoader, loadJapaneseNames()]);
    if (request !== tokenModelAtlasRequest || activeDialog !== sourceDialog
      || dialogNavigationRevision !== sourceNavigationRevision) return;
    tokenModelAtlas ||= new TokenModelAtlas({
      loadCatalogue: async () => ({ resources: await ensureNativeCatalogue(), toolkit: nativeCatalogueToolkit }),
      dialogElement: document.getElementById('token-atlas-modal'),
      audio: {
        muted: () => uiMuted, toggle: () => muteBtn.click(),
        attack: motif => playAttack(-.35, .35, motif), summon: () => playSummon(0, 'special')
      },
      openDialog,
      closeDialog: dialog => {
        const returnDialog = tokenModelAtlasReturnDialog;
        const returnButton = tokenModelAtlasReturnButton;
        tokenModelAtlasReturnDialog = null;
        tokenModelAtlasReturnButton = null;
        if(resumeCityVisit(dialog))return;
        closeDialog(dialog, { restoreFocus: false });
        if (returnDialog?.isConnected) openDialog(returnDialog, returnButton);
      }
    });
    tokenModelAtlasReturnDialog = sourceDialog;
    tokenModelAtlasReturnButton = button;
    tokenModelAtlas.open();
  } catch {
    if (request === tokenModelAtlasRequest) {
      tokenModelAtlasLoader = null;
      if (activeDialog === sourceDialog && dialogNavigationRevision === sourceNavigationRevision) {
        announceStatus('L’Atlas des Jetons n’a pas pu se charger. Réessayez en le rouvrant.');
      }
    }
  } finally {
    if (tokenModelAtlasButtonRequests.get(button) === request) {
      tokenModelAtlasButtonRequests.delete(button);
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  }
}
for (const id of ['btn-open-token-atlas', 'btn-settings-token-atlas']) {
  const button = document.getElementById(id);
  button?.addEventListener('click', () => openTokenModelAtlas(button));
}
const listDate = progress.format.split('-').reverse().join('/');
document.getElementById('tcg-list-date').textContent = listDate;
document.getElementById('tcg-list-check').textContent = progress.asOf.split('-').reverse().join('/');
document.getElementById('simulator-card-coverage').textContent =
  'Projet fan non officiel. TCG Advanced applique la liste du ' + listDate + '. '
  + progress.catalogue.tcgDeckEligible.toLocaleString('fr-FR') + ' références sont autorisées dans un Deck TCG. '
  + 'Le Duel libre inclut aussi des cartes OCG et annoncées. '
  + 'Le mixage comprend ' + progress.soundSignatures + ' motifs pour les événements de duel.';
renderDuelCoverage(document.getElementById('duel-coverage'), progress);
const startBtn = document.getElementById('btn-start-duel');
const campaignController = new SoloCampaignController({
  openDialog, closeDialog,
  onBack: () => {
    closeDialog(document.getElementById('campaign-modal'), { restoreFocus: false });
    openDialog(startModal, document.getElementById('btn-open-campaign'));
  },
  onLaunch: async (mission, ticket = null, construction = null) => {
    if (!allowNewDuel()) { openDialog(startModal, resumeButton); return; }
    campaignPreviousPreferences ||= { mode: selectedGameMode, difficulty: selectedAiDifficulty, series: selectedDuelSeries };
    selectedGameMode = 'strict';
    selectedAiDifficulty = mission.aiDifficulty;
    selectedDuelSeries = 'single';
    clubMatch = construction;
    activeCampaignMissionId = construction ? null : mission.id;
    cityTicket = ticket;
    stopMatchClock();
    clearPersistedMatch();
    matchController = null;
    pendingMatchLaunch = null;
    startHologramHum();
    try { await initGameInstance(); }
    finally {
      if (construction && clubMatch===construction && !activeDuelInProgress && !lastDuelResult) {
        leaveCampaign();
        updateModeControls();
      }
    }
  }
});
const cityModal = document.getElementById('city-modal');
const cityButton = document.getElementById('btn-city');
const locatorButton = document.getElementById('btn-locators');
const cityReturn = document.getElementById('btn-result-city');
let cityRaw = readStoredValue(CIRCUIT_KEY);
let circuit = readStoredCircuit(cityRaw);
let cityWarning = '';
function citySummary() {
  const record=circuit&&locatorRecord(circuit);
  const hasEntry=circuit?.history.some(row=>row.id.startsWith('locator-'));
  const count=record?.pieces.length;
  document.getElementById('locator-summary').textContent=!circuit?'Sauvegarde incompatible. Importez une copie valide.'
    :!hasEntry?'Réunissez six cartes de localisation pour embarquer à bord du dirigeable.'
    :!count?'Élimination · Réinscrivez-vous sous l’horloge pour retenter votre chance.'
    :count<6?count+'/6 cartes de localisation · '+(count===1?'Départ sous l’horloge':'Défiez un autre duelliste en ville')
    :record.knockout===3?'Titre remporté · Retrouvez les huit rencontres dans votre carnet.'
    :record.knockout===1&&!record.draw?.length?'6/6 cartes · Classement à quatre sur les nacelles'
    :'6/6 cartes · '+['Quart de finale à bord du dirigeable','Demi-finale sur la tour','Finale sur la tour'][record.knockout];
  locatorButton.textContent=!hasEntry?'Rejoindre le tournoi':!count?'Se réinscrire':record.knockout===3?'Voir le tournoi':'Continuer le tournoi';
  document.getElementById('city-summary').textContent = !circuit ? 'Sauvegarde incompatible. Importez une copie valide.'
    : circuit.history.length||circuit.seals.length||circuit.practice.length||circuit.workshops?.length||circuit.sounding?.length||circuit.chains?.length||circuit.construction?.length ? (circuit.champion?'Champion':circuit.semi?'Finale':'Tournoi 3D')
      + ' · '+circuit.stars+'/10 étoiles · '+circuit.fragments.length+'/6 fragments'
      + (circuit.seals.length?' · Vallée '+circuit.seals.length+'/18 · '+badges(circuit).filter(Boolean).length+'/6 pierres':'')
      + (circuit.practice.length?' · Club '+circuit.practice.length+'/12':'')
      + (circuit.workshops?.length?' · Combinaisons '+circuit.workshops.length+'/12':'')
      + (circuit.chains?.length?' · Chaînes '+circuit.chains.length+'/16':'')
      + (circuit.construction?.length?' · Constructions '+circuit.construction.length+'/12':'')
      + (circuit.sounding?.length?' · Baie '+circuit.sounding.length+'/6':'')
      + (circuit.sparring?.length?' · Signatures '+circuit.sparring.length+'/12':'')
      + (passagePhase(circuit)>3?' · Détroit éclairé · Finales '+seriesProgress(circuit).tally+'/2':'')
    : 'Remplissez votre gant d’étoiles et gagnez votre place au Dôme des finales.';
}
citySummary();
function saveCircuit() {
  if (!circuit) return;
  const data = encodeCircuit(circuit);
  if (readStoredValue(CIRCUIT_KEY)!==cityRaw) {
    cityWarning='Autre sauvegarde détectée. Exportez votre partie avant de recharger.';
  } else if (!circuitFits(data)) {
    cityWarning='Carnet trop volumineux. Copie précédente conservée. Exportez une archive de secours.';
  } else if (writeStoredValue(CIRCUIT_KEY,data)) {
    cityRaw=data;
    cityWarning='';
  } else cityWarning='En mémoire uniquement. Exportez votre tournoi.';
  citySummary();
}
function launchCircuit(id,stake,leave,island=false){
  const entry=cityEntry(id);
  const ticket={stake,round:circuit.history.length,revision:circuitRevision(circuit),resultId:crypto.randomUUID()};
  if(!!entry?.venue.heat?.island!==island||!canPlay(circuit,entry,ticket))return false;
  leave();
  campaignController.onLaunch(entry,ticket).catch(()=>{
    leaveCampaign();
    openDialog(startModal,island?storyButton:cityButton);
    announceStatus('Impossible de lancer le tournoi. Votre mise est conservée.');
  });
  return true;
}
const clubContext={
  read:readStoredValue,write:writeStoredValue,
  unsavedAlbum:()=>sealedRoom?.unsaved?sealedRoom.album:null,
  personal:()=>({mainDeck:customDeckMainIds.map(Number),extraDeck:customDeckExtraIds.map(Number),sideDeck:customDeckSideIds.map(Number)}),
  async policy(){await ensureNativeCatalogue();return nativeBuilderOptions('strict');}
};
async function enterCity(result=null) {
  delete cityModal.dataset.flat;
  cityModal.dataset.view='loading';
  cityModal.textContent='Ouverture du tournoi…';
  openDialog(cityModal,cityModal);
  const revision=dialogNavigationRevision;
  let session;
  const leave=()=>{
    session?.dispose();
    closeDialog(cityModal,{restoreFocus:false});
  };
  const back=()=>{ leave(); openDialog(startModal,result?.locators?locatorButton:cityButton); };
  try {
    const {startCity}=await import('./src/ui/StarCity.js');
    if(revision!==dialogNavigationRevision||activeDialog!==cityModal) return;
    session=startCity(cityModal,circuit,result,{
      back,save:saveCircuit,warning:()=>cityWarning,
      canSeed:()=>!resumingDuel&&!activeDuelInProgress&&readStoredValue(STORAGE_KEYS.activeDuel)===null
        &&readStoredValue(STORAGE_KEYS.activeMatch)===null&&readStoredValue(CIRCUIT_KEY)===cityRaw,
      toIslands(){leave();void enterStory({arrival:true});},
      club:{...clubContext,
        async launch(id,draft,trigger){
          const {registerConstruction}=await import('./src/content/StarCollectionDeck.js');
          if(activeDialog!==cityModal||!cityModal.contains(trigger)||cityVisit)return 'Revenez au Club pour réessayer.';
          if(activeDuelInProgress||resumingDuel||readStoredValue(STORAGE_KEYS.activeDuel)!==null||readStoredValue(STORAGE_KEYS.activeMatch)!==null)
            return 'Un Duel ou un Match est en pause. Terminez-le depuis l’accueil avant de lancer cette rencontre.';
          const match=registerConstruction(id,draft,clubContext,nativeBuilderOptions('strict'));
          if(!match)return 'Votre collection ou la liste a changé. Vérifiez à nouveau le Deck.';
          leave();
          campaignController.onLaunch(match.mission,null,match).catch(()=>{
            leaveCampaign();
            openDialog(startModal,cityButton);
            announceStatus('Impossible de lancer le Duel du Club. Votre collection reste intacte.');
          });
          return '';
        }
      },
      async visit(key,trigger,product){
        if(cityVisit || activeDialog!==cityModal)return false;
        const entry={
          packs:[sealedDialog,()=>showSealed(cityModal,product)],
          art:[artworkDialog,()=>showArtwork(artworkTrigger,cityModal)],
          monsters:[galleryDialog,()=>showMonsterGallery(cityModal)],
          sigils:[sigilDialog,()=>showSigilGallery(cityModal)],
          fields:[fieldAtlasDialog,showFieldAtlas],
          tokens:[document.getElementById('token-atlas-modal'),()=>openTokenModelAtlas(trigger)]
        }[key];
        if(!entry)return false;
        const [dialog,open]=entry;
        const visit={dialog,session,trigger};
        cityVisit=visit;
        session.pause();
        try { await open(); }
        finally {
          if(cityVisit===visit&&activeDialog!==dialog){
            cityVisit=null;
            session.resume();
          }
        }
        return activeDialog===dialog||visit.returned;
      },
      restore(next) {
        if(resumingDuel || activeDuelInProgress) return false;
        // A missing tournament file must be recoverable without deleting the
        // suspended Duel. Only accept its matching ledger and leave the save intact.
        const raw=readStoredValue(STORAGE_KEYS.activeDuel);
        if(raw!==null) {
          try {
            const saved=readDuelSave(raw);
            if(!cityEntry(saved.campaign?.id)) return false;
            resolveDuelSave(saved,null,null,next);
          } catch { return false; }
        }
        if(!window.confirm('Remplacer le tournoi local par cette progression ? Les autres campagnes restent inchangées.')) return false;
        leave();
        circuit=next;
        saveCircuit();
        void enterCity();
        return true;
      },
      launch:(id,stake)=>launchCircuit(id,stake,leave)
    });
  } catch (error) {
    console.error(error);
    back();
    announceStatus('La ville n’a pas pu être chargée. Réessayez depuis le menu.');
  }
}
cityButton.addEventListener('click',()=>enterCity());
locatorButton.addEventListener('click',()=>enterCity({locators:true}));
cityReturn.addEventListener('click',()=>{
  const result={id:activeCampaignMissionId,club:clubMatch?.trial.id,winner:lastDuelResult?.winner,summary:cityTicket?.summary};
  returnToConfiguration();
  if(cityEntry(result.id)?.venue.heat?.island)void enterStory(result);
  else void enterCity(result);
});
const storyModal = document.getElementById('story-modal');
const storyButton = document.getElementById('btn-story');
let storySession,restoreJourney;
async function enterStory(result = null) {
  storyModal.textContent = 'Chargement de l’archipel…';
  openDialog(storyModal,storyModal);
  const revision = dialogNavigationRevision;
  const leave = () => {
    storySession?.dispose();
    storySession = null;
    closeDialog(storyModal,{restoreFocus:false});
  };
  try {
    const { startStory,importedJourney } = await import('./src/ui/BeaconStory.js');
    restoreJourney=importedJourney;
    if (revision !== dialogNavigationRevision || activeDialog !== storyModal) return;
    storySession = startStory(storyModal, campaignController.progress, result, {
      solo: campaignController,
      cityOpen:!!circuit,
      passage:()=>passagePhase(circuit),
      series:()=>seriesProgress(circuit),
      finalDuel:id=>launchCircuit(id,0,leave,true),
      signal(step,proof){
        if(!changePassage(circuit,step,proof))return false;
        saveCircuit();
        return true;
      },
      cityWarning:()=>cityWarning,
      toCity(){leave();void enterCity({arrival:true});},
      hasActiveDuel: () => activeDuelInProgress || resumingDuel || localStorage.getItem(STORAGE_KEYS.activeDuel) !== null,
      reopen() { leave(); void enterStory(); },
      back() { leave(); openDialog(startModal,storyButton); },
      classic() { leave(); campaignController.open(); },
      launch(id) { leave(); void campaignController.launch(id); }
    });
  } catch {
    leave();
    campaignController.message = 'Impossible de charger l’archipel. Les défis restent accessibles ici.';
    campaignController.open();
  }
}
storyButton.addEventListener('click', () => enterStory());
document.getElementById('btn-result-story').addEventListener('click', () => {
  const result = { id:activeCampaignMissionId, winner:lastDuelResult?.winner };
  returnToConfiguration();
  void enterStory(result);
});
document.getElementById('btn-open-campaign').addEventListener('click', () => campaignController.open());
document.getElementById('btn-result-campaign').addEventListener('click', () => {
  returnToConfiguration();
  campaignController.open();
});
function leaveCampaign() {
  clearVenue(document.getElementById('parallax-container'));
  updateResponsiveBoardScale();
  cityTicket = null;
  clubMatch = null;
  activeCampaignMissionId = null;
  campaignTracker = null;
  campaignResultId = null;
  if (campaignPreviousPreferences) {
    selectedGameMode = campaignPreviousPreferences.mode;
    selectedAiDifficulty = campaignPreviousPreferences.difficulty;
    selectedDuelSeries = campaignPreviousPreferences.series;
    campaignPreviousPreferences = null;
  }
  document.getElementById('campaign-duel-status').classList.add('hidden');
}
startBtn.addEventListener('click', async () => {
  if (!allowNewDuel()) return;
  leaveCampaign();
  stopMatchClock();
  clearPersistedMatch();
  matchController = null;
  pendingMatchLaunch = null;
  sideDeckDraft = null;
  selectedSideDeckCard = null;
  closeDialog(startModal, { restoreFocus: false });
  startHologramHum();
  await initGameInstance();
});
openDialog(startModal, document.getElementById('start-modal-title'));

// Setup Restart Game trigger
const gameoverModal = document.getElementById('gameover-modal');
const restartBtn = document.getElementById('btn-restart-duel');
const returnConfigBtn = document.getElementById('btn-return-config');
restartBtn.addEventListener('click', async () => {
  closeDialog(gameoverModal, { restoreFocus: false });
  document.body.classList.remove('duel-ended');
  const matchView = matchController?.getViewModel();
  if (selectedDuelSeries === 'match' && matchView?.status === 'between_games') {
    openSideDeckEditor();
    return;
  }
  if (selectedDuelSeries === 'match' && matchView?.status === 'complete') {
    clearPersistedMatch();
    matchController = null;
  }
  startHologramHum();
  await initGameInstance();
});

returnConfigBtn?.addEventListener('click', () => {
  const matchView = matchController?.getViewModel();
  const abandoningMatch = selectedDuelSeries === 'match'
    && matchView
    && matchView.status !== 'complete';
  if (
    abandoningMatch
    && !window.confirm('Abandonner définitivement ce Match et revenir à la configuration ? Le score en cours sera perdu.')
  ) {
    return;
  }
  returnToConfiguration({ announce: true });
});

// Abandon the current Duel without silently destroying a Match.
const resetBtn = document.getElementById('btn-reset');
resetBtn.addEventListener('click', () => {
  if (!game || !activeDuelInProgress) {
    // The previous hand can remain visible during the next core's import.
    // A queued surrender must not delete an unfinished Match checkpoint.
    if (['active', 'between_games'].includes(matchController?.getScoreboard().status)) return;
    returnToConfiguration({ announce: true });
    return;
  }
  const matchView = matchController?.getViewModel();
  const isActiveMatch = selectedDuelSeries === 'match' && matchView?.status === 'active';
  const message = isActiveMatch
    ? `Abandonner le Duel ${matchView.gameNumber} ? Il sera compté comme une défaite dans le Match.`
    : 'Abandonner ce Duel ? Il sera enregistré comme une défaite par abandon.';
  if (window.confirm(message)) {
    abandonCurrentDuel();
  }
});
// A direct click on a playable pile opens the same commands that the core
// currently offers. Browsing the complete pile remains a separate operation.
async function openPlayablePile(zoneType, cards, browse) {
  const current = game;
  if (!current || activeDialog) return;
  if (pendingDecisionResolver) {
    if (zoneType !== 'extra') browse();
    return;
  }
  const request = nativePileActions(current, zoneType, cards, current.getAvailableActions?.('player'));
  if (!request) { browse(); return; }
  if (selectedHandUid) clearSelectedHandCard();
  const answer = await requestUiDecision(request);
  if (game !== current || pendingDecisionResolver || activeDialog || answer == null) return;
  if (answer === BROWSE_PILE) browse();
  else if (request.choices.some(choice => choice.value === answer)) await current.activateNativeAction(answer);
}

// Setup Extra Deck Modal listeners
const extraZone = document.getElementById('player-extra-zone');
const extraModal = document.getElementById('extra-deck-modal');
const extraList = document.getElementById('extra-deck-list');
const closeExtraBtn = document.getElementById('close-extra-modal');

if (extraZone && extraModal && extraList && closeExtraBtn) {
  const openExtraDeck = () => {
    if (!game || game.currentTurn !== 'player' || (!game.currentPhase.startsWith('main') && !extraZone.classList.contains('pile-has-actions'))
      || game.isResolvingAction || game.pendingSummon || game.pendingExtraSummon) return;

    extraList.innerHTML = '';
    const availableActions = game.getAvailableActions?.('player') || {};
    const legalExtraUids = new Set([
      ...(availableActions.fusionExtraUids || []),
      ...(availableActions.synchroExtraUids || []),
      ...(availableActions.xyzExtraUids || []),
      ...(availableActions.linkExtraUids || [])
    ].map(String));
    const pendulumOptions = availableActions.canPendulumSummon
      ? game.getPendulumOptions?.('player')
      : null;
    const legalFaceUpPendulumUids = new Set(
      (pendulumOptions?.fromExtraDeck || []).map(card => String(card.uid))
    );
    const pendulumSelectionRequired = pendulumOptions?.nativeSelectionRequired === true;
    if (availableActions.canPendulumSummon && pendulumSelectionRequired) {
      const procedureButton = document.createElement('button');
      procedureButton.type = 'button';
      procedureButton.className = 'btn btn-magenta native-extra-pendulum-action';
      procedureButton.textContent = 'CHOISIR LES MONSTRES PENDULE';
      procedureButton.setAttribute('aria-label', 'Lancer l’Invocation Pendule puis choisir les monstres autorisés dans la Main et l’Extra Deck');
      procedureButton.addEventListener('click', async () => {
        closeDialog(extraModal);
        await game.performPendulumSummon('player');
      });
      extraList.appendChild(procedureButton);
    }
    const extraCards = [
      ...game.playerExtraDeck.map(card => ({ card, faceUp: false })),
      ...(game.playerFaceUpExtraDeck || []).map(card => ({ card, faceUp: true }))
    ];
    if (extraCards.length === 0) {
      extraList.innerHTML = '<p class="modal-empty-state">Votre Extra Deck est vide.</p>';
    }

    extraCards.forEach(({ card, faceUp }) => {
      const legal = faceUp
        ? availableActions.canPendulumSummon && legalFaceUpPendulumUids.has(String(card.uid))
        : legalExtraUids.has(String(card.uid));
      const deferredPendulumChoice = faceUp && pendulumSelectionRequired && availableActions.canPendulumSummon;
      const unavailableReason = faceUp
        ? deferredPendulumChoice
          ? 'Utilisez « Choisir les monstres Pendule » pour sélectionner les monstres autorisés.'
          : 'Invocation Pendule indisponible : vérifiez les Échelles, le Niveau, les zones et la limite d’une fois par tour.'
        : 'Invocation indisponible : matériels, procédure ou zone d’arrivée insuffisants.';
      const cardEl = createCardDOM(card, false);
      cardEl.classList.toggle('face-up-extra-card', faceUp);
      cardEl.classList.toggle('extra-card-unavailable', !legal);
      cardEl.setAttribute('role', 'button');
      cardEl.setAttribute('tabindex', '0');
      cardEl.setAttribute('aria-disabled', legal ? 'false' : 'true');
      cardEl.setAttribute(
        'aria-label',
        legal
          ? (
            faceUp
              ? `Invoquer par Pendulation ${card.name} depuis l’Extra Deck face recto`
              : `Invoquer ${card.name} depuis l’Extra Deck`
          )
          : `${card.name}${deferredPendulumChoice ? ', Extra Deck face recto' : ', indisponible'}. ${unavailableReason}`
      );
      if (faceUp) {
        const badge = document.createElement('span');
        badge.className = 'face-up-extra-badge';
        badge.textContent = 'FACE RECTO';
        cardEl.appendChild(badge);
      }
      if (!legal) {
        const reason = document.createElement('span');
        reason.className = 'extra-card-reason';
        reason.textContent = deferredPendulumChoice ? 'CHOIX PENDULE' : 'INDISPONIBLE';
        reason.title = unavailableReason;
        cardEl.appendChild(reason);
      }
      cardEl.addEventListener('click', async () => {
        if (!legal) {
          announceStatus(`${card.name} : ${unavailableReason}`);
          return;
        }
        closeDialog(extraModal);
        if (faceUp) {
          await game.performPendulumSummon('player', [card.uid]);
        } else {
          await game.summonExtraDeck(card.uid);
        }
      });
      cardEl.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          cardEl.click();
        }
      });
      extraList.appendChild(cardEl);
    });

    openDialog(extraModal, extraList.querySelector('.native-extra-pendulum-action')
      || extraList.querySelector('[role="button"]') || closeExtraBtn);
  };

  const activate = () => openPlayablePile('extra',
    [...(game?.playerExtraDeck || []), ...(game?.playerFaceUpExtraDeck || [])], openExtraDeck);
  extraZone.addEventListener('click', activate);
  extraZone.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      activate();
    }
  });

  closeExtraBtn.addEventListener('click', () => {
    closeDialog(extraModal);
  });
}

const publicZoneModal = document.getElementById('public-zone-modal');
const publicZoneTitle = document.getElementById('public-zone-title');
const publicZoneList = document.getElementById('public-zone-list');
const closePublicZoneBtn = document.getElementById('btn-close-public-zone');
const publicPileDefinitions = [
  {
    elementId: 'player-graveyard-zone',
    title: 'VOTRE CIMETIÈRE',
    collection: () => game?.playerGraveyard || [],
    hideFaceDown: false
  },
  {
    elementId: 'opponent-graveyard-zone',
    title: 'CIMETIÈRE ADVERSE',
    collection: () => game?.opponentGraveyard || [],
    hideFaceDown: false
  },
  {
    elementId: 'player-banished-zone',
    title: 'VOS CARTES BANNIES',
    collection: () => game?.playerBanished || [],
    hideFaceDown: false
  },
  {
    elementId: 'opponent-banished-zone',
    title: 'CARTES BANNIES ADVERSES',
    collection: () => game?.opponentBanished || [],
    hideFaceDown: true
  }
];

function openPublicPile(definition) {
  if (!publicZoneModal || !publicZoneList || !publicZoneTitle || !game) return;
  const cards = definition.collection();
  publicZoneTitle.textContent = `${definition.title} (${cards.length})`;
  publicZoneList.innerHTML = '';
  if (cards.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'modal-empty-state';
    empty.textContent = 'Cette zone est vide.';
    publicZoneList.appendChild(empty);
  }
  cards.forEach((card, index) => {
    const concealIdentity = Boolean(definition.hideFaceDown && card?.isSetFaceDown);
    const cardEl = createCardDOM(card, concealIdentity, concealIdentity);
    cardEl.setAttribute('role', concealIdentity ? 'img' : 'button');
    cardEl.tabIndex = concealIdentity ? -1 : 0;
    cardEl.setAttribute(
      'aria-label',
      concealIdentity
        ? `Carte bannie face verso ${index + 1}, identité masquée`
        : `${card.name}, carte ${index + 1} sur ${cards.length}. Afficher dans l’inspecteur.`
    );
    if (!concealIdentity) {
      const inspect = () => updateInspector(card);
      cardEl.addEventListener('click', inspect);
      cardEl.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          inspect();
        }
      });
    }
    publicZoneList.appendChild(cardEl);
  });
  openDialog(
    publicZoneModal,
    publicZoneList.querySelector('[role="button"]') || closePublicZoneBtn
  );
}

publicPileDefinitions.forEach(definition => {
  const zone = document.getElementById(definition.elementId);
  if (!zone) return;
  zone.setAttribute('role', 'button');
  zone.tabIndex = 0;
  zone.setAttribute('aria-haspopup', 'dialog');
  const zoneType = definition.elementId === 'player-graveyard-zone' ? 'graveyard'
    : definition.elementId === 'player-banished-zone' ? 'banished' : null;
  const activate = () => zoneType
    ? openPlayablePile(zoneType, definition.collection(), () => openPublicPile(definition))
    : openPublicPile(definition);
  zone.addEventListener('click', activate);
  zone.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      activate();
    }
  });
});
closePublicZoneBtn?.addEventListener('click', () => closeDialog(publicZoneModal));

// Setup Action Choice Modal listeners (Face Up / Face Down)
const actionModal = document.getElementById('action-modal');
const btnFaceUp = document.getElementById('btn-action-faceup');
const btnFaceDown = document.getElementById('btn-action-facedown');
const btnCancel = document.getElementById('btn-action-cancel');
const actionModalTitle = document.getElementById('action-modal-title');
const actionModalDescription = document.getElementById('action-modal-description');

function canActivateHandPendulumScale(card, zoneIndex = null) {
  if (typeof game?.canActivatePendulumScale === 'function') return game.canActivatePendulumScale(card, 'player', zoneIndex);
  if (!game || !card?.isPendulumMonster || game.currentTurn !== 'player'
    || !game.currentPhase.startsWith('main') || game.isResolvingAction
    || game.pendingSummon || game.pendingExtraSummon || game.isDiscarding) return false;
  const indices = zoneIndex === null ? [0, 4] : [zoneIndex];
  return indices.some(index => [0, 4].includes(index) && game.playerSpells[index] === null)
    && !game.defense.isActionProhibited('player', 'ACTIVATE_EFFECT', card)
    && isSpellCardActivationPermitted(game, card, 'player', { pendulumScale: true })
    && !(card.pendulumActivationRequiresEmptyMonsterField
      && game.getMonsterEntries('player').length);
}

function prepareActionDialog(card, { zoneType, index, isPendulumScale }) {
  btnFaceUp.disabled = false;
  btnFaceDown.disabled = false;
  if (isPendulumScale) {
    const sideLabel = index === 0 ? 'gauche' : 'droite';
    const cardName = card?.name || 'cette carte';
    const scale = card?.pendulumScale ?? '—';
    actionModalTitle.textContent = 'ACTIVER UNE ÉCHELLE PENDULE';
    actionModalDescription.textContent =
      `Activer ${cardName} comme Échelle Pendule ${scale} dans la zone ${sideLabel}.`;
    btnFaceUp.textContent = `ACTIVER L’ÉCHELLE ${scale}`;
    btnFaceUp.disabled = !canActivateHandPendulumScale(card, index);
    if (btnFaceUp.disabled) {
      actionModalDescription.textContent = 'Cette Échelle Pendule ne peut pas être activée dans la situation actuelle.';
    }
    btnFaceDown.classList.add('hidden');
    return;
  }

  if (zoneType === 'field') {
    actionModalTitle.textContent = 'MAGIE DE TERRAIN';
    actionModalDescription.textContent =
      `Activez ${card?.name || 'cette carte'} ou posez-la face cachée dans votre Zone Terrain.`;
    btnFaceUp.textContent = 'ACTIVER LE TERRAIN';
    btnFaceUp.disabled = !game.canActivateSpell(card, 'player');
    if (btnFaceUp.disabled) {
      actionModalDescription.textContent = 'L’activation de ce Terrain est interdite actuellement. Vous pouvez le poser face cachée.';
    }
    btnFaceDown.textContent = 'POSER FACE CACHÉE';
    btnFaceDown.disabled = typeof game.canSetSpell === 'function' && !game.canSetSpell(card, 'player');
    btnFaceDown.classList.remove('hidden');
    return;
  }

  actionModalTitle.textContent = 'ACTION SUR LE TERRAIN';
  actionModalDescription.textContent = 'Choisissez l’action autorisée pour cette carte et cette zone.';
  btnFaceUp.textContent = zoneType === 'monster'
    ? 'INVOQUER FACE RECTO'
    : 'ACTIVER FACE RECTO';
  btnFaceDown.textContent = 'POSER FACE CACHÉE';
  btnFaceDown.classList.remove('hidden');
  if (zoneType === 'monster') {
    const actions = game.getAvailableActions('player');
    const canNormalSummon = actions.normalSummonCardUids.includes(card.uid);
    btnFaceUp.disabled = !canNormalSummon;
    btnFaceDown.disabled = !(actions.normalSetCardUids || actions.normalSummonCardUids).includes(card.uid);
    if (!canNormalSummon) {
      actionModalDescription.textContent = btnFaceDown.disabled
        ? 'Ce monstre ne peut pas être Invoqué Normalement ni posé dans la situation actuelle.'
        : 'L’Invocation face recto est indisponible ; ce monstre peut être posé face cachée.';
    }
  } else {
    btnFaceUp.disabled = !game.canActivateSpell(card, 'player');
    btnFaceDown.disabled = typeof game.canSetSpell === 'function' && !game.canSetSpell(card, 'player');
    if (btnFaceUp.disabled) {
      actionModalDescription.textContent = 'Cette carte ne peut pas être activée depuis la Main actuellement. Vous pouvez la poser face cachée.';
    }
  }
}

function getActionDialogInitialFocus() {
  if (!btnFaceUp.disabled) return btnFaceUp;
  if (!btnFaceDown.disabled && !btnFaceDown.classList.contains('hidden')) return btnFaceDown;
  return btnCancel;
}

if (actionModal && btnFaceUp && btnFaceDown && btnCancel) {
  btnFaceUp.addEventListener('click', async () => {
    if (!pendingAction || !game) return;
    closeDialog(actionModal);
    const { uid, zoneType, index, isPendulumScale } = pendingAction;
    pendingAction = null;
    btnFaceDown.classList.remove('hidden');

    if (zoneType === 'monster') {
      await game.summonMonster(uid, index);
    } else if (isPendulumScale) {
      await game.activatePendulumScale(uid, index, 'player');
    } else if (zoneType === 'field') {
      await game.activateFieldSpellFromHand(uid, 'player');
    } else if (zoneType === 'spell') {
      await game.playSpellTrap(uid, index);
    }
  });

  btnFaceDown.addEventListener('click', async () => {
    if (!pendingAction || !game) return;
    closeDialog(actionModal);
    const { uid, zoneType, index } = pendingAction;
    pendingAction = null;
    btnFaceDown.classList.remove('hidden');

    if (zoneType === 'monster') {
      await game.setMonsterFaceDown(uid, index);
    } else if (zoneType === 'field') {
      await game.setFieldSpellFaceDownFromHand(uid, 'player');
    } else if (zoneType === 'spell') {
      await game.setSpellTrapFaceDown(uid, index);
    }
  });

  btnCancel.addEventListener('click', () => {
    pendingAction = null;
    btnFaceDown.classList.remove('hidden');
    closeDialog(actionModal);
  });
}

const decisionModal = document.getElementById('decision-modal');
const decisionTitle = document.getElementById('decision-modal-title');
const decisionDescription = document.getElementById('decision-modal-description');
const decisionOptions = document.getElementById('decision-options');
const decisionCancelBtn = document.getElementById('btn-decision-cancel');
let pendingDecisionResolver = null;
const boardEvents = new BoardDuelEvents(document);
const boardDecision = new DuelBoardDecisionController({
  documentRef: document,
  hostElement: document.getElementById('board-decision-prompt'),
  promptStamp: () => ({ duel: duelLaunchGeneration, serial: game?._promptSerial }),
  cardImage: getCardImageUrl,
  onFinish: value => finishDecision(value),
  onSelectionChange: selected => savePendingSelection(selected),
  onFallback: (request, selection) => requestUiDecision(request, {
    forceModal: true, reuseResolver: true, selection, fromBoard: true
  }),
  announce: announceStatus
});

function finishDecision(value) {
  const resolver = pendingDecisionResolver;
  pendingDecisionResolver = null;
  if (game?.pendingSelectionRequest) game.pendingSelectionRequest = null;
  duelHUD.decision?.(null);
  boardDecision.clear();
  closeDialog(decisionModal);
  syncPendingDecisionControls();
  resolver?.(value);
}

function syncPendingDecisionControls() {
  const pending = Boolean(pendingDecisionResolver);
  document.body.classList.toggle('duel-decision-pending', pending);
  const phases = duelPhaseActions(game, undefined, pending || document.body.classList.contains('duel-ended'));
  for (const [id, allowed] of Object.entries({
    'btn-next-phase': phases.next, 'btn-end-turn': phases.end,
    'phase-battle': phases.battle, 'phase-main2': phases.main2, 'phase-end': phases.end
  })) {
    const button = document.getElementById(id);
    if (!button) continue;
    button.disabled = !allowed;
    button.setAttribute('aria-disabled', String(!allowed));
  }
  for (const id of ['btn-native-actions', 'btn-pendulum-summon', 'btn-shuffle-hand']) {
    const button = document.getElementById(id);
    if (!button) continue;
    if (pending && !button.disabled) {
      button.dataset.decisionSuspended = 'true';
      button.disabled = true;
      button.setAttribute('aria-disabled', 'true');
    } else if (!pending && button.dataset.decisionSuspended === 'true') {
      delete button.dataset.decisionSuspended;
      const actions = game?.getAvailableActions?.('player') || {};
      const ready = game?.currentTurn === 'player' && !game.isResolvingAction
        && !game.isDiscarding && !game.pendingSummon && !game.pendingExtraSummon;
      const allowed = id === 'btn-native-actions' ? actions.nativeActions?.length > 0
        : id === 'btn-shuffle-hand' ? ready && actions.canShuffleHand
        : ready && actions.canPendulumSummon;
      button.disabled = !allowed;
      button.setAttribute('aria-disabled', allowed ? 'false' : 'true');
    }
  }
}

function requestUiDecision(request, options = {}) {
  const { forceModal = false, reuseResolver = false, selection = [], fromBoard = false } = options;
  if (request?.side === 'opponent') {
    const choice = chooseAIResponseTarget(game, request);
    if (choice !== undefined) return choice;
  }
  if (!request || request.side !== 'player' || !decisionModal) return undefined;

  request = boardSequenceRequest(request);
  const renderDecision = resolve => {
    if (!reuseResolver) {
      if (pendingDecisionResolver) finishDecision(undefined);
      pendingDecisionResolver = resolve;
    }
    duelHUD.decision?.(request.nativeKind || request.type);
    boardDecision.clear({ restoreFocus: false });
    decisionOptions.replaceChildren();
    if (!forceModal && game && request.type !== 'select-first-player' && boardDecision.show(request, selection)) {
      closeDialog(decisionModal, { restoreFocus: false });
      syncPendingDecisionControls();
      return;
    }
    const pending = pendingDecisionResolver;
    const answer = (control, value) => {
      // Only an option still attached to this pending window may resolve it.
      if (pending && pending === pendingDecisionResolver && decisionOptions.contains(control)) finishDecision(value);
    };
    let currentSelection = () => selection;
    if (fromBoard) {
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'btn decision-return-board';
      back.textContent = 'RETOUR AU TERRAIN';
      back.addEventListener('click', () => {
        if (!pending || pending !== pendingDecisionResolver || !decisionOptions.contains(back)) return;
        const selected = currentSelection();
        closeDialog(decisionModal, { restoreFocus: false });
        requestUiDecision(request, { reuseResolver: true, selection: selected });
      });
      decisionOptions.appendChild(back);
    }

    if (request.chainRows?.length) {
      const chainList = document.createElement('ol');
      chainList.className = 'duel-chain-current';
      chainList.setAttribute('aria-label', 'Chaîne en cours, ordre de résolution');
      renderChainRows(chainList, request.chainRows);
      decisionOptions.appendChild(chainList);
    }
    if (isBoardAnnouncement(request)) {
      decisionTitle.textContent = request.title;
      decisionDescription.textContent = request.description;
      const status = document.createElement('p');
      status.className = 'decision-search-status';
      status.setAttribute('role', 'status');
      decisionOptions.appendChild(status);
      const editor = createBoardAnnouncement({ parent: decisionOptions, request, selection,
        cardImage: getCardImageUrl, onStatus: message => { status.textContent = message; }, onAnswer: answer });
      currentSelection = editor.values;
      decisionCancelBtn.classList.add('hidden');
    } else if (request.boardSequence) {
      decisionTitle.textContent = request.title;
      decisionDescription.textContent = request.description;
      const summary = document.createElement('p');
      summary.className = 'decision-selection-summary';
      summary.setAttribute('role', 'status');
      decisionOptions.appendChild(summary);
      const editor = createSequenceEditor({
        parent: decisionOptions, request, selection,
        listOptions: orderBoardOptions(request.candidates),
        onChange: ({ status }) => { summary.textContent = status; },
        onEdit: values => { if (pendingDecisionResolver === pending) savePendingSelection(values); },
        onAnswer: answer
      });
      currentSelection = editor.values;
      decisionCancelBtn.classList.add('hidden');
    } else if ([
      'activate-monster-effect',
      'activate-hand-effect',
      'activate-field-effect',
      'activate-graveyard-effect',
      'activate-trap'
    ].includes(request.type)) {
      decisionTitle.textContent = request.title || 'ACTIVER UN EFFET ?';
      const damageText = request.damage ? ` pour éviter ${request.damage} dommages` : '';
      decisionDescription.textContent = request.description || (request.card?.name
        ? `Souhaitez-vous activer l’effet optionnel de ${request.card.name}${damageText} ?`
        : 'Souhaitez-vous activer cet effet optionnel ?');

      [
        { label: 'OUI, ACTIVER', value: true, className: 'btn btn-magenta' },
        { label: 'NON', value: false, className: 'btn' }
      ].forEach(option => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = option.className;
        button.textContent = option.label;
        button.addEventListener('click', () => answer(button, option.value));
        decisionOptions.appendChild(button);
      });
      decisionCancelBtn.classList.add('hidden');
    } else if (Array.isArray(request.choices) && request.choices.length > 0) {
      decisionTitle.textContent = request.title || (request.type === 'coin-call' ? 'ANNONCER LE PILE OU FACE' : 'CHOISIR UNE ACTION');
      decisionDescription.textContent = request.description
        || (request.type === 'coin-call' ? 'Choisissez votre annonce avant le lancer.' : 'Sélectionnez une option.');
      const choicesContainer = document.createElement('div');
      choicesContainer.className = 'decision-choice-list';
      const searchStatus = document.createElement('p');
      searchStatus.className = 'decision-search-status';
      searchStatus.setAttribute('role', 'status');
      searchStatus.setAttribute('aria-live', 'polite');
      const searchText = value => String(value).normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
      const renderChoices = (query = '') => {
        choicesContainer.replaceChildren();
        const needle = searchText(query.trim());
        const matches = request.searchable
          ? request.choices.filter(choice => searchText(`${choice.label ?? choice} ${choice.value ?? ''}`).includes(needle))
          : orderBoardOptions(request.choices);
        const choices = request.searchable
          ? matches.slice(0, 100) : matches;
        searchStatus.textContent = matches.length === 0 ? 'Aucune carte autorisée ne correspond à cette recherche.'
          : matches.length > choices.length ? `${choices.length} sur ${matches.length} cartes. Précisez votre recherche.`
            : `${matches.length} carte${matches.length > 1 ? 's' : ''} autorisée${matches.length > 1 ? 's' : ''}.`;
        choices.forEach(choice => {
        const value = typeof choice === 'object' ? choice.value : choice;
        const label = typeof choice === 'object'
          ? choice.label
          : ({ heads: 'PILE', tails: 'FACE' }[choice] || String(choice));
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn';
        button.textContent = label;
        button.addEventListener('click', () => answer(button, value));
        choicesContainer.appendChild(button);
        });
      };
      if (request.searchable) {
        const search = document.createElement('input');
        search.type = 'search';
        search.placeholder = 'Rechercher une carte par son nom';
        search.setAttribute('aria-label', 'Rechercher parmi les cartes autorisées');
        search.addEventListener('input', () => renderChoices(search.value));
        decisionOptions.appendChild(search);
        decisionOptions.appendChild(searchStatus);
      }
      decisionOptions.appendChild(choicesContainer);
      renderChoices();
      decisionCancelBtn.textContent = 'ANNULER';
      decisionCancelBtn.classList.toggle('hidden', request.required === true);
    } else if (
      request.type === 'assign-pendulum-zones'
      && Array.isArray(request.items)
      && request.items.length > 0
    ) {
      decisionTitle.textContent = request.title || 'PLACER LES MONSTRES PENDULE';
      decisionDescription.textContent = request.description
        || 'Attribuez une Zone distincte à chaque monstre.';
      const selectedByCard = new Map();
      const optionButtons = [];
      const confirmButton = document.createElement('button');
      confirmButton.type = 'button';
      confirmButton.className = 'btn btn-magenta decision-confirm-button';
      confirmButton.textContent = 'CONFIRMER LES ZONES';
      confirmButton.disabled = true;

      const destinationKey = destination => (
        `${destination.zoneType}:${destination.zoneIndex}`
      );
      const refreshAssignments = () => {
        const reserved = new Map(
          [...selectedByCard.entries()].map(([cardUid, destination]) => (
            [destinationKey(destination), cardUid]
          ))
        );
        optionButtons.forEach(({ button, cardUid, destination }) => {
          const selected = selectedByCard.get(cardUid);
          const occupiedBy = reserved.get(destinationKey(destination));
          const isSelected = selected
            && destinationKey(selected) === destinationKey(destination);
          button.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
          button.classList.toggle('selected', Boolean(isSelected));
          button.disabled = Boolean(occupiedBy && occupiedBy !== cardUid);
        });
        confirmButton.disabled = selectedByCard.size !== request.items.length;
        announceStatus(
          `${selectedByCard.size} zone${selectedByCard.size > 1 ? 's' : ''} attribuée${selectedByCard.size > 1 ? 's' : ''} sur ${request.items.length}.`
        );
      };

      request.items.forEach(item => {
        const group = document.createElement('div');
        group.className = 'decision-assignment-group';
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', `Zone de ${item.card.name}`);
        const label = document.createElement('p');
        label.className = 'decision-assignment-label';
        label.textContent = item.card.name;
        group.appendChild(label);
        item.destinations.forEach(destination => {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'btn';
          button.textContent = destination.label;
          button.setAttribute('aria-pressed', 'false');
          button.addEventListener('click', () => {
            selectedByCard.set(String(item.card.uid), {
              zoneType: destination.zoneType,
              zoneIndex: destination.zoneIndex
            });
            refreshAssignments();
          });
          optionButtons.push({
            button,
            cardUid: String(item.card.uid),
            destination
          });
          group.appendChild(button);
        });
        decisionOptions.appendChild(group);
      });
      confirmButton.addEventListener('click', () => answer(confirmButton,
        request.items.map(item => ({
          cardUid: String(item.card.uid),
          ...selectedByCard.get(String(item.card.uid))
        }))
      ));
      decisionOptions.appendChild(confirmButton);
      refreshAssignments();
      decisionCancelBtn.textContent = 'ANNULER';
      decisionCancelBtn.classList.toggle('hidden', request.required === true);
    } else if (
      request.multiple === true
      && Array.isArray(request.candidates)
    ) {
      decisionTitle.textContent = request.title || 'CHOISIR PLUSIEURS CARTES';
      decisionDescription.textContent = request.description || 'Sélectionnez les cartes, puis confirmez.';
      const selected = new Set(selection);
      currentSelection = () => [...selected];
      const maximum = request.maximum ?? request.candidates.length;
      const confirmButton = document.createElement('button');
      confirmButton.type = 'button';
      confirmButton.className = 'btn btn-magenta decision-confirm-button';
      confirmButton.textContent = 'CONFIRMER LA SÉLECTION';
      confirmButton.disabled = true;
      const selectionSummary = document.createElement('p');
      selectionSummary.className = 'decision-selection-summary';
      selectionSummary.setAttribute('role', 'status');
      selectionSummary.setAttribute('aria-live', 'polite');
      if (request.includedCandidates?.length) {
        const included = document.createElement('p');
        included.className = 'decision-included-cards';
        included.textContent = `Déjà inclus : ${request.includedCandidates.map(candidate => candidate.label || candidate.name).join(' ; ')}`;
        decisionOptions.appendChild(included);
      }

      const candidateControls = [];
      const updateMultipleSelection = () => {
        if (request.canAddToSelection) {
          const values = [...selected];
          for (const { button, uid } of candidateControls) {
            button.disabled = !selected.has(uid) && !request.canAddToSelection(values, uid);
            button.title = button.disabled ? 'Combinaison impossible avec la sélection actuelle' : '';
          }
        }
        confirmButton.disabled = !isBoardDecisionSelectionValid(request, [...selected]);
        confirmButton.textContent = `${request.confirmLabel || 'CONFIRMER'} (${selected.size}/${maximum})`;
        selectionSummary.textContent = typeof request.selectionSummary === 'function'
          ? request.selectionSummary([...selected]) : '';
        announceStatus(
          `${selected.size} carte${selected.size > 1 ? 's' : ''} sélectionnée${selected.size > 1 ? 's' : ''} sur ${maximum}.`
        );
      };

      orderBoardOptions(request.candidates).forEach(candidate => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'decision-card-option';
        const uid = String(candidate.uid);
        candidateControls.push({ button, uid });
        button.classList.toggle('selected', selected.has(uid));
        button.setAttribute('aria-pressed', String(selected.has(uid)));
        const source = candidate.source === 'extra'
          ? 'Extra Deck face recto'
          : (candidate.source === 'field' ? 'Terrain' : 'Main');
        button.textContent = candidate.label
          || `${candidate.name} — ${candidate.meta || `Niv. ${candidate.level ?? '—'} — ${source}`}`;
        button.addEventListener('click', () => {
          if (button.disabled || !decisionOptions.contains(button)) return;
          if (selected.has(uid)) {
            selected.delete(uid);
          } else if (selected.size < maximum) {
            selected.add(uid);
          } else {
            announceStatus(`Vous pouvez sélectionner au maximum ${maximum} carte${maximum > 1 ? 's' : ''}.`);
          }
          button.classList.toggle('selected', selected.has(uid));
          button.setAttribute('aria-pressed', selected.has(uid) ? 'true' : 'false');
          updateMultipleSelection();
          if (game?._record && pendingDecisionResolver === pending) savePendingSelection([...selected]);
        });
        decisionOptions.appendChild(button);
      });
      if (typeof request.selectionSummary === 'function') decisionOptions.appendChild(selectionSummary);
      confirmButton.addEventListener('click', () => {
        if (isBoardDecisionSelectionValid(request, [...selected])) answer(confirmButton, [...selected]);
      });
      decisionOptions.appendChild(confirmButton);
      updateMultipleSelection();
      decisionCancelBtn.textContent = 'ANNULER';
      decisionCancelBtn.classList.toggle('hidden', request.required === true);
    } else if (Array.isArray(request.candidates) && request.candidates.length > 0) {
      decisionTitle.textContent = request.title || 'CHOISIR UNE CARTE';
      decisionDescription.textContent = request.description || 'Sélectionnez la cible de l’effet.';
      orderBoardOptions(request.candidates).forEach(candidate => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'decision-card-option';
        const stats = candidate.atk === undefined
          ? ''
          : ` — ATK ${candidate.atk} / DEF ${candidate.def ?? '—'}`;
        button.textContent = candidate.label || `${candidate.name}${stats}`;
        button.addEventListener('click', () => answer(button, candidate.uid));
        decisionOptions.appendChild(button);
      });
      decisionCancelBtn.textContent = request.type === 'chain-response'
        ? 'PASSER LA PRIORITÉ'
        : 'UTILISER LE CHOIX CONSEILLÉ';
      decisionCancelBtn.classList.toggle('hidden', request.required === true);
    } else {
      finishDecision(undefined);
      return;
    }

    decisionModal.dataset.dismissible = request.required === true ? 'false' : 'true';
    openDialog(decisionModal, decisionOptions.querySelector('input[type="search"], button'));
    syncPendingDecisionControls();
  };
  if (reuseResolver) {
    renderDecision(() => {});
    return;
  }
  return new Promise(renderDecision);
}

decisionCancelBtn?.addEventListener('click', () => {
  if (activeDialog === decisionModal && decisionModal.dataset.dismissible === 'true') finishDecision(null);
});

// A placement choice must finish before another board command is started.
function blockPendingPlacementCommand(event) {
  if (activeDialog?.id !== 'action-modal' || activeDialog.contains(event.target)) return;
  if (!event.target.closest?.('.card-zone, #player-hand, .extra-deck-zone, .graveyard-zone, .banished-zone, .command-actions')) return;
  if (event.type === 'keydown' && !['Enter', ' ', 'r', 'R'].includes(event.key)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  announceStatus('Choisissez l’action de la carte ou annulez pour revenir au terrain.');
}
for (const eventType of ['click', 'contextmenu', 'dragstart', 'drop', 'keydown']) {
  document.addEventListener(eventType, blockPendingPlacementCommand, true);
}

function requestUiChainOpportunity(request) {
  if (request?.side === 'opponent') return chooseAIChainResponse(game, request);
  if (!request || request.side !== 'player' || !request.candidates?.length) return null;
  const timing = request.context?.timingEvent || request.context?.event;
  const title = request.lastLink ? 'RÉPONDRE À LA CHAÎNE ?'
    : timing === 'PHASE_END' ? 'AVANT DE QUITTER LA PHASE'
      : timing === 'SUMMON_SUCCESS' ? 'RÉPONDRE À L’INVOCATION'
        : timing === 'ATTACK_DECLARATION' ? 'RÉPONDRE À L’ATTAQUE'
          : 'ACTIVER UN EFFET RAPIDE ?';
  return requestUiDecision({
    type: 'chain-response',
    side: 'player',
    title,
    description: 'Sélectionnez une réponse légale ou passez la priorité.',
    candidates: request.candidates.map(candidate => ({
      uid: candidate.cardUid,
      name: candidate.name,
      atk: undefined,
      def: undefined
    }))
  });
}

// Setup Custom Card Back Settings Modal
const settingsModal = document.getElementById('settings-modal');
const settingsBtn = document.getElementById('btn-settings');
const closeSettingsBtn = document.getElementById('btn-close-settings');
const inputCardBack = document.getElementById('input-card-back');
const presetBackButtons = document.querySelectorAll('.btn-preset-back');
const commentaryToggleBtn = document.getElementById('btn-toggle-commentary');
const realEnvironmentSelect = document.getElementById('select-real-environment');
let gazerPresentationRequest=0;
const duelPresentationSettings=initDuelPresentationSettings(document,window,{onGazer:async enabled=>{
  const request=++gazerPresentationRequest;
  if(enabled&&activeDuelInProgress)await duelViewController?.setMode('real');
  if(request===gazerPresentationRequest)duelViewController?.realView?.setGazer?.(enabled);
}});

function updateCommentaryControl() {
  if (!commentaryToggleBtn) return;
  const stateLabel = voiceCommentaryPreferred
    ? (uiMuted ? 'ON (SON GÉNÉRAL OFF)' : 'ON')
    : 'OFF';
  commentaryToggleBtn.textContent = `COMMENTAIRE VOCAL : ${stateLabel}`;
  commentaryToggleBtn.setAttribute('aria-pressed', voiceCommentaryPreferred ? 'true' : 'false');
  commentaryToggleBtn.classList.toggle('btn-magenta', voiceCommentaryPreferred);
}
updateCommentaryControl();

// Options may open during the AI's turn. The first hand is visible well
// before the native engine publishes the next resumable player command.
// Keep the control in sync without starting a second checkpoint write.
function syncSuspendButton() {
  const backup = document.getElementById('duel-backup');
  backup.hidden = !activeDuelInProgress || game?.engine !== 'ocgcore-wasm';
  suspendButton.disabled = backup.hidden || !game?._record || !game?._prompt || game.isResolvingAction
    || Boolean(pendingDecisionResolver || game.nativeError || game._duelEnded);
  if (!backup.hidden && suspendButton.disabled) {
    document.getElementById('duel-backup-status').textContent = game?._record
      ? 'Terminez la décision ou attendez la fin de l’action pour quitter.'
      : 'Sauvegarde indisponible. Gardez cette page ouverte.';
  }
}

if (settingsModal && settingsBtn && closeSettingsBtn && inputCardBack) {
  settingsBtn.addEventListener('click', () => {
    duelPresentationSettings?.refresh();
    inputCardBack.value = safeCardBackUrl(readStoredValue('custom_card_back', ''));
    inputCardBack.removeAttribute('aria-invalid');
    if (realEnvironmentSelect) {
      realEnvironmentSelect.value = realBaseEnvironmentId;
    }
    syncSuspendButton();
    if (!suspendButton.disabled) persistActiveDuel(game._record);
    openDialog(settingsModal, inputCardBack);
  });

  presetBackButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      inputCardBack.value = btn.dataset.url;
    });
  });

  closeSettingsBtn.addEventListener('click', () => {
    const requestedUrl = inputCardBack.value.trim();
    const validatedUrl = requestedUrl ? safeCardBackUrl(requestedUrl) : '';
    if (requestedUrl && !validatedUrl) {
      inputCardBack.setAttribute('aria-invalid', 'true');
      announceStatus("Choisissez une image disponible avec une adresse HTTP ou HTTPS.");
      inputCardBack.focus();
      return;
    }

    writeStoredValue('custom_card_back', validatedUrl);
    realBaseEnvironmentId = realEnvironmentSelect?.value === 'cave'
      ? 'cave'
      : 'clearing';
    writeStoredValue(STORAGE_KEYS.realBaseEnvironment, realBaseEnvironmentId);
    duelViewController?.setEnvironmentOptions({ baseEnvironmentId: realBaseEnvironmentId });
    inputCardBack.removeAttribute('aria-invalid');
    closeDialog(settingsModal);
    announceStatus('Dos de carte appliqué.');
    if (game) {
      updateUI(game);
    }
  });
}

commentaryToggleBtn?.addEventListener('click', () => {
  voiceCommentaryPreferred = !voiceCommentaryPreferred;
  speechAnnouncerEnabled = voiceCommentaryPreferred && !uiMuted;
  writeStoredValue(STORAGE_KEYS.voiceCommentary, String(voiceCommentaryPreferred));
  if (!speechAnnouncerEnabled) window.speechSynthesis?.cancel?.();
  updateCommentaryControl();
  announceStatus(
    voiceCommentaryPreferred
      ? 'Commentaire vocal activé.'
      : 'Commentaire vocal désactivé.'
  );
});

// The three presentations share the exact same DuelGame instance.  Only the
// immersive decorative layer is lazy-loaded when "Vue Réelle" is requested.
const toggleViewBtn = document.getElementById('btn-toggle-view');
const boardEl = document.getElementById('duel-board');
duelViewController = new DuelViewController({
  buttonElement: toggleViewBtn,
  boardElement: boardEl,
  gameState: game,
  environmentOptions: { baseEnvironmentId: realBaseEnvironmentId },
  onModeChange: mode => {
    updateResponsiveBoardScale();
    boardDecision.refresh();
    playSummon();
    const messages = {
      compact: 'Vue Compacte activée.',
      arena: 'Vue Arène activée : le plateau et les hologrammes sont espacés.',
      real: 'Vue Réelle 3D activée : vous êtes derrière votre console, face à l’adversaire.'
    };
    addLogEntry(messages[mode] || 'Vue du duel modifiée.', 'system');
    announceStatus(messages[mode] || 'Vue du duel modifiée.');
  },
  onError: error => {
    console.error('Vue Réelle indisponible :', error);
    addLogEntry('La Vue Réelle est indisponible. La vue classique reste jouable.', 'danger');
    announceStatus('Vue Réelle indisponible. Retour à la vue précédente.');
  }
});

// Next Phase button
const nextPhaseBtn = document.getElementById('btn-next-phase');
const endTurnBtn = document.getElementById('btn-end-turn');
const pendulumSummonBtn = document.getElementById('btn-pendulum-summon');
const pendulumStatus = document.getElementById('pendulum-status');
pendulumSummonBtn?.addEventListener('click', async () => {
  if (!game || game.isResolvingAction) return;
  const summoned = await game.performPendulumSummon('player');
  if (!summoned) {
    announceStatus('Aucune Invocation Pendule légale n’est actuellement disponible.');
  }
});
function choosePhase(command) {
  const blocked = Boolean(activeDialog || pendingDecisionResolver || document.body.classList.contains('duel-ended'));
  return requestDuelPhase(game, command, blocked);
}

nextPhaseBtn.addEventListener('click', () => choosePhase('next'));
endTurnBtn?.addEventListener('click', () => choosePhase('end'));
for (const phase of ['battle', 'main2', 'end']) {
  document.getElementById(`phase-${phase}`).addEventListener('click', () => choosePhase(phase));
}

let inspectorRequest = 0;

// Only board cards available to the human, their own hand / Extra Deck,
// public piles and cards they can inspect in their own banished pile.
function findLiveCardByUid(uid) {
  if (!game || !uid) return null;
  const boardCard = findPublicBoardCard(game, uid);
  if (boardCard) return boardCard;
  const local = [
    game.playerHand, game.playerMonsters, game.playerSpells, [game.playerFieldSpell],
    (game.extraMonsterZones || []).filter(entry => entry?.controllerId === 'player').map(entry => entry.card),
    game.playerBanished, game.playerExtraDeck
  ];
  const visiblePiles = [
    game.playerGraveyard, game.opponentGraveyard, game.opponentBanished,
    game.playerFaceUpExtraDeck, game.opponentFaceUpExtraDeck
  ];
  return local.flat().find(card => card && String(card.uid) === uid)
    ?? visiblePiles.flat().find(card => card && !card.isSetFaceDown && String(card.uid) === uid)
    ?? null;
}

async function inspectVisibleCard(target) {
  const closestInspectable = target.closest?.(
    '.card-entity[data-card-visible="true"], .monster-hologram-entity[data-card-visible="true"]'
  );
  const inspectable = closestInspectable || (
    target.matches?.('.card-zone')
      ? target.querySelector(
        '.card-entity[data-card-visible="true"], .monster-hologram-entity[data-card-visible="true"]'
      )
      : null
  );
  if (!inspectable?.dataset.id) return;

  const { uid, id } = inspectable.dataset;
  if (uid) {
    // Never request a network fallback for a departed or now concealed instance.
    const liveCard = findLiveCardByUid(uid);
    updateInspector(liveCard && String(liveCard.id) === id ? liveCard : null);
    return;
  }

  const request = ++inspectorRequest;
  const card = verifiedPlayableCard(id, nativeCatalogueToolkit, nativeCatalogueResources);
  if (card && request === inspectorRequest && inspectable.isConnected
    && inspectable.dataset.cardVisible === 'true' && inspectable.dataset.id === id) updateInspector(card);
}

document.addEventListener('mouseover', event => inspectVisibleCard(event.target));
document.addEventListener('focusin', event => inspectVisibleCard(event.target));
document.addEventListener('pointerup', event => inspectVisibleCard(event.target));
document.querySelectorAll('.field-zone').forEach(zone => {
  zone.setAttribute('role', 'button');
  zone.tabIndex = -1;
  zone.setAttribute('aria-disabled', 'true');
  zone.addEventListener('click', () => inspectVisibleCard(zone));
  zone.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      inspectVisibleCard(zone);
    }
  });
});

// Premade decks definition
const SANDBOX_PREMADE_DECKS = {
  kaiba: {
    main: [
      '89631139', '89631139', '89631139', // Blue-Eyes
      '13039848', '13039848', '13039848', // Giant Soldier
      '88819587', '88819587', '88819587', // Baby Dragon
      '83764718', '83764718', '83764718', // Reborn
      '12580477', '12580477', '12580477', // Raigeki
      '55144522', '55144522', '55144522', // Pot of Greed
      '04206964', '04206964', '04206964', // Trap Hole
      '91152256', '91152256', '91152256', // Celtic Guardian
      '63977008', '63977008', '63977008', // Junk Synchron
      '40640057', '40640057', '40640057', // Kuriboh
      '44095762', '44095762', '44095762', // Mirror Force
      '70781052', '70781052', '70781052', // Summoned Skull
      '46986414', '46986414', // Dark Magician
      '38033121', '38033121' // Dark Magician Girl
    ],
    extra: ['23995346', '44508094', '31924889', '84013237', '77637979']
  },
  yugi: {
    main: [
      '46986414', '46986414', '46986414', // Dark Magician
      '38033121', '38033121', '38033121', // DM Girl
      '40640057', '40640057', '40640057', // Kuriboh
      '91152256', '91152256', '91152256', // Celtic Guardian
      '83764718', '83764718', '83764718', // Reborn
      '55144522', '55144522', '55144522', // Pot
      '04206964', '04206964', '04206964', // Trap Hole
      '13039848', '13039848', '13039848', // Giant Soldier
      '63977008', '63977008', '63977008', // Junk Synchron
      '12580477', '12580477', '12580477', // Raigeki
      '44095762', '44095762', '44095762', // Mirror Force
      '70781052', '70781052', '70781052', // Summoned Skull
      '71625222', '71625222', // Time Wizard
      '88819587', '88819587' // Baby Dragon
    ],
    extra: ['31924889', '84013237', '77637979']
  },
  joey: {
    main: [
      '74677422', '74677422', '74677422', // Red-Eyes
      '71625222', '71625222', '71625222', // Time Wizard
      '88819587', '88819587', '88819587', // Baby Dragon
      '91152256', '91152256', '91152256', // Celtic Guardian
      '44095762', '44095762', '44095762', // Mirror Force
      '04206964', '04206964', '04206964', // Trap Hole
      '55144522', '55144522', '55144522', // Pot
      '83764718', '83764718', '83764718', // Reborn
      '13039848', '13039848', '13039848', // Giant Soldier
      '40640057', '40640057', '40640057', // Kuriboh
      '70781052', '70781052', '70781052', // Summoned Skull
      '38033121', '38033121', '38033121', // Dark Magician Girl
      '63977008', '63977008', // Junk Synchron
      '12580477', '12580477' // Raigeki
    ],
    extra: ['84013237', '77637979']
  }
};

// Legal Advanced-format presets built only from locally supported cards.
// Signature cards stay with their canonical Duel Monsters owner where the
// current pool permits it; generic cards complete the 40-card minimum.
const PREMADE_DECKS = {
  kaiba: {
    main: [
      '89631139', '89631139', '89631139', // Blue-Eyes White Dragon
      '05053103', '05053103', '05053103', // Battle Ox
      '97590747', '97590747', '97590747', // La Jinn
      '14898066', '14898066', '14898066', // Vorse Raider
      '66602787', '66602787', '26202165', // Saggi and Sangan search support
      '13039848', '13039848', '54652250', // defensive neutral and Flip destruction
      '48305365', '48305365', '81777047', // Axe Raider and Luminous Spark
      '49791927', '49791927', '50913601', // Tiger Axe and Mountain
      '24094653', '24094653', '24094653', // Polymerization
      '12580477', // Raigeki
      '05318639', '14087893', // Quick-Play interaction: MST and Book of Moon
      '44095762', '44095762', '44095762', // Mirror Force
      '04206964', '04206964', '04206964', // Trap Hole
      '83764718', // Monster Reborn — Limited 1
      '88819587', '88819587', '31560081' // Dragon support and Flip spell recovery
    ],
    extra: ['23995346', '84013237', '77637979'],
    side: ['40640057', '71625222', '46986414', '15025844', '70781052']
  },
  yugi: {
    main: [
      '46986414', '46986414', '46986414', // Dark Magician
      '38033121', '38033121', '38033121', // Dark Magician Girl
      '40640057', '40640057', '26202165', // Kuriboh and Sangan search support
      '91152256', '91152256', '91152256', // Celtic Guardian
      '13039848', '81380218', '54652250', // Giant Soldier, Chorus and Flip destruction
      '15025844', '15025844', '31560081', // Mystical Elf and Magician of Faith
      '05405694', '05405694', // Black Luster Soldier
      '55761792', '55761792', // Black Luster Ritual
      '94415058', '94415058', // Stargazer Magician
      '20409757', '20409757', // Timegazer Magician
      '06368038', '18161786', // Gaia and Mystic Plasma Zone
      '70781052', '70781052', // Summoned Skull
      '12580477', // Raigeki
      '05318639', '14087893', // Quick-Play interaction: MST and Book of Moon
      '44095762', '44095762', '44095762', // Mirror Force
      '04206964', '04206964', '04206964', // Trap Hole
      '83764718' // Monster Reborn — Limited 1
    ],
    extra: ['84013237', '77637979'],
    side: ['05053103', '97590747', '14898066', '66602787', '88819587']
  },
  joey: {
    main: [
      '74677422', '74677422', '74677422', // Red-Eyes Black Dragon
      '71625222', '71625222', '71625222', // Time Wizard
      '88819587', '88819587', '88819587', // Baby Dragon
      '48305365', '48305365', '48305365', // Axe Raider
      '64428736', '64428736', '56594520', // Alligator's Sword and Gaia Power
      '44287299', '44287299', '54652250', // Masaki and Flip destruction
      '49791927', '49791927', '26202165', // Tiger Axe and Sangan search support
      '05053103', '05053103', '86318356', // Battle Ox and Sogen
      '91152256', '91152256', '91152256', // warrior support
      '12580477', // Raigeki
      '05318639', '14087893', // Quick-Play interaction: MST and Book of Moon
      '44095762', '44095762', '44095762', // Mirror Force
      '04206964', '04206964', '04206964', // Trap Hole
      '83764718', // Monster Reborn — Limited 1
      '13039848', '13039848', '31560081' // defensive neutral and Flip spell recovery
    ],
    extra: ['84013237', '77637979'],
    side: ['40640057', '46986414', '38033121', '15025844', '97590747']
  }
};

let selectedGameMode = ['sandbox', 'native'].includes(readStoredValue(STORAGE_KEYS.gameMode))
  ? readStoredValue(STORAGE_KEYS.gameMode)
  : 'strict';
let nativeCatalogueResources = null;
let nativeCatalogueToolkit = null;
let nativeCataloguePromise = null;
let nativeTcgPolicy = null;
const nativeBuilderOptions = (mode = selectedGameMode) => {
  const options = { native: mode !== 'sandbox', format: mode === 'native' ? 'ALL' : 'TCG',
    resolveCard: id => verifiedPlayableCard(id, nativeCatalogueToolkit, nativeCatalogueResources, mode) };
  if (!nativeCatalogueResources || !nativeCatalogueToolkit) return options;
  return { ...options, ...(mode === 'strict' ? nativeTcgPolicy : {}),
    isSupportedCard: (card, section) => nativeCatalogueToolkit.isSupportedNativeCatalogueCard(nativeCatalogueResources, card, section),
    getCopyIdentity: mode === 'strict' ? nativeTcgPolicy.getCopyIdentity
      : card => nativeCatalogueToolkit.getNativeCardCopyIdentity(nativeCatalogueResources, card) };
};
const activeLibraryTemplates = () => {
  if (selectedGameMode === 'sandbox') return [...STARTER_CARDS, ...EXTRA_DECK_CARDS];
  const query = document.getElementById('builder-card-search')?.value.trim();
  if (!nativeCatalogueResources || !query) return NATIVE_CARDS;
  return builderMatches(nativeCatalogueToolkit,nativeCatalogueResources,query,selectedGameMode === 'strict');
};

async function ensureNativeCatalogue() {
  if (nativeCatalogueResources) return nativeCatalogueResources;
  if (nativeCataloguePromise) return nativeCataloguePromise;
  nativeCataloguePromise = (async () => {
    const [toolkit, resources] = await Promise.all([
      import('./src/core/native/NativeCardCatalogue.js'), loadNativeCardResources(), loadJapaneseNames()
    ]);
    nativeCatalogueToolkit = toolkit;
    nativeCatalogueResources = resources;
    nativeTcgPolicy = createTcgFormatPolicy(resources);
    for (const id of [...NATIVE_CARDS.map(card => card.id), ...customDeckMainIds, ...customDeckExtraIds, ...customDeckSideIds]) {
      const card = toolkit.createNativeTcgCardTemplate(resources, id) ?? toolkit.createNativeCardTemplate(resources, id);
      if (card) {
        knownCardTemplates.set(String(id), card);
        knownCardTemplates.set(String(card.id), card);
        canonicalCardTemplates.set(normalizeStrictCardId(id), card);
        canonicalCardTemplates.set(normalizeStrictCardId(card.id), card);
      }
    }
    return resources;
  })();
  try { return await nativeCataloguePromise; }
  finally { nativeCataloguePromise = null; }
}
let selectedAiDifficulty = ['easy', 'normal', 'hard'].includes(readStoredValue(STORAGE_KEYS.difficulty))
  ? readStoredValue(STORAGE_KEYS.difficulty)
  : 'normal';
let selectedDuelSeries = readStoredValue(STORAGE_KEYS.duelSeries) === 'match'
  ? 'match'
  : 'single';
if (selectedDuelSeries === 'match' && selectedGameMode !== 'strict') selectedGameMode = 'strict';
let currentSelectedDeckId = 'kaiba';

function isTemplateExtraDeckCard(card) {
  return Boolean(
    card?.belongsInExtraDeck
    || card?.extra_type
    || /Fusion|Synchro|Xyz|Link/i.test(card?.type || '')
  );
}

const knownCardTemplates = new Map(
  NATIVE_CARDS.map(template => [String(template.id), template])
);

const canonicalCardTemplates = new Map(
  NATIVE_CARDS.map(template => [normalizeStrictCardId(template.id), template])
);

function canonicalCustomDeckIds(ids) {
  return (Array.isArray(ids) ? ids : []).flatMap(id => {
    if (!['number', 'string'].includes(typeof id) || !/^\d{1,9}$/.test(id) || Number(id) === 0) return [];
    const template = canonicalCardTemplates.get(normalizeStrictCardId(id));
    return [template ? String(template.id) : normalizeStrictCardId(id)];
  });
}

function normalizeCustomDeckIds(mainIds, extraIds) {
  // Keep unresolved and misplaced entries visible for removal. Validation
  // must reject an invalid deck instead of silently launching a shorter one.
  return { main: canonicalCustomDeckIds(mainIds), extra: canonicalCustomDeckIds(extraIds) };
}

const savedCustomDeck = readStoredJson(STORAGE_KEYS.customDeck, { main: [], extra: [] });
const normalizedSavedCustomDeck = normalizeCustomDeckIds(savedCustomDeck.main, savedCustomDeck.extra);
let customDeckMainIds = normalizedSavedCustomDeck.main;
let customDeckExtraIds = normalizedSavedCustomDeck.extra;
let customDeckSideIds = canonicalCustomDeckIds(savedCustomDeck.side);
if (
  JSON.stringify(savedCustomDeck.main || []) !== JSON.stringify(customDeckMainIds)
  || JSON.stringify(savedCustomDeck.extra || []) !== JSON.stringify(customDeckExtraIds)
  || JSON.stringify(savedCustomDeck.side || []) !== JSON.stringify(customDeckSideIds)
) {
  writeStoredValue(STORAGE_KEYS.customDeck, JSON.stringify({ ...normalizedSavedCustomDeck, side: customDeckSideIds }));
}
function readDuelStatistics() {
  const storedStatistics = readStoredJson(STORAGE_KEYS.statistics, {});
  return {
    duels: Math.max(0, Number(storedStatistics.duels) || 0),
    wins: Math.max(0, Number(storedStatistics.wins) || 0),
    losses: Math.max(0, Number(storedStatistics.losses) || 0),
    draws: Math.max(0, Number(storedStatistics.draws) || 0),
    reasons: {
      lp_zero: Math.max(0, Number(storedStatistics.reasons?.lp_zero) || 0),
      deck_out: Math.max(0, Number(storedStatistics.reasons?.deck_out) || 0),
      exodia: Math.max(0, Number(storedStatistics.reasons?.exodia) || 0),
      surrender: Math.max(0, Number(storedStatistics.reasons?.surrender) || 0),
      draw: Math.max(0, Number(storedStatistics.reasons?.draw) || 0),
      other: Math.max(0, Number(storedStatistics.reasons?.other) || 0)
    },
    last: storedStatistics.last && typeof storedStatistics.last === 'object'
      ? storedStatistics.last
      : null
  };
}
let duelStatistics = readDuelStatistics();

function getDuelistAvatarContext() {
  return {
    statistics: duelStatistics,
    campaignProgress: campaignController.progress,
    earnedAvatarIds: duelistAvatarProfile?.earnedAvatarIds || []
  };
}

function persistDuelistAvatarProfile() {
  if (duelistAvatarStorageBlocked) return false;
  return writeStoredValue(STORAGE_KEYS.duelistAvatar, JSON.stringify(duelistAvatarProfile));
}

function synchronizeDuelistAvatarAppearance(opponentAvatarId = currentOpponentAvatarId) {
  const playerAvatar = getDuelistAvatar(duelistAvatarProfile?.selectedAvatarId)
    || getDuelistAvatar(DEFAULT_DUELIST_AVATAR_ID);
  const opponentAvatar = getDuelistAvatar(opponentAvatarId) || getDuelistAvatar('kaiba');
  currentOpponentAvatarId = opponentAvatar.id;
  const identities = { playerAvatarId: playerAvatar.id, opponentAvatarId: opponentAvatar.id };
  duelViewController?.setDuelistAvatars?.(identities);
  const playerLabel = document.getElementById('player-label');
  if (playerLabel) {
    playerLabel.textContent = `${playerAvatar.name.toLocaleUpperCase('fr')} (VOUS)`;
    playerLabel.setAttribute('data-avatar-id', playerAvatar.id);
    playerLabel.setAttribute('title', playerAvatar.name);
  }
  return identities;
}

function refreshDuelistAvatarUnlocks({ persist = true } = {}) {
  const previousSelection = duelistAvatarProfile?.selectedAvatarId;
  const result = collectDuelistAvatarUnlocks(duelistAvatarProfile, getDuelistAvatarContext());
  duelistAvatarProfile = result.profile;
  const state = getDuelistAvatarUnlockState(duelistAvatarProfile.selectedAvatarId, getDuelistAvatarContext());
  const selectionChanged = !state.unlocked;
  if (selectionChanged) duelistAvatarProfile = { ...duelistAvatarProfile, selectedAvatarId: DEFAULT_DUELIST_AVATAR_ID };
  if (previousSelection !== duelistAvatarProfile.selectedAvatarId) duelistAvatarSelectionRevision += 1;
  if (persist && (result.newlyUnlocked.length || selectionChanged)) persistDuelistAvatarProfile();
  duelistAvatarPicker?.render();
  synchronizeDuelistAvatarAppearance();
  return result.newlyUnlocked;
}

function chooseHumanDuelistAvatar(id) {
  const choice = selectDuelistAvatar(duelistAvatarProfile, id, getDuelistAvatarContext());
  if (!choice.accepted) return choice;
  duelistAvatarProfile = choice.profile;
  duelistAvatarSelectionRevision += 1;
  // Explicitly choosing an avatar replaces only this cosmetic preference.
  duelistAvatarStorageBlocked = false;
  const saved = persistDuelistAvatarProfile();
  synchronizeDuelistAvatarAppearance();
  const message = saved
    ? `Avatar ${getDuelistAvatar(id).name} sélectionné et enregistré.`
    : 'Avatar sélectionné pour cette session. Le navigateur a refusé la sauvegarde locale.';
  announceStatus(message);
  return { ...choice, saved, message };
}

async function importDuelistAvatarCollection(file) {
  const generation = ++duelistAvatarImportGeneration;
  const selectionRevision = duelistAvatarSelectionRevision;
  const refused = message => ({ accepted: false, message });
  let raw;
  try {
    if (!file || !Number.isSafeInteger(file.size) || file.size < 1 || file.size > 64000 || typeof file.text !== 'function') {
      return refused('Import refusé : choisissez une collection JSON de moins de 64 ko.');
    }
    raw = await file.text();
  } catch {
    return refused('Import refusé : le fichier n’a pas pu être lu.');
  }
  if (generation !== duelistAvatarImportGeneration || selectionRevision !== duelistAvatarSelectionRevision) {
    return refused('Import annulé : un choix plus récent a été conservé.');
  }
  const result = mergeDuelistAvatarProfiles(duelistAvatarProfile, raw, getDuelistAvatarContext());
  if (!result.accepted) return refused('Import refusé : cette collection est invalide ou incompatible.');
  duelistAvatarProfile = result.profile;
  duelistAvatarSelectionRevision += 1;
  duelistAvatarStorageBlocked = false;
  const saved = persistDuelistAvatarProfile();
  synchronizeDuelistAvatarAppearance();
  const message = saved
    ? `Collection importée et avatar ${getDuelistAvatar(result.profile.selectedAvatarId).name} sélectionné.`
    : 'Collection importée pour cette session. Le navigateur a refusé la sauvegarde locale.';
  announceStatus(message);
  return { ...result, saved, message };
}

function exportDuelistAvatarCollection() {
  let downloadUrl;
  let link;
  try {
    const checked = validateDuelistAvatarProfile(duelistAvatarProfile);
    if (!checked.valid) return { accepted: false, message: 'Export refusé : la collection est invalide.' };
    const blob = new Blob([JSON.stringify(checked.profile, null, 2)], { type: 'application/json' });
    downloadUrl = URL.createObjectURL(blob);
    link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `ygo-avatars-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    return { accepted: true, message: 'Collection exportée.' };
  } catch {
    return { accepted: false, message: 'Le navigateur n’a pas pu exporter la collection.' };
  } finally {
    link?.remove();
    if (downloadUrl) setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
  }
}

function initializeDuelistAvatarSelection() {
  const checked = validateDuelistAvatarProfile(readStoredValue(STORAGE_KEYS.duelistAvatar));
  duelistAvatarProfile = checked.profile;
  duelistAvatarStorageBlocked = !checked.valid;
  refreshDuelistAvatarUnlocks();
  const rootElement = document.getElementById('duelist-avatar-picker-root');
  const dialogElement = document.getElementById('duelist-avatar-modal');
  if (!rootElement || !dialogElement) return;
  duelistAvatarPicker = new DuelistAvatarPicker({
    rootElement, dialogElement,
    getProfile: () => duelistAvatarProfile,
    getContext: getDuelistAvatarContext,
    onSelect: chooseHumanDuelistAvatar,
    onExport: exportDuelistAvatarCollection,
    onImport: importDuelistAvatarCollection,
    openDialog: (dialog, focus) => {
      refreshDuelistAvatarUnlocks();
      duelistAvatarReturnDialog = activeDialog;
      openDialog(dialog, focus);
    },
    closeDialog: dialog => {
      const ownedDialog = activeDialog === dialog;
      const returnDialog = duelistAvatarReturnDialog;
      duelistAvatarReturnDialog = null;
      closeDialog(dialog, { restoreFocus: false });
      if (ownedDialog && returnDialog && returnDialog !== dialog) {
        const focusId = returnDialog.id === 'start-modal' ? 'duelist-avatar-open' : 'btn-settings-avatars';
        openDialog(returnDialog, document.getElementById(focusId));
      }
    }
  });
  document.getElementById('btn-settings-avatars')?.addEventListener('click', () => duelistAvatarPicker.open());
}

initializeDuelistAvatarSelection();

// Setup choice selector interaction
const choiceCards = document.querySelectorAll('.deck-choice-card');
const deckBuilderSec = document.getElementById('deck-builder-section');
const gameModeInputs = document.querySelectorAll('input[name="game-mode"]');
const difficultyInputs = document.querySelectorAll('input[name="ai-difficulty"]');
const duelSeriesInputs = document.querySelectorAll('input[name="duel-series"]');
const modeDescription = document.getElementById('mode-description');
const sandboxPanel = document.getElementById('sandbox-panel');
const statisticsDisplay = document.getElementById('duel-statistics');

function saveCustomDeck() {
  const normalized = normalizeCustomDeckIds(customDeckMainIds, customDeckExtraIds);
  customDeckMainIds = normalized.main;
  customDeckExtraIds = normalized.extra;
  customDeckSideIds = canonicalCustomDeckIds(customDeckSideIds);
  const saved = writeStoredValue(STORAGE_KEYS.customDeck, JSON.stringify({
    main: customDeckMainIds,
    extra: customDeckExtraIds,
    side: customDeckSideIds
  }));
  if (!saved) {
    announceStatus('Le navigateur a refusé la sauvegarde locale du Deck. Il reste utilisable pour cette session.');
  }
  return saved;
}

function renderDuelStatistics() {
  if (!statisticsDisplay) return;
  const drawText = duelStatistics.draws > 0 ? ` · ${duelStatistics.draws} nul` : '';
  statisticsDisplay.textContent = `${duelStatistics.duels} duel${duelStatistics.duels > 1 ? 's' : ''}`
    + ` · ${duelStatistics.wins} victoire${duelStatistics.wins > 1 ? 's' : ''}`
    + ` · ${duelStatistics.losses} défaite${duelStatistics.losses > 1 ? 's' : ''}${drawText}`;
  if (duelStatistics.last?.reasonLabel) {
    statisticsDisplay.textContent += ` · Dernière fin : ${duelStatistics.last.reasonLabel}`;
  }
}

function selectDeckChoice(card) {
  if (!card || card.disabled) return;
  choiceCards.forEach(choice => {
    choice.classList.toggle('active', choice === card);
    choice.setAttribute('aria-pressed', choice === card ? 'true' : 'false');
  });

  currentSelectedDeckId = card.dataset.deckId;
  const isCustom = currentSelectedDeckId === 'custom';
  deckBuilderSec.classList.toggle('hidden', !isCustom);
  if (isCustom) {
    initDeckBuilderUI();
  } else {
    startBtn.disabled = false;
    startBtn.setAttribute('aria-disabled', 'false');
  }
}

function updateModeControls() {
  gameModeInputs.forEach(input => {
    input.checked = input.value === selectedGameMode;
  });
  difficultyInputs.forEach(input => {
    input.checked = input.value === selectedAiDifficulty;
  });
  duelSeriesInputs.forEach(input => {
    input.checked = input.value === selectedDuelSeries;
  });

  const strictMode = selectedGameMode === 'strict';
  const sandboxMode = selectedGameMode === 'sandbox';
  const matchMode = selectedDuelSeries === 'match';
  const timeOption = document.getElementById('match-time-limit');
  if (timeOption) timeOption.disabled = !matchMode;
  const sandboxModeInput = document.querySelector('input[name="game-mode"][value="sandbox"]');
  const nativeModeInput = document.querySelector('input[name="game-mode"][value="native"]');
  if (nativeModeInput) nativeModeInput.disabled = matchMode;
  if (sandboxModeInput) {
    sandboxModeInput.disabled = matchMode;
    sandboxModeInput.setAttribute('aria-disabled', matchMode ? 'true' : 'false');
    sandboxModeInput.setAttribute('aria-describedby', 'mode-description');
  }
  const customChoice = document.querySelector('.deck-choice-card[data-deck-id="custom"]');
  if (customChoice) {
    customChoice.disabled = false;
    customChoice.classList.remove('hidden');
    customChoice.setAttribute('aria-hidden', 'false');
  }

  if (currentSelectedDeckId === 'custom') initDeckBuilderUI();

  if (sandboxPanel) {
    sandboxPanel.classList.toggle('hidden', !sandboxMode);
    sandboxPanel.setAttribute('aria-hidden', sandboxMode ? 'false' : 'true');
  }
  const sandboxSearchInput = document.getElementById('search-input');
  if (sandboxSearchInput) {
    sandboxSearchInput.disabled = !sandboxMode;
    sandboxSearchInput.setAttribute('aria-disabled', sandboxMode ? 'false' : 'true');
  }

  if (modeDescription) {
    modeDescription.textContent = game?.ridingProfile?game.ridingProfile.label+' · règles anime MR1 · 4 000 LP · compteurs et effets natifs.':strictMode
      ? (matchMode
        ? 'Match TCG Advanced : Side Deck, choix du premier joueur et premier à deux victoires.'
        : 'TCG Advanced : catalogue natif et liste complète des cartes interdites, limitées et semi-limitées.')
      : selectedGameMode === 'native' ? 'Le Duel libre inclut les 344 Terrains du catalogue. Jusqu’à trois exemplaires par nom et 40 à 60 cartes dans le Main Deck.' : 'Anime Sandbox : recherche par nom ou numéro parmi les cartes du catalogue. Certains effets sont simplifiés.';
  }
}

gameModeInputs.forEach(input => {
  input.addEventListener('change', () => {
    if (!input.checked) return;
    selectedGameMode = ['sandbox', 'native'].includes(input.value) ? input.value : 'strict';
    writeStoredValue(STORAGE_KEYS.gameMode, selectedGameMode);
    updateModeControls();
    announceStatus(selectedGameMode === 'strict' ? 'Mode TCG Advanced strict sélectionné.' : selectedGameMode === 'native' ? 'Duel libre avec tous les Terrains sélectionné.' : 'Mode Anime Sandbox sélectionné.');
  });
});

difficultyInputs.forEach(input => {
  input.addEventListener('change', () => {
    if (!input.checked) return;
    selectedAiDifficulty = ['easy', 'hard'].includes(input.value) ? input.value : 'normal';
    writeStoredValue(STORAGE_KEYS.difficulty, selectedAiDifficulty);
    announceStatus(`Difficulté ${input.parentElement.textContent.trim()} sélectionnée.`);
  });
});

const matchTimeOption = document.getElementById('match-time-limit');
if (matchTimeOption) {
  matchTimeOption.checked = readStoredValue(STORAGE_KEYS.matchTimeLimit) === 'true';
  matchTimeOption.addEventListener('change', () => {
    writeStoredValue(STORAGE_KEYS.matchTimeLimit, String(matchTimeOption.checked));
  });
}

duelSeriesInputs.forEach(input => {
  input.addEventListener('change', () => {
    if (!input.checked) return;
    selectedDuelSeries = input.value === 'match' ? 'match' : 'single';
    if (selectedDuelSeries === 'match' && selectedGameMode !== 'strict') {
      selectedGameMode = 'strict';
      writeStoredValue(STORAGE_KEYS.gameMode, selectedGameMode);
    }
    writeStoredValue(STORAGE_KEYS.duelSeries, selectedDuelSeries);
    updateModeControls();
    announceStatus(
      selectedDuelSeries === 'match'
        ? 'Format Match officiel, premier à deux victoires, sélectionné.'
        : 'Format Duel unique sélectionné.'
    );
  });
});

choiceCards.forEach(card => {
  card.addEventListener('click', () => {
    selectDeckChoice(card);
  });
});

bindDeckExchange(document.getElementById('ydk-panel'), {
  ready:ensureNativeCatalogue,
  resolve:id => nativeCatalogueToolkit.createNativeCardTemplate(nativeCatalogueResources,id),
  read:getCustomDeckCards,
  stored:() => readStoredValue(STORAGE_KEYS.customDeck),
  context:() => ({mode:selectedGameMode, options:nativeBuilderOptions()}),
  replace:deck => {
    const ids = cards => cards.map(card => {
      knownCardTemplates.set(String(card.id), card);
      canonicalCardTemplates.set(normalizeStrictCardId(card.id), card);
      return String(card.id);
    });
    customDeckMainIds = ids(deck.mainDeck);
    customDeckExtraIds = ids(deck.extraDeck);
    customDeckSideIds = ids(deck.sideDeck);
    document.getElementById('builder-add-to-side').checked = false;
    const saved = saveCustomDeck();
    initDeckBuilderUI();
    return saved;
  }
});

document.getElementById('builder-add-to-side')?.addEventListener('change', initDeckBuilderUI);
document.querySelectorAll('[data-builder-preset]').forEach(button => {
  button.addEventListener('click', () => {
    const collection = selectedGameMode !== 'sandbox' ? PREMADE_DECKS : SANDBOX_PREMADE_DECKS;
    const preset = collection[button.dataset.builderPreset];
    if (!preset) return;
    customDeckMainIds = [...preset.main];
    customDeckExtraIds = [...preset.extra];
    customDeckSideIds = [...(preset.side || [])];
    saveCustomDeck();
    initDeckBuilderUI();
    announceStatus(`Deck personnalisé remplacé par le preset ${button.dataset.builderPreset.toUpperCase()}.`);
  });
});

function importSealedDeck(batch) {
  const cards = batch.cards.map(({id}) => canonicalCardTemplates.get(normalizeStrictCardId(id)));
  const deck = {mainDeck:cards.slice(0, batch.mainCount), extraDeck:cards.slice(batch.mainCount), sideDeck:[]};
  if (!batch.deck || cards.some(c => !c)) return 'Ce Deck est indisponible.';
  const validation = validateCustomDeck(deck, 'strict', nativeBuilderOptions('strict'));
  if (!validation.valid) return validation.message;
  selectedGameMode = 'strict';
  writeStoredValue(STORAGE_KEYS.gameMode, selectedGameMode);
  customDeckMainIds = deck.mainDeck.map(card => String(card.id));
  customDeckExtraIds = deck.extraDeck.map(card => String(card.id));
  customDeckSideIds = [];
  document.getElementById('builder-add-to-side').checked = false;
  saveCustomDeck();
  updateModeControls();
  selectDeckChoice(document.querySelector('[data-deck-id="custom"]'));
  return null;
}

function addSealedCard(id, isCurrent) {
  return addCatalogueCard(id, isCurrent, 'strict');
}

function addFieldCard(id, isCurrent) {
  return addCatalogueCard(id, isCurrent, selectedGameMode === 'native' ? 'native' : 'strict');
}

async function addCatalogueCard(id, isCurrent, mode) {
  await ensureNativeCatalogue();
  if (!isCurrent()) return;
  const free = mode === 'native';
  const card = free ? nativeCatalogueToolkit.createNativeCardTemplate(nativeCatalogueResources, id)
    : nativeCatalogueToolkit.createNativeTcgCardTemplate(nativeCatalogueResources, id);
  if (!card || (free && !card.isFieldSpell)) return free ? 'Terrain indisponible.' : 'Cette carte est indisponible en TCG.';
  const extra = isTemplateExtraDeckCard(card);
  const permission = canAddDeckBuilderCard(getCustomDeckCards(), card, extra ? 'extraDeck' : 'mainDeck',
    mode, nativeBuilderOptions(mode));
  if (!permission.allowed) return permission.message;
  knownCardTemplates.set(String(card.id), card);
  canonicalCardTemplates.set(normalizeStrictCardId(card.id), card);
  (extra ? customDeckExtraIds : customDeckMainIds).push(String(card.id));
  const saved = saveCustomDeck();
  if (currentSelectedDeckId === 'custom') initDeckBuilderUI();
  return (extra ? 'Carte ajoutée à l’Extra Deck' : 'Carte ajoutée au Main Deck')
    + (saved ? ' personnalisé.' : ' pour cette session uniquement.');
}

function getCustomDeckCards() {
  const resolve = ids => ids.map(id => knownCardTemplates.get(id) || { id });
  return {
    mainDeck: resolve(customDeckMainIds),
    extraDeck: resolve(customDeckExtraIds),
    sideDeck: resolve(customDeckSideIds)
  };
}

function builderDestination(template) {
  return document.getElementById('builder-add-to-side')?.checked ? 'sideDeck'
    : isTemplateExtraDeckCard(template) ? 'extraDeck' : 'mainDeck';
}

function updateDeckBuilderLibrary() {
  const deck = getCustomDeckCards();
  const allCards = [...deck.mainDeck, ...deck.extraDeck, ...deck.sideDeck];
  document.querySelectorAll('#library-cards-list [data-card-id]').forEach(button => {
    const template = knownCardTemplates.get(button.dataset.cardId);
    const destination = builderDestination(template);
    const permission = canAddDeckBuilderCard(deck, template, destination, selectedGameMode, nativeBuilderOptions());
    const copyIdentity = nativeBuilderOptions().getCopyIdentity || getDeckCopyIdentity;
    const count = allCards.filter(card => copyIdentity(card) === copyIdentity(template)).length;
    const limit = getDeckBuilderCopyLimit(template, selectedGameMode, nativeBuilderOptions());
    button.disabled = !permission.allowed;
    button.title = permission.allowed ? `${template.name} — ${count}/${limit} copies`
      : permission.message;
    button.setAttribute('aria-label', `Ajouter ${template.name} ${destination === 'sideDeck' ? 'au Side Deck' : 'au deck'}`);
    button.querySelector('.builder-card-count').textContent = limit === 0 ? 'INTERDITE' : `${count}/${limit}`;
  });
}

updateModeControls();
renderDuelStatistics();

// Render the catalog of cards and current custom deck items
function filterDeckBuilderLibrary() {
  const needle = (document.getElementById('builder-card-search')?.value || '').trim().toLocaleLowerCase();
  document.querySelectorAll('#library-cards-list [data-card-id]').forEach(button => {
    const card = knownCardTemplates.get(button.dataset.cardId);
    const kind = document.getElementById('builder-card-filter')?.value || 'all';
    const wrongType = kind === 'field' ? !isFieldSpellCard(card) : kind !== 'all' && card?.card_type !== kind;
    const wrongQuery = Boolean(needle) && !`${card?.name} ${card?.name_en} ${card?.id} ${card?.desc || ''}`.toLocaleLowerCase().includes(needle);
    button.hidden = wrongType || (selectedGameMode !== 'sandbox' && nativeCatalogueResources ? false : wrongQuery);
  });
}
document.getElementById('builder-card-search')?.addEventListener('input', () => {
  if (selectedGameMode !== 'sandbox' && nativeCatalogueResources) initDeckBuilderUI();
  else filterDeckBuilderLibrary();
});
document.getElementById('builder-card-filter')?.addEventListener('change', filterDeckBuilderLibrary);

function renderBuilderCardFace(cardItem, template) {
  const image = template.image_url_cropped || getCardCroppedImageUrl(template.id);
  const print = createCardPrint(template, image);
  if (print) cardItem.appendChild(print);
  else if (image && image !== '/custom-card-back.png') cardItem.style.backgroundImage = `url("${image}")`;
}

function initDeckBuilderUI() {
  const libraryContainer = document.getElementById('library-cards-list');
  libraryContainer.innerHTML = '';

  // Combine all normal starter cards + extra cards for the pool
  const allCardTemplates = activeLibraryTemplates();

  allCardTemplates.forEach(template => {
    knownCardTemplates.set(String(template.id), template);
    canonicalCardTemplates.set(normalizeStrictCardId(template.id), template);
    const cardItem = document.createElement('button');
    cardItem.type = 'button';
    cardItem.className = 'builder-card-item';
    cardItem.dataset.cardId = String(template.id);
    renderBuilderCardFace(cardItem, template);
    const count = document.createElement('span');
    count.className = 'builder-card-count';
    cardItem.appendChild(count);

    // Add event to add to my custom deck
    cardItem.addEventListener('click', () => {
      const destination = builderDestination(template);
      const permission = canAddDeckBuilderCard(getCustomDeckCards(), template, destination, selectedGameMode, nativeBuilderOptions());
      if (!permission.allowed) return announceStatus(permission.message);
      const targetList = destination === 'sideDeck' ? customDeckSideIds
        : destination === 'extraDeck' ? customDeckExtraIds : customDeckMainIds;
      targetList.push(String(template.id));
      saveCustomDeck();
      updateDeckBuilderList();
    });

    libraryContainer.appendChild(cardItem);
  });

  updateDeckBuilderList();
  filterDeckBuilderLibrary();
  const catalogueStatus = document.getElementById('builder-catalogue-status');
  if (selectedGameMode === 'sandbox') {
    const needsCatalogue = [...customDeckMainIds, ...customDeckExtraIds, ...customDeckSideIds]
      .some(id => !knownCardTemplates.has(id));
    if (!nativeCatalogueResources && needsCatalogue) {
      if (catalogueStatus) catalogueStatus.textContent = 'Vérification des cartes du Deck sauvegardé…';
      ensureNativeCatalogue().then(() => {
        if (selectedGameMode === 'sandbox' && currentSelectedDeckId === 'custom') initDeckBuilderUI();
      }).catch(() => {
        if (catalogueStatus) catalogueStatus.textContent = 'Vérification impossible. Retirez les cartes non vérifiées ou réessayez.';
      });
    } else if (catalogueStatus) {
      catalogueStatus.textContent = 'Cartes du mode Sandbox. Les cartes sauvegardées sont vérifiées à partir de leur numéro.';
    }
  } else {
    if (nativeCatalogueResources) {
      const count = selectedGameMode === 'strict'
        ? nativeCatalogueToolkit.getNativeTcgCardCatalogueCount(nativeCatalogueResources)
        : nativeCatalogueToolkit.getNativeCardCatalogueCount(nativeCatalogueResources);
      if (catalogueStatus) catalogueStatus.textContent = `${count.toLocaleString('fr-FR')} cartes ${selectedGameMode === 'strict' ? 'TCG • liste Advanced du ' + listDate : 'avec règles natives • Duel libre'}. Les recherches par nom, effet et édition affichent jusqu’à 100 résultats. Les cartes sans illustration locale utilisent un visuel neutre.`;
    } else {
      if (catalogueStatus) catalogueStatus.textContent = 'Chargement du catalogue et des règles de cartes…';
      if (!nativeCataloguePromise) ensureNativeCatalogue().then(() => {
        if (selectedGameMode !== 'sandbox' && currentSelectedDeckId === 'custom') initDeckBuilderUI();
      }).catch(() => {
        if (catalogueStatus) catalogueStatus.textContent = 'Chargement impossible. Changez de mode puis réessayez.';
      });
    }
  }
}

function updateDeckBuilderList() {
  const normalized = normalizeCustomDeckIds(customDeckMainIds, customDeckExtraIds);
  customDeckMainIds = normalized.main;
  customDeckExtraIds = normalized.extra;
  customDeckSideIds = canonicalCustomDeckIds(customDeckSideIds);
  const deckListContainer = document.getElementById('builder-my-deck-list');
  deckListContainer.innerHTML = '';

  for (const [label, ids] of [
    ['Main Deck', customDeckMainIds], ['Extra Deck', customDeckExtraIds], ['Side Deck', customDeckSideIds]
  ]) {
    const section = document.createElement('section');
    const heading = document.createElement('h3');
    heading.className = 'builder-section-title';
    heading.textContent = `${label} (${ids.length})`;
    section.appendChild(heading);
    const grid = document.createElement('div');
    grid.className = 'builder-cards-grid';
    ids.forEach((id, index) => {
      const template = knownCardTemplates.get(id);
      const cardItem = document.createElement('button');
      cardItem.type = 'button';
      cardItem.className = 'builder-card-item';
      if (template) {
        renderBuilderCardFace(cardItem, template);
        wearFinish?.(cardItem, template.id);
      } else {
        cardItem.classList.add('unverified-code');
        cardItem.textContent = `${id} · ${nativeCatalogueResources ? 'Inconnu' : 'À vérifier'} ×`;
      }
      const title = template?.name ?? `Numéro ${id}`;
      cardItem.title = `${title} (Cliquez pour retirer)`;
      cardItem.setAttribute('aria-label', `Retirer ${title} du ${label}`);
      cardItem.addEventListener('click', () => {
        ids.splice(index, 1);
        saveCustomDeck();
        updateDeckBuilderList();
      });
      grid.appendChild(cardItem);
    });
    section.appendChild(grid);
    deckListContainer.appendChild(section);
  }

  // Update stats
  const totalCount = customDeckMainIds.length;
  document.getElementById('deck-size-val').textContent = `Main: ${totalCount} / Extra: ${customDeckExtraIds.length} / Side: ${customDeckSideIds.length}`;

  const coverage = deckArtwork([...customDeckMainIds,...customDeckExtraIds,...customDeckSideIds]);
  const summary = document.getElementById('builder-image-count');
  const included = coverage.front + coverage.bundled;
  const detail = [included + (included === 1 ? ' incluse' : ' incluses'),
    coverage.personal && coverage.personal + (coverage.personal === 1 ? ' personnelle' : ' personnelles'),
    coverage.missing && coverage.missing + (coverage.missing === 1 ? ' manquante' : ' manquantes'),
    coverage.unknown && coverage.unknown + ' à vérifier'];
  summary.textContent = coverage.total
    ? 'Images · ' + (included + coverage.personal) + ' / ' + coverage.total + (coverage.total === 1 ? ' référence · ' : ' références · ') + detail.filter(Boolean).join(' · ')
    : 'Les images sont comptées une fois par référence.';
  deckArtButton.textContent = coverage.missing ? 'Voir les images manquantes' : 'Voir les images du Deck';
  deckArtButton.hidden = !coverage.total;
  const validityBadge = document.getElementById('deck-validity-badge');
  const validation = validateCustomDeck(getCustomDeckCards(), selectedGameMode, nativeBuilderOptions());
  const customDeckIsValid = validation.valid;
  validityBadge.setAttribute('aria-live', 'polite');
  if (customDeckIsValid) {
    validityBadge.textContent = "Deck valide";
    validityBadge.className = "badge-status success";
  } else {
    validityBadge.textContent = validation.message;
    validityBadge.className = "badge-status danger";
  }
  updateDeckBuilderLibrary();

  if (currentSelectedDeckId === 'custom') {
    startBtn.disabled = !customDeckIsValid;
    startBtn.setAttribute('aria-disabled', customDeckIsValid ? 'false' : 'true');
  }
}

function chooseRandomParticipant() {
  try {
    if (globalThis.crypto?.getRandomValues) {
      const randomValues = new Uint32Array(1);
      globalThis.crypto.getRandomValues(randomValues);
      return randomValues[0] % 2 === 0 ? 'player' : 'opponent';
    }
  } catch {
    // Math.random is an acceptable local fallback for the opening method.
  }
  return Math.random() < 0.5 ? 'player' : 'opponent';
}

async function resolveOpeningFirstPlayer(sessionLabel = 'Duel') {
  const chooser = chooseRandomParticipant();
  if (chooser === 'opponent') {
    return { chooser, firstPlayer: 'opponent' };
  }
  const decision = await requestUiDecision({
    type: 'select-first-player',
    side: 'player',
    title: 'CHOIX DU PREMIER JOUEUR',
    description: `Vous avez remporté la méthode aléatoire. Qui commencera le ${sessionLabel} ?`,
    required: true,
    choices: [
      { value: 'player', label: 'JE COMMENCE' },
      { value: 'opponent', label: "L'ADVERSAIRE COMMENCE" }
    ]
  });
  return {
    chooser,
    firstPlayer: ['player', 'opponent'].includes(decision) ? decision : 'player'
  };
}

/**
 * Initializes the game core
 */
async function initGameInstance(matchLaunch = null, onDuelStarted = null, resume = null) {
  privateCardInspection.clear();
  publicCardConfirmation.clear();
  document.body.classList.remove('riding-duel');
  const launchGeneration = ++duelLaunchGeneration;
  let launchMatch = matchLaunch ? matchController : null;
  const currentLaunch = () => {
    if (launchGeneration !== duelLaunchGeneration) return false;
    if (launchMatch && !activeDuelInProgress && matchPreparationChanged()) return false;
    if (matchClock?.expired) { finishMatchAtTime(); return false; }
    return !launchMatch || (matchController === launchMatch && launchMatch.getViewModel().status === 'active');
  };
  // Include the optional title index in native name declarations, even
  // when the player starts straight from a prebuilt Deck.
  if (selectedGameMode !== 'sandbox') await loadJapaneseNames();
  if (!currentLaunch()) return;
  const campaignMission = clubMatch?.mission || getMission(activeCampaignMissionId);
  campaignTracker = null;
  // Reset the previous camera before attaching a new engine. A campaign
  // may opt in to another presentation once its first public state exists.
  await duelViewController?.setMode('compact');
  if (!currentLaunch()) return;
  lpAnimationFrames.forEach(frameId => cancelAnimationFrame(frameId));
  lpAnimationFrames.clear();
  cancelUiAnimations();
  cancelBoardAnimations(document.getElementById('duel-board'));
  activeDuelInProgress = false;
  lastDuelResult = null;

  if (typeof game?.dispose === 'function') game.dispose();
  else if (typeof game?.destroy === 'function') game.destroy();
  else game?.cancelPendingAsyncWork?.();

  if (pendingDecisionResolver) {
    finishDecision(undefined);
  }

  boardEvents.reset();
  duelHUD.reset();
  // Clear any old UI elements on board
  document.querySelectorAll('.card-zone').forEach(z => z.innerHTML = '');
  document.getElementById('log-content').innerHTML = '';
  document.body.classList.remove('duel-ended');
  closeDialog(actionModal, { restoreFocus: false });
  closeDialog(extraModal, { restoreFocus: false });
  closeDialog(publicZoneModal, { restoreFocus: false });
  closeDialog(settingsModal, { restoreFocus: false });
  duelistAvatarReturnDialog = null;
  closeDialog(document.getElementById('duelist-avatar-modal'), { restoreFocus: false });
  closeDialog(document.getElementById('side-deck-modal'), { restoreFocus: false });

  selectedAttackerIndex = null;
  selectedHandUid = null;
  pendingAction = null;
  previousPendulumAvailable = false;

  if (selectedGameMode !== 'sandbox' || (currentSelectedDeckId === 'custom'
    && [...customDeckMainIds, ...customDeckExtraIds, ...customDeckSideIds].some(id => !knownCardTemplates.has(id)))) {
    try { await ensureNativeCatalogue(); }
    catch {
      if (!currentLaunch()) return;
      stopHologramHum();
      openDialog(startModal, startBtn);
      announceStatus('Le chargement des cartes partenaires a échoué. Réessayez.');
      return;
    }
    if (!currentLaunch()) return;
  }

  // 1. Resolve selected deck
  let mainIds = [];
  let extraIds = [];
  let sideIds = [];

  if (currentSelectedDeckId === 'custom' && !campaignMission && !matchLaunch && !resume) {
    const normalized = normalizeCustomDeckIds(customDeckMainIds, customDeckExtraIds);
    customDeckMainIds = normalized.main;
    customDeckExtraIds = normalized.extra;
    customDeckSideIds = canonicalCustomDeckIds(customDeckSideIds);
    const validation = validateCustomDeck(getCustomDeckCards(), selectedGameMode, nativeBuilderOptions());
    if (!validation.valid) {
      announceStatus(validation.message);
      openDialog(startModal, document.getElementById('deck-validity-badge'));
      return;
    }
    mainIds = [...customDeckMainIds];
    extraIds = [...customDeckExtraIds];
    sideIds = [...customDeckSideIds];
  } else {
    const deckCollection = selectedGameMode !== 'sandbox'
      ? PREMADE_DECKS
      : SANDBOX_PREMADE_DECKS;
    const premade = deckCollection[currentSelectedDeckId] || deckCollection.kaiba;
    mainIds = [...premade.main];
    extraIds = [...premade.extra];
    sideIds = [...(premade.side || [])];
  }

  // Find card templates
  const allTemplates = [...knownCardTemplates.values()];
  let playerMainCards = mainIds.map(id => allTemplates.find(t => normalizeStrictCardId(t.id) === normalizeStrictCardId(id))).filter(Boolean);
  let playerExtraCards = extraIds.map(id => allTemplates.find(t => normalizeStrictCardId(t.id) === normalizeStrictCardId(id))).filter(Boolean);
  let playerSideCards = sideIds.map(id => allTemplates.find(t => normalizeStrictCardId(t.id) === normalizeStrictCardId(id))).filter(Boolean);

  // Avoid mirror-character duels: Yugi faces Kaiba, the other presets face Yugi.
  const opponentDeckId = currentSelectedDeckId === 'yugi' ? 'kaiba' : 'yugi';
  const deckCollection = selectedGameMode !== 'sandbox'
    ? PREMADE_DECKS
    : SANDBOX_PREMADE_DECKS;
  const opponentPreset = deckCollection[opponentDeckId];
  let opponentMainCards = opponentPreset.main.map(id => allTemplates.find(t => normalizeStrictCardId(t.id) === normalizeStrictCardId(id))).filter(Boolean);
  let opponentExtraCards = opponentPreset.extra.map(id => allTemplates.find(t => normalizeStrictCardId(t.id) === normalizeStrictCardId(id))).filter(Boolean);
  let opponentSideCards = (opponentPreset.side || [])
    .map(id => allTemplates.find(t => normalizeStrictCardId(t.id) === normalizeStrictCardId(id)))
    .filter(Boolean);

  if (!campaignMission && !matchLaunch && !resume && (
    playerMainCards.length !== mainIds.length || playerExtraCards.length !== extraIds.length || playerSideCards.length !== sideIds.length
    || opponentMainCards.length !== opponentPreset.main.length || opponentExtraCards.length !== opponentPreset.extra.length
    || opponentSideCards.length !== (opponentPreset.side?.length ?? 0)
  )) {
    stopHologramHum();
    openDialog(startModal, startBtn);
    announceStatus('Une carte du Deck est introuvable dans le catalogue. Vérifiez le Deck avant de recommencer.');
    return;
  }

  let singleStartingPlayer = 'player';
  if (campaignMission) {
    const missionDecks = clubMatch || buildMissionDecks(campaignMission.id);
    playerMainCards = missionDecks.player.mainDeck;
    playerExtraCards = missionDecks.player.extraDeck;
    opponentMainCards = missionDecks.opponent.mainDeck;
    opponentExtraCards = missionDecks.opponent.extraDeck;
    singleStartingPlayer = campaignMission.firstPlayerId;
    matchController = null;
    pendingMatchLaunch = null;
    campaignResultId = resume?.campaign?.resultId ?? cityTicket?.resultId ?? crypto.randomUUID();
    if(!clubMatch)campaignTracker = createCampaignDuelTracker(campaignResultId);
  } else if (selectedDuelSeries === 'match') {
    if (!matchLaunch) {
      const opening = await resolveOpeningFirstPlayer('Duel 1');
      if (!currentLaunch()) return;
      const openingChooser = opening.chooser;
      const openingFirstPlayer = opening.firstPlayer;
      matchController = new MatchController({ engineOptions: nativeBuilderOptions() });
      launchMatch = matchController;
      try {
        matchController.startMatch({
          ...(document.getElementById('match-time-limit')?.checked ? {
            tournamentPolicy: 'TCG_EU_SWISS', timeLimitMinutes: 50
          } : {}),
          playerIds: ['player', 'opponent'],
          playerLabels: { player: 'Vous', opponent: 'Adversaire IA' },
          firstPlayerId: openingFirstPlayer,
          initialDecisionPlayerId: openingChooser,
          decks: {
            player: {
              mainDeck: playerMainCards,
              extraDeck: playerExtraCards,
              sideDeck: playerSideCards
            },
            opponent: {
              mainDeck: opponentMainCards,
              extraDeck: opponentExtraCards,
              sideDeck: opponentSideCards
            }
          }
        });
        matchLaunch = matchController.getDuelLaunchConfig();
        launchMatch = matchController;
        syncMatchClock();
      } catch (error) {
        const issues = error?.issues?.map(issue => issue.message).join(' | ');
        addLogEntry(`Match refusé : ${issues || error.message}`, 'danger');
        stopHologramHum();
        openDialog(startModal, startBtn);
        announceStatus('Le Match ne peut pas démarrer car un Deck enregistré est invalide.');
        return;
      }
    }

    playerMainCards = matchLaunch.decks.player.mainDeck;
    playerExtraCards = matchLaunch.decks.player.extraDeck;
    opponentMainCards = matchLaunch.decks.opponent.mainDeck;
    opponentExtraCards = matchLaunch.decks.opponent.extraDeck;
    pendingMatchLaunch = matchLaunch;
  } else {
    matchController = null;
    pendingMatchLaunch = null;
    if (resume) {
      playerMainCards = resume.decks.player.mainDeck;
      playerExtraCards = resume.decks.player.extraDeck;
      opponentMainCards = resume.decks.opponent.mainDeck;
      opponentExtraCards = resume.decks.opponent.extraDeck;
      singleStartingPlayer = resume.record.startingPlayer;
    } else {
      singleStartingPlayer = (await resolveOpeningFirstPlayer('Duel')).firstPlayer;
      if (!currentLaunch()) return;
    }
  }

  const opponentLabel = document.getElementById('opponent-label');
  const characterNames = { kaiba: 'KAIBA', yugi: 'YUGI', joey: 'JOEY', custom: 'DUELLISTE' };
  synchronizeDuelistAvatarAppearance(campaignMission?.venue?.soul?.villainId||campaignMission?.venue?.opponent?.characterId||opponentDeckId);
  if (opponentLabel) opponentLabel.textContent = `${characterNames[opponentDeckId]} (IA)`;
  if (campaignMission) {
    opponentLabel.textContent = `${campaignMission.opponentName.toUpperCase()} (IA)`;
    document.getElementById('player-label').textContent = 'VOUS';
  }

  let GameClass = DuelGame;
  let nativeResources;
  const ridingVersion=campaignMission?.venue?.riding?.version;
  if (selectedGameMode !== 'sandbox') {
    announceStatus('Chargement des règles et des scripts de cartes…');
    try {
      const [module, resources] = await Promise.all([
        ridingVersion?import('./src/core/native/NativeRidingGame.js'):import('./src/core/native/NativeDuelGame.js'), loadNativeCardResources()
      ]);
      GameClass = ridingVersion?module.NativeRidingGame:module.NativeDuelGame;
      nativeResources = resources;
      if (!currentLaunch()) return;
    } catch (error) {
      if (!currentLaunch()) return;
      stopHologramHum();
      addLogEntry(`Chargement du duel impossible : ${error.message}`, 'danger');
      openDialog(startModal, startBtn);
      announceStatus('Le chargement des règles a échoué. Vous pouvez réessayer.');
      return;
    }
  }
  let history = resume ? replayHistory(campaignTracker, MAX_LOG_ENTRIES, duelHUD.replayJournal(resume.filters)) : null;
  let pendingSelection = resume?.selection;
  let openCampaignCamera=false;
  game = new GameClass({
    onReplayBatch: (state, messages) => history?.observe(state, messages),
    onDuelStarted: () => {
      if (!currentLaunch()) return;
      // The core may resolve a win or play the entire AI turn before
      // startDuel returns. The Duel is already running during this window.
      activeDuelInProgress = true;
      duelStartedAt = resume?.startedAt ?? Date.now();
      if (clubMatch && markConstruction(circuit,clubMatch.trial.id))saveCircuit();
      const location=clubMatch?{id:'club-'+clubMatch.trial.id,venue:allVenues.find(v=>v.id===clubMatch.mission.id)}:campaignMission;
      if (location) {
        openCampaignCamera=true;
        void showVenue(document.getElementById('parallax-container'),location,{
          circuit,progress:campaignController.progress,read:readStoredJson
        });
        updateResponsiveBoardScale();
      }
      if (!resume) clearDuelSave();
      if (history) {
        history.publish(addLogEntry, boardEvents, game.playerController);
        history = null;
      }
      onDuelStarted?.();
    },
    onCheckpoint: selectedGameMode !== 'sandbox'
      ? record => { if (currentLaunch()) persistActiveDuel(record); } : null,
    onStateChange: state => {
      if (!currentLaunch()) return;
      updateUI(state);
      if (openCampaignCamera && state===game && activeDuelInProgress) {
        openCampaignCamera=false;
        void enterCampaignBoard(duelViewController,window);
      }
    },
    onLog: (msg, type) => {
      if (!currentLaunch()) return;
      const safeMessage = sanitizePublicLogMessage(msg, type);
      addLogEntry(safeMessage, type);
      handleLogSpeech(safeMessage, type);
    },
    onAnimation: event => {
      if (!currentLaunch()) return;
      if (game?.engine === 'ocgcore-wasm' && event?.type !== 'inspect' && !event?.private) {
        boardEvents.handle(event, game.playerController);
        if (event.type === 'field-disabled') updateBoardZoneAccessibility();
      }
      handleGameAnimations(event);
    },
    onGameOver: (...result) => { if (currentLaunch()) handleGameOver(...result); },
    onDecision: request => {
      if (!currentLaunch()) return null;
      request = boardSequenceRequest(request);
      const selection = pendingSelection ? restoredSelection(game._record, request, pendingSelection) : [];
      pendingSelection = null;
      if (game._record && request.multiple && request.nativeKind) {
        game.pendingSelectionRequest = request;
        if (selection.length) persistActiveDuel(game.pendingSelectionRecord ?? game._record, partialSelection(game._record, request, selection));
      }
      return requestUiDecision(boardEvents.withContext(request), { selection });
    },
    onChainOpportunity: requestUiChainOpportunity
  }, {
    isSessionCurrent: currentLaunch,
    rulesMode: selectedGameMode,
    resolveCard: selectedGameMode === 'sandbox' ? nativeBuilderOptions('sandbox').resolveCard : undefined,
    nativeResources,
    ridingVersion,
    validateDeck: ({ mainDeck, extraDeck }, mode) => validateCustomDeck({ mainDeck, extraDeck, sideDeck: [] }, mode, {
      ...nativeBuilderOptions(mode), ...(matchLaunch?.banlistId ? { banlistId: matchLaunch.banlistId } : {})
    }),
    aiDifficulty: selectedAiDifficulty
  });

  const startingPlayerId = matchLaunch?.firstPlayerId || singleStartingPlayer;
  const launchedGame = game;
  const duelStarted = await launchedGame.startDuel(
    playerMainCards,
    opponentMainCards,
    playerExtraCards,
    opponentExtraCards,
    { startingPlayer: startingPlayerId, replay: resume?.record }
  );
  if (!currentLaunch() || game !== launchedGame) {
    launchedGame.dispose?.();
    return;
  }
  if (recordedFinishedGames.has(launchedGame)) return;
  if (duelStarted === false) {
    activeDuelInProgress = false;
    stopHologramHum();
    openDialog(startModal, startBtn);
    announceStatus('Le deck a été refusé. Consultez le journal de combat pour connaître les erreurs.');
    return;
  }
  if (selectedGameMode === 'sandbox') clearDuelSave();
  if (!activeDuelInProgress) duelStartedAt = Date.now();
  activeDuelInProgress = true;
  positionMobileBoardForPlayer();
  updateModeControls();
  const matchSuffix = selectedDuelSeries === 'match'
    ? `, Duel ${matchLaunch?.gameNumber || 1} du Match`
    : '';
  announceStatus(resume ? `Duel repris au tour ${game.turnCount}.` :
    `Duel lancé en mode ${ridingVersion?'Riding anime · Speed World'+(ridingVersion===2?' 2':''):selectedGameMode === 'strict' ? 'TCG Advanced strict' : selectedGameMode === 'native' ? 'Duel libre • tous les Terrains' : 'Anime Sandbox'}${matchSuffix}, difficulté ${selectedAiDifficulty}. `
    + `${startingPlayerId === 'player' ? 'Vous commencez.' : 'L’adversaire commence.'}`
  );
  startBGM();
  setBGMStyle('normal');
}

/**
 * Update the user interface based on game state
 */
async function openNativeActionMenu(cardUid = null) {
  const actionGame = game;
  const actions = (actionGame?.getAvailableActions?.('player')?.nativeActions || [])
    .filter(action => !cardUid || action.cardUid === cardUid);
  if (!actions.length) { announceStatus('Aucun effet ou invocation disponible actuellement.'); return; }
  const selected = await requestUiDecision({
    side: 'player', type: 'native-available-actions', title: 'EFFETS ET INVOCATIONS',
    anchorUid: cardUid,
    description: cardUid ? 'Choisissez l’action de cette carte.'
      : 'Sélectionnez une carte sur le terrain ou dans votre Main pour choisir son action.',
    choices: actions.map(action => ({ value: action.id, label: action.label,
      cardUid: action.cardUid,
      artId: action.nativeRef?.controller === actionGame.controllerForSide?.('player')
        && [1, 16, 32, 64].includes(action.nativeRef?.location) && action.nativeRef.code
        ? String(action.nativeRef.code) : undefined,
      boardRef: nativeBoardReference(action.nativeRef, {
        choosingPlayer: actionGame.controllerForSide?.('player'), side: 'player',
        sideForPlayer: player => actionGame.sideForPlayer?.(player)
      })
    }))
  });
  if (selected != null && game === actionGame) await actionGame.activateNativeAction(selected);
}
document.getElementById('btn-native-actions')?.addEventListener('click', () => openNativeActionMenu());

const shuffleHandButton = document.getElementById('btn-shuffle-hand');
shuffleHandButton?.addEventListener('click', async () => {
  const current = game;
  if (shuffleHandButton.disabled || shuffleHandButton.hidden || !current || pendingDecisionResolver || activeDialog
    || !current.getAvailableActions?.('player')?.canShuffleHand) return;
  shuffleHandButton.disabled = true;
  clearSelectedHandCard();
  try {
    const done = await current.shuffleHand();
    if (game === current && done) announceStatus('Votre main a été mélangée.');
  } finally {
    if (game === current) shuffleHandButton.disabled = !current.getAvailableActions('player').canShuffleHand || Boolean(pendingDecisionResolver);
  }
});

function updateMatchScoreboard() {
  const matchStatus = document.getElementById('match-status');
  if (!matchStatus) return;
  const view = selectedDuelSeries === 'match' ? matchController?.getScoreboard() : null;
  const line = view && view.status !== 'idle' ? view.label : '';
  matchStatus.classList.toggle('hidden', !line);
  if (matchStatus.textContent !== line) matchStatus.textContent = line;
  const sides = line ? matchController.getSideDeckCountLabel() : '';
  if (sides && matchStatus.dataset.sideCounts !== sides) {
    matchStatus.dataset.sideCounts = sides;
    matchStatus.title = sides.replace('Side', 'Side Deck');
  } else if (!sides && matchStatus.dataset.sideCounts) {
    delete matchStatus.dataset.sideCounts;
    matchStatus.title = '';
  }
}

function updateUI(gameState) {
  document.body.classList.toggle('riding-duel',!!gameState.ridingProfile);
  if(typeof applyLifeDisplay==='function')applyLifeDisplay(document.querySelector('.app-container'));
  if (activeDialog === settingsModal && gameState === game) syncSuspendButton();
  const phaseActions = gameState.getAvailableActions?.('player') || {};
  if (shuffleHandButton) {
    shuffleHandButton.hidden = !phaseActions.canShuffleHand;
    shuffleHandButton.disabled = !phaseActions.canShuffleHand || Boolean(pendingDecisionResolver);
  }
  const nativeActions = phaseActions.nativeActions || [];
  const nativeButton = document.getElementById('btn-native-actions');
  nativeButton?.classList.toggle('hidden', !nativeActions.length);
  if (nativeButton) {
    nativeButton.disabled = !nativeActions.length;
    nativeButton.setAttribute('aria-disabled', nativeActions.length ? 'false' : 'true');
  }
  campaignTracker?.observeState(gameState);
  const campaignMission = getMission(activeCampaignMissionId);
  const campaignStatus = document.getElementById('campaign-duel-status');
  campaignStatus.classList.toggle('hidden', !campaignMission&&!clubMatch);
  if(clubMatch){
    campaignStatus.textContent='Club · '+clubMatch.trial.name+' · TCG Advanced';
    campaignStatus.title=clubMatch.trial.goal;
  } else if (campaignMission?.venue) {
    const {heat,flight,locator,riding,shadow,soul,battleCity,kingdom}=campaignMission.venue;
    const stage=kingdom?'Royaume · TCG':locator?'Tournoi de la ville · '+locator.label:soul?'Âme des cartes · Sauvetage':battleCity?'Domino · Exhibition TCG':shadow?'Jeux des Ombres · TCG':riding?.version?'Riding anime · Speed World'+(riding.version===2?' 2':''):riding?'Exhibition à moto · TCG':flight?'Exhibition '+flight.round+'/3':heat?'Détroit '+heat.leg+'/2':rounds[campaignMission.venue.index];
    const counter=kingdom?(kingdomRecord(circuit).stars||2)+'/10 ★':soul?soul.friendName:shadow?'Sept reliques':riding||battleCity?'Sans mise':locator?Math.max(1,locatorRecord(circuit).pieces.length)+'/6 cartes':circuit.stars+'/10 ★';
    campaignStatus.textContent = stage+' · '+campaignMission.title+' · '+counter
      +(locator?.double?' · 2 en jeu':locator?.index<5?' · 1 en jeu':cityTicket.stake?' · Mise '+cityTicket.stake+' ★':'');
    if(gameState.ridingState){const speed=gameState.ridingState;campaignStatus.textContent+=' · Compteurs : vous '+speed.player.count+' / adversaire '+speed.opponent.count;}
    const {action,stat,finish}=techniques[campaignMission.deck];
    const done=campaignTracker?.snapshot(gameState)?.[stat]>0;
    const earned=hasFinish(circuit,campaignMission.deck);
    if(!earned)campaignStatus.textContent+=' · '+action+(done?' ✓':' 0/1');
    campaignStatus.title = (kingdom?'Royaume des Duellistes · '+counter:soul?'Libérer '+soul.friendName:battleCity||riding?'Exhibition sans mise':shadow?'Sept reliques':locator?'Localisation · '+counter:'Tournoi · '+circuit.fragments.length+'/6 fragments')+' · '+finish+
      (earned?' déjà obtenu':' · Gagnez après une Invocation '+action+'.');
  } else if (campaignMission) {
    const facts = campaignTracker?.snapshot(gameState) || {};
    const technical = campaignMission.objectives[0];
    const value = technical.comparison === 'distinct' ? (facts[technical.stat]?.length || 0) : (facts[technical.stat] || 0);
    campaignStatus.textContent = `DÉFI ${campaignMission.number}/12 · ${campaignMission.title} · Objectif bonus ${value}/${technical.target}`;
    campaignStatus.title = `${technical.label} ${campaignMission.objectives[1].label}`;
  }
  updateMatchScoreboard();
  duelHUD.update(gameState, phaseActions);

  // 1. Life points counters
  animateLpChange('player-lp', gameState.playerLP);
  animateLpChange('opponent-lp', gameState.opponentLP);

  // 2. Deck and Playmat zone counts
  document.getElementById('player-deck-count').textContent = gameState.playerDeck.length;
  document.getElementById('opponent-deck-count').textContent = gameState.opponentDeck.length;
  document.getElementById('player-gy-count').textContent = gameState.playerGraveyard.length;
  document.getElementById('opponent-gy-count').textContent = gameState.opponentGraveyard.length;
  const playerFaceUpExtraCount = gameState.playerFaceUpExtraDeck?.length || 0;
  const playerExtraTotal = gameState.playerExtraDeck.length + playerFaceUpExtraCount;
  document.getElementById('player-extra-count').textContent = playerExtraTotal;
  document.getElementById('opponent-extra-count').textContent =
    gameState.opponentExtraDeck.length + (gameState.opponentFaceUpExtraDeck?.length || 0);
  document.getElementById('player-extra-zone')?.setAttribute(
    'aria-label',
    `Ouvrir votre Extra Deck : ${playerExtraTotal} carte${playerExtraTotal > 1 ? 's' : ''}, dont ${playerFaceUpExtraCount} face recto.`
  );
  document.getElementById('player-banished-count').textContent = gameState.playerBanished.length;
  document.getElementById('opponent-banished-count').textContent = gameState.opponentBanished.length;
  [
    ['player-graveyard-zone', 'Ouvrir votre Cimetière', gameState.playerGraveyard.length],
    ['opponent-graveyard-zone', 'Ouvrir le Cimetière adverse', gameState.opponentGraveyard.length],
    ['player-banished-zone', 'Ouvrir vos cartes bannies', gameState.playerBanished.length],
    ['opponent-banished-zone', 'Ouvrir les cartes bannies adverses', gameState.opponentBanished.length]
  ].forEach(([id, label, count]) => {
    document.getElementById(id)?.setAttribute(
      'aria-label',
      `${label} : ${count} carte${count > 1 ? 's' : ''}.`
    );
  });

  // Dynamic BGM style update based on duel state
  if (gameState.playerLP <= 2000 || gameState.opponentLP <= 2000) {
    setBGMStyle('danger');
  } else if (gameState.currentPhase === 'battle') {
    setBGMStyle('battle');
  } else {
    setBGMStyle('normal');
  }

  // 3. Phase display highlights
  document.querySelectorAll('.phase-step').forEach(el => {
    el.classList.remove('active');
    el.removeAttribute('aria-current');
  });
  const phaseEl = document.getElementById(`phase-${gameState.currentPhase}`);
  if (phaseEl) {
    phaseEl.classList.add('active');
    phaseEl.setAttribute('aria-current', 'step');
    document.querySelector('.phase-indicator-box')?.setAttribute(
      'aria-label',
      `Phase actuelle : ${phaseEl.dataset.phaseLabel || phaseEl.title || gameState.currentPhase}`
    );
  }

  // 4. Keep sequential phase navigation and expose an explicit legal End turn action.
  const phases = duelPhaseActions(gameState, phaseActions);
  nextPhaseBtn.style.display = phases.next ? 'block' : 'none';
  if (phases.next) {
    const labels = { battle: 'COMBAT', main2: 'MAIN 2', end: 'FIN' };
    nextPhaseBtn.textContent = `PHASE SUIVANTE : ${labels[phases.next]}`;
  }
  endTurnBtn?.classList.toggle('hidden', !phases.end);

  const pendulumAvailable = Boolean(
    gameState.getAvailableActions?.('player')?.canPendulumSummon
    && !gameState.isDiscarding
    && !gameState.pendingSummon
    && !gameState.pendingExtraSummon
  );
  pendulumSummonBtn?.classList.toggle('hidden', !pendulumAvailable);
  if (pendulumSummonBtn) {
    pendulumSummonBtn.disabled = !pendulumAvailable;
    pendulumSummonBtn.setAttribute('aria-disabled', pendulumAvailable ? 'false' : 'true');
  }
  const pendulumOptions = pendulumAvailable
    ? gameState.getPendulumOptions?.('player')
    : null;
  if (pendulumStatus) {
    pendulumStatus.classList.toggle('hidden', !pendulumAvailable);
    if (pendulumAvailable && pendulumOptions?.scales) {
      const lowScale = Math.min(
        pendulumOptions.scales.leftScale,
        pendulumOptions.scales.rightScale
      );
      const highScale = Math.max(
        pendulumOptions.scales.leftScale,
        pendulumOptions.scales.rightScale
      );
      const eligibleCount =
        (pendulumOptions.fromHand?.length || 0)
        + (pendulumOptions.fromExtraDeck?.length || 0);
      pendulumStatus.textContent =
        `Échelles ${pendulumOptions.scales.leftScale}/${pendulumOptions.scales.rightScale} · `
        + `niveaux ${lowScale + 1} à ${highScale - 1} · `
        + `${eligibleCount} monstre${eligibleCount > 1 ? 's' : ''} disponible${eligibleCount > 1 ? 's' : ''}.`;
    } else if (pendulumAvailable && pendulumOptions?.nativeSelectionRequired === true) {
      pendulumStatus.textContent = 'Choisissez les monstres autorisés dans votre Main et votre Extra Deck.';
    } else {
      pendulumStatus.textContent = '';
    }
  }
  if (pendulumAvailable && !previousPendulumAvailable) {
    announceStatus('Invocation Pendule disponible.');
  }
  previousPendulumAvailable = pendulumAvailable;

  const turnStatus = document.getElementById('turn-status');
  const excess = handLimitExcess(gameState);
  const phaseNames = {
    draw: 'Pioche',
    standby: 'Standby',
    main1: 'Main Phase 1',
    battle: 'Battle Phase',
    main2: 'Main Phase 2',
    end: 'End Phase'
  };
  if (turnStatus) {
    turnStatus.textContent = excess
      ? `Fin de tour · ${excess} carte${excess > 1 ? 's' : ''} à défausser`
      : gameState.currentTurn === 'player'
        ? `Votre tour — ${phaseNames[gameState.currentPhase] || gameState.currentPhase}`
        : `Tour de l’adversaire — ${phaseNames[gameState.currentPhase] || gameState.currentPhase}`;
  }

  // Mark only actions offered for the human's own piles. A hidden pile
  // or the opponent's cards never serve as a source of an indicator.
  for (const [zoneType, cards] of [
    ['extra', [...gameState.playerExtraDeck, ...(gameState.playerFaceUpExtraDeck || [])]],
    ['graveyard', gameState.playerGraveyard], ['banished', gameState.playerBanished]
  ]) {
    const pile = document.getElementById('player-' + zoneType + '-zone');
    if (!pile) continue;
    const request = nativePileActions(gameState, zoneType, cards, phaseActions);
    pile.classList.toggle('pile-has-actions', Boolean(request));
    if (request) {
      const count = request.choices.length;
      const actionLabel = count === 1 ? '1 action disponible' : count + ' actions disponibles';
      pile.setAttribute('aria-label', pile.getAttribute('aria-label') + '. ' + actionLabel);
      pile.dataset.actions = count === 1 ? '1 action' : count + ' actions';
      pile.removeAttribute('aria-haspopup');
    } else {
      delete pile.dataset.actions;
      pile.setAttribute('aria-haspopup', 'dialog');
    }
  }
  const canOpenExtraDeck = gameState.currentTurn === 'player'
    && (String(gameState.currentPhase).startsWith('main') || extraZone?.classList.contains('pile-has-actions'))
    && !gameState.isResolvingAction
    && !gameState.pendingSummon
    && !gameState.pendingExtraSummon
    && !gameState.isDiscarding;
  extraZone?.setAttribute('aria-disabled', canOpenExtraDeck ? 'false' : 'true');
  extraZone?.classList.toggle('zone-disabled', !canOpenExtraDeck);

  // 5. Render Hand
  renderHand(gameState.playerHand);

  // Sync board playmat zones
  syncBoardZones(gameState);

  // 6. Highlight active attacker or targetable zones in Battle Phase
  markAttackSources(boardEl, gameState, phaseActions);
  updateBattleHighlights();

  // 7. Interactive Tribute Summon UI Highlights
  document.querySelectorAll('.player-m-zone, .extra-m-zone')
    .forEach(z => z.classList.remove('tribute-candidate', 'tribute-selected'));
  if (gameState.pendingSummon) {
    const list = gameState.pendingSummon.selectedTributeIndices;
    document.querySelectorAll('.player-m-zone').forEach((zone, idx) => {
      if (gameState.playerMonsters[idx] !== null) {
        zone.classList.add('tribute-candidate');
        if (list.includes(idx)) {
          zone.classList.add('tribute-selected');
        }
      }
    });
    document.querySelectorAll('.extra-m-zone.player-controlled').forEach(zone => {
      const key = `extra:${zone.dataset.index}`;
      zone.classList.add('tribute-candidate');
      zone.classList.toggle('tribute-selected', list.includes(key));
    });
  }

  // 8. Interactive Synchro Summon Material Highlights
  if (gameState.pendingExtraSummon) {
    const list = gameState.pendingExtraSummon.selectedMaterialIndices;
    document.querySelectorAll('.player-m-zone').forEach((zone, idx) => {
      if (gameState.playerMonsters[idx] !== null) {
        zone.classList.add('tribute-candidate');
        if (list.includes(idx)) {
          zone.classList.add('tribute-selected');
        }
      }
    });
    document.querySelectorAll('.extra-m-zone.player-controlled').forEach(zone => {
      const key = `extra:${zone.dataset.index}`;
      zone.classList.add('tribute-candidate');
      zone.classList.toggle('tribute-selected', list.includes(key));
    });
  }
  updateBoardZoneAccessibility();
  boardDecision.refresh();
  syncPendingDecisionControls();
  duelViewController?.update(gameState);
  if (excess && !pendingDecisionResolver && gameState === game) {
    const launch = duelLaunchGeneration;
    void requestHandLimitDiscard(gameState, requestUiDecision,
      () => gameState === game && launch === duelLaunchGeneration && !pendingDecisionResolver);
  }
}

/**
 * Smooth counter animation for Life Points
 */
function animateLpChange(elId, targetValue) {
  const el = document.getElementById(elId);
  if (!el) return;
  if(typeof fitLifeDisplayNumber==='function')fitLifeDisplayNumber(el,targetValue);
  const previousFrame = lpAnimationFrames.get(elId);
  if (previousFrame !== undefined) {
    cancelAnimationFrame(previousFrame);
    lpAnimationFrames.delete(elId);
  }
  const currentValue = parseInt(el.textContent) || 0;
  if (currentValue === targetValue) return;

  const diff = targetValue - currentValue;
  const duration = getMotionDuration(800);
  const announceFinalLifePoints = () => {
    if (lpAnnouncementTimeout !== null) window.clearTimeout(lpAnnouncementTimeout);
    lpAnnouncementTimeout = window.setTimeout(() => {
      lpAnnouncementTimeout = null;
      const playerValue = document.getElementById('player-lp')?.textContent || '0';
      const opponentValue = document.getElementById('opponent-lp')?.textContent || '0';
      const announcer = document.getElementById('lp-announcer');
      if (announcer) {
        announcer.textContent = `Life Points : vous ${playerValue}, adversaire ${opponentValue}.`;
      }
    }, 40);
  };
  if (duration === 0) {
    el.textContent = targetValue;
    announceFinalLifePoints();
    return;
  }
  const start = performance.now();

  function step(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);

    // Ease out quad
    const easeProgress = progress * (2 - progress);
    const value = Math.round(currentValue + diff * easeProgress);
    el.textContent = value;

    if (progress < 1) {
      lpAnimationFrames.set(elId, requestAnimationFrame(step));
    } else {
      lpAnimationFrames.delete(elId);
      announceFinalLifePoints();
    }
  }

  lpAnimationFrames.set(elId, requestAnimationFrame(step));
}

/**
 * Floating numbers animation when LP are lost
 */
function triggerLPLossAnimation(target, damage) {
  const lossEl = document.getElementById(`${target}-lp-loss`);
  if (!lossEl) return;

  lossEl.textContent = `-${damage}`;
  lossEl.classList.remove('hidden');

  // Clone to restart the animation
  const newEl = lossEl.cloneNode(true);
  lossEl.parentNode.replaceChild(newEl, lossEl);

  scheduleUiAnimation(() => {
    newEl.classList.add('hidden');
  }, 1200);
}

/**
 * Render player's hand cards fanned out
 */
function renderHand(handCards) {
  cancelHandDrag();
  const handContainer = document.getElementById('player-hand');
  const focusedHandCard = document.activeElement?.closest?.('#player-hand .card-entity');
  const focusedUid = focusedHandCard?.dataset.uid || null;
  const focusedIndex = Number(focusedHandCard?.dataset.handIndex);
  const availableActions = game?.getAvailableActions?.('player') || {};
  const legalNormalSummons = new Set([...(availableActions.normalSummonCardUids || []), ...(availableActions.normalSetCardUids || [])].map(String));
  const handNativeActions = new Set((availableActions.nativeActions || []).map(action => String(action.cardUid)));
  const handEffectActions = new Set((availableActions.nativeActions || [])
    .filter(action => ['SELECT_SPECIAL_SUMMON', 'SELECT_ACTIVATE'].includes(action.kind))
    .map(action => String(action.cardUid)));
  const canUseHand = Boolean(
    game
    && game.currentTurn === 'player'
    && game.currentPhase.startsWith('main')
    && !game.isResolvingAction
    && !game.pendingSummon
    && !game.pendingExtraSummon
  );
  const hasOpenSpellZone = Boolean(game?.playerSpells?.some(card => card === null));
  handContainer.innerHTML = '';

  handCards.forEach((card, idx) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'hand-card-wrapper';

    // Add fan angles
    const angle = (idx - (handCards.length - 1) / 2) * 4; // fanning
    wrapper.style.transform = `rotateZ(${angle}deg)`;

    const cardEl = createCardDOM(card, false);
    wearFinish?.(cardEl.querySelector('.card-front'), card.id);
    const battleEffect = game?.currentPhase === 'battle' && game.currentTurn === 'player'
      && !game.isResolvingAction && handEffectActions.has(String(card.uid));
    const isActionable = Boolean(
      game?.isDiscarding || battleEffect
      || (
        canUseHand
        && (
          handNativeActions.has(String(card.uid))
          || (card.card_type === 'monster' && (legalNormalSummons.has(String(card.uid))
            || canActivateHandPendulumScale(card)))
          || (
            card.card_type !== 'monster'
            && (typeof game.canSetSpell === 'function' ? (game.canSetSpell(card, 'player') || game.canActivateSpell(card, 'player')) : (isFieldSpellCard(card) || hasOpenSpellZone))
          )
        )
      )
    );
    cardEl.dataset.uid = card.uid;
    cardEl.dataset.handIndex = idx;
    cardEl.setAttribute('role', 'button');
    cardEl.tabIndex = 0;
    cardEl.setAttribute('aria-disabled', isActionable ? 'false' : 'true');
    cardEl.setAttribute(
      'aria-label',
      game?.isDiscarding
        ? `Défausser ${card.name}`
        : isActionable
          ? `${card.name}. Sélectionner cette carte pour la jouer.`
          : `${card.name}. Aucune action légale actuellement ; la carte reste consultable.`
    );
    cardEl.classList.toggle('selected-hand-card', selectedHandUid === card.uid);
    cardEl.setAttribute('aria-pressed', selectedHandUid === card.uid ? 'true' : 'false');
    // Use the same pointer path for touch, pen and mouse. Native HTML drops
    // cannot provide a trustworthy reference to a current card in this hand.
    cardEl.draggable = false;
    const canDrag = canUseHand && !game.isDiscarding && isActionable && (card.card_type === 'monster'
      ? legalNormalSummons.has(String(card.uid)) || canActivateHandPendulumScale(card)
      : typeof game.activateNativeAction !== 'function' || game.canSetSpell(card, 'player') || game.canActivateSpell(card, 'player'));
    cardEl.classList.toggle('hand-drag-source', canDrag);

    // A single activation works equally with mouse, touch, Enter, and Space.
    cardEl.addEventListener('click', () => {
      if (game?.isDiscarding) return; // The board prompt owns the entire selection.

      if (battleEffect && game?.currentPhase === 'battle' && game.currentTurn === 'player'
        && !game.isResolvingAction && !pendingDecisionResolver && !activeDialog) {
        openNativeActionMenu(card.uid);
        return;
      }
      if (!game || game.currentTurn !== 'player' || !game.currentPhase.startsWith('main') || game.isResolvingAction) {
        announceStatus(`${card.name} ne peut pas être joué actuellement.`);
        return;
      }
      if (!isActionable) {
        announceStatus(`${card.name} n’a aucune action légale actuellement.`);
        return;
      }

      // Hand effects and special procedures are available on the card itself.
      if (card.card_type === 'monster' && handNativeActions.has(String(card.uid))
        && !legalNormalSummons.has(String(card.uid)) && !canActivateHandPendulumScale(card)) {
        clearSelectedHandCard();
        openNativeActionMenu(card.uid);
        return;
      }

      if (selectedHandUid === card.uid) clearSelectedHandCard();
      else selectHandCard(cardEl, card.uid);
    });

    cardEl.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        cardEl.click();
      }
    });

    wrapper.appendChild(cardEl);
    if ((canUseHand || battleEffect) && handEffectActions.has(String(card.uid))) {
      const actionButton = document.createElement('button');
      actionButton.type = 'button';
      actionButton.className = 'hand-card-actions';
      actionButton.textContent = 'ACTIONS';
      actionButton.setAttribute('aria-label', `${card.name} : effets et Invocations Spéciales disponibles`);
      actionButton.addEventListener('click', () => {
        if (pendingDecisionResolver || activeDialog || game?.isResolvingAction) return;
        clearSelectedHandCard();
        openNativeActionMenu(card.uid);
      });
      wrapper.appendChild(actionButton);
    }
    handContainer.appendChild(wrapper);
  });

  if (focusedUid) {
    const restored = [...handContainer.querySelectorAll('.card-entity')]
      .find(element => String(element.dataset.uid) === String(focusedUid));
    const fallback = handContainer.querySelector(
      `.card-entity[data-hand-index="${Math.min(
        Number.isFinite(focusedIndex) ? focusedIndex : 0,
        Math.max(0, handCards.length - 1)
      )}"]`
    );
    (restored || fallback)?.focus();
  }
}

/**
 * Drag and drop zone highlighting helper
 */
function canPlaceHandCard(options) {
  if (options.locked || !options.card || !Number.isInteger(options.zoneIndex)
    || options.zoneIndex < 0 || options.zoneIndex > 4
    || (options.zoneType === 'field' && options.zoneIndex !== 0)) return false;
  if (typeof game?.activateNativeAction !== 'function') return isHandPlacementDestinationLegal(options);
  const { card, zoneType, zoneIndex, occupied } = options;
  const actions = game.getAvailableActions('player');
  if (isFieldSpellCard(card)) return zoneType === 'field' && (game.canActivateSpell(card, 'player') || game.canSetSpell(card, 'player'));
  if (card?.card_type === 'monster') {
    if (zoneType === 'spell') return !occupied && [0, 4].includes(Number(zoneIndex)) && canActivateHandPendulumScale(card, Number(zoneIndex));
    return zoneType === 'monster' && [...(actions.normalSummonCardUids || []), ...(actions.normalSetCardUids || [])].includes(card.uid);
  }
  return zoneType === 'spell' && !occupied && (game.canActivateSpell(card, 'player') || game.canSetSpell(card, 'player'));
}

function highlightValidDropZones(card) {
  const selectors = isFieldSpellCard(card)
    ? ['.player-field-pos']
    : card?.card_type === 'monster'
      ? ['.player-m-zone']
      : ['.player-s-zone'];
  if (card?.isPendulumMonster && !selectors.includes('.player-s-zone')) {
    selectors.push('.player-s-zone');
  }
  const controlledMonsterCount = game?.getMonsterEntries?.('player')?.length || 0;
  document.querySelectorAll(selectors.join(',')).forEach(zone => {
    const legal = canPlaceHandCard({
      card,
      zoneType: zone.dataset.zoneType,
      zoneIndex: Number(zone.dataset.index),
      occupied: Boolean(zone.querySelector('.card-entity')),
      locked: zone.dataset.zoneLocked === 'true',
      controlledMonsterCount
    });
    if (legal) {
      zone.classList.add('active-zone');
    }
  });
  updateBoardZoneAccessibility();
}

function clearDropZoneHighlights() {
  document.querySelectorAll('.card-zone').forEach(zone => {
    zone.classList.remove('active-zone', 'drag-over');
  });
  updateBoardZoneAccessibility();
}

function clearSelectedHandCard() {
  selectedHandUid = null;
  clearDropZoneHighlights();
  document.querySelectorAll('#player-hand .card-entity').forEach(element => {
    element.classList.remove('selected-hand-card');
    element.setAttribute('aria-pressed', 'false');
  });
}

function selectHandCard(element, uid) {
  const card = game?.playerHand.find(candidate => candidate.uid === uid);
  if (!card || !element.isConnected || element.dataset.uid !== String(uid)) return;
  clearSelectedHandCard();
  selectedHandUid = uid;
  element.classList.add('selected-hand-card');
  element.setAttribute('aria-pressed', 'true');
  highlightValidDropZones(card);
}

async function openMonsterActionMenu(zoneReference) {
  if (!game || game.currentTurn !== 'player' || !game.currentPhase.startsWith('main')) return;
  const actionGame = game;
  const entry = actionGame.getMonsterEntry?.('player', zoneReference);
  const card = entry?.card;
  if (!card || game.isResolvingAction || game.pendingSummon || game.pendingExtraSummon || game.isDiscarding
    || game.chain?.chainStatus !== 'idle') return;
  const sourceInstance = card.runtimeInstanceId;

  const available = game.getAvailableActions?.('player') || {};
  const availableEffects = available.monsterEffects || [];
  const resummon = !card.isSetFaceDown && available.nativeActions?.find(action =>
    action.kind === 'SELECT_SUMMON' && action.cardUid === card.uid && action.nativeRef?.location === 4);
  const effectIsAvailable = !card.isSetFaceDown && availableEffects.some(action => (
    action.zoneIndex === entry.zoneIndex
    && (action.zoneType || 'main') === entry.zoneType
  ));
  const choices = [];
  if (resummon) choices.push({ value: resummon.id, label: resummon.label });
  if (effectIsAvailable) {
    choices.push({ value: 'effect', label: `ACTIVER L’EFFET DE ${tokenDisplayName(card).toUpperCase()}` });
  }
  if (available.positionChangeCardUids
    ? available.positionChangeCardUids.includes(card.uid)
    : !card.isLinkMonster && card.extra_type !== 'link'
    && card.turnSummoned !== game.turnCount && !card.hasChangedPositionThisTurn
    && !card.hasAttacked && !(card.attacksDeclaredThisTurn > 0)
    && !game.hasMonsterAttacked?.(entry)) {
    choices.push({ value: 'position', label: card.isSetFaceDown
      ? 'FLIPO-INVOQUER EN POSITION D’ATTAQUE' : 'CHANGER LA POSITION DE COMBAT' });
  }
  if (!choices.length) {
    announceStatus(`${tokenDisplayName(card)} n’a aucune action manuelle disponible actuellement.`);
    return;
  }

  const choice = await requestUiDecision({
    type: 'monster-field-action',
    side: 'player',
    anchorUid: card.uid,
    title: tokenDisplayName(card),
    description: 'Choisissez une action disponible pour ce monstre.',
    choices
  });

  const currentCard = game?.getMonsterEntry?.('player', zoneReference)?.card;
  if (game !== actionGame || currentCard !== card || card.runtimeInstanceId !== sourceInstance
    || game.currentTurn !== 'player' || !game.currentPhase.startsWith('main')
    || game.isResolvingAction || game.pendingSummon || game.pendingExtraSummon || game.isDiscarding
    || game.chain?.chainStatus !== 'idle') return;

  if (resummon && choice === resummon.id) {
    await actionGame.activateNativeAction(resummon.id);
  } else if (choice === 'effect' && effectIsAvailable) {
    await game.activateMonsterEffect?.(zoneReference, 'player');
  } else if (choice === 'position') {
    await game.toggleMonsterPosition(zoneReference);
  }
}

async function openSetCardActionMenu(zoneType, zoneIndex) {
  const actionGame = game;
  if (!actionGame || actionGame.currentTurn !== 'player' || !actionGame.currentPhase.startsWith('main')
    || actionGame.isResolvingAction || actionGame.pendingSummon || actionGame.pendingExtraSummon
    || actionGame.isDiscarding || actionGame.chain?.chainStatus !== 'idle') return;
  const currentCard = () => zoneType === 'field'
    ? actionGame.playerFieldSpell : actionGame.playerSpells[zoneIndex];
  const card = currentCard();
  if (!card?.isSetFaceDown) return;
  if (card.card_type === 'trap' && typeof actionGame.activateNativeAction !== 'function') {
    announceStatus(`${card.name} s’active dans une fenêtre de réponse correspondant à son effet.`);
    return;
  }
  if (!actionGame.canActivateSpell(card, 'player')) {
    announceStatus(`${card.name} ne peut pas être activée dans la situation actuelle.`);
    return;
  }
  const sourceInstance = card.runtimeInstanceId;
  const choice = await requestUiDecision({
    type: 'set-card-field-action', side: 'player', title: card.name, anchorUid: card.uid,
    description: 'L’adversaire pourra répondre à l’activation.',
    choices: [{ value: 'activate', label: 'ACTIVER FACE RECTO' }]
  });
  if (choice !== 'activate' || game !== actionGame || currentCard() !== card
    || card.runtimeInstanceId !== sourceInstance || !card.isSetFaceDown
    || actionGame.currentTurn !== 'player' || !actionGame.currentPhase.startsWith('main')
    || actionGame.isResolvingAction || actionGame.pendingSummon || actionGame.pendingExtraSummon
    || actionGame.isDiscarding || actionGame.chain?.chainStatus !== 'idle'
    || !actionGame.canActivateSpell(card, 'player')) return;
  if (zoneType === 'field') await actionGame.activateSetFieldSpell('player');
  else await actionGame.activateSetSpellTrap(zoneIndex);
}

const cancelHandDrag = bindHandDrag({
  board: document.getElementById('player-hand'), currentGame: () => game,
  blocked: () => activeDialog || pendingDecisionResolver || matchClock?.expired
    || document.body.classList.contains('duel-ended'),
  begin: selectHandCard,
  end: clearSelectedHandCard
});

const battleTargeting = bindBattleTargeting({
  stadium,
  board: boardEl, currentGame: () => game,
  blocked: () => activeDialog || pendingDecisionResolver || matchClock?.expired
    || document.body.classList.contains('duel-ended'),
  cancel() {
    selectedAttackerIndex = null;
    updateBattleHighlights();
  }
});

bindAttackDrag({
  board: boardEl, currentGame: () => game,
  blocked: () => activeDialog || pendingDecisionResolver || matchClock?.expired
    || document.body.classList.contains('duel-ended'),
  begin(zone) {
    boardEl.querySelector('.attacker-active')?.classList.remove('attacker-active');
    selectedAttackerIndex = monsterSlot(zone);
    zone.classList.add('attacker-active');
    updateBattleHighlights(true);
  },
  end() {
    selectedAttackerIndex = null;
    updateBattleHighlights();
  }
});

// Set up Drop Zones event listeners
document.querySelectorAll('.card-zone').forEach(zone => {
  const zoneSideLabel = zone.dataset.side === 'player'
    ? 'joueur'
    : (zone.dataset.side === 'opponent' ? 'adversaire' : 'partagée');
  const zoneTypeLabel = zone.dataset.zoneType === 'monster'
    ? 'monstre'
    : zone.dataset.zoneType === 'extra-monster'
      ? 'Monstre Extra'
      : zone.dataset.zoneType === 'field'
        ? 'Terrain'
        : 'magie ou piège';
  zone.setAttribute('role', 'button');
  zone.tabIndex = -1;
  zone.setAttribute('aria-disabled', 'true');
  const initialZoneLabel = zone.dataset.zoneType === 'field'
    ? `Zone ${zoneTypeLabel} ${zoneSideLabel}`
    : `Zone ${zoneTypeLabel} ${zoneSideLabel} ${Number(zone.dataset.index) + 1}`;
  zone.dataset.baseAriaLabel = initialZoneLabel;
  zone.setAttribute('aria-label', initialZoneLabel);

  // Card zone click handler (handles Battle attacks, Tribute selections, and Synchro selections)
  zone.addEventListener('click', async () => {
    if (!game || pendingDecisionResolver || activeDialog
      || (game.isResolvingAction && !game.pendingSummon && !game.pendingExtraSummon)) return;

    const zoneType = zone.dataset.zoneType;
    const side = zone.dataset.side;
    const index = parseInt(zone.dataset.index);
    const monsterReference = zoneType === 'extra-monster'
      ? { zoneType: 'extra', zoneIndex: index }
      : index;

    // Touch/keyboard placement after selecting a card from the hand.
    if (
      selectedHandUid
      && side === 'player'
      && game.currentTurn === 'player'
      && game.currentPhase.startsWith('main')
      && !game.isResolvingAction
    ) {
      const selectedCard = game.playerHand.find(card => card.uid === selectedHandUid);
      const placementIsLegal = canPlaceHandCard({
        card: selectedCard,
        zoneType,
        zoneIndex: index,
        occupied: Boolean(zone.querySelector('.card-entity')),
        locked: zone.dataset.zoneLocked === 'true',
        controlledMonsterCount: game.getMonsterEntries?.('player')?.length || 0
      });

      if (selectedCard && placementIsLegal) {
        const uid = selectedHandUid;
        clearSelectedHandCard();

        if (selectedCard.type?.includes('Link')) {
          await game.summonMonster(uid, index);
        } else {
          pendingAction = {
            uid,
            zoneType,
            index,
            isPendulumScale: Boolean(selectedCard.isPendulumMonster && zoneType === 'spell')
          };
          prepareActionDialog(selectedCard, pendingAction);
          openDialog(actionModal, getActionDialogInitialFocus());
        }
        return;
      }

      if (selectedHandUid) {
        announceStatus('Cette zone ne peut pas recevoir la carte sélectionnée.');
        return;
      }
    }

    // 1. Intercept click for Tribute Sacrifices
    if (game.pendingSummon) {
      if (side === 'player' && ['monster', 'extra-monster'].includes(zoneType)) {
        game.selectSummonTribute(monsterReference);
      }
      return;
    }

    // 2. Intercept click for Synchro Materials
    if (game.pendingExtraSummon) {
      if (side === 'player' && ['monster', 'extra-monster'].includes(zoneType)) {
        game.selectSynchroMaterial(monsterReference);
      }
      return;
    }

    // Battle commands may include activations on a Continuous Spell, Trap
    // or Field. Show that card's commands only if the core offers one.
    if (side === 'player' && ['spell', 'field'].includes(zoneType)
      && game.currentTurn === 'player' && game.currentPhase === 'battle'
      && typeof game.activateNativeAction === 'function') {
      const card = zoneType === 'field' ? game.playerFieldSpell : game.playerSpells[index];
      if (card && game.canActivateSpell(card, 'player')) await openNativeActionMenu(card.uid);
      return;
    }

    // Intercept click to activate a face-down Spell/Trap card during Main Phase
    if (
      side === 'player'
      && ['spell', 'field'].includes(zoneType)
      && game.currentTurn === 'player'
      && game.currentPhase.startsWith('main')
    ) {
      const card = zoneType === 'field'
        ? game.playerFieldSpell
        : game.playerSpells[index];
      if (card && card.isSetFaceDown) {
        await openSetCardActionMenu(zoneType, index);
        return;
      }
      if (card && typeof game.activateNativeAction === 'function') {
        await openNativeActionMenu(card.uid);
        return;
      }
    }

    if (
      side === 'player'
      && ['monster', 'extra-monster'].includes(zoneType)
      && game.currentTurn === 'player'
      && game.currentPhase.startsWith('main')
      && game.getMonsterEntry?.('player', monsterReference)
    ) {
      await openMonsterActionMenu(monsterReference);
      return;
    }

    // 3. Standard Battle Phase attacks
    if (game.currentTurn !== 'player' || game.currentPhase !== 'battle') return;

    if (
      side === 'player'
      && ['monster', 'extra-monster'].includes(zoneType)
      && game.getMonsterEntry?.('player', monsterReference)
    ) {
      // A quick effect may be available even if this monster cannot attack.
      const card = game.getMonsterEntry('player', monsterReference).card;
      const effects = game.getAvailableActions?.('player')?.nativeActions?.filter(action =>
        action.cardUid === card.uid && action.kind === 'SELECT_ACTIVATE') || [];
      if (effects.length && (selectedAttackerIndex === null
        || game.getMonsterZoneKey(selectedAttackerIndex) !== game.getMonsterZoneKey(monsterReference))) {
        const canAttack = !game.hasMonsterAttacked?.(monsterReference);
        const current = game;
        selectedAttackerIndex = null;
        updateBattleHighlights();
        const action = await requestUiDecision({
          side: 'player', type: 'battle-card-action', title: tokenDisplayName(card), anchorUid: card.uid,
          description: 'Choisissez une action de combat.',
          choices: [...(canAttack ? [{ value: 'attack', label: 'CHOISIR UNE CIBLE D’ATTAQUE' }] : []),
            ...effects.map(effect => ({ value: effect.id, label: effect.label }))]
        });
        if (current !== game || game.currentTurn !== 'player' || game.currentPhase !== 'battle'
          || game.isResolvingAction || game.getMonsterEntry('player', monsterReference)?.card.uid !== card.uid) return;
        if (action !== 'attack' || !canAttack) {
          if (effects.some(effect => effect.id === action)) await game.activateNativeAction(action);
          return;
        }
      }
      if (game.hasMonsterAttacked?.(monsterReference)) {
        addLogEntry('Ce monstre ne peut pas attaquer actuellement.', 'danger');
        return;
      }

      const pan = getZonePan(side, index);
      playClick(pan);

      // Reset previous select
      document.querySelectorAll('.player-m-zone, .extra-m-zone.player-controlled')
        .forEach(z => z.classList.remove('attacker-active'));

      const selectedKey = selectedAttackerIndex === null
        ? null : game.getMonsterZoneKey?.(selectedAttackerIndex);
      const clickedKey = game.getMonsterZoneKey?.(monsterReference);
      if (selectedKey === clickedKey) {
        selectedAttackerIndex = null;
      } else {
        selectedAttackerIndex = monsterReference;
        zone.classList.add('attacker-active');
      }
      updateBattleHighlights();
    }
    else if (
      side === 'opponent'
      && ['monster', 'extra-monster'].includes(zoneType)
      && selectedAttackerIndex !== null
      && zone.classList.contains('can-target')
    ) {
      // An empty highlighted zone represents a direct attack, not a missing
      // defender. The native core still decides whether that attack is legal.
      const defender = game.getMonsterEntry?.('opponent', monsterReference);
      const attacker = selectedAttackerIndex;
      const direct = zone.dataset.directTarget === 'true';
      selectedAttackerIndex = null;
      updateBattleHighlights();
      if (direct && !defender) await game.executeAttack(attacker, null);
      else if (!direct && defender) await game.executeAttack(attacker, monsterReference);
    }
  });

  // Right click handler to change battle position (Attack/Defense) or Flip Summon
  zone.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (activeDialog || pendingDecisionResolver) return;
    if (!game || game.currentTurn !== 'player' || !game.currentPhase.startsWith('main') || game.isResolvingAction || game.pendingSummon || game.pendingExtraSummon) return;

    const zoneType = zone.dataset.zoneType;
    const side = zone.dataset.side;
    const index = parseInt(zone.dataset.index);

    const monsterReference = zoneType === 'extra-monster'
      ? { zoneType: 'extra', zoneIndex: index }
      : index;

    if (
      side === 'player'
      && ['monster', 'extra-monster'].includes(zoneType)
      && game.getMonsterEntry?.('player', monsterReference)
    ) {
      game.toggleMonsterPosition(monsterReference);
    }
  });

  zone.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      zone.click();
    } else if (event.key.toLowerCase() === 'r') {
      event.preventDefault();
      if (activeDialog || pendingDecisionResolver) return;
      const zoneType = zone.dataset.zoneType;
      const side = zone.dataset.side;
      const index = parseInt(zone.dataset.index);
      const monsterReference = zoneType === 'extra-monster'
        ? { zoneType: 'extra', zoneIndex: index }
        : index;
      if (side === 'player' && ['monster', 'extra-monster'].includes(zoneType)) {
        game?.toggleMonsterPosition(monsterReference);
      }
    }
  });
});

// Some browsers flatten nested CSS-3D hit testing to the board plane. If a
// visible legal zone is inside the pointer coordinates but the compositor
// reports the board or its shadow wrapper, forward to the unique legal zone.
// Listen on the field: a flattened click on the wrapper never reaches its child
// board, and the immersive view moves the same board into its CSS3D layer.
document.getElementById('parallax-container')?.addEventListener('click', event => {
  if (event.target.closest?.('.card-zone') || pendingDecisionResolver || activeDialog) return;
  if (event.target.closest?.('button, input, select, textarea, a, [role="dialog"], #board-decision-prompt')) return;
  if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)
    || (event.clientX === 0 && event.clientY === 0)) return;

  const matchingZones = [...document.querySelectorAll('.card-zone.active-zone, .card-zone.can-target')]
    .filter(zone => {
      const bounds = zone.getBoundingClientRect();
      return (
        event.clientX >= bounds.left
        && event.clientX <= bounds.right
        && event.clientY >= bounds.top
        && event.clientY <= bounds.bottom
      );
    });

  if (matchingZones.length !== 1) return;
  event.preventDefault();
  event.stopPropagation();
  matchingZones[0].click();
});

// Click outside board zones cancels attacker select, tribute summon or synchro summon
document.addEventListener('click', (e) => {
  if (
    !e.target.closest('.card-zone')
    && !e.target.closest('.hand-card-wrapper')
    && !e.target.closest('#btn-next-phase')
    && !e.target.closest('#btn-toggle-view')
    && !e.target.closest('#extra-deck-modal')
    && !e.target.closest('#action-modal')
    && !e.target.closest('#decision-modal')
    && !e.target.closest('#side-deck-modal')
    && !e.target.closest('#public-zone-modal')
    && !e.target.closest('#settings-modal')
    && !e.target.closest('#gameover-modal')
    && !e.target.closest('.real-duel-camera-controls')
  ) {
    if (selectedAttackerIndex !== null) {
      selectedAttackerIndex = null;
      document.querySelectorAll('.player-m-zone, .extra-m-zone.player-controlled')
        .forEach(z => z.classList.remove('attacker-active'));
      updateBattleHighlights();
    }
    if (game) {
      if (game.pendingSummon) {
        game.cancelSummonTribute();
      }
      if (game.pendingExtraSummon) {
        game.cancelExtraSummon();
      }
    }
    if (selectedHandUid !== null) {
      clearSelectedHandCard();
    }
  }
});

/**
 * Highlights enemy zones that can be targeted during battle
 */
function updateBoardZoneAccessibility() {
  document.querySelectorAll('.card-zone').forEach(zone => {
    const hasVisibleCard = Boolean(zone.querySelector(
      '.card-entity[data-card-visible="true"], .monster-hologram-entity[data-card-visible="true"]'
    ));
    const hasOwnSetCard = zone.dataset.side === 'player'
      && Boolean(zone.querySelector('.card-entity[data-card-visible="false"]'));
    const isPlacementTarget = zone.classList.contains('active-zone');
    const isTributeCandidate = zone.classList.contains('tribute-candidate');
    const isTributeSelected = zone.classList.contains('tribute-selected');
    const isAttackTarget = zone.classList.contains('can-target');
    const isAttacker = zone.classList.contains('attacker-active');
    const interactive = hasVisibleCard
      || hasOwnSetCard
      || isPlacementTarget
      || isTributeCandidate
      || isAttackTarget
      || isAttacker;
    const states = [];
    if (zone.dataset.zoneLocked === 'true') states.push('zone condamnée');
    if (hasOwnSetCard) states.push('votre carte face verso ; sélectionner pour les actions disponibles');
    if (isPlacementTarget) states.push('destination légale pour la carte sélectionnée');
    if (isTributeCandidate) {
      states.push(isTributeSelected ? 'matériel ou sacrifice sélectionné' : 'matériel ou sacrifice disponible');
    }
    if (isAttackTarget) states.push(zone.dataset.directTarget === 'true'
      ? 'attaque directe' : 'choisir comme cible d’attaque, vérification par le moteur');
    if (isAttacker) states.push('attaquant sélectionné');
    zone.tabIndex = interactive ? 0 : -1;
    zone.setAttribute('aria-disabled', interactive ? 'false' : 'true');
    if (isTributeCandidate || isAttacker) {
      zone.setAttribute('aria-pressed', (isTributeSelected || isAttacker) ? 'true' : 'false');
    } else {
      zone.removeAttribute('aria-pressed');
    }
    const baseLabel = zone.dataset.baseAriaLabel || zone.getAttribute('aria-label') || 'Zone de Duel';
    zone.setAttribute(
      'aria-label',
      states.length > 0 ? `${baseLabel}. ${states.join('. ')}.` : baseLabel
    );
  });
}

function updateBattleHighlights(dragging = false) {
  const directButton = document.getElementById('btn-attack-direct');
  if (directButton) {
    directButton.hidden = true;
    directButton.disabled = true;
    delete directButton.dataset.attacker;
  }
  document.querySelectorAll('.opponent-m-zone, .extra-m-zone').forEach(zone => {
    zone.classList.remove('can-target');
    delete zone.dataset.directTarget;
  });
  const choosing = game?.currentTurn === 'player' && game.currentPhase === 'battle'
    && !game.isResolvingAction && selectedAttackerIndex !== null && !pendingDecisionResolver;
  const attacker = choosing && game.getMonsterEntry?.('player', selectedAttackerIndex)?.card;
  if (!attacker || game.hasMonsterAttacked?.(selectedAttackerIndex)) {
    battleTargeting.clear();
    selectedAttackerIndex = null;
    document.querySelectorAll('.player-m-zone, .extra-m-zone.player-controlled')
      .forEach(zone => zone.classList.remove('attacker-active'));
    updateBoardZoneAccessibility();
    return;
  }

  // Battle commands report direct permission per attacker. The core may
  // narrow occupied targets later, after the attack costs have resolved.
  const opponents = game.getMonsterEntries?.('opponent') || [];
  const direct = game.getAvailableActions?.('player')?.directAttackCardUids;
  const canDirect = Array.isArray(direct) ? direct.includes(attacker.uid) : !opponents.length;
  if (directButton && canDirect) {
    directButton.hidden = false;
    directButton.disabled = false;
    directButton.dataset.attacker = attacker.uid;
    directButton.setAttribute('aria-label', 'Attaquer directement avec ' + attacker.name);
  }
  if (opponents.length) {
    for (const entry of opponents) {
      const zone = entry.zoneType === 'extra'
        ? document.querySelector(`.extra-m-zone[data-index="${entry.zoneIndex}"]`)
        : document.querySelector(`.opponent-m-zone[data-index="${entry.zoneIndex}"]`);
      zone?.classList.add('can-target');
    }
  } else if (canDirect) {
    document.querySelectorAll('.opponent-m-zone').forEach(zone => {
      zone.dataset.directTarget = 'true';
      zone.classList.add('can-target');
    });
  }
  updateBoardZoneAccessibility();
  if (dragging) battleTargeting.clear();
  else battleTargeting.refresh();
}

document.getElementById('btn-attack-direct')?.addEventListener('click', async event => {
  const button = event.currentTarget;
  if (button.hidden || button.disabled || selectedAttackerIndex === null || activeDialog
    || pendingDecisionResolver || !game || game.isResolvingAction || game.currentTurn !== 'player'
    || game.currentPhase !== 'battle') return;
  const attacker = selectedAttackerIndex;
  const card = game.getMonsterEntry?.('player', attacker)?.card;
  const legal = game.getAvailableActions?.('player')?.directAttackCardUids;
  if (!card || String(card.uid) !== button.dataset.attacker
    || (Array.isArray(legal) ? !legal.includes(card.uid) : game.getMonsterEntries('opponent').length)) {
    selectedAttackerIndex = null;
    updateBattleHighlights();
    return;
  }
  selectedAttackerIndex = null;
  updateBattleHighlights();
  await game.executeAttack(attacker, null);
});

/**
 * Adds an entry to the glass log sidebar
 */
function sanitizePublicLogMessage(message, type = 'system') {
  const text = String(message ?? '');
  if (type === 'opponent' && /^L['’]adversaire pioche\s*:/i.test(text)) {
    return "L’adversaire pioche une carte.";
  }
  return text;
}

function addLogEntry(message, type = 'system') {
  const logContent = document.getElementById('log-content');
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;

  // Basic markdown bolding parsing: **text** -> <strong>text</strong>
  const publicMessage = sanitizePublicLogMessage(message, type);
  const parsed = escapeHtml(publicMessage).replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  entry.innerHTML = parsed;

  logContent.appendChild(entry);
  while (logContent.childElementCount > MAX_LOG_ENTRIES) {
    logContent.firstElementChild?.remove();
  }
  logContent.scrollTop = logContent.scrollHeight; // Auto scroll to bottom
}

/**
 * Card Inspector Display Updates
 */
let inspectedBoardCard = null;
function updateInspector(card) {
  inspectorRequest += 1;
  const display = document.getElementById('inspector-display');
  // A delayed pointer event may arrive just after a move or a concealment.
  if (!card || card.hidden || card.private || card.isHidden || card.location === 'deck'
    || (card.controllerId !== 'player' && (card.isSetFaceDown || card.location === 'hand'
      || (card.location === 'extra_deck' && !card.isFaceUpInExtraDeck)))) {
    inspectedBoardCard = null;
    display.innerHTML = `<div class="inspector-no-card">Survolez une carte ou un hologramme pour afficher ses détails.</div>`;
    return;
  }

  const isMonster = card.card_type === 'monster';
  const currentLevel = Number(typeof card.getLevel === 'function' ? card.getLevel() : card.level);
  const currentRank = Number(typeof card.getRank === 'function' ? card.getRank() : card.rank);
  const currentLinkRating = Number(card.linkRating ?? card.level);
  const levelStars = !isMonster ? '' : card.isLinkMonster
    ? `LIEN ${Number.isInteger(currentLinkRating) ? currentLinkRating : '—'}`
    : card.extra_type === 'xyz' || card.isXyzMonster === true
      ? `RANG ${Number.isInteger(currentRank) ? currentRank : '—'}`
      : Number.isInteger(currentLevel) && currentLevel > 0
        ? currentLevel <= 12 ? '★'.repeat(currentLevel) : `NIV. ${currentLevel}` : '';

  const atk = typeof card.getAtk === 'function' ? card.getAtk() : (card.atk !== undefined ? card.atk : 0);
  const def = typeof card.getDef === 'function' ? card.getDef() : (card.def !== undefined ? card.def : 0);
  const imgUrl = getInspectionImageUrl(card.id);
  const printed = card.isToken ? null : cardIdentity(card.id);
  const record = printed && cardReference(card);
  const visibleName = printed?.fr || tokenDisplayName(card);
  const safeName = escapeHtml(visibleName);
  const tokenOrigin = card.isToken && card.name && card.name !== visibleName
    ? `<div class="inspector-token-name" lang="en">${escapeHtml(card.name)} · ${escapeHtml(card.id)}</div>` : '';
  const safeType = escapeHtml(card.type);
  const safeDescription = escapeHtml(card.desc);
  const safeAttribute = escapeHtml(card.attribute || 'SPELL/TRAP');

  const statsHTML = isMonster
    ? `<div class="inspector-stats">
         <span class="inspector-stat-atk">ATK ${escapeHtml(atk)}</span>
         <span class="inspector-stat-def">DEF ${escapeHtml(def ?? '—')}</span>
         <span class="inspector-stat-lvl">${levelStars}</span>
       </div>`
    : `<div class="inspector-stats">
         <span class="inspector-stat-lvl" style="color:var(--neon-cyan)">${safeAttribute}</span>
       </div>`;

  const markup = `
    <div class="inspector-image-wrapper">
      ${imgUrl ? `<img src="${escapeHtml(imgUrl)}" alt="${safeName}">` : ''}
    </div>
    <div class="inspector-title">${safeName}</div>
    ${tokenOrigin}
    ${record ? `<a class="inspector-official" href="${escapeHtml(record.url)}" target="_blank" rel="noopener noreferrer">Fiche ${record.provider}${printed.cid ? " · " + printed.cid : ""} ↗</a>` : ''}
    <div class="inspector-type">${safeType}</div>
    ${statsHTML}
    ${publicAttachmentDetails(publicCardAttachments(card))}
    <div class="inspector-desc">${safeDescription}</div>
  `;
  if (inspectedBoardCard?.markup !== markup) {
    display.innerHTML = markup;
    const print = createCardPrint(card, imgUrl);
    if (print) display.querySelector('.inspector-image-wrapper').replaceChildren(print);
  }
  inspectedBoardCard = isPublicBoardCard(card) && card.uid ? { game, uid: card.uid, markup } : null;
}

const sideDeckModal = document.getElementById('side-deck-modal');
const sideDeckEditor = document.getElementById('side-deck-editor');
const sideDeckScore = document.getElementById('side-deck-score');
const sideDeckFeedback = document.getElementById('side-deck-feedback');
const firstPlayerChoice = document.getElementById('first-player-choice');
const startNextDuelBtn = document.getElementById('btn-start-next-duel');
const clearSideSelectionBtn = document.getElementById('btn-clear-side-selection');
const abandonMatchBtn = document.getElementById('btn-abandon-match');
const nextFirstPlayerInputs = document.querySelectorAll('input[name="next-first-player"]');

function isExtraDeckCard(card) {
  return isTemplateExtraDeckCard(card);
}

function getCardStrategicScore(card) {
  const fixedScores = {
    '12580477': 3200, // Raigeki
    '44095762': 3000, // Mirror Force
    '83764718': 2900, // Monster Reborn
    '04206964': 2500, // Trap Hole
    '24094653': 2400 // Polymerization
  };
  const fixed = fixedScores[String(card?.id)];
  if (fixed) return fixed;
  const attack = Number(card?.atk ?? card?.baseAtk ?? 0);
  const defense = Number(card?.def ?? card?.baseDef ?? 0);
  const extraBonus = isExtraDeckCard(card) ? 500 : 0;
  return Math.max(attack, defense * 0.72) + extraBonus;
}

function buildAISideDeckDraft() {
  const editorModel = matchController?.getSideDeckEditorModel('opponent');
  if (!editorModel?.activeDeck) return null;
  // A failed native launch keeps both legal drafts. The previous AI choice
  // is part of that checkpoint, even when it chose to make no exchanges.
  if (editorModel.hasStagedChanges) return editorModel.draftDeck;
  const draft = structuredClone(editorModel.activeDeck);
  if (selectedAiDifficulty === 'easy' || draft.sideDeck.length === 0) return draft;

  let bestSwap = null;
  draft.sideDeck.forEach((sideCard, sideIndex) => {
    const section = isExtraDeckCard(sideCard) ? 'extraDeck' : 'mainDeck';
    draft[section].forEach((activeCard, deckIndex) => {
      const improvement = getCardStrategicScore(sideCard) - getCardStrategicScore(activeCard);
      if (
        !bestSwap
        || improvement > bestSwap.improvement
        || (
          improvement === bestSwap.improvement
          && `${sideCard.id}:${activeCard.id}` < `${bestSwap.sideCard.id}:${bestSwap.activeCard.id}`
        )
      ) {
        bestSwap = {
          section,
          sideIndex,
          deckIndex,
          sideCard,
          activeCard,
          improvement
        };
      }
    });
  });

  if (bestSwap?.improvement > 0) {
    draft[bestSwap.section][bestSwap.deckIndex] = bestSwap.sideCard;
    draft.sideDeck[bestSwap.sideIndex] = bestSwap.activeCard;
  }
  return draft;
}

const resumePanel = document.getElementById('duel-resume');
const resumeError = document.getElementById('duel-resume-error');
const resumeButton = document.getElementById('btn-resume-duel');
const deleteDuelButton = document.getElementById('btn-delete-duel');
const suspendButton = document.getElementById('btn-suspend-duel');
let resumingDuel = false;
let lastDuelSave = null;

function showSavedDuel() {
  const text = readStoredValue(STORAGE_KEYS.activeDuel);
  resumePanel.hidden = !text;
  if (!text) return;
  resumeError.textContent = '';
  const detail = document.getElementById('duel-resume-detail');
  try {
    const state = readDuelSave(text);
    const trial=state.mode==='strict'&&!state.match&&!state.campaign&&constructionTrial(state.club?.id);
    const mode = state.campaign ? (cityEntry(state.campaign.id)?'Tournoi · ':'Défi · ') + getMission(state.campaign.id).title
      : trial ? 'Club · '+trial.name : state.match ? resumeMatchLabel(state.match) : state.mode === 'native' ? 'Duel libre' : 'TCG Advanced';
    const checkpoint = resumeCheckpointLabel(state);
    detail.textContent = mode + ' · Tour ' + state.turn + ' · ' + new Date(state.savedAt).toLocaleString('fr-FR')
      + (checkpoint ? ' · ' + checkpoint : '')
      + (state.clock ? ' · Le temps Swiss continue de courir.' : '')
      + (trial ? ' · Sans les exemplaires requis dans votre collection, la reprise reste possible en Duel libre sans victoire du Club.' : '');
    document.getElementById('btn-export-duel').hidden = false;
    resumeButton.hidden = false;
  } catch {
    document.getElementById('btn-export-duel').hidden = true;
    detail.textContent = 'Cette sauvegarde est illisible ou incompatible.';
    resumeButton.hidden = true;
  }
}

function clearDuelSave() {
  lastDuelSave = null;
  document.getElementById('duel-save-warning').hidden = true;
  removeStoredValue(STORAGE_KEYS.activeDuel);
  resumePanel.hidden = true;
}

function savePendingSelection(values) {
  if (!pendingDecisionResolver || !game?._record || !game.pendingSelectionRequest || !game._prompt
    || game._prompt !== game.runtime?.pendingPrompt || game._prompt.player !== game.playerController) return;
  if (matchClock?.expired) { finishMatchAtTime(); return; }
  persistActiveDuel(game.pendingSelectionRecord ?? game._record, partialSelection(game._record, game.pendingSelectionRequest, values));
}

// Updating a journal filter must never commit a new engine answer or replace a
// partial selection. Even during an AI turn, edit only the last saved checkpoint.
duelHUD.recap.onFilterChange = filters => {
  if (!activeDuelInProgress || !lastDuelSave || readStoredValue(STORAGE_KEYS.activeDuel) !== lastDuelSave) return;
  try {
    const text = encodeDuelSave({ ...readDuelSave(lastDuelSave), filters });
    if (writeStoredValue(STORAGE_KEYS.activeDuel, text)) {
      lastDuelSave = text;
      return;
    }
  } catch { /* The previous checkpoint remains restorable. */ }
  announceStatus('Filtres du journal non enregistrés. La sauvegarde précédente est conservée.');
};

function persistActiveDuel(record, selection = null) {
  if (!activeDuelInProgress || !game || game._duelEnded || game.nativeError) return false;
  const box = document.getElementById('duel-backup');
  let saved = false;
  try {
    if (record) {
      const now = Date.now();
      // Options and manual suspension pass the engine's live record directly.
      // Keep the same format, scripts and team settings as Riding autosaves.
      if (record === game._record && game.ridingIdentity) record = { ...record, riding: game.ridingIdentity };
      const text = encodeDuelSave({ record, turn: game.turnCount, mode: selectedGameMode, deck: currentSelectedDeckId,
        difficulty: selectedAiDifficulty, match: matchController?.serializeCheckpoint() ?? null,
        ...(activeCampaignMissionId ? { campaign: { id: activeCampaignMissionId, resultId: campaignResultId, ...cityTicket } } : {}),
        ...(clubMatch ? {club:clubMatch.ticket} : {}),
        ...(selection ? { selection } : {}), filters: duelHUD.recap.currentFilters(),
        clock: matchClock?.serialize() ?? null, savedAt: now, startedAt: duelStartedAt || now });
      if (writeStoredValue(STORAGE_KEYS.activeDuel, text)) {
        saved = true;
        lastDuelSave = text;
      }
    }
  } catch { /* A failed local write must never stop the live Duel. */ }
  box.classList.toggle('failed', !saved);
  document.getElementById('duel-save-warning').hidden = saved;
  document.getElementById('duel-backup-status').textContent = saved
    ? 'Dernier choix proposé enregistré dans ce navigateur.' + (matchClock ? ' Le temps Swiss continue de courir.' : '')
    : 'Ce choix n’a pas pu être sauvegardé. Gardez cette page ouverte.';
  if (activeDialog === settingsModal) syncSuspendButton();
  return saved;
}

function allowNewDuel() {
  return !resumingDuel && (resumePanel.hidden || window.confirm('Remplacer la sauvegarde du Duel interrompu ?'));
}

const transferFile=document.getElementById('duel-transfer-file');
const transferStatus=document.getElementById('duel-transfer-status');
const transferReady=()=>activeDialog===startModal && !activeDuelInProgress && !resumingDuel;
document.getElementById('btn-export-duel').addEventListener('click',async ()=>{
  if(!transferReady())return;
  try {
    const [{encodeTransfer},{TRAVEL_KEY}]=await Promise.all([
      import('./src/ui/DuelTransfer.js'), import('./src/content/BeaconStory.js')
    ]);
    if(!transferReady())return;
    const raw=readStoredValue(STORAGE_KEYS.activeDuel);
    const text=encodeTransfer(raw,{circuit,progress:campaignController.progress,travel:readStoredJson(TRAVEL_KEY,null)});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));
    a.download='duel-suspendu.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    transferStatus.textContent='Sur l’autre appareil, choisissez « Importer un Duel » puis sélectionnez ce fichier.';
  } catch {transferStatus.textContent='Export impossible. Vérifiez le Duel et son carnet de campagne.';}
});
document.getElementById('btn-import-duel').addEventListener('click',()=>{
  if(transferReady())transferFile.click();
});
transferFile.addEventListener('change',async ()=>{
  const file=transferFile.files[0];
  transferFile.value='';
  if(!file||!transferReady())return;
  const panel=startModal.querySelector('.modal-content');
  resumingDuel=true;
  panel.inert=true;
  transferStatus.textContent='Vérification des Decks et des décisions dans le moteur du Duel…';
  try {
    const {transferLimit,importTransfer,transferSnapshot}=await import('./src/ui/DuelTransfer.js');
    if(file.size>transferLimit){transferStatus.textContent='Fichier trop volumineux. Maximum 4 Mio.';return;}
    const before=transferSnapshot(localStorage,STORAGE_KEYS);
    const imported=await importTransfer(await file.text(),{storage:localStorage,keys:STORAGE_KEYS,before,
      resources:await ensureNativeCatalogue(),builderOptions:nativeBuilderOptions,
      current:()=>activeDialog===startModal&&!activeDuelInProgress,confirm:message=>window.confirm(message)});
    if(imported){
      if(imported.circuit){
        circuit=imported.circuit;
        cityRaw=encodeCircuit(circuit);
        cityWarning='';
        citySummary();
      }
      if(imported.voyage){
        restoreJourney?.(imported.voyage.travel);
        campaignController.progress=imported.voyage.progress;
        campaignController.storageBlocked=false;
        campaignController.message='';
        campaignController.renderSummary();
      }
      lastDuelSave=null;
      showSavedDuel();
      transferStatus.textContent='Duel importé. Sélectionnez « Reprendre » pour continuer.';
      return;
    }
    transferStatus.textContent='Import annulé. Sauvegardes conservées.';
  } catch {
    transferStatus.textContent='Import impossible. Vérifiez le fichier, la version du moteur, le Match en cours et l’espace disponible.';
  } finally {
    panel.inert=false;
    resumingDuel=false;
    if(!resumePanel.hidden&&!resumeButton.hidden&&transferReady())resumeButton.focus();
  }
});

deleteDuelButton.addEventListener('click', () => {
  if (resumingDuel || !window.confirm('Effacer définitivement cette sauvegarde et le score éventuel du Match ?')) return;
  clearDuelSave();
  showSavedDuel();
  if (!resumePanel.hidden) resumeError.textContent = 'Suppression impossible. Vérifiez le stockage du navigateur.';
  else document.getElementById('start-modal-title').focus();
});

suspendButton.addEventListener('click', () => {
  if (activeDialog !== settingsModal || !activeDuelInProgress || pendingDecisionResolver
    || !game?._prompt || game.isResolvingAction || game.nativeError) return;
  if (matchClock?.expired) { finishMatchAtTime(); return; }
  if (!persistActiveDuel(game._record)) return;
  returnToConfiguration();
  showSavedDuel();
  requestAnimationFrame(() => { if (activeDialog === startModal) resumeButton.focus(); });
});

resumeButton.addEventListener('click', async () => {
  if (activeDialog !== startModal || resumingDuel || activeDuelInProgress) return;
  const raw = readStoredValue(STORAGE_KEYS.activeDuel);
  resumingDuel = true;
  resumeError.textContent = 'Vérification du Duel…';
  startModal.querySelector('.modal-content').inert = true;
  const unlock = () => {
    resumingDuel = false;
    startModal.querySelector('.modal-content').inert = false;
  };
  let activated = false;
  try {
    const saved = readDuelSave(raw);
    await ensureNativeCatalogue();
    if (readStoredValue(STORAGE_KEYS.activeDuel) !== raw || activeDialog !== startModal) {
      showSavedDuel();
      return;
    }
    const { controller, launch, decks, mission } = resolveDuelSave(saved, nativeBuilderOptions(saved.mode), campaignController.progress, circuit);
    const construction=saved.club&&circuit?
      (await import('./src/content/StarCollectionDeck.js')).resumeConstruction(saved,clubContext,nativeBuilderOptions('strict')):null;
    if(readStoredValue(STORAGE_KEYS.activeDuel)!==raw||activeDialog!==startModal)return;
    leaveCampaign();
    if (mission||construction) {
      campaignPreviousPreferences = { mode: selectedGameMode, difficulty: selectedAiDifficulty, series: selectedDuelSeries };
      clubMatch=construction;
      activeCampaignMissionId = mission?.id??null;
      if (mission?.venue) cityTicket = {stake:saved.campaign.stake, round:saved.campaign.round, revision:saved.campaign.revision};
    }
    selectedGameMode = saved.mode;
    selectedDuelSeries = launch ? 'match' : 'single';
    selectedAiDifficulty = saved.difficulty;
    selectDeckChoice([...choiceCards].find(card => card.dataset.deckId === saved.deck));
    updateModeControls();
    matchController = controller;
    pendingMatchLaunch = launch;
    syncMatchClock(saved.clock);
    if (controller?.getViewModel().status === 'complete') return;
    startHologramHum();
    await initGameInstance(launch, () => {
      activated = true;
      unlock();
      closeDialog(startModal, { restoreFocus: false });
      resumePanel.hidden = true;
    }, { ...saved, decks });
    if (!activated && activeDialog === startModal) throw new Error('Reprise interrompue');
  } catch {
    if (!activated && activeDialog === startModal) {
      duelLaunchGeneration++;
      stopMatchClock();
      game?.dispose?.();
      game = matchController = pendingMatchLaunch = null;
      if (activeCampaignMissionId||clubMatch) { leaveCampaign(); updateModeControls(); }
      activeDuelInProgress = false;
      stopHologramHum();
      resumeError.textContent = 'Impossible de reproduire le Duel. Vérifiez le chargement ou la version du jeu et réessayez. Sauvegarde conservée.';
    }
  } finally {
    unlock();
    if (!activated && activeDialog === startModal) resumeButton.focus();
  }
});

// A restored tab can refresh the clock without changing any choice. Compare
// the actual preparation, not the timestamp. A consumed save is stale too.
function matchPreparationChanged() {
  if (staleSideDeck) return true;
  if (!lastMatchSave) return false;
  let raw;
  try { raw = localStorage.getItem(STORAGE_KEYS.activeMatch); }
  catch { return false; } // Storage disabled. Keep the local Match playable.
  if (!raw) return true;
  try {
    const saved = JSON.parse(raw);
    return saved.controller !== lastMatchSave.controller
      || saved.selectedDeckId !== lastMatchSave.selectedDeckId
      || saved.aiDifficulty !== lastMatchSave.aiDifficulty;
  } catch { return true; }
}

function showMatchConflict() {
  if (staleSideDeck) return true;
  if (!matchPreparationChanged()) return false;
  staleSideDeck = true;
  const status = document.getElementById('side-save-status');
  status.classList.add('match-save-warning');
  status.textContent = 'Le Match a changé dans un autre onglet. Actualisez pour reprendre sa dernière sauvegarde.';
  const retry = document.getElementById('side-save-retry');
  retry.textContent = 'Actualiser le Match';
  retry.hidden = false;
  document.getElementById('result-save-alert').textContent = status.textContent;
  document.getElementById('result-save-alert').classList.remove('hidden');
  sideDeckEditor.inert = firstPlayerChoice.inert = true;
  abandonMatchBtn.disabled = clearSideSelectionBtn.disabled = true;
  startNextDuelBtn.disabled = true;
  startNextDuelBtn.setAttribute('aria-disabled', 'true');
  if (activeDialog === sideDeckModal) retry.focus();
  return true;
}

function persistMatchBetweenDuels() {
  const view = matchController?.getViewModel();
  if (selectedDuelSeries !== 'match' || view?.status !== 'between_games') {
    return false;
  }
  if (showMatchConflict()) return false;
  const payload = {
    version: 1,
    controller: matchController.serializeCheckpoint(),
    selectedDeckId: currentSelectedDeckId,
    aiDifficulty: selectedAiDifficulty,
    clock: matchClock?.serialize() ?? null,
    savedAt: Date.now()
  };
  const saved = writeStoredValue(STORAGE_KEYS.activeMatch, JSON.stringify(payload));
  if (saved) lastMatchSave = payload;
  // Persist the warning independently of transient card/selection feedback.
  const status = document.getElementById('side-save-status');
  status.classList.toggle('match-save-warning', !saved);
  status.textContent = saved
    ? 'Préparation sauvegardée sur cet appareil.'
    : 'Dernières modifications non sauvegardées. Gardez cette page ouverte.';
  document.getElementById('side-save-retry').hidden = saved;
  document.getElementById('result-save-alert').classList.toggle('hidden', saved);
  return saved;
}

function clearPersistedMatch() {
  if (!matchPreparationChanged()) removeStoredValue(STORAGE_KEYS.activeMatch);
  lastMatchSave = null;
  if (staleSideDeck) {
    staleSideDeck = false;
    sideDeckEditor.inert = firstPlayerChoice.inert = false;
    abandonMatchBtn.disabled = clearSideSelectionBtn.disabled = false;
    document.getElementById('side-save-retry').textContent = 'Réessayer la sauvegarde';
    document.getElementById('result-save-alert').textContent = 'Match non sauvegardé. Gardez cette page ouverte et réessayez dans le Side Deck.';
  }
  document.getElementById('result-save-alert').classList.add('hidden');
  document.getElementById('side-save-retry').hidden = true;
}

document.getElementById('side-save-retry').addEventListener('click', () => {
  if (activeDialog !== sideDeckModal) return;
  if (staleSideDeck) {
    returnToConfiguration();
    duelStatistics = readDuelStatistics();
    renderDuelStatistics();
    if (!restorePersistedMatchBetweenDuels()) showSavedDuel();
    return;
  }
  if (matchClock?.expired) { finishMatchAtTime(); return; }
  if (persistMatchBetweenDuels()) document.getElementById('side-save-status').focus();
});

function stopMatchClock() {
  if (matchClockInterval !== null) clearInterval(matchClockInterval);
  matchClockInterval = null;
  matchClock = null;
  for (const id of ['match-clock', 'side-deck-clock', 'result-match-clock',
    'side-deck-countdown', 'result-side-clock', 'side-deck-alert', 'result-side-alert']) {
    document.getElementById(id)?.classList.add('hidden');
  }
}

function syncMatchClock(snapshot = null) {
  const view = matchController?.getViewModel();
  if (view?.tournamentPolicy !== 'TCG_EU_SWISS' || !['active', 'between_games'].includes(view.status)) {
    stopMatchClock();
    return;
  }
  if (matchClockInterval !== null) clearInterval(matchClockInterval);
  const clock = new TCGMatchClock({ snapshot, onSidingChange: () => render() });
  matchClock = clock;
  const render = () => {
    const text = `SWISS TCG · ${clock.label()}`;
    const side = clock.sideLabel();
    for (const id of ['match-clock', 'side-deck-clock', 'result-match-clock']) {
      const label = document.getElementById(id);
      if (!label) continue;
      label.textContent = text;
      label.classList.toggle('hidden', id !== 'match-clock' && side === null);
    }
    for (const id of ['side-deck-countdown', 'result-side-clock']) {
      const label = document.getElementById(id);
      if (!label) continue;
      label.classList.toggle('hidden', side === null);
      if (side !== null) label.textContent = `SIDE DECK · ${side}`;
    }
    for (const id of ['side-deck-alert', 'result-side-alert']) {
      const alert = document.getElementById(id);
      if (!alert) continue;
      const expired = side === '00:00' && !clock.expired;
      alert.classList.toggle('hidden', !expired);
      // A single polite announcement, independent of the exchange feedback.
      if (expired && !alert.textContent) alert.textContent = 'Délai de trois minutes atteint. Terminez la préparation du Duel.';
      if (!expired && alert.textContent) alert.textContent = '';
    }
  };
  // Legacy saves only carried the round deadline. Give those an advisory
  // window on first restore without extending the actual Swiss round.
  if (view.status === 'between_games') clock.beginSiding();
  const tick = () => {
    if (matchClock !== clock) return;
    render();
    if (clock.expired) finishMatchAtTime();
  };
  tick();
  if (matchClock) matchClockInterval = setInterval(tick, 1000);
}

function finishMatchAtTime() {
  const view = matchController?.getViewModel();
  if (view?.tournamentPolicy !== 'TCG_EU_SWISS' || !['active', 'between_games'].includes(view.status)) return false;
  if (showMatchConflict()) { stopMatchClock(); return false; }
  const result = matchController.endMatchAtTime();
  clearDuelSave();
  updateMatchScoreboard();
  duelLaunchGeneration += 1;
  stopMatchClock();
  clearPersistedMatch();
  game?.dispose?.();
  activeDuelInProgress = false;
  lastDuelResult = null;
  privateCardInspection.clear();
  publicCardConfirmation.clear();
  stopHologramHum();
  stopBGM();
  window.speechSynthesis?.cancel?.();
  cancelUiAnimations();
  cancelBoardAnimations(document.getElementById('duel-board'));
  if (pendingDecisionResolver) finishDecision(undefined);
  if (activeDialog) closeDialog(activeDialog, { restoreFocus: false });
  document.getElementById('gameover-title').textContent = 'TEMPS ÉCOULÉ · DOUBLE DÉFAITE';
  document.getElementById('gameover-text').textContent = `Le Match n’est pas terminé après 50 minutes. La politique Swiss KDE-E attribue une défaite aux deux joueurs. Duels terminés : Vous ${result.scores.player} — ${result.scores.opponent} Adversaire.`;
  restartBtn.textContent = 'NOUVEAU MATCH';
  restartBtn.classList.remove('hidden');
  for (const id of ['btn-result-city','btn-result-story','btn-result-campaign']) document.getElementById(id)?.classList.add('hidden');
  document.body.classList.add('duel-ended');
  syncPendingDecisionControls();
  endTurnBtn?.classList.add('hidden');
  selectedAttackerIndex = selectedHandUid = pendingAction = null;
  pendingMatchLaunch = null;
  openDialog(gameoverModal, restartBtn);
  announceStatus('Temps écoulé. Double défaite du Match Swiss TCG.');
  return true;
}

function restorePersistedMatchBetweenDuels() {
  const payload = readStoredJson(STORAGE_KEYS.activeMatch, null);
  if (!payload || payload.version !== 1 || typeof payload.controller !== 'string') {
    if (payload) clearPersistedMatch();
    return false;
  }
  try {
    const restored = MatchController.deserialize(payload.controller, { engineOptions: nativeBuilderOptions('strict') });
    const view = restored.getViewModel();
    // The generic Match API also supports other formats and deckless score
    // tracking. The solo TCG editor needs a registered deck for both seats.
    if (view.status !== 'between_games' || view.formatId !== 'TCG_ADVANCED'
      || !['player', 'opponent'].every(id => view.players.some(player => player.id === id && player.hasRegisteredDeck))) {
      clearPersistedMatch();
      return false;
    }
    if (view.tournamentPolicy === 'TCG_EU_SWISS') {
      if (!payload.clock) throw new Error('Le chronomètre du Match sauvegardé est absent.');
      new TCGMatchClock({ snapshot: payload.clock });
    }
    lastMatchSave = payload;
    matchController = restored;
    pendingMatchLaunch = null;
    selectedDuelSeries = 'match';
    selectedGameMode = 'strict';
    selectedAiDifficulty = ['easy', 'normal', 'hard'].includes(payload.aiDifficulty)
      ? payload.aiDifficulty
      : 'normal';
    const restoredDeckChoice = [...choiceCards].find(
      choice => choice.dataset.deckId === String(payload.selectedDeckId || 'kaiba')
    );
    if (restoredDeckChoice) {
      selectDeckChoice(restoredDeckChoice);
    }
    writeStoredValue(STORAGE_KEYS.duelSeries, selectedDuelSeries);
    writeStoredValue(STORAGE_KEYS.gameMode, selectedGameMode);
    writeStoredValue(STORAGE_KEYS.difficulty, selectedAiDifficulty);
    updateModeControls();
    syncMatchClock(payload.clock ?? null);
    if (matchController.getViewModel().status === 'complete') return false;
    closeDialog(startModal, { restoreFocus: false });
    openSideDeckEditor();
    if (sideDeckFeedback) {
      sideDeckFeedback.textContent =
        `Match restauré avant le Duel ${view.nextDuel.gameNumber}. ${sideDeckFeedback.textContent}`;
    }
    announceStatus('Match restauré entre deux Duels.');
    return true;
  } catch {
    clearPersistedMatch();
    return false;
  }
}

function returnToConfiguration({ announce = false } = {}) {
  privateCardInspection.clear();
  publicCardConfirmation.clear();
  boardEvents.reset();
  duelHUD.reset();
  duelistAvatarReturnDialog = null;
  duelLaunchGeneration += 1;
  stopMatchClock();
  leaveCampaign();
  // Leaving the Duel also tears down the active immersive presentation. The
  // cached module may be reused later, but no Real-view animation remains
  // visible behind the configuration dialog.
  void duelViewController?.setMode('compact');
  activeDuelInProgress = false;
  duelStartedAt = 0;
  lastDuelResult = null;
  lpAnimationFrames.forEach(frameId => cancelAnimationFrame(frameId));
  lpAnimationFrames.clear();
  cancelUiAnimations();
  cancelBoardAnimations(document.getElementById('duel-board'));
  game?.dispose?.();
  game?.cancelPendingAsyncWork?.();
  game = null;
  matchController = null;
  pendingMatchLaunch = null;
  sideDeckDraft = null;
  selectedSideDeckCard = null;
  selectedAttackerIndex = null;
  selectedHandUid = null;
  pendingAction = null;
  clearPersistedMatch();
  stopHologramHum();
  stopBGM();
  window.speechSynthesis?.cancel?.();
  document.body.classList.remove('duel-ended');
  if (activeDialog) closeDialog(activeDialog, { restoreFocus: false });
  document.querySelectorAll('#gameover-modal, #side-deck-modal, #extra-deck-modal, #public-zone-modal')
    .forEach(dialog => closeDialog(dialog, { restoreFocus: false }));
  const matchStatus = document.getElementById('match-status');
  if (matchStatus) {
    matchStatus.textContent = '';
    matchStatus.classList.add('hidden');
  }
  resetBtn.textContent = 'ABANDONNER LE DUEL';
  // Neither suspension nor switching tabs should leave old hands and
  // inspections visible through the translucent configuration dialog.
  updateInspector(null);
  document.querySelectorAll('#player-hand, .card-zone, #log-content, #extra-deck-list, #public-zone-list, #decision-options, #side-deck-editor')
    .forEach(element => element.replaceChildren());
  updateModeControls();
  openDialog(startModal, document.querySelector('.deck-choice-card.active') || startBtn);
  if (announce) announceStatus('Retour à la configuration. Le Duel actif est fermé.');
}

function abandonCurrentDuel() {
  if (!game || !activeDuelInProgress) return false;
  const result = {
    winner: 'opponent',
    loser: 'player',
    reason: 'surrender',
    source: 'player'
  };
  const ended = game.endGame?.('opponent', 'surrender');
  if (ended === false && !recordedFinishedGames.has(game)) {
    handleGameOver(result);
  }
  return ended !== false;
}

window.addEventListener('beforeunload', event => {
  if (!activeDuelInProgress && (document.getElementById('side-save-retry').hidden || staleSideDeck)) return;
  event.preventDefault();
  event.returnValue = '';
});

window.addEventListener('storage', event => {
  if ((event.key === null || event.key === STORAGE_KEYS.activeMatch)
    && matchController?.getViewModel().status === 'between_games') showMatchConflict();
});

window.addEventListener('pagehide', () => {
  if (!activeDuelInProgress) persistMatchBetweenDuels();
  // Refresh only the clock. The current prompt could belong to the AI.
  else if (matchClock && lastDuelSave && readStoredValue(STORAGE_KEYS.activeDuel) === lastDuelSave) {
    try {
      const state = readDuelSave(lastDuelSave);
      const text = encodeDuelSave({ ...state, clock: matchClock.serialize() });
      if (writeStoredValue(STORAGE_KEYS.activeDuel, text)) lastDuelSave = text;
    } catch { /* The previous checkpoint still carries its absolute deadline. */ }
  }
});

function renderSideDeckEditor() {
  if (!sideDeckEditor || !sideDeckDraft) return;
  const draft = sideDeckDraft;
  const review = matchController.getSideDeckReview('player');
  if (!review) return;
  const scroll = new Map();
  for (const list of sideDeckEditor.querySelectorAll?.('.side-deck-card-list') || []) {
    scroll.set(list.dataset.section, list.scrollTop);
  }
  const canEdit = button => {
    if (staleSideDeck || !sideDeckEditor.contains(button) || sideDeckDraft !== draft
      || !matchController?.getViewModel().actions.canEditSideDeck) return false;
    if (matchClock?.expired) { finishMatchAtTime(); return false; }
    return true;
  };
  const previousFocus = document.activeElement?.classList?.contains('side-deck-card')
    ? {
      section: document.activeElement.dataset.section,
      index: document.activeElement.dataset.index
    }
    : null;
  sideDeckEditor.innerHTML = '';

  const tools = renderSideTools(document, sideDeckEditor, draft, selectedSideDeckCard, button => {
    if (!canEdit(button)) return;
    selectedSideDeckCard = null;
    sideDeckFeedback.textContent = 'Sélection annulée.';
    renderSideDeckEditor();
    sideDeckEditor.querySelector('.side-search')?.focus();
  });
  const createCardButton = (card, section, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'side-deck-card';
    button.dataset.section = section;
    button.dataset.index = String(index);
    button.classList.toggle(
      'selected',
      selectedSideDeckCard?.section === section && selectedSideDeckCard?.index === index
    );
    button.textContent = card.name;
    const targetSection = isExtraDeckCard(card) ? 'extraDeck' : 'mainDeck';
    const destination = targetSection === 'extraDeck' ? 'Extra' : 'Main';
    const inSide = section === 'sideDeck';
    if (inSide) button.dataset.destination = destination;
    if (selectedSideDeckCard && (selectedSideDeckCard.section === 'sideDeck') !== inSide) {
      const selected = draft[selectedSideDeckCard.section][selectedSideDeckCard.index];
      button.classList.add(isExtraDeckCard(selected) === isExtraDeckCard(card) ? 'compatible' : 'incompatible');
    }
    button.title = `${card.name} — ${card.type}`;
    button.setAttribute(
      'aria-label',
      `${card.name}, ${card.type || 'carte'}, ${inSide ? 'Side Deck vers ' + destination + ' Deck' : destination + ' Deck'}. Sélectionner pour échanger.`
    );
    button.setAttribute('aria-describedby', 'side-deck-feedback');
    button.setAttribute(
      'aria-pressed',
      selectedSideDeckCard?.section === section && selectedSideDeckCard?.index === index
        ? 'true'
        : 'false'
    );
    button.addEventListener('click', () => {
      // A detached button may still receive a queued click after a swap.
      if (!canEdit(button)) return;
      const current = { section, index };
      if (
        selectedSideDeckCard?.section === current.section
        && selectedSideDeckCard?.index === current.index
      ) {
        selectedSideDeckCard = null;
        sideDeckFeedback.textContent = 'Sélection annulée.';
        renderSideDeckEditor();
        return;
      }

      if (!selectedSideDeckCard) {
        selectedSideDeckCard = current;
        const target = inSide ? destination + ' Deck' : 'Side Deck';
        sideDeckFeedback.textContent = `${card.name} sélectionnée. Choisissez une carte compatible dans le ${target}.`;
        renderSideDeckEditor();
        return;
      }

      const first = selectedSideDeckCard;
      const firstIsSide = first.section === 'sideDeck';
      const secondIsSide = current.section === 'sideDeck';
      if (firstIsSide === secondIsSide) {
        selectedSideDeckCard = current;
        sideDeckFeedback.textContent = 'Sélectionnez une carte du Side Deck et une carte du Main ou de l’Extra Deck.';
        renderSideDeckEditor();
        return;
      }

      const sideRef = firstIsSide ? first : current;
      const deckRef = firstIsSide ? current : first;
      const sideCard = sideDeckDraft.sideDeck[sideRef.index];
      const deckCard = sideDeckDraft[deckRef.section]?.[deckRef.index];
      const compatible = deckRef.section === 'extraDeck'
        ? isExtraDeckCard(sideCard)
        : !isExtraDeckCard(sideCard);
      if (!sideCard || !deckCard || !compatible) {
        selectedSideDeckCard = null;
        sideDeckFeedback.textContent = deckRef.section === 'extraDeck'
          ? 'Une carte de l’Extra Deck doit être échangée contre une carte Extra du Side Deck.'
          : 'Une carte du Main Deck doit être échangée contre une carte Main du Side Deck.';
        renderSideDeckEditor();
        return;
      }

      sideDeckDraft[deckRef.section][deckRef.index] = sideCard;
      sideDeckDraft.sideDeck[sideRef.index] = deckCard;
      const staged = matchController.stageSideDeck('player', sideDeckDraft);
      if (!staged.valid) {
        sideDeckDraft[deckRef.section][deckRef.index] = deckCard;
        sideDeckDraft.sideDeck[sideRef.index] = sideCard;
        selectedSideDeckCard = null;
        sideDeckFeedback.textContent = staged.issues?.map(issue => issue.message || issue.code).join(' | ') || 'Échange refusé.';
        renderSideDeckEditor();
        return;
      }
      persistMatchBetweenDuels();
      selectedSideDeckCard = null;
      sideDeckFeedback.textContent = `${deckCard.name} et ${sideCard.name} ont été échangées.`;
      renderSideDeckEditor();
    });
    tools.add(button, card);
    return button;
  };

  const createSection = (title, section, cards) => {
    const wrapper = document.createElement('section');
    wrapper.className = 'side-deck-section';
    const heading = document.createElement('h3');
    heading.textContent = `${title} (${cards.length})`;
    const list = document.createElement('div');
    list.className = 'side-deck-card-list';
    list.dataset.section = section;
    cards.forEach((card, index) => list.appendChild(createCardButton(card, section, index)));
    wrapper.append(heading, list);
    return wrapper;
  };

  const registered = document.createElement('div');
  registered.className = 'side-deck-section-main';
  registered.append(
    createSection('MAIN DECK', 'mainDeck', sideDeckDraft.mainDeck),
    createSection('EXTRA DECK', 'extraDeck', sideDeckDraft.extraDeck)
  );
  sideDeckEditor.append(
    registered,
    createSection('SIDE DECK', 'sideDeck', sideDeckDraft.sideDeck)
  );

  // Public counts stay separate from this private comparison. Derive it
  // again after a reload, including older saves with no exchange history.
  const summary = document.createElement('section');
  summary.className = 'side-deck-summary';
  summary.setAttribute('aria-label', 'Bilan des échanges du Side Deck');
  const sizes = document.createElement('strong');
  sizes.textContent = matchController.getSideDeckCountLabel().replace('Side', 'Side Deck');
  const compare = document.createElement('span');
  const count = review.active.count;
  compare.textContent = count
    ? `${count} échange${count === 1 ? '' : 's'} depuis le dernier Duel`
    : 'Même composition qu’au dernier Duel';
  summary.append(sizes, compare);
  const appendChanges = (comparison, baseline) => {
    for (const { section, removed, added } of comparison.sections) {
      const changes = document.createElement('p');
      changes.className = 'side-deck-changes';
      changes.dataset.baseline = baseline;
      const names = cards => cards.map(c => c.name).join(', ');
      const zone = section === 'mainDeck' ? 'Main' : 'Extra';
      changes.textContent = `${zone} · Sorties — ${names(removed)} · Entrées — ${names(added)}`;
      summary.appendChild(changes);
    }
  };
  appendChanges(review.active, 'active');
  // From Duel 3 onwards, keeping the last Duel's Deck can still mean that
  // some cards from the registered Side Deck remain in the Main or Extra.
  if (review.previousDuelWasSided) {
    const initial = document.createElement('span');
    initial.className = 'side-deck-registration';
    const changes = review.registered.count;
    initial.textContent = changes
      ? `${changes} échange${changes === 1 ? '' : 's'} par rapport au Duel 1`
      : 'Composition du Duel 1 rétablie';
    summary.appendChild(initial);
    appendChanges(review.registered, 'registered');
  }
  if (review.undo || review.redo) {
    const history = document.createElement('div');
    history.className = 'side-history';
    history.setAttribute('role', 'group');
    history.setAttribute('aria-label', 'Historique de cette préparation');
    for (const [direction, label, keys] of [
      ['undo', 'Annuler', 'Control+z Meta+z'], ['redo', 'Rétablir', 'Control+y Control+Shift+z Meta+Shift+z']
    ]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.history = direction;
      button.disabled = !review[direction];
      button.textContent = `${label} (${review[direction]})`;
      button.title = direction === 'undo' ? 'Annuler la dernière modification (Ctrl + Z)'
        : 'Rétablir la modification (Ctrl + Maj + Z)';
      button.setAttribute('aria-keyshortcuts', keys);
      button.addEventListener('click', () => {
        if (button.disabled || !canEdit(button)) return;
        const next = matchController.stepSideDeck('player', direction);
        if (!next) return;
        sideDeckDraft = next;
        selectedSideDeckCard = null;
        sideDeckFeedback.textContent = direction === 'undo' ? 'Dernière modification annulée.' : 'Modification rétablie.';
        persistMatchBetweenDuels();
        renderSideDeckEditor();
        (sideDeckEditor.querySelector(`[data-history="${direction}"]:enabled`)
          || sideDeckEditor.querySelector('[data-history]:enabled'))?.focus({ preventScroll: true });
      });
      history.appendChild(button);
    }
    summary.appendChild(history);
  }
  const addReset = (baseline, label) => {
    const reset = document.createElement('button');
    reset.type = 'button';
    reset.dataset.reset = baseline;
    reset.textContent = label;
    reset.addEventListener('click', () => {
      if (!canEdit(reset)) return;
      sideDeckDraft = matchController.resetSideDeckDraft('player', baseline);
      selectedSideDeckCard = null;
      persistMatchBetweenDuels();
      sideDeckFeedback.textContent = baseline === 'registered'
        ? 'Deck du Duel 1 rétabli.' : 'Échanges de cette préparation annulés.';
      renderSideDeckEditor();
      sideDeckEditor.querySelector('.side-deck-summary')?.focus();
    });
    summary.appendChild(reset);
  };
  summary.tabIndex = -1;
  if (count) addReset('active', review.previousDuelWasSided
    ? 'Reprendre le Deck du dernier Duel' : 'Annuler les échanges');
  if (review.canRestoreRegistration) {
    addReset('registered', 'Reprendre le Deck du Duel 1');
  }
  sideDeckEditor.appendChild(summary);
  tools.filter();
  for (const list of sideDeckEditor.querySelectorAll?.('.side-deck-card-list') || []) {
    list.scrollTop = scroll.get(list.dataset.section) ?? 0;
  }

  if (previousFocus) {
    sideDeckEditor
      .querySelector(
        `.side-deck-card[data-section="${previousFocus.section}"][data-index="${previousFocus.index}"]`
      )
      ?.focus({ preventScroll: Boolean(selectedSideDeckCard) });
  }
  if (selectedSideDeckCard) {
    sideDeckEditor.querySelector('.side-tools')?.scrollIntoView({ block: 'nearest' });
  }
}

function updateNextDuelButtonState() {
  const view = matchController?.getViewModel();
  if (!startNextDuelBtn || !view?.nextDuel) return;
  const order = document.getElementById('side-deck-order');
  if (order) order.textContent = matchController.getScoreboard().next;
  if (staleSideDeck) return;
  startNextDuelBtn.disabled = view.nextDuel.firstPlayerDecisionRequired;
  startNextDuelBtn.setAttribute(
    'aria-disabled',
    view.nextDuel.firstPlayerDecisionRequired ? 'true' : 'false'
  );
}

function openSideDeckEditor() {
  let view = matchController?.getViewModel();
  if (!view || view.status !== 'between_games') return;
  updateMatchScoreboard();
  if (matchClock?.expired && finishMatchAtTime()) return;

  if (view.nextDuel.randomDecisionRequired) {
    view = matchController.recordRandomMethodWinner(chooseRandomParticipant());
  }

  const editorModel = matchController.getSideDeckEditorModel('player');
  sideDeckDraft = structuredClone(editorModel.draftDeck || editorModel.activeDeck);
  selectedSideDeckCard = null;
  const chooserIsPlayer = view.nextDuel.chooserPlayerId === 'player';
  if (sideDeckScore) {
    // A draw grants the winner of a new random method the choice of starter.
    // Re-read that saved entitlement on reload without rerolling or mistaking
    // the Duelist who starts for the one who was entitled to choose.
    const chooser = chooserIsPlayer ? 'Vous avez gagné le tirage au sort.' : 'L’IA a gagné le tirage au sort.';
    sideDeckScore.textContent = matchController.getScoreboard().summary
      + (view.games.at(-1)?.draw ? '\n' + chooser : '');
  }
  if (!chooserIsPlayer && view.nextDuel.firstPlayerDecisionRequired) {
    view = matchController.chooseFirstPlayer('opponent', 'opponent');
  }
  if (sideDeckFeedback) {
    const deckInstructions = editorModel.draftDeck.sideDeck.length
      ? 'Échangez deux cartes compatibles ou conservez votre Deck.'
      : 'Votre Side Deck est vide.';
    const firstPlayer = view.nextDuel.firstPlayerId;
    const startingOrder = !firstPlayer ? 'Choisissez qui commence.'
      : firstPlayer === 'player' ? 'Vous commencerez.' : 'L’adversaire commencera.';
    sideDeckFeedback.textContent = deckInstructions + ' ' + startingOrder;
  }
  firstPlayerChoice?.classList.toggle('hidden', !chooserIsPlayer);
  nextFirstPlayerInputs.forEach(input => {
    input.checked = view.nextDuel.firstPlayerId === input.value;
    input.disabled = !chooserIsPlayer;
  });
  persistMatchBetweenDuels();

  renderSideDeckEditor();
  updateNextDuelButtonState();
  const initialFocus = staleSideDeck ? document.getElementById('side-save-retry') : editorModel.draftDeck.sideDeck.length > 0
    ? sideDeckEditor.querySelector('.side-deck-card')
    : (
      document.querySelector('input[name="next-first-player"]:not(:disabled)')
      || startNextDuelBtn
    );
  openDialog(sideDeckModal, initialFocus);
}

nextFirstPlayerInputs.forEach(input => {
  input.addEventListener('change', () => {
    if (!input.checked || !matchController || staleSideDeck) return;
    if (matchClock?.expired) { finishMatchAtTime(); return; }
    try {
      matchController.chooseFirstPlayer('player', input.value);
      sideDeckFeedback.textContent = input.value === 'player'
        ? 'Vous avez choisi de commencer le prochain Duel.'
        : 'Vous avez choisi de laisser l’adversaire commencer.';
      persistMatchBetweenDuels();
      updateNextDuelButtonState();
    } catch (error) {
      sideDeckFeedback.textContent = error.message;
    }
  });
});

sideDeckModal.addEventListener('keydown', event => {
  if (activeDialog !== sideDeckModal || event.defaultPrevented || event.isComposing || event.altKey
    || !(event.ctrlKey || event.metaKey) || event.target.matches('input[type="search"], textarea, [contenteditable]')) return;
  const key = event.key.toLowerCase();
  if (key !== 'z' && key !== 'y') return;
  const direction = key === 'y' || event.shiftKey ? 'redo' : 'undo';
  const action = sideDeckEditor.querySelector(`[data-history="${direction}"]:enabled`);
  if (!action) return;
  event.preventDefault();
  if (!event.repeat) action.click();
});

clearSideSelectionBtn?.addEventListener('click', () => {
  selectedSideDeckCard = null;
  sideDeckFeedback.textContent = 'Sélection d’échange annulée.';
  renderSideDeckEditor();
});

abandonMatchBtn?.addEventListener('click', () => {
  if (window.confirm('Abandonner définitivement le Match et revenir à la configuration ? Le score en cours sera perdu.')) {
    returnToConfiguration({ announce: true });
  }
});

async function startNextDuel() {
  if (!matchController?.getViewModel().actions.canStartNextDuel || !sideDeckDraft) return;
  if (showMatchConflict()) return;
  if (matchClock?.expired) { finishMatchAtTime(); return; }
  const staged = matchController.stageSideDeck('player', sideDeckDraft);
  if (!staged.valid) {
    sideDeckFeedback.textContent = staged.issues.map(issue => issue.message).join(' ');
    return;
  }
  try {
    const aiDraft = buildAISideDeckDraft();
    if (aiDraft) {
      let aiStaged = matchController.stageSideDeck('opponent', aiDraft);
      if (!aiStaged.valid) {
        const unchangedAI = matchController.getSideDeckEditorModel('opponent').activeDeck;
        aiStaged = matchController.stageSideDeck('opponent', unchangedAI);
      }
      if (!aiStaged.valid) {
        sideDeckFeedback.textContent = 'Le Side Deck de l’IA n’a pas pu être validé.';
        return;
      }
    }
    // Keep the last legal Side Deck and choice until the core actually
    // starts. A failed import, deck load or reload must not lose the Match.
    const controller = matchController;
    const checkpoint = controller.toJSON();
    persistMatchBetweenDuels();
    if (staleSideDeck) return;
    const prepared = controller.prepareNextDuel();
    if (!prepared.valid) {
      sideDeckFeedback.textContent = prepared.issues.map(issue => issue.message).join(' ');
      return;
    }
    pendingMatchLaunch = prepared.launch;
    closeDialog(sideDeckModal, { restoreFocus: false });
    document.body.classList.remove('duel-ended');
    startHologramHum();
    let started = false;
    const loading = initGameInstance(prepared.launch, () => {
      // This fires before the first draw, even when the opening turn
      // waits on a player decision or immediately ends the Duel.
      started = true;
      matchClock?.endSiding();
      clearPersistedMatch();
    });
    const launchGeneration = duelLaunchGeneration;
    try {
      await loading;
    } finally {
      if (!started && controller === matchController && pendingMatchLaunch === prepared.launch
        && duelLaunchGeneration === launchGeneration && controller.getViewModel().status === 'active') {
        if (matchClock?.expired && finishMatchAtTime()) return;
        duelLaunchGeneration += 1;
        game?.dispose?.();
        game = null;
        pendingMatchLaunch = null;
        stopHologramHum();
        controller.restore(checkpoint);
        openSideDeckEditor();
        if (!staleSideDeck) sideDeckFeedback.textContent = 'Le Duel n’a pas pu démarrer. Vos échanges et votre choix sont conservés. Réessayez.';
      }
    }
  } catch (error) {
    sideDeckFeedback.textContent = error.message;
  }
}

startNextDuelBtn?.addEventListener('click', startNextDuel);

/**
 * Handles GameOver overlays
 */
function normalizeDuelEndReason(reason) {
  const normalized = String(reason || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  const aliases = {
    lp: 'lp_zero',
    life_points: 'lp_zero',
    life_points_zero: 'lp_zero',
    deckout: 'deck_out',
    deck_empty: 'deck_out',
    concede: 'surrender',
    concession: 'surrender',
    abandoned: 'surrender',
    tie: 'draw'
  };
  return aliases[normalized] || normalized || 'other';
}

function normalizeDuelResult(resultOrWinner, legacyDetails = null) {
  const raw = resultOrWinner && typeof resultOrWinner === 'object'
    ? resultOrWinner
    : {
      ...(legacyDetails && typeof legacyDetails === 'object'
        ? legacyDetails
        : (typeof legacyDetails === 'string' ? { reason: legacyDetails } : {})),
      winner: resultOrWinner
    };
  let winner = raw.winner ?? raw.winnerId ?? null;
  if (winner === 'draw' || raw.draw === true) winner = null;
  if (!['player', 'opponent'].includes(winner)) winner = null;
  const loser = ['player', 'opponent'].includes(raw.loser)
    ? raw.loser
    : winner === 'player'
      ? 'opponent'
      : winner === 'opponent'
        ? 'player'
        : null;

  let reason = normalizeDuelEndReason(raw.reason || raw.endReason);
  if (reason === 'other') {
    const loserDeck = loser === 'player' ? game?.playerDeck : game?.opponentDeck;
    const loserLp = loser === 'player' ? game?.playerLP : game?.opponentLP;
    if (Array.isArray(loserDeck) && loserDeck.length === 0 && Number(loserLp) > 0) {
      reason = 'deck_out';
    } else if (Number(loserLp) <= 0) {
      reason = 'lp_zero';
    } else if (winner === null) {
      reason = 'draw';
    }
  }
  if (winner === null && reason === 'other') reason = 'draw';
  return {
    winner,
    loser,
    reason,
    source: raw.source || raw.cause || null
  };
}

function getDuelResultMessage(result) {
  if (result.winner === null) {
    return 'Le Duel se termine sans vainqueur.';
  }
  const playerWon = result.winner === 'player';
  if (result.reason === 'exodia') {
    return playerWon
      ? 'Victoire par Exodia : vous avez réuni les cinq parties en main.'
      : 'Défaite par Exodia : l’adversaire a réuni les cinq parties en main.';
  }
  if (result.reason === 'deck_out') {
    return playerWon
      ? 'Victoire par Deck Out : l’adversaire ne pouvait plus piocher.'
      : 'Défaite par Deck Out : votre Deck ne contenait plus de carte à piocher.';
  }
  if (result.reason === 'surrender') {
    return playerWon
      ? 'Victoire par abandon de l’adversaire.'
      : 'Vous avez abandonné ce Duel.';
  }
  if (result.reason === 'lp_zero') {
    return playerWon
      ? 'Victoire : les Life Points de l’adversaire ont atteint zéro.'
      : 'Défaite : vos Life Points ont atteint zéro.';
  }
  return playerWon
    ? 'Vous remportez ce Duel.'
    : 'L’adversaire remporte ce Duel.';
}

function getDuelReasonLabel(reason) {
  return {
    lp_zero: 'Life Points à zéro',
    deck_out: 'Deck Out',
    exodia: 'Exodia',
    surrender: 'abandon',
    draw: 'nul',
    other: 'autre'
  }[reason] || 'autre';
}

function handleGameOver(resultOrWinner, legacyDetails = null) {
  privateCardInspection.clear();
  publicCardConfirmation.clear();
  if (matchClock?.expired && matchController?.getViewModel().tournamentPolicy) {
    finishMatchAtTime();
    return;
  }
  if (game && recordedFinishedGames.has(game)) return;
  clearDuelSave();
  const result = normalizeDuelResult(resultOrWinner, legacyDetails);
  lastDuelResult = result;
  activeDuelInProgress = false;
  stopHologramHum();
  stopBGM();
  window.speechSynthesis?.cancel?.();
  cancelUiAnimations();
  cancelBoardAnimations(document.getElementById('duel-board'));
  if (pendingDecisionResolver) finishDecision(undefined);
  const gameoverTitle = document.getElementById('gameover-title');
  const gameoverText = document.getElementById('gameover-text');
  let matchView = matchController?.getViewModel() || null;

  if (game) {
    recordedFinishedGames.add(game);
    duelStatistics.duels += 1;
    if (result.winner === 'player') duelStatistics.wins += 1;
    else if (result.winner === 'opponent') duelStatistics.losses += 1;
    else duelStatistics.draws += 1;
    const statisticsReason = ['lp_zero', 'deck_out', 'surrender', 'draw', 'exodia'].includes(result.reason)
      ? result.reason
      : 'other';
    duelStatistics.reasons[statisticsReason] += 1;
    duelStatistics.last = {
      reason: statisticsReason,
      reasonLabel: getDuelReasonLabel(statisticsReason),
      durationSeconds: duelStartedAt > 0
        ? Math.max(0, Math.round((Date.now() - duelStartedAt) / 1000))
        : 0,
      format: selectedDuelSeries,
      mode: selectedGameMode,
      difficulty: selectedAiDifficulty,
      recordedAt: new Date().toISOString()
    };
    writeStoredValue(STORAGE_KEYS.statistics, JSON.stringify(duelStatistics));
    renderDuelStatistics();
    if (selectedDuelSeries === 'match' && matchView?.status === 'active') {
      matchView = matchController.recordDuelResult(result.winner);
      updateMatchScoreboard();
      if (matchView?.status === 'between_games') {
        matchClock?.beginSiding();
        persistMatchBetweenDuels();
      } else clearPersistedMatch();
    }
  }

  const baseResultMessage = getDuelResultMessage(result);
  if (result.winner === 'player') {
    gameoverTitle.textContent = "VICTOIRE !";
    gameoverTitle.style.color = "var(--neon-cyan)";
    gameoverText.textContent = baseResultMessage;
  } else if (result.winner === 'opponent') {
    gameoverTitle.textContent = "DÉFAITE...";
    gameoverTitle.style.color = "var(--neon-magenta)";
    gameoverText.textContent = baseResultMessage;
  } else {
    gameoverTitle.textContent = "MATCH NUL";
    gameoverTitle.style.color = "var(--neon-gold)";
    gameoverText.textContent = baseResultMessage;
  }

  if (selectedDuelSeries === 'match' && matchView) {
    if (matchView.status === 'between_games') {
      gameoverTitle.textContent = result.winner === 'player'
        ? `DUEL ${matchView.games.length} GAGNÉ`
        : result.winner === 'opponent'
          ? `DUEL ${matchView.games.length} PERDU`
          : `DUEL ${matchView.games.length} NUL`;
      gameoverText.textContent =
        `${baseResultMessage} Score du Match : Vous ${matchView.scores.player} — ${matchView.scores.opponent} Adversaire. Préparez votre Side Deck avant le Duel suivant.`;
      restartBtn.textContent = 'PRÉPARER LE DUEL SUIVANT';
    } else if (matchView.status === 'complete') {
      stopMatchClock();
      const playerWon = matchView.winnerId === 'player';
      gameoverTitle.textContent = matchView.winnerId === null
        ? 'MATCH NUL'
        : playerWon ? 'MATCH GAGNÉ !' : 'MATCH PERDU';
      gameoverTitle.style.color = playerWon ? 'var(--neon-cyan)' : 'var(--neon-magenta)';
      gameoverText.textContent =
        `${baseResultMessage} Résultat final : Vous ${matchView.scores.player} — ${matchView.scores.opponent} Adversaire.`;
      restartBtn.textContent = 'NOUVEAU MATCH';
    }
  } else {
    restartBtn.textContent = 'RECOMMENCER';
  }

  cityReturn.classList.toggle('hidden', !cityTicket&&!clubMatch);
  const place=cityEntry(activeCampaignMissionId)?.venue;
  cityReturn.textContent=clubMatch?'RETOUR AU CLUB':place?.kingdom?'RETOUR AU ROYAUME':place?.soul?'RETOUR AU SOUVENIR':place?.battleCity?'RETOUR À DOMINO':place?.shadow?'RETOUR AUX OMBRES':place?.locator?'RETOUR AU TOURNOI':place?.flight?'RETOUR À BORD':place?.heat?.island?'RETOUR AUX ÎLES':'RETOUR EN VILLE';
  restartBtn.classList.toggle('hidden', Boolean(cityTicket||clubMatch));
  document.getElementById('btn-result-story').classList.toggle('hidden', !activeCampaignMissionId || Boolean(cityTicket));
  document.getElementById('btn-result-campaign').classList.toggle('hidden', !activeCampaignMissionId || Boolean(cityTicket));
  if (clubMatch) {
    if(markConstruction(circuit,clubMatch.trial.id,result.winner))saveCircuit();
    gameoverText.textContent+=' Club · '+clubMatch.trial.name+' · '+(result.winner==='player'?'Victoire enregistrée.':'Deck validé. Revanche disponible.')+' '+cityWarning;
  } else if (cityTicket) {
    cityTicket.summary = settle(circuit,{id:activeCampaignMissionId,resultId:campaignResultId,...cityTicket},result.winner || 'draw',campaignTracker?.snapshot(game))
      || 'Résultat déjà enregistré ou incompatible.';
    saveCircuit();
    gameoverText.textContent += ' '+cityTicket.summary+' '+cityWarning;
  } else if (activeCampaignMissionId && campaignTracker && game) {
    campaignTracker.observeState(game);
    const campaignResult = campaignController.complete(activeCampaignMissionId, result.winner || 'draw', campaignTracker.snapshot(game));
    gameoverText.textContent += ` ${campaignResult.summary}`;
    restartBtn.textContent = 'RÉESSAYER CE DÉFI';
  }

  const newlyUnlockedAvatars = refreshDuelistAvatarUnlocks();
  if (newlyUnlockedAvatars.length) {
    const names = newlyUnlockedAvatars.slice(0, 3).map(id => getDuelistAvatar(id)?.name).filter(Boolean);
    const remaining = newlyUnlockedAvatars.length > 3 ? ` et ${newlyUnlockedAvatars.length - 3} autre(s)` : '';
    gameoverText.textContent += ` Avatars débloqués : ${names.join(', ')}${remaining}.`;
  }

  document.body.classList.add('duel-ended');
  syncPendingDecisionControls();
  endTurnBtn?.classList.add('hidden');
  pendingAction = null;
  openDialog(gameoverModal, cityTicket||clubMatch ? cityReturn : restartBtn);
  announceStatus(`${gameoverTitle.textContent}. ${gameoverText.textContent}`);
}

/**
 * Card search debounce and fetch
 */
const searchInput = document.getElementById('search-input');
const searchResults = document.getElementById('search-results');
let searchTimeout = null;
let latestSearchRequest = 0;
let sandboxSearchController = null;

searchInput.addEventListener('input', () => {
  clearTimeout(searchTimeout);
  sandboxSearchController?.abort();
  latestSearchRequest += 1;

  const query = searchInput.value;
  if (selectedGameMode !== 'sandbox' || !query || query.trim().length < 2) {
    searchResults.innerHTML = '';
    return;
  }

  searchResults.innerHTML = '<div class="search-status">Recherche...</div>';
  const requestId = latestSearchRequest;
  const currentRequest = () => requestId === latestSearchRequest
    && query === searchInput.value && selectedGameMode === 'sandbox';

  searchTimeout = setTimeout(async () => {
    try { await ensureNativeCatalogue(); }
    catch { /* The bundled illustrated registry also works offline. */ }
    if (!currentRequest()) return;
    const cards = verifiedSearchResults(query, nativeCatalogueToolkit, nativeCatalogueResources);
    if (cards.length || /^\d+$/.test(query.trim())) {
      displaySearchResults(cards);
      return;
    }
    // Name variants can be suggested by the API. Its data is never rendered
    // or passed to the game. Every result is rebuilt from a bundled template.
    sandboxSearchController = new AbortController();
    const hints = await searchCards(query, { signal: sandboxSearchController.signal });
    if (currentRequest()) displaySearchResults(verifiedSearchResults(query, nativeCatalogueToolkit, nativeCatalogueResources, hints));
  }, 400);
});

function displaySearchResults(cards) {
  searchResults.innerHTML = '';

  if (cards.length === 0) {
    const status = document.createElement('div');
    status.className = 'search-status';
    status.textContent = nativeCatalogueResources
      ? 'Aucune carte jouable trouvée dans le catalogue.'
      : 'Catalogue complet indisponible. Aucun résultat local vérifié.';
    searchResults.appendChild(status);
    return;
  }

  cards.forEach(card => {
    const div = document.createElement('button');
    div.type = 'button';
    div.className = 'result-card-item';
    div.dataset.id = card.id;

    // Use cropped image for search result thumbnail
    const thumbnail = document.createElement('div');
    thumbnail.className = 'result-card-img';
    const thumbnailUrl = getCardCroppedImageUrl(card.id);
    const print = createCardPrint(card, thumbnailUrl);
    if (print) thumbnail.appendChild(print);
    else if (thumbnailUrl !== '/custom-card-back.png') thumbnail.style.backgroundImage = `url("${thumbnailUrl}")`;

    const cardName = document.createElement('div');
    cardName.className = 'result-card-name';
    cardName.textContent = card.name;
    div.append(thumbnail, cardName);

    const destination = isTemplateExtraDeckCard(card) ? 'votre Extra Deck' : 'votre main';
    div.title = `Ajouter ${card.name} (${card.id}) à ${destination}`;
    div.setAttribute('aria-label', div.title);
    div.addEventListener('click', () => {
      if (!game || game.winner) return;
      if (selectedGameMode !== 'sandbox' || game.rulesMode !== 'sandbox') {
        addLogEntry("La recherche API est disponible uniquement en mode Anime Sandbox.", 'system');
        return;
      }
      if (game.currentTurn !== 'player' || !game.currentPhase.startsWith('main') || game.isResolvingAction) {
        addLogEntry("Le mode Sandbox peut ajouter une carte uniquement pendant votre Main Phase.", 'system');
        return;
      }
      playClick();

      const cardState = game.addSandboxCard(card.id);
      if (cardState) {
        addLogEntry(`Ajouté à ${destination} : **${cardState.name}**`, 'player');
      }
    });

    searchResults.appendChild(div);
  });
}

/**
 * Helper to calculate stereo panning based on zone index
 */
function getZonePan(side, idx) {
  return side === 'player' ? (idx - 2) * 0.35 : (2 - idx) * 0.35;
}

/**
 * Custom color based on card attribute
 */
function getAttributeColor(attribute) {
  if (!attribute) return '#00ffff';
  switch (attribute.toLowerCase()) {
    case 'light': return '#ffd700';
    case 'dark': return '#ba55d3';
    case 'fire': return '#ff4500';
    case 'water': return '#00bfff';
    case 'wind': return '#32cd32';
    case 'earth': return '#d2691e';
    default: return '#00ffff';
  }
}

/**
 * Projectile style based on monster race
 */
function getAttackProjType(card, motif) {
  if (!card) return 'beam';
  if (card.id === '89631139' || card.id === '23995346') {
    return 'signature-blueeyes';
  }
  if (card.id === '46986414' || card.id === '38033121') {
    return 'signature-darkmagician';
  }
  if (motif?.shape === 'slash') return 'slash';
  if (['lightning', 'spark-bolt', 'raigeki', 'lightning-storm'].includes(motif?.id)) return 'bolt';
  if (['water', 'torrential-tribute'].includes(motif?.id)) return 'wave';
  if (motif?.id === 'dragon-flame') return 'flame';
  if (motif?.shape === 'beam') return 'beam';
  if (motif?.shape === 'rune' || motif?.shape === 'orb') return 'rune';
  const race = card.race ? card.race.toLowerCase() : '';
  if (race.includes('spellcaster') || race.includes('fiend')) {
    return 'magic';
  } else if (race.includes('warrior')) {
    return 'slash';
  }
  return 'beam';
}

/**
 * Central event visual routing system
 */
function handleGameAnimations(event) {
  // Private confirmations belong only to their authorized local inspection.
  // Consume even rejected inspect payloads before any public event consumer.
  if (event?.type === 'inspect') {
    publicCardConfirmation.clear();
    privateCardInspection.handle(event, game);
    return;
  }
  if (event?.private === true) return;
  if (publicCardConfirmation.handle(event, game)) privateCardInspection.clear();
  campaignTracker?.recordAnimation(event);
  const rendered3D = duelViewController?.playAnimation?.(event) === true;
  const native = typeof game?.activateNativeAction === 'function';
  if (native || (event.type === 'discard' && event.publicDiscard === true)) {
    duelHUD.handle(event, rendered3D);
    playDuelCue(event);
  }
  // A native declaration can still be negated or replayed. Only the
  // calculation launches a projectile. Sandbox already emits at contact.
  if (event.nativeAttackId && ['attack-direct', 'attack-monster'].includes(event.type)) return;
  if (event.type === 'attack-impact') {
    if (!event.nativeAttackId || event.nativeBattleConfirmed !== true || typeof event.direct !== 'boolean') return;
    scoreStrike(event);
    event = { ...event, type: event.direct ? 'attack-direct' : 'attack-monster' };
  }
  const boardEl = document.getElementById('duel-board');

  // Native stateChanged has already rendered the complete batch. Do not
  // overwrite it with a transient public copy (no UID), a hidden summon
  // (no card), or a hand/GY effect whose index is not a Spell/Trap slot.
  if (event.type === 'summon' && event.nativeSummonConfirmed === true) {
    if (event.hidden || event.faceDown || !event.card) return;
    const procedure = publicSummonSound(event);
    if (!procedure) return;
    playSummon(getZonePan(event.target, event.zoneIndex), procedure);
    if (rendered3D || !getMotionDuration(800)) return;
    const zone = findMonsterZoneElement(boardEl, event.target, event);
    const holo = zone?.querySelector('.monster-hologram-entity[data-card-visible="true"]');
    if (holo && !holo.classList.contains('face-down') && holo.dataset.id === String(event.card.id)) {
      holo.classList.add('spawning');
      scheduleUiAnimation(() => holo.classList.remove('spawning'), 800);
    }
    return;
  }
  if (event.type === 'activate' && (event.nativeChain === true || event.nativeAction === 'set')) {
    if (event.nativeChain && ['spell', 'field'].includes(event.zoneType)) {
      const kind = publicActivation(event);
      if (kind) {
        playActivation(kind, getZonePan(event.target, event.zoneIndex));
        if (!rendered3D) animateBoardActivation(boardEl, event, !!getMotionDuration(740));
      }
    }
    if (!event.nativeChain && !event.hidden && !event.faceDown) playClick(['spell', 'field'].includes(event.zoneType)
      ? getZonePan(event.target, event.zoneIndex) : 0);
    return;
  }

  // A Chain may continue after a card changes visibility. Refresh that public
  // zone at resolution instead of leaving its old artwork until the Chain ends.
  if (event.type === 'set-monster' || event.type === 'flip-summon'
    || (event.type === 'toggle-position' && event.publicReveal === true
      && ['main', 'extra'].includes(event.zoneType || 'main'))) {
    const reference = { zoneType: event.zoneType || 'main', zoneIndex: event.zoneIndex };
    syncZoneCard(findMonsterZoneElement(boardEl, event.target, reference),
      game?.getMonsterEntry?.(event.target, reference)?.card || null, event.target);
  } else if (event.type === 'mystical-space-typhoon-cinematic') {
    const zone = event.zoneType === 'field' ? document.getElementById(`${event.target}-field-zone`)
      : boardEl.querySelector(`.${event.target}-s-zone[data-index="${event.zoneIndex}"]`);
    const card = event.zoneType === 'field' ? game?.[`${event.target}FieldSpell`]
      : game?.getSideState?.(event.target)?.spells[event.zoneIndex];
    syncZoneCard(zone, card || null, event.target);
    duelViewController?.update(game);
  }

  if (event.type === 'summon') {
    const side = event.target;
    const idx = event.zoneIndex;
    const card = event.card;

    const zoneEl = findMonsterZoneElement(boardEl, side, {
      zoneType: event.zoneType || 'main',
      zoneIndex: idx
    });

    if (zoneEl) {
      spawnHologram(zoneEl, card, side === 'opponent');
      playSummon(getZonePan(side, idx));
    }
  }
  else if (event.type === 'toggle-position' && ['main', 'extra'].includes(event.zoneType || 'main')) {
    const side = event.target;
    const idx = event.zoneIndex;
    const position = event.position;

    const zoneEl = findMonsterZoneElement(boardEl, side, {
      zoneType: event.zoneType || 'main',
      zoneIndex: idx
    });

    if (zoneEl) {
      const holo = zoneEl.querySelector('.monster-hologram-entity');

      if (!native || event.nativePositionChange !== true) playClick(getZonePan(side, idx));

      if (position === 'defense') {
        zoneEl.classList.add('defense-position');
        if (holo) holo.classList.add('defense-mode');
      } else {
        zoneEl.classList.remove('defense-position');
        if (holo) holo.classList.remove('defense-mode');
      }
    }
  }
  else if (event.type === 'activate') {
    const side = event.target;
    const idx = event.zoneIndex;
    const card = event.card;
    const faceDown = event.faceDown || false;

    const zoneQuery = event.zoneType === 'field'
      ? `#${side}-field-zone`
      : `.card-zone.${side}-s-zone[data-index="${idx}"]`;
    const zoneEl = boardEl.querySelector(zoneQuery);

    if (zoneEl && card) {
      zoneEl.innerHTML = '';
      const flatCard = createCardDOM(card, faceDown, Boolean(faceDown && side === 'opponent'));
      flatCard.classList.add('card-flat-on-board');
      zoneEl.appendChild(flatCard);

      if (faceDown) {
        flatCard.classList.add('placed-facedown');
      } else {
        flatCard.classList.add('placed');
        playClick(getZonePan(side, idx));
      }
    }
    if (event.zoneType === 'field' && side === 'player' && !event.fromSet) {
      // The live card has already left the hand while its activation Chain is
      // pending. Refresh only the hand representation; a full environment
      // update would incorrectly replace the previous scenery before the
      // activation resolves successfully.
      renderHand(game?.playerHand || []);
    }
  }
  else if (event.type === 'clear-spell' || event.type === 'destroy') {
    const side = event.target;
    const idx = event.zoneIndex;
    const destroyed = event.type === 'destroy';
    const zoneType = event.zoneType || (destroyed ? 'main' : 'spell');
    if (native && !destroyed) return;
    const zoneEl = zoneType === 'field' ? document.getElementById(`${side}-field-zone`)
      : zoneType === 'spell' ? boardEl.querySelector(`.card-zone.${side}-s-zone[data-index="${idx}"]`)
        : ['main', 'extra', 'extra_monster'].includes(zoneType)
          ? findMonsterZoneElement(boardEl, side, { zoneType, zoneIndex: idx }) : null;
    if (!zoneEl) return;
    if (destroyed) {
      playExplosion(getZonePan(side, idx), event.nativeBattleDestruction === true);
      if (!rendered3D && getMotionDuration(500)) {
        const { x, y } = getLocalCoords(zoneEl, boardEl);
        createExplosion(boardEl, x, y, side === 'player' ? '#ff3300' : '#ff00cc');
      }
    }
    // A replacement in the same public slot already belongs to the next
    // state. Native events may add light at that location, never erase it.
    if (native) return;
    const holo = zoneEl.querySelector('.monster-hologram-entity');
    const flatCard = zoneEl.querySelector('.card-entity');
    if (!flatCard && !holo) return;
    holo?.classList.add('holo-dissolve');
    if (flatCard) {
      flatCard.style.transition = 'opacity 0.4s';
      flatCard.style.opacity = '0';
    }
    const duelAtAnimation = game;
    scheduleUiAnimation(() => {
      if (game !== duelAtAnimation) return;
      if (holo && zoneEl.contains(holo)) holo.remove();
      if (flatCard && zoneEl.contains(flatCard)) flatCard.remove();
      if (!zoneEl.querySelector('.card-entity')) zoneEl.classList.remove('defense-position');
    }, 500);
  }
  else if (event.type === 'attack-direct') {
    const target = event.target;
    const atkIdx = event.atkZoneIndex;
    const card = event.card;

    const side = target === 'player' ? 'opponent' : 'player';
    const zoneEl = findMonsterZoneElement(boardEl, side, {
      zoneType: event.atkZoneType || 'main',
      zoneIndex: atkIdx
    });

    if (zoneEl) {
      const srcPan = getZonePan(side, atkIdx);
      const destPan = target === 'player' ? 0.6 : -0.6;
      const motif = duelViewController?.attackProfile?.(card);
      playAttack(srcPan, destPan, motif?.id);
      if (rendered3D || !getMotionDuration(500)) return;

      // Attacker physical lunge movement!
      const holo = zoneEl.querySelector('.monster-hologram-entity');
      if (holo) {
        const lungeY = side === 'player' ? -50 : 50;
        holo.style.setProperty('--lunge-y', `${lungeY}px`);
        holo.style.setProperty('--lunge-z', `15px`);
        holo.classList.remove('combat-lunge');
        void holo.offsetWidth; // trigger reflow
        holo.classList.add('combat-lunge');
        scheduleUiAnimation(() => holo.classList.remove('combat-lunge'), 500);
      }

      // Calculate coordinates to hit player LP or opponent LP
      const mockDest = document.createElement('div');
      mockDest.style.position = 'absolute';
      mockDest.style.width = '10px';
      mockDest.style.height = '10px';

      if (target === 'opponent') {
        mockDest.style.left = '50%';
        mockDest.style.top = '0px';
      } else {
        mockDest.style.left = '50%';
        mockDest.style.top = `${boardEl.clientHeight}px`;
      }
      boardEl.appendChild(mockDest);

      const color = motif?.color ?? getAttributeColor(card?.attribute);
      const projType = getAttackProjType(card, motif);

      animateAttack(boardEl, zoneEl, mockDest, color, projType).then(() => {
        mockDest.remove();
      });
    }
  }
  else if (event.type === 'attack-monster') {
    const side = event.attackerSide;
    const atkIdx = event.atkZoneIndex;
    const defIdx = event.defZoneIndex;

    const oppSide = side === 'player' ? 'opponent' : 'player';
    const srcReference = {
      zoneType: event.atkZoneType || 'main',
      zoneIndex: atkIdx
    };
    const destReference = {
      zoneType: event.defZoneType || 'main',
      zoneIndex: defIdx
    };
    const srcZone = findMonsterZoneElement(boardEl, side, srcReference);
    const destZone = findMonsterZoneElement(boardEl, oppSide, destReference);

    if (srcZone && destZone) {
      const attackerCard = event.card || game.getMonsterEntry?.(side, srcReference)?.card;
      const srcPan = getZonePan(side, atkIdx);
      const destPan = getZonePan(oppSide, defIdx);

      const motif = duelViewController?.attackProfile?.(attackerCard);
      playAttack(srcPan, destPan, motif?.id);
      if (rendered3D || !getMotionDuration(500)) return;

      // 1. Attacker physical lunge movement!
      const attackerHolo = srcZone.querySelector('.monster-hologram-entity');
      if (attackerHolo) {
        const lungeY = side === 'player' ? -50 : 50;
        attackerHolo.style.setProperty('--lunge-y', `${lungeY}px`);
        attackerHolo.style.setProperty('--lunge-z', `15px`);
        attackerHolo.classList.remove('combat-lunge');
        void attackerHolo.offsetWidth; // trigger reflow
        attackerHolo.classList.add('combat-lunge');
        scheduleUiAnimation(() => attackerHolo.classList.remove('combat-lunge'), 500);
      }

      // Recoil only if the original defender is still present at contact.
      const defenderHolo = destZone.querySelector('.monster-hologram-entity');
      const color = motif?.color ?? getAttributeColor(attackerCard ? attackerCard.attribute : 'light');
      const projType = getAttackProjType(attackerCard, motif);
      const duelAtAnimation = game;
      animateAttack(boardEl, srcZone, destZone, color, projType).then(() => {
        if (game !== duelAtAnimation || !defenderHolo || !destZone.contains(defenderHolo)) return;
        const recoilY = oppSide === 'player' ? 30 : -30;
        defenderHolo.style.setProperty('--recoil-y', `${recoilY}px`);
        defenderHolo.style.setProperty('--recoil-z', '-15px');
        defenderHolo.classList.remove('combat-recoil');
        void defenderHolo.offsetWidth;
        defenderHolo.classList.add('combat-recoil');
        scheduleUiAnimation(() => defenderHolo.classList.remove('combat-recoil'), 500);
      });
    }
  }
  else if (event.type === 'draw') {
    playDrawCard(0);
  }
  else if (event.type === 'lp-loss') {
    if (event.cost === true || !(event.damage > 0)) return;
    const pan = event.target === 'player' ? 0.5 : -0.5;
    playLpLoss(pan);
    if (!event.nativeLPConfirmed) triggerLPLossAnimation(event.target, event.damage);
    if (!getMotionDuration(450)) return;

    // Screen shake feedback
    const container = document.getElementById('parallax-container');
    if (container) {
      container.classList.remove('shake-screen');
      void container.offsetWidth; // Trigger reflow
      container.classList.add('shake-screen');
      scheduleUiAnimation(() => container.classList.remove('shake-screen'), 450);
    }

    // LP Glitch feedback
    const lpEl = document.getElementById(`${event.target}-lp`);
    if (lpEl) {
      lpEl.classList.add('glitch-text');
      scheduleUiAnimation(() => lpEl.classList.remove('glitch-text'), 600);
    }
  }
  else if (event.type === 'raigeki-cinematic') {
    const target = event.target;
    triggerRaigekiCinematic(boardEl, target);
  }
  else if (event.type === 'mirror-force-cinematic') {
    const target = event.target; // side that activated mirror force
    triggerMirrorForceCinematic(boardEl, target);
  }
  else if (event.type === 'reborn-cinematic') {
    const side = event.target;
    const idx = event.zoneIndex;
    triggerRebornCinematic(boardEl, side, idx);
  }
  else if (event.type === 'chain-pop') {
    const board = document.getElementById('duel-board');
    if (board && !native && getMotionDuration(1200)) {
      const notifier = document.createElement('div');
      notifier.className = 'chain-notification';
      notifier.textContent = `MAILLON ${event.linkNumber}`;
      board.appendChild(notifier);
      scheduleUiAnimation(() => notifier.remove(), 1200);
    }
    if (!native) playSummon();
  }
  else if (event.type === 'chain-resolve' && !native) {
    playClick(0);
  }
}

// ----------------------------------------------------
// CENTRAL SPEECH SYNTHESIS & COMMENTATOR SYSTEM
// ----------------------------------------------------

function speakAnnounce(text) {
  if (!speechAnnouncerEnabled || window.speechSynthesis === undefined) return;
  try {
    window.speechSynthesis.cancel(); // Prevent queue buildup

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'fr-FR';
    utterance.rate = 1.15;
    utterance.pitch = 0.85;

    // Select French voice if possible
    const voices = window.speechSynthesis.getVoices();
    const frVoice = voices.find(v => v.lang.startsWith('fr'));
    if (frVoice) {
      utterance.voice = frVoice;
    }

    window.speechSynthesis.speak(utterance);
  } catch (e) {
    console.warn('Speech synthesis failed:', e);
  }
}

// Pre-trigger voices load
if (window.speechSynthesis !== undefined) {
  window.speechSynthesis.getVoices();
  if (window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
  }
}

function handleLogSpeech(msg, type) {
  // Strip formatting
  const cleanMsg = msg.replace(/\*\*|__/g, '').replace(/<[^>]*>/g, '');

  if (type === 'phase') {
    if (cleanMsg.includes('Phase de Pioche')) {
      const turnName = cleanMsg.includes('Joueur') ? "du joueur" : "de l'adversaire";
      speakAnnounce(`Tour ${game.turnCount}. Phase de Pioche ${turnName}.`);
    } else if (cleanMsg.includes('Phase de Combat')) {
      speakAnnounce("Phase de Combat !");
    }
  }
  else if (type === 'player') {
    if (cleanMsg.includes('invoquez')) {
      const cardName = cleanMsg.split('invoquez ')[1].split(' (')[0];
      speakAnnounce(`Invocation ! ${cardName} !`);
    } else if (cleanMsg.includes('activez la Carte Magie')) {
      const cardName = cleanMsg.split('Magie ')[1].split(' !')[0];
      speakAnnounce(`Magie activée ! ${cardName} !`);
    } else if (cleanMsg.includes('posez une Carte Piège')) {
      speakAnnounce("Carte Piège posée face cachée !");
    }
  }
  else if (type === 'opponent') {
    if (cleanMsg.includes('invoque')) {
      const cardName = cleanMsg.split('invoque ')[1].split(' (')[0];
      speakAnnounce(`L'adversaire invoque ${cardName} !`);
    } else if (cleanMsg.includes('active la Carte Magie')) {
      const cardName = cleanMsg.split('Magie ')[1].split(' !')[0];
      speakAnnounce(`L'adversaire active la magie ${cardName} !`);
    } else if (cleanMsg.includes('pose une carte face cachée')) {
      speakAnnounce("L'adversaire pose une carte face cachée.");
    }
  }
  else if (type === 'danger') {
    if (cleanMsg.includes('subit')) {
      const target = cleanMsg.includes("L'adversaire") ? "L'adversaire" : "Le joueur";
      const pts = cleanMsg.split('subit ')[1].split(' points')[0];
      speakAnnounce(`${target} subit ${pts} points de dégâts !`);
    }
  }
  else if (type === 'duel-start') {
    speakAnnounce("Le duel commence ! Préparez vos disques de duel !");
  }
  else if (type === 'duel-end') {
    speakAnnounce(cleanMsg);
  }
}

function syncBoardZones(gameState) {
  (gameState.extraMonsterZones || []).forEach((entry, idx) => {
    const zoneEl = document.querySelector(`.card-zone.extra-m-zone[data-index="${idx}"]`);
    if (zoneEl) {
      zoneEl.dataset.side = entry?.controllerId || 'shared';
      zoneEl.dataset.controllerId = entry?.controllerId || '';
      zoneEl.classList.toggle('player-controlled', entry?.controllerId === 'player');
      zoneEl.classList.toggle('opponent-controlled', entry?.controllerId === 'opponent');
    }
    syncZoneCard(zoneEl, entry?.card || null, entry?.controllerId || 'shared');
  });

  // Sync Player Monsters
  gameState.playerMonsters.forEach((card, idx) => {
    const zoneEl = document.querySelector(`.card-zone.player-m-zone[data-index="${idx}"]`);
    syncZoneCard(zoneEl, card, 'player');
  });

  // Sync Opponent Monsters
  gameState.opponentMonsters.forEach((card, idx) => {
    const zoneEl = document.querySelector(`.card-zone.opponent-m-zone[data-index="${idx}"]`);
    syncZoneCard(zoneEl, card, 'opponent');
  });

  // Sync Player Spells/Traps
  gameState.playerSpells.forEach((card, idx) => {
    const zoneEl = document.querySelector(`.card-zone.player-s-zone[data-index="${idx}"]`);
    syncZoneCard(zoneEl, card, 'player');
  });

  // Sync Opponent Spells/Traps
  gameState.opponentSpells.forEach((card, idx) => {
    const zoneEl = document.querySelector(`.card-zone.opponent-s-zone[data-index="${idx}"]`);
    syncZoneCard(zoneEl, card, 'opponent');
  });

  // Sync Player Field Spell
  const playerFieldZone = document.getElementById('player-field-zone');
  syncZoneCard(playerFieldZone, gameState.playerFieldSpell, 'player');

  // Sync Opponent Field Spell
  const opponentFieldZone = document.getElementById('opponent-field-zone');
  syncZoneCard(opponentFieldZone, gameState.opponentFieldSpell, 'opponent');

  if (inspectedBoardCard) {
    updateInspector(inspectedBoardCard.game === gameState
      ? findPublicBoardCard(gameState, inspectedBoardCard.uid) : null);
  }
}

function syncZoneCard(zoneEl, card, side) {
  if (!zoneEl) return;

  const zoneSideLabel = side === 'player'
    ? 'joueur'
    : (side === 'opponent' ? 'adversaire' : 'partagée');
  const isExtraMonsterZone = zoneEl.dataset.zoneType === 'extra-monster';
  if (isExtraMonsterZone) {
    zoneEl.dataset.ownerLabel = side === 'player'
      ? 'VOUS'
      : (side === 'opponent' ? 'IA' : 'LIBRE');
    zoneEl.tabIndex = card ? 0 : -1;
    zoneEl.setAttribute('aria-disabled', card ? 'false' : 'true');
  }

  if (card) {
    const faceDown = Boolean(card.isSetFaceDown || (side === 'opponent' && card.location === 'hand'));
    const concealIdentity = card.private || card.hidden || card.isHidden || (faceDown && side === 'opponent');
    const displayName = concealIdentity ? '' : tokenDisplayName(card);
    // Concealed cards intentionally have no data-id, so locate them by their
    // non-sensitive state marker instead.
    const existingCardEl = concealIdentity
      ? zoneEl.querySelector('.card-entity[data-concealed="true"]')
      : [...zoneEl.querySelectorAll('.card-entity[data-card-visible="true"]')]
        .find(element => String(element.dataset.uid) === String(card.uid));
    const zoneTypeLabel = ['monster', 'extra-monster'].includes(zoneEl.dataset.zoneType)
      ? (zoneEl.dataset.zoneType === 'extra-monster' ? 'Monstre Extra' : 'monstre')
      : (zoneEl.dataset.zoneType === 'field' ? 'Terrain' : 'magie ou piège');
    const zoneNumber = zoneEl.dataset.zoneType === 'field' || zoneEl.dataset.index === undefined
      ? ''
      : ` ${Number(zoneEl.dataset.index) + 1}`;
    const attachments = publicCardAttachments(card);
    const attachmentLabel = attachments ? ', ' + publicAttachmentSummary(attachments) : '';
    const baseAriaLabel = concealIdentity
      ? `Zone ${zoneTypeLabel}${zoneNumber} ${zoneSideLabel}, carte face cachée`
      : `Zone ${zoneTypeLabel}${zoneNumber} ${zoneSideLabel}, ${displayName}${faceDown ? ', face cachée' : ''}${attachmentLabel}${side === 'player' ? '. Ouvrir les actions' : ''}`;
    zoneEl.dataset.baseAriaLabel = baseAriaLabel;
    zoneEl.setAttribute('aria-label', baseAriaLabel);

    // The front of a Set card has no printed details until the card is revealed.
    if (!existingCardEl || (!concealIdentity && existingCardEl.getAttribute('aria-label') !== displayName)
        || existingCardEl.querySelector('.card-inner')?.classList.contains('face-down') !== faceDown) {
      zoneEl.innerHTML = '';

      if (card.position === 'defense') {
        zoneEl.classList.add('defense-position');
      } else {
        zoneEl.classList.remove('defense-position');
      }

      const flatCard = createCardDOM(card, faceDown, concealIdentity);
      flatCard.classList.add('card-flat-on-board');
      if (faceDown) flatCard.classList.add('placed-facedown');
      else flatCard.classList.add('placed');

      zoneEl.appendChild(flatCard);

      if (card.card_type === 'monster') {
        const existingHolo = zoneEl.querySelector('.monster-hologram-entity');
        if (!existingHolo) {
          const holo = createMonsterHologramDOM(card, side === 'opponent');
          if (card.position === 'defense') holo.classList.add('defense-mode');
          if (faceDown) holo.classList.add('face-down');
          holo.classList.add('active-hologram');
          zoneEl.appendChild(holo);
        }
      }
    } else {
      if (card.position === 'defense') {
        zoneEl.classList.add('defense-position');
      } else {
        zoneEl.classList.remove('defense-position');
      }

      const holo = zoneEl.querySelector('.monster-hologram-entity');
      if (holo) {
        if (card.position === 'defense') holo.classList.add('defense-mode');
        else holo.classList.remove('defense-mode');

        if (faceDown) holo.classList.add('face-down');
        else holo.classList.remove('face-down');

        if (!concealIdentity) {
          const atk = typeof card.getAtk === 'function' ? card.getAtk() : card.atk;
          const def = typeof card.getDef === 'function' ? card.getDef() : card.def;
          holo.dataset.uid = card.uid;
          holo.setAttribute('aria-label', `${displayName}, ATK ${atk}, DEF ${def ?? 'non applicable'}`);
          holo.classList.toggle('power-aura', atk >= 2500);
          updateHologramStats(holo, atk, def);
        }
      }

      const inner = existingCardEl.querySelector('.card-inner');
      if (inner) {
        if (faceDown) {
          inner.classList.add('face-down');
        } else {
          inner.classList.remove('face-down');
        }
      }
    }

    if (!faceDown && side === 'player') wearFinish?.(zoneEl.querySelector('.card-front'),card.id);
    let scaleBadge = zoneEl.querySelector('.pendulum-scale-badge');
    if (card.isPendulumScale) {
      if (!scaleBadge) {
        scaleBadge = document.createElement('span');
        scaleBadge.className = 'pendulum-scale-badge';
        zoneEl.appendChild(scaleBadge);
      }
      scaleBadge.textContent = `ÉCHELLE ${card.pendulumScale}`;
    } else {
      scaleBadge?.remove();
    }
    syncPublicCardBadges(zoneEl, attachments);
  } else {
    zoneEl.innerHTML = '';
    zoneEl.classList.remove('defense-position');
    const zoneTypeLabel = ['monster', 'extra-monster'].includes(zoneEl.dataset.zoneType)
      ? (zoneEl.dataset.zoneType === 'extra-monster' ? 'Monstre Extra' : 'monstre')
      : (zoneEl.dataset.zoneType === 'field' ? 'Terrain' : 'magie ou piège');
    const zoneNumber = zoneEl.dataset.zoneType === 'field' || zoneEl.dataset.index === undefined
      ? ''
      : ` ${Number(zoneEl.dataset.index) + 1}`;
    const baseAriaLabel = `Zone ${zoneTypeLabel}${zoneNumber} ${zoneSideLabel}, vide`;
    zoneEl.dataset.baseAriaLabel = baseAriaLabel;
    zoneEl.setAttribute('aria-label', baseAriaLabel);
  }
  if (zoneEl.dataset.zoneType === 'field') {
    zoneEl.tabIndex = card ? 0 : -1;
    zoneEl.setAttribute('aria-disabled', card ? 'false' : 'true');
  }
}

if (import.meta.env.DEV) {
  Object.defineProperty(window, '__YGO_QA__', {
    configurable: true,
    value: Object.freeze({
      getGame: () => game,
      getViewMode: () => duelViewController?.getMode() || 'compact',
      setViewMode: mode => duelViewController?.setMode(mode),
      getMatchView: () => matchController?.getViewModel() || null,
      getCampaignProgress: () => structuredClone(campaignController.progress),
      getActiveCampaignMissionId: () => activeCampaignMissionId,
      finishDuel: (winner, reason = 'lp_zero') => game?.endGame(winner, reason)
    })
  });
}

queueMicrotask(async () => {
  if (!readStoredValue(STORAGE_KEYS.activeMatch)) { showSavedDuel(); return; }
  try {
    await ensureNativeCatalogue();
    if (!restorePersistedMatchBetweenDuels()) showSavedDuel();
  } catch {
    announceStatus('Le catalogue du Match sauvegardé n’a pas pu être chargé. Réessayez en rechargeant la page.');
  }
});
