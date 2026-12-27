import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const gold=0xffc15e,ivory=0xffe6aa,blue=0x143457,copper=0xc16b34,mint=0x64ffbc;
const tau=Math.PI*2;
const sides=[-1,1];

function star(r){
  const shape=new T.Shape();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5,d=i%2?r*.447:r;
    shape[i?'lineTo':'moveTo'](-Math.sin(a)*d,Math.cos(a)*d);
  }
  shape.closePath();
  return new T.ExtrudeGeometry(shape,{depth:.052,steps:1,bevelSegments:1,bevelSize:.014,bevelThickness:.012}).center();
}

// A single coloured mesh per keepsake. The pieces share one draw and
// float together without introducing another texture or external image.
export function souvenir(id){
  const parts=[];
  function put(g,tint,x=0,y=0,z=0){
    if(g.index)g=g.toNonIndexed();
    const color=new T.Color(tint),c=new Float32Array(3*g.attributes.position.count);
    for(let i=0;i<c.length;i+=3)color.toArray(c,i);
    g.setAttribute('color',new T.BufferAttribute(c,3));
    parts.push(g.translate(x,y,z));
  }
  function box(x,y,z,w,h,d,color,angle=0){
    put(new T.BoxGeometry(w,h,d).rotateZ(angle),color,x,y,z);
  }
  if(id==='harbour'){
    // A perforated night train ticket.
    box(0,0,0,1.93,.89,.124,ivory);
    for(const s of sides){
      box(-.23,0,.072*s,1.35,.766,.028,blue);
      box(.718,0,.073*s,.36,.749,.039,copper);
      for(let i=-3;i<=3;i++)box(.498,.12*i,.074*s,.029,.058,.043,blue);
      for(let i=-2;i<=2;i++)put(star(.107),gold,i*.25-.23,0,.102*s);
      for(const q of sides){
        box(-.23,.241*q,.092*s,1.14,.033,.026,gold);
        box(.716,.26*q,.096*s,.22,.038,.025,ivory);
      }
      put(new T.TorusGeometry(.117,.024,5,16),gold,.716,0,.113*s);
    }
  }else if(id==='mill'){
    put(new T.CylinderGeometry(.8,.8,.21,40).rotateX(Math.PI/2),copper);
    for(const s of sides){
      put(new T.CylinderGeometry(.697,.697,.043,40).rotateX(Math.PI/2),blue,0,0,s*.113);
      put(new T.TorusGeometry(.689,.054,8,36),gold,0,0,s*.124);
      put(star(.59),gold,0,0,.171*s);
      put(star(.397),copper,0,0,.216*s);
      put(star(.179),ivory,0,0,.256*s);
    }
    for(let i=0;i<24;i++){
      const a=i*tau/24;
      box(-.79*Math.sin(a),.79*Math.cos(a),0,.085,.131,.17,gold,a);
    }
  }else if(id==='garden'){
    box(-.05,0,0,.062,1.57,.065,gold,-.21);
    for(let i=0;i<7;i++){
      const side=i%2?-1:1,h=.217*i-.64;
      const tint=[mint,0x1fa78f,0xafe849][i%3];
      const leaf=new T.SphereGeometry(1,10,6).scale(.174,.42,.109).rotateZ(-side*.91);
      put(leaf,tint,side*.267+.21*h-.05,h+.18,0);
      box(.223*side+.21*h-.05,h+.16,.118,.016,.562,.016,ivory,-side*.91);
    }
    put(star(.148),ivory,.136,.91,0);
    put(new T.TorusGeometry(.94,.022,6,36),gold);
  }else if(id==='prism'){
    const hues=[0x3bdade,0x7289ff,0xd193fa,0xff738e,0xffb456,0xb7ff98];
    for(let i=0;i<6;i++) {
      const a=i*tau/6;
      const shard=new T.OctahedronGeometry(1).scale(.28,.99,.31).rotateY(a);
      put(shard,hues[i],.281*Math.sin(a),0,.281*Math.cos(a));
    }
    for(const s of sides)put(new T.TorusGeometry(.63,.024,7,32).rotateX(1.46+s*.46),ivory,0,.237*s,0);
  }else{
    put(star(.891),gold);
    for(const s of sides)put(star(.572),ivory,0,0,.045*s);
    put(new T.TorusGeometry(.97,.046,8,30),gold);
  }
  const mesh=new T.Mesh(mergeGeometries(parts,false),new T.MeshStandardMaterial({
    vertexColors:true,metalness:.28,roughness:.31,emissive:id==='garden'||id==='prism'?0x0b5544:0x5f2e12
  }));
  mesh.name='souvenir-'+id;
  return mesh;
}
