/* Tidewatch harbor diorama. Three.js r160, no models or texture downloads. */
(function () {
  "use strict";

  function create(THREE, scene) {
    const harbor = new THREE.Group();
    harbor.name = "Tidewatch Harbor";
    scene.add(harbor);
    const TAU = Math.PI * 2;
    const slots = [-4.6, -2.3, 0, 2.3, 4.6].map(x => ({ x, z: 3.45 }));
    const beacon = { x: 6.35, y: 3.18, z: -0.4 };
    const palette = {
      iron: "#26434a", soot: "#263638", teal: "#336d71", verdi: "#4b908a",
      brass: "#b7854f", brassLit: "#d8ad6e", brassShade: "#856449",
      cream: "#dfcfad", ivory: "#eddec0", coral: "#aa6550",
      darkWood: "#63483d", timber: "#8a6750", window: "#ffd391", light: "#ffe7a7",
      slate: "#596d74", grey: "#71858a", foam: "#a3d8c6", blue: "#467882"
    };
    const wood = ["#997453", "#a27b58", "#947052", "#ae8863", "#9c795a", "#8d6c53", "#a7805d"];
    const cliff = ["#586971", "#50656d", "#738186", "#687a80", "#51646b", "#82908d", "#586c74"];
    const rocks = ["#515f69", "#65737b", "#616b73", "#78868b", "#5e7377", "#697b7d"];
    const colorCache = new Map();
    let rngState = 127045;
    function random() {
      rngState = (Math.imul(rngState, 1664525) + 1013904223) >>> 0;
      return rngState / 4294967296;
    }
    function color(hex) {
      if (!colorCache.has(hex)) colorCache.set(hex, new THREE.Color(hex));
      return colorCache.get(hex);
    }
    function select(colors, index) {
      return Array.isArray(colors) ? colors[index % colors.length] : colors;
    }
    const plus = (a, b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
    const minus = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
    const times = (v, s) => [v[0]*s, v[1]*s, v[2]*s];
    const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
    function unit(v) { return times(v, 1 / (Math.hypot(...v) || 1)); }
    function turned(x, y, z, point, yaw) {
      const co = Math.cos(yaw), si = Math.sin(yaw);
      return [x + point[0]*co + point[2]*si, y + point[1], z - point[0]*si + point[2]*co];
    }

    // Bake hundreds of boards, rivets and lamp panes into three static draws.
    class Model {
      constructor() { this.parts = new Map(); }
      tri(a, b, c, hex, surface = "paint") {
        if (!this.parts.has(surface)) this.parts.set(surface, { positions: [], colors: [] });
        const data = this.parts.get(surface), rgb = color(hex);
        data.positions.push(...a, ...b, ...c);
        for (let i = 0; i < 3; i++) data.colors.push(rgb.r, rgb.g, rgb.b);
      }
      quad(a, b, c, d, shade, surface) {
        this.tri(a, b, c, shade, surface);
        this.tri(a, c, d, shade, surface);
      }
      sides(lower, upper, shades, surface) {
        for (let i = 0; i < lower.length; i++) {
          const j = (i + 1) % lower.length;
          this.quad(lower[i], lower[j], upper[j], upper[i], select(shades, i), surface);
        }
      }
      cap(points, center, shade, surface, reverse) {
        for (let i = 0; i < points.length; i++) {
          const j = (i + 1) % points.length;
          this.tri(center, points[reverse ? j : i], points[reverse ? i : j], shade, surface);
        }
      }
      box(x, y, z, w, h, d, shade, yaw = 0, surface = "paint") {
        const footprint = [[-w/2,-d/2],[-w/2,d/2],[w/2,d/2],[w/2,-d/2]];
        const level = dy => footprint.map(([u,v]) => turned(x,y,z,[u,dy,v],yaw));
        const lo = level(-h/2), hi = level(h/2);
        this.sides(lo, hi, shade, surface);
        this.quad(...hi, select(shade,0), surface);
        this.quad(lo[3],lo[2],lo[1],lo[0],select(shade,0),surface);
      }
      // Vertically stacked elliptical rings. One clipped-corner rim gives
      // the quay and deployment plates a solid silhouette at tablet scale.
      profile(x, y, z, levels, sides, shades, top, yaw = 0, surface = "paint") {
        let previous;
        levels.forEach(([dy,rx,rz], idx) => {
          const row = [];
          for (let i=0; i<sides; i++) {
            const a=TAU*i/sides+yaw;
            row.push([x+rx*Math.sin(a),y+dy,z+rz*Math.cos(a)]);
          }
          if (previous) this.sides(previous,row,shades,surface);
          if (idx===0 && rx>0 && rz>0) this.cap(row,[x,y+dy,z],select(shades,0),surface,true);
          if (idx===levels.length-1 && rx>0 && rz>0) this.cap(row,[x,y+dy,z],top||select(shades,0),surface,false);
          previous=row;
        });
      }
      slab(x,z,w,d,bottom,top,cut,shade,face,yaw=0,surface="paint") {
        const a=w/2, b=d/2, c=Math.min(cut,a*.8,b*.8);
        const shape=[[-a,-b+c],[-a,b-c],[-a+c,b],[a-c,b],[a,b-c],[a,-b+c],[a-c,-b],[-a+c,-b]];
        const ring=y=>shape.map(([u,v])=>turned(x,y,z,[u,0,v],yaw));
        const low=ring(bottom), high=ring(top);
        this.sides(low,high,shade,surface);
        this.cap(high,[x,top,z],face||select(shade,0),surface);
        this.cap(low,[x,bottom,z],select(shade,0),surface,true);
      }
      rod(a,b,r,shade,surface="metal",sides=6,rTop=r) {
        const delta=minus(b,a);
        if (Math.hypot(...delta)<.0001) return;
        const axis=unit(delta), u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])), v=cross(axis,u);
        const lo=[], hi=[];
        for(let i=0;i<sides;i++){
          const phi=TAU*i/sides, offset=plus(times(u,Math.cos(phi)),times(v,Math.sin(phi)));
          lo.push(plus(a,times(offset,r))); hi.push(plus(b,times(offset,rTop)));
        }
        this.sides(lo,hi,shade,surface);
        if(rTop>0)this.cap(hi,b,select(shade,0),surface);
        if(r>0)this.cap(lo,a,select(shade,0),surface,true);
      }
      cable(a,b,sag,r,shade,surface="metal",sections=8) {
        let last=a;
        for(let i=1;i<=sections;i++){
          const f=i/sections;
          const pt=plus(a,times(minus(b,a),f));
          pt[1]-=4*sag*f*(1-f);
          this.rod(last,pt,r,shade,surface,5);
          last=pt;
        }
      }
      ribbon(points,width,y,shade,surface="lamp",closed=true) {
        const n=points.length, last=closed?n:n-1;
        for(let i=0;i<last;i++){
          const [x,z]=points[i], [x1,z1]=points[(i+1)%n], dx=x1-x, dz=z1-z;
          const scale=width/(2*Math.max(.00001,Math.hypot(dx,dz))), px=-dz*scale, pz=dx*scale;
          this.quad([x+px,y,z+pz],[x1+px,y,z1+pz],[x1-px,y,z1-pz],[x-px,y,z-pz],shade,surface);
        }
      }
      geometry(surface) {
        const data=this.parts.get(surface), geometry=new THREE.BufferGeometry();
        geometry.setAttribute("position",new THREE.Float32BufferAttribute(data.positions,3));
        geometry.setAttribute("color",new THREE.Float32BufferAttribute(data.colors,3));
        geometry.computeVertexNormals();
        geometry.computeBoundingSphere();
        return geometry;
      }
    }
    const paint=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.84,metalness:.035,side:THREE.DoubleSide});
    const metal=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.53,metalness:.25,side:THREE.DoubleSide});
    const lamp=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
    const materials={paint,metal,lamp};
    const art=new Model();
    function install(model,group=harbor) {
      for(const name of model.parts.keys()){
        const mesh=new THREE.Mesh(model.geometry(name),materials[name]);
        mesh.name="Harbor "+name;
        mesh.receiveShadow=name!=="lamp";
        // The directional artwork and contact rings give the pieces shape
        // without rendering the entire pier into a mobile shadow map.
        group.add(mesh);
      }
    }

    const seaGeometry = new THREE.PlaneGeometry(100,90,92,76);
    seaGeometry.rotateX(-Math.PI/2);
    const seaUniforms = {
      uTime:{value:0},uSurge:{value:0},uDelivery:{value:0},
      deep:{value:color("#275366")}, shallows:{value:color("#388882")},
      channel:{value:color("#397c79")}, night:{value:color("#264258")},
      foam:{value:color("#a4d6c6")}, sunset:{value:color("#ffd7a0")}
    };
    const seaMaterial=new THREE.ShaderMaterial({
      uniforms:seaUniforms,extensions:{derivatives:true},vertexShader:`
        uniform float uTime, uSurge;
        varying vec2 vXZ;
        varying float vCrest;
        void main(){
          vec3 p=position;
          float t=uTime;
          float a=sin(.83*p.x+1.19*p.z+t*.79);
          float b=sin(-.49*p.x+1.72*p.z-t*.98);
          float c=sin(1.86*p.x+.62*p.z+t*.64);
          vCrest=.45*a+.32*b+.23*c;
          p.y+=vCrest*(.055+.090*uSurge);
          vXZ=p.xz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        uniform float uTime, uSurge, uDelivery;
        uniform vec3 deep, shallows, channel, night, foam, sunset;
        varying vec2 vXZ;
        varying float vCrest;
        void main(){
          vec2 p=vXZ; float t=uTime;
          float bay=1.-smoothstep(2.,12.,length(p*vec2(.55,.9)));
          float tide=.5+.5*sin(.33*p.x+.57*p.y+.70*sin(.51*p.x-.39*p.y));
          vec3 water=mix(deep,shallows,.23+.52*bay+.17*tide);
          float basin=1.-smoothstep(2.3,4.1,abs(p.y));
          water=mix(water,channel,.30*basin);
          float row=2.*clamp(floor((p.y+1.)*.5),-1.,1.);
          float railDistance=length(vec2(p.x-clamp(p.x,-6.68,5.96),p.y-row));
          float lane=1.-smoothstep(.35,.49,railDistance);
          water*=1.-.145*lane;
          water=mix(water,foam,.115*(1.-smoothstep(.0,.095,abs(railDistance-.47))));
          water=mix(water,night,.21*uSurge);
          water*=.97+.05*vCrest;
          float phase=.94*p.x+8.7*p.y+1.67*sin(.65*p.x-.44*p.y)+.60*sin(1.75*p.x+.23*t)+.76*t;
          float fine=(1.-smoothstep(.02,.19,abs(sin(phase))))*(1.-smoothstep(.32,.93,fwidth(phase)));
          float broken=smoothstep(.38,.85,sin(1.4*p.x-.73*p.y+.75*t)+.27*sin(2.9*p.y));
          float phase2=5.4*p.y+1.73*p.x-t*.35;
          float fine2=(1.-smoothstep(.02,.12,abs(sin(phase2)))) * smoothstep(.79,1.,sin(1.73*p.x+t*.34))*(1.-smoothstep(.24,.82,fwidth(phase2)));
          float reflection=exp(-.16*abs(p.x+2.8+.24*p.y))*smoothstep(-1.,8.,-p.y);
          water=mix(water,mix(foam,sunset,reflection*.84),clamp(fine*broken*(.16+.17*reflection+.08*uSurge)+fine2*.10,0.,.50));
          float glitter=pow(max(0.,sin(3.1*p.y+.55*p.x+.55*sin(.94*p.x)+t*.48)),17.)*smoothstep(-.2,.7,sin(1.56*p.x-.52*p.y));
          water=mix(water,sunset,.125*reflection*glitter);
          float socket=exp(-.48*length(p-vec2(6.35,-.4)));
          water+=sunset*socket*(.010+.043*uDelivery);
          gl_FragColor=vec4(water,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const sea=new THREE.Mesh(seaGeometry,seaMaterial);
    sea.position.y=-.34;
    sea.name="Sundown water";
    harbor.add(sea);

    function stone(x,z,rx,rz,height,colors=rocks,topShade="#798285",base=-.56,foamRim=false) {
      const n=7+Math.floor(random()*3), turn=random()*TAU;
      const bottom=[], shoulder=[], crown=[];
      for(let i=0;i<n;i++){
        const phi=turn+i*TAU/n, radius=.82+random()*.31;
        const u=rx*radius*Math.sin(phi), v=rz*radius*Math.cos(phi);
        bottom.push([x+u,base,z+v]);
        shoulder.push([x+u*.95,base+height*(.34+.18*random()),z+v*.95]);
        crown.push([x+u*(.55+.17*random()),base+height*(.74+.20*random()),z+v*.65]);
      }
      art.sides(bottom,shoulder,colors,"paint");
      art.sides(shoulder,crown,colors.slice(2).concat(colors.slice(0,2)),"paint");
      art.cap(crown,[x+.06*rx,base+height,z-.05*rz],topShade,"paint");
      if(foamRim) {
        const wake=shoulder.map(([u,y,v])=>[x+(u-x)*1.13,z+(v-z)*1.12]);
        art.ribbon(wake.slice(1,Math.min(6,n)),.018,-.244,"#79ada6","lamp",false);
      }
    }
    function distantRidge(x,z,radius,depth,height,colors) {
      const n=24, a=[], footHill=[], b=[], c=[];
      for(let i=0;i<=n;i++){
        const f=i/n, edge=Math.sin(Math.PI*f);
        const px=x+radius*(2*f-1), foot=z+.58*Math.sin(i*.99), bump=.57+.22*Math.sin(i*.57)+.28*random();
        a.push([px,-.57,foot]);
        footHill.push([px-.12,-.40+height*edge*(bump*.39),foot-depth*.17]);
        b.push([px-.16, -.43+height*edge*bump, z-depth*.50+.55*Math.sin(i*.67)]);
        c.push([px,-.54,z-depth]);
      }
      for(let i=0;i<n;i++){
        art.quad(a[i],a[i+1],footHill[i+1],footHill[i],select(colors,i+2),"lamp");
        art.tri(footHill[i],footHill[i+1],b[i+1],select(colors,i+1),"lamp");
        art.tri(footHill[i],b[i+1],b[i],select(colors,i),"lamp");
        art.quad(b[i],b[i+1],c[i+1],c[i],select(colors,i+3),"lamp");
      }
    }
    distantRidge(-7,-17,18,5.8,2.65,["#889099","#93909c","#95949d","#89909b","#9694a0"]);
    distantRidge(7,-13.6,11.8,3.9,1.85,["#667e85","#6d7986","#72858b","#647e83","#6f858c"]);
    distantRidge(-15,-8.8,8.5,4.4,1.55,["#72858c","#6b818b","#778994","#657f88"]);
    // A narrow rock shelf anchors the village just above the far waterline.
    stone(-3.86,-13.79,3.85,.58,.51,["#647b7a","#688280","#667a7d","#6a8281"],"#838d83",-.57,false);
    for(let i=0;i<7;i++){
      const x=-6.6+i*1.02+random()*.36;
      const z=-13.87+random()*.19, h=.12+random()*.22;
      art.box(x,-.20+h/2,z,.27,h,.24,"#8a8786");
      art.box(x,-.16+h/2,z+.125,.052,.046,.012,"#e6cf9e",0,"lamp");
    }
    // The stone cape sits past the final timing gate. Its rim stays clear of
    // the three lanes except at the receiving end.
    stone(6.75,-.95,1.42,1.43,.92,cliff,"#929b8d",-.64,true);
    stone(7.46,-1.80,.94,.86,.96,cliff,"#89978b",-.66,true);
    stone(7.63,-.05,.61,.56,.66,cliff,"#89918b",-.63,true);
    stone(7.84,-2.43,.48,.48,.60,cliff,"#89938b",-.61,true);
    for(const v of [[-7.3,-4.6,.94,.59,.68],[-6.7,-4.98,.72,.43,.60],[4.1,-4.65,.72,.43,.61],[5.02,-4.65,.42,.28,.46],[-9.25,2.08,.42,.28,.42],[8.5,1.52,.41,.28,.45],[8.9,1.15,.34,.24,.41],[-.1,-6.15,.51,.31,.43],[.48,-6.35,.28,.20,.35]]) {
      stone(...v,rocks,"#7b8582",-.53,true);
    }
    // Low dark islands and a small grove sit beyond the entrance, with no
    // tall foreground scenery between the camera and the five performers.
    stone(-8.24,-6.54,2.15,1.0,1.02,["#637a7b","#72817c","#65797c","#748583"],"#858d78",-.60,true);
    function pine(x,y,z,h) {
      art.rod([x,y,z],[x,y+h*.76,z],.033,"#665c4f","paint",5,.018);
      art.profile(x,y,z,[[h*.22,h*.23,h*.20],[h*.73,0,0]],6,["#496a61","#4b6d66","#59776a"],null,.24);
      art.profile(x,y,z,[[h*.45,h*.175,h*.15],[h,0,0]],6,["#52726b","#587a70","#739080"],null,.36);
    }
    [[-8.85,-6.59,.80],[-8.13,-6.83,1.02],[-7.57,-6.70,.83],[-7.10,-6.65,.65],[-8.58,-6.97,.93]].forEach(([x,z,h])=>pine(x,.06,z,h));

    // A small coastal cutter in the outer bay provides scale and a warm
    // accent at the otherwise open western side of the water.
    const sx=-9.47,sz=-2.82,sy=-.315;
    art.profile(sx,sy-.09,sz,[[0,.52,.13],[.17,.68,.20],[.22,.66,.195]],8,"#496568","#9c886c",Math.PI/2);
    art.rod([sx+.045,sy+.13,sz],[sx+.025,sy+1.18,sz],.021,"#886e53","paint",5,.013);
    art.tri([sx+.005,sy+1.12,sz],[sx-.49,sy+.29,sz+.033],[sx+.005,sy+.33,sz+.045],"#e7d4ac","paint");
    art.tri([sx+.063,sy+.93,sz],[sx+.51,sy+.32,sz-.018],[sx+.068,sy+.36,sz+.035],"#c98765","paint");
    art.rod([sx-.49,sy+.285,sz+.033],[sx+.015,sy+.325,sz+.05],.012,palette.brassShade,"paint",4);

    function deck(x,z,w,d,boardWidth,top) {
      art.slab(x,z,w+.08,d+.08,-.50,top-.095,.16,"#4d5553",palette.darkWood);
      const count=Math.ceil(w/boardWidth), pitch=w/count;
      for(let i=0;i<count;i++){
        const px=x-w/2+(i+.5)*pitch;
        art.box(px,top-.051,z,pitch-.015,.101,d-.055,wood[(i*3+Math.floor(random()*3))%wood.length]);
        if(i%3===1){
          const grain=.20+random()*.40, zz=z+d*(random()-.5)*.55;
          art.box(px-.059,top+.0018,zz,.014,.003,grain,"#86654f");
        }
        if(i%2===0 && d>1){
          for(const edge of [-1,1]){
            art.profile(px+.065,top+.002,z+edge*(d/2-.15),[[0,.021,.021],[.005,.021,.021]],6,"#526061",null,0,"metal");
          }
        }
      }
      art.box(x,top-.129,z+d/2-.003,w-.16,.076,.075,palette.brassShade,0,"metal");
      art.box(x,top-.132,z-d/2+.009,w-.16,.076,.069,palette.brassShade,0,"metal");
      for(let px=x-w/2+.36;px<x+w/2;px+=1.68){
        for(const dir of [-1,1]){
          const pz=z+dir*(d/2-.17);
          art.profile(px,-.98,pz,[[0,.11,.12],[.88,.12,.13]],7,"#624d43",null,.3);
          art.profile(px,-.43,pz,[[0,.128,.139],[.095,.128,.139]],7,palette.iron,null,.3,"metal");
        }
      }
    }
    deck(-.20,3.55,14.15,1.84,.305,-.085);
    deck(-1.25,-3.77,11.15,1.18,.31,-.055);
    deck(5.56,-3.62,2.24,1.0,.275,-.055);
    // Dark edges and wet stone at water level under the rear pier.
    for(let i=0;i<9;i++){
      const px=-6.01+i*1.24;
      art.slab(px,-3.72,1.19,.81,-.62,-.105,.105,i%3===1?"#68797b":"#75817f","#87928a");
    }
    function ellipse(x,z,rx,rz,n=36,start=0,span=TAU) {
      const pts=[];
      for(let i=0;i<=n;i++){
        const a=start+span*i/n;
        pts.push([x+Math.sin(a)*rx,z+Math.cos(a)*rz]);
      }
      return pts;
    }
    for(let i=0;i<slots.length;i++){
      const {x,z}=slots[i];
      art.slab(x,z,1.78,1.29,-.095,-.041,.23,palette.soot,palette.brass,0,"metal");
      art.slab(x,z,1.69,1.20,-.045,-.019,.218,palette.brassShade,palette.brassLit,0,"metal");
      art.slab(x,z,1.58,1.10,-.021,.005,.192,"#3e686a","#477775");
      art.ribbon(ellipse(x,z,.53,.35,28,-Math.PI*.69,Math.PI*1.38),.016,.009,"#91ac91","paint",false);
      art.ribbon([[x-.30,z+.47],[x+.30,z+.47]],.023,.009,palette.brassLit,"metal",false);
      for(const [dx,dz] of [[-.68,-.38],[.68,-.38],[-.68,.37],[.68,.37]]){
        art.profile(x+dx,.005,z+dz,[[0,.031,.031],[.012,.023,.023]],6,palette.brassLit,null,.21,"metal");
      }
      for(let j=0;j<=i;j++){
        const px=x+(j-i/2)*.087;
        art.box(px,-.063,z+.75,.043,.028,.09,palette.brassLit,0,"metal");
      }
    }
    function bollard(x,z,base=-.07) {
      art.profile(x,base,z,[[0,.138,.138],[.045,.138,.138],[.055,.074,.074],[.19,.071,.071],[.218,.102,.102],[.254,.092,.092]],8,palette.iron,palette.brass,.12,"metal");
    }
    function dockLamp(x,z,base=-.05,height=.63) {
      const scale=height/.63, y=(n)=>base+n*scale;
      art.profile(x,base,z,[[0,.12,.12],[.045,.12,.12],[.065,.073,.073],[.29*scale,.062,.062]],8,palette.iron,palette.brass,0,"metal");
      art.profile(x,y(.28),z,[[0,.092,.092],[.045,.096,.096]],6,palette.brass,null,.2,"metal");
      art.profile(x,y(.324),z,[[0,.083,.083],[.16*scale,.083,.083]],6,palette.window,null,.2,"lamp");
      for(let i=0;i<3;i++){
        const a=TAU*i/3+.2, px=x+.085*Math.sin(a), pz=z+.085*Math.cos(a);
        art.rod([px,y(.31),pz],[px,y(.51),pz],.009,palette.brassShade,"metal",4);
      }
      art.profile(x,y(.504),z,[[0,.119,.119],[.036*scale,.12,.12],[.084*scale,.04,.04],[.112*scale,.016,.016]],6,palette.iron,palette.brassLit,.2,"metal");
    }
    for(const p of [[-6.79,4.23],[-5.90,2.79],[5.82,4.20],[6.35,2.84],[-3.45,4.23],[3.45,4.23],[-5.37,-3.26],[.54,-3.28],[5.78,-3.29]]) bollard(...p);
    dockLamp(-6.75,3.43,-.076,.62); dockLamp(6.25,3.53,-.076,.61);
    dockLamp(-3.34,-3.27,-.04,.65); dockLamp(1.69,-3.25,-.04,.59);
    dockLamp(5.76,-3.64,-.04,.78);
    for(const [x1,x2] of [[-6.82,-5.83],[5.77,6.61]]){
      const z=4.27, h=.19;
      for(const x of [x1,x2]){
        art.rod([x,-.065,z],[x,h,z],.033,palette.brassShade,"metal",6);
        art.profile(x,h,z,[[0,.044,.044],[.041,.034,.034]],6,palette.brassLit,null,.2,"metal");
      }
      art.cable([x1,h-.024,z],[x2,h-.024,z],.084,.019,"#987a61","paint");
    }
    function ladder(x,z,high,low) {
      for(const s of [-1,1]){
        art.rod([x+s*.135,low,z+.04],[x+s*.135,high,z+.04],.024,palette.brass,"metal");
        art.rod([x+s*.135,high,z+.04],[x+s*.135,high+.04,z-.11],.024,palette.brass,"metal");
      }
      for(let y=low+.06;y<high;y+=.16)art.rod([x-.13,y,z+.038],[x+.13,y,z+.038],.018,palette.brassLit,"metal");
    }
    ladder(2.78,4.49,.07,-.65); ladder(-1.63,-3.16,.05,-.57);

    // Field station with a glazed chart room and a ribbed copper dish.
    const shedX=-5.35, shedZ=-3.83;
    art.slab(shedX,shedZ,2.04,1.30,-.13,.16,.095,"#607070","#9b9a83");
    art.box(shedX,.65,shedZ,1.86,.98,1.17,"#b4b09a");
    art.box(shedX,.24,shedZ,1.92,.13,1.21,palette.teal);
    for(const xx of [-.87,.87]){
      for(const zz of [-.55,.55])art.box(shedX+xx,.72,shedZ+zz,.085,1.01,.09,palette.teal);
    }
    const roof=(x,y,z)=>[shedX+x,y,shedZ+z];
    art.quad(roof(-1.08,1.10,.73),roof(1.08,1.10,.73),roof(1.08,1.48,-.02),roof(-1.08,1.48,-.02),"#568583","metal");
    art.quad(roof(-1.08,1.48,-.02),roof(1.08,1.48,-.02),roof(1.08,1.10,-.73),roof(-1.08,1.10,-.73),"#46747a","metal");
    for(const xx of [-.93,.93]){
      art.tri(roof(xx,1.1,-.59),roof(xx,1.48,-.02),roof(xx,1.1,.59),"#9b9d8d");
    }
    art.rod(roof(-1.10,1.48,-.02),roof(1.10,1.48,-.02),.034,palette.brass,"metal");
    art.box(shedX,1.093,shedZ+.72,2.18,.07,.059,palette.teal);
    for(let j=-3;j<=3;j++){
      const xx=j*.30;
      art.rod(roof(xx,1.495,-.024),roof(xx,1.115,.724),.012,palette.brassShade,"metal",5);
    }
    function frontWindow(x,y,z,w,h) {
      art.box(x,y,z,w+.074,h+.084,.065,palette.iron);
      art.box(x,y,z+.040,w,h,.025,"#eec893",0,"lamp");
      art.box(x+.05*w,y,z+.060,.025,h,.026,palette.teal);
      art.box(x,y-.09*h,z+.058,w,.022,.026,palette.teal);
      art.box(x,y-h/2-.025,z+.061,w+.10,.058,.12,palette.brassShade);
    }
    frontWindow(shedX-.36,.72,shedZ+.606,.75,.42);
    frontWindow(shedX+.38,.73,shedZ+.606,.47,.42);
    for(let i=0;i<3;i++) {
      const zz=shedZ-.36+.31*i;
      art.box(shedX+.947,.74,zz,.045,.38,.245,palette.iron);
      art.box(shedX+.972,.74,zz,.015,.30,.19,"#f1cc99",0,"lamp");
    }
    art.box(shedX-.99,.57,shedZ+.21,.30,.42,.44,"#718883");
    art.rod([shedX-.98,.77,shedZ+.22],[shedX-.98,1.36,shedZ+.22],.074,palette.brassShade,"metal");
    art.profile(shedX-.98,1.32,shedZ+.22,[[0,.109,.109],[.047,.109,.109],[.085,.045,.045]],8,palette.iron);
    // The parabola opens toward the camera and the sunset. A bronze rim,
    // narrow spokes and its feed horn remain visible even in a small view.
    const dishAt=[-5.78,1.85,-3.99], dishNormal=unit([.34,.65,.71]);
    const dishU=unit(cross([0,1,0],dishNormal)), dishV=cross(dishNormal,dishU);
    function dishPoint(r,a) {
      return plus(dishAt,plus(times(dishNormal,.30*r*r),plus(times(dishU,.74*r*Math.cos(a)),times(dishV,.74*r*Math.sin(a)))));
    }
    const dishFaces=["#b8bfaa","#c3c6b1","#a5b8aa","#bdc7b5"];
    for(let i=0;i<16;i++){
      const a=TAU*i/16, b=TAU*(i+1)/16;
      art.tri(dishAt,dishPoint(.48,a),dishPoint(.48,b),select(dishFaces,i),"paint");
      art.quad(dishPoint(.48,a),dishPoint(1,a),dishPoint(1,b),dishPoint(.48,b),select(dishFaces,i+1),"paint");
      art.rod(dishPoint(1,a),dishPoint(1,b),.022,palette.brass,"metal");
      if(i%2===0)art.rod(dishPoint(.17,a),dishPoint(.99,a),.009,"#8e9078","metal",4);
    }
    const focus = plus(dishAt,times(dishNormal,.72));
    for(const i of [1,6,11])art.rod(dishPoint(.84,TAU*i/16),focus,.014,palette.brassShade,"metal",5);
    art.rod(plus(focus,times(dishNormal,-.085)),plus(focus,times(dishNormal,.05)),.069,palette.iron,"metal",7,.031);
    art.rod([-5.78,1.28,-4.01],dishAt,.092,palette.iron,"metal",8,.073);
    for(const x of [-6.03,-5.52])art.rod([x,1.30,-4.0],dishAt,.038,palette.brassShade,"metal");

    function crate(x,y,z,w,h,d,yaw=0) {
      const at=(a,b,c)=>turned(x,y,z,[a,b,c],yaw);
      art.box(x,y+h/2,z,w,h,d,"#987958",yaw);
      for(const s of [-1,1]){
        for(const xx of [-.4,.4]){
          const p=at(xx*w,h/2,s*(d/2+.009));
          art.box(...p,.048,h+.016,.032,palette.darkWood,yaw);
        }
        art.rod(at(-.42*w,.055,s*(d/2+.02)),at(.42*w,h-.055,s*(d/2+.02)),.024,"#bd9869","paint",4);
        const p=at(0,h+.012,s*d*.34);
        art.box(...p,w+.015,.026,.037,"#b19067",yaw);
      }
    }
    crate(-6.64,-.05,-3.62,.60,.46,.48,-.08);
    crate(-4.04,-.04,-3.73,.54,.47,.45,.09);
    crate(-4.13,.43,-3.73,.39,.30,.35,-.06);
    crate(-3.51,-.04,-3.86,.48,.38,.43,-.18);
    crate(2.85,-.04,-3.83,.53,.39,.43,.12);
    crate(3.47,-.04,-3.67,.54,.47,.45,-.08);
    function barrel(x,z,y,scale=1) {
      const k=scale;
      art.profile(x,y,z,[[0,.14*k,.14*k],[.07*k,.17*k,.17*k],[.25*k,.18*k,.18*k],[.40*k,.149*k,.149*k]],10,
        ["#806950","#937657","#806650"],"#93785c");
      for(const h of [.075,.315])art.profile(x,y+h*k,z,[[0,.173*k,.173*k],[.031*k,.174*k,.174*k]],10,palette.iron,null,0,"metal");
    }
    barrel(-3.12,-3.85,-.05); barrel(4.05,-3.43,-.05,.90);
    // Open-frame derrick and hook. The hook and cargo remain on the rear quay.
    const crane=[2.25,-.02,-3.93];
    art.profile(crane[0],crane[1],crane[2],[[0,.26,.26],[.10,.26,.26],[.13,.16,.16]],8,palette.iron,palette.brass);
    art.rod([2.25,.08,-3.93],[2.25,1.46,-3.93],.077,palette.brassShade,"metal",7,.063);
    art.rod([2.25,.66,-3.93],[3.22,1.77,-3.92],.050,palette.brass,"metal",6);
    art.rod([2.25,1.60,-3.93],[3.22,1.77,-3.92],.034,palette.iron,"metal");
    art.rod([2.25,.85,-3.93],[2.25,1.60,-3.93],.054,palette.brass,"metal");
    art.cable([2.28,1.53,-3.92],[3.25,1.73,-3.92],.08,.012,palette.soot,"paint");
    art.rod([3.24,1.72,-3.92],[3.24,.63,-3.92],.012,palette.soot,"paint",5);
    art.rod([3.24,.63,-3.92],[3.31,.58,-3.92],.022,palette.brass,"metal");
    art.rod([3.31,.58,-3.92],[3.37,.66,-3.92],.022,palette.brass,"metal");
    for(const x of [-2.7,-1.35,.02,1.37]){
      art.rod([x,-.03,-4.26],[x,.43,-4.26],.034,palette.iron,"metal");
      art.profile(x,.42,-4.26,[[0,.045,.045],[.047,.028,.028]],7,palette.brassLit);
    }
    for(const [a,b] of [[-2.7,-1.35],[-1.35,.02],[.02,1.37]]) {
      art.cable([a,.41,-4.26],[b,.41,-4.26],.070,.013,palette.brassShade);
      art.cable([a,.24,-4.26],[b,.24,-4.26],.055,.012,palette.iron);
    }
    // Two brass signal glands route the dock cabling into the beacon base.
    art.cable([4.39,-.03,-3.32],[5.09,.01,-2.92],.044,.035,palette.iron,"metal",5);
    art.cable([5.09,.01,-2.92],[6.12,.12,-1.26],.040,.027,palette.brassShade,"metal",7);
    const bx=beacon.x, bz=beacon.z;
    art.profile(bx,-.17,bz,[[0,.87,.82],[.28,.85,.80],[.34,.73,.70]],12,cliff,"#b1b2a0",.12);
    art.profile(bx,.14,bz,[[0,.69,.68],[.12,.66,.65],[.16,.60,.59]],14,palette.brassShade,palette.cream,.12);
    art.profile(bx,.27,bz,[[0,.586,.586],[.25,.558,.558],[1.08,.466,.466],[2.40,.316,.316]],14,
      ["#d2c4a8","#ddcfb4","#d7cab2","#ddcfb5","#d4c5a7"],palette.cream,.12);
    art.profile(bx,1.30,bz,[[0,.475,.475],[.34,.438,.438]],14,["#4e7d7a","#568582","#65918b"],palette.verdi,.12);
    art.profile(bx,1.63,bz,[[0,.444,.444],[.055,.440,.440]],14,palette.brass,null,.12,"metal");
    art.profile(bx,.54,bz,[[0,.561,.561],[.080,.555,.555]],14,"#8f795e",null,.12);
    art.box(bx,.67,bz+.56,.26,.47,.047,palette.iron);
    art.box(bx,.65,bz+.59,.192,.39,.021,"#8d725b");
    art.box(bx+.057,.65,bz+.607,.028,.027,.012,palette.brassLit,0,"metal");
    art.profile(bx,.147,bz+.58,[[0,.25,.19],[.07,.25,.19]],8,"#a09177");
    for(const [y,phi,rad] of [[.99,.40,.504],[1.88,1.03,.411],[2.26,.17,.372]]){
      const x=bx+Math.sin(phi)*rad, z=bz+Math.cos(phi)*rad;
      art.box(x,y,z,.116,.236,.032,palette.iron,phi);
      art.box(x+.017*Math.sin(phi),y+.003,z+.017*Math.cos(phi),.074,.166,.018,palette.window,phi,"lamp");
    }
    art.profile(bx,2.63,bz,[[0,.336,.336],[.085,.438,.438],[.139,.478,.478],[.205,.477,.477]],14,palette.iron,palette.brass,.12,"metal");
    art.profile(bx,2.813,bz,[[0,.492,.492],[.043,.492,.492]],14,palette.brassLit,palette.brass,.12,"metal");
    // Balcony around the lantern room.
    const posts=[];
    for(let i=0;i<12;i++){
      const a=TAU*i/12+.12, px=bx+.454*Math.sin(a), pz=bz+.454*Math.cos(a);
      art.rod([px,2.858,pz],[px,3.035,pz],.014,palette.brassShade,"metal",5);
      posts.push([px,3.029,pz]);
    }
    for(let i=0;i<posts.length;i++)art.rod(posts[i],posts[(i+1)%posts.length],.018,palette.brassLit,"metal",5);
    art.profile(bx,2.86,bz,[[0,.273,.273],[.082,.295,.295]],10,palette.iron,palette.brass,.12,"metal");
    art.profile(bx,2.939,bz,[[0,.216,.216],[.20,.236,.236],[.40,.204,.204]],10,"#ffdba1","#ffe9bc",.12,"lamp");
    for(const yy of [3.015,3.078,3.143,3.209,3.273])
      art.profile(bx,yy,bz,[[0,.235,.235],[.015,.235,.235]],10,"#fff0bb",null,.12,"lamp");
    for(let i=0;i<8;i++){
      const a=TAU*i/8+.12, x=bx+.298*Math.sin(a), z=bz+.298*Math.cos(a);
      art.rod([x,2.94,z],[x,3.41,z],.019,palette.iron,"metal",5);
    }
    art.profile(bx,3.385,bz,[[0,.331,.331],[.048,.367,.367],[.089,.403,.403],[.13,.393,.393]],12,palette.iron,palette.brass,.12,"metal");
    art.profile(bx,3.49,bz,[[0,.413,.413],[.068,.368,.368],[.20,.205,.205],[.272,.072,.072]],12,["#7d705a","#947c58","#66776d"],palette.brass,.12,"metal");
    art.rod([bx,3.73,bz],[bx,3.94,bz],.033,palette.brass,"metal",6,.012);
    art.profile(bx,3.918,bz,[[0,.02,.02],[.033,.047,.047],[.09,0,0]],8,palette.brassLit,null,.12,"metal");

    const lanes=[-2,0,2];
    const laneRim=["#86bdb5","#a0c4b2","#9bb9ca"];
    function capsule(left,right,z,r) {
      const pts=[];
      const arc=(cx,start)=>{
        for(let i=0;i<=16;i++){
          const a=start+Math.PI*i/16;
          pts.push([cx+r*Math.cos(a),z+r*Math.sin(a)]);
        }
      };
      arc(right-r,-Math.PI/2); arc(left+r,Math.PI/2);
      return pts;
    }
    lanes.forEach((z,i)=>{
      const outline=capsule(-7.15,6.43,z,.47);
      art.ribbon(outline,.080,-.163,"#417e79","paint");
      art.ribbon(outline,.034,-.157,laneRim[i],"lamp");
      const center=[[-6.54,z],[-6.35,z],[-6.16,z],[-5.97,z]];
      for(let j=0;j<center.length;j++){
        const [x,zz]=center[j];
        art.ribbon([[x-.092,zz-.074],[x,zz],[x-.092,zz+.074]],.021,-.150,"#bad6bb","lamp",false);
      }
      // Narrow ceramic pins mark the beginning and end of a lane. Their
      // raised portions lie beside the signal rather than on its centerline.
      for(const x of [-6.76,5.81]){
        for(const side of [-1,1]){
          const zz=z+side*.46;
          art.profile(x,-.33,zz,[[0,.078,.078],[.223,.085,.085],[.276,.061,.061]],8,"#456566",palette.brassShade,.12,"metal");
          art.profile(x,-.061,zz,[[0,.059,.059],[.038,.053,.053]],8,palette.brassLit,null,.12,"lamp");
        }
      }
      // Small scale marks run along the quay side of each water lane.
      for(let j=0;j<11;j++){
        const x=-5.37+j*1.023;
        art.ribbon([[x,z+.493],[x,z+(j%3===0?.566:.537)]],.016,-.156,"#83a5a1","paint",false);
      }
    });
    function fender(x,z) {
      const chainTop=[x,.015,z-.065], center=[x,-.245,z+.067], y0=center[1];
      art.cable(chainTop,[x,y0+.13,z+.058],.015,.016,"#917d63","paint",4);
      for(let i=0;i<12;i++){
        const a=TAU*i/12,b=TAU*(i+1)/12;
        art.rod([x+Math.sin(a)*.14,y0+Math.cos(a)*.14,z+.078],[x+Math.sin(b)*.14,y0+Math.cos(b)*.14,z+.078],.047,"#344b50","paint",5);
      }
    }
    [-5.72,-2.55,.77,4.87].forEach(x=>fender(x,4.48));
    const mast=[-3.18,-.05,-4.21];
    art.rod(mast,[-3.18,2.18,-4.21],.042,palette.iron,"metal",7,.022);
    art.profile(-3.18,2.17,-4.21,[[0,.063,.063],[.064,0,0]],7,palette.brassLit,null,.12,"metal");
    art.cable([-3.18,1.77,-4.21],[-3.58,-.01,-4.05],.027,.012,palette.brassShade,"metal");
    install(art);

    const sockForm=new Model();
    for(let i=0;i<6;i++){
      const lo=i/6, hi=(i+1)/6;
      const flock=f=>[.97*f,-.20*f*f,-.056*f];
      sockForm.rod(flock(lo),flock(hi),.107-.064*lo,i%2===0?"#d88465":"#ece2bd","paint",9,.107-.064*hi);
    }
    const sockGeometry=sockForm.geometry("paint");
    sockGeometry.computeBoundingSphere();
    sockGeometry.boundingSphere.radius+=.22;
    const sock=new THREE.Mesh(sockGeometry,paint);
    sock.name="Striped wind pennant"; sock.position.set(-3.18,2.08,-4.21);
    sock.rotation.y=.36; harbor.add(sock);
    const sockPos=sockGeometry.getAttribute("position");
    const sockRest=new Float32Array(sockPos.array);
    sockPos.setUsage(THREE.DynamicDrawUsage);

    // All bobbing seamarks share a single instanced geometry and draw.
    const buoyArt=new Model();
    buoyArt.profile(0,0,0,[[0,.085,.085],[.06,.18,.18],[.18,.172,.172],[.23,.11,.11]],10,"#446963","#b5945e");
    buoyArt.profile(0,.207,0,[[0,.135,.135],[.10,.118,.118]],10,"#cea877","#c1a16a");
    buoyArt.profile(0,.30,0,[[0,.113,.113],[.201,.066,.066]],10,"#a86150","#b87859");
    buoyArt.profile(0,.396,0,[[0,.09,.09],[.055,.081,.081]],10,"#e2d4ac");
    buoyArt.profile(0,.48,0,[[0,.071,.071],[.121,.048,.048],[.16,.03,.03]],8,"#47635e","#b89a67");
    buoyArt.profile(0,.627,0,[[0,.046,.046],[.042,.051,.051],[.094,.030,.030]],8,"#ffe1a1","#f5db95");
    const seamarks=[[-7.65,-2.75,1.12],[-7.54,-.86,.86],[-7.82,1.48,.98],[-5.55,-5.36,.8],[3.52,-4.99,.79],[7.85,1.77,.95],[-7.47,4.55,.80],[-4.45,-6.62,.58]];
    const buoys=new THREE.InstancedMesh(buoyArt.geometry("paint"),paint,seamarks.length);
    buoys.name="Floating harbor seamarks";
    buoys.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    buoys.frustumCulled=false; harbor.add(buoys);
    // Timed guide lights travel along the outer rail so actors and incoming
    // signals retain the center of all three channels.
    const glowTick=new THREE.BoxGeometry(.205,.014,.042);
    const tickMaterial=new THREE.MeshBasicMaterial({color:0xffffff});
    const tickCount=4, ticks=new THREE.InstancedMesh(glowTick,tickMaterial,tickCount*lanes.length);
    for(let i=0;i<ticks.count;i++) ticks.setColorAt(i,color(["#9cd8be","#d7d8ab","#a8d1d8"][Math.floor(i/tickCount)]));
    ticks.name="Moving harbor guide lights"; ticks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    ticks.frustumCulled=false; harbor.add(ticks);
    // This is a projected lantern shaft, with opacity falling toward its
    // far end. The clear beam has depth testing and never masks the game.
    const beamPositions=[], beamOpacity=[];
    const ringPoint=(l,a)=>[l,Math.cos(a)*(.047+l*.049)-l*.018,Math.sin(a)*(.06+l*.092)];
    for(let i=0;i<12;i++){
      const a=TAU*i/12,b=TAU*(i+1)/12;
      for(const [l0,l1,alpha0,alpha1] of [[.17,1.15,.18,.075],[1.15,5.0,.075,0]]){
        const va=ringPoint(l0,a),vb=ringPoint(l1,a),vc=ringPoint(l1,b),vd=ringPoint(l0,b);
        beamPositions.push(...va,...vb,...vc,...va,...vc,...vd);
        beamOpacity.push(alpha0,alpha1,alpha1,alpha0,alpha1,alpha0);
      }
    }
    const beamGeom=new THREE.BufferGeometry();
    beamGeom.setAttribute("position",new THREE.Float32BufferAttribute(beamPositions,3));
    beamGeom.setAttribute("beamAlpha",new THREE.Float32BufferAttribute(beamOpacity,1));
    beamGeom.computeBoundingSphere();
    const beamUniforms={power:{value:1},lampColor:{value:color("#ffdb92")}};
    const beamMaterial=new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:beamUniforms,
      vertexShader:`attribute float beamAlpha; varying float aBeam; void main(){aBeam=beamAlpha;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying float aBeam; uniform float power; uniform vec3 lampColor; void main(){
        gl_FragColor=vec4(lampColor,aBeam*power);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    });
    beamMaterial.forceSinglePass=true;
    const beam=new THREE.Mesh(beamGeom,beamMaterial);
    beam.name="Turning lighthouse beam"; beam.position.set(beacon.x,beacon.y,beacon.z); beam.renderOrder=1; harbor.add(beam);
    const haloUniforms={power:{value:1},lampColor:{value:color("#ffe09a")}};
    const haloMaterial=new THREE.ShaderMaterial({
      uniforms:haloUniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
      vertexShader:`varying vec2 coord; void main(){coord=uv-.5;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy;gl_Position=projectionMatrix*p;}`,
      fragmentShader:`varying vec2 coord;uniform float power;uniform vec3 lampColor;void main(){
        float r=length(coord);float a=exp(-r*r*25.)*(1.-smoothstep(.23,.50,r));
        gl_FragColor=vec4(lampColor,.34*a*power);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    });
    const halo=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5),haloMaterial);
    halo.position.copy(beam.position); halo.renderOrder=2; harbor.add(halo);
    const pose=new THREE.Object3D();
    const level=value=>Math.max(0,Math.min(1,Number(value)||0));
    function update(t,{surge=0,delivery=0}={}) {
      const time=Number.isFinite(t)?t:0, s=level(surge), d=level(delivery);
      seaUniforms.uTime.value=time; seaUniforms.uSurge.value=s; seaUniforms.uDelivery.value=d;
      for(let i=0;i<seamarks.length;i++){
        const [x,z,scale]=seamarks[i], phase=x*.73+z*.47;
        const swell=Math.sin(time*1.27+phase), crossWave=Math.cos(time*.89+phase*1.76);
        pose.position.set(x,-.345+(.026+.034*s)*swell+.010*crossWave,z);
        pose.rotation.set((.057+.052*s)*crossWave,phase,(.052+.058*s)*swell);
        pose.scale.setScalar(scale); pose.updateMatrix(); buoys.setMatrixAt(i,pose.matrix);
      }
      buoys.instanceMatrix.needsUpdate=true;
      lanes.forEach((z,lane)=>{
        for(let i=0;i<tickCount;i++){
          const speed=.43+lane*.035;
          // Continuity of position when difficulty changes prevents lights
          // from snapping to a different place in the navigation channel.
          const f=((time*speed+i*3.08+.37*lane)%12.31+12.31)%12.31;
          pose.position.set(-6.55+f,-.142,z+.47);
          pose.rotation.set(0,0,0); pose.scale.set(1+s*.28,1,1+s*.3);
          pose.updateMatrix(); ticks.setMatrixAt(lane*tickCount+i,pose.matrix);
        }
      });
      ticks.instanceMatrix.needsUpdate=true;
      for(let i=0;i<sockRest.length;i+=3){
        const u=Math.max(0,sockRest[i]), w=u*u;
        sockPos.array[i+1]=sockRest[i+1]+w*(.05+.06*s)*Math.sin(time*3.2-u*5.3);
        sockPos.array[i+2]=sockRest[i+2]+w*(.072+.09*s)*Math.sin(time*2.70-u*3.7);
      }
      sockPos.needsUpdate=true;
      sock.rotation.y=.32+.12*Math.sin(time*.47);
      beam.rotation.y=time*.29+.67;
      beamUniforms.power.value=.69+.29*s+.75*d;
      haloUniforms.power.value=.72+.09*Math.sin(time*1.25)+.72*d;
    }
    update(0);
    return {update,slots,beacon};
  }
  window.TideHarbor={create};
})();
