/* TideCrew — original mesh actors for 潮线频站. Local +Z faces forward; all distances are board units. */
(() => {
  "use strict";
  const PI=Math.PI, HALF=PI/2, TAU=2*PI;
  const libraries=new WeakMap();
  const C={
    ink:0x283347, rubber:0x2b3442, leather:0x714a39, hide:0x99633f,
    strap:0x624132, gold:0xedbb64, brass:0xc18a43, bronze:0x956743,
    ivory:0xffedce, canvas:0xe3d0a7, silver:0xbdced1, teal:0x4c8d83,
    glow:0xa2fce5, white:0xfff8e9, iris:0x694938, blush:0xf3a286,
    skin:0xffc6a0, ear:0xf4ab8b, mouth:0x9f5f58, navy:0x334653
  };
  const look={
    clock:{coat:0x427e79, cape:0x60978a, scarf:0xf0e4c7, hair:0x414050, hairLight:0x585064, eye:0x725238, skin:0xffcba7, mark:0x93ffe5},
    lens:{coat:0x577b87, cape:0xaac6bb, scarf:0xe3bb78, hair:0x775648, hairLight:0x9a7256, eye:0x4f726e, skin:0xf4b68f, mark:0x95e4ed},
    prism:{coat:0xe2dac4, cape:0xd7c4a5, scarf:0xe78d4c, hair:0x7c594e, hairLight:0x9e7461, eye:0x92604f, skin:0xffcda9, mark:0xf6a5c9},
    guard:{coat:0xe0c8a3, cape:0xe9d5b4, scarf:0x364957, hair:0x553d38, hairLight:0x725041, eye:0x694637, skin:0xe7a980, mark:0xffd68e},
    notch:{coat:0xe8e0cc, cape:0xb7a0c3, scarf:0x9779ad, hair:0xae95bf, hairLight:0xd2b5d5, eye:0x796a9f, skin:0xffccab, mark:0xe0acff},
    fir:{coat:0x638b78, cape:0xb5bf96, scarf:0xe9be78, hair:0x795243, hairLight:0xb57751, eye:0x55715c, skin:0xf6bf98, mark:0xffd77e},
    pole:{coat:0x354f64, cape:0xe9ddc5, scarf:0x528e87, hair:0x393746, hairLight:0x595265, eye:0x886744, skin:0xffc9a8, mark:0xb8d9ff},
    fft:{coat:0x3c5568, cape:0x4b6374, scarf:0x79b9a6, hair:0xe4d9c7, hairLight:0xffefd8, eye:0x558077, skin:0xffc69e, mark:0xa3ffe2},
    codec:{coat:0x514b64, cape:0xe8dcc4, scarf:0xa492c1, hair:0x65515a, hairLight:0x8d6d75, eye:0x866e91, skin:0xffcaac, mark:0xd5baff}
  };
  const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,Number(v)||0));

  function radialShell(T,bottom,grid=24,rings=9){
    const p=[],indices=[];
    for(let j=0;j<=rings;j++)for(let i=0;i<=grid;i++){
      const a=i/grid*TAU,u=.008+(bottom(a)-.008)*j/rings;
      p.push(Math.sin(a)*Math.sin(u),Math.cos(u),Math.cos(a)*Math.sin(u));
      if(i<grid&&j<rings){
        const k=j*(grid+1)+i,b=k+grid+1;
        indices.push(k,b,k+1,k+1,b,b+1);
      }
    }
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));
    g.setIndex(indices);g.computeVertexNormals();return g;
  }
  function roundedBox(T){
    const s=new T.Shape();const a=.44,b=.44,r=.075;
    s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);
    s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);
    s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
    const g=new T.ExtrudeGeometry(s,{depth:.84,curveSegments:3,bevelEnabled:true,bevelSegments:2,bevelSize:.055,bevelThickness:.08});
    g.translate(0,0,-.42);return g;
  }
  function library(T){
    if(libraries.has(T))return libraries.get(T);
    const geometries={
      round:new T.SphereGeometry(1,18,13), small:new T.SphereGeometry(1,12,9),
      bead:new T.SphereGeometry(1,8,6), box:roundedBox(T),
      stem:new T.CylinderGeometry(1,1,1,9), barrel:new T.CylinderGeometry(1,1,1,24),
      ring:new T.TorusGeometry(1,.12,7,32), lip:new T.TorusGeometry(1,.072,6,36),
      hair:radialShell(T,a=>1.28+.68*(1-Math.cos(a))), hat:radialShell(T,()=>1.65),
      hood:radialShell(T,a=>1.00+.97*(1-Math.cos(a))),
      gem:new T.OctahedronGeometry(1,0),
      prismBody:tile(T,[[-.54,-.43],[.54,-.43],[-.04,.61]],.46),
      prismGlint:tile(T,[[-.50,-.405],[-.16,-.405],[-.042,.54]],.012).translate(0,0,.238),
      prismFacet:tile(T,[[-.11,-.405],[.47,-.405],[-.044,.54]],.012).translate(0,0,.238)
    };
    const materials={
      paint:new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.04,emissive:0x100d11}),
      metal:new T.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.4,emissive:0x0b0908}),
      lamp:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
    };
    const entry={T,geometries,materials,models:new Map()};libraries.set(T,entry);return entry;
  }
  // Each rigid part is baked into at most three indexed, vertex-coloured draw batches.
  class Batch{
    constructor(lib){this.lib=lib;this.bins=new Map()}
    add(input,color,pos=[0,0,0],scale=[1,1,1],rot=[0,0,0],type="paint",quat=null){
      const T=this.lib.T,g=typeof input==="string"?this.lib.geometries[input]:input;
      let b=this.bins.get(type);if(!b){b={p:[],n:[],c:[],i:[]};this.bins.set(type,b)}
      const offset=b.p.length/3, q=quat||new T.Quaternion().setFromEuler(new T.Euler(...rot));
      const matrix=new T.Matrix4().compose(new T.Vector3(...pos),q,new T.Vector3(...scale));
      const normal=new T.Matrix3().getNormalMatrix(matrix),v=new T.Vector3(),co=new T.Color(color);
      const attr=g.getAttribute("position"),norm=g.getAttribute("normal");
      for(let i=0;i<attr.count;i++){
        v.fromBufferAttribute(attr,i).applyMatrix4(matrix);b.p.push(v.x,v.y,v.z);
        v.fromBufferAttribute(norm,i).applyMatrix3(normal).normalize();b.n.push(v.x,v.y,v.z);
        b.c.push(co.r,co.g,co.b);
      }
      if(g.index){for(let i=0;i<g.index.count;i++)b.i.push(offset+g.index.getX(i))}
      else{for(let i=0;i<attr.count;i++)b.i.push(offset+i)}
    }
    ball(p,s,c,rot=[0,0,0],type="paint",g="small"){this.add(g,c,p,s,rot,type)}
    box(p,s,c,rot=[0,0,0],type="paint"){this.add("box",c,p,s,rot,type)}
    ring(p,s,c,rot=[0,0,0],type="metal",g="ring"){this.add(g,c,p,s,rot,type)}
    rod(start,end,r,c,type="paint"){
      const T=this.lib.T,a=new T.Vector3(...start),d=new T.Vector3(...end).sub(a),len=d.length();
      if(len<1e-7)return;
      const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());
      this.add("stem",c,a.addScaledVector(d,.5).toArray(),[r,len,r],[0,0,0],type,q);
    }
    path(points,r,c,type="paint"){for(let i=1;i<points.length;i++)this.rod(points[i-1],points[i],r,c,type)}
    finish(){
      const T=this.lib.T,out=[];
      this.bins.forEach((b,type)=>{
        const g=new T.BufferGeometry();
        g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));g.setAttribute("normal",new T.Float32BufferAttribute(b.n,3));
        g.setAttribute("color",new T.Float32BufferAttribute(b.c,3));g.setIndex(b.i);g.computeBoundingSphere();
        out.push({geometry:g,material:this.lib.materials[type],shadow:type==="paint"});
      });return out;
    }
  }
  function profile(T,rows,n=24){
    const pts=rows.map(([r,y])=>new T.Vector2(r,y));return new T.LatheGeometry(pts,n);
  }
  function tile(T,outline,depth=.025){
    const s=new T.Shape();outline.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
    const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSegments:1,bevelSize:.008,bevelThickness:.007,curveSegments:2});
    g.translate(0,0,-depth/2);return g;
  }
  function strand(b,from,mid,to,width,col,depth=.62){
    const T=b.lib.T,curve=new T.QuadraticBezierCurve3(new T.Vector3(...from),new T.Vector3(...mid),new T.Vector3(...to));
    const verts=[],ix=[],sides=7,steps=7;
    for(let i=0;i<=steps;i++){
      const k=i/steps,center=curve.getPoint(k),d=curve.getTangent(k).normalize();
      const ref=Math.abs(d.z)<.92?new T.Vector3(0,0,1):new T.Vector3(1,0,0);
      const n=new T.Vector3().crossVectors(d,ref).normalize(),v=new T.Vector3().crossVectors(d,n).normalize();
      const radius=width*Math.max(.009,Math.sin(Math.PI*(.165+.835*k)))*(1-.38*k);
      for(let j=0;j<sides;j++){
        const a=j/sides*TAU,p=center.clone().addScaledVector(n,Math.cos(a)*radius).addScaledVector(v,Math.sin(a)*radius*depth);
        verts.push(p.x,p.y,p.z);
        if(i<steps){const q=i*sides+j,q1=i*sides+(j+1)%sides;ix.push(q,q1,q+sides,q1,q1+sides,q+sides)}
      }
    }
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(verts,3));g.setIndex(ix);g.computeVertexNormals();b.add(g,col);
  }
  function cape(T){
    // Thick, open-front wind cape with a longer back hem, both sides and rim stitched.
    const verts=[],ix=[],n=28,rows=4;
    for(let layer=0;layer<2;layer++)for(let j=0;j<rows;j++)for(let i=0;i<=n;i++){
      const k=j/3,a=.74+(TAU-1.48)*i/n,rim=layer?.018:0,back=(1-Math.cos(a))*.5;
      const rx=[.135,.233,.267,.296][j]-rim,rz=[.125,.172,.193,.207][j]-rim;
      const y=[.514,.432,.334,.267][j]-back*k*.103+(j===3?.015*Math.cos(a*5.5):0);
      verts.push(Math.sin(a)*rx,y,Math.cos(a)*rz+.006);
      if(j<rows-1&&i<n){
        const q=layer*rows*(n+1)+j*(n+1)+i,down=q+n+1;
        if(!layer)ix.push(q,down,q+1,q+1,down,down+1);
        else ix.push(q,q+1,down,q+1,down+1,down);
      }
    }
    const off=rows*(n+1),end=(rows-1)*(n+1);
    for(let i=0;i<n;i++)ix.push(end+i,end+i+1,off+end+i,off+end+i,end+i+1,off+end+i+1);
    for(const i of [0,n])for(let j=0;j<rows-1;j++){const a=j*(n+1)+i,c=a+n+1;ix.push(a,c,off+a,off+a,c,off+c)}
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(verts,3));g.setIndex(ix);g.computeVertexNormals();return g;
  }
  // Rigid optical glass and its two coloured face coatings share the existing draw batches.
  function spectralPrism(b,pos,scale,rot,back=0x9c78bc,glint=0xb4fae7,facet=0x83c6de){
    b.add("prismBody",back,pos,scale,rot,"paint");
    b.add("prismGlint",glint,pos,scale,rot,"lamp");
    b.add("prismFacet",facet,pos,scale,rot,"paint");
  }
  // Marine survey frames unfold from the pack. One wing marks a senior station,
  // two wings and the gold cape collar mark a full three-star station.
  function surveyRig(b,id,p,rank){
    if(rank<2)return;
    const T=b.lib.T,third=rank===3,trim=third?C.gold:0x94cdc1,cloth=third?0xb88d54:0x427f79;
    const claspY=.416;
    b.box([0,claspY,-.264],[.316,.14,.076],cloth);
    const sides=third?[-1,1]:[-1];
    for(const side of sides){
      const x=side*(third?.475:.448),y=third?.885:.815,z=-.158;
      const pa=(dx=0,dy=0,dz=0)=>[x+side*dx,y+dy,z+dz];
      // Broad, short-weather capes make promotions legible even from the back.
      const panelPoints=[[.04,.064],[.153,.008],[.188,-.137],[.132,-.242],[.047,-.184],[-.028,-.066]];
      const capePanel=tile(T,panelPoints.map(([dx,dy])=>[side*dx,dy]),.024);
      const panelPos=[side*.181,.395,-.07];
      b.add(capePanel,cloth,panelPos,[1,1,1],[.32,side*.52,side*.04]);
      b.path([[side*.217,.444,-.025],[side*.337,.381,-.098],[side*.353,.309,-.111]],.022,trim,"metal");
      b.path([[side*.077,.365,-.253],[side*.236,.552,-.262],pa(0,-.125,-.010)],.029,C.navy);
      b.path([[side*.104,.372,-.262],[side*.262,.569,-.252],pa(0,-.119,.014)],.014,trim,"metal");
      b.ball(pa(0,-.116,.013),[.054,.048,.047],trim,[],"metal","bead");
      if(id==="prism"){
        const sc=third?1.13:1;
        b.box(pa(0,-.094,0),[.206*sc,.06,.138],C.brass,[0,0,-side*.13],"metal");
        spectralPrism(b,pa(.012,.046,.014),[.266*sc,.365*sc,.30],[.02,side*.26,-side*.19],
          third?0xa67fbd:0x8b78b2,side<0?0xc3fae6:0xffda9b,side<0?0x83cce6:0xe69eaf);
        if(third)spectralPrism(b,pa(.126,-.007,-.042),[.130,.23,.18],[.03,side*.10,-side*.46],0x997eaa,0xffe4a9,0xbeb4ec);
      }else if(id==="clock"){
        b.add("barrel",C.brass,pa(0,.008,0),[.142,.076,.142],[HALF,0,0],"metal");
        b.ball(pa(0,.008,.041),[.122,.123,.018],C.ivory);
        b.ring(pa(0,.008,.054),[.133,.133,.125],trim,[],"metal");
        b.path([pa(-.065,-.014,.065),pa(0,.006,.069),pa(.027,.090,.071)],.012,C.ink);
        b.add("gem",trim,pa(0,-.169,.01),[.044,.074,.035],[],"metal");
      }else if(id==="lens"){
        const dish=profile(T,[[.003,-.063],[.075,-.050],[.158,.007],[.163,.033],[.152,.034],[.065,-.024],[.003,-.035]],18);
        b.add(dish,0xc0d9d8,pa(0,.016,0),[1,1,1],[1.19,side*.22,-side*.18],"metal");
        b.ring(pa(0,.026,.027),[.162,.147,.15],trim,[.29,side*.19,0],"metal");
        b.rod(pa(-.11,.070,.036),pa(.018,.036,.133),.011,C.gold,"metal");
        b.ball(pa(.018,.036,.135),[.035,.035,.037],0xc8fcf0,[],"lamp","bead");
      }else if(id==="guard"){
        const outline=[[-.144,.124],[-.044,.15],[.126,.115],[.142,-.008],[.065,-.100],[-.026,-.155],[-.116,-.075]];
        const shield=tile(T,outline,.053);b.add(shield,trim,pa(0,.012),[1,1,1],[],"metal");b.add(shield,0x596f75,pa(0,.015,.032),[.82,.83,.43]);
        for(let k=0;k<3;k++)b.rod(pa(-.069,-.050+k*.048,.058),pa(.067,-.009+k*.048,.058),.012,k===1?p.mark:C.ivory,k===1?"lamp":"paint");
      }else if(id==="notch"){
        b.ring(pa(0,.013,0),[.152,.152,.151],0x745184,[],"paint");
        b.ring(pa(0,.013,.006),[.141,.141,.141],p.mark,[],"lamp","lip");
        for(const direction of [-1,1])b.rod(pa(direction*.089,.107,-.009),pa(direction*.109,.181,-.001),.018,trim,"metal");
        b.add("gem",C.ivory,pa(0,-.128,.008),[.047,.063,.037],[],"lamp");
      }else if(id==="fir"){
        b.rod(pa(0,-.132),pa(0,.167),.018,C.brass,"metal");
        for(let i=0;i<5;i++){const half=.063+.043*(2-Math.abs(i-2)),yy=-.084+i*.052;
          b.rod(pa(-half,yy),pa(half,yy),.013,trim,"metal");
          for(const k of [-1,1])b.add("gem",i%2?0xaedca5:p.mark,pa(k*half,yy+.011,.006),[.027,.037,.024],[],"lamp")}
      }else if(id==="pole"){
        b.ring(pa(0,.015),[.155,.155,.14],C.gold,[],"metal");
        b.ring(pa(0,.018,.005),[.143,.141,.133],p.mark,[.25,.81,side*.27],"lamp","lip");
        b.add("gem",0x8abac5,pa(0,.021,.028),[.057,.071,.054],[],"paint");
        b.ball(pa(.116,.102,.034),[.040,.038,.039],C.ivory,[],"lamp","bead");
      }else if(id==="fft"){
        const wingPoints=[[-.072,-.128],[-.063,.061],[.152,.195],[.132,.063],[.032,-.004],[.118,-.022],[.061,-.105]];
        const wing=tile(T,wingPoints.map(([dx,dy])=>[side*dx,dy]),.04);
        b.add(wing,0x447471,pa(0,.007),[1,1,1]);b.add(wing,p.mark,pa(.010,.026,.024),[.65,.67,.30],[],"lamp");
        b.rod(pa(-.037,-.104,.03),pa(.115,.142,.03),.012,trim,"metal");
      }else{
        for(let i=0;i<4;i++){const xoff=(i-1.5)*.065,hh=.102+.042*i;
          b.box(pa(xoff,-.090+hh*.5),[.062,hh,.078],i%2?0x82718e:0x6a647d);
          b.box(pa(xoff,-.085+hh,.010),[.065,.040,.082],i%2?p.mark:C.ivory,[],"lamp")}
        b.rod(pa(-.146,-.109),pa(.149,-.109),.021,trim,"metal");
      }
    }
    if(third){
      b.path([[-.172,.455,.068],[-.109,.417,.149],[0,.380,.183],[.105,.418,.152],[.166,.447,.081]],.022,C.gold,"metal");
      b.add("gem",p.mark,[0,.376,.191],[.039,.046,.025],[],"lamp");
    }
  }
  function buildTorso(b,id,p,rank){
    const T=b.lib.T,stock=id==="guard"?1.12:1;
    const coat=profile(T,[[.006,.045],[.189,.047],[.206,.074],[.177,.232],[.189,.349],[.157,.431],[.09,.454],[.002,.455]]);
    b.add(coat,p.coat,[0,0,0],[stock,1,.84]);b.add(cape(T),p.cape,[0,0,-.007],[stock,1,1]);
    b.ball([0,.466,0],[.095,.087,.091],p.skin);
    b.ball([0,.444,.024],[.159,.073,.137],p.scarf,[.02,.03,-.08]);
    b.ball([-.098,.417,.104],[.069,.051,.055],p.scarf,[.2,.1,-.34]);
    b.add(tile(T,[[-.036,.095],[.030,.072],[.034,-.055],[.006,-.10],[-.029,-.068]],.015),p.scarf,[-.10,.344,.146],[1,1,1],[.07,.2,-.16]);
    b.add(profile(T,[[.18,.185],[.184,.186],[.18,.223],[.176,.224]]),C.strap,[0,0,0],[stock,1,.89]);
    b.box([0,.206,.16],[.074,.053,.024],C.gold,[0,0,0],"metal");b.box([0,.206,.175],[.049,.027,.014],C.leather);
    b.path([[-.129,.473,.032],[-.086,.414,.135],[.019,.292,.166],[.137,.192,.149]],.018,C.leather);
    b.rod([-.054,.381,.157],[-.034,.361,.166],.021,C.gold,"metal");
    for(let i=0;i<3;i++)b.ball([.042,.117+i*.081,.155],[.013,.012,.01],C.gold,[],"metal","bead");
    b.box([-.203,.156,.062],[.127,.134,.081],C.hide,[0,.27,.01]);
    b.box([-.201,.196,.094],[.137,.062,.049],C.leather,[0,.27,.04]);
    b.box([-.194,.182,.119],[.024,.028,.011],C.gold,[0,.27,0],"metal");
    b.box([.03,.294,-.201],[.245,.268,.12],C.hide);
    b.box([.03,.39,-.246],[.254,.079,.062],C.canvas);
    b.box([-.045,.284,-.265],[.026,.218,.022],C.strap);
    b.box([.105,.284,-.265],[.026,.218,.022],C.strap);
    if(id==="pole"||id==="fir")for(let i=0;i<2;i++){
      const x=-.136-i*.038;b.rod([x,.164,-.207],[x-.042,.551+i*.045,-.175],.023,C.canvas);
      b.ball([x-.042,.556+i*.045,-.175],[.027,.016,.027],C.gold,[],"metal","bead");
    }
    if(rank>=2){
      b.rod([.17,.20,-.17],[.185,.50,-.15],.025,C.brass,"metal");
      b.ball([.184,.508,-.148],[.031,.031,.031],p.mark,[],"lamp","bead");
      b.ball([.155,.402,.090],[.034,.04,.028],C.gold,[],"metal");
    }
    if(rank===3){
      b.rod([.16,.42,-.165],[.228,.574,-.157],.012,C.gold,"metal");
      b.rod([.16,.42,-.165],[.107,.579,-.178],.012,C.gold,"metal");
      for(const [x,y] of [[.229,.575],[.107,.582]])b.ball([x,y,-.166],[.019,.026,.019],p.mark,[],"lamp","bead");
      b.ball([.155,.404,.117],[.021,.019,.012],p.mark,[],"lamp","bead");
    }
    surveyRig(b,id,p,rank);
  }
  function buildLeg(b,x,id){
    const pant=id==="prism"?0x675b54:id==="codec"?0x595268:0x405363;
    b.ball([0,-.082,.005],[.099,.142,.105],pant,[.05,0,x*.11]);
    b.ball([0,-.185,.021],[.083,.111,.086],pant);
    b.box([0,-.261,.001],[.169,.174,.161],C.leather);
    b.box([0,-.339,.04],[.181,.125,.235],C.leather,[.03,0,0]);
    b.box([0,-.385,.049],[.188,.050,.244],C.rubber);
    b.box([0,-.23,.084],[.140,.029,.019],C.hide);
    b.box([x*.061,-.23,.085],[.038,.03,.027],C.gold,[],"metal");
    for(let i=0;i<2;i++)b.rod([-.039,-.264-i*.027,.084],[.042,-.271-i*.027,.087],.007,C.canvas);
  }
  function face(b,id,p){
    const beard=id==="guard", skin=p.skin;
    b.ball([0,.207,.014],[beard?.316:.293,beard?.253:.268,.253],skin,[],"paint","round");
    for(const sign of [-1,1]){
      b.ball([sign*.278,.202,.009],[.045,.066,.04],skin);
      b.ball([sign*.30,.200,.035],[.019,.034,.017],C.ear);
      if(["pole","fft","notch"].includes(id))b.ball([sign*.304,.149,.027],[.015,.023,.015],C.gold,[],"metal","bead");
      const ey=beard?.207:.199, rx=beard?.051:.059, ry=beard?.050:.074,rot=[0,sign*.38,sign*.045];
      if(id==="fft"&&sign<0)b.path([[-.160,.192,.230],[-.123,.213,.251],[-.100,.218,.263],[-.060,.199,.269]],.010,C.ink);
      else{
        b.ball([sign*.108,ey,.251],[rx,ry,.019],C.ink,rot);
        b.ball([sign*.109,ey-.005,.261],[rx*.83,ry*.82,.012],0xfff3d9,rot);
        b.ball([sign*.105,ey-.003,.271],[rx*.54,ry*.70,.009],p.eye,rot);
        b.ball([sign*.104,ey+.004,.277],[rx*.28,ry*.44,.006],0x372f33,rot);
        b.ball([sign*.106-.009,ey+.022,.281],[.008,.012,.005],C.white,rot,"lamp","bead");
      }
      b.path([[sign*.067,ey+.092,.249],[sign*.115,ey+.10,.232],[sign*.156,ey+.084,.213]],beard?.013:.008,p.hair);
      if(!beard)b.ball([sign*.172,.141,.219],[.042,.018,.006],C.blush,[.02,sign*.63,.04]);
    }
    b.ball([0,.155,.273],[beard?.030:.019,beard?.023:.017,.023],skin);
    if(id==="fft"||id==="codec"){
      const smile=[[-.043,.014],[.004,.011],[.041,.018],[.029,-.007],[.007,-.022],[-.011,-.022],[-.030,-.011]];
      b.add(tile(b.lib.T,smile,.005),0x8f5051,[.002,.117,.250],id==="fft"?[1.08,1.1,1]:[.86,.88,1],[-.24,0,.03]);
      b.rod([-.023,.129,.255],[.024,.132,.255],.005,C.ivory);
    }else b.path([[-.034,.117,.245],[-.017,.109,.250],[.005,.108,.250],[.034,.120,.246]],.007,C.mouth);
    if(beard){
      const outline=[[-.224,.153],[-.194,.088],[-.118,.047],[-.02,.015],[.113,.033],[.196,.082],[.223,.146]];
      for(const [x,y] of outline){const z=.215-.48*Math.abs(x);b.ball([x,y,z],[.069,.045,.034],p.hair,[.10,x*1.2,x*.7])}
      b.ball([-.028,.136,.251],[.034,.012,.013],p.hair,[0,0,-.20]);b.ball([.031,.136,.250],[.032,.012,.013],p.hair,[0,0,.21]);
    }
  }
  function glasses(b,p,forehead=false){
    const y=forehead?.386:.201,z=forehead?.192:.283,r=forehead?.072:.076,thick=forehead?"ring":"lip";
    if(forehead)b.ring([0,.373,0],[.293,.266,.13],C.leather,[HALF,.00,.02],"paint",thick);
    for(const sign of [-1,1]){
      const rot=[forehead?-.42:0,sign*.30,sign*.09];
      b.ring([sign*.090,y,z],[r,r*.88,r],C.brass,rot,"metal",thick);
      if(forehead){
        b.ball([sign*.09,y+.002,z-.003],[r*.84,r*.74,.024],0x426b76,rot,"metal");
        b.rod([sign*.09-.019,y+.017,z+.021],[sign*.09+.012,y+.036,z+.008],.007,0xc7deda,"lamp");
      }
    }
    b.rod([-.027,y+.008,z+.005],[.027,y+.008,z+.005],.008,C.gold,"metal");
  }
  function hairAndHat(b,id,p){
    const T=b.lib.T;
    const capped=["clock","prism","lens","fir"].includes(id);
    b.add("hair",p.hair,[0,capped?.228:.242,-.005],[.311,capped?.235:.268,.263]);
    const side=id==="guard"?1.06:1;
    for(const sign of [-1,1]){
      strand(b,[sign*.189,.395,.116],[sign*.335,.293,.112],[sign*.26*side,.106,.128],.085,p.hair);
      strand(b,[sign*.227,.353,.089],[sign*.329,.173,.046],[sign*.241,.115,.089],.047,p.hairLight);
    }
    const fringe=id==="fft"?1.12:1;
    for(let k=0;k<5;k++){
      const x=(k-2)*.087,tilt=id==="prism"||id==="pole"?-.042:.052;
      const y=.238+Math.abs(k-2)*.022+(k%2)*.023;
      strand(b,[x-.032,capped?.399:.426,.113],[x+.003,capped?.343:.357,.249-Math.abs(x)*.22],[x+tilt,y,.249-Math.abs(x)*.25],(.068+(k%2)*.008)*fringe,k%3===0?p.hairLight:p.hair);
    }
    if(["pole","lens","prism","codec"].includes(id)){
      const length=id==="pole"?.23:id==="lens"?.15:.074;
      for(const sign of [-1,1])strand(b,[sign*.194,.30,-.125],[sign*.307,.085,-.164],[sign*.225,-length,-.10],.113,p.hair,.76);
    }
    if(id==="clock"){
      b.add("hood",p.coat,[0,.224,-.069],[.349,.328,.296],[-.11,0,.045]);
      for(const sign of [-1,1]){
        const edge=[];
        for(let k=0;k<=9;k++){
          const a=sign*k/9*2.36,u=1+.97*(1-Math.cos(a));
          edge.push([.349*Math.sin(a)*Math.sin(u),.222+.327*Math.cos(u),-.054+.30*Math.cos(a)*Math.sin(u)]);
        }
        b.path(edge,.015,p.cape);b.rod([sign*.204,.257,.188],[sign*.254,.318,.120],.009,C.gold,"metal");
      }
      b.path([[-.185,.411,.126],[-.26,.344,.120],[-.298,.247,.128],[-.308,.156,.090],[-.267,.084,.091]],.018,p.cape);
      b.path([[-.262,.333,.119],[-.297,.244,.131],[-.303,.178,.107]],.006,C.canvas);
      b.ball([0,.262,-.31],[.188,.171,.109],p.coat,[.2,0,.05]);
    }else if(id==="prism"){
      const knit=0xe88c4d,light=0xffb26c;
      b.add("hat",knit,[0,.362,-.027],[.312,.203,.270],[.03,0,-.10]);
      b.add(profile(T,[[.267,.334],[.315,.339],[.317,.385],[.29,.399]]),knit,[0,0,-.015],[1,1,.87],[.01,0,-.09]);
      for(let i=0;i<21;i++){
        const a=i/21*TAU;b.rod([Math.sin(a)*.314,.344,Math.cos(a)*.269-.012],[Math.sin(a+.012)*.315,.382,Math.cos(a+.012)*.273-.015],.0048,light);
      }
      b.box([-.195,.377,.200],[.076,.044,.016],C.canvas,[0,-.56,-.10]);
      b.ball([-.231,.235,-.177],[.125,.123,.108],p.hairLight,[.04,0,-.4]);
    }else if(id==="notch"){
      for(const sign of [-1,1]){
        b.ball([sign*.251,.364,-.112],[.139,.127,.126],p.hairLight);
        b.ring([sign*.256,.36,-.089],[.113,.096,.106],p.hair,[.12,sign*.32,sign*.5],"paint","lip");
        strand(b,[sign*.291,.32,-.125],[sign*.375,.18,-.105],[sign*.268,.113,-.071],.049,p.hairLight);
      }
      b.rod([-.237,.352,.092],[-.167,.335,.190],.012,C.gold,"metal");glasses(b,p,false);
    }else if(id==="fft"){
      glasses(b,p,true);
      strand(b,[-.09,.418,-.02],[-.035,.577,-.038],[.089,.529,-.035],.049,p.hairLight);
    }else if(id==="guard"){
      for(let i=0;i<7;i++){const a=(i-3)*.48;b.ball([Math.sin(a)*.239,.386+(i%2)*.029,.110+Math.cos(a)*.066],[.102,.099,.088],i%3?p.hair:p.hairLight,[.13,a,.43])}
      strand(b,[.02,.427,.087],[.11,.576,.028],[.167,.48,.12],.059,p.hair);
    }else if(id==="pole"){
      b.ball([-.236,.257,-.127],[.117,.119,.1],p.hair);
      b.ring([-.261,.248,-.043],[.055,.067,.05],C.brass,[0,-.63,.18],"metal");
      b.rod([-.261,.29,-.12],[-.208,.41,-.07],.011,C.gold,"metal");
      strand(b,[-.240,.235,-.129],[-.392,-.119,-.183],[-.325,-.381,-.045],.085,p.hairLight,.78);
      strand(b,[-.081,.46,-.03],[-.159,.576,-.102],[.030,.54,-.049],.029,p.hair);
    }else if(id==="lens"||id==="fir"){
      const cap=id==="lens"?0xddd7ba:0x7b967b;
      b.add("hat",cap,[0,.367,-.038],[.32,.15,.267],[.09,0,id==="fir"?.16:-.07]);
      b.ball([0,.363,.188],[.25,.032,.167],id==="lens"?C.navy:C.hide,[-.06,0,-.035]);
      b.ball([-.003,.408,.23],[.033,.032,.01],C.gold,[],"metal");
      if(id==="lens")b.box([-.21,.351,.135],[.052,.028,.03],C.gold,[0,-.40,-.16],"metal");
    }else if(id==="codec"){glasses(b,p,true)}
  }
  function buildArm(b,side,p,id){
    const armCase=id==="guard"?1.13:1;
    b.ball([side*.010,-.062,.005],[.087*armCase,.111,.091],p.coat,[.06,0,side*.12]);
    b.rod([side*.019,-.102,.010],[side*.055,-.188,.084],.064*armCase,p.coat);
    b.ball([side*.052,-.174,.084],[.067,.071,.071],p.coat);
    b.rod([side*.054,-.178,.09],[side*.054,-.174,.184],.053*armCase,p.cape);
    b.rod([side*.054,-.173,.155],[side*.056,-.171,.177],.058*armCase,C.hide);
    b.ball([side*.056,-.168,.192],[.048,.047,.050],p.skin);
    b.ball([side*.022,-.149,.200],[.024,.025,.030],p.skin);
    b.ball([side*.077,-.058,.047],[.027,.035,.015],C.canvas,[0,side*.44,0]);
  }
  function buildTail(b,id,p){
    const T=b.lib.T;
    const tail=id==="codec"||id==="pole"?.31:id==="prism"?.21:.155;
    const g=tile(T,[[0,.015],[-.063,.017],[-.09,-.038],[-.104,-tail*.8],[-.086,-tail],[-.055,-tail*.82],[-.027,-tail*.91],[-.009,-.12]],.014);
    b.add(g,p.scarf,[0,0,0],[1,1,1],[.70,-.16,-.21]);
    b.add(g,p.scarf,[.016,-.005,-.02],[.78,.78,.9],[.95,.21,.30]);
  }
  function ringFace(b,center,r,c,thickness="ring"){
    b.ring(center,[r,r,r],c,[0,0,0],"metal",thickness);
  }
  function weaponShape(b,id,p,rank){
    const T=b.lib.T,glow=p.mark;
    let nozzle=[.03,.13,.20],focal=[.02,.13,.09];
    const ring=(pt,r,col,rot=[0,0,0],thin="ring")=>b.ring(pt,[r,r,r],col,rot,"metal",thin);
    if(id==="clock"){
      const x=.02,y=.145,z=.038,r=.167;focal=[x,y,z];
      b.add("barrel",C.brass,[x,y,z],[r,.05,r],[HALF,0,0],"metal");
      b.ball([x,y,z+.032],[r*.91,r*.91,.022],C.ivory);ringFace(b,[x,y,z+.047],r*.95,C.gold);
      for(let k=0;k<12;k++){const a=k/12*TAU,len=k%3?.009:.021;b.rod([x+Math.sin(a)*(.129-len),y+Math.cos(a)*(.129-len),z+.055],[x+Math.sin(a)*.129,y+Math.cos(a)*.129,z+.055],k%3?.0038:.0058,C.ink)}
      b.rod([x,y,z+.057],[x+.056,y+.067,z+.061],.009,C.ink);b.rod([x,y,z+.062],[x-.046,y+.026,z+.062],.007,C.leather);
      b.ball([x,y,z+.068],[.013,.013,.009],C.brass,[],"metal");ring([x,y+.205,z],.034,C.brass);
      b.rod([x,y+.153,z],[x,y+.185,z],.022,C.brass,"metal");nozzle=[x,y,z+.082];
    }else if(id==="lens"){
      const x=.01,y=.108,z=.062;focal=[x,y,z];
      b.rod([-.02,-.058,0],[x,.107,.055],.030,C.brass,"metal");
      const dish=profile(T,[[.002,-.06],[.048,-.055],[.116,-.025],[.189,.044],[.193,.053],[.187,.060],[.110,-.013],[.046,-.042],[.001,-.047]],28);
      b.add(dish,0xa7cbca,[x,y,z],[1,1,1],[1.20,.09,.07],"metal");ring([x,y+.020,z+.049],.19,C.gold,[.36,.10,.04],"lip");
      for(const a of [0,TAU/3,2*TAU/3])b.rod([x+.172*Math.cos(a),y+.160*Math.sin(a),z+.046],[x,y+.057,z+.182],.0075,C.bronze,"metal");
      b.ball([x,y+.055,z+.177],[.027,.027,.039],glow,[],"lamp");nozzle=[x,y+.056,z+.202];
    }else if(id==="prism"){
      const x=.02,y=.094,z=.058;focal=[x,y,z];
      b.box([x,y-.051,z],[.30,.043,.22],C.brass,[],"metal");
      const vert=new Float32Array([
        -.151,-.040,.077,.147,-.040,.077,.006,.218,.047,
        .006,.218,.047,.147,-.040,.077,.105,-.043,-.098,
        -.151,-.040,.077,.006,.218,.047,.105,-.043,-.098,
        -.151,-.040,.077,.105,-.043,-.098,.147,-.040,.077
      ]);
      const cs=[0xa6f0de,0xc9b2f6,0x8eb9e8,0x6ca7ac];
      for(let i=0;i<4;i++){const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(vert.slice(i*9,i*9+9),3));g.computeVertexNormals();b.add(g,cs[i],[x,y,z])}
      const peak=[x+.006,y+.218,z+.047];
      for(const u of [[x-.151,y-.040,z+.077],[x+.147,y-.040,z+.077],[x+.105,y-.043,z-.098]])b.rod(u,peak,.006,C.white,"lamp");
      nozzle=[x+.07,y+.066,z+.085];
      if(rank>=2){
        const third=rank===3;
        b.box([x+.135,y-.044,z-.012],[third?.42:.31,.051,.165],C.navy,[],"paint");
        b.rod([x-.09,y-.022,z+.078],[x+(third?.34:.265),y-.022,z+.078],.018,C.gold,"metal");
        spectralPrism(b,[x+.184,y+.09,z+.014],[.212,third?.34:.285,.27],[.04,.25,-.21],0xae80b9,0xffe1ac,0xccafea);
        if(third){
          spectralPrism(b,[x+.290,y+.063,z-.045],[.155,.25,.228],[.05,.13,-.48],0x6fa59c,0xbaffcf,0x7ddcce);
          b.box([x+.246,y-.021,z-.034],[.148,.04,.142],C.brass,[],"metal");
        }
      }
    }else if(id==="guard"){
      const x=-.012,y=.11,z=.04;focal=[x,y,z];
      const outline=[[-.211,.167],[-.103,.182],[0,.221],[.116,.174],[.211,.156],[.201,-.038],[.145,-.122],[0,-.216],[-.135,-.146],[-.205,-.053]];
      b.add(tile(T,outline,.032),C.gold,[x,y,z],[1,1,1],[],"metal");
      b.add(tile(T,outline,.022),0x8c745a,[x,y,z+.026],[.91,.90,1]);
      b.path([[-.157,-.01,.087],[-.157,.211,.087]],.006,C.ivory);
      b.path([[-.157,-.009,.087],[.155,-.009,.087]],.006,C.ivory);
      b.path([[-.145,.183,.094],[-.078,.183,.094],[-.026,.174,.094],[.005,.151,.094],[.049,.092,.094],[.087,.052,.094],[.144,.046,.094]],.009,glow,"lamp");
      for(const [px,py] of [[-.169,.135],[.165,.137],[0,-.161]])b.ball([x+px,y+py,z+.055],[.013,.013,.007],C.gold,[],"metal","bead");
      nozzle=[.10,.177,.122];
    }else if(id==="notch"){
      const x=.053,y=.16,z=.025;focal=[x,y,z];
      b.rod([.006,-.035,.015],[x,y-.15,z],.034,C.brass,"metal");
      ring([x,y,z],.172,0x9262bb);b.ring([x,y,z+.023],[.161,.161,.161],glow,[],"lamp","lip");
      for(let i=0;i<18;i++){
        const a=i/18*TAU,xx=x+.174*Math.sin(a),yy=y+.174*Math.cos(a);
        b.ball([xx,yy,z+.009],[i%3?.013:.023,.030,.026],i%3?0xbdaeef:C.gold,[0,0,-a],"metal","bead");
      }
      b.rod([x-.039,y+.16,z],[x-.034,y+.208,z],.015,C.brass,"metal");
      nozzle=[x,y,z+.052];
    }else if(id==="fir"){
      const x=.032,y=.15,z=.058;focal=[x,y,z];
      b.rod([x,-.078,.025],[x,.35,z],.026,C.brass,"metal");
      for(let j=0;j<5;j++){
        const yy=.024+j*.064,span=.095+(j<3?j:4-j)*.039;
        b.rod([x-span,yy,z],[x+span,yy,z],.013,j===2?C.gold:C.silver,"metal");
        for(const s of [-1,1])b.ball([x+s*span,yy,z],[.022,.031,.020],j%2?glow:C.canvas,[] ,j%2?"lamp":"paint","bead");
      }
      b.ball([x,.36,z],[.025,.028,.025],glow,[],"lamp","bead");nozzle=[x,.36,z+.008];
    }else if(id==="pole"){
      const x=.045,y=.167,z=.052;focal=[x,y,z];
      b.rod([0,-.061,.025],[x,.016,z],.030,C.brass,"metal");
      ring([x,y,z],.183,C.gold);ring([x,y,z],.157,0xa7cecd,[.20,.90,.23],"lip");
      ring([x,y,z],.161,C.brass,[.99,-.22,-.38],"lip");
      b.path([[x-.137,y,z+.052],[x+.135,y,z+.052]],.0055,C.canvas);
      b.path([[x,y-.138,z+.051],[x,y+.137,z+.051]],.0055,C.canvas);
      for(const [dx,dy] of [[-.075,.059],[.06,-.03]]){
        b.rod([x+dx-.018,y+dy-.018,z+.082],[x+dx+.018,y+dy+.018,z+.082],.0064,glow,"lamp");
        b.rod([x+dx+.018,y+dy-.018,z+.082],[x+dx-.018,y+dy+.018,z+.082],.0064,glow,"lamp");
      }
      b.ball([x+.087,y+.079,z+.034],[.022,.022,.022],C.gold,[],"metal");
      nozzle=[x,y,z+.115];
    }else if(id==="fft"){
      const x=.044,y=.213,z=.025;focal=[x,y,z];
      b.rod([-.03,-.13,-.02],[x+.005,.42,z],.022,C.brass,"metal");
      for(const sign of [-1,1]){
        const wing=[ [sign*.012,0],[sign*.022,.13],[sign*.166,.207],[sign*.146,.093],[sign*.066,.009],
                     [sign*.146,-.021],[sign*.112,-.106],[sign*.021,-.050] ];
        b.add(tile(T,wing,.020),0x334d59,[x,y,z]);
        for(const [wx,wy,hh] of [[.094,.127,.053],[.122,.164,.033],[.097,-.045,.026]])b.ball([x+sign*wx,y+wy,z+.018],[.018,hh,.009],wx>.11?C.gold:glow,[0,0,-sign*.67],"lamp","bead");
        b.rod([x,y+.069,z],[x+sign*.044,y+.153,z],.006,C.gold,"metal");
      }
      b.ball([x,y+.014,z+.020],[.024,.088,.027],C.gold,[],"metal");nozzle=[x,y+.16,z+.057];
    }else{
      const x=.036,y=.116,z=.066;focal=[x,y,z];
      b.add("barrel",C.brass,[x,y,z],[.099,.345,.099],[0,0,HALF],"metal");
      b.box([x,y,z+.069],[.285,.114,.062],0x403e58,[0,0,0]);
      const q=[];for(let i=0;i<5;i++){const xx=x-.114+i*.043,yy=y-.026+i*.012;q.push([xx,yy,z+.106],[xx+.035,yy,z+.106])}
      b.path(q,.006,glow,"lamp");
      for(const sign of [-1,1]){
        ring([x+sign*.15,y,z],.103,C.gold,[0,HALF,0]);
        b.box([x+sign*.109,y+.093,z],[.028,.035,.039],C.canvas);
      }
      nozzle=[x+.142,y,z+.09];
    }
    if(rank>=2){
      const [x,y,z]=focal;b.ball([x-.095,y+.08,z-.018],[.028,.032,.028],C.gold,[],"metal");
      if(rank===3){b.rod([x-.095,y+.08,z-.018],[x-.148,y+.136,z-.018],.009,C.gold,"metal");b.ball([x-.149,y+.143,z-.018],[.017,.024,.016],glow,[],"lamp","bead")}
    }
    return nozzle;
  }
  function build(lib,id,rank){
    const p=look[id],parts={};
    function piece(name,fn){const b=new Batch(lib);fn(b);parts[name]=b.finish()}
    piece("torso",b=>buildTorso(b,id,p,rank));
    piece("head",b=>{face(b,id,p);hairAndHat(b,id,p)});
    piece("leftLeg",b=>buildLeg(b,-1,id));piece("rightLeg",b=>buildLeg(b,1,id));
    piece("leftArm",b=>buildArm(b,-1,p,id));piece("rightArm",b=>buildArm(b,1,p,id));
    piece("scarf",b=>buildTail(b,id,p));
    let nozzle;piece("instrument",b=>{nozzle=weaponShape(b,id,p,rank)});
    return {parts,nozzle};
  }
  function create(T,role,level=1){
    const id=Object.prototype.hasOwnProperty.call(look,role)?role:"clock",rank=clamp(Math.floor(Number(level)||1),1,3);
    const lib=library(T),key=id+"/"+rank;
    if(!lib.models.has(key))lib.models.set(key,build(lib,id,rank));
    const model=lib.models.get(key),root=new T.Group();root.name="crew-"+id;
    function joint(name,parent,position,batchName){
      const group=new T.Group();group.name=name;parent.add(group);group.position.set(...position);
      if(batchName)for(const baked of model.parts[batchName]){
        const mesh=new T.Mesh(baked.geometry,baked.material);mesh.name=id+"-"+batchName;mesh.castShadow=baked.shadow;
        group.add(mesh);
      }
      return group;
    }
    const motion=joint("gait",root,[0,0,0]);
    const torso=joint("torso",motion,[0,.414,0],"torso");
    const head=joint("head",torso,[0,.557,.012],"head");
    const leftLeg=joint("left-leg",motion,[-.112,.410,0],"leftLeg");
    const rightLeg=joint("right-leg",motion,[.112,.410,0],"rightLeg");
    const leftArm=joint("left-arm",torso,[-.201,.389,.01],"leftArm");
    const rightArm=joint("right-arm",torso,[.201,.389,.01],"rightArm");
    const tail=joint("cape-tail",torso,[-.126,.449,-.09],"scarf");
    const instrument=joint("instrument",rightArm,[.055,-.166,.205],"instrument");
    const nozzle=joint("nozzle",instrument,model.nozzle);root.userData.tideId=id;
    const stridePhase=Object.keys(look).indexOf(id)*.67;
    const gesture={clock:.65,lens:1.05,prism:.83,guard:.62,notch:.94,fir:.88,pole:.95,fft:1.15,codec:.68}[id];
    function pose(time,opts={}){
      const t=Number(time)||0,aim=clamp(opts.aim,-PI,PI),wind=clamp(opts.wind),fire=clamp(opts.fire),cheer=clamp(opts.celebrate),step=clamp(opts.step);
      const pulse=Math.sin(t*2.6+stridePhase),sway=Math.sin(t*1.55+stridePhase),stride=Math.sin(t*8.4+stridePhase);
      motion.position.y=.024*Math.abs(stride)*step+cheer*.063*(.5+.5*Math.sin(t*9.5));
      torso.position.y=.414+.004*(1+pulse);
      torso.rotation.set(.013*sway+.12*wind-.15*fire,.26*aim-.26*wind+.34*fire,.025*sway+.052*cheer);
      head.rotation.set(.012*pulse+.078*wind-.11*fire,.30*aim+.055*sway-.10*fire,.031*sway+cheer*.09*Math.sin(t*7.2));
      leftLeg.rotation.x=.36*stride*step-.06*wind;rightLeg.rotation.x=-.36*stride*step+.04*fire;
      leftArm.rotation.set(-.04+.040*sway+.28*stride*step-.40*wind-.26*fire-.96*cheer,.03+.13*wind,-.06-.11*wind-.42*cheer);
      rightArm.rotation.set(-.16+.021*pulse-.22*stride*step+.25*wind-gesture*fire-.76*cheer,.085+aim*.12+.32*wind-.35*fire,.07+.14*wind+.12*fire+.46*cheer);
      tail.rotation.set(.11*Math.sin(t*3.3+stridePhase)+.36*wind+.34*fire+.20*step,-.14*sway,.13+.12*sway+.25*wind);
      instrument.rotation.set(.055+.10*wind-.11*fire,id==="guard"?-.16:-.09+.16*sway*.2, id==="notch"||id==="pole"?.044*sway+.64*fire:-.028*sway+.085*fire);
      if(id==="fft")instrument.rotation.z+=.17*Math.sin(t*3.6+stridePhase)+.25*wind;
      if(id==="prism")instrument.rotation.y+=.18*Math.sin(t*2.1+stridePhase)+.42*fire;
    }
    pose(0);return {root,nozzle,pose};
  }
  window.TideCrew=Object.freeze({create});
})();
