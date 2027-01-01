// Both shores use metre coordinates. The wood follows the direction of
// the old pier. The garden slabs turn ninety degrees at the bridge.
export const quayPaving=`
  vec3 quayStone(vec2 p,vec2 repeatSize,vec2 aa,vec3 stone){
    vec2 block=p*repeatSize;
    block.x+=.5*mod(floor(block.y),2.);
    vec2 edge=min(fract(block),1.-fract(block))/repeatSize;
    vec2 joint=smoothstep(vec2(.003)-aa,vec2(.006)+aa,edge);
    float grain=texture2D(streetNoise,(floor(block)+.5)/256.,-6.).r;
    return stone*(.728+.495*grain)*(.68+.32*joint.x*joint.y);
  }

  // Pale flamed stone at the end of the east suspension bridge. Two
  // twelve-part circles are laid out around the fountain and the ring.
  vec3 clockFloor(vec2 p){
    vec2 aa=fwidth(p)*.54+.0004;
    float edge=max(aa.x,aa.y);
    if(p.x< -12.15&&abs(p.y-7.79)<5.11){
      vec2 planks=p*vec2(.73,5.1);
      planks.x+=.5*mod(floor(planks.y),2.);
      vec2 grain=min(fract(planks),1.-fract(planks));
      vec2 joint=smoothstep(vec2(.016)-aa*3.,vec2(.023)+aa*3.,grain);
      vec2 fibre=texture2D(streetNoise,p*vec2(.076,2.636)).gb;
      float hue=texture2D(streetNoise,(floor(planks)+.5)/256.,-6.).r;
      float gloss=.414+.459*fibre.x+.287*fibre.y+.212*hue;
      vec3 oak=mix(vec3(.217,.074,.036),vec3(.439,.192,.081),hue);
      return oak*gloss*(.63+.37*joint.x*joint.y);
    }
    vec3 pearl=vec3(.281,.277,.274);
    vec3 slate=vec3(.092,.132,.178);
    vec3 cord=vec3(.047,.182,.264);
    vec3 bronze=vec3(.623,.364,.103);
    vec3 grit=texture2D(streetNoise,p*2.39).rgb;
    vec3 tile=quayStone(p,vec2(1.263,1.917),aa,pearl);
    vec2 cuts=abs(fract(p*vec2(.191,.192)+.5)-.5);
    tile*=1.-.098*max(band(cuts.x,.003,aa.x*.19),band(cuts.y,.003,aa.y*.19));
    float walk=abs(p.x-7.);
    float extent=max(abs(p.x)-10.317,abs(p.y-2.37)-11.579);
    float border=min(max(walk-1.727,p.y+6.83),extent);
    vec3 curb=quayStone(p.yx,vec2(1.48,2.852),aa.yx,vec3(.189,.232,.262));
    tile=mix(tile,curb,smoothstep(-edge,edge,border));
    tile=mix(tile,cord,band(border,.14,edge));
    tile=mix(tile,bronze,band(abs(border)-.151,.025,edge));
    // Narrow drain segments along the canal and shore edges.
    float gully=band(border-.556,.097,edge);
    float grating=band(fract((p.x+p.y)*13.17)-.5,.242,min(.406,edge*13.));
    tile=mix(tile,vec3(.111,.126,.133)*(1.-.73*grating),gully);
    // Ribbed tactile guidance from the suspension span to the arcade.
    float rib=abs(p.x-8.038);
    float stripe=band(rib,.149,aa.x)*step(p.y,-6.11);
    float thread=band(fract(rib*13.01),.31,aa.x*8.);
    tile=mix(tile,vec3(.757,.434,.071)*(.737+.39*thread),stripe);
    float r=length(p);
    float a=atan(p.y,p.x)/6.2831853;
    float rosette=abs(fract(a*12.+.5)-.5);
    // Joint positions follow the cut of each wedge and meet the seams
    // between adjacent coping stones of the basin.
    float wedge=abs(fract(a*48.+.5)-.5);
    float relief=band(wedge,.021,edge*1.52);
    float trim=band(r-4.298,.287,edge)+band(r-5.028,.137,edge);
    tile=mix(tile,slate*(.91+.21*grit.b-.42*relief),trim*.94);
    float rule=band(r-4.614,.025,edge)+band(r-4.21,.017,edge)+band(r-5.22,.025,edge);
    float marker=band(rosette,.038,edge*.49)*band(r-4.253,.203,edge);
    tile=mix(tile,bronze,min(1.,rule+marker));
    float rim=1.-smoothstep(3.664,5.074,r);
    tile*=1.-.54*rim*rim;
    vec2 spot=p-vec2(0.,9.);
    float ring=length(spot);
    if(ring<3.981){
      float sector=atan(spot.y,spot.x)/6.2831853;
      float slot=abs(fract(sector*12.+.5)-.5);
      float notch=abs(fract(sector*36.+.5)-.5);
      float inlay=band(ring-3.047,.491,edge);
      float iris=band(ring-3.117,.337,edge)*band(slot,.228,edge*.71);
      tile=mix(tile,cord,inlay*.846);
      tile=mix(tile,spot.y>0.?vec3(.057,.348,.448):vec3(.489,.097,.097),iris);
      float wire=band(abs(ring-3.047)-.466,.023,edge)+band(ring-3.688,.018,edge);
      wire+=band(notch,.048,edge*1.76)*band(ring-3.412,.071,edge);
      tile=mix(tile,bronze,min(1.,wire));
      float line=band(abs(spot.x)-1.482,.023,aa.x)*band(spot.y,.518,aa.y);
      line+=band(abs(spot.y)-.518,.023,aa.y)*band(spot.x,1.482,aa.x);
      line+=band((abs(spot.x)+abs(spot.y))-.483,.022,edge);
      tile=mix(tile,slate,min(1.,line)*.679);
      float emitter=length(vec2(abs(spot.x)-2.761,spot.y));
      tile=mix(tile,slate,1.-smoothstep(.195-edge,.207+edge,emitter));
      tile=mix(tile,bronze,band(emitter-.164,.024,edge));
      tile+=vec3(.068,.476,.668)*(1.-smoothstep(.061-edge,.089+edge,emitter));
    }
    float flecks=texture2D(streetNoise,p*vec2(.427,.531)).r;
    return tile*(.611+.426*dot(grit,vec3(.36,.31,.33))+.36*flecks);
  }

  vec3 canalFloor(vec2 p,bool east){
    // Two galleries from the city, five connecting decks, six single
    // approaches and the long public path at the foot of the aqueduct.
    bool north=p.y< -88.813;
    bool spur=p.y< -74.02&&!north;
    bool link=p.y< -53.7&&!spur&&!north;
    float stop=p.x<35.5?17.:(p.x<74.?54.:94.);
    vec2 path=north?vec2(p.x,p.y+91.):link?vec2(p.x,p.y+60.):vec2(p.y,p.x-stop);
    vec2 aa=fwidth(path)*.51+.00027;
    float kerb=north?1.716:spur?1.987:2.678;
    float u=abs(path.y);
    vec3 surface=quayStone(path,vec2(1.538,2.978),aa,vec3(.246,.293,.321));
    vec3 granite=quayStone(path,vec2(2.98,2.26),aa,vec3(.101,.139,.174));
    float edge=u-kerb;
    float inset=abs(edge+.45);
    surface=mix(surface,granite,smoothstep(-.491-aa.y,-.491+aa.y,edge));
    float joint=band(fract(path.x*.333)-.5,.008,aa.x*.333);
    surface*=1.-.38*joint;
    vec3 trim=east?vec3(.036,.246,.222):vec3(.435,.148,.094);
    if(north)trim=vec3(.028,.22,.232);
    float lane=band(inset,.076,aa.y);
    float gap=band(fract(4.66*path.x)-.5,.16,min(.41,aa.x*5.));
    surface=mix(surface,trim,lane);
    surface=mix(surface,vec3(.437,.352,.227),band(inset-.073,.018,aa.y));
    surface=mix(surface,vec3(.064,.102,.136)*(.45+.66*gap),band(edge,.119,aa.y));
    vec2 marks=vec2(fract(path.x*3.13)-.5,edge+.216);
    float studs=band(length(marks*vec2(.321,1.)),.021,max(aa.x,aa.y));
    surface=mix(surface,vec3(.472,.497,.496),studs);
    return surface*(.85+.36*texture2D(streetNoise,p*.076).b);
  }

  // The slabs and inserts are laid out in metres on both suspension
  // bridges. Keep the wide expansion joints at the ends of the decks.
  vec3 bridgeFloor(vec2 p,bool east){
    vec3 inlay=east?vec3(.039,.162,.148):vec3(.24,.047,.049);
    vec3 gold=vec3(.552,.352,.151);
    vec2 aa=fwidth(p)*.54+.0004;
    float edge=max(aa.x,aa.y);
    float centre=abs(p.x-60.);
    bool plaza=centre<10.002;
    float road=abs(p.y-11.);
    vec2 q=plaza?p.yx:p;
    vec3 slate=quayStone(q,vec2(1.03,1.92),plaza?aa.yx:aa,vec3(.237,.276,.305));
    vec3 pale=quayStone(p,vec2(1.18,1.17),aa,vec3(.356,.363,.369));
    float lane=road-1.719;
    if(plaza){
      lane=min(lane,min(centre-1.827,max(abs(p.x-54.)-1.7,p.y-11.)));
      lane=min(lane,max(abs(p.y-29.85)-1.51,p.x-60.));
      lane=min(lane,length(p-vec2(60.,30.))-5.57);
    }
    vec3 surface=mix(pale,slate,smoothstep(-edge,edge,lane));
    surface=mix(surface,inlay,band(lane,.129,edge));
    surface=mix(surface,gold,band(abs(lane)-.134,.024,edge));
    if(!plaza){
      float span=abs(p.x-(p.x<60.?34.32:86.1));
      float seam=abs(span-(p.x<60.?15.435:15.849));
      float drain=band(road-2.67,.147,aa.y);
      float slot=band(fract(p.x*11.)-.5,.282,min(.42,aa.x*11.));
      float joint=band(seam,.113,aa.x);
      float thread=band(fract(road*9.)-.5,.184,min(.41,aa.y*9.));
      surface=mix(surface,vec3(.114,.129,.143),max(drain,joint));
      surface*=1.-.73*max(drain*slot,joint*thread);
      // Stagger the two streams of foot traffic on opposite sides.
      float direction=sign(p.y-11.);
      float arrow=abs(fract((p.x+.66*abs(road-.852)*direction)*.137)-.5);
      float cap=band(road-.852,.198,aa.y);
      surface=mix(surface,vec3(.758,.751,.71),cap*band(arrow,.006,edge*.137));
    }
    float grit=dot(texture2D(streetNoise,p*2.83).rgb,vec3(.26,.32,.42));
    return surface*(.725+.55*grit);
  }
  // Continue the exhibition onto the ground. The press leaves brass
  // teeth in the terracotta. Opposite, six colours meet under the rose.
  vec3 hallFloor(vec2 p,bool garden){
    vec2 aa=fwidth(p)*.54+.0004;
    float edge=max(aa.x,aa.y);
    vec3 chips=texture2D(streetNoise,p*2.7).rgb;
    vec3 trim=garden?vec3(.093,.469,.388):vec3(.604,.301,.116);
    vec3 slate=vec3(.047,.079,.094);
    float r=length(p);
    float a=atan(p.y,p.x)/6.2831853;
    float brass=band(r-1.715,.041,edge)+band(r-3.203,.05,edge);
    float joints=band(r-3.396,.061,edge);
    vec3 tile;
    if(garden){
      // Glass terrazzo around the six-point mosaic.
      vec2 uv=vec2(abs(p.x)*1.73-p.y,p.y*2.);
      tile=quayStone(uv,vec2(.913),aa*2.1,vec3(.217,.374,.343));
      float spokes=abs(fract(a*6.)-.5);
      float petal=abs(r-2.37)-.66+spokes*1.52;
      vec3 jewel=.242+.165*cos(vec3(0.,-2.094,2.094)+floor(a*6.)*1.047);
      tile=mix(tile,slate,.746*band(r-2.465,.792,edge));
      tile=mix(tile,jewel,1.-smoothstep(-edge,edge,petal));
      brass+=band(petal,.033,edge);
      joints+=band(petal+.116,.025,edge);
    }else{
      tile=quayStone(p,vec2(1.31,1.96),aa,vec3(.207,.086,.057));
      float teeth=abs(fract(a*24.)-.5);
      float rim=max(r-2.839-.291*(1.-smoothstep(.22,.255,teeth)),2.51-r);
      float spoke=max(abs(fract(a*8.)-.5)-.056,r-2.583);
      tile=mix(tile,slate,.74*band(r-2.463,.727,edge));
      brass+=1.-smoothstep(-edge,edge,min(rim,spoke));
      joints+=band(length(vec2(teeth*.591,r-2.682)),.049,edge);
    }
    float stripe=abs(min(abs(p.x)-2.91,r-3.674));
    tile=mix(tile,slate,band(stripe,.144,edge));
    brass+=band(stripe,.018,edge)+band(stripe-.129,.013,edge);
    tile=mix(tile,trim,min(brass,1.));
    tile=mix(tile,slate,min(joints,1.));
    return tile*(.71+.61*dot(chips,vec3(.39,.27,.34)));
  }
  vec3 quayFloor(vec2 p,bool garden){
    vec2 aa=fwidth(p)*.54+.0004;
    float width=garden?2.16:2.86;
    float aisle=abs(p.x)-width;
    float apron=max(abs(p.x)-3.36,-12.91-p.y);
    float branch=max(p.x,abs(p.y-11.)-2.85);
    float water=max(-p.x,abs(p.y-2.)-1.91);
    float path=min(min(aisle,branch),min(apron,water));
    float edge=max(aa.x,aa.y);
    vec3 chips=texture2D(streetNoise,p*2.7).rgb;
    float sand=dot(chips,vec3(.39,.27,.34));
    vec3 surface;
    if(garden){
      vec3 stone=quayStone(p,vec2(1.48,2.1),aa,vec3(.32,.357,.333));
      vec3 lane=quayStone(p,vec2(.92,1.31),aa,vec3(.433,.416,.372));
      surface=mix(lane,stone,smoothstep(-edge,edge,path));
      float line=band(path-.083,.147,edge);
      float brass=band(path-.17,.016,edge)+band(path+.10,.012,edge);
      surface=mix(surface,vec3(.034,.091,.092),line);
      surface+=vec3(.249,.219,.119)*brass;
      // The glass rosette continues across the outer paving.
      vec2 v=p-vec2(3.21,2.);
      float radius=length(v);
      if(radius<6.56){
        float petals=abs(cos(6.*atan(v.y,v.x)));
        float bloom=band(radius-3.-petals*.7,.067,edge);
        bloom+=band(radius-4.1,.13,edge)+band(radius-4.43,.017,edge);
        bloom+=band(radius-1.45-petals,.083,edge);
        surface=mix(surface,vec3(.052,.182,.163),.81*bloom);
      }
    }else{
      // Stagger the short ends to keep the fixings aligned. The grain
      // follows the full board and wraps even on an oblique camera.
      vec2 uv=p*vec2(.31,5.63);
      uv.x+=floor(uv.y)*.376;
      vec2 f=fract(uv),join=min(f,1.-f);
      vec2 edgeUv=aa*vec2(.31,5.63);
      vec2 joint=smoothstep(vec2(.001,.013)-edgeUv,vec2(.002,.021)+edgeUv,join);
      float plank=texture2D(streetNoise,(floor(uv)+.5)/256.,-6.).g;
      float dust=texture2D(streetNoise,p*vec2(.25,7.44)).r;
      float knot=length((f-vec2(.58,.47))*vec2(22.,1.4));
      float vein=sin(23.*f.y+9.*dust+6.*exp(-knot));
      float tint=.43+.53*dust+.36*plank+.063*vein*max(0.,1.-edgeUv.y*5.);
      tint*=.48+.52*joint.x*joint.y;
      float nail=length((join-vec2(.022,.196))*vec2(18.,1.));
      tint*=.64+.36*smoothstep(.011,.046+aa.x+aa.y,nail);
      surface=vec3(.313,.209,.154)*tint;
      vec3 lane=quayStone(p,vec2(1.24,2.18),aa,vec3(.275,.303,.324));
      surface=mix(lane,surface,smoothstep(-edge,edge,path));
      // Recessed cable ducts between the boards and the granite.
      float line=band(path-.038,.12,edge);
      surface=mix(surface,vec3(.041,.045,.052),line);
      float rivets=band(fract((p.x+p.y)*6.21)-.5,.22,min(.19,edge*6.21));
      surface=mix(surface,vec3(.455,.308,.187),band(path-.045,.086,edge)*(.54+.45*rivets));
    }
    // Silkscreened boundary of the two sanctioned courts and sideline
    // dashes. The dais, name plates and duel markers sit above the paint.
    vec2 court=abs(p-vec2(10.,p.y<2.?-7.:11.));
    float rim=max(court.x-4.08,court.y-3.85);
    if(rim<.74){
      vec3 color=garden?vec3(.031,.158,.147):vec3(.22,.038,.046);
      float tick=band(fract(dot(court,vec2(1.4)))-.5,.172,min(.38,edge*1.4));
      float corner=smoothstep(2.55,3.55,min(court.x,court.y));
      float paintLine=band(rim,.055,edge)+band(rim-.29,.014+.08*corner,edge);
      surface=mix(surface,color,.464*band(rim-.1,.327,edge));
      surface=mix(surface,vec3(.674,.675,.613),min(1.,paintLine+band(rim+.16,.028,edge)*tick));
    }
    float tactile=band(abs(p.x)-1.36,.135,aa.x)*smoothstep(8.7,9.,-p.y);
    vec2 stud=abs(fract(p*16.)-.5);
    float pips=band(length(stud),.275,min(.26,edge*16.));
    surface=mix(surface,vec3(.679,.415,.088)*(.76+.47*pips),tactile);
    return surface*(.736+.528*sand);
  }`;
