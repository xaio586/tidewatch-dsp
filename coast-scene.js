/* Harbor board for Tidewatch. The simulator owns time, damage, and outcomes. */
(() => {
  "use strict";
  const TAU=Math.PI*2, PI=Math.PI, sin=Math.sin, cos=Math.cos;
  const cap=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v)), mix=(a,b,u)=>a+(b-a)*u;
  const sm=u=>(u=cap(u),u*u*(3-2*u)), vec=(x=0,y=0,z=0)=>({x,y,z});
  const blend=(a,b,u)=>vec(mix(a.x,b.x,u),mix(a.y,b.y,u),mix(a.z,b.z,u));
  const add=(a,x,y,z)=>vec(a.x+x,a.y+y,a.z+z);
  const finite=(n,d=0)=>Number.isFinite(n)?n:d;
  function hash(key){let n=2166136261; for(const ch of String(key))n=Math.imul(n^ch.charCodeAt(0),16777619);return (n>>>0)/4294967296}
  const field=[-4.6,-2.3,0,2.3,4.6].map(x=>vec(x,.04,3.45));
  const bench=[-4.5,-2.7,-.9,.9,2.7,4.5].map(x=>vec(x,-.01,6.22));
  const slots={field,bench}, size={field:1.13,bench:.67};
  const color={clock:"#ffcb68",lens:"#96e5f1",prism:"#b2a0f4",guard:"#83e0b0",notch:"#e3a5ee",fir:"#a3db79",pole:"#ffac8e",fft:"#6fdde5",codec:"#f2c17a"};
  const spec={
    mote:["#efc576","#ffe8a9","#a68153",.88], drift:["#54b8ba","#f7b777","#565d99",.91],
    twins:["#ad81c7","#f6c56e","#79558e",1.00],burst:["#5297b3","#f3cf94","#365777",.97],
    mirror:["#c8a6d2","#f2e3c1","#8e8dad",1.0],noise:["#a5d6dc","#f1e5b8","#6098aa",.98],
    reef:["#967fb2","#9edcd0","#586888",1.02],boss:["#465a85","#e1c391","#887c93",1.30]
  };
  const laneZ=[-2.35,-.85,.72];
  function foePos(f,t){
    const p=cap(finite(f.p)), l=Math.round(finite(f.lane));
    const z=laneZ[((l%3)+3)%3], end=sm((p-.79)/.21),seed=hash(f.id)*TAU;
    return vec(mix(-7.7,6.18,p),.56+.085*sin(t*2.2+seed)+.06*sin(p*PI),mix(z,-.58,end)+.12*sin(p*TAU*1.3+seed)*(1-end));
  }
  function viewMath(){
    let yaw=.075,pitch=.54,w=1,h=1,s=1,mx=0,my=0;
    let right,up,eye;
    const raw=(p,v)=>p.x*v.x+p.y*v.y+p.z*v.z;
    const anchors=[...field.map(p=>add(p,0,1.95,0)),...bench.map(p=>add(p,0,-.23,.55)),
      vec(-8,.0,-2.5),vec(-7.6,1.8,-2.5),vec(6.45,3.96,-.4),vec(-6.2,.2,5.05),vec(6.3,.2,5.05)];
    function update(width,height){
      w=Math.max(1,width);h=Math.max(1,height);
      right=vec(cos(yaw),0,-sin(yaw));up=vec(-sin(yaw)*sin(pitch),cos(pitch),-cos(yaw)*sin(pitch));eye=vec(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch));
      const x=anchors.map(p=>raw(p,right)),y=anchors.map(p=>raw(p,up)),xl=Math.min(...x),xh=Math.max(...x),yl=Math.min(...y),yh=Math.max(...y);
      mx=(xl+xh)/2;my=(yl+yh)/2+.08;s=Math.min(w/(xh-xl+1.05),h/(yh-yl+.67));
    }
    function project(p){return {x:w/2+s*(raw(p,right)-mx),y:h/2-s*(raw(p,up)-my),depth:raw(p,eye)}}
    return {update,project,turn(dx,dy=0){yaw=(yaw+finite(dx))%TAU;pitch=cap(pitch+finite(dy),.26,1.08);update(w,h)},
      reset(){yaw=.075;pitch=.54;update(w,h)}, get s(){return s},get w(){return w},get h(){return h},get eye(){return eye},
      camera(cam){cam.left=-w/(2*s);cam.right=-cam.left;cam.top=h/(2*s);cam.bottom=-cam.top;
        const cx=right.x*mx+up.x*my,cy=right.y*mx+up.y*my,cz=right.z*mx+up.z*my;
        cam.position.set(cx+eye.x*35,cy+eye.y*35,cz+eye.z*35);cam.up.set(0,1,0);cam.lookAt(cx,cy,cz);cam.updateProjectionMatrix();cam.updateMatrixWorld()}};
  }
  /* Bake static colored components into one vertex-colored mesh per moving joint. */
  function builder(T){
    const parts=new Map(),base=new Map(),white=new T.Color(),obj=new T.Object3D(),nmat=new T.Matrix3(),v=new T.Vector3();
    const shapes={ball:()=>new T.SphereGeometry(1,14,9),dome:()=>new T.SphereGeometry(1,18,7,0,TAU,0,PI/2),box:()=>new T.BoxGeometry(1,1,1), gem:()=>new T.OctahedronGeometry(1),
      cone:()=>new T.ConeGeometry(1,1,8),cyl:()=>new T.CylinderGeometry(1,1,1,12), ring:()=>new T.TorusGeometry(1,.14,6,24)};
    function unit(kind){if(!base.has(kind)){const g=shapes[kind]();const flat=g.index?g.toNonIndexed():g;if(flat!==g)g.dispose();base.set(kind,flat)}return base.get(kind)}
    function write(part,kind,col,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){
      if(!parts.has(part))parts.set(part,{p:[],n:[],c:[]});const dst=parts.get(part),geom=unit(kind);
      obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);obj.scale.set(sx,sy,sz);obj.updateMatrix();nmat.getNormalMatrix(obj.matrix);white.set(col);
      const pp=geom.attributes.position,nn=geom.attributes.normal;
      for(let i=0;i<pp.count;i++){v.fromBufferAttribute(pp,i).applyMatrix4(obj.matrix);dst.p.push(v.x,v.y,v.z);
        v.fromBufferAttribute(nn,i).applyMatrix3(nmat).normalize();dst.n.push(v.x,v.y,v.z);dst.c.push(white.r,white.g,white.b)}
    }
    function rod(part,col,a,b,r){
      const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),len=d.length();if(!len)return;
      const eu=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));
      write(part,"cyl",col,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,eu.x,eu.y,eu.z);
    }
    function tri(part,col,a,b,c){
      if(!parts.has(part))parts.set(part,{p:[],n:[],c:[]});const dst=parts.get(part);white.set(col);
      const n=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).cross(new T.Vector3(c[0]-a[0],c[1]-a[1],c[2]-a[2])).normalize();
      for(const [points,sign] of [[[a,b,c],1],[[a,c,b],-1]])for(const pt of points){dst.p.push(...pt);dst.n.push(n.x*sign,n.y*sign,n.z*sign);dst.c.push(white.r,white.g,white.b)}
    }
    function finish(){
      const out={};for(const [k,data] of parts){const g=new T.BufferGeometry();for(const [attr,arr] of [["position",data.p],["normal",data.n],["color",data.c]])g.setAttribute(attr,new T.Float32BufferAttribute(arr,3));g.computeBoundingSphere();out[k]=g}
      base.forEach(g=>g.dispose());return out;
    }
    return {write,rod,tri,finish};
  }
  function creature(T,id){
    const b=builder(T),[c,h,d]=spec[id];
    const p=(kind,col,x,y,z,a,e,f,rx=0,ry=0,rz=0,j="core")=>b.write(j,kind,col,x,y,z,a,e,f,rx,ry,rz);
    const ball=(col,x,y,z,a,e,f,j="core")=>p("ball",col,x,y,z,a,e,f,0,0,0,j);
    function chain(j,col,pts,r){for(let i=1;i<pts.length;i++)b.rod(j,col,pts[i-1],pts[i],r)}
    const eye=(x,y,z,s=1,j="core")=>{
      ball("#273747",x,y,z,.073*s,.086*s,.047*s,j);
      ball("#ffeed0",x+.019*s,y+.025*s,z+Math.sign(z)*.040*s,.024*s,.026*s,.016*s,j);
    };
    if(id==="mote"){
      p("dome",h,0,-.005,0,.42,.37,.36);
      ball(c,0,-.005,0,.395,.084,.335);ball("#fff1b7",0,.075,0,.20,.17,.17);
      for(let i=0;i<14;i++){
        const a=i*TAU/14,x=cos(a),z=sin(a);
        ball(i%4===0?"#afcbb9":"#edbb75",x*.38,-.03,z*.324,.069,.065,.070);
        if(i%2===0){const ribs=[];for(let m=1;m<=5;m++){const ang=(m/5)*PI*.49;ribs.push([.425*x*sin(ang),.365*cos(ang)-.003,.365*z*sin(ang)])}chain("core",i%4===0?"#a6c5b6":"#e1bb83",ribs,.013)}
      }
      for(let i=0;i<6;i++){const a=i*TAU/6,j=i%2?"finL":"finR",x=cos(a)*.25,z=sin(a)*.22,points=[];
        for(let k=0;k<=7;k++){const u=k/7;points.push([x-.13*u+.075*sin(u*TAU*1.1+a)*u,-.035-u*(.52+.11*(i%2)),z+.057*sin(u*TAU+a)*u])}
        chain(j,i%2?"#d9af72":"#acc7ac",points,.019);ball(h,...points[6],.025,.031,.025,j)}
    }else if(id==="drift"){
      ball(d,.05,0,0,.46,.127,.20);
      for(const k of [-1,1]){const j=k<0?"finL":"finR";
        const stations=[
          [[.39,.05,.06],[-.06,.15,.07],[-.43,-.03,.07]],
          [[.28,.065,.31],[-.09,.11,.31],[-.41,-.02,.31]],
          [[.12,.045,.57],[-.12,.080,.57],[-.30,.015,.57]],
          [[-.085,.12,.79],[-.11,.12,.77],[-.14,.11,.77]]
        ].map(s=>s.map(([x,y,z])=>[x,y,z*k]));
        for(let i=0;i<3;i++)for(let l=0;l<2;l++){
          const a=stations[i][l],bb=stations[i][l+1],cc=stations[i+1][l+1],dd=stations[i+1][l];
          const col=i===2?h:(l===0?(k<0?"#83c8c2":"#9283bc"):(k<0?c:"#be92ab"));
          b.tri(j,col,a,bb,cc);b.tri(j,col,a,cc,dd);
        }
        chain(j,"#efd6ac",stations.map(s=>s[0]),.015);
        chain("core",d,[[.26,.04,.11*k],[.42,.12,.16*k],[.48,.19,.14*k]],.035);eye(.26,.11,.115*k,.73);
      }
      chain("tail",d,[[-.31,.01,0],[-.57,-.01,0],[-.77,.02,.055],[-.93,.07,.08],[-1.00,.10,.033]],.027);
    }else if(id==="twins"){
      for(const dir of [-1,1]){
        const j=dir===1?"finL":"finR",x=-dir*.25,z=dir*.08,coat=dir===1?c:h,trim=dir===1?"#dbc0e1":"#ffe4a8",edge=dir===1?d:"#be894e";
        p("ball",coat,x,-.01,z,.13,.205,.103,0,0,-dir*.24,j);
        ball(coat,x+.017*dir,.15,z,.080,.13,.080,j);
        p("ball",coat,x+.03*dir,.265,z,.132,.115,.10,0,0,-dir*.30,j);
        chain(j,coat,[[x+.085*dir,.26,z],[x+.164*dir,.222,z],[x+.215*dir,.185,z]],.038);
        ball(edge,x+.213*dir,.18,z,.043,.033,.04,j);eye(x+.074*dir,.292,z+.080,.55,j);
        ball("#f7deac",x+.06*dir,-.04,z+.057,.066,.125,.051,j);
        for(let i=0;i<3;i++){p("cone",i%2?trim:coat,x+dir*(-.077+i*.047),.375+(i%2)*.039,z,.026,.15,.029,0,0,dir*(.28-i*.22),j)}
        for(let i=0;i<4;i++){ball(trim,x-dir*(.09-.016*i),.17-i*.095,z+.034,.039,.042,.035,j)}
        p("gem",trim,x-.14*dir,.021,z,.096,.075,.035,0,0,.32*dir,j);
        const curl=[[x,-.162,z],[x-.045*dir,-.244,z],[x-.055*dir,-.315,z],[x-.02*dir,-.393,z]];
        for(let i=0;i<=12;i++){const q=i/12,a=-PI*.81+q*TAU*1.06,r=.125*(1-q*.82);curl.push([x+.066*dir+dir*r*cos(a),-.345+r*sin(a),z])}
        chain(j,coat,curl,.028);ball(trim,...curl.at(-1),.038,.038,.031,j);
      }
    }else if(id==="burst"){
      ball(d,.02,.015,0,.53,.117,.13);ball(c,.069,.020,0,.46,.114,.14);
      ball("#c6dbd9",.12,-.035,0,.37,.073,.136);for(const k of [-1,1]){
        eye(.384,.039,.087*k,.78);const j=k<0?"finL":"finR";
        const a=[.14,.025,k*.08],bb=[-.46,.22,k*.56],cc=[-.39,.092,k*.29],dd=[-.22,-.005,k*.09];
        b.tri(j,"#efcf95",a,bb,cc);b.tri(j,"#e7c388",a,cc,dd);
        chain(j,"#bd9669",[a,bb,cc,dd],.014);
        for(let i=1;i<=3;i++){const u=i/4;chain(j,"#f6ddac",[a,[mix(bb[0],cc[0],u),mix(bb[1],cc[1],u),mix(bb[2],cc[2],u)]],.008)}
        p("gem","#d8bb8c",-.51,k*.076,0,.21,.051,.044,0,0,-k*.52,"tail");
        const x=k<0?-.53:-.65,y=k<0?.17:-.12,z=k*.21;
        ball("#aac8ca",x,y,z,.17,.042,.045,j);p("gem",h,x-.08,y+.05,z+.065*k,.095,.013,.095,0,k*.33,0,j);
      }
    }else if(id==="mirror"){
      for(const k of [-1,1]){const j=k<0?"finL":"finR",rings=[];
        for(let s=0;s<=3;s++){const u=s/3,pts=[];
          for(let i=0;i<=16;i++){const a=-1.16+i*2.32/16,rr=.515+.038*cos(i*PI/2);
            pts.push([k*(.028+u*rr*cos(a)),.012+u*(.073+rr*sin(a)),.035+.135*sin(PI*u)+.016*cos(i*PI)*u])}rings.push(pts)}
        for(let s=0;s<3;s++)for(let i=0;i<16;i++){const a=rings[s][i],bb=rings[s+1][i],cc=rings[s+1][i+1],dd=rings[s][i+1];
          const col=s===0?"#edd7b3":s===1?["#dcd8c8","#c4cbd9","#e7d7cb","#c8c2d4"][i%4]:["#c4a8d0","#d6b9d6","#c6c6d8","#e1cad1"][i%4];
          b.tri(j,col,a,bb,cc);if(s)b.tri(j,col,a,cc,dd)}
        chain(j,"#bd935e",rings[3],.015);
        for(let i=0;i<=16;i+=2)chain(j,"#e9ce9d",rings.map(r=>r[i]),.009);
      }
      ball("#c5a06f",0,.025,.082,.144,.15,.13);ball("#f4e5c8",0,.036,.137,.113,.122,.102);
      ball("#fffae5",-.026,.083,.215,.037,.034,.024);
    }else if(id==="noise"){
      const bubbles=[[-.115,.09,.00,.31],[.20,-.076,.14,.205],[.26,.238,-.061,.145],[-.39,-.08,.09,.112],[-.048,-.26,-.08,.135],[.43,.05,.055,.074],[.08,.43,.05,.083],[-.29,.28,-.11,.065]];
      bubbles.forEach(([x,y,z,r],i)=>{
        const joint=i<3?"core":i%2?"finL":"finR";ball(c,x,y,z,r,r,r,"glass");
        for(const side of [-1,1]){ball("#f2f1d8",x-.24*r,y+.49*r,z+.77*r*side,.25*r,.125*r,.09*r,joint);
          const rim=[];for(let a=0;a<=9;a++){const ang=-2.35+a*.39;rim.push([x+cos(ang)*r*.89,y+sin(ang)*r*.89,z+side*.43*r])}chain(joint,"#94bfc1",rim,Math.max(.008,r*.032))}
        if(i<3)for(let n=0;n<4;n++){const a=n*2.40+i;ball(n%2?h:"#baa77e",x+cos(a)*r*.56,y+sin(a)*r*.45,z+r*.36,r*.094,r*.10,r*.09,joint)}
      });
    }else if(id==="reef"){
      p("box",d,0,-.11,0,.79,.24,.53);
      for(const k of [-1,1])for(const side of [-1,1]){const j=side<0?"finL":"finR";
        p("box",k>0?"#797ba0":"#a48aba",k*.30,-.245,side*.25,.17,.29,.17,side*.16,0,-k*.17,j);
        p("box","#b3b6bc",k*.32,-.35,side*.265,.175,.083,.18,side*.13,0,0,j)}
      const high=[.19,.35,.47,.34,.17],purples=["#987bad","#b19ac3","#a387bb"],teals=["#89c4b7","#79b2af","#a6cfc0"];
      for(let i=0;i<5;i++)for(let m=-1;m<=1;m++){
        const x=(i-2)*.165,z=m*.18,y=high[i]-.085*Math.abs(m);
        p("box",m>0?teals[i%3]:purples[(i+m+4)%3],x,y/2-.005,z,.163,y,.178);
        p("box",m>0?"#b6d9cb":"#c6b1d4",x,y-.012,z,.147,.024,.165);
      }
      p("box","#5e6f82",.42,-.07,0,.16,.21,.33);for(const k of [-1,1]){
        ball("#d7b178",.492,-.027,k*.127,.053,.051,.032);ball("#4c4b59",.515,-.021,k*.144,.027,.032,.023)}
      for(let i=0;i<3;i++)p("gem",h,-.28+i*.047,.29+(i%2)*.04,-.18,.024,.067,.025);
    }else{
      ball(c,.023,0,0,.72,.328,.373);ball("#d5c9ab",.16,-.124,0,.54,.195,.34);
      for(const k of [-1,1]){
        const j=k<0?"finL":"finR";p("gem",c,.035,-.15,k*.36,.34,.075,.33,k*.24,-k*.36,-.08,j);
        p("gem","#8c82a3",-.025,-.18,k*.52,.20,.048,.22,k*.21,-k*.36,0,j);
        for(let i=0;i<3;i++){const xx=.24+i*.071;chain("core","#9d947e",[[xx-.15,-.24,.17*k],[xx-.035,-.20,.27*k],[xx+.06,-.11,.27*k]],.010)}
        eye(.444,.040,k*.264,1.08);for(const x of [-.18,.075]){
          ball("#a78760",x,-.018,k*.345,.086,.087,.037);ball("#efc67e",x,-.016,k*.372,.061,.062,.026)}
      }
      ball("#c8ac89",-.195,.268,0,.37,.369,.295);
      for(const k of [-1,1]){
        const spiral=[];for(let i=0;i<=31;i++){const u=i/31,a=-.30+u*TAU*1.63,r=.29*(1-u*.955);
          spiral.push([-.19+cos(a)*r,.27+sin(a)*r,k*(.187+.116*(1-r/.30))])}
        chain("core","#937959",spiral,.024);
        for(let i=0;i<9;i++){const a=.18+i*TAU/9;chain("core","#e8cfaa",[
          [-.19+.35*cos(a),.268+.347*sin(a),k*.055],[-.19+.322*cos(a+.04),.268+.318*sin(a+.04),k*.13],[-.19+.284*cos(a+.08),.268+.275*sin(a+.08),k*.19]],.021)}
      }
      chain("tail",c,[[-.55,.021,0],[-.72,.105,0],[-.85,.275,0],[-.90,.35,0]],.084);
      for(const k of [-1,1])p("gem",c,-.93,.36,k*.14,.15,.072,.255,k*.25,-k*.33,0,"tail");
    }
    return b.finish();
  }
  function benchGeometry(T){
    const b=builder(T),q=(type,c,x,y,z,sx,sy,sz,rx=0)=>b.write("dock",type,c,x,y,z,sx,sy,sz,rx);
    q("box","#6b6b61",0,-.30,6.22,11.9,.35,1.43);
    for(let i=0;i<37;i++)q("box",["#ad8464","#bd9572","#b98c67","#c59b74"][i%4],(i-18)*.32,-.15,6.22,.303,.16,1.40);
    for(const z of [5.54,6.88]){q("box","#765e50",0,-.16,z,12.05,.2,.11);q("box","#d9b078",0,-.051,z,12,.035,.055)}
    for(const x of [-5.75,-3.1,0,3.1,5.75])for(const z of [5.65,6.8]){q("cyl","#6b655b",x,-.53,z,.11,.9,.11);q("cyl","#c5a57b",x,-.05,z,.125,.065,.125)}
    for(const pt of bench){q("cyl","#596c6a",pt.x,-.062,pt.z,.44,.065,.44);q("ring","#dfbe80",pt.x,-.018,pt.z,.41,.41,.35,PI/2)}
    for(const x of [-5.73,5.73]){q("cyl","#647a7a",x,.12,5.69,.085,.35,.085);q("ball","#e8d187",x,.34,5.69,.115,.14,.115)}
    return b.finish().dock;
  }
  function starMesh(T){
    const sh=new T.Shape();for(let i=0;i<10;i++){const a=PI/2+i*PI/5,r=i%2?.43:1;if(i)sh.lineTo(cos(a)*r,sin(a)*r);else sh.moveTo(cos(a),sin(a))}sh.closePath();
    const g=new T.ExtrudeGeometry(sh,{depth:.14,bevelEnabled:true,bevelThickness:.06,bevelSize:.04,bevelSegments:1,steps:1});g.translate(0,0,-.07);return g;
  }
  function world3(T,canvas,view){
    let renderer;try{renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"low-power"})}catch(e){throw e}
    const scene=new T.Scene(),cam=new T.OrthographicCamera(-8,8,4,-4,.1,100);
    scene.background=new T.Color("#cee5df");scene.fog=new T.Fog("#c7dcd3",41,75);
    scene.add(new T.HemisphereLight(0xfff3df,0xa7c3c8,1.55));const sun=new T.DirectionalLight(0xffe6c5,1.85);sun.position.set(-5,9,6);scene.add(sun);
    const rim=new T.DirectionalLight(0xc0e6ee,.80);rim.position.set(4,5,-8);scene.add(rim);
    let harbor;try{harbor=window.TideHarbor.create(T,scene)}catch(e){renderer.dispose();throw e}
    const harborNode=scene.getObjectByName("Tidewatch Harbor"), ownG=new Set(),ownM=new Set(),baseInstances=[];
    renderer.outputColorSpace=T.SRGBColorSpace;
    const matte=new T.MeshStandardMaterial({vertexColors:true,roughness:.71,metalness:.11});ownM.add(matte);
    const glass=new T.MeshStandardMaterial({vertexColors:true,roughness:.21,metalness:.05,transparent:true,opacity:.46,depthWrite:false});ownM.add(glass);
    const dockG=benchGeometry(T);ownG.add(dockG);scene.add(new T.Mesh(dockG,matte));
    const tool=new T.Object3D(),mParent=new T.Object3D(),joint=new T.Object3D(),up=new T.Vector3(0,1,0),v3=new T.Vector3(),tint=new T.Color(),tcol=new T.Color(),copyMatrix=new T.Matrix4();
    const effectMat=new T.MeshBasicMaterial({color:0xffffff, toneMapped:false});ownM.add(effectMat);
    function pool(geometry,material,cap0=16){
      ownG.add(geometry);let mesh,count=0,lim=0;
      function grow(n){
        const m=new T.InstancedMesh(geometry,material,n);m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.setColorAt(0,new T.Color("white"));
        if(mesh){for(let i=0;i<count;i++){mesh.getMatrixAt(i,copyMatrix);m.setMatrixAt(i,copyMatrix);mesh.getColorAt(i,tcol);m.setColorAt(i,tcol)}scene.remove(mesh);mesh.dispose()}
        mesh=m;lim=n;scene.add(m);
      }
      grow(cap0);
      const out={begin(){count=0},put(matrix,col){if(count>=lim)grow(lim*2);mesh.setMatrixAt(count,matrix);mesh.setColorAt(count,typeof col==="object"?col:tint.set(col));count++},
        end(){mesh.count=count;mesh.visible=!!count;if(count){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}},drop(){scene.remove(mesh);mesh.dispose()}};
      baseInstances.push(out);return out;
    }
    const foePool=new Map(), buckets={
      seg:pool(new T.CylinderGeometry(1,1,1,6,1),effectMat,96), dot:pool(new T.SphereGeometry(1,9,6),effectMat,40),
      ring:pool(new T.TorusGeometry(1,.055,5,32),effectMat,40),gem:pool(new T.OctahedronGeometry(1),effectMat,72),
      block:pool(new T.BoxGeometry(1,1,1),effectMat,64),star:pool(starMesh(T),effectMat,12)
    };
    function place(kind,p,x,y,z,col,rot=0,bill=false){
      tool.position.set(p.x,p.y,p.z);tool.rotation.set(0,0,0);
      if(bill)tool.quaternion.copy(cam.quaternion);if(rot)tool.rotateZ(rot);
      tool.scale.set(x,y,z);tool.updateMatrix();buckets[kind].put(tool.matrix,col);
    }
    const ink={
      line(a,b,r,c){v3.set(b.x-a.x,b.y-a.y,b.z-a.z);const len=v3.length();if(len<.001)return;
        tool.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);tool.quaternion.setFromUnitVectors(up,v3.normalize());tool.scale.set(r,len,r);tool.updateMatrix();buckets.seg.put(tool.matrix,c)},
      dot(p,r,c){place("dot",p,r,r,r,c)},gem(p,r,c,spin=0){place("gem",p,r*.65,r*1.5,r*.65,c,spin,true)},
      cube(p,r,c,spin=0){place("block",p,r,r,r,c,spin,true)},star(p,r,c,spin=0){place("star",p,r,r,r,c,spin,true)},
      ring(p,r,c,floor=false){tool.position.set(p.x,p.y,p.z);if(floor)tool.rotation.set(PI/2,0,0);else tool.quaternion.copy(cam.quaternion);
        tool.scale.setScalar(r);tool.updateMatrix();buckets.ring.put(tool.matrix,c)}
    };
    function foe(f,p,t,hit,death){
      const id=spec[f.kind]?f.kind:"mote";if(!foePool.has(id)){const set={};for(const [j,g] of Object.entries(creature(T,id)))set[j]=pool(g,j==="glass"?glass:matte);foePool.set(id,set)}
      const group=foePool.get(id),phase=t*(id==="boss"?2.0:3.4)+hash(f.id)*TAU,sc=spec[id][3]*(1-.72*sm(death)),arr=sm((f.p-.92)/.08);
      const recoil=hit*.15, shrink=1-.32*arr; mParent.position.set(p.x-recoil,p.y+.13*sin(PI*death),p.z);
      mParent.rotation.set(.06*cos(phase),-.115*sin(phase),.06*sin(phase)+hit*.095);mParent.scale.setScalar(sc*shrink*(1-.22*death));mParent.updateMatrix();
      for(const [j,bucket] of Object.entries(group)){const sign=j==="finL"?-1:1,jt=j==="tail";
        joint.position.set(jt?-death*.39:0,j!=="core"?death*.25:0,j.startsWith("fin")?sign*death*.53:0);
        joint.rotation.set(j.startsWith("fin")?sign*sin(phase)*.14+sign*death*.62:0,jt?sin(phase)*.23+death*.42:0,jt?.035*sin(phase):0);joint.scale.setScalar(1);joint.updateMatrix();
        const m=joint.matrixWorld.multiplyMatrices(mParent.matrix,joint.matrix);const shade=1-hit*.23;
        tint.setRGB(1,1-(1-shade)*.25,shade);bucket.put(m,tint)}
    }
    function disposeGeometryTree(node){
      if(!node)return;node.traverse(mesh=>{if(mesh.geometry)ownG.add(mesh.geometry);if(mesh.material)(Array.isArray(mesh.material)?mesh.material:[mesh.material]).forEach(m=>ownM.add(m))});
    }
    return {ink,foe,scene,cam,renderer,
      actor(id,star){const model=window.TideCrew.create(T,id,star);scene.add(model.root);return model},
      remove(model){scene.remove(model.root)},nozzle(m){m.root.updateWorldMatrix(true,true);m.nozzle.getWorldPosition(v3);return vec(v3.x,v3.y,v3.z)},
      resize(dpr){renderer.setPixelRatio(dpr);renderer.setSize(view.w,view.h,false);view.camera(cam)},
      camera(){view.camera(cam)},begin(){baseInstances.forEach(p=>p.begin())},
      finish(t,surge,delivery){baseInstances.forEach(p=>p.end());harbor.update(t,{surge,delivery});renderer.render(scene,cam)},
      info(){return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}},
      dispose(){baseInstances.forEach(p=>p.drop());disposeGeometryTree(harborNode);ownG.forEach(g=>g.dispose());ownM.forEach(m=>m.dispose());renderer.dispose()}
    };
  }
  /* All spells are drawn from the same world-space construction in WebGL and Canvas. */
  function cast(ink,role,a,b,age,layer){
    if(age<0||age>1.13)return;
    const c=color[role]||"#b8eee4",bright="#fff1bd",q=cap((age-.12)/.40), fade=cap(1-(age-.54)/.45);
    const path=(u,up=0,side=0)=>{const p=blend(a,b,u);p.y+=sin(PI*u)*.25+up;p.z+=side;return p};
    const travel=age<.70, lead=path(q), width=.052*(layer>1?1.25:1);
    if(age<.22){const v=sm(age/.22);ink.ring(a,.07+.20*v,c);ink.dot(a,.07+.06*v,bright)}
    if(age>=.095&&travel){
      const start=Math.max(0,q-.39),fadeW=cap(1-(age-.50)/.20,.08,1);
      function strand(fn,col,r,n=6){let prev=fn(start);for(let i=1;i<=n;i++){const cur=fn(mix(start,q,i/n));ink.line(prev,cur,r*fadeW,col);prev=cur}}
      if(role==="clock"){
        for(let i=0;i<9;i++){const u=(i+1)/10;if(u>=start-.07&&u<=q+.01){ink.line(path(u,-.11),path(u,.14),width*.59,c);ink.dot(path(u),.054,bright)}}
        ink.ring(lead,.19*fadeW+.03,c);ink.line(lead,add(lead,.05,.13,0),width*.58,bright);
      }else if(role==="lens"){
        for(const k of [-1,0,1])strand(u=>path(u,k*.19*(1-u),k*.35*(1-u)),k?c:bright,width*(k?.51:.73));
        ink.ring(lead,.14*fadeW+.02,bright);
      }else if(role==="prism"){
        ["#ffac91","#ffe19a","#92e8e9"].forEach((h,i)=>strand(u=>path(u,(i-1)*.23*sin(PI*u),(.18-i*.15)*sin(PI*u)),h,width*.79));ink.gem(lead,.15*fadeW,bright,q*PI);
      }else if(role==="guard"){
        strand(u=>path(u),c,width*.68);const ring=[];for(let i=0;i<6;i++)ring.push(add(lead,.26*cos(TAU*i/6),.26*sin(TAU*i/6),0));
        for(let i=0;i<6;i++)ink.line(ring[i],ring[(i+1)%6],width*.64,c);ink.dot(lead,.073,bright);
      }else if(role==="notch"){
        for(const k of [-1,1])strand(u=>path(u,.18*k*sin(u*TAU*2.5),.17*k*cos(u*TAU*2.5)),k===1?c:"#8fdeda",width*.70,12);
        ink.ring(lead,.125*fadeW+.015,bright);
      }else if(role==="fir"){
        strand(u=>path(u),c,width*.62);for(let k=0;k<5;k++){const u=q-.063*k;if(u<0)continue;const amp=.06+.13*(1-Math.abs(2-k)/2);
          ink.line(path(u,-amp),path(u,amp),width*.60,"#d5ed9f");ink.dot(path(u,amp),width*1.12,bright)}
      }else if(role==="pole"){
        strand(u=>path(u,.23*(1-u)*sin(u*TAU*3),.28*(1-u)*cos(u*TAU*3)),c,width*.72,12);
        ink.ring(lead,.17*fadeW+.02,c);ink.gem(lead,.08,bright);
      }else if(role==="fft"){
        for(const k of [-1,1])strand(u=>path(u,k*.23*sin(u*TAU*2),k*.16*sin(u*TAU)),k<0?c:bright,width*.72,12);
        for(const u of [.25,.5,.75,1])if(u>start&&u<=q+.015)ink.gem(path(u),.078,c);
      }else{
        for(let i=0;i<9;i++){const u=(i+.5)/9;if(u<start||u>q+.025)continue;ink.cube(path(u,(i%3-1)*.075),.115,i%2?c:bright,q*.7)}
        ink.cube(lead,.145*fadeW+.024,c,q*PI);
      }
    }
    const hit=(age-.49)/.54;if(hit>=0&&hit<=1){ink.ring(b,.11+.43*hit,c);if(hit<.68)ink.gem(b,.12*(1-hit)+.02,bright,hit*PI);
      const n=layer>1?7:4;for(let i=0;i<n;i++){const theta=i*TAU/n+hash(role)*TAU,r=.19+.40*hit;
        ink.dot(add(b,cos(theta)*r,sin(theta)*r*.75+.09*hit,sin(theta+1)*r*.35),.046*fade+.015,c)}}
  }
  function promotion(ink,p,age,rank,scale){
    const u=cap(age/1.35),c=rank>=3?"#ffce69":"#99efda",cream="#fff1c0";
    if(age<0||age>1.35)return;const r=scale;
    if(u<.58){const v=u/.58;for(const k of [-1,1]){const x=k*(.73-.62*sm(v))*r;
      const y=(.36+1.1*v)*r;ink.gem(add(p,x,y,.03),(.07+.045*sin(PI*v))*r,c,k*v*PI);ink.dot(add(p,x+k*.07*r,y-.10*r,0),.05*r,cream)}}
    if(u>.18&&u<.84){const v=(u-.18)/.66;ink.ring(add(p,0,.08+.37*v*r,0),(.32+.68*v)*r,c,true)}
    if(u>.40){const v=(u-.4)/.6, k0=rank>=3?3:2;
      for(let i=0;i<k0;i++){const x=(i-(k0-1)/2)*.34*r,y=(1.48+.32*sin(v*PI)+.19*(i===(k0-1)/2))*r;
        const sz=.18*r*(.35+.65*cap(v*5))*(1-.78*sm((v-.72)/.28));ink.star(add(p,x,y+.21*v*r,0),sz,i===1?cream:c,.08*sin(v*TAU+i))}
      if(v<.78)for(let i=0;i<8;i++){const a=i*TAU/8,radius=(.34+.44*v)*r;ink.gem(add(p,radius*cos(a),(1.03+.69*v+.26*sin(a))*r,radius*sin(a)),(.046-.026*v)*r,cream,a+v)}}
  }
  function breakup(ink,f,p,d){
    if(d<=0||d>=1)return;const k=spec[f.kind]||spec.mote,scale=k[3],seed=hash(f.id)*TAU;
    ink.ring(add(p,0,-.27,0),(.22+.68*d)*scale,k[1],true);
    const count=f.kind==="boss"?12:7;for(let n=0;n<count;n++){const a=n*TAU/count+seed,dist=(.23+.67*d)*scale,y=(.08+sin(PI*d)*(.33+.17*cos(a*3))-.23*d)*scale;
      ink.gem(add(p,cos(a)*dist,y,sin(a)*dist*.66),(.086*(1-d)+.018)*scale,n%3?k[0]:k[1],a+d*PI)}
  }
  function paperBoard(canvas,view){
    const ctx=canvas.getContext("2d",{alpha:false});if(!ctx)throw Error("Canvas unavailable");
    const project=p=>view.project(p),unit=()=>view.s,line2=(a,b,col,w=1)=>{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()};
    function poly(pts,c,outline=null,w=1){ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();ctx.fillStyle=c;ctx.fill();if(outline){ctx.strokeStyle=outline;ctx.lineWidth=w;ctx.stroke()}}
    function oval(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,Math.max(.001,rx),Math.max(.001,ry),0,0,TAU);ctx.fill()}
    function pworld(vertices,col){poly(vertices.map(v=>{const p=project(v);return [p.x,p.y]}),col)}
    function screenLine(a,b,r,c){line2(project(a),project(b),c,Math.max(.7,2*unit()*r))}
    function floorCircle(p,r,c,w=.025){const s=[];for(let i=0;i<=24;i++){const t=i*TAU/24;s.push(project(add(p,cos(t)*r,0,sin(t)*r)))}for(let i=1;i<s.length;i++)line2(s[i-1],s[i],c,Math.max(.8,w*unit()))}
    const ink={line:screenLine,dot(p,r,c){const a=project(p);oval(a.x,a.y,r*unit(),r*unit(),c)},
      ring(p,r,c,floor){if(floor){floorCircle(p,r,c,.033);return}const a=project(p);ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=Math.max(1,unit()*.027);ctx.arc(a.x,a.y,r*unit(),0,TAU);ctx.stroke()},
      gem(p,r,c,spin=0){const a=project(p),s=unit()*r;ctx.save();ctx.translate(a.x,a.y);ctx.rotate(spin);poly([[0,-1.55*s],[.70*s,0],[0,1.55*s],[-.70*s,0]],c);ctx.restore()},
      star(p,r,c,spin=0){const a=project(p),arr=[];for(let i=0;i<10;i++){const rad=r*unit()*(i%2?.43:1),theta=i*PI/5-PI/2+spin;arr.push([a.x+rad*cos(theta),a.y+rad*sin(theta)])}poly(arr,c)},
      cube(p,r,c,spin=0){const a=project(p),s=r*unit();ctx.save();ctx.translate(a.x,a.y);ctx.rotate(spin);ctx.fillStyle=c;ctx.fillRect(-s*.5,-s*.5,s,s);ctx.restore()}};
    function dock(z,w,top,span){
      pworld([vec(-w,top,z-span),vec(w,top,z-span),vec(w,top,z+span),vec(-w,top,z+span)],"#bc9b76");
      pworld([vec(-w,top,z+span),vec(w,top,z+span),vec(w,top-.23,z+span),vec(-w,top-.23,z+span)],"#796c5a");
      const n=Math.ceil(2*w/.49);for(let i=1;i<n;i++){const x=-w+2*w*i/n;screenLine(vec(x,top,z-span),vec(x,top,z+span),.009,"#8f785f")}
      for(const zz of [z-span,z+span])screenLine(vec(-w,top+.015,zz),vec(w,top+.015,zz),.024,"#e3bc86");
      for(const x of [-w+.12,-w*.52,w*.52,w-.12])screenLine(vec(x,top-.08,z+span),vec(x,top-.56,z+span),.07,"#796d5b");
    }
    function back(t){
      const w=view.w,h=view.h,s=unit(),y=project(vec(0,0,-3.2)).y,hor=cap(y-h*.15,h*.08,h*.38);
      const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#d2e8e0");sky.addColorStop(.38,"#e6e5cc");sky.addColorStop(.44,"#9bbfb7");sky.addColorStop(1,"#447e88");ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
      for(let k=0;k<2;k++){const vs=[[-10,hor+10]];for(let i=0;i<=17;i++){const x=i*w/16-10,yy=hor-(.018+.042*hash(k+"m"+i))*h+(k*.031*h);vs.push([x,yy])}vs.push([w+1,hor+18],[-10,hor+18]);poly(vs,k?"#91b3aa":"#a7c4b9")}
      const sea=ctx.createLinearGradient(0,hor,0,h);sea.addColorStop(0,"#95c4bd");sea.addColorStop(.55,"#659fa4");sea.addColorStop(1,"#588c94");ctx.fillStyle=sea;ctx.fillRect(0,hor+8,w,h);
      ctx.lineCap="round";
      for(let i=0;i<64;i++){const f=hash("y"+i),xx=hash("x"+i)*w+sin(t*.28+i)*5,yy=hor+10+f*(h-hor-10);line2({x:xx,y:yy},{x:xx+4+f*13,y:yy},i%3?"#96c6bd":"#b3d1bf",.9)}
      for(let j=0;j<3;j++)for(let i=0;i<10;i++){const x=-7.4+i*1.26+(t*.24)%1.26;screenLine(vec(x,-.14,laneZ[j]),vec(x+.18,-.14,laneZ[j]),.021,"#b7dbb7")}
      const tower=project(vec(6.35,-.23,-.4)),height=project(vec(6.35,3.52,-.4)),ts=Math.max(3,s*.40),hy=tower.y-height.y;
      poly([[tower.x-ts,tower.y],[tower.x+ts,tower.y],[height.x+ts*.55,height.y+hy*.20],[height.x-ts*.55,height.y+hy*.20]],"#f1dcc0","#6f7e75",1);
      for(const u of [.36,.67]){const x=mix(height.x,tower.x,u),yy=mix(height.y,tower.y,u),ww=ts*(.5+.5*u);poly([[x-ww,yy],[x+ww,yy],[x+ww+1,yy+hy*.09],[x-ww-1,yy+hy*.09]],"#be806c")}
      poly([[height.x-ts*.74,height.y+hy*.23],[height.x+ts*.74,height.y+hy*.23],[height.x+ts*.63,height.y+hy*.08],[height.x-ts*.63,height.y+hy*.08]],"#6a7777");
      oval(height.x,height.y+hy*.15,ts*.37,ts*.43,"#ffe0a4");poly([[height.x-ts*.89,height.y+hy*.08],[height.x,height.y-hy*.018],[height.x+ts*.89,height.y+hy*.08]],"#a27765");
      const docks=[{z:3.45,w:6.8,y:0,span:.92},{z:6.22,w:5.96,y:-.07,span:.70}];docks.sort((a,b)=>project(vec(0,0,a.z)).depth-project(vec(0,0,b.z)).depth);
      for(const d of docks)dock(d.z,d.w,d.y,d.span);for(const p of [...field,...bench])floorCircle(p,p.z>5?.42:.64,"#e9cc91",.044);
    }
    function paperPrism(x,y,w,h,fill,facet){
      const apex=[x-.045*w,y-.60*h],left=[x-.55*w,y+.42*h],right=[x+.52*w,y+.42*h];
      poly([left,apex,right,[x+.48*w,y+.50*h],[x-.48*w,y+.50*h]],fill,"#687a81",.014);
      poly([left,apex,[x-.16*w,y+.42*h]],"#d7f5db");
      poly([[x-.10*w,y+.42*h],apex,right],facet);
    }
    function paperRig(id,rank){
      if(rank<2)return;
      const third=rank===3,metal=third?"#f4cc83":"#9fdacb",cloth=third?"#b68a4f":"#4c847d";
      const stroke=(x1,y1,x2,y2,col,width)=>line2({x:x1,y:y1},{x:x2,y:y2},col,width);
      for(const side of third?[-1,1]:[-1]){
        ctx.save();ctx.scale(side,1);
        poly([[.12,-.77],[.34,-.77],[.39,-.52],[.32,-.34],[.18,-.43]],cloth);
        stroke(.18,-.78,.39,-.61,metal,.032);
        stroke(.24,-.71,.47,-1.12,"#475b66",.063);stroke(.27,-.71,.48,-1.12,metal,.024);
        const x=.49,y=third?-1.30:-1.24;
        if(id==="prism"){
          paperPrism(x,y,third?.32:.28,third?.41:.35,"#a483bd",side<0?"#83cadf":"#e5a1ae");
          if(third)paperPrism(x+.12,y+.07,.15,.23,"#8d80a3","#c4b5df");
        }else if(id==="clock"){
          oval(x,y,.146,.146,metal);oval(x,y,.113,.113,"#fbecd0");
          stroke(x-.07,y+.04,x,y,"#514b4a",.020);stroke(x,y,x+.036,y-.072,"#514b4a",.020);
        }else if(id==="lens"){
          oval(x,y,.163,.122,metal);oval(x,y,.129,.092,"#7faeb2");stroke(x-.09,y-.06,x+.029,y+.035,"#f1d9a5",.020);oval(x+.03,y+.03,.034,.035,"#c9f1e2");
        }else if(id==="guard"){
          poly([[x-.13,y-.13],[x+.14,y-.13],[x+.14,y+.04],[x-.01,y+.16],[x-.13,y+.035]],metal);
          for(let i=0;i<3;i++)stroke(x-.072,y-.077+i*.05,x+.076,y-.095+i*.05,"#5d777b",.027);
        }else if(id==="notch"||id==="pole"){
          ctx.beginPath();ctx.ellipse(x,y,.141,.145,0,0,TAU);ctx.strokeStyle=id==="pole"?metal:"#dbb3ef";ctx.lineWidth=.037;ctx.stroke();
          if(id==="notch"){for(const k of [-1,1])stroke(x+k*.09,y-.105,x+k*.114,y-.183,metal,.023)}
          else{ctx.beginPath();ctx.ellipse(x,y,.073,.127,.5,0,TAU);ctx.strokeStyle="#a7cfd1";ctx.lineWidth=.014;ctx.stroke();oval(x,y,.034,.039,"#e8e3c7")}
        }else if(id==="fir"){
          stroke(x,y-.17,x,y+.16,metal,.025);
          for(let i=0;i<5;i++){const r=.064+.038*(2-Math.abs(i-2)),yy=y-.105+i*.05;stroke(x-r,yy,x+r,yy,"#a8dcb0",.032)}
        }else if(id==="fft"){
          poly([[x-.075,y+.13],[x-.075,y-.06],[x+.16,y-.2],[x+.12,y-.057],[x+.032,y+.004],[x+.12,y+.028],[x+.05,y+.12]],"#8ae2cf","#477776",.022);
          stroke(x-.04,y+.085,x+.091,y-.124,metal,.018);
        }else{
          for(let i=0;i<4;i++){const xx=x-.113+i*.068,hh=.093+i*.044;ctx.fillStyle="#77718b";ctx.fillRect(xx,y+.103-hh,.059,hh);ctx.fillStyle=i%2?"#dfbeee":"#f5e6c5";ctx.fillRect(xx,y+.097-hh,.059,.037)}
        }
        ctx.restore();
      }
    }
    function actor(a,p,t,act){
      const pt=project(p),sz=size[a.zone]*unit(),c=color[a.id]||color.clock,seed=hash(a.id),bounce=.009*sin(t*2.3+seed*TAU)+act.celebrate*.034;
      ctx.save();ctx.translate(pt.x,pt.y-sz*bounce);ctx.scale(sz,sz);const tilt=.06*act.fire-.025*act.wind;
      oval(0,.015,.40,.087,"#587a74");oval(-.15,-.085,.12,.105,"#414f58");oval(.15,-.085,.12,.105,"#414f58");
      ctx.rotate(tilt);paperRig(a.id,a.star);
      poly([[-.22,-.80],[.20,-.80],[.33,-.28],[-.31,-.27]],"#354e61");poly([[-.21,-.77],[.21,-.77],[.29,-.45],[-.25,-.44]],c);
      oval(0,-1.055,.32,.335,"#3b5864");oval(0,-1.032,.269,.273,"#f7cf9d");
      for(const k of [-1,1]){oval(.098*k,-1.025,.032,.049,"#323f4b");oval(.098*k+.008,-1.044,.007,.012,"#fff2cf")}
      if(["clock","guard","pole"].includes(a.id)){oval(0,-1.28,.38,.11,"#b4825a");oval(-.015,-1.33,.255,.15,c)}
      else if(["prism","fir","noise"].includes(a.id)){poly([[-.30,-1.22],[.02,-1.54],[.27,-1.23]],c);oval(0,-1.22,.30,.06,"#5e6672")}
      else{oval(0,-1.26,.28,.17,c);poly([[-.12,-1.30],[.36,-1.26],[.31,-1.21],[-.15,-1.22]],"#776d63")}
      for(const k of [-1,1]){oval(.105*k,-1.258,.074,.064,"#b88f53");oval(.105*k,-1.263,.048,.044,"#92c0c1")}
      poly([[-.25,-.78],[0,-.68],[.26,-.80],[.20,-.67],[0,-.53],[-.22,-.67]],"#f1dba3");
      const gy=-.67-act.fire*.15+act.wind*.06;line2({x:.14,y:-.74},{x:.33,y:gy},"#4f5862",.12);oval(.32,gy,.074,.079,"#f0c99d");
      line2({x:.32,y:gy},{x:.49,y:gy-.13},"#937956",.042);
      if(a.id==="prism"){
        paperPrism(.47,gy-.13,.23,.27,"#9d94bf","#98cdcf");
        if(a.star>=2)paperPrism(.63,gy-.14,.19,.28,"#aa8cb9","#d8b0df");
        if(a.star===3)paperPrism(.74,gy-.11,.14,.20,"#87a699","#9dded2");
      }else if(["clock","notch","pole"].includes(a.id)){ctx.lineWidth=.042;ctx.strokeStyle=c;ctx.beginPath();ctx.arc(.49,gy-.16,.12,0,TAU);ctx.stroke()}
      else if(["fft","fir","lens"].includes(a.id)){for(const k of [-1,0,1])line2({x:.42,y:gy-.06},{x:.52+k*.09,y:gy-.23},c,.045)}
      else poly([[.39,gy-.11],[.49,gy-.29],[.61,gy-.13],[.49,gy-.055]],c);
      if(a.star>1)for(let i=0;i<a.star;i++)oval((i-(a.star-1)/2)*.052,-.61,.018,.024,"#ffefab");ctx.restore();
    }
    function foe(f,p,t,hit,death){
      const pt=project(p),id=spec[f.kind]?f.kind:"mote",[c,h,d,base]=spec[id],s=unit()*base*(1-.75*death),tt=t*3+hash(f.id)*TAU;
      ctx.save();ctx.translate(pt.x,pt.y);ctx.scale(s,s);ctx.rotate(.035*sin(tt)-.10*hit);
      const eye=(x,y,r=.05)=>{oval(x,y,r,r*1.16,"#293e51");oval(x+r*.23,y-r*.36,r*.34,r*.36,"#ffedc5")};
      function curve(pts,col,r){ctx.strokeStyle=col;ctx.lineWidth=r;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i]);ctx.stroke()}
      if(id==="mote"){
        for(let j=0;j<6;j++){const x=(j-2.5)*.105,pts=[];for(let i=0;i<9;i++){const u=i/8;pts.push([x-.12*u+.045*sin(u*TAU+j+tt)*u,-.008+u*(.48+.12*(j%2))])}curve(pts,j%2?"#cfaa70":"#b5c8a8",.025)}
        ctx.beginPath();ctx.moveTo(-.40,0);ctx.bezierCurveTo(-.33,-.47,.31,-.47,.40,0);ctx.bezierCurveTo(.24,.062,-.25,.062,-.40,0);ctx.fillStyle=h;ctx.fill();
        for(const k of [-2,-1,0,1,2]){const x=k*.135;ctx.beginPath();ctx.moveTo(.01,-.33);ctx.quadraticCurveTo(x*.85,-.25,x,.005);ctx.strokeStyle=k%2?"#d5a96e":"#afc5b7";ctx.lineWidth=.015;ctx.stroke()}for(let i=0;i<8;i++)oval(-.32+i*.089,.02,.052,.043,c);
      }else if(id==="drift"){
        const end=.29*sin(tt)*.11;
        poly([[.39,-.04],[.16,-.13],[-.20,-.46+end],[-.35,-.52+end],[-.39,-.21],[-.45,.02],[-.25,.25],[-.30,.49-end],[-.04,.38],[.25,.14]],c);
        poly([[.34,-.01],[-.35,-.52+end],[-.30,-.26],[-.18,-.02]],d);poly([[.32,.01],[-.30,.49-end],[-.18,.45],[-.02,.37]],h);
        curve([[-.33,.02],[-.57,.09],[-.80,.06],[-.95,-.07],[-1.02,-.05]],d,.033);eye(.25,-.076,.043);
      }else if(id==="twins"){
        for(const dir of [-1,1]){ctx.save();ctx.translate(-dir*.225,dir*.055);ctx.scale(dir,1);const a=dir===1?c:h,trim=dir===1?"#ddc0e2":"#ffe6a7";
          const tail=[[-.026,.11],[-.073,.25],[-.044,.36]];for(let j=0;j<=13;j++){const u=j/13,angle=.8*PI+u*TAU,r=.113*(1-.81*u);tail.push([.063+r*cos(angle),.315+r*sin(angle)])}curve(tail,a,.049);
          oval(-.012,.006,.126,.19,a);oval(.002,-.13,.085,.121,a);oval(.015,-.25,.13,.108,a);
          curve([[.074,-.245],[.145,-.192],[.201,-.170]],a,.051);eye(.059,-.273,.033);
          for(let k=0;k<3;k++)poly([[-.085+k*.05,-.31],[-.113+k*.07,-.424-(k%2)*.035],[-.035+k*.04,-.31]],trim);
          poly([[-.08,-.04],[-.22,-.094],[-.198,.015],[-.09,.046]],trim);ctx.restore()}
      }else if(id==="burst"){
        for(const k of [-1,1]){const yy=k*.15;oval(-.46,yy,.155,.047,"#bad4d0");poly([[-.42,yy],[-.65,yy+k*.13],[-.55,yy+k*.012]],h)}
        poly([[-.40,.01],[-.66,-.13],[-.56,.01],[-.72,.16]],h);oval(.017,.002,.53,.125,c);oval(.11,.043,.37,.061,"#c1dcda");
        const wing=[[-.44,-.39],[-.37,-.15],[-.22,.018],[.12,-.012]];poly(wing,h,"#b58e66",.014);
        for(let j=0;j<3;j++)curve([[.11,-.009],[-.39+j*.046,-.29+j*.057]],"#f5e1b5",.012);eye(.37,-.040,.046);
      }else if(id==="mirror"){
        for(const k of [-1,1]){const pts=[[.026*k,0]];
          for(let i=0;i<=16;i++){const a=-1.16+i*2.32/16,rr=.51+.032*cos(i*PI/2);pts.push([k*(.03+rr*cos(a)),.012+rr*sin(a)])}
          poly(pts,c,"#b79666",.022);for(let i=2;i<pts.length;i++)poly([[k*.03,0],pts[i-1],pts[i]],["#ccb2d1","#e2cfd5","#bccad2","#dfd4c2"][(i+1)%4]);
          for(let i=1;i<pts.length;i+=2)curve([[k*.03,0],pts[i]],"#ebd4b0",.012)}
        oval(0,0,.13,.13,"#bd9a68");oval(0,-.012,.10,.105,"#f8e8c8");oval(-.031,-.055,.023,.025,"#fff8dc");
      }else if(id==="noise"){
        for(const [x,y,r] of [[-.31,-.21,.095],[.247,-.22,.13],[-.35,.10,.09],[-.06,-.08,.29],[.19,.105,.19],[-.034,.273,.11],[.40,-.01,.064]]){
          ctx.globalAlpha=.51;oval(x,y,r,r,"#acdadb");ctx.globalAlpha=1;ctx.beginPath();ctx.lineWidth=.018;ctx.strokeStyle="#8bb7bb";ctx.arc(x,y,r,0,TAU);ctx.stroke();
          oval(x-.27*r,y-.49*r,r*.25,r*.135,"#f3f1d6");oval(x+.12*r,y+.34*r,r*.11,r*.10,"#cab890")}
      }else if(id==="reef"){
        for(const x of [-.29,.25])poly([[x-.07,.08],[x+.10,.08],[x+.13,.31],[x+.05,.35],[x-.09,.33]],d);
        poly([[-.48,.045],[-.32,-.03],[.39,-.05],[.49,.085],[.33,.19],[-.40,.18]],d);
        const ht=[.14,.25,.40,.32,.16];for(let i=0;i<5;i++){const x=-.42+i*.171,y=-ht[i];poly([[x,.054],[x,y],[x+.16,y],[x+.16,.054]],i<3?c:h);
          poly([[x,y],[x+.048,y-.054],[x+.209,y-.055],[x+.16,y]],i<3?"#c5acd2":"#b3d7cb");poly([[x+.16,y],[x+.20,y-.054],[x+.20,-.015],[x+.16,.054]],i<3?"#87789e":"#79aca6")}
        eye(.365,.077,.041);
      }else{
        poly([[-.51,.025],[-.71,-.10],[-.86,-.29],[-1.03,-.42],[-1.02,-.28],[-.91,-.18],[-.84,-.03],[-.63,.10]],c);
        oval(0,0,.72,.325,c);oval(.145,.127,.52,.184,"#d6cbb1");poly([[.02,.10],[-.12,.35],[-.35,.41],[-.23,.15]],d);
        oval(-.18,-.255,.35,.35,"#d0b995");const spiral=[];for(let i=0;i<28;i++){const u=i/27,a=-.23+u*TAU*1.62,r=.27*(1-.95*u);spiral.push([-.18+r*cos(a),-.26+r*sin(a)])}curve(spiral,"#937c62",.036);
        for(const x of [-.32,-.08,.12]){oval(x,.006,.065,.066,"#9a805c");oval(x,.004,.046,.046,"#f1ce84")}eye(.45,-.032,.062);
      }
      ctx.restore();
    }
    return {ink,foe,back,actor,resize(dpr){canvas.width=Math.round(view.w*dpr);canvas.height=Math.round(view.h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}};
  }
  function mount(host,options={}){
    if(!host||typeof host.appendChild!=="function")throw new TypeError("CoastScene.mount needs a host element");
    const canvasStyle="position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;user-select:none;";
    const makeCanvas=()=>{const c=document.createElement("canvas");c.style.cssText=canvasStyle;c.setAttribute("aria-label","海港战场与前栈道候补席");return c};
    let canvas=makeCanvas();const overlay=document.createElement("canvas");overlay.style.cssText=canvasStyle+"pointer-events:none;";overlay.setAttribute("aria-hidden","true");
    const originalPosition=host.style.position;if(getComputedStyle(host).position==="static")host.style.position="relative";
    host.prepend(canvas);canvas.after(overlay);let gl=null,paper=null,mode="webgl";
    const view=viewMath(),hud=overlay.getContext("2d"),motion=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    let active=true,si={field:[],bench:[],selected:null,capacity:5},battle={time:0,foes:[],casts:[],upgrades:[],paused:false,speed:1};
    let local=0,last=0,lastDraw=-10000,frameId=0,ro=null,qualityMode="high",dpr=1,stamp=performance.now(),drag=null,ready=false;
    const actors=new Map(),events=new Map(),positions=new Map(),releases=new Map(),remember=new Map(),ghosts=new Map(),uplinks=new Map();
    const defaults={prism:.32,notch:-.33,fft:.27,clock:-.19,fir:.22,guard:-.13,lens:.23,pole:-.22,codec:.14};
    function loseWebgl(ev){if(ev)ev.preventDefault();if(!active)return;enablePaper();resize()}
    function enablePaper(){
      if(gl){actors.forEach(a=>{if(a.model)gl.remove(a.model);a.model=null});gl.dispose();gl=null}
      clearTimeout(drag?.hold);drag=null;const fresh=makeCanvas();canvas.removeEventListener("webglcontextlost",loseWebgl);canvas.replaceWith(fresh);canvas=fresh;
      mode="canvas";paper=paperBoard(canvas,view);host.dataset.coastRenderer=mode;if(ready)bindCanvas();
    }
    try{if(!window.THREE||!window.TideHarbor?.create||!window.TideCrew?.create)throw Error("Renderer dependencies unavailable");
      gl=world3(window.THREE,canvas,view);canvas.addEventListener("webglcontextlost",loseWebgl)}
    catch(e){enablePaper()}
    host.dataset.coastRenderer=mode;
    const key=uid=>String(uid);
    function resize(){
      if(!active)return;
      view.update(Math.max(1,host.clientWidth),Math.max(1,host.clientHeight));
      dpr=Math.min(window.devicePixelRatio||1,qualityMode==="eco"?1:1.6);if(gl)gl.resize(dpr);else paper.resize(dpr);
      overlay.width=Math.round(view.w*dpr);overlay.height=Math.round(view.h*dpr);hud.setTransform(dpr,0,0,dpr,0,0);
      if(ready){options.onView?.();lastDraw=-10000}
    }
    function pad(zone,i){
      const p=slots[zone]?.[i];if(!p)return null;
      const foot=view.project(p),head=view.project(add(p,0,1.56*size[zone],0));
      return {x:foot.x,y:foot.y,footX:foot.x,footY:foot.y,headX:head.x,headY:head.y};
    }
    function upgrade(uid){
      if(uid==null)return;const id=key(uid),prev=events.get(id);
      if(!prev||local-prev.at>.37)events.set(id,{at:local});
    }
    function sync(data={}){
      const before=si;si={field:(data.field||[]).slice(0,5),bench:(data.bench||[]).slice(0,6),selected:data.selected??null,capacity:cap(Math.floor(finite(data.capacity,5)),0,5)};
      let changed=before.selected!==si.selected||before.capacity!==si.capacity;
      const ids=new Set();
      for(const zone of ["field","bench"])si[zone].forEach((unit,i)=>{
        if(!unit||unit.uid==null)return;const uid=key(unit.uid),id=Object.hasOwn(color,unit.id)?unit.id:"clock",star=cap(Math.round(finite(unit.star,1)),1,3);
        if(ids.has(uid))return;ids.add(uid);
        let a=actors.get(uid);const dest=slots[zone][i],roleChanged=a&&a.id!==id,starChanged=a&&a.star!==star;
        if(a&&(roleChanged||starChanged)){changed=true;if(a.model&&gl)gl.remove(a.model);a.model=null;if(star>a.star)upgrade(uid)}
        if(!a){changed=true;a={uid,id,star,zone,index:i,p:vec(dest.x,dest.y,dest.z),entered:local,joined:local,origin:null,scale:size[zone],fromScale:size[zone]};actors.set(uid,a)}
        else if(a.zone!==zone||a.index!==i){changed=true;a.origin=vec(a.p.x,a.p.y,a.p.z);a.entered=local;a.fromScale=a.scale}
        Object.assign(a,{id,star,zone,index:i,unit});if(gl&&!a.model)a.model=gl.actor(id,star);
      });
      for(const [uid,a] of actors)if(!ids.has(uid)){changed=true;if(gl&&a.model)gl.remove(a.model);actors.delete(uid);events.delete(uid)}
      if(changed)lastDraw=-10000;
    }
    function frame(data={}){
      const fres=Array.isArray(data.foes)?data.foes:[],now=performance.now(),ids=new Set(fres.map(f=>key(f.id)));
      for(const f of battle.foes)if(!ids.has(key(f.id))){const death=cap(finite(f.progressDeath));if((death>0||f.hp<=0)&&death<.99)ghosts.set(key(f.id),{f:{...f},at:local,d:death});
        else if(f.p>=.89&&death===0)uplinks.set(key(f.id),local)}
      for(const f of fres){ghosts.delete(key(f.id));const id=key(f.id);if(f.p>=.976&&!remember.get(id)?.arrived&&!uplinks.has(id))uplinks.set(id,local);
        remember.set(id,{f:{...f},p:foePos(f,local),at:local,arrived:(remember.get(id)?.arrived??false)||f.p>=.976})}
      battle={time:finite(data.time,battle.time),foes:fres,casts:Array.isArray(data.casts)?data.casts:[],upgrades:Array.isArray(data.upgrades)?data.upgrades:[],speed:cap(finite(data.speed,1),0,8),paused:!!data.paused};
      stamp=now;
    }
    function health(f,p,d,hit){
      const m=finite(f.max,finite(f.hp,1));if(m<=0||d>.28)return;const r=cap(finite(f.hp,m)/m),meta=spec[f.kind]||spec.mote;
      const pt=view.project(add(p,0,(f.kind==="boss"?.80:.62)*meta[3],0)),w=cap(view.s*meta[3]*.69,11,52),hh=w>=24?3:2.4;
      hud.globalAlpha=1;hud.fillStyle="#2f5257";hud.fillRect(pt.x-w/2-1,pt.y-hh/2-1,w+2,hh+2);
      hud.fillStyle=hit>.50?"#fff1b8":r>.4?"#b8dec4":"#edb58a";hud.fillRect(pt.x-w/2,pt.y-hh/2,w*r,hh);
    }
    function source(a){return gl&&a.model?gl.nozzle(a.model):add(a.p,.28*a.scale,1.04*a.scale,.17*a.scale)}
    function locateCast(c){
      const id=c.uid!=null?key(c.uid):null;
      let a=id!==null?actors.get(id):null;
      if(!a)a=[...actors.values()].find(u=>u.zone==="field"&&u.id===c.role);
      const role=Object.hasOwn(color,c.role)?c.role:(a?.id||"clock"),target=positions.get(key(c.targetId))||remember.get(key(c.targetId))?.p;
      const fallback=vec(finite(c.x,1),.68,-.75);return {a,role,target:target||fallback};
    }
    function localRatio(a){return cap((local-a.entered)/.42)}
    function render(now){
      const dt=last?Math.min(.14,(now-last)/1000):0;last=now;local+=Math.max(0,dt);
      const excess=battle.paused?0:Math.min(.10,Math.max(0,(now-stamp)/1000))*battle.speed;
      const clock=battle.time+excess,t=motion?clock*.47:clock,idle=motion?local*.44:local;
      const hitBy=new Map(),actionBy=new Map(),extUp=new Map();
      positions.clear();for(const f of battle.foes)positions.set(key(f.id),foePos(f,t));
      for(const u of battle.upgrades)if(u&&u.uid!=null)extUp.set(key(u.uid),finite(u.age)+excess);
      const shown=battle.casts.map(c=>({c,age:finite(c.age)+excess,...locateCast(c)})).filter(e=>e.age>-.08&&e.age<1.22);
      for(const sc of shown){const {a,c,age}=sc;if(a){const prev=actionBy.get(a.uid);if(!prev||age<prev.age)actionBy.set(a.uid,sc)}
        if(age>.39&&age<.88){const k=key(c.targetId);hitBy.set(k,Math.max(hitBy.get(k)||0,sin(PI*cap((age-.39)/.49))))}}
      if(gl)gl.begin();else paper.back(idle);const ink=(gl||paper).ink;
      hud.clearRect(0,0,view.w,view.h);const drawCalls=[];
      function schedule(p,fn){if(gl)fn();else drawCalls.push({z:view.project(p).depth,fn})}
      function paintFoe(f,p,death){
        if(death>=1)return;const hit=hitBy.get(key(f.id))||0;
        schedule(p,()=>{(gl||paper).foe(f,p,t,hit,death);breakup(ink,f,p,death)});health(f,p,death,hit);
      }
      for(const f of battle.foes){const p=positions.get(key(f.id)),d=cap(finite(f.progressDeath));paintFoe(f,p,d)}
      for(const [id,g] of ghosts){const d=g.d+(local-g.at)/.44;if(d>=1){ghosts.delete(id);continue}paintFoe(g.f,foePos(g.f,t),d)}
      const actorsFx=[];
      for(const a of actors.values()){
        const tar=slots[a.zone][a.index],u=localRatio(a),moving=!!a.origin,deploy=local-a.joined;
        a.p=moving?blend(a.origin,tar,sm(u)):vec(tar.x,tar.y,tar.z);if(moving&&u<1)a.p.y+=(motion?.06:.38)*sin(PI*u);if(moving&&u>=1)a.origin=null;
        a.scale=moving?mix(a.fromScale,size[a.zone],sm(u)):size[a.zone];
        const own=events.get(a.uid);if(own&&local-own.at>1.4)events.delete(a.uid);
        const external=extUp.get(a.uid),upAge=external??(own?local-own.at:9),promote=upAge>=0&&upAge<=1.35;
        const act=actionBy.get(a.uid),age=act?.age??3,wind=1-sm(Math.abs(age-.14)/.20),fire=1-sm(Math.abs(age-.38)/.24);
        const bearing=act?Math.atan2(act.target.x-a.p.x,act.target.z-a.p.z)-defaults[a.id]:0;
        const turn=cap(Math.atan2(sin(bearing),cos(bearing)),-2.86,2.86)*sm((age+.09)/.28)*(1-sm((age-.52)/.40));
        const aim=cap(turn*.36,-1.1,1.1);
        const pose={aim,wind,fire,celebrate:promote?sin(PI*cap(upAge/1.35)):.0,step:moving?(1-u):0};
        const bounce=(!moving&&deploy<.35?.11*sin(cap(deploy/.35)*PI):0)+(promote?.12*pose.celebrate:0);
        if(gl){const root=a.model.root;root.position.set(a.p.x,a.p.y+bounce,a.p.z);root.scale.setScalar(a.scale);
          root.rotation.y=defaults[a.id]+turn*.81;root.rotation.z=(motion?0:.016*sin(idle*1.3+hash(a.uid)*TAU))+fire*defaults[a.id]*.17;
          root.rotation.x=(a.id==="guard"?.07:a.id==="lens"?-.08:.032)*wind;
          a.model.pose(idle+hash(a.uid)*4,pose)}
        else schedule(a.p,()=>paper.actor(a,add(a.p,0,bounce,0),idle,pose));
        if(promote)actorsFx.push(()=>promotion(ink,a.p,upAge,a.star,a.scale));
        if(deploy<.56||(moving&&u<1))actorsFx.push(()=>{const v=moving?u:cap(deploy/.56);ink.ring(add(a.p,0,.025,0),(.28+.35*v)*a.scale,"#d4e0b9",true)});
        if(si.selected!=null&&key(si.selected)===a.uid)actorsFx.push(()=>{ink.ring(add(a.p,0,.045,0),(.57+.022*sin(idle*2))*a.scale,"#ffdf87",true)});
      }
      if(!gl){drawCalls.sort((a,b)=>a.z-b.z).forEach(x=>x.fn())}
      for(const fn of actorsFx)fn();
      for(let i=si.capacity;i<field.length;i++)if(!si.field[i]){
        const p=add(field[i],0,.044,0);
        for(const k of [-1,1])ink.line(add(p,-.21,0,k*.18),add(p,.21,0,-k*.18),.024,"#ac9372");
      }
      for(const sc of shown){const {a,role,c,age,target}=sc;const id=String(c.key??((a?.uid||role)+"-"+c.targetId+"-"+Math.round((clock-age)*10)));
        let stored=releases.get(id);if(!stored){stored={from:a?source(a):vec(0,1.2,3.3),at:local};releases.set(id,stored)}
        else if(age<.18&&a)stored.from=source(a);stored.at=local;cast(ink,role,stored.from,target,age,finite(c.layer,1));}
      for(const [k,v] of releases)if(local-v.at>1.5)releases.delete(k);
      for(const [k,v] of remember)if(local-v.at>1.7)remember.delete(k);
      let delivery=0;for(const [id,at] of uplinks){const u=(local-at)/.70;if(u>1){uplinks.delete(id);continue}delivery=Math.max(delivery,sin(u*PI));
        ink.ring(vec(6.18,.69+.45*u,-.51),.19+.46*u,"#ffdf9d");if(u<.70)ink.gem(vec(6.23,1.0+2.1*u,-.45),.085,"#ffedb9",u*TAU)}
      if(gl)gl.finish(idle,Math.min(1,battle.foes.length/13),delivery);
    }
    function tick(now){
      if(!active)return;const delay=qualityMode==="eco"?1000/22:1000/40;
      if(now-lastDraw>=delay-1&&view.w>1&&view.h>1){lastDraw=now;render(now)}frameId=requestAnimationFrame(tick);
    }
    function rotate(amount,deltaPitch=0){view.turn(finite(amount),finite(deltaPitch));gl?.camera();options.onView?.();lastDraw=-10000}
    function resetView(){view.reset();gl?.camera();options.onView?.();lastDraw=-10000}
    function quality(v){if(v==null)return qualityMode;qualityMode=v==="eco"||v==="low"?"eco":"high";resize();return qualityMode}
    function hit(x,y){
      let best=null,dmin=Infinity;
      for(const zone of ["field","bench"])for(let i=0;i<slots[zone].length;i++){
        const p=pad(zone,i),filled=!!si[zone][i],height=p.footY-p.headY;
        const dx=x-p.x,r=cap(view.s*size[zone]*(filled?.46:.53),12,42),top=filled?p.headY-r*.14:p.y-r*.53,bottom=p.y+r*.48;
        if(Math.abs(dx)>r||y<top||y>bottom)continue;const dist=dx*dx+Math.pow((y-(filled?p.y-height*.44:p.y))*.55,2);
        if(dist<dmin){dmin=dist;best={zone,index:i}}}
      return best;
    }
    function point(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*view.w/Math.max(1,r.width),y:(e.clientY-r.top)*view.h/Math.max(1,r.height)}}
    function emitDrag(phase,spot,p,start){options.onDrag?.(phase,spot?.zone??null,spot?.index??-1,p.x,p.y,start)}
    function down(e){if(e.button!==0||drag)return;const p=point(e),slot=hit(p.x,p.y);drag={id:e.pointerId,from:p,prev:p,slot,kind:null};
      if(slot&&si[slot.zone][slot.index])drag.hold=setTimeout(()=>{if(drag&&!drag.kind&&drag.id===e.pointerId){drag.kind="unit";emitDrag("start",drag.slot,drag.from,drag.slot)}},260);
      canvas.setPointerCapture?.(e.pointerId);if(slot)e.preventDefault()}
    function move(e){if(!drag||e.pointerId!==drag.id)return;const p=point(e),dx=p.x-drag.from.x,dy=p.y-drag.from.y;if(!drag.kind&&dx*dx+dy*dy>=36){
        clearTimeout(drag.hold);drag.kind=drag.slot?"unit":"orbit";if(drag.kind==="unit")emitDrag("start",drag.slot,drag.from,drag.slot)}
      if(drag.kind==="unit")emitDrag("move",drag.slot,p,drag.slot);
      else if(drag.kind==="orbit")rotate(-(p.x-drag.prev.x)*.006,(p.y-drag.prev.y)*.004);
      drag.prev=p;if(drag.kind)e.preventDefault()}
    function end(e){if(!drag||e.pointerId!==drag.id)return;const d=drag,p=point(e);clearTimeout(d.hold);drag=null;
      if(d.kind==="unit")emitDrag(e.type==="pointercancel"?"cancel":"end",e.type==="pointercancel"?null:hit(p.x,p.y),p,d.slot);
      else if(!d.kind&&d.slot&&e.type!=="pointercancel")options.onSlot?.(d.slot.zone,d.slot.index);
      if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture(e.pointerId)}
    function bindCanvas(){canvas.addEventListener("pointerdown",down);canvas.addEventListener("pointermove",move);canvas.addEventListener("pointerup",end);canvas.addEventListener("pointercancel",end)}
    function dispose(){if(!active)return;active=false;clearTimeout(drag?.hold);cancelAnimationFrame(frameId);ro?.disconnect();window.removeEventListener("resize",resize);canvas.removeEventListener("webglcontextlost",loseWebgl);
      if(gl){actors.forEach(a=>gl.remove(a.model));gl.dispose()}actors.clear();events.clear();releases.clear();remember.clear();uplinks.clear();canvas.remove();overlay.remove();
      if(originalPosition!==host.style.position&&host.style.position==="relative")host.style.position=originalPosition;delete host.dataset.coastRenderer}
    qualityMode=options.quality==="eco"?"eco":"high";resize();bindCanvas();ready=true;
    if(window.ResizeObserver){ro=new ResizeObserver(()=>{if(host.clientWidth!==view.w||host.clientHeight!==view.h)resize()});ro.observe(host)}
    window.addEventListener("resize",resize);const api={sync,frame,upgrade,pad,rotate,resetView,quality,dispose,
      info(){return {renderer:mode,quality:qualityMode,field:si.field.filter(Boolean).length,bench:si.bench.filter(Boolean).length,foes:battle.foes.length,...gl?.info()}}};
    frameId=requestAnimationFrame(tick);queueMicrotask(()=>{if(active)options.onReady?.(api)});return api;
  }
  window.CoastScene=Object.freeze({mount});
})();
