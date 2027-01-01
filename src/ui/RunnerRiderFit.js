import { Vector3,Quaternion } from 'three';

const down=new Vector3(0,-1,0),identity=new Quaternion();
const s=new Vector3(),k=new Vector3(),e=new Vector3(),target=new Vector3(),direction=new Vector3(),bend=new Vector3(),elbow=new Vector3();
const parentRotation=new Quaternion(),rotation=new Quaternion(),guide=new Vector3();
function orient(bone,vector){
  bone.parent.getWorldQuaternion(parentRotation).invert();
  direction.copy(vector).normalize().applyQuaternion(parentRotation);
  rotation.setFromUnitVectors(down,direction);bone.quaternion.copy(rotation);
  bone.updateWorldMatrix(false,true);
}
function twoBones(upper,lower,end,goal,preferred,extension=0){
  upper.getWorldPosition(s);lower.getWorldPosition(k);end.getWorldPosition(e);
  const l1=s.distanceTo(k),l2=k.distanceTo(e)+extension;
  const v=goal.clone().sub(s),d=Math.max(.001,Math.min(v.length(),l1+l2-.0001));v.normalize();
  const along=(l1*l1-l2*l2+d*d)/(2*d),height=Math.sqrt(Math.max(0,l1*l1-along*along));
  bend.copy(preferred).addScaledVector(v,-preferred.dot(v));
  if(bend.lengthSq()<.0001)bend.set(1,0,0).addScaledVector(v,-v.x);
  bend.normalize();elbow.copy(s).addScaledVector(v,along).addScaledVector(bend,height);
  orient(upper,elbow.sub(s));
  lower.getWorldPosition(k);orient(lower,goal.clone().sub(k));
}

// Match the existing 64-bone duelist to mechanical controls in metres.
// Bones retain their lengths. Only joint rotations solve the reach.
export function fitRunnerRider(rider,machine){
  const {actor,byName}=rider;
  actor.root.updateWorldMatrix(true,true);
  for(let i=0;i<2;i++){
    const side=i?1:-1,arm=byName('Shoulder')[i],forearm=byName('Elbow')[i],wrist=byName('wrist')[i];
    const thigh=byName('Thigh')[i],knee=byName('Knee')[i],ankle=byName('ankle')[i];
    target.copy(machine.fit.grips[1-i]);machine.root.localToWorld(target);
    guide.set(side,.1,.3);actor.root.localToWorld(guide);guide.sub(actor.root.getWorldPosition(e)).normalize();
    twoBones(arm,forearm,wrist,target,guide,.074*actor.body.scale.y);
    wrist.quaternion.identity();
    byName('Elbow fold')[i].quaternion.copy(forearm.quaternion).slerp(identity,.5);
    target.copy(machine.fit.pegs[1-i]);target.y+=.08;machine.root.localToWorld(target);
    guide.set(side*.13,0,1);actor.root.localToWorld(guide);guide.sub(actor.root.getWorldPosition(e)).normalize();
    twoBones(thigh,knee,ankle,target,guide);
    ankle.rotation.set(-.12,0,0);
    byName('Kneecap')[i].quaternion.copy(knee.quaternion).slerp(identity,.5);
  }
  actor.root.updateWorldMatrix(true,true);
}

export function runnerGripError(rider,machine){
  const hand=new Vector3(),control=new Vector3();
  return [0,1].map(i=>{
    rider.byName('wrist')[i].localToWorld(hand.set(0,-.074,0));
    machine.root.localToWorld(control.copy(machine.fit.grips[1-i]));
    return hand.distanceTo(control);
  });
}
