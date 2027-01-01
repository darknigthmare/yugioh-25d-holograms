import {illustratedModel} from './CombatVisualProfiles.js';
import {galleryPaths} from './GalleryArtwork.js';
import {referenceView} from './MonsterGalleryReferences.js';
import {getNativeCardReferenceArt} from '../core/native/NativeCardReferenceArt.js';
import {LOCAL_VISUAL_REFERENCE_HASHES} from './LocalVisualReferenceHashes.js';

export function canCompareMonster(card){
  return card?.card_type==='monster'&&!card.isSetFaceDown&&!card.hidden
    &&illustratedModel(card.id)&&!!galleryPaths(card.id).crop;
}

export function monsterComparisonEvidence(card,preview,displayedPath=galleryPaths(card?.id).crop,variant=null){
  if(!canCompareMonster(card)||!preview?.model||preview.disposed)throw new Error('Comparaison indisponible.');
  const geometries=new Set();let vertices=0,triangles=0,meshes=0;
  preview.model.traverse(mesh=>{
    if(!mesh.geometry)return;
    meshes++;
    if(geometries.has(mesh.geometry))return;
    geometries.add(mesh.geometry);
    const count=mesh.geometry.attributes.position?.count??0;
    vertices+=count;triangles+=(mesh.geometry.index?.count??count)/3;
  });
  const record=getNativeCardReferenceArt(card.id);
  const art=Object.values(record??{}).find(value=>value?.assetPath===displayedPath);
  const legacy=LOCAL_VISUAL_REFERENCE_HASHES[displayedPath];
  const alternate=variant?.url===displayedPath&&variant.reference?.cardId===String(Number(card.id))
    ?variant.reference:null;
  return {format:'ygo-visual-comparison-v1',cardId:String(Number(card.id)),name:card.name_en||card.name,
    reference:{path:displayedPath,sourceUrl:art?.sourceUrl??alternate?.sourceUrl??null,
      sha256:art?.sha256??legacy?.sha256??alternate?.sha256??null,
      artworkId:alternate?.artworkId??null,repositoryPath:alternate?.repositoryPath??null,
      repositoryBaseline:legacy?.baselineCommit??null,sourceBytesEdited:false},
    camera:{yaw:preview.angle,elevation:preview.elevation??0,referencePreset:preview.comparing?referenceView(card.id):null},
    geometry:{meshes,uniqueGeometries:geometries.size,vertices,triangles},
    certifiedFidelity1to1:false,review:'Comparaison visuelle à effectuer ; les vues cachées ne sont pas attestées par une illustration de face.'};
}

export class MonsterModelComparison{
  constructor(root,$,{load=()=>import('./MonsterGalleryPreview.js')}={}){
    this.root=root;this.$=$;this.load=load;this.generation=0;
    $('compare').onclick=()=>this.preview||this.loading?this.close():void this.open();
    $('model-left').onclick=()=>this.preview?.rotateBy(-Math.PI/12);
    $('model-right').onclick=()=>this.preview?.rotateBy(Math.PI/12);
    $('model-center').onclick=()=>this.preview?.recenter();
    $('model-reference').onchange=()=>this.preview?.compare($('model-reference').checked);
    $('model-export').onclick=()=>{
      try{
        const doc=root.ownerDocument,win=doc.defaultView;
        const path=this.$('source').querySelector('img')?.getAttribute('src');
        if(!path)throw new Error('Reference image unavailable');
        const variant=this.variants.find(entry=>entry.url===path);
        const blob=new win.Blob([JSON.stringify(monsterComparisonEvidence(this.card,this.preview,path,variant),null,2)],{type:'application/json'});
        const url=win.URL.createObjectURL(blob),a=doc.createElement('a');
        a.href=url;a.download='comparaison-'+this.card.id+'.json';a.click();win.setTimeout(()=>win.URL.revokeObjectURL(url),1000);
      }catch{this.$('model-status').textContent='Export indisponible. Rouvrez la comparaison.';}
    };
  }
  select(card,variants=[]){
    this.close();this.card=card;this.variants=variants??[];
    this.$('compare').disabled=!canCompareMonster(card);
    this.$('compare').title=canCompareMonster(card)?'Comparer le modèle du Duel avec son illustration':'Modèle individuel et illustration nécessaires';
  }
  async open(){
    if(!canCompareMonster(this.card))return;
    const card=this.card,id=++this.generation,$=this.$;
    this.loading=true;$('compare').setAttribute('aria-expanded','true');$('compare').textContent='Fermer la comparaison';
    $('model-panel').hidden=false;$('inspection').dataset.comparing='true';
    $('model-status').textContent='Chargement du modèle du Duel…';
    try{
      const {MonsterGalleryPreview}=await this.load();
      if(id!==this.generation||card!==this.card||!this.root.isConnected)return;
      this.preview=new MonsterGalleryPreview($('model-host'),card);
      const preset=!!referenceView(card.id);
      $('model-reference').disabled=!preset;$('model-reference').checked=preset;
      this.preview.compare(preset);
      $('model-status').textContent=preset?'Vue de référence disponible. Comparez silhouette, pose, proportions et couleurs.':'Rotation libre. Aucun cadrage de référence n’est encore étalonné pour cette carte.';
    }catch{
      if(id!==this.generation)return;
      this.preview?.dispose();this.preview=null;
      $('model-host').replaceChildren();
      if(id===this.generation)$('model-status').textContent='Aperçu 3D indisponible sur cet appareil. L’illustration reste accessible.';
    }finally{if(id===this.generation)this.loading=false;}
  }
  close(){
    this.generation++;this.loading=false;this.preview?.dispose();this.preview=null;
    this.$('model-panel').hidden=true;delete this.$('inspection').dataset.comparing;
    this.$('compare').setAttribute('aria-expanded','false');this.$('compare').textContent='Comparer en 3D';
  }
}
