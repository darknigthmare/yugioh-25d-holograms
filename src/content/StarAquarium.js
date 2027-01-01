// The arena opens onto the west suspension bridge. The tank walls start
// at street level so a free walk can go from the foyer to the underwater
// viewing gallery and then directly to the tournament field.
export const aquariumGate={x:-94,z:13.85,halfWidth:2.3};
export const aquariumCourt={left:-98.5,right:-75.5,top:25.2,bottom:51.6};
export const tank={x:-87,z:34,rx:7.92,rz:5.42,floor:.116,surface:3.26};
export const lagoon={x:-87.28,z:21.846,rx:3.052,rz:1.805,floor:.17,surface:1.823};
export const aquarium={
  x:-87,z:44.75,stand:{x:-87,z:47},district:1,
  kind:'aquarium',id:'aquarium',title:'Arène de l’aquarium'
};
export const aquariumWindow={
  x:-87,z:39.452,stand:{x:-87,z:40.785},district:1,
  kind:'aquarium-window',id:'aquarium-window',title:'Galerie sous-marine'
};
export const aquariumLagoon={
  x:lagoon.x,z:23.675,stand:{x:lagoon.x,z:24.79},district:1,
  kind:'aquarium-lagoon',id:'aquarium-lagoon',title:'Bassin tropical'
};

const porch={left:aquariumGate.x-aquariumGate.halfWidth,right:aquariumGate.x+aquariumGate.halfWidth,
  top:aquariumGate.z,bottom:19.24};
const entrance={left:aquariumCourt.left,right:-90.79,top:porch.bottom,bottom:24.17};
const foyer={left:aquariumCourt.left,right:-81.37,top:entrance.bottom,bottom:aquariumCourt.top};

export function inAquarium(p){
  if(!(p.z>aquariumGate.z&&p.z<=aquariumCourt.bottom))return false;
  const floor=p.z>=aquariumCourt.top?aquariumCourt:p.z>=foyer.top?foyer:p.z>=entrance.top?entrance:porch;
  return p.x>=floor.left&&p.x<=floor.right;
}

// Each pair of tangent strips shares a complete door. Keep more samples
// near the ends of the ellipse where its slope changes fastest.
const {x,z}=tank,rx=tank.rx+.47,rz=tank.rz+.47;
export const aquariumFloors=[porch,entrance,foyer,
  {...aquariumCourt,bottom:z-rz},{...aquariumCourt,top:z+rz}];
const steps=[0,.24,.46,.64,.78,.891,.956,.99,1];
for(let i=1;i<steps.length;i++){
  const a=steps[i-1],b=steps[i],w=rx*Math.sqrt(1-a*a);
  for(const [top,bottom] of [[z-b*rz,z-a*rz],[z+a*rz,z+b*rz]]){
    aquariumFloors.push({left:aquariumCourt.left,right:x-w,top,bottom},
      {left:x+w,right:aquariumCourt.right,top,bottom});
  }
}
