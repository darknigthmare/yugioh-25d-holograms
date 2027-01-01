import * as T from 'three';
import {createDuelistAvatarModel} from './DuelistAvatarModels.js';
import {getDuelistAvatar} from '../content/DuelistAvatarCatalog.js';

// Reuse named roster geometry in both the board cast and its public replay.
export function characterDuelRig(id,{owner='opponent',reduced=false}={}){
  if(typeof id!=='string'||getDuelistAvatar(id)?.id!==id)throw new RangeError('Unknown duelist appearance');
  const model=createDuelistAvatarModel(id,{owner,reducedMotion:reduced});
  const bounds=new T.Box3().setFromObject(model.group),fit=1.9/Math.max(.1,bounds.max.y-bounds.min.y);
  const root=new T.Group();root.userData.avatarId=id;root.name='Duelliste · '+id;
  model.group.scale.multiplyScalar(fit);model.group.position.y=-bounds.min.y*fit;root.add(model.group);
  let gesture;
  function playGesture(kind){if(kind===gesture)return;gesture=kind;if(kind)model.playGesture(kind);else model.clearGesture();}
  return {id,root,equipment:null,solo(){},update:time=>model.update(time),playGesture,
    duelPose(_lift,values={}){playGesture(values.hit>0?'damage':values.order>0?'attack':values.draw>0?'draw':null);},
    dispose(){model.dispose();root.removeFromParent();root.clear();}
  };
}
