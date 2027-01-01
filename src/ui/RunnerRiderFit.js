import { Vector3,Quaternion,Matrix4 } from 'three';

const down=new Vector3(0,-1,0),identity=new Quaternion();
const s=new Vector3(),k=new Vector3(),e=new Vector3(),target=new Vector3(),direction=new Vector3(),bend=new Vector3(),elbow=new Vector3();
const parentRotation=new Quaternion(),rotation=new Quaternion(),guide=new Vector3();
const handRotation=new Quaternion(),machineRotation=new Quaternion(),handBasis=new Matrix4();
const handX=new Vector3(),handY=new Vector3(0,0,1),handZ=new Vector3(),palmOffset=new Vector3();
const spaceInverse=new Matrix4(),jointFrame=new Matrix4(),directionInverse=new Matrix4();
const localGoal=new Vector3(),localGuide=new Vector3(),worldPoint=new Vector3(),bodyOrigin=new Vector3();
// Match the existing four phalanx lengths to the 28 mm grip. Joint angles
// preserve segment lengths and put the tapered fingertip about 19 mm
// from its axis, leaving room for the glove and the rubber cylinder.
const gripFlex=[[.08,1.12,.92],[.08,1.52,1.08],[.08,1.6,1.16],[.12,1.48,1.12]];
function orient(bone,vector){
  directionInverse.copy(bone.parent.matrixWorld).invert();
  direction.copy(vector).transformDirection(directionInverse);
  rotation.setFromUnitVectors(down,direction);bone.quaternion.copy(rotation);
  bone.updateWorldMatrix(false,true);
}
function twoBones(upper,lower,end,goal,preferred,space){
  // Solve the triangle before the body's nonuniform wardrobe scale.
  // World-space lengths vary with direction on the broader rival pilot.
  spaceInverse.copy(space.matrixWorld).invert();
  upper.getWorldPosition(s);lower.getWorldPosition(k);end.getWorldPosition(e);
  s.applyMatrix4(spaceInverse);k.applyMatrix4(spaceInverse);e.applyMatrix4(spaceInverse);
  localGoal.copy(goal).applyMatrix4(spaceInverse);
  localGuide.copy(preferred).transformDirection(spaceInverse);
  const l1=s.distanceTo(k),l2=k.distanceTo(e);
  const v=localGoal.clone().sub(s),d=Math.max(.001,Math.min(v.length(),l1+l2-.0001));v.normalize();
  const along=(l1*l1-l2*l2+d*d)/(2*d),height=Math.sqrt(Math.max(0,l1*l1-along*along));
  bend.copy(localGuide).addScaledVector(v,-localGuide.dot(v));
  if(bend.lengthSq()<.0001)bend.set(1,0,0).addScaledVector(v,-v.x);
  bend.normalize();elbow.copy(s).addScaledVector(v,along).addScaledVector(bend,height);
  worldPoint.copy(elbow).applyMatrix4(space.matrixWorld);
  upper.getWorldPosition(s);orient(upper,worldPoint.sub(s));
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
    // The four fingers span the handlebar axis. The palm sits above the
    // rubber grip, instead of inheriting the forearm's dangling rest pose.
    handX.set(0,side,0);handZ.set(side,0,0);
    handRotation.setFromRotationMatrix(handBasis.makeBasis(handX,handY,handZ));
    machine.root.getWorldQuaternion(machineRotation);handRotation.premultiply(machineRotation);
    actor.body.getWorldQuaternion(parentRotation).invert();handRotation.premultiply(parentRotation);
    actor.body.getWorldPosition(bodyOrigin);
    palmOffset.set(-side*.025,-.085,0).applyQuaternion(handRotation).applyMatrix4(actor.body.matrixWorld).sub(bodyOrigin);
    target.sub(palmOffset);
    guide.set(side,.1,.3);actor.root.localToWorld(guide);guide.sub(actor.root.getWorldPosition(e)).normalize();
    twoBones(arm,forearm,wrist,target,guide,actor.body);
    jointFrame.multiplyMatrices(spaceInverse,wrist.parent.matrixWorld);
    parentRotation.setFromRotationMatrix(jointFrame).invert();
    wrist.quaternion.copy(parentRotation.multiply(handRotation));
    const fingers=wrist.children.filter(b=>b.name==='Gloved finger');
    fingers.forEach((base,j)=>{
      const flex=gripFlex[j];base.rotation.set(0,0,-side*flex[0]);
      const middle=base.children.find(b=>b.name==='Middle phalanx');
      const tip=middle?.children.find(b=>b.name==='Distal phalanx');
      if(middle)middle.rotation.set(0,0,-side*flex[1]);
      if(tip)tip.rotation.set(0,0,-side*flex[2]);
    });
    const thumb=wrist.children.find(b=>b.name==='Thumb');
    if(thumb){
      thumb.rotation.set(.5,0,-side*.62);
      const tip=thumb.children.find(b=>b.name==='Thumb tip');
      if(tip)tip.rotation.set(.28,0,-side*.8);
    }
    byName('Elbow fold')[i].quaternion.copy(forearm.quaternion).slerp(identity,.5);
    target.copy(machine.fit.pegs[1-i]);target.y+=.08;machine.root.localToWorld(target);
    guide.set(side*.13,0,1);actor.root.localToWorld(guide);guide.sub(actor.root.getWorldPosition(e)).normalize();
    twoBones(thigh,knee,ankle,target,guide,actor.body);
    ankle.rotation.set(-.12,0,0);
    byName('Kneecap')[i].quaternion.copy(knee.quaternion).slerp(identity,.5);
  }
  actor.root.updateWorldMatrix(true,true);
}

export function runnerGripError(rider,machine){
  const hand=new Vector3(),control=new Vector3();
  return [0,1].map(i=>{
    const side=i?1:-1;
    rider.byName('wrist')[i].localToWorld(hand.set(-side*.025,-.085,0));
    machine.root.localToWorld(control.copy(machine.fit.grips[1-i]));
    return hand.distanceTo(control);
  });
}
