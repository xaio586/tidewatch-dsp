"use strict";
window.SignalGame=(()=>{
  const tau=2*Math.PI, lastRound=6;
  const modules={
    clock:{name:"钟摆员",rig:"采样时钟",traits:["obs","cal"],cost:2,lesson:"sampling",chapters:[1,2],desc:"提供采样时钟。达到 2 阶时可选 96 Hz，3 阶可选 128 Hz。改采样率会移动所有折叠频率。"},
    lens:{name:"长窗员",rig:"观测天线",traits:["obs"],cost:2,lesson:"dtft",chapters:[2,4],desc:"每阶多记录 8 个真实样本。相同采样率下，观察时间变长，有限记录的频谱主瓣变窄。"},
    prism:{name:"分光员",rig:"频栅棱镜",traits:["obs","sel"],cost:3,lesson:"dft",chapters:[3,4],desc:"每阶让计划的变换点数加倍。补零使调谐网格更密；主瓣宽度由实际观测长度决定。"},
    guard:{name:"岸哨",rig:"前置低通",traits:["sel","cal"],cost:3,lesson:"sampling",chapters:[1,8],desc:"在采样之前加模拟巴特沃斯低通。阶数等于棋子阶级；能在高频干扰折回通带之前衰减它。"},
    notch:{name:"消谐员",rig:"陷波环",traits:["sel"],cost:2,lesson:"roc",chapters:[3,6],desc:"在目标干扰附近布一对单位圆零点和一对圆内极点。升阶会加宽陷波；离信标太近也会损伤信标。"},
    fir:{name:"织窗员",rig:"对称窗核",traits:["sel","cal"],cost:3,lesson:"fir",chapters:[6,7],desc:"用汉明窗截取理想低通，直流增益归一。每次升阶增加 4 个抽头，通带有固定的线性相位延迟。"},
    pole:{name:"极点师",rig:"模拟原型舱",traits:["sel","obs"],cost:3,lesson:"iir",chapters:[6,8],desc:"选巴特沃斯或切比雪夫 I 型原型，按双线性变换设计数字低通。每升一阶增加一个极点。"},
    fft:{name:"蝶算员",rig:"基 2 蝶架",traits:["obs","cal"],cost:2,lesson:"fft",chapters:[4,5],desc:"用基 2 FFT 计算同一组 DFT。相同乘法预算内能算更多频点。升阶另外增加本轮可用的乘法预算。"},
    codec:{name:"刻度员",rig:"定点寄存器",traits:["cal"],cost:2,lesson:"precision",chapters:[10,11],desc:"每阶增加一个小数位。步长减半后舍入误差上界减半；量化位数不能恢复采样时已经重合的频率。"}
  };
  const traits={
    obs:{name:"孔径协定",tone:"#77e0cf",levels:["解锁 96 Hz 时钟","真实观测长度翻倍","解锁 128 Hz，频率搜索网格再密一倍"]},
    sel:{name:"选频协定",tone:"#c5afff",levels:["数字低通多一阶或 4 个 FIR 抽头","生成一个辅助陷波器，跟踪另一条干扰","可选两级数字选频串联，幅度增益相乘"]},
    cal:{name:"守真协定",tone:"#f0c276",levels:["小数位增加 2 位","量化前自动调整满量程，回读时还原","四次独立含噪测量平均，降低读出噪声"]}
  };
  const specs=[
    {name:"灯塔试音",fp:[8],jam:[[20]],amps:[.72],keep:.7,spill:.36,err:.22,noise:.055,info:"先保住 8 Hz 信标，消掉一条较高的干扰。"},
    {name:"镜像来潮",fp:[6,8],jam:[["mirror"]],amps:[1.04],keep:.62,spill:.39,err:.23,noise:.06,info:"一条模拟高频在某个时钟下恰好冒充信标。辨认折叠发生的位置。"},
    {name:"半格漂移",fp:[6,8],jam:[[17.5,19.5,21.5],[26.5,28.5]],amps:[.86,.26],keep:.68,spill:.34,err:.19,noise:.065,info:"干扰落在频率格之间。长记录、细网格或更宽的陷波各有代价。"},
    {name:"双线并发",fp:[6,8,10],jam:[[17,19,21],[25,27,29]],amps:[.93,.76],keep:.67,spill:.32,err:.16,noise:.07,info:"两条干扰同时到港。可以合用低通与陷波，也可以叠出第二个陷波位置。"},
    {name:"弱信标夜航",fp:[6,8],jam:[["mirror"],[15,17,19]],amps:[.88,.67],keep:.71,spill:.29,err:.15,noise:.11,info:"带外干扰和读出噪声同时出现。先解决会折回通带的那一条。"},
    {name:"全频交接",fp:[6,8,10],jam:[["mirror"],[16.5,18.5,20.5]],amps:[1.16,.90],keep:.7,spill:.26,err:.14,noise:.11,info:"最后一次交接同时验收信标保留、干扰残留和幅度读数。"}
  ];
  function random(seed){let s=seed>>>0;const next=()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),s|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296};return{next,int:(lo,hi)=>lo+Math.floor(next()*(hi-lo+1)),pick:a=>a[Math.floor(next()*a.length)]}}
  const freshSeed=()=>globalThis.crypto?.getRandomValues?crypto.getRandomValues(new Uint32Array(1))[0]:(Date.now()>>>0);
  const mag=z=>Math.hypot(z[0],z[1]);
  const mul=([a,b],[c,d])=>[a*c-b*d,a*d+b*c];
  const div=([a,b],[c,d])=>[(a*c+b*d)/(c*c+d*d),(b*c-a*d)/(c*c+d*d)];
  const ph=a=>[Math.cos(a),Math.sin(a)];
  const scale=(z,k)=>[z[0]*k,z[1]*k];
  const mean=a=>a.reduce((v,x)=>v+x,0)/a.length;
  const rms=a=>Math.sqrt(mean(a.map(v=>v*v)));
  const ali=(f,fs)=>Math.abs(((f+fs/2)%fs+fs)%fs-fs/2);
  const round=(x,p=5)=>Number(x.toFixed(p));
  function wave(g){
    if(g.scenario==="harbor-duet")return {...specs[3],name:"双音靠港",fp:8,fs:[20,28],phases:[.43,1.14]};
    if(g.campaign===3&&g.round===1)return {...specs[3],name:"两条干扰",fp:8,fs:[20,28],phases:[.43,1.14]};
    const spec=specs[Math.min(g.round,lastRound-1)],r=random(g.seed+(g.round+1)*6131),fp=r.pick(spec.fp);
    return {...spec,fp,fs:spec.jam.map(pool=>{const f=r.pick(pool);return f==="mirror"?64-fp:f}),phases:spec.amps.map(()=>r.next()*tau)};
  }
  function layer(g){const out={obs:0,sel:0,cal:0},links={obs:false,sel:false,cal:false};g.line.forEach((id,i)=>{for(const tr of modules[id].traits){out[tr]+=g.owned[id];if(i&&modules[g.line[i-1]].traits.includes(tr))links[tr]=true}});for(const k in links)if(links[k])out[k]++;return{points:out,links}}
  function makeRun(seed=freshSeed()){return {version:2,seed,round:0,coins:6,hp:6,capacity:3,owned:{clock:1,notch:1},line:["clock","notch"],shop:["prism","guard","lens"],shopDraw:0,settings:{fs:64,fc:13,target:"first",manual:20,proto:"butter",ripple:.75,twice:false},lock:false,phase:"prep",history:[],calibration:null,tuneDraft:["",""],tuneHint:false,trainBonus:false,training:null,rev:1}}
  function ranks(g){const a={};for(const k of Object.keys(modules))a[k]=g.line.includes(k)?g.owned[k]:0;return a}
  function caps(g){const x=ranks(g),t=layer(g).points;
    const rates=[48,64];if(t.obs>=2||x.clock>=2)rates.push(96);if(t.obs>=6||x.clock>=3)rates.push(128);
    const fs=rates.includes(+g.settings.fs)?+g.settings.fs:64;
    const L=(16+8*x.lens)*(t.obs>=4?2:1);
    const baseN=2**Math.ceil(Math.log2(L)),wanted=baseN*2**(x.prism+(t.obs>=6?1:0)),budget=Math.max(4096,baseN*baseN)+1024*x.fft;
    const cost=n=>x.fft?n*Math.log2(n)/2:n*n;
    let N=Math.min(2048,wanted);while(N>L&&cost(N)>budget&&N/2>=L)N/=2;
    return {x,t,fs,rates,L,N,wanted,budget,work:cost(N),bits:4+x.codec+(t.cal>=2?2:0),taps:5+4*x.fir+(t.sel>=2?4:0),order:x.pole+(t.sel>=2?1:0),fc:Math.min(+g.settings.fc,fs*.47),twice:!!g.settings.twice&&t.sel>=6};
  }
  function signature(g){const c=caps(g),w=wave(g);return [g.round,c.fs,c.N,g.settings.target,g.settings.manual,w.fs.join("/")].join(":")}
  function primary(g,c,w){return g.settings.target==="manual"?Math.max(0,Math.min(c.fs/2,g.settings.manual)):ali(w.fs[g.settings.target==="second"&&w.fs.length>1?1:0],c.fs)}
  function tune(g){const c=caps(g),w=wave(g),f=primary(g,c,w);return {f,ratio:2*f/c.fs,fs:c.fs,N:c.N,k:f*c.N/c.fs,delta:c.fs/c.N}}
  function config(g){if(!caps(g).rates.includes(+g.settings.fs))g.settings.fs=64;if(g.settings.target==="second"&&wave(g).fs.length<2)g.settings.target="first";if(g.calibration&&g.calibration!==signature(g)){g.calibration=null;g.tuneDraft=["",""]}}
  function offer(g){const r=random(g.seed+g.round*1103+(++g.shopDraw)*373),ids=Object.keys(modules).filter(id=>(g.owned[id]||0)<3);
    const set=[];while(ids.length&&set.length<3)set.push(ids.splice(r.int(0,ids.length-1),1)[0]);g.shop=set;
  }
  function buy(g,i){const id=g.shop[i],m=modules[id];if(g.phase!=="prep"||!m||g.coins<m.cost||(g.owned[id]||0)>=3)return false;g.coins-=m.cost;g.owned[id]=(g.owned[id]||0)+1;g.shop[i]=null;if(!g.line.includes(id)&&g.line.length<g.capacity)g.line.push(id);config(g);return true}
  function reorder(g,id,delta){const i=g.line.indexOf(id),j=i+delta;if(g.phase!=="prep"||i<0||j<0||j>=g.line.length)return false;[g.line[i],g.line[j]]=[g.line[j],g.line[i]];config(g);return true}
  function deploy(g,id,replace){if(g.phase!=="prep"||!modules[id]||!g.owned[id]||g.line.includes(id))return false;if(g.line.length>=g.capacity){const i=g.line.indexOf(replace);if(i<0)return false;g.line[i]=id}else g.line.push(id);config(g);return true}
  function filterProto(n,x,kind,ripple){if(!n)return [1,0];const cheb=kind==="cheb",eps=Math.sqrt(10**(ripple/10)-1),u=cheb?Math.asinh(1/eps)/n:0;let z=[cheb&&n%2===0?1/Math.sqrt(1+eps*eps):1,0];
    for(let i=1;i<=n;i++){const a=Math.PI*(2*i-1)/(2*n),re=-Math.sin(a)*(cheb?Math.sinh(u):1),im=Math.cos(a)*(cheb?Math.cosh(u):1);z=mul(z,div([-re,-im],[-re,x-im]))}return z;
  }
  function fir(m,fc,fs){const d=(m-1)/2,hs=Array.from({length:m},(_,i)=>{const k=i-d;return (k?Math.sin(tau*fc*k/fs)/(Math.PI*k):2*fc/fs)*(.54-.46*Math.cos(tau*i/(m-1)))});const s=hs.reduce((a,b)=>a+b,0);return hs.map(v=>v/s)}
  function firAt(h,omega){let a=0,b=0;h.forEach((v,i)=>{a+=v*Math.cos(omega*i);b-=v*Math.sin(omega*i)});return[a,b]}
  function notchAt(freq,center,fs,r){const a=tau*freq/fs,c=Math.cos(tau*center/fs),q=ph(-a),q2=ph(-2*a),k=(1+r*r+2*r*Math.abs(c))/(2+2*Math.abs(c));
    return scale(div([1-2*c*q[0]+q2[0],-2*c*q[1]+q2[1]],[1-2*r*c*q[0]+r*r*q2[0],-2*r*c*q[1]+r*r*q2[1]]),k)}
  function simulate(g){
    const w=wave(g),c=caps(g),{x,t,fs,fc,L,N}=c,raw=primary(g,c,w),isCal=g.calibration===signature(g);
    const snap=f=>isCal?f:Math.round(f*N/fs)*fs/N;const centers=[];
    if(x.notch)centers.push(snap(raw));
    if(t.sel>=4){const other=ali(w.fs[w.fs.length>1?(g.settings.target==="second"?0:1):0],fs);if(!centers.some(v=>Math.abs(v-snap(other))<1e-8))centers.push(snap(other))}
    const h=x.fir?fir(c.taps,fc,fs):[],r=.87-.05*Math.max(0,x.notch-1);
    function response(f){
      const pre=x.guard?filterProto(x.guard,f/fc,"butter",1):[1,0],omega=tau*f/fs;
      let dig=[1,0];const trace=[];
      if(x.guard)trace.push({role:"guard",before:1,after:mag(pre)});
      function apply(role,z,center){const before=mag(pre)*mag(dig);dig=mul(dig,z);trace.push({role,before,after:mag(pre)*mag(dig),center})}
      if(x.fir)apply("fir",firAt(h,omega));
      if(x.pole){const ratio=Math.tan(Math.PI*f/fs)/Math.tan(Math.PI*fc/fs);apply("pole",Math.abs(Math.cos(Math.PI*f/fs))<1e-10?[0,0]:filterProto(c.order,ratio,g.settings.proto,g.settings.ripple))}
      centers.forEach((center,i)=>apply(i===0&&x.notch?"notch":"aux",notchAt(f,center,fs,r),center));
      if(c.twice)apply("cascade",dig);
      const total=mul(pre,dig);
      return {f,base:ali(f,fs),pre,total,gain:mag(total),trace};
    }
    const ss=[w.fp,...w.fs].map((f,i)=>({...response(f),amp:i?w.amps[i-1]:1,phi:i?w.phases[i-1]:0}));
    const signals=Array.from({length:L},(_,n)=>ss.map(o=>{const angle=tau*o.f*n/fs+o.phi;return o.amp*(o.total[0]*Math.cos(angle)-o.total[1]*Math.sin(angle))}));
    const dry=signals.map(xs=>xs.reduce((a,b)=>a+b,0));const agc=t.cal>=4?Math.max(1,Math.max(...dry.map(Math.abs))/1.8):1,delta=2**(-c.bits),rng=random(g.seed+(g.round+1)*19237);
    const noise=()=>{let v=0;for(let i=0;i<12;i++)v+=rng.next();return (v-6)*w.noise};let clipped=0;
    const out=dry.map(v=>{let acc=0;const repeats=t.cal>=6?4:1;for(let p=0;p<repeats;p++){const z=(v+noise())/agc,y=Math.sign(z)*Math.floor(Math.abs(z)/delta+.5)*delta;const b=Math.min(2-delta,Math.max(-2,y));if(b!==y)clipped++;acc+=b*agc}return acc/repeats});
    const proj=f=>{let re=0,im=0;for(let n=0;n<L;n++){const w=tau*f*n/fs;re+=out[n]*Math.cos(w);im-=out[n]*Math.sin(w)}return 2*Math.hypot(re,im)/L};
    const keep=ss[0].gain,spill=rms(out.map((v,n)=>v-signals[n][0])),estimate=proj(w.fp),err=Math.abs(estimate-keep);
    const checks=[keep>=w.keep,spill<=w.spill,err<=w.err],won=checks.every(Boolean);
    return {w,c,ss,centers,isCal,out,signal:signals.map(v=>v[0]),keep,spill,estimate,err,clipped,checks,won,damage:won?0:Math.min(2,checks.filter(x=>!x).length),delta,agc,response};
  }
  function resolve(g){if(g.phase!=="prep")return null;const e=simulate(g);const pay=4+Number(e.won)+Math.min(2,Math.floor(g.coins/5));g.history.push({round:g.round,keep:e.keep,spill:e.spill,err:e.err,won:e.won,damage:e.damage,pay,cal:e.isCal,trained:g.trainBonus});g.hp=Math.max(0,g.hp-e.damage);g.coins+=pay;g.phase="report";return e}
  function advance(g){if(g.phase!=="report")return false;if(g.hp<=0||g.round===lastRound-1){g.phase="done";return true}g.round++;g.phase="prep";if(g.round===2)g.capacity=Math.max(4,g.capacity);if(!g.lock)offer(g);else{g.lock=false;if(g.shop.every(x=>!x))offer(g)}g.calibration=null;g.tuneDraft=["",""];g.tuneHint=false;g.trainBonus=false;g.training=null;config(g);return true}
  return {modules,traits,specs,lastRound,random,freshSeed,makeRun,wave,layer,ranks,caps,tune,signature,config,offer,buy,deploy,reorder,simulate,resolve,advance,ali,fir,filterProto,round};
})();
