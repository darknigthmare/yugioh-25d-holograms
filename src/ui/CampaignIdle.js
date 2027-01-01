// In reduced motion the street has no animation clock. Keep its last
// frame on the compositor after the avatar comes to rest. A resized
// canvas, a loaded illustration, a context restore or a new direction
// must always invalidate it. Profiling needs real frames even at rest.
export function staticStreet(canvas,exhibits){
  let last,revision=0;
  const invalidate=()=>{revision++;};
  for(const image of exhibits)image.then(invalidate,invalidate);
  canvas.addEventListener('webglcontextrestored',invalidate);
  return {
    invalidate,
    skip(view,p,yaw,zoom,pitch=0,path=null){
      if(view!=='walk'){
        last=null;
        return false;
      }
      if(last&&last.x===p.x&&last.z===p.z&&last.yaw===yaw&&last.zoom===zoom&&last.pitch===pitch&&
        last.path===path&&last.revision===revision){
        if(last.settled)return true;
        last.settled=true;
        return false;
      }
      last={x:p.x,z:p.z,yaw,zoom,pitch,path,revision,settled:false};
      return false;
    },
    dispose(){canvas.removeEventListener('webglcontextrestored',invalidate);}
  };
}
