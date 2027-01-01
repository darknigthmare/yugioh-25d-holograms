import * as T from 'three';

// Ren rescuing Sora precedes the Scale 11 race. Only this first machine is
// represented; the incomplete Scale 20 view does not document the future rear.
export function renFirstChassis({p,loft,wheel,add,tube,eco}){
  const axleFront=-1.12,axleRear=1.12,n=eco?16:32;
  wheel(axleFront,p.front);wheel(axleRear,p.rear);
  loft('shell',[[-1.85,.65,.025,.04],[-1.62,.76,.35,.34],[-1.12,.76,.46,.39],
    [-.55,.76,.44,.38],[.13,.73,.4,.34],[.7,.73,.4,.32],[1.18,.7,.34,.27],[1.65,.68,.1,.1]],n);
  // The broad dark collar behind the circular front cover is visible in the
  // manga; it is a panel band, rather than a new emblem or invented lettering.
  loft('dark',[[-.64,.76,.451,.389],[-.47,.755,.441,.382],[-.37,.752,.436,.379]],n);
  loft('dark',[[-.29,.89,.23,.04],[.06,.92,.25,.06],[.55,.88,.22,.07],[.83,.77,.13,.025]]);
  // Circular flank covers and the three projecting ports seen in the panel.
  for(const s of [-1,1]){
    add(new T.CylinderGeometry(.36,.36,.065,n).rotateZ(Math.PI/2).translate(s*.44,.71,axleFront),'shell');
    add(new T.TorusGeometry(.31,.022,eco?6:10,n).rotateY(Math.PI/2).translate(s*.482,.71,axleFront),'alloy');
    for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3,y=.71+Math.sin(a)*.17,z=axleFront+Math.cos(a)*.17;
      add(new T.CylinderGeometry(.083,.088,.15,n).rotateZ(Math.PI/2).translate(s*.55,y,z),'alloy');
      add(new T.CylinderGeometry(.06,.06,.008,n).rotateZ(Math.PI/2).translate(s*.63,y,z),'dark');
    }
    tube('alloy',[[s*.21,.43,axleRear],[s*.27,.65,.64],[s*.26,.78,.24]],.035);
    tube('alloy',[[s*.19,.53,axleFront],[s*.22,.91,-.76],[s*.23,1.05,-.51]],.03);
  }
  loft('glass',[[-.91,1.08,.025,.01],[-.66,1.2,.19,.055],[-.4,1.11,.22,.055]]);
}
