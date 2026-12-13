/* Original procedural signal creatures and wave effects. World Y is up; time is in seconds. */
(() => {
  "use strict";
  const TAU = 2 * Math.PI;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const unit = v => clamp(v, 0, 1);
  const value = (v, fallback) => Number.isFinite(v) ? v : fallback;
  const ease = t => t*t*(3-2*t);
  const peak = t => Math.sin(Math.PI*unit(t));
  const empty = [];
  function tagSeed(id) {
    const str = String(id);
    let h = 2166136261;
    for (let k=0; k<str.length; k++) h = Math.imul(h ^ str.charCodeAt(k),16777619);
    return (h>>>0) / 4294967296;
  }

  // Flat gem facets, ridged fins, tiny signal lamps and spines are one mesh per species.
  function creatureHull(T, kind, color) {
    const p=[], c=[];
    const palettes=[
      ["#543648","#a96931","#e2a756","#ffe8a4","#fff7c9","#8d7784"],
      ["#302847","#66478a","#ad77d7","#efacff","#fff0ff","#6b599f"],
      ["#183c52","#237183","#45b8b3","#a6f4de","#efffda","#447f9d"],
      ["#482b4d","#854268","#d46e8b","#ffafaa","#ffe0c1","#975c86"]
    ];
    const cols=palettes[kind].map(color);
    function tri(a,b,d,ca,cb=ca,cd=ca) {
      p.push(...a,...b,...d);
      for (const col of [cols[ca],cols[cb],cols[cd]]) c.push(col.r,col.g,col.b);
    }
    const profiles=[
      [[-.84,.10,.025,.028],[-.60,.06,.17,.15],[-.32,.07,.29,.29],[.08,.13,.36,.36],[.42,.15,.27,.29],[.66,.14,.14,.18],[.83,.13,.012,.018]],
      [[-.98,.12,.018,.026],[-.69,.05,.16,.22],[-.34,.10,.29,.39],[.04,.11,.36,.40],[.40,.12,.29,.33],[.67,.13,.15,.20],[.87,.12,.020,.021]],
      [[-.76,.04,.025,.03],[-.52,.04,.16,.26],[-.20,.08,.27,.40],[.15,.15,.34,.45],[.45,.19,.24,.38],[.70,.17,.16,.22],[.82,.16,.025,.035]],
      [[-.88,.03,.03,.03],[-.52,.10,.17,.25],[-.20,.10,.31,.35],[.16,.15,.36,.41],[.5,.13,.24,.30],[.72,.12,.12,.14],[.90,.12,.018,.03]]
    ];
    const bands=profiles[kind];
    const sides=10;
    const pos=(b,j)=>[b[0],b[1]+Math.cos(j*TAU/sides)*b[2],Math.sin(j*TAU/sides)*b[3]];
    for (let i=0;i<bands.length-1;i++) for (let j=0;j<sides;j++) {
      const top=Math.cos((j+.5)*TAU/sides);
      const shade=top<-.24?0:top<.33?(j>5?5:1):top>.80?(i%3===1?3:2):2;
      const a=pos(bands[i],j),b=pos(bands[i+1],j),d=pos(bands[i+1],j+1),e=pos(bands[i],j+1);
      tri(a,b,e,shade,shade,shade);tri(b,d,e,shade,shade,shade);
    }
    function fin(a,b,d,lift,top=3) {
      const ridge=[.38*a[0]+.34*b[0]+.28*d[0],.38*a[1]+.34*b[1]+.28*d[1]+lift,.38*a[2]+.34*b[2]+.28*d[2]];
      tri(a,b,ridge,2,top,top);tri(b,d,ridge,top,1,2);tri(d,a,ridge,0,2,2);tri(d,b,a,0,1,1);
    }
    function spike(a,b,r) {
      const axis=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
      const side=new T.Vector3().crossVectors(axis,Math.abs(axis.y)<.93?new T.Vector3(0,1,0):new T.Vector3(1,0,0)).normalize();
      const up=new T.Vector3().crossVectors(axis,side);
      const ring=Array.from({length:5},(_,i)=>{
        const a1=Math.cos(i*TAU/5)*r, b1=Math.sin(i*TAU/5)*r;
        return [a[0]+side.x*a1+up.x*b1,a[1]+side.y*a1+up.y*b1,a[2]+side.z*a1+up.z*b1];
      });
      for(let i=0;i<5;i++)tri(ring[i],b,ring[(i+1)%5],i%2?2:1,4,i%2?1:3);
    }
    function gem(x,y,z,rx,ry,rz) {
      const a=[x+rx,y,z], b=[x,y,z+rz],d=[x-rx,y,z],e=[x,y,z-rz],peak1=[x,y+ry,z],base=[x,y-ry*.55,z];
      tri(a,b,peak1,3,2,4);tri(b,d,peak1,2,1,4);tri(d,e,peak1,1,3,4);tri(e,a,peak1,3,3,4);
      tri(b,a,base,1);tri(d,b,base,0);tri(e,d,base,0);tri(a,e,base,1);
    }
    // A dark brass socket, bright iris and offset pupil keep the silhouettes readable as living scouts.
    function eye(s) {
      const x=.48,y=kind===2?.26:.245,z=[.273,.299,.354,.292][kind];
      function disc(ox,oy,out,rx,ry,col) {
        const at=(ex,ey)=>[x+ox+ex,y+oy+ey,s*(z+out-.30*(ex+ox)-.32*(ey+oy))];
        const centre=at(0,0),N=9;
        for(let q=0;q<N;q++)tri(centre,at(rx*Math.cos(TAU*q/N),ry*Math.sin(TAU*q/N)),
          at(rx*Math.cos(TAU*(q+1)/N),ry*Math.sin(TAU*(q+1)/N)),col,col,col);
      }
      disc(0,0,0,.150,.106,0);disc(.004,.002,.006,.121,.081,4);
      disc(.035,-.005,.013,.050,.065,0);disc(.053,.021,.020,.019,.020,4);
    }
    for(const sign of [-1,1]){
      const pt=(x,y,z)=>[x,y,z*sign];
      if(kind===0){
        fin(pt(.23,.14,.22),pt(-.37,.40,.72),pt(-.51,.03,.18),.105);
        fin(pt(-.48,.09,.08),pt(-.96,.33,.34),pt(-.76,.05,.03),.055,3);
      }else if(kind===1){
        for(let j=0;j<3;j++) {
          const x=.50-j*.36, length=[.74,.98,.70][j];
          fin(pt(x,.16,.22),pt(x-.40,.27+(j%2)*.14,length),pt(x-.42,.07,.17),.13);
        }
        spike(pt(.29,.26,.25),pt(.47,.54,.49),.067);
      }else if(kind===2){
        fin(pt(.50,.14,.25),pt(.18,.13,.79),pt(-.43,.05,.30),.15);
        fin(pt(.08,.19,.30),pt(-.72,.19,.90),pt(-.60,.02,.23),.10);
        fin(pt(-.36,.08,.22),pt(-1.03,.06,.52),pt(-.66,.04,.08),.06);
      }else{
        fin(pt(.61,.14,.17),pt(.32,.48,.65),pt(-.04,.14,.26),.15);
        fin(pt(.11,.15,.24),pt(-.51,.50,.76),pt(-.52,.13,.13),.11);
        spike(pt(.48,.29,.17),pt(.83,.44,.47),.076);
      }
      eye(sign);
    }
    if(kind===0){gem(.05,.49,0,.16,.23,.15);spike([-.18,.32,0],[-.51,.65,0],.055);}
    if(kind===1){for(let i=0;i<3;i++)spike([.23-i*.27,.35-i*.026,0],[.12-i*.3,.71-i*.075,0],.092-i*.012);}
    if(kind===2){gem(.20,.43,0,.28,.12,.18);fin([-.13,.29,-.045],[-.56,.46,0],[-.49,.20,.045],.036);}
    if(kind===3){spike([-.08,.41,0],[-.3,.78,0],.12);gem(.31,.41,0,.12,.077,.13);}
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(p,3));
    g.setAttribute("color",new T.Float32BufferAttribute(c,3));
    return g;
  }

  // Reused dynamic buffer. Only the occupied range is uploaded to the GPU.
  function upload(buf,elements) {
    if(buf.clearUpdateRanges && buf.addUpdateRange){buf.clearUpdateRanges();buf.addUpdateRange(0,elements);}
    else if(buf.updateRange){buf.updateRange.offset=0;buf.updateRange.count=elements;}
    buf.needsUpdate=true;
  }
  function dynamicBatch(T,root,points) {
    const cap=points?3600:8200, stride=points?9:12;
    const data = new Float32Array(cap*(points?1:4)*stride);
    const buf=new T.InterleavedBuffer(data,stride).setUsage(T.DynamicDrawUsage);
    const g=new T.BufferGeometry();
    const attr=(name,size,offset)=>g.setAttribute(name,new T.InterleavedBufferAttribute(buf,size,offset));
    attr("position",3,0);attr("tideColor",4,points?3:8);
    if(points){attr("tideSize",1,7);attr("tideType",1,8);}
    else{
      attr("tideDirection",3,3);attr("tideEdge",2,6);
      const indices=new Uint16Array(cap*6);
      for(let i=0;i<cap;i++){
        const v=i*4,o=i*6;
        indices[o]=v;indices[o+1]=v+1;indices[o+2]=v+2;
        indices[o+3]=v+2;indices[o+4]=v+1;indices[o+5]=v+3;
      }
      g.setIndex(new T.BufferAttribute(indices,1));
    }
    const finish=T.ShaderChunk.colorspace_fragment?"#include <colorspace_fragment>":"#include <encodings_fragment>";
    const vertex=points?
      "attribute vec4 tideColor; attribute float tideSize; attribute float tideType; uniform float viewHeight; varying vec4 tint; varying float shape; void main(){ tint=tideColor; shape=tideType; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_PointSize=clamp(tideSize*projectionMatrix[1][1]*viewHeight/(2.*max(.02,gl_Position.w)),1.0,116.0); }":
      "attribute vec3 tideDirection; attribute vec2 tideEdge; attribute vec4 tideColor; varying vec4 tint; varying float signedEdge; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vec3 dir=mat3(modelViewMatrix)*tideDirection; vec2 normal=vec2(-dir.y,dir.x); normal/=max(.00001,length(normal)); mv.xy+=normal*tideEdge.x; gl_Position=projectionMatrix*mv; tint=tideColor; signedEdge=tideEdge.y; }";
    const fragment=points?
      "varying vec4 tint; varying float shape; void main(){vec2 p=2.*gl_PointCoord-1.; float d=length(p);if(d>=1.)discard;float e=max(0.,1.-d);float mask; if(shape<.5){mask=e*e*.88+pow(e,8.)*.55;}else if(shape<1.5){float ax=exp(-14.*min(abs(p.x),abs(p.y)));mask=e*e*.48+ax*pow(e,.8)*.90;}else{mask=e*e*.22+.83*exp(-12.*abs(d-.52))*(1.-smoothstep(.74,1.,d));}gl_FragColor=vec4(tint.rgb,min(1.,tint.a*mask));\n"+finish+"\n}":
      "varying vec4 tint; varying float signedEdge; void main(){float e=max(0.,1.-abs(signedEdge));float mask=smoothstep(0.,.54,e)*(.44+.56*e);gl_FragColor=vec4(tint.rgb,tint.a*mask);\n"+finish+"\n}";
    const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,
      uniforms:points?{viewHeight:{value:720}}:{},transparent:true,blending:T.AdditiveBlending,
      side:T.DoubleSide,depthWrite:false,depthTest:true,toneMapped:false});
    material.forceSinglePass=true;
    const obj=points?new T.Points(g,material):new T.Mesh(g,material);
    if(points){
      const viewport=new T.Vector4();
      obj.onBeforeRender=renderer=>{
        if(renderer.getCurrentViewport){renderer.getCurrentViewport(viewport);if(viewport.w>0)material.uniforms.viewHeight.value=viewport.w;}
        else material.uniforms.viewHeight.value=renderer.domElement?.height||720;
      };
    }
    obj.name=points?"Tide • sparks and glow":"Tide • wavefronts and ribbons";
    obj.frustumCulled=false;obj.renderOrder=points?19:18;root.add(obj);
    let count=0;
    function spark(x,y,z,size,col,a,type=0) {
      if(count>=cap||size<.005||a<.008)return;
      let j=count++*stride;data[j++]=x;data[j++]=y;data[j++]=z;
      data[j++]=col.r;data[j++]=col.g;data[j++]=col.b;data[j++]=a;data[j++]=size;data[j]=type;
    }
    function stroke(x,y,z,x2,y2,z2,w0,w1,col,a0,a1) {
      if(count>=cap||Math.max(a0,a1)<.008)return;
      const dx=x2-x,dy=y2-y,dz=z2-z;
      if(dx*dx+dy*dy+dz*dz<.0000001)return;
      let j=count++*4*stride;
      for(let k=0;k<4;k++){
        const end=k>=2,side=(k&1)?1:-1;
        data[j++]=end?x2:x;data[j++]=end?y2:y;data[j++]=end?z2:z;
        data[j++]=dx;data[j++]=dy;data[j++]=dz;data[j++]=side*(end?w1:w0);data[j++]=side;
        data[j++]=col.r;data[j++]=col.g;data[j++]=col.b;data[j++]=end?a1:a0;
      }
    }
    return {spark,stroke,reset(){count=0;},flush(){
      obj.visible=count>0;g.setDrawRange(0,count*(points?1:6));
      if(count)upload(buf,count*(points?1:4)*stride);
    },dispose(){g.dispose();material.dispose();}};
  }

  function create(T,scene) {
    const group=new T.Group();
    group.name="Tide • signal creatures and effects";scene.add(group);
    const colors=new Map();
    function color(hex){if(!colors.has(hex))colors.set(hex,new T.Color(hex));return colors.get(hex);}
    const gold=color("#ffbf61"), honey=color("#fff1aa"), purple=color("#ca83ff"), lilac=color("#f2ccff");
    const aqua=color("#5de1db"), foam=color("#c3fff0"), rose=color("#f887a2"), coral=color("#ffbba8");
    const ice=color("#e5f9ff"), alert=color("#ff725e"), copper=color("#faac58");
    const species=[
      {ink:gold,light:honey,shade:copper},{ink:purple,light:lilac,shade:color("#8965d3")},
      {ink:aqua,light:foam,shade:color("#419bbf")},{ink:rose,light:coral,shade:color("#cf6791")}
    ];
    const styles={
      notch:{ink:purple,light:lilac,second:aqua},
      aux:{ink:aqua,light:foam,second:lilac},
      filter:{ink:color("#70b6ff"),light:ice,second:aqua},
      cascade:{ink:aqua,light:honey,second:purple},
      beacon:{ink:gold,light:honey,second:foam}
    };
    const lanes=dynamicBatch(T,group,false), stars=dynamicBatch(T,group,true);
    const bodyMaterial=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
    bodyMaterial.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace("#include <common>",
        "#include <common>\nattribute float tideFade; varying float vTideFade; varying vec3 vTidePos;")
        .replace("#include <begin_vertex>","#include <begin_vertex>\nvTideFade=tideFade;vTidePos=position;");
      shader.fragmentShader=shader.fragmentShader.replace("#include <common>",
        "#include <common>\nvarying float vTideFade; varying vec3 vTidePos;")
        .replace("#include <color_fragment>","#include <color_fragment>\nif(vTideFade<.999){vec3 cell=floor((vTidePos+2.)*18.);float grain=fract(sin(dot(cell,vec3(12.7,73.3,28.13)))*4375.3);float cut=.68*grain+.32*clamp(.47-.4*vTidePos.x,0.,1.);if(cut>vTideFade)discard;diffuseColor.rgb+=vec3(.48,.35,.29)*smoothstep(vTideFade-.09,vTideFade,cut);}");
    };
    bodyMaterial.customProgramCacheKey=()=>"tide-facets-v1";
    const capacity=96;
    const bodies=species.map((s,i)=>{
      const geometry=creatureHull(T,i,color);
      const fade=new T.InstancedBufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage);
      geometry.setAttribute("tideFade",fade);
      const mesh=new T.InstancedMesh(geometry,bodyMaterial,capacity);
      mesh.name=["Tide • pilot lantern","Tide • sawfin","Tide • veil ray","Tide • cinder comb"][i];
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.count=0;group.add(mesh);
      return {geometry,mesh,fade};
    });
    const shardGeo=new T.OctahedronGeometry(1,0),shardMat=new T.MeshBasicMaterial({toneMapped:false});
    const shardCount=1600,shards=new T.InstancedMesh(shardGeo,shardMat,shardCount);
    shards.name="Tide • glass splinters";shards.instanceMatrix.setUsage(T.DynamicDrawUsage);
    // Allocate the optional per-instance colour buffer before combat starts.
    shards.setColorAt(0,ice);shards.instanceColor.setUsage(T.DynamicDrawUsage);
    shards.count=0;shards.frustumCulled=false;group.add(shards);
    const dummy=new T.Object3D();
    const flights=new Map();
    let serial=0,lastTime=null,closed=false,reduced=false,now=0;
    let lastX=0,lastY=0,lastZ=0,lastWidth=0,lastAlpha=0,hasPen=false;
    function lift(){hasPen=false;}
    function pen(x,y,z,w,a,col){
      if(hasPen)lanes.stroke(lastX,lastY,lastZ,x,y,z,lastWidth,w,col,lastAlpha,a);
      lastX=x;lastY=y;lastZ=z;lastWidth=w;lastAlpha=a;hasPen=true;
    }
    function shard(x,y,z,sx,sy,sz,rx,ry,rz,col) {
      if(shards.count>=shardCount||Math.max(sx,sy,sz)<.012)return;
      const i=shards.count++;
      dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,"YXZ");dummy.scale.set(sx,sy,sz);
      dummy.updateMatrix();shards.setMatrixAt(i,dummy.matrix);shards.setColorAt(i,col);
    }
    // Local X is the packet heading, local Z its port axis. The centre always comes from frame.
    let px,py,pz,fx,fz,scale;
    function shellPath(x,y,z,w,a,col){
      pen(px+scale*(fx*x-fz*z),py+scale*y,pz+scale*(fz*x+fx*z),scale*w,a,col);
    }
    function shellSpark(x,y,z,r,col,a,type){
      stars.spark(px+scale*(fx*x-fz*z),py+scale*y,pz+scale*(fz*x+fx*z),r*scale,col,a,type);
    }
    function packet(p,ordinal){
      if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.z))return;
      const index=Math.trunc(value(p.index,ordinal)), id=p.id??index;
      let track=flights.get(id);
      if(!track){track={x:p.x,z:p.z,dx:1,dz:0,seed:tagSeed(id),seen:serial};flights.set(id,track);}
      const dx=p.x-track.x,dz=p.z-track.z,travel=Math.hypot(dx,dz);
      if(travel>.0002 && travel<4){
        const dot=(dx*track.dx+dz*track.dz)/travel;
        const blend=dot<-.75?1:Math.min(1,.46+travel*.8);
        let vx=track.dx*(1-blend)+blend*dx/travel,vz=track.dz*(1-blend)+blend*dz/travel;
        const len=Math.hypot(vx,vz)||1;track.dx=vx/len;track.dz=vz/len;
      }
      track.x=p.x;track.z=p.z;track.seen=serial;
      const death=unit(value(p.death,0)),escape=unit(value(p.escape,0));
      if(death>.997||escape>.999)return;
      const form=p.friend?0:1+(Math.max(0,index-1)%3),s=species[form],gain=clamp(value(p.gain,1),0,2);
      const amp=clamp(Math.abs(value(p.amp,1)),0,3), freq=Math.abs(value(p.frequency,8));
      const strength=.47+.53*Math.sqrt(Math.min(1.4,gain)), fade=(1-ease(death))*(1-.88*ease(escape));
      const stage=unit(value(p.phase,0)),seed=track.seed*TAU;
      const wobble=reduced?seed:now*(2.3+.017*Math.min(70,freq))+seed+stage*1.1;
      scale=clamp(value(p.size,.68),.13,2.2)*strength*(1-.29*death);
      fx=track.dx;fz=track.dz;px=p.x;pz=p.z;py=p.y+(reduced?0:Math.sin(wobble)*.055*scale);
      const body=bodies[form],i=body.mesh.count;
      if(i<capacity){
        const roll=reduced?0:Math.sin(wobble*.83)*.105,tilt=reduced?0:Math.cos(wobble)*.045;
        dummy.position.set(px,py,pz);dummy.rotation.set(roll,-Math.atan2(fz,fx),tilt,"YXZ");
        dummy.scale.set(scale*(1+.18*escape),scale,scale*(1-.12*escape));
        dummy.updateMatrix();body.mesh.setMatrixAt(i,dummy.matrix);body.fade.setX(i,fade);body.mesh.count++;
      }
      const visible=fade*(.62+.38*Math.min(1,gain)),thread=visible*(.55+.27*amp);
      const count=reduced?1:form===0?3:4,n=reduced?8:16;
      // Each species has its own travelling curve: a smooth guiding filament, sharp pulse or flowing veil.
      for(let k=0;k<count;k++){
        const lane=k-(count-1)/2, len=(form===0?2.55:2.0)+(k%2)*.23;
        lift();
        for(let j=0;j<=n;j++){
          const u=j/n,th=u*(form===0?5.6:8.0+.10*Math.min(40,freq))+wobble+k*.59;
          const spread=Math.sin(Math.PI*Math.min(.94,u*.72+.02));
          let wave=Math.sin(th);
          if(form===1||form===3)wave=.65*(2/Math.PI)*Math.asin(wave)+.35*wave;
          const yy=.11+spread*(.22*wave+.050*lane)+u*(form===0?.19:.02);
          const zz=lane*(.09+.14*spread)+spread*Math.cos(th*.80)*.13;
          const al=thread*(1-u)**.86*(k%2?.60:.91);
          shellPath(-.56-len*u,yy,zz,(form===0?.060:.055)*(1-.74*u),al,k%2?s.light:s.ink);
        }
      }
      // The wake is an open waterline arc, so it does not resemble a targeting circle.
      const wakeN=reduced?1:2;
      for(let k=0;k<wakeN;k++){
        const phase=reduced?.36:((now*.36+track.seed+k*.5)%1+1)%1;
        lift();
        const n1=reduced?8:14;
        for(let j=0;j<=n1;j++){
          const u=j/n1,a=.27+u*(Math.PI*2-.54),radius=.54+phase*.70;
          shellPath(-.28-.44*phase+radius*.85*Math.cos(a),-.49-.025*phase,radius*.66*Math.sin(a),.025,(1-phase)*(.11+.34*peak(u))*visible,s.ink);
        }
      }
      const jewelY=form===0?.56:form===2?.43:.38;
      shellSpark(.12,jewelY,0,form===0?1.05:.72,s.ink,.60*visible,0);
      shellSpark(.15,jewelY+.035,0,form===0?.62:.40,s.light,.97*visible,1);
      if(form===0){
        // A small compass rose is visible above the warm diamond in top and oblique views.
        for(let k=0;k<2;k++){lift();for(let j=0;j<9;j++){
          const a=(.12+j/8*.76)*Math.PI+k*Math.PI;
          shellPath(.07+.24*Math.cos(a),.42+.065*Math.sin(a),.29*Math.sin(a),.025,.72*visible,honey);
        }}
      }else{
        for(const sign of [-1,1]){lift();shellPath(.45,.23,sign*.26,.031,.64*visible,s.light);
          if(form===1){shellPath(.07,.34,sign*.63,.031,.83*visible,s.light);shellPath(-.13,.18,sign*.36,.02,.38*visible,s.ink);}
          else{shellPath(.03,.28,sign*.54,.04,.76*visible,s.light);shellPath(-.57,.18,sign*.74,.02,.22*visible,s.ink);}}
      }
      if(!reduced)for(let k=0;k<5;k++){
        const t=((now*.43+track.seed+(k*.211))%1+1)%1;
        shellSpark(-.52-2.26*t,.12+.24*Math.sin(t*6+wobble+k*1.7),.28*Math.cos(t*7+k+seed),.085+(k%2)*.05,s.light,(1-t)*visible*.82,0);
      }
      if(death>.025&&!reduced){
        const amount=form===0?6:9;
        for(let k=0;k<amount;k++){
          const a=seed+k*2.39996,d=(.17+death*(.72+(k%3)*.22))*scale;
          const e=Math.sin(Math.PI*Math.min(1,death*1.2))*(1-death*.78)*scale;
          shard(px+Math.cos(a)*d,py+scale*(.11+.48*Math.sin(death*Math.PI)+death*(k%3)*.12),pz+Math.sin(a)*d,
            e*.070,e*.145,e*.047,a+death*2,a*2,death+k,k%3?s.ink:s.light);
        }
      }
    }

    // Two perpendicular axes span a plane normal to the beam (or parallel to the sea).
    let ux=0,uy=0,uz=1,vx=0,vy=1,vz=0;
    function plane(nx,ny,nz){
      const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
      const h=Math.hypot(nx,nz);
      if(h>.0001){ux=-nz/h;uy=0;uz=nx/h;}else{ux=1;uy=0;uz=0;}
      vx=ny*uz-nz*uy;vy=nz*ux-nx*uz;vz=nx*uy-ny*ux;
    }
    function ellipse(x,y,z,r1,r2,start,span,w,col,alpha,steps=20,lobes=0) {
      if(alpha<.014||r1<.006)return;
      lift();
      for(let k=0;k<=steps;k++){
        const q=k/steps,a=start+span*q, ripple=lobes?1+.105*Math.sin(a*lobes):1;
        const u=ripple*r1*Math.cos(a),v=ripple*r2*Math.sin(a);
        const edge=Math.abs(span)>=TAU-.001?1:.29+.71*peak(q);
        pen(x+ux*u+vx*v,y+uy*u+vy*v,z+uz*u+vz*v,w,alpha*edge,col);
      }
    }
    const pointA=new T.Vector3(), pointB=new T.Vector3();
    let ax,ay,az,dx,dy,dz,arch,sideX,sideZ,styleName,seedShot;
    function atShot(t,offset,point) {
      const liftY=Math.sin(Math.PI*t),curve=styleName==="aux"?.12:styleName==="cascade"?.14:.025;
      const drift=curve*Math.sin(TAU*t+seedShot)*liftY+offset;
      point.set(ax+dx*t+sideX*drift,ay+dy*t+arch*liftY,az+dz*t+sideZ*drift);
      return point;
    }
    function shot(s,ordinal) {
      if(!s||!s.from||!s.to)return;
      const a=s.from,b=s.to;
      if(!(Number.isFinite(a.x)&&Number.isFinite(a.y)&&Number.isFinite(a.z)&&Number.isFinite(b.x)&&Number.isFinite(b.y)&&Number.isFinite(b.z)))return;
      const p=unit(value(s.progress,0)), power=clamp(value(s.power,1),.25,3.2);
      styleName=styles[s.style]?s.style:"filter";
      const style=styles[styleName];seedShot=tagSeed(s.id??ordinal)*TAU;
      const linger=1-ease(unit((p-.87)/.13)),ignite=unit(p/.17),charge=1-unit((p-.17)/.46);
      ax=a.x;ay=a.y;az=a.z;dx=b.x-a.x;dy=b.y-a.y;dz=b.z-a.z;
      const span=Math.hypot(dx,dy,dz),flat=Math.hypot(dx,dz)||1;
      sideX=-dz/flat;sideZ=dx/flat;
      arch=reduced?0:Math.min(.73,span*(styleName==="beacon"?.105:.065));
      plane(dx||(!dy&&!dz?1:0),dy,dz);
      const force=.78+.35*Math.sqrt(power), muzzle=(.16+.26*ignite)*force;
      stars.spark(ax,ay,az,(.45+.88*ignite)*force,style.ink,(.24+.52*ignite)*charge,0);
      stars.spark(ax,ay,az,muzzle,style.light,(.35+.62*ignite)*charge,1);
      ellipse(ax,ay,az,muzzle,muzzle,seedShot,TAU,.027*force,style.light,.70*charge,reduced?12:19);
      if(!reduced&&styleName==="cascade")ellipse(ax,ay,az,muzzle*1.42,muzzle*1.42,-seedShot+6*p,TAU*.71,.025,style.second,charge*.80,16);
      if(p<.15||span<.03)return;
      const transit=unit((p-.15)/.76),tip=reduced?transit:1-(1-transit)**1.28;
      const tail=Math.max(0,tip-(styleName==="beacon"?.51:styleName==="cascade"?.50:.35));
      const bands=!reduced&&styleName==="cascade"?3:!reduced&&(styleName==="aux"||styleName==="notch")?2:1;
      const steps=reduced?6:14,active=linger*Math.min(1,(p-.15)/.065);
      // Outer envelope + narrower core can be read over both dark rock and sunlit water.
      lift();
      for(let j=0;j<=steps;j++){
        const u=j/steps,q=tail+(tip-tail)*u;
        atShot(q,0,pointA);
        pen(pointA.x,pointA.y,pointA.z,(.059+.067*u)*force,active*u*.53,style.ink);
      }
      for(let k=0;k<bands;k++){
        lift();
        for(let j=0;j<=steps;j++){
          const u=j/steps,q=tail+(tip-tail)*u;
          const twist=(k-(bands-1)/2)*Math.sin(u*Math.PI)*Math.sin(u*TAU+seedShot+8*p)*.19*force;
          atShot(q,twist,pointA);
          pen(pointA.x,pointA.y,pointA.z,(.017+.029*u)*force,active*(.065+.91*u),k===1?style.second:style.light);
        }
      }
      atShot(tip,0,pointA);atShot(Math.max(0,tip-.02),0,pointB);
      const tx=pointA.x,ty=pointA.y,tz=pointA.z;
      plane(tx-pointB.x,ty-pointB.y,tz-pointB.z);
      const ring=(.12+.12*peak(transit))*force;
      if(styleName==="filter"||styleName==="aux"||styleName==="cascade"){
        ellipse(tx,ty,tz,ring*1.12,ring,seedShot,TAU,.037*force,style.light,.90*active,reduced?12:19);
        if(!reduced){
          atShot(Math.max(0,tip-.075),0,pointB);
          ellipse(pointB.x,pointB.y,pointB.z,ring*1.48,ring*1.48,-seedShot,TAU,.030,styleName==="cascade"?style.second:style.ink,.78*active,18);
        }
      }else if(styleName==="notch"){
        for(let j=0;j<2;j++)ellipse(tx,ty,tz,ring*1.38,ring*1.38,seedShot+7*p+j*Math.PI,Math.PI*.77,.047, j?style.light:style.ink,active,reduced?6:10);
      }
      stars.spark(tx,ty,tz,(styleName==="beacon"?.85:.70)*force,style.ink,.88*active,0);
      stars.spark(tx,ty,tz,.38*force,style.light,active,styleName==="beacon"?1:0);
    }

    function impact(s,ordinal) {
      if(!s||!Number.isFinite(s.x)||!Number.isFinite(s.y)||!Number.isFinite(s.z))return;
      const x=s.x,y=s.y,z=s.z,p=unit(value(s.progress,0)),force=.78+.26*Math.sqrt(clamp(value(s.power,1),.2,4));
      if(p>=.999)return;
      const kind=s.kind||"cancel",seed=tagSeed(s.id??ordinal)*TAU;
      const deliver=kind==="deliver",leak=kind==="leak",quiet=kind==="attenuate",link=kind==="synergy";
      const ink=deliver?gold:leak?alert:quiet?aqua:link?gold:purple;
      const second=deliver?honey:leak?rose:quiet?foam:link?aqua:foam;
      const fading=(1-p)**.85, shine=(1-ease(p))*force,expanse=1-(1-p)**2;
      const r=(reduced?.57:deliver?1.14-.87*expanse:quiet?.24+.49*expanse:.17+1.06*expanse)*force;
      const cy=y+(deliver&&!reduced?.69*expanse:0);
      stars.spark(x,cy,z,(quiet?.91:1.77)*force,ink,shine*.73,0);
      stars.spark(x,cy,z,(quiet?.39:.81)*force,deliver?honey:ice,shine*.88,deliver||link?1:0);
      plane(0,1,0);
      ellipse(x,cy-(deliver?.12:.06)*force,z,r,r*(leak?.78:1),seed,TAU,.045*force,ink,fading*.89,reduced?15:29,leak?6:0);
      if(!reduced){
        const r2=deliver?r*1.16:r*.77;
        ellipse(x,y+(deliver?.13:.06)*force,z,r2,r2,-seed+p*2,TAU*(link?.86:.76),.032*force,second,.85*fading,20,kind==="cancel"?3:0);
      }
      if(reduced)return;
      if(deliver || link){
        // Energy received by the lighthouse climbs into its lantern. A linked hit has a second colour.
        for(let k=0;k<(link?3:2);k++){
          lift();
          for(let j=0;j<=14;j++){
            const u=j/14,a=seed+k*TAU/(link?3:2)+u*TAU*(link?1:1.22)+p*2;
            const radius=r*(1-u)*.88;
            pen(x+Math.cos(a)*radius,cy+u*(link?.70:1.0)*force,z+Math.sin(a)*radius,.036*force*(1-u*.62),fading*(.32+.65*peak(u)),k&1?second:ink);
          }
        }
        stars.spark(x,cy+(link?.70:1.0)*force,z,.48*force,second,fading*.75,1);
      }else if(!quiet){
        // Split the collapsing wave into separated crescents; leave a readable hole at the centre.
        plane(Math.sin(seed)*.18,.62,1);
        for(let j=0;j<3;j++)ellipse(x,y+.12*force,z,r*.80,r*.80,seed+j*TAU/3+p,TAU*.21,.044*force,j&1?second:ink,fading*.81,9);
      }
      const bits=deliver?10:link?17:quiet?5:leak?12:15;
      for(let k=0;k<bits;k++){
        const a=seed+k*2.39996,e=.27+.73*((k*.617)%1);
        const d=force*(deliver?(1-p)*(.32+e*.84):quiet?.13+expanse*(.25+.42*e):.14+expanse*(.55+1.06*e));
        const angle=deliver?a+p*1.3:a;
        const gx=x+Math.cos(angle)*d,gz=z+Math.sin(angle)*d;
        const gy=y+force*(deliver?.14+e*.45+p*(.66+.45*e):.04+Math.sin(.91*Math.PI*p)*(.12+.88*e)-(leak?p*.27:0));
        const col=k%3?ink:second;
        stars.spark(gx,gy,gz,(.11+.12*e)*force,col,fading*(.52+.42*e),k%4===0?1:0);
        if(k%2===0&&!deliver){
          const sz=force*(.35+.65*e)*fading;
          shard(gx,gy,gz,sz*.05,sz*.16,sz*.045,a+4*p,seed+2*p+k*.9,p*3+k,col);
        }
      }
    }
    function resetCounts(){
      lanes.reset();stars.reset();shards.count=0;
      for(const b of bodies)b.mesh.count=0;
    }
    function commit(){
      lanes.flush();stars.flush();
      for(const b of bodies){
        b.mesh.visible=b.mesh.count>0;
        if(b.mesh.count){upload(b.mesh.instanceMatrix,16*b.mesh.count);upload(b.fade,b.mesh.count);}
      }
      shards.visible=shards.count>0;
      if(shards.count){upload(shards.instanceMatrix,16*shards.count);upload(shards.instanceColor,3*shards.count);}
    }
    function clear(){
      if(closed)return;
      resetCounts();commit();flights.clear();lastTime=null;serial=0;group.visible=false;
    }
    function update(time,frame={}){
      if(closed)return;
      now=value(time,0);
      if(lastTime!==null && now<lastTime-.0001)flights.clear();
      lastTime=now;serial++;reduced=!!frame.reduced;
      const packets=frame.packets||empty,shots=frame.shots||empty,impacts=frame.impacts||empty;
      resetCounts();group.visible=!!(packets.length||shots.length||impacts.length);
      // Place combat actions first so even a crowd cannot exhaust their stroke budget.
      for(let i=0;i<shots.length;i++)shot(shots[i],i);
      for(let i=0;i<impacts.length;i++)impact(impacts[i],i);
      for(let i=0;i<packets.length;i++)packet(packets[i],i);
      for(const [id,t] of flights)if(t.seen!==serial)flights.delete(id);
      commit();
    }
    function dispose(){
      if(closed)return;
      clear();closed=true;scene.remove(group);
      for(const b of bodies){b.mesh.dispose?.();b.geometry.dispose();}
      bodyMaterial.dispose();shards.dispose?.();shardGeo.dispose();shardMat.dispose();lanes.dispose();stars.dispose();group.clear?.();
    }
    clear();return {update,clear,dispose};
  }
  window.TideFX={create};
})();
