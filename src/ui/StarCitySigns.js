import * as T from 'three';

// One atlas for the entire tournament. Leave a gutter round each cell so
// distant, mipmapped signs never pick up the neighbouring lettering.
export function citySigns(scene,eco,maxTextureSize=4096) {
  const signs=[];
  function addLabel(x,y,z,width,height,text,color,angle=0) {
    signs.push({x,y,z,width,height,text,color,angle});
  }
  function finish() {
    const canvas=globalThis.document?.createElement('canvas');
    const ctx=canvas?.getContext('2d');
    if(!ctx||!signs.length)return;
    const cols=Math.ceil(Math.sqrt(signs.length/4)), rows=Math.ceil(signs.length/cols);
    const h=Math.min(eco?64:128,Math.floor(maxTextureSize/Math.max(4*cols,rows))),w=4*h;
    canvas.width=w*cols;
    canvas.height=h*rows;
    const positions=[],uvs=[],indices=[];
    signs.forEach(({x,y,z,angle,width,height,text,color},i)=>{
      const col=i%cols+.5,row=Math.floor(i/cols)+.5;
      ctx.save();
      ctx.translate(col*w,row*h);
      const grad=ctx.createLinearGradient(0,-h/2,0,h/2);
      grad.addColorStop(0,'#1d3348');
      grad.addColorStop(1,'#061122');
      ctx.fillStyle=grad;
      ctx.fillRect(-w/2,-h/2,w,h);
      ctx.fillStyle=new T.Color(color).getStyle();
      ctx.globalAlpha=.54;
      for(const side of [-1,1]){
        ctx.fillRect(-w*.43,h*.354*side,w*.86,h*.009);
        ctx.fillRect(-w*.13,h*.354*side,w*.26,h*.021);
      }
      ctx.globalAlpha=1;
      ctx.textBaseline='middle';
      ctx.textAlign='center';
      ctx.font='bold '+Math.floor(h*.55)+'px sans-serif';
      ctx.shadowColor=ctx.fillStyle;
      ctx.shadowBlur=h*.044;
      ctx.fillText(text,0,h*.035,w*.907);
      ctx.restore();
      for(const dy of [-1,1])for(const dx of [-1,1]){
        positions.push(x+Math.cos(angle)*dx*width/2,y+dy*height/2,z-Math.sin(angle)*dx*width/2);
        uvs.push((col+dx*.489)/cols,1-(row-dy*.48)/rows);
      }
      const j=i*4;
      indices.push(j,j+1,j+2,j+2,j+1,j+3);
    });
    signs.length=0;
    const atlas=new T.CanvasTexture(canvas);
    atlas.colorSpace=T.SRGBColorSpace;
    atlas.anisotropy=eco?1:4;
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geometry.setIndex(indices);
    const panels=new T.Mesh(geometry,new T.MeshBasicMaterial({map:atlas,toneMapped:false}));
    panels.name='Tournament signage';
    scene.add(panels);
    return atlas;
  }
  return {addLabel,finish};
}
