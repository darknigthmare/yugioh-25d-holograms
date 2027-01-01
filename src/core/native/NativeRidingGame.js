import { NativeDuelGame } from './NativeDuelGame.js';
import { loadNativeRidingResources } from './NativeRidingAssets.js';
import { nativeRidingProfile,createNativeRidingRuntime,validateNativeRidingDeck,nativeRidingCounters } from './NativeRidingFormat.js';

/** Distinct anime format. All effects, counters and legal choices belong to Lua/WASM. */
export class NativeRidingGame extends NativeDuelGame{
  constructor(callbacks={},options={}){
    const profile=nativeRidingProfile(options.ridingVersion??2);
    let game;
    super({...callbacks,onCheckpoint:record=>{
      const snapshot={...record,riding:game.ridingIdentity};
      game.latestRidingCheckpoint=snapshot;callbacks.onCheckpoint?.(snapshot);
    }},{...options,rulesMode:'native',flags:profile.flags,
      teams:options.teams??[0,1].map(()=>({startingLP:4000,startingDrawCount:5,drawCountPerTurn:1})),
      createRuntime:runtimeOptions=>createNativeRidingRuntime(runtimeOptions,profile)});
    game=this;this.ridingProfile=profile;this.ridingIdentity=null;this.latestRidingCheckpoint=null;
  }
  async initDecks(player,opponent,playerExtra=[],opponentExtra=[],duelOptions={}){
    this.reset();this.latestRidingCheckpoint=null;
    const generation=this._duelGeneration;
    let resources;
    try{
      resources=await loadNativeRidingResources({nativeResources:this.options.nativeResources??this.options.resources,
        fetch:this.options.ridingFetch,baseUrl:this.options.ridingBaseUrl});
    }catch(error){if(this.isDuelGenerationCurrent(generation))this._fail(error);return false;}
    if(!this.isDuelGenerationCurrent(generation))return false;
    const profile=this.ridingProfile,teams=duelOptions.teams??this.options.teams;
    this.ridingIdentity=Object.freeze({format:profile.id,assets:resources.ridingAssetRevision,
      teams:teams.map(team=>({startingLP:team.startingLP??4000,startingDrawCount:team.startingDrawCount??5,drawCountPerTurn:team.drawCountPerTurn??1}))});
    if(duelOptions.replay&&JSON.stringify(duelOptions.replay.riding)!==JSON.stringify(this.ridingIdentity)){
      return this._invalidDeck(['Sauvegarde incompatible avec cette version du Riding Duel.']);
    }
    this.options.nativeResources={...resources,replayProfile:profile.id+'/'+resources.ridingAssetRevision};
    this.resources=this.options.nativeResources;this.latestRidingCheckpoint=null;
    return super.initDecks(player,opponent,playerExtra,opponentExtra,{...duelOptions,flags:profile.flags});
  }
  validateDeckForCurrentMode(mainDeck,extraDeck=[]){
    return validateNativeRidingDeck(this.options.nativeResources,{mainDeck,extraDeck,sideDeck:[]});
  }
  _projectCard(...args){
    const card=super._projectCard(...args);
    if(!card||card.nativeCode!==this.ridingProfile?.worldCode||card.location!=='field_zone'||card.fieldActivationState)return card;
    // Preinstalled rule cards have no activation Chain to pretend was resolved.
    const active=!!(card.nativeStatus&this._statusFlag('EFFECT_ENABLED'))&&!card.effectNegated&&!(card.nativeStatus&this._statusFlag('FORBIDDEN'));
    return Object.freeze(Object.assign(Object.create(Object.getPrototypeOf(card)),card,
      {preinstalledRule:true,fieldActivationState:'preinstalled',active}));
  }
  get pendingSelectionRecord(){
    const record=super.pendingSelectionRecord;
    return record?{...record,riding:this.ridingIdentity}:null;
  }
  get ridingState(){
    const controllers=nativeRidingCounters(this.runtime);
    return controllers?Object.freeze({version:this.ridingProfile.version,format:this.ridingProfile.id,
      player:controllers[this.playerController],opponent:controllers[1-this.playerController]}):null;
  }
}
export const createNativeRidingGame=(callbacks,options)=>new NativeRidingGame(callbacks,options);
