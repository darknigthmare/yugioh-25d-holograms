import { docks } from './StarWalkways.js';

// Measured from the launch centre along local +Z. The wheelhouse roof
// reaches 2.58 m, plus up to 6 cm as the boat pitches. Keep the eye on
// the open foredeck even on a crest, including on the scaled island launch.
export const bowStation=2.84;

// Travel parallel to the quay at both ends. The central jetty projects
// only to z=54.3, leaving room even for a through service.
export const crossingTime=(from,to)=>Math.abs(from.x-to.x)===120?12:8;
export function crossingPose(from,to,fraction){
  const u=Math.max(0,Math.min(1,fraction));
  const f=u*u*(3-2*u);
  const a=f*Math.PI,d=to.x-from.x;
  const h=5.45;
  const dx=d,dz=Math.PI*h*Math.sin(2*a);
  return {x:from.x+f*d,z:56.44+h*Math.sin(a)**2,yaw:Math.atan2(dx,dz),
    speed:4*u*(1-u),progress:f};
}

// Small water taxis ply two protected basins, on either side of the
// monorail supports. North of the Dome, two launches pass in the channel.
const tracks=[
  // The western taxi must finish its turn before the lighthouse steps.
  [-74.5,-6.8,10.76,3.8,.85,.138,.8],
  [75,-6.8,12.61,3.8,2.4,-.131,.8],
  // The cover of the northern motorway, the piers of the station
  // shops and the gallery end before the hull turns at each bank.
  [-85.72,-37.4,11.69,4.237,2.1,-.163,.92],
  [85.72,-37.4,11.69,4.237,.11,.159,.92],
  // The stadium stands between the western terrace and the Port.
  [-129.926,50.382,5.47,1.216,-1,.16,.71],
  // The waterfront of Clock Square now closes the old eastern inlet.
  // Stay between the glass offices and the open-water shipping lane.
  [124.31,50.31,7.87,2.1,2,.157,.71]
];
export function taxiPoses(t){
  return tracks.map(([x,z,r,h,offset,s,scale])=>{
    const a=offset+t*s;
    return {x:x+Math.cos(a)*r,z:z+Math.sin(a)*h,
      yaw:Math.atan2(-r*Math.sin(a)*s,h*Math.cos(a)*s),scale,
      speed:Math.min(1,Math.hypot(s*r*Math.sin(a),s*h*Math.cos(a))*.3)};
  });
}
export const terminal=id=>docks.find(d=>d.id===id);
