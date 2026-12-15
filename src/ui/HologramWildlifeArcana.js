// Original spellcaster studies. Local frames support the same hand-built
// focus on a wrist, on a reading stand and on a floating reliquary.
import { arcanaGroups } from './HologramWildlifeArcanaProfiles.js';

const { sin, cos, PI } = Math;
const ink='#1a1934', gold='#efb652', white='#fff3dc', rose='#d64a69';
const mint='#67be8f', skin='#f9c3a5', sky='#9cdfef', bark='#804830';
const sides=[-1,1];
const is=(s,list)=>list.split(' ').includes(s);
function repeat(n,fn){
  for(let i=0;i<n;i++) fn(i,2*PI*i/n);
}

function frame(p,id,[x,y,z],scale=1){
  const at=([a,b,c=0])=>[x+a*scale,y+b*scale,z+c*scale];
  const k=n=>n*scale;
  const bead=(s,t,v,r,light=false)=>p.bead(id+s,t,at(v),k(r),light?'eye':'body');
  const orb=(s,t,v,d,quality=0)=>p.oval(id+s,t,at(v),d.map(k),quality);
  const tile=(s,t,v,d,a=0)=>p.box(id+s,'body',at(v),d.map(k),[0,0,a],t);
  const rod=(s,t,v,w,r,q=r)=>p.twig(id+s,t,at(v),at(w),k(r),k(q));
  const leaf=(s,t,v,w,u,b,h=p.accent)=>p.plume(id+s,at(v),at(w),at(u),k(b),t,h);
  const hoop=(s,t,v,r,a=0,d=.035)=>p.ring(id+s,'accent',at(v),k(r),[a,0,0],k(d),t);
  const shard=(s,t,v,r,n=4)=>{
    const pts=[];
    repeat(2*n,(i,a)=>pts.push([k(r)*sin(a)*(i%2?.38:1),k(r)*cos(a)*(i%2?.38:1)]));
    p.plate(id+s,t,at(v),pts,1,k(.064));
  };
  return {at,k,bead,orb,tile,rod,leaf,hoop,shard};
}

function focus(p,center,id,scale) {
  const {body:b,accent:c,prop:f}=p;
  const {orb,tile,rod,leaf,hoop,shard,bead}=frame(p,id,center,scale);
  if(is(f,'staff wand lance sabre knife axe hammer torch broom brush horn dart crescent pennant parasol')){
    const h=f==='wand'?.56:.82;
    rod('stem',gold,[0,f==='broom'?-1.18:-.66],[0,h],.052,.043);
    if(is(f,'sabre lance knife dart')){
      rod('blade',white,[0,.17],[.042,f==='knife'?.71:1.28],.132,.008);
      if(f==='lance')for(const t of sides)leaf('prong'+t,c,[0,.35],[t*.153,.644],[t*.18,.882],.062);
      tile('guard',b,[0,.168],[.43,.068,.129]);
      bead('pommel',c,[0,-.489],.109,true);
    }else if(f==='hammer')tile('block',b,[0,h],[.739,.447,.376]);
    else if(f==='pennant')tile('flag',b,[-.236,h-.163],[.537,.395,.036],.11);
    else if(f==='parasol')orb('canopy',b,[0,h],[.745,.307,.751],1);
    else if(is(f,'brush broom')){
      repeat(7,(i,a)=>rod('straw'+i,bark,[0,f==='brush'?.7:-.745],[.241*sin(a),f==='brush'?1.233:-1.296,.19*cos(a)],.041,.092));
      tile('tie',c,[0,f==='brush'?.77:-.883],[.284,.088,.231]);
    }else if(is(f,'horn crescent axe'))leaf('crescent',white,[.149,h+.387],[-.26,h],[.175,h-.342],f==='axe'?.291:.164,gold);
    else {
      hoop('seal',gold,[0,h],f==='wand'?.169:.272);
      shard('gem',f==='torch'?rose:c,[0,h,.05],f==='wand'?.229:.334,f==='staff'?6:4);
    }
  }else if(is(f,'book chart scroll card phone code seal box')){
    const book=f==='book';
    for(const s of (book?sides:[1])){
      const u=book?s*.231:0;
      tile('cover'+s,b,[u,0],[book?.474:.593,.704,f==='box'?.603:.134],s*.073);
      tile('page'+s,is(f,'phone code')?ink:white,[u,.008,f==='box'?.303:.077],[book?.443:.529,.619,.049],s*.073);
      if(is(f,'book scroll code phone'))repeat(5,i=>tile('script'+s+i,book?ink:c,[u,.212-.094*i,.124],[.289-i*.02,.026,.015],s*.073));
      else shard('rune'+s,b,[u,0,f==='box'?.347:.112],.224,f==='chart'?8:4);
      if(f==='scroll')for(const t of sides)rod('reed'+t,gold,[-.364,t*.327],[.357,t*.327],.048);
    }
  }else if(is(f,'fist lock salve flask lantern lamp cup bell shoe hat cake toy dice crown guitar skull')){
    if(is(f,'dice lock toy cake fist shoe')){
      tile('core',f==='dice'?white:b,[0,0],[.527,.442,.439]);
      if(f==='dice')for(const s of sides)for(const t of sides)bead('pip'+s+t,ink,[s*.128,t*.126,.23],.052);
      if(f==='lock')hoop('bow',gold,[0,.22],.194);
      if(f==='fist')repeat(4,i=>tile('digit'+i,c,[i*.133-.2,.241,.02],[.112,.237,.291]));
      if(f==='shoe')orb('toe',c,[.237,-.134],[.254,.101,.241]);
      if(f==='cake')bead('cherry',rose,[0,.245],.086);
      if(f==='toy')shard('stamp',c,[0,0,.237],.17);
    }else if(is(f,'crown hat bell')){
      rod('core',b,[0,-.19],[0,.247],.332,.155);
      if(f==='hat')orb('rim',gold,[0,-.139],[.472,.044,.478]);
      if(f==='bell')bead('bell',gold,[0,-.236],.086);
      if(f==='crown')repeat(5,(i,a)=>rod('tine'+i,gold,[.179*sin(a),.169,.18*cos(a)],[.314*sin(a),.386,.31*cos(a)],.102,.016));
    }else{
      orb('core',f==='skull'?white:c,[0,0],[.269,.252,.223],1);
      if(f==='skull'){
        for(const s of sides)bead('socket'+s,ink,[s*.103,.042,.185],.082);
        tile('jaw',white,[0,-.17],[.299,.218,.207]);
      }else{
        rod('neck',gold,[0,.136],[0,f==='guitar'?.93:.33],.08,f==='cup'?.238:.052);
        if(f==='guitar')repeat(3,i=>rod('string'+i,white,[i*.037-.041,0,.236],[i*.037-.041,.86,.051],.009));
        if(f==='salve')for(const s of sides)tile('cross'+s,rose,[0,0,.234],[s>0?.271:.065,s>0?.071:.272,.044]);
        if(is(f,'lamp lantern'))hoop('loop',gold,[f==='lamp'?.318:0,.23],.191);
      }
    }
  }else if(is(f,'dragon snake bat dove turtle goat fish ghost mask fang brain claw')){
    const color=f==='ghost'||f==='dove'?white:b;
    orb('face',color,[0,.131],[.282,.242,.22],1);
    for(const s of sides){
      bead('eye'+s,gold,[s*.117,.155,.201],.047,true);
      if(is(f,'dove dragon bat fish'))leaf('wing'+s,color,[s*.122,.11],[s*.433,.177],[s*.559,f==='bat'?-.063:.429],.159);
      if(is(f,'goat dragon'))rod('horn'+s,white,[s*.149,.275],[s*.279,.565],.094,.018);
      if(is(f,'fang claw'))rod('point'+s,white,[s*.138,.032,.146],[s*.194,-.324,.203],.082,.009);
      if(f==='brain')bead('lobe'+s,rose,[s*.173,.262],.167);
    }
    if(is(f,'snake ghost dragon'))leaf('tail',b,[0,.065],[-.143,-.228],[.242,-.399],.144);
    if(f==='turtle')orb('shell',mint,[0,-.14],[.461,.217,.312]);
  }else if(is(f,'moon clock wheel lens mirror eye orb void star sun planet shield ankh gate pendulum hoop ring')){
    const r=f==='shield'?.406:.318;
    if(is(f,'ankh pendulum')){
      rod('pin',gold,[0,-.382],[0,.417],.035);
      if(f==='ankh')rod('bar',gold,[-.267,.135],[.267,.135],.034);
      else shard('bob',c,[0,-.38],.155);
    }
    hoop('rim',gold,[0,f==='ankh'?.277:0],r);
    if(!is(f,'ankh hoop ring gate pendulum')){
      orb('disc',is(f,'eye clock mirror')?white:f==='moon'?gold:b,[0,0],[r,r,is(f,'planet orb')?r:.103],1);
      if(f==='lens')rod('handle',gold,[.165,-.176],[.422,-.466],.041);
      if(f==='wheel')repeat(7,(i,a)=>rod('spoke'+i,gold,[0,0,.112],[.311*sin(a),.311*cos(a),.073],.017));
      if(f==='void')hoop('eclipse',c,[0,0],.406,.642);
      if(f==='eye')bead('iris',ink,[0,0,.118],.133);
      else if(f==='moon')orb('shadow',ink,[.091,.059,.079],[.247,.258,.095]);
      else if(f==='clock')for(const s of sides)rod('hand'+s,ink,[0,0,.126],[s*.172,s>0?.151:.067,.115],.018);
      else if(f==='planet')hoop('orbit',c,[0,0],.476,1.128);
      else shard('star',c,[0,0,.117],f==='sun'?.471:.234,f==='sun'?9:f==='star'?5:4);
    }
  }else if(is(f,'pipes harp bow wire thread scales beads chain veil web')){
    for(const s of sides){
      if(f==='scales'){
        rod('balance'+s,gold,[0,.318],[.418*s,.318],.033);
        rod('line'+s,gold,[.418*s,.318],[.418*s,-.171],.019);
        orb('plate'+s,gold,[.418*s,-.172],[.16,.041,.141]);
      }
      if(f==='bow'||f==='harp')leaf('arm'+s,b,[0,0],[-.167,s*.366],[.136,s*.647],.055);
    }
    if(f!=='scales')repeat(7,i=>{
      const u=(i-3)*.134;
      if(f==='chain')hoop('link'+i,gold,[u,u*u],.093,i%2?.73:0,.021);
      else if(f==='beads')bead('gem'+i,c,[u,u*u],.073);
      else rod('filament'+i,gold,[u*.51,-.244],[u,.247+i*.037],f==='pipes'?.061:.014);
    });
  }else if(is(f,'apple berry cocoa lemon kiwi heart flower rose leaf quill')){
    const fruit={apple:rose,berry:'#b7376d',lemon:gold,kiwi:mint,cocoa:bark};
    if(fruit[f]){
      if(f==='apple')rod('stalk',bark,[0,.157],[.042,.388],.037);
      if(f==='kiwi')repeat(6,(i,a)=>bead('seed'+i,ink,[.141*sin(a),.162*cos(a),.188],.023));
      orb('fruit',fruit[f],[0,0],[.254,f==='berry'?.197:.281,.232],1);
      leaf('stem',mint,[0,.159],[.066,.361],[.269,.414],.081);
    }else if(is(f,'rose flower'))repeat(7,(i,a)=>leaf('petal'+i,rose,[0,0],[.213*sin(a),.213*cos(a),.028],[.36*sin(a),.36*cos(a)],.112));
    else if(f==='heart')for(const s of sides)rod('lobe'+s,rose,[s*.131,.135],[0,-.221],.156,.024);
    else leaf('quill',f==='leaf'?mint:white,[0,-.242],[.079,.214],[.335,.551],.169);
  }else if(is(f,'spark bolt wind wave fire cloud blast note fan dagger')){
    const n=f==='fan'?7:f==='blast'?4:f==='note'?1:f==='wave'?2:3;
    repeat(n,i=>{
      const x=(i-(n-1)/2)*.151;
      if(is(f,'cloud note')){
        bead('pearl'+i,white,[x,x*x],.171);
        if(f==='note')rod('stem',gold,[.11,0],[.11,.429],.034);
      }else if(is(f,'wave wind'))leaf('gust'+i,sky,[-.316,x],[.03,x+.127],[.351,x],.067);
      else leaf('ray'+i,f==='fire'?rose:c,[0,-.117],[x,.224],[1.31*x,.559-Math.abs(x)*.39],.097,gold);
    });
  }else{
    const n={rock:3,gem:4,prism:5,snow:6,shell:7}[f];
    if(n)shard('crystal',c,[0,.092],.411,n);
    else bead('pearl',c,[0,.173],f==='ball'?.259:.192,true);
  }
}

function familiar(p,x,y,z,id,kind,k) {
  const {body:b,accent:c}=p;
  const {orb,bead,rod,leaf,shard}=frame(p,id,[x,y,z],k);
  const bird=is(kind,'raven lark bird');
  const color={raven:ink,lark:mint,otter:sky,mole:bark,kit:white,fox:rose,drake:c}[kind]||b;
  orb('body',color,[0,-.21,-.073],[.224,.319,.235],1);
  orb('skull',color,[0,.122,0],[.313,.273,.273],1);
  for(const s of sides){
    bead('pupil'+s,kind==='raven'?gold:ink,[s*.136,.142,.242],.047,true);
    if(bird||kind==='drake'){
      leaf('wing'+s,color,[s*.083,-.103],[s*.31,-.056,-.179],[s*.531,.176,-.215],.126,white);
    }else{
      const tall=kind==='kit'||kind==='fox';
      rod('ear'+s,color,[s*.164,.28],[s*.267,tall?.532:.338],.109,tall?.014:.093);
      bead('paw'+s,c,[s*.163,-.334,.114],.092);
    }
    if(kind==='drake')rod('horn'+s,gold,[s*.149,.29],[s*.28,.526],.065,.013);
  }
  if(bird)rod('bill',gold,[0,.072,.222],[0,.004,.451],.073,.013);
  else bead('nose',ink,[0,.014,.273],.049);
  if(kind!=='mole')leaf('tail',color,[0,-.32,-.152],[-.268,-.537,-.306],[-.461,-.293,-.347],kind==='fox'?.145:.084,white);
  shard('mark',gold,[0,-.175,.157],.114);
}

// Geometric back pieces and floating familiars. All feathers on a side
// share its wing pivot and orbiting elements stay on the torso pivot.
function regalia(p){
  const {tail:t,body:b,accent:c,kind,pose}=p;
  const {orb,bead,rod,leaf,hoop,shard,tile}=frame(p,'',[0,0,0]);
  if(is(t,'raven lark otter mole kit fox drake')){
    familiar(p,-.967,is(pose,'spin jump')?1.511:2.768,.291,'familiar-',t,.89);
    return;
  }
  if(is(t,'orbit halo portal sun eyes')){
    const r=t==='orbit'?1.003:t==='sun'?.879:1.086;
    const y=t==='sun'?2.551:2.034;
    hoop('mandala',t==='sun'?gold:c,[0,y,-.562],r,t==='orbit'?.871:0,.047);
    repeat(t==='halo'?9:t==='eyes'?13:7,(i,a)=>{
      const x=sin(a)*r,h=y+cos(a)*r;
      if(t==='eyes'){
        orb('eye-'+i,white,[x,h,-.52],[.156,.101,.128]);
        bead('iris-'+i,ink,[x,h,-.398],.052);
      }else if(t==='portal')tile('rune-'+i,c,[x,h,-.561],[.132,.413,.143],.487-a);
      else if(t==='orbit')bead('star-'+i,i%2?gold:c,[x,y+.644*r*cos(a),-.562+.765*r*cos(a)],.074);
      else shard('sun-'+i,gold,[x,h,-.559],.178,t==='sun'?6:4);
    });
    return;
  }
  if(t==='strings'){
    tile('crossbar',bark,[0,3.679,-.226],[2.128,.119,.172],.122);
    for(const s of sides){
      rod('line-'+s,white,[s*.979,3.679+s*.123,-.221],[s*.659,1.79,.271],.014);
      rod('line-head-'+s,white,[s*.32,3.69,-.214],[s*.177,2.633,.008],.013);
    }
    return;
  }
  for(const s of sides){
    const key='wing-'+s+'-';
    const x=s*.372;
    const a=[x,2.211,-.182];
    if(is(t,'cape sash bow')){
      const cape=t==='cape',bow=t==='bow';
      const end=bow?1.218:cape?.443:.769;
      const y=end+(pose==='spin'?.117*s:0);
      p.curve('mantle-'+s,cape?b:c,[[...a,.132],[s*.414,1.921,-.33,bow?.212:.283,.114],
        [s*.604,y+.474,-.481,cape?.351:.124,.102],
        [s*(cape?.894:1.162),y,-.661,cape?.437:.037,.082]],cape?c:b);
      if(bow)leaf('bow-'+s,b,a,[s*.674,2.21,-.261],[s*.987,2.453,-.291],.193);
      if(cape)rod('hem-'+s,gold,[s*.569,.746,-.379],[s*1.24,y,-.55],.024);
    }else if(t==='pendulum'){
      const end=[s*1.136,1.128+s*.201,-.129];
      leaf('canopy-'+s,b,a,[s*.795,2.93,-.401],[s*1.132,2.965,-.191],.193);
      rod('wire-'+s,gold,[s*1.132,2.965,-.191],end,.024);
      shard('bob-'+s,s>0?rose:sky,end,.293);
    }else if(t==='circuit'){
      repeat(4,i=>{
        const h=2.791-i*.417;
        const u=s*(1.041+.183*(i%2));
        rod(key+'trace-'+i,b,a,[u,h,-.314],.044);
        tile(key+'chip-'+i,c,[u,h,-.314],[.253,.373,.103],s*.39);
        tile(key+'light-'+i,gold,[u,h,-.241],[.089,.201,.033],s*.39);
      });
    }else if(is(t,'wings scales')){
      repeat(6,i=>leaf(key+'quill-'+i,i%2?b:c,a,[s*(.871-i*.032),2.811-.221*i,-.273],
        [s*(1.381-.065*i),3.352-.378*i,-.711],t==='scales'?.227:.178,white));
    }else if(t==='chime'){
      leaf(key+'ribbon',sky,a,[s*.593,2.796,-.53],[s*1.249,2.162,-.319],.149);
      focus({...p,prop:'bell'},[s*1.168,1.972,-.222],key,.816);
      shard(key+'snow',white,[s*.969,2.944,-.227],.226,6);
    }else if(t==='notes'||t==='pages'){
      repeat(2,i=>focus({...p,prop:t==='notes'?'note':'scroll'},[s*(.915+.269*i),2.949-i*.641,-.221],key+i,.551));
    }
  }
}

function headpiece(p,origin,k,id){
  const {head:h,kind,body:b,accent:c}=p;
  const {orb,leaf,bead,rod,tile,hoop,shard}=frame(p,id,origin,k);
  if(is(h,'hat cap hood')){
    const hat=h==='hat',hood=h==='hood';
    if(hood)orb('cowl',b,[0,.039,-.168],[.439,.527,.472],1);
    else orb('brim',c,[0,.245,hat?0:.171],[hat?.739:.433,.061,hat?.678:.461],1);
    const t=hat?.76:.511;
    rod('hat',b,[0,.241,-.013],[hat?-.097:.018,t,-.108],.396,hat?.193:.244);
    if(hat){
      leaf('crook',b,[-.069,.581,-.101],[-.283,.89,-.186],[-.611,.761,-.226],.186);
      bead('bell',gold,[-.599,.711,-.211],.085);
    }
    shard('badge',gold,[0,.311,.312],.113);
  }else if(is(h,'crown tiara mitre helm mask')){
    tile('forehead',gold,[0,.161,.277],[.614,.099,.079]);
    shard('circlet',c,[0,.178,.338],.161);
    if(h!=='tiara')for(const s of sides){
      leaf('cheek-'+s,b,[s*.24,.219,.107],[s*.346,.052,.159],[s*.29,-.32,.162],.109);
      if(h==='helm')leaf('crest-'+s,c,[s*.172,.25],[s*.352,.52],[s*.58,.583,-.176],.118);
    }
    if(h==='crown'||h==='mitre')repeat(5,i=>{
      const x=(i-2)*.131;
      rod('point'+i,gold,[x,.207,.127],[1.36*x,.736-Math.abs(x),.083],.084,.023);
    });
  }else if(is(h,'star halo eye')){
    hoop('halo',gold,[0,.542,-.038],.359,h==='halo'?1.246:0);
    if(h==='star')shard('star',c,[0,.547,.023],.234,5);
    if(h==='eye')bead('eye',c,[0,.563],.142,true);
  }else if(h!=='bald'){
    for(const s of sides){
      if(h==='braid')repeat(5,i=>bead('braid-'+s+'-'+i,i===4?gold:c,[s*(.307+.044*sin(i*2)),.141-i*.193,.017],.139-i*.015));
      else if(h==='curl'){
        leaf('horn-'+s,b,[0,.221],[s*.391,.583],[s*.541,.297],.204);
        bead('bell-'+s,gold,[s*.551,.244],.102);
      }else{
        const v={horn:.761,fin:.394,thorn:.642,sprout:.678,long:1.032,crest:.521,beak:.316}[h];
        leaf('ear-'+s,h==='sprout'?mint:c,[s*.11,.243],[s*.303,v*.79],[s*(h==='crest'?.201:.487),v,-.126],h==='long'?.183:.126);
      }
    }
  }
  if(kind==='elder'){
    for(const s of [-1,0,1])leaf('beard-'+s,white,[s*.094,-.169,.275],[s*.165,-.431,.285],[s*.238,-.827+Math.abs(s)*.306,.342],.099);
  }
  if(kind==='scholar'||kind==='potter')for(const s of sides)hoop('lens-'+s,gold,[s*.139,-.022,.369],.113,0,.016);
  if(kind==='elf'||kind==='nymph')for(const s of sides)leaf('point-'+s,skin,[s*.218,-.077],[s*.404,.081],[s*.638,.217],.11,skin);
}

function portrait(p,origin,k,id){
  const {kind,body:b,accent:c,head}=p;
  const {orb,rod,leaf,bead}=frame(p,id,origin,k);
  const mask=is(head,'mask helm')||is(kind,'ghost reaper specter');
  const tone=mask?ink:is(kind,'keeper elder scout monk')?'#b97952':skin;
  const hair=kind==='elder'?white:c;
  orb('face',tone,[0,-.044,.039],[.327,.369,.324],1);
  if(head!=='bald')orb('hair',hair,[0,.121,-.086],[.387,.321,.367],1);
  for(const s of sides){
    const x=s*.137;
    orb('eye'+s,mask?c:ink,[x,-.037,.337],[mask?.093:.064,mask?.035:.083,.032]);
    bead('glint'+s,white,[x-.016,-.011,.372],.021,true);
    if(!mask){
      rod('brow'+s,bark,[s*.074,.079,.324],[s*.226,.092,.261],.016);
      if(head!=='bald')leaf('fringe'+s,hair,[s*.051,.338,.083],[s*.208,.18,.267],[s*.263,-.048,.269],.106,b);
    }
    if(is(kind,'witch queen charmer oracle nymph princess siren priest dancer page')){
      leaf('lock'+s,hair,[s*.142,.181,-.066],[s*.411,-.252,-.206],[s*.603,-1.029,-.384],.191,b);
      bead('jewel'+s,gold,[s*.316,-.176,.086],.049);
    }
  }
  if(!mask){
    orb('nose',tone,[0,-.127,.341],[.039,.059,.043]);
    leaf('lip',rose,[-.078,-.205,.31],[0,-.229,.322],[.078,-.205,.31],.015,rose);
  }
  headpiece(p,origin,k,id+'headdress-');
}

// Pairs of wrist locations relative to the neckline. A forward cast
// lengthens the stride and rotates the sleeve without shifting the feet.
const gestures={
  stand:[[-.586,-.711,.287],[.678,-.557,.286]],
  drift:[[-.726,-.674,.312],[.711,-.371,.531]],
  jump:[[-.763,.443,.217],[.838,.261,.347]],
  spin:[[-.839,.359,.241],[.884,-.471,.286]],
  reach:[[-.527,-.568,-.135],[.513,.064,.847]],
  guard:[[-.352,-.148,.51],[.722,-.52,.401]],
  toss:[[-.837,-.394,.431],[.706,.478,.321]],
  call:[[-.234,-.036,.493],[.831,-.166,.476]],
  open:[[-.924,-.272,.32],[.944,-.232,.362]],
  lead:[[-.19,-.397,.425],[.857,.296,.401]],
  raise:[[-.729,-.621,.257],[.663,.598,.235]],
  rush:[[-.578,-.266,.512],[.761,-.385,.349]],
  pray:[[-.381,-.416,.627],[.381,-.416,.627]],
  leap:[[-.945,-.073,-.116],[.614,-.482,.643]],
  dance:[[-.972,-.162,.291],[.685,.574,.141]],
  sway:[[-.652,-.81,.193],[.539,-.172,.573]],
  spread:[[-1.036,.054,.147],[1.035,.08,.141]],
  ride:[[-.457,-.354,.547],[.674,-.277,.428]],
  pull:[[-.916,.022,.271],[.336,.011,.565]]
};

function clothing(p,waist,k,lean){
  const {kind,pose,body:b,accent:c}=p;
  const {rod,leaf,orb,shard}=frame(p,'',[0,0,0]);
  const royal=is(kind,'queen emperor princess');
  const full=royal||is(kind,'ward elder oracle scholar priest monk warlock master keeper seer astrologer druid potter reader');
  const flare=is(kind,'pixie dancer charmer witch maid tumbler pupil page minstrel');
  const stout=is(kind,'knight titan guard');
  const airborne=is(pose,'leap jump dance spin drift');
  const hem=full?.429:flare?.931:1.121;
  const radius=(royal?.853:full?.578:flare?.636:.429)*k;
  const offset=pose==='spin'?-.231:pose==='sway'?.247:-lean*.352;
  const n=royal?9:kind==='keeper'?3:flare?7:5;
  if(!full)for(const s of sides){
    const x=s*(stout?.392:airborne?.317:.223)*k;
    const y=airborne&&s<0?.711:.246;
    const step=airborne?(s<0?-.406:.354):s*(is(pose,'raise rush guard reach')?.264:.028);
    const knee=[x*.821,.826+y*.246,.208+step*.326];
    rod('leg-'+s,ink,[s*.162,waist,0],knee,.154*k,.116*k);
    p.curve('boot-'+s,b,[[...knee,.159*k],[x,.608+y*.371,.079+step*.668,.135*k],
      [x,y,step,.105*k],[x,y-.044,step+.179,.102*k],[x+s*.096,y,step+.369,.033]],c);
    if(stout)orb('cuirass-'+s,c,[knee[0],knee[1],knee[2]+.067],[.157,.175,.121]);
    if(flare)leaf('ankle-'+s,c,[x,y,step],[x+s*.149,y+.137,step],[x+s*.273,y+.254,step-.176],.058);
  }
  p.curve('tunic',b,[[0,waist+.129,0,.29*k,.223*k],[0,waist-.021,0,.349*k,.251*k],
    [offset*.734,hem+.128,-.036,radius*.876,radius*.581],[offset,hem,-.057,radius,radius*.724]],c,[1,0,0],12);
  repeat(n,i=>{
    const a=(i/(n-1)-.5)*PI;
    const x=sin(a),z=cos(a);
    const top=[.276*x*k,waist+.109,.224*z*k];
    const tip=[offset+x*radius,hem+.038*sin(3*a),z*radius*.74-.029];
    const mid=[offset*.507+x*(.51*radius+.167),waist*.499+hem*.501,z*(.346*radius+.131)];
    if(full){
      p.curve('panel-'+i,i%2?b:c,[[...top,.041],[...mid,.094,.072],[...tip,.147,.047]],i%2?c:gold);
      if(royal||kind==='priest')shard('embroidery-'+i,gold,[tip[0]*.92,tip[1]+.119,tip[2]+.077],.092);
    }else leaf('pleat-'+i,i%2?b:c,top,mid,[tip[0],tip[1]-.135,tip[2]],flare?.161:.108,stout?gold:white);
  });
  if(kind==='maid'||kind==='potter')p.plate('apron',white,[0,waist,.367],[[-.21,.057],[.21,.057],[.361,-.43],[0,-.634],[-.361,-.43]]);
}

function humanoid(p){
  const {kind,pose,prop,body:b,accent:c}=p;
  const {rod,leaf,orb,shard,bead,hoop,tile}=frame(p,'',[0,0,0]);
  const child=is(kind,'page pixie sprite doll imp');
  const armor=is(kind,'knight guard titan emperor');
  const waist=kind==='rider'?1.712:child?1.236:1.522;
  const y=child?1.937:kind==='titan'?2.39:2.271;
  const k=kind==='titan'?1.34:child?.78:armor?1.129:.957;
  const lean=is(pose,'lead sway leap rush')?.153:is(pose,'spin reach toss')?-.137:0;
  if(kind==='rider'){
    orb('mount',white,[0,1.09,-.189],[.457,.381,.782],1);
    p.curve('bridle',white,[[0,1.126,.277,.32],[-.309,1.599,.507,.214],[-.266,1.923,.716,.255],[-.26,1.793,1.068,.153]],b);
    for(const s of sides){
      for(const t of sides){
        const h=s===t?.548:.24;
        const x=s*.31;
        p.curve('horse-leg-'+s+t,b,[[x,1.128,t*.403,.144],[x,.712+h*.218,t*.512+.154,.119],
          [x*1.423,h,t*.57,.086],[x*1.447,h-.07,t*.568+.124,.121]],gold);
      }
      bead('mount-eye-'+s,ink,[-.267+s*.191,1.926,.813],.044);
      leaf('ear-'+s,b,[-.265+s*.14,2,.66],[-.264+s*.194,2.117,.621],[-.241+s*.241,2.236,.593],.059);
    }
    leaf('tail',b,[0,1.171,-.741],[.657,.992,-1.079],[.928,.456,-1.26],.189);
  }else if(is(kind,'siren ghost specter')){
    p.curve('train',b,[[0,waist+.178,0,.277],[0,1.286,.138,.359],[.178,.831,.03,.223],
      [-.161,.456,-.246,.179],[-.708,.397,-.391,.044]],c);
    for(const s of sides)leaf('fin-'+s,b,[-.617,.451,-.386],[-.877,.523+s*.21,-.411],[-1.147,.641+s*.39,-.527],.157);
  }else clothing(p,waist,k,lean);
  const w=(armor?.414:.333)*k;
  p.curve('coat',b,[[0,waist-.133,0,.276*k,.214*k],[lean*.269,waist+.138,0,.252*k,.194*k],
    [lean*.769,y-.139,0,w,.232*k],[lean,y,0,w,.218*k],[lean,y+.091,0,.143*k,.143*k]],armor?c:b,[1,0,0],12);
  rod('neck',skin,[lean,y+.064],[lean,y+.27,.018],.116*k);
  portrait(p,[lean,y+.494,.037],child?1.115:armor?.946:1,'mage-');
  const hands=gestures[pose].map(([x,h,z])=>[lean+x*(child?.837:1),y+h*(child?.842:1),z]);
  for(const s of sides){
    const side=s>0?1:0,arm=s>0&&pose!=='pray'?'mage-arm-1-':'sleeve-'+s;
    const shoulder=[lean+s*w,y,.018];
    const hand=hands[side];
    const elbow=[(hand[0]+shoulder[0])*.5+s*.146*k,(hand[1]+y)*.5-.184,hand[2]*.374];
    leaf('collar'+s,c,shoulder,[lean*.8+s*w*.584,y-.147,.212*k],[lean*.502,y-.325,.279*k],.077*k,gold);
    if(armor){
      orb('plate-'+s,c,shoulder,[.217*k,.189*k,.241*k]);
      leaf('rim-'+s,b,shoulder,[shoulder[0]+s*.129,y+.167,.176],[shoulder[0]+s*.361,y+.322,.039],.117,gold);
    }
    p.curve(arm+'bicep',b,[[...shoulder,.132*k],[...elbow,.104*k],[...hand,.081*k]],c);
    const cuff=hand.map((v,i)=>v*.733+elbow[i]*.267);
    const wide=is(kind,'witch elder seer monk priest master pilgrim');
    rod(arm+'cuff',c,elbow,cuff,.112*k,(wide?.211:.127)*k);
    orb(arm+'palm',armor?b:skin,hand,[.105*k,.127*k,.109*k]);
    bead(arm+'thumb',armor?c:skin,[hand[0]-s*.068,hand[1]+.023,hand[2]+.072],.057*k);
    if(kind==='doll'||kind==='puppet')bead(arm+'pin',gold,elbow,.132);
  }
  shard('heart',gold,[lean*.69,y-.208,.253*k],.129*k);
  rod('belt',gold,[0,waist+.09],[0,waist+.178],.29*k,.278*k);
  if(kind==='keeper')for(const s of sides)leaf('linen'+s,b,[lean,y+.737,-.139],[lean+s*.447,y+.452,.038],[lean+s*.373,y-.41,.124],.178,gold);
  if(kind==='astrologer')hoop('ecliptic',gold,[0,1.66,-.2],1.139,1.219);
  if(kind==='reader'||kind==='scholar')tile('satchel',bark,[-.328,waist,.136],[.335,.352,.222],-.167);
  if(kind==='jester')repeat(6,(i,a)=>bead('jingle-'+i,gold,[lean+.329*sin(a),y+.074,.321*cos(a)],.074));
  if(kind==='tumbler')orb('ball',c,[0,.331,0],[.418,.259,.406],1);
  if(kind==='druid')for(const s of sides)leaf('vine'+s,mint,[s*.298,.421],[s*.84,.711],[s*.782,1.25],.153);
  focus(p,pose==='pray'?[0,y-.427,.729]:hands[1],pose==='pray'?'reading-':'staff-',child?.719:.831);
}

function procession(p) {
  const {kind,body:b,accent:c,pose}=p;
  const n=kind==='quartet'?4:kind==='trio'?3:2;
  const k=n===4?.646:n===3?.726:.856;
  const {rod,leaf,orb}=frame(p,'',[0,0,0]);
  repeat(n,i=>{
    const s=i%2?1:-1;
    const x=s*(n===4?(i>1?.918:.354):n===3?(i===2?0:.714):.533);
    const y=(n===4?(i<2?2.64:1.677):n===3?(i===2?2.518:1.879):2.339)+s*(pose==='spin'?.186:pose==='raise'?.273:.033);
    const z=n===4?(i>1?.306:-.295):n===3&&i===2?-.391:.038;
    const tint=[b,c,mint,rose][i];
    const id='chorus-'+i;
    const q={...p,head:['crest','tiara','sprout','fin'][i],body:tint,accent:i%2?b:c};
    portrait(q,[x,y,z],k,id);
    p.curve(id+'-cloak',tint,[[x,y-.206,z,.171],[x,y-.494,z,.34*k],
      [x+s*.048,y-.789,z,.223*k],[x+s*.128,y-1.328,z,.482*k]],i%2?b:c);
    for(const t of sides){
      const hand=[x+t*.417*k,y-.726+t*s*.197,z+.261];
      rod(id+'-sleeve'+t,tint,[x+t*.167,y-.452,z],hand,.108,.139);
      orb(id+'-hand'+t,skin,hand,[.082,.099,.083]);
    }
    leaf(id+'-band',gold,[x+.128,y-.391,z+.242],[x,y-.673,z+.25],[x-.151,y-.874,z+.218],.068);
  });
  focus(p,[0,1.302,.808],'glyph-',.929);
}

function beast(p) {
  const {kind,body:b,accent:c,pose}=p;
  const {rod,leaf,orb,bead,shard}=frame(p,'',[0,0,0]);
  const y=pose==='jump'?2.437:pose==='spin'?2.118:2.279;
  const floating=is(kind,'bird dragon serpent wisp');
  const x=pose==='leap'?.249:pose==='toss'?-.227:0;
  const eye=is(kind,'fox cat hare');
  if(floating){
    p.curve('trunk',b,[[x,y-.087,.071,.343],[x-.109,y-.546,.012,.508],
      [.219,y-.925,-.203,.349],[.566,.802,-.313,.21],[.347,.339,.251,.116],[-.604,.464,.331,.023]],c);
    for(const s of sides)repeat(kind==='bird'?6:3,i=>leaf('wing-'+s+'-fan-'+i,b,[s*.142,1.801,-.222],
      [s*.94,2.316-.202*i,-.461],[s*(1.483-.09*i),2.94-.348*i,-.626],kind==='bird'?.186:.259));
  }else if(kind==='spider'){
    orb('abdomen',b,[0,1.444,-.19],[.786,.717,.673],1);
    for(const s of sides)repeat(4,i=>p.curve('leg-'+s+'-'+i,c,[[0,1.281,.207-i*.18,.091],[s*(.681+i*.136),1.526,.614-i*.312,.119],
      [s*(1.012+i*.152),.794,.741-i*.397,.079],[s*(1.076+i*.141),.141,.791-i*.416,.026]],b));
  }else{
    orb('belly',b,[0,1.26,-.156],[.614,.701,.659],1);
    orb('bib',white,[0,1.153,.217],[.437,.442,.332],1);
    for(const s of sides){
      const slim=kind==='stag';
      const arm=[s*.744,1.237+s*.165,.233];
      rod('fore-'+s,b,[s*.269,1.551,.074],arm,.19,.147);
      bead('paw-'+s,c,arm,.169);
      rod('leg-'+s,b,[s*.286,1.119,-.084],[s*.46,.439,.02],.183,slim?.094:.171);
      orb('foot-'+s,c,[s*.479,.424,.155],slim?[.142,.161,.207]:[.263,.244,.361]);
    }
    repeat(kind==='fox'?5:1,i=>leaf('tail-'+i,b,[0,.853,-.409],[.861,.627+.172*i,-.71],
      [1.179-.141*i,1.395+.237*i,-.55],kind==='fox'?.167:.131,white));
  }
  const n=kind==='hound'?3:1;
  repeat(n,i=>{
    const u=x+(i-(n-1)/2)*.691;
    const h=y-(n===3&&i!==1?.307:0);
    const k=n===3?.68:1;
    const a=frame(p,'head-'+i,[u,h,.113],k);
    a.orb('skull',b,[0,0],[.617,.549,.528],1);
    for(const s of sides){
      a.orb('eye-'+s,ink,[s*.216,.019,.466],[.109,.139,.087]);
      a.bead('glint-'+s,sky,[s*.193,.072,.538],.041,true);
      if(is(kind,'cat fox hare dog hound dragon')){
        const tip=kind==='hare'?1.018:kind==='dog'?- .372:.769;
        a.leaf('ear-'+s,b,[s*.279,.271],[s*.486,.447,-.073],[s*.653,tip,-.18],.172);
      }
      if(kind==='bear')a.bead('ear-'+s,c,[s*.467,.416],.215);
      if(kind==='stag'){
        a.rod('antler-'+s,gold,[s*.141,.363],[s*.603,1.021],.083,.031);
        a.rod('tine-'+s,gold,[s*.41,.731],[s*.926,.812],.063,.018);
      }
      if(kind==='toad')a.bead('knob-'+s,c,[s*.361,.341],.254);
      if(eye)repeat(3,j=>a.rod('whisker'+s+j,white,[s*.157,-.154,.514],[s*.704,-.237+j*.079,.551],.012));
    }
    if(kind==='bird')a.rod('bill',gold,[0,-.146,.473],[0,-.249,.852],.161,.024);
    else a.orb('nose',ink,[0,-.155,.514],[.097,.073,.056]);
    if(kind==='lion'||kind==='porcupine')repeat(12,(j,t)=>a.leaf('mane'+j,b,[.258*sin(t),.271*cos(t),-.23],
      [.61*sin(t),.595*cos(t),-.101],[.927*sin(t+.17),.921*cos(t+.17),-.136],kind==='lion'?.22:.11));
    headpiece(p,[u,h+.236,.056],k,'cap-'+i);
  });
  shard('tag',gold,[0,1.476,.51],.212);
  focus(p,[x,1.051,.706],'badge-',.828);
}

function object(p){
  const {kind,body:b,accent:c,pose,prop}=p;
  const {orb,rod,tile,shard,hoop,leaf,bead}=frame(p,'',[0,0,0]);
  const s=pose==='reach'?1:-1;
  const h=pose==='jump'?2.18:pose==='raise'?2.351:1.994;
  if(kind==='gauntlet'||kind==='greave'){
    const glove=kind==='gauntlet';
    p.curve('shell',b,[[0,.481,-.124,.334],[s*.114,1.282,0,.401],[s*.139,1.842,.175,.321],[0,2.275,.286,.462]],c);
    if(glove){
      repeat(4,i=>rod('digit-'+i,c,[(i-1.5)*.211,2.173,.356],[(i-1.5)*.274,2.976-.068*Math.abs(i-1.2),.437],.126,.113));
      rod('thumb',c,[s*.308,1.979,.263],[s*.764,2.431,.613],.176,.129);
    }else{
      orb('heel',c,[0,.591,.36],[.431,.379,.611]);
      tile('sole',ink,[s*.136,.346,.324],[.746,.138,1.119]);
      orb('shin',gold,[s*.091,1.885,.496],[.262,.401,.182]);
    }
    hoop('bracelet',gold,[0,1.087,0],.491,1.459,.088);
    focus(p,[0,1.223,.598],'seal-',.919);
  }else if(kind==='tower'){
    for(const t of sides)rod('column'+t,b,[t*.809,.318],[t*.809,2.823],.138,.144);
    repeat(4,j=>{
      const y=.361+j*.749;
      tile('shelf-'+j,gold,[0,y],[2.015,.112,.688]);
      if(j<3)repeat(7,i=>tile('volume-'+j+'-'+i,[b,c,bark][(i+j)%3],[(i-3)*.18,y+.356],[.147,.559,.38]));
    });
    focus(p,[0,1.622,.491],'seal-',1.299);
  }else if(kind==='curtain'){
    rod('arch',gold,[-1.039,3.091],[1.039,3.091],.074);
    for(const t of sides)repeat(4,i=>p.curve('fold-'+t+'-'+i,b,[[t*(.133+i*.237),3.05,0,.163],[t*(.591+i*.082),1.721,0,.142],
      [t*(.244+i*.239),.519,0,.157]],c));
    focus(p,[0,1.762,.363],'seal-',1.447);
  }else if(kind==='grimoire'||kind==='broom'||kind==='relic'){
    focus(p,[0,kind==='grimoire'?h:1.87,0],'focus-',kind==='grimoire'?2.316:1.308);
    for(const t of sides)leaf('wing-'+t+'-quill',b,[t*.169,h,-.267],[t*.618,h+.624,-.37],[t*1.333,h+.944,-.479],.217,gold);
    shard('seal',c,[0,h+.377,.556],.381,6);
  }else if(kind==='root'){
    repeat(7,(i,a)=>{
      leaf('leaf-'+i,mint,[0,2.214],[.716*sin(a),2.869,.56*cos(a)],[1.048*sin(a),3.146,.937*cos(a)],.239);
      leaf('root-'+i,b,[0,1.347],[.499*sin(a),.788,.421*cos(a)],[.878*sin(a),.266,.736*cos(a)],.164);
    });
    orb('seed',b,[0,1.663],[.619,.746,.656],1);
    portrait(p,[0,1.81,.462],1.174,'seed-');
  }else if(kind==='lamp'||kind==='bell'){
    const lamp=kind==='lamp';
    p.curve('bowl',b,[[0,.658,0,lamp?.39:.849],[0,1.369,0,lamp?.805:.501],[0,1.962,0,.431],[0,2.201,0,.168]],gold);
    hoop('finial',gold,[0,2.409],.261,0,.083);
    if(lamp){
      hoop('handle',gold,[-.699,1.461],.396,0,.073);
      p.curve('spout',b,[[.467,1.26,0,.251],[.949,1.456,0,.154],[1.246,1.946,0,.116]],gold);
      if(p.head==='sprout')repeat(3,i=>leaf('herb-'+i,mint,[1.237,1.899],[.904+i*.227,2.162],[.836+i*.331,2.421],.137));
      else for(const t of sides)shard('spark-'+t,c,[.889+t*.27,2.819+t*.146],.144);
      leaf('smoke',c,[1.206,1.881],[1.191,2.476],[.826,2.964],.157,white);
    }else bead('clapper',gold,[0,.581],.216);
    shard('seal',c,[0,1.489,.733],.32,6);
  }else{
    orb('iris',b,[0,h],[.808,.772,.51],1);
    hoop('outer',gold,[0,h,-.071],.926,0,.068);
    repeat(7,(i,a)=>leaf('ray-'+i,b,[.367*sin(a),h+.454*cos(a),-.326],[.838*sin(a),h+.83*cos(a),-.277],[1.286*sin(a+.214),h+1.315*cos(a+.214),-.277],.168));
    focus(p,[0,h,.563],'crest-',prop==='eye'?1.631:1.276);
  }
}

function build(profile){
  const [,kind,tail,pose,prop,head]=profile.anatomy.split('-');
  const p={...profile,kind,tail,pose,prop,head};
  regalia(p);
  if(is(kind,'quartet trio twins'))procession(p);
  else if(is(kind,'bear bird cat dog dragon fox hare hound lion porcupine serpent spider stag toad wisp'))beast(p);
  else if(is(kind,'bell broom curtain gauntlet greave grimoire idol lamp relic root tower'))object(p);
  else humanoid(p);
}

export const arcanaBuilders=Object.freeze(Object.fromEntries(arcanaGroups.map(([group])=>[group,build])));
