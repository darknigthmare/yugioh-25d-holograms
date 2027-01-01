import * as T from 'three';

const saved=new WeakMap();

// The café and the museum update the same camera in sequence. Only one
// room can own its shortened depth range. The next room restores the old
// projection before checking the entire opening, even on a direct cut.
export function roomClip(aperture,inside,depth){
  const vp=new T.Matrix4(),frustum=new T.Frustum();
  function clip(camera,view){
    const was=saved.get(camera);
    const inRoom=inside(camera,view);
    if(was&&(was.owner===clip||inRoom)){
      saved.delete(camera);
      camera.far=was.far;
      camera.updateProjectionMatrix();
    }
    if(!inRoom)return;
    camera.updateMatrixWorld();
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(aperture&&frustum.setFromProjectionMatrix(vp).intersectsBox(aperture))return;
    const far=depth(camera,view);
    if(!far||far>=camera.far)return;
    saved.set(camera,{owner:clip,far:camera.far});
    camera.far=far;
    camera.updateProjectionMatrix();
    return true;
  }
  return clip;
}
