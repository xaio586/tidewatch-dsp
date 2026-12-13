/* One time line drives both the world and the accessible play-by-play. */
"use strict";
window.TideStage=(()=>{
  const clamp=v=>Math.min(1,Math.max(0,v));
  const smooth=v=>(v=clamp(v),v*v*(3-2*v));
  const num=n=>Number(n.toFixed(2));
  const lanes=[-2,.18,2],period=12.8;
  const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
  function move(i,p){
    const t=clamp((p-.025*i)/(.91-.025*i));
    return {x:-7.5+14*t,y:.76+.18*Math.sin(t*Math.PI),z:lanes[i%3]*(1-smooth((t-.76)/.24))-.4*smooth((t-.76)/.24)};
  }
  function storyboard(e,line){
    const events=[];
    e.ss.forEach((s,i)=>{
      const stages=s.trace, find=role=>line.includes(role)?role:line.find(id=>SignalGame.modules[id].traits.includes("sel"))||line[0];
      for(let j=0;j<stages.length;j++){
        const st=stages[j];if(st.before<.00001)break;
        const t=.29+.39*(j+.5)/Math.max(1,stages.length)+.068*i;
        const shooter=find(st.role==="aux"||st.role==="cascade"?"notch":st.role);
        events.push({...st,shooter,i,t,id:i+"-"+j,pos:move(i,t)});
      }
    });
    return events.sort((a,b)=>a.t-b.t);
  }
  function frame(e,line,events,p,mouth){
    const shots=[],impacts=[],packets=[],poses={},notes=[],surge=e.c.twice?1:e.centers.length>1?.5:0;
    if(p<.22)notes.push("来波进港 · 金色 "+e.w.fp+" Hz 是要保住的信标");
    for(const [id,at,style] of [["clock",.11,"beacon"],["lens",.145,"beacon"],["prism",.205,"filter"],["fft",.235,"filter"],["codec",.855,"beacon"]]){
      if(!line.includes(id)||p<at-.075||p>at+.095)continue;
      const progress=clamp((p-at+.025)/.09),target=move(id==="codec"?0:1,p);
      poses[id]={wind:Math.sin(Math.PI*clamp((p-at+.075)/.09)),fire:Math.sin(Math.PI*progress),look:target};
      if(progress>0&&progress<1)shots.push({id:"read-"+id,from:mouth(id),to:target,progress,style,power:.68,fromCrew:true});
      if(id==="clock")notes.push("钟摆员按 "+e.c.fs+" Hz 采样 · 每 "+num(1000/e.c.fs)+" ms 一点");
      if(id==="prism"||id==="fft")notes.push("测到 "+e.c.N+" 个频点 · 每格 "+num(e.c.fs/e.c.N)+" Hz");
      if(id==="codec")notes.push("刻度员回读 · 定点间隔 "+Number(e.delta.toFixed(5)));
    }
    for(const ev of events){
      const impactSpan=ev.after<.00001?.135:.09,lead=.1,u=(p-ev.t+lead)/lead;
      const multi=ev.role==="aux"||ev.role==="cascade";
      if(u>=-.75&&u<1.6){
        const k=poses[ev.shooter]||{wind:0,fire:0,look:ev.pos};
        k.wind=Math.max(k.wind,Math.sin(Math.PI*clamp((u+.75)/.95)));
        k.fire=Math.max(k.fire,Math.sin(Math.PI*clamp((u-.04)/1.1)));k.look=ev.pos;poses[ev.shooter]=k;
      }
      if(u>=0&&u<=1)shots.push({id:ev.id,from:mouth(ev.shooter),to:ev.pos,progress:u,style:multi?ev.role:ev.role==="notch"?"notch":"filter",power:multi?1.4:1,fromCrew:true});
      const hit=(p-ev.t)/impactSpan;
      if(hit>=0&&hit<1){
        const cancel=ev.after<.00001;
        impacts.push({id:ev.id,x:ev.pos.x,y:ev.pos.y,z:ev.pos.z,progress:hit,kind:cancel?"cancel":multi?"synergy":"attenuate",power:cancel||multi?1.45:.65});
        if(cancel||ev.i>0&&ev.after<ev.before*.92)notes.push(num(e.ss[ev.i].f)+" Hz "+(cancel?"在这里相消":"幅度剩 "+Math.round(100*ev.after)+"%"));
      }
    }
    e.ss.forEach((s,i)=>{
      if(p<.024*i)return;
      const list=events.filter(v=>v.i===i),hit=list.find(v=>v.after<.00001);
      const at=hit&&p>hit.t?hit.t:p,pos=move(i,at);
      let gain=1;for(const ev of list)gain+= (ev.after-ev.before)*smooth((p-ev.t)/.045);
      const death=hit?clamp((p-hit.t)/.115):0,escape=hit?0:clamp((p-.885)/.095);
      packets.push({id:"wave"+i,index:i,friend:i===0,frequency:s.f,amp:s.amp,gain:Math.max(0,gain),...pos,size:i===0?.91:.96,phase:p,death,escape});
      if(!hit&&p>.85){const u=clamp((p-.85)/.15);
        if(i===0&&s.gain>=e.w.keep&&p<.97)shots.push({id:"home",from:pos,to:{x:6.35,y:3.18,z:-.4},progress:clamp((p-.85)/.12),style:"beacon",power:1.3});
        impacts.push({id:"end"+i,x:6.25,y:1,z:-.4,kind:i===0&&s.gain>=e.w.keep?"deliver":"leak",progress:u,power:i===0?1.25:Math.max(.3,s.gain)});
      }
    });
    if(p>.87)notes.push(e.keep>=e.w.keep?"灯塔收到金色信标 · 读取输出":"金色信标太弱 · 检查陷波或截止频率");
    return {packets,shots,impacts,poses,surge,delivery:p>.86&&e.keep>=e.w.keep?smooth((p-.86)/.09):0,reduced:reduced(),note:notes.at(-1)||"棋子正在跟踪来波 · 波身大小随真实增益变化"};
  }
  function mount(host,line,owned,select,startPainted=true){
    const T=window.THREE,pinLayer=document.createElement("div");pinLayer.className="td-pins";
    let canvas=document.createElement("canvas");canvas.setAttribute("aria-label","可旋转的三维海湾棋盘");host.replaceChildren(canvas,pinLayer);
    let renderer,scene,cam,orbit,paper,harbor,harborGroup,fx,ctx,actors=[],labelNodes=[],packLabels=[],yaw=0,active=true,task=null,raf=0,prev=0,clock=0,painted=startPainted;
    const slots=[-4.6,-2.3,0,2.3,4.6].map(x=>({x,z:3.45}));
    const sizes=()=>({w:Math.max(1,host.clientWidth),h:Math.max(1,host.clientHeight)});
    try{
      renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:"high-performance",preserveDrawingBuffer:false});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
      renderer.outputColorSpace=T.SRGBColorSpace;
      scene=new T.Scene();scene.background=new T.Color(0xe5ccb1);scene.fog=new T.FogExp2(0xb6b9b1,.016);
      orbit=new T.PerspectiveCamera(34,2,.1,150);paper=new T.OrthographicCamera(-8,8,3.4,-3.4,.1,120);paper.position.set(0,8,17);paper.lookAt(0,0,0);paper.updateMatrixWorld();
      scene.add(new T.HemisphereLight(0xffefd5,0x7b96a6,2.0));
      const key=new T.DirectionalLight(0xffe0b4,2.0);key.position.set(-6,10,6);scene.add(key);
      const rim=new T.DirectionalLight(0x9fcee5,.8);rim.position.set(5,5,-7);scene.add(rim);
      harbor=TideHarbor.create(T,scene);harborGroup=scene.getObjectByName("Tidewatch Harbor");fx=TideFX.create(T,scene);
    }catch(ex){
      renderer?.dispose();renderer=null;canvas.remove();canvas=document.createElement("canvas");host.prepend(canvas);ctx=canvas.getContext("2d");
    }
    host.dataset.renderer=renderer?"webgl":"canvas";
    function camera(){
      const {w,h}=sizes();if(!renderer){canvas.width=w;canvas.height=h;return}
      renderer.setSize(w,h,false);cam=painted?paper:orbit;
      if(harborGroup)harborGroup.visible=!painted;
      host.classList.toggle("paint-view",painted);host.closest(".td-board")?.classList.toggle("paint-view",painted);
      scene.background=painted?null:new T.Color(0xe5ccb1);renderer.setClearColor(0x122e35,painted?0:1);
      if(painted){paper.left=-3.45*w/h;paper.right=-paper.left;paper.updateProjectionMatrix();paper.updateMatrixWorld();relocate();return}
      cam.aspect=w/h;
      const distance=Math.max(15.4,25.6/(w/h)),angle=.34+yaw;
      cam.position.set(Math.sin(angle)*distance, distance*.58, Math.cos(angle)*distance);
      cam.lookAt(-.1,.35,.15);cam.updateProjectionMatrix();cam.updateMatrixWorld();relocate();
    }
    function onPlate(u,v){
      const a=new T.Vector3(2*u-1,1-2*v,-1).unproject(paper),b=new T.Vector3(2*u-1,1-2*v,1).unproject(paper);
      return a.lerp(b,-a.y/(b.y-a.y));
    }
    function ocean(p){
      if(!painted||!renderer)return p;
      const f=clamp((p.x+7.5)/14),u=.016+.902*f,v=.526-.30*f+.050*p.z,point=onPlate(u,v);
      point.y=p.y*.72;return point;
    }
    function relocate(){for(let i=0;i<actors.length;i++){
      const a=actors[i],coords=[[.316,.568],[.412,.635],[.5,.324],[.643,.605],[.735,.468]][seats[i]];
      a.scenePos=painted?onPlate(...coords):new T.Vector3(a.p.x,.16,a.p.z);
      if(a.c){a.c.root.position.copy(a.scenePos);a.c.root.scale.setScalar(painted?1.12:1)}
    }}
    const resize=new ResizeObserver(camera);resize.observe(host);camera();
    function project(pos){
      if(renderer){const v=new T.Vector3(pos.x,pos.y,pos.z).project(cam);return{x:(v.x+1)*50,y:(1-v.y)*50}}
      return{x:9+82*(pos.x+7.5)/14.5-1.8*pos.z,y:38+pos.z*7.7-pos.y*5.5+pos.x*.6};
    }
    function labelTag(cls,txt,click){
      const el=document.createElement(click?"button":"span");el.className=cls;el.textContent=txt;
      if(click){el.type="button";el.addEventListener("click",click)}pinLayer.append(el);return el;
    }
    const place=(el,v)=>{el.style.left=Math.max(4,Math.min(96,v.x))+"%";el.style.top=Math.max(6,Math.min(98,v.y))+"%"};
    const seats=line.length===1?[2]:line.length===2?[1,3]:line.length===3?[0,2,4]:line.length===4?[0,1,3,4]:[0,1,2,3,4];
    function build(){
      actors=line.map((id,i)=>{
        const p=slots[seats[i]],c=renderer?TideCrew.create(T,id,owned[id]):null;
        if(c){c.root.position.set(p.x,.16,p.z);c.root.rotation.y=.02;scene.add(c.root)}
        labelNodes.push(labelTag("td-unitpin",SignalGame.modules[id].name+" "+"✦".repeat(owned[id]),()=>select(id)));
        return {id,p,c};
      });
    }build();if(renderer)relocate();
    function mouth(id){
      const a=actors.find(a=>a.id===id)||actors[0];if(!a)return{x:0,y:1.4,z:3.4};
      if(a.c){const v=a.c.nozzle.getWorldPosition(new T.Vector3());return{x:v.x,y:v.y,z:v.z}}
      return{x:a.p.x,y:1.25,z:a.p.z};
    }
    function flat(f){
      if(!ctx)return;
      const {w,h}=sizes(),grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,"#c5b697");grad.addColorStop(.3,"#527e8c");grad.addColorStop(.81,"#173d50");grad.addColorStop(1,"#685e4e");ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
      const xy=v=>{const a=project(v);return [a.x*w/100,a.y*h/100]};
      for(let i=0;i<3;i++){ctx.strokeStyle=["#e0b968","#a994ca","#71cbb7"][i];ctx.lineWidth=1;ctx.beginPath();for(let n=0;n<=100;n++){const p=move(i,n/100),[x,y]=xy(p);if(n===0)ctx.moveTo(x,y);else ctx.lineTo(x,y+Math.sin(n*.23+clock)*3)}ctx.stroke()}
      for(const a of actors){const [x,y]=xy({x:a.p.x,y:0,z:a.p.z});ctx.fillStyle="#e1b988";ctx.beginPath();ctx.ellipse(x,y,22,7,0,0,7);ctx.fill();ctx.fillStyle="#224953";ctx.fillRect(x-10,y-24,20,23);ctx.fillStyle="#efca9c";ctx.beginPath();ctx.arc(x,y-29,10,0,7);ctx.fill()}
      for(const p of f.packets||[]){if(p.death>.98)continue;const [x,y]=xy(p);ctx.globalAlpha=1-Math.max(p.death,p.escape);ctx.fillStyle=p.friend?"#ffd880":p.index===1?"#d7a4ff":"#6bffdf";ctx.beginPath();ctx.ellipse(x,y,15+8*p.gain,8+4*p.gain,0,0,7);ctx.fill();ctx.globalAlpha=1}
      for(const s of f.shots||[]){ctx.strokeStyle="#ecdbff";const a=xy(s.from),b=xy(s.to);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(a[0]+(b[0]-a[0])*s.progress,a[1]+(b[1]-a[1])*s.progress);ctx.stroke()}
      for(const hit of f.impacts||[]){const [x,y]=xy(hit);ctx.strokeStyle=hit.kind==="deliver"?"#ffd681":"#d8b2ff";ctx.beginPath();ctx.arc(x,y,5+35*hit.progress,0,7);ctx.stroke()}
    }
    function paint(t){
      if(!active)return;
      const dt=prev?Math.min(.18,(t-prev)/1000):0;prev=t;
      const frozen=task?.paused||document.visibilityState==="hidden"||!!(task&&document.querySelector("dialog[open]"));
      if(!frozen)clock+=dt*(task?.speed||1);
      let f={packets:[],shots:[],impacts:[],poses:{},surge:0,delivery:0};
      if(task){
        if(!frozen)task.time=Math.min(period,task.time+dt*task.speed);
        f=frame(task.e,line,task.events,task.time/period,mouth);
        task.tick?.(task.time/period,f.note,f.impacts);
      }
      for(let i=0;i<actors.length;i++){
        const a=actors[i],p=f.poses[a.id],base=a.scenePos||a.p,look=p?ocean(p.look):null,aim=p?Math.atan2(look.x-base.x,look.z-base.z):.36;
        if(a.c){const rot=a.c.root.rotation;const d=Math.atan2(Math.sin(aim-rot.y),Math.cos(aim-rot.y));rot.y+=d*(1-Math.exp(-dt*6));a.c.pose(clock+i*.31,{aim:p?.15:0,wind:p?.wind||0,fire:p?.fire||0,celebrate:f.delivery||0})}
        place(labelNodes[i],project({x:base.x,y:painted?1.94:2.02,z:base.z}));
      }
      if(renderer&&painted){
        for(const p of f.packets){const pos=ocean(p);Object.assign(p,{x:pos.x,y:pos.y,z:pos.z})}
        for(const s of f.shots){if(!s.fromCrew)s.from=ocean(s.from);s.to=ocean(s.to)}
        for(const h of f.impacts){const pos=ocean(h);Object.assign(h,{x:pos.x,y:pos.y,z:pos.z})}
      }
      for(const p of f.packets){
        let el=packLabels[p.index];if(!el){el=labelTag("td-wavepin w"+p.index,"");packLabels[p.index]=el}
        el.hidden=p.death>.9||p.escape>.93;el.textContent=num(p.frequency)+" Hz · "+Math.round(100*p.gain)+"%";place(el,project({...p,y:p.y+1.2}));
      }
      if(renderer){harbor.update(clock,f);fx.update(clock,f);renderer.render(scene,cam)}else flat(f);
      if(task&&task.time>=period){const done=task.done;task=null;done();return}
      if(active)raf=requestAnimationFrame(paint);
    }raf=requestAnimationFrame(paint);
    const turn=d=>{yaw=Math.max(-.9,Math.min(.9,yaw+d));camera()};
    function switchView(){if(!renderer)return false;painted=!painted;yaw=0;camera();fx.clear();return painted}
    let finger=null;
    canvas.style.touchAction="pan-y";canvas.onpointerdown=ev=>{finger={x:ev.clientX,y:ev.clientY,yaw};canvas.setPointerCapture?.(ev.pointerId)};
    canvas.onpointermove=ev=>{if(finger&&Math.abs(ev.clientX-finger.x)>5){yaw=Math.min(.9,Math.max(-.9,finger.yaw-(ev.clientX-finger.x)*.004));camera()}};
    canvas.onpointerup=canvas.onpointercancel=()=>{finger=null};
    function dispose(){
      active=false;cancelAnimationFrame(raf);resize.disconnect();fx?.dispose();if(renderer){const materials=new Set(),geoms=new Set();
        // Each crew shares geometry and materials with later scenes.
        for(const a of actors)if(a.c)scene.remove(a.c.root);
        scene.traverse(o=>{if(o.geometry)geoms.add(o.geometry);if(o.material)for(const m of [].concat(o.material))materials.add(m);if(o.isInstancedMesh)o.dispose?.()});
        geoms.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose();renderer.forceContextLoss();
      }host.replaceChildren();
    }
    return {turn,switchView,dispose,play(e,tick,done){task={e,events:storyboard(e,line),time:0,speed:1,paused:false,tick,done}},pause(v){if(task)task.paused=v},speed(v){if(task)task.speed=v},state(){return {t:task?.time,view:painted?"concept":"harbor",api:renderer?"WebGL":"2D",triangles:renderer?.info.render.triangles||0}}};
  }
  return {mount,frame,storyboard,period};
})();
