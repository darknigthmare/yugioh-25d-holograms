import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const sides=[-1,1], brass=0xe6a854, keel=0x202542, oak=0x965039, pearl=0xffe6a8;
const axis=new T.Vector3(0,1,0);

// Each ferry rides the swell as one rigid body. The lacquered hull, stays
// and rails share a draw, as do the lit portholes and deck lanterns.
export function ferry(rescue){
  const parts=[[],[]],ship=new T.Group();
  const enamel=rescue?0xaa3238:0x21647a;
  function paint(g,color,lit=false){
    if(g.index)g=g.toNonIndexed();
    const c=new T.Color(color),colors=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<colors.length;i+=3)c.toArray(colors,i);
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    g.deleteAttribute('uv');
    parts[+lit].push(g);
  }
  function block(x,y,z,w,h,d,c,lit=false){
    paint(new T.BoxGeometry(w,h,d).translate(x,y,z),c,lit);
  }
  function spar(start,end,width,c){
    const a=new T.Vector3(...start),b=new T.Vector3(...end);
    const geo=new T.BoxGeometry(width,a.distanceTo(b),width);
    const centre=a.clone().lerp(b,.5);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(axis,b.sub(a).normalize()));
    paint(geo.translate(...centre),c);
  }

  const outline=[[-4.22,.31],[-3.73,.85],[-2.2,1.3],[1.84,1.3],[3.58,.81],[4.32,.06]];
  for(const s of sides){
    const height=z=>1.06+.013*z*z;
    for(let i=1;i<outline.length;i++){
      const [z0,w0]=outline[i-1],[z1,w1]=outline[i];
      const p=[w0*s,height(z0),z0],q=[w1*s,height(z1),z1];
      const a=[w0*.56*s,-.56,z0],b=[w1*.56*s,-.56,z1];
      const vertices=[...a,...p,...q,...a,...q,...b,...p,...q,0,q[1],z1,...p,0,q[1],z1,0,p[1],z0];
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      geo.computeVertexNormals();
      paint(geo,keel);
      spar(p,q,.096,brass);
      spar([p[0],p[1]+.37,z0],[q[0],q[1]+.37,z1],.063,oak);
      spar(p,[p[0],p[1]+.42,z0],.073,brass);
      spar([p[0]*.91,p[1]-.34,z0],[q[0]*.91,q[1]-.34,z1],.09,enamel);
    }
    for(let j=-3;j<=3;j++){
      block(1.16*s,.64,j*.61,.086,.2,.29,brass);
      block(1.187*s,.647,j*.61,.076,.122,.216,pearl,true);
    }
    block(0,1.34,s*2.85,1.55,.56,1,oak);
    block(0,1.63,s*2.85,1.33,.23,.85,0xffc664,true);
    block(0,1.84,s*2.85,1.74,.22,1.19,enamel);
    for(const dir of sides){
      block(.42*dir,1.62,s*3.3,.085,.23,.087,brass);
      spar([0,5.92,s*1.41],[dir*1.14,1.24,s*2.33],.033,keel);
    }
    const mast=s*1.41;
    block(0,3.55,mast,.134,5.31,.134,oak);
    block(0,6.21,mast,.19,.28,.19,pearl,true);
    block(.49,5.91,mast,.91,.26,.055,enamel);
    spar([0,5.84,mast],[0,1.19,s*4.06],.038,keel);
    // Warp the actual canvas geometry and stitch the narrow coloured bands
    // on that same surface so the hems follow the billow.
    function sail(u,v){
      const x=u*(3.28-1.48*v),z=.63*Math.sin(v*Math.PI)+.053*x*x;
      return [.904*x-.427*z,1.97+3.65*v,mast+.427*x+.904*z];
    }
    for(const v of [0,1])spar(sail(-.55,v),sail(.55,v),.076,brass);
    const cloth=new T.PlaneGeometry(1,1,8,12),pos=cloth.attributes.position;
    for(let k=0;k<pos.count;k++)pos.setXYZ(k,...sail(pos.getX(k),pos.getY(k)+.5));
    cloth.computeVertexNormals();
    paint(cloth,rescue?0xd54032:0xf9d799);
    for(const v of [.047,.26,.82,.955]){
      for(let k=-4;k<4;k++){
        const a=sail(k/8,v),b=sail((k+1)/8,v);
        spar(a,b,.055,v>.9||v<.1?brass:rescue?pearl:enamel);
      }
    }
  }
  block(0,.51,-4.21,.63,1.56,.075,oak);
  block(0,.61,4.32,.14,1.86,.19,brass);
  for(const [i,pieces] of parts.entries()){
    const material=i?new T.MeshBasicMaterial({toneMapped:false,vertexColors:true}):
      new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.56,metalness:.15,vertexColors:true});
    ship.add(new T.Mesh(mergeGeometries(pieces),material));
  }
  ship.rotation.y=1.23;
  return ship;
}
