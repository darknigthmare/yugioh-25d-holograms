import { Vector3 } from 'three';
import { sizeBuffer } from './CampaignResources.js';
import { courtDimensions,castCourtDimensions } from '../content/CampaignCourtLayout.js';
export { courtDimensions,castCourtDimensions };

const up = new Vector3(0,1,0);

// Each court keeps the orientation used for its entrance shot. The
// tabletop is a hologram suspended above that court, in the same frustum.
// Apply one similarity transform to both the eye and the viewing ray.
// In particular, changing the viewport never stretches a ground texture.
export function courtPose(site,source,eye,aim,flight=null,island=false){
  const {scale,height,angle:fixedAngle}=courtDimensions(site,flight,island);
  const angle=fixedAngle??flight?.deckAngle??Math.atan2(eye.x-aim.x,eye.z-aim.z);
  const x=flight?flight.x+Math.sin(angle)*1.59:site.x;
  const z=flight?flight.z+Math.cos(angle)*1.59:site.z;
  eye.copy(source.position).multiplyScalar(scale).applyAxisAngle(up,angle);
  eye.x+=x;
  eye.y+=height+(flight?.altitude??0);
  eye.z+=z;
  source.getWorldDirection(aim).applyAxisAngle(up,angle).add(eye);
}

export function courtLens(renderer,camera,source,w,h){
  // One background buffer per active real-view table. Keep the text,
  // card faces and silhouettes at their usual native resolution.
  const pixels=w<640||h<420?400000:1000000;
  sizeBuffer(renderer,w,h,Math.min(1,Math.sqrt(pixels/(w*h))));
  camera.aspect=source.aspect;
  camera.fov=source.fov;
  camera.zoom=source.zoom;
  camera.updateProjectionMatrix();
}
