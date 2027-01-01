import * as T from 'three';
import {gazerSpecimens,gazerPlace} from '../content/GazerSpecimens.js';
import {releaseDistrict} from './CampaignResources.js';

export function gazerLesson(scene,{eco=false,onReady=()=>{}}={}){
  const root=new T.Group();root.name='Duel Gazer · démonstration';root.visible=false;scene.add(root);
  root.position.set(gazerPlace.x,.08,gazerPlace.z);
  const models=new Map();let loading=null,closed=false;
  function load(){
    if(loading)return loading;
    loading=import('./HologramMonsterModels.js').then(({createHologramMonsterModel})=>{
      if(closed)return;
      for(const card of gazerSpecimens){
        const model=createHologramMonsterModel(card,{projection:false});
        const box=new T.Box3().setFromObject(model),height=box.max.y-box.min.y;
        const scale=(card.id===46986414?1.9:3.4)/Math.max(.1,height);
        model.scale.setScalar(scale);model.position.y=-box.min.y*scale;
        model.visible=false;model.name=card.name;
        model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});
        root.add(model);models.set(card.id,model);
      }
      onReady();
    }).catch(()=>{loading=null;});
    return loading;
  }
  return {root,
    draw(focus,t,hero,eye,aim,aspect){
      root.visible=Boolean(focus.enabled);
      if(focus.enabled&&!models.size)void load();
      const card=gazerSpecimens[focus.index]||gazerSpecimens[0];
      for(const [id,model] of models){model.visible=id===card.id;model.rotation.y=-.28;}
      hero.setGazer(focus.enabled);hero.root.visible=true;
      hero.root.position.set(gazerPlace.x-1.6,.075,gazerPlace.z+1.3);hero.root.rotation.y=.57;
      hero.update(t,{phase:0,weight:0},false,0,0);
      const mobile=aspect<.85;
      eye.set(gazerPlace.x+(mobile?2.2:3.7),mobile?2.6:2.7,gazerPlace.z+(mobile?7.4:7.1));
      aim.set(gazerPlace.x-.3,mobile?2.1:1.55,gazerPlace.z);
    },
    hide(){root.visible=false;},
    dispose(){if(closed)return;closed=true;releaseDistrict(scene,root);models.clear();}
  };
}
