/* Source-free SVG diagrams. Numeric spectra are cached for the fixed records in these stations. */
(() => {
  "use strict";
  const plots=window.CoastPlots ||= {};
  const tau=2*Math.PI;
  const C={paper:"#f8f4e9",ink:"#263e3d",muted:"#506963",line:"#c8c4ad",teal:"#176e64",
    sea:"#d9e8dc",brass:"#986322",brassLight:"#efe0bb",red:"#a64935",pink:"#765572",white:"#fffaf0"};
  const xml=v=>String(v).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&apos;");
  const i=(p,k,n)=>Number.isInteger(p?.[k])&&p[k]>=0&&p[k]<n?p[k]:0;
  const arr=(n,fn)=>Array.from({length:n},(_,k)=>fn(k));
  const f=v=>Math.round(v*100)/100||0;
  const num=(v,k=2)=>String(+((Math.abs(v)<.5*10**(-k)?0:v).toFixed(k))).replace("-","−");
  const pt=(x,y)=>f(x)+","+f(y);
  const text=(x,y,s,opt={})=>'<text x="'+f(x)+'" y="'+f(y)+'" fill="'+(opt.c||C.ink)+'" font-size="'+(opt.s||10.5)+'" font-weight="'+(opt.b?700:500)+'" text-anchor="'+(opt.a||"start")+'">'+xml(s)+'</text>';
  const line=(x,y,a,b,c=C.line,w=1,d="")=>'<path d="M'+pt(x,y)+' L'+pt(a,b)+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"'+(d?' stroke-dasharray="'+d+'"':'')+'/>';
  const path=(d,c,w=1.5,fill="none",dash="")=>'<path d="'+d+'" fill="'+fill+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';
  const dot=(x,y,r,fill,stroke=fill,w=1)=>'<circle cx="'+f(x)+'" cy="'+f(y)+'" r="'+f(r)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
  const square=(x,y,r,fill,stroke)=>'<rect x="'+f(x-r)+'" y="'+f(y-r)+'" width="'+f(2*r)+'" height="'+f(2*r)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.45"/>';
  const diamond=(x,y,r,c)=>path("M"+pt(x,y-r)+"L"+pt(x+r,y)+"L"+pt(x,y+r)+"L"+pt(x-r,y)+"Z",c,1,c);
  const curve=points=>points.map((p,j)=>(j?"L":"M")+pt(p[0],p[1])).join("");
  function svg(desc,inside){
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120" width="100%" role="img" aria-label="'+xml(desc)+'" font-family="system-ui, PingFang SC, Microsoft YaHei, sans-serif"><title>'+xml(desc)+'</title><rect x=".5" y=".5" width="399" height="119" rx="9" fill="'+C.paper+'" stroke="'+C.line+'"/>'+inside.join("")+'</svg>';
  }
  const fold=(v,fs)=>Math.abs(((v+fs/2)%fs+fs)%fs-fs/2);

  plots[1]=(wave,picks)=>{
    const fs=[24,32,48,64][i(picks,0,4)],lock=fold([8,12,16,20][i(picks,1,4)],fs);
    const [a,b]=wave===1?[12,20]:[8,16],af=fold(a,fs),bf=fold(b,fs);
    const g=[],sx=n=>18+22.5*n,sy=v=>62-23*v,fx=v=>232+145*v/(fs/2);
    g.push(dot(13,14,3.3,C.paper,C.teal,1.7),text(20,18,"导频 "+a+" Hz",{c:C.teal,b:true}),
      diamond(101,14,3.1,C.brass),text(108,18,"干扰 "+b+" Hz",{c:C.brass,b:true}),
      line(213,9,213,111),text(225,18,"折回后 "+af+" / "+bf+" Hz",{b:true}));
    [1,0,-1].forEach(v=>g.push(line(16,sy(v),199,sy(v),C.line,v===0?1.05:.65,v===0?"":"2 3")));
    const A=arr(9,n=>[sx(n),sy(Math.cos(tau*a*n/fs))]),B=arr(9,n=>[sx(n),sy(Math.cos(tau*b*n/fs))]);
    g.push(path(curve(A),C.teal,1.25),path(curve(B),C.brass,1.05,"none","3 2"));
    A.forEach(([x,y])=>g.push(dot(x,y,3.9,C.white,C.teal,1.6)));
    B.forEach(([x,y])=>g.push(diamond(x,y,2.15,C.brass)));
    [0,4,8].forEach(n=>g.push(text(sx(n),101,n,{a:"middle",s:9,c:C.muted})));
    g.push(text(108,114,"前 9 拍 · 各按自身峰值归一",{s:9.3,a:"middle",c:C.muted}));
    g.push(line(230,81,382,81,C.ink),line(fx(lock),29,fx(lock),82,C.red,1.1,"3 3"));
    [0,fs/4,fs/2].forEach(v=>g.push(line(fx(v),81,fx(v),85,C.muted),text(fx(v),97,num(v),{a:"middle",s:9,c:C.muted})));
    g.push(line(fx(af),81,fx(af),38,C.teal,2.1),dot(fx(af),38,4,C.white,C.teal,1.75),
      line(fx(bf),81,fx(bf),52,C.brass,1.45),diamond(fx(bf),52,3.5,C.brass),
      text(225,112,"虚线锁定 "+lock+" Hz",{s:9.5,c:C.red}),text(384,112,"Hz",{a:"end",s:9,c:C.muted}));
    return svg("采样率 "+fs+" Hz。两路样本折回到 "+af+" 和 "+bf+" Hz。接收器锁定 "+lock+" Hz。",g);
  };

  plots[2]=(wave,picks)=>{
    const d=wave===1?2:1,a=wave===1?-1:.5,D=i(picks,0,4),b=[1,.5,-.5,-1,0][i(picks,1,5)];
    const r=[1,.5,-.5,.25],sample=n=>r[n]??0,x=n=>42+47*n,mid=54,zero=93;
    const g=[dot(13,14,3.2,C.teal),text(20,18,"实际回波",{c:C.teal,b:true}),square(100,14,2.9,C.paper,C.brass),
      text(107,18,"拟扣参考",{c:C.brass,b:true}),text(386,18,"当前 D＝"+D+" 拍，b＝"+num(b),{a:"end",c:C.muted,b:true})];
    g.push(line(27,mid,381,mid),line(27,zero,381,zero),text(13,mid+3,"0",{s:9,c:C.muted}),
      text(11,zero+3,"差",{s:9.5,c:C.pink}),text(388,114,"n",{a:"end",s:9,c:C.muted}));
    for(let n=0;n<8;n++){
      const truth=a*sample(n-d),pred=b*sample(n-D),err=truth-pred,at=x(n);
      const t=mid-21*truth,p=mid-21*pred,e=zero-8*err;
      g.push(line(at-3.2,mid,at-3.2,t,C.teal,1.8),dot(at-3.2,t,2.7,C.teal),
        line(at+3.2,mid,at+3.2,p,C.brass,1.35),square(at+3.2,p,2.55,C.white,C.brass),
        line(at,zero,at,e,C.pink,1.6),dot(at,e,1.6,C.pink),text(at,114,n,{a:"middle",s:9,c:C.muted}));
    }
    return svg("离散回波与当前延迟参考并排；下排为逐拍相减的残差。延迟 "+D+" 拍，权重 "+num(b)+"。",g);
  };

  plots[3]=(wave,picks)=>{
    const a=[.5,.8,1,2][i(picks,0,4)],right=i(picks,1,2)===1,stable=right?a<1:a>1;
    const cx=67,cy=58,unit=42/Math.max(1.1,a),radius=unit*a;
    const disk="M"+pt(cx+radius,cy)+"a"+f(radius)+","+f(radius)+" 0 1,0 "+f(-2*radius)+",0a"+f(radius)+","+f(radius)+" 0 1,0 "+f(2*radius)+",0Z";
    const g=[];
    const area=right?"M7,6H135V109H7Z "+disk:disk;
    g.push('<path d="'+area+'" fill="'+C.sea+'" fill-rule="evenodd"/>',
      line(11,cy,130,cy,C.muted,.9),line(cx,104,cx,10,C.muted,.9),
      dot(cx,cy,unit,"none",C.brass,2.2),
      '<circle cx="'+cx+'" cy="'+cy+'" r="'+f(radius)+'" fill="none" stroke="'+C.teal+'" stroke-width="1.4" stroke-dasharray="3 2"/>',
      line(cx+radius-3.5,cy-3.5,cx+radius+3.5,cy+3.5,C.red,1.9),
      line(cx+radius-3.5,cy+3.5,cx+radius+3.5,cy-3.5,C.red,1.9),
      text(130,cy+12,"Re",{a:"end",s:8.8,c:C.muted}),text(cx+6,14,"Im",{s:8.8,c:C.muted}),
      line(143,8,143,111),text(151,18,"ROC   |z| "+(right?"＞":"＜")+" "+num(a),{b:true,c:C.teal}),
      text(388,18,stable?"含单位圆 · 稳定":"不含单位圆 · 不稳定",{a:"end",s:10,b:true,c:stable?C.teal:C.red}),
      text(151,36,"绿底为收敛域，金圈 |z|＝1，× 为极点。",{s:9.5,c:C.muted}),
      text(151,53,(wave===1?"离线校准":"实时接收")+"　"+(right?"右边核 · 当前及过去":"左边核 · 要读未来"),{s:10,b:true,c:C.ink}));
    const h=n=>right?(n>=0?.5*a**n:0):(n<0?-.5*a**n:0);
    const values=[-2,-1,0,1].map(h),peak=Math.max(.5,...values.map(Math.abs));
    const baseline=79;g.push(line(157,baseline,384,baseline,C.line));
    for(let n=0;n<4;n++){
      const x=179+56*n,y=baseline-16*values[n]/peak,ink=values[n]<0?C.pink:C.teal;
      g.push(line(x,baseline,x,y,ink,2),dot(x,y,2.5,ink),
        text(x,105,"h["+num(n-2)+"]",{a:"middle",s:8.7,c:C.muted}),
        text(x,116,num(values[n],3),{a:"middle",s:8.6,c:ink}));
    }
    return svg("z 平面，极点 "+a+"。"+(right?"外域，右边核。":"内域，左边核。")+(stable?"单位圆在 ROC 内。":"单位圆不在 ROC 内。"),g);
  };

  const records=new Map(),spectra=new Map();
  function magnitude(x,hz){
    let re=0,im=0;
    for(let n=0;n<x.length;n++){
      const ph=tau*hz*n/64;
      re+=x[n]*Math.cos(ph);im-=x[n]*Math.sin(ph);
    }
    return 2*Math.hypot(re,im)/x.length;
  }
  function record(w,L){
    const key=w+"/"+L;
    if(records.has(key))return records.get(key);
    const tones=w?[14.5,15.5]:[10,12], phase=w?.2:0;
    const min=w?10:5,max=w?20:17;
    const x=arr(L,n=>Math.cos(tau*tones[0]*n/64+phase)+Math.cos(tau*tones[1]*n/64+phase));
    const dense=arr(193,j=>{const hz=min+(max-min)*j/192;return [hz,magnitude(x,hz)];});
    const value={min,max,tones,x,dense};
    records.set(key,value);return value;
  }
  function spectrum(w,L,N,rec){
    const key=w+"/"+L+"/"+N;
    if(spectra.has(key))return spectra.get(key);
    const bins=[],df=64/N;
    for(let k=Math.ceil(rec.min/df);k<=Math.floor(rec.max/df);k++)bins.push([k*df,magnitude(rec.x,k*df)]);
    spectra.set(key,bins);return bins;
  }
  plots[4]=(wave,picks)=>{
    const w=wave===1?1:0,L=[16,32,64,128][i(picks,0,4)],N=L*[1,2,4][i(picks,1,3)];
    const rec=record(w,L),bins=spectrum(w,L,N,rec);
    const xx=hz=>27+(hz-rec.min)*356/(rec.max-rec.min), yy=v=>91-v*27.5;
    const g=[text(11,16,"L＝"+L+" 拍　N＝"+N+" 点",{b:true}),line(166,12,183,12,C.teal,1.8),
      text(188,16,"DTFT",{s:9.5,c:C.teal}),dot(234,12,2.35,C.brass),
      text(240,16,"DFT",{s:9.5,c:C.brass}),text(388,16,"格距 "+num(64/N,3)+" Hz",{a:"end",s:9.6,c:C.ink,b:true})];
    [0,1,2].forEach(v=>g.push(line(25,yy(v),384,yy(v),C.line,v===0?1:.65,v===0?"":"2 3"),
      text(18,yy(v)+3,v,{a:"end",s:8.6,c:C.muted})));
    g.push(path(curve(rec.dense.map(([hz,v])=>[xx(hz),yy(v)]))+"L"+pt(xx(rec.max),yy(0))+"L"+pt(xx(rec.min),yy(0))+"Z","none",0,C.sea));
    rec.tones.forEach(hz=>g.push(line(xx(hz),26,xx(hz),92,C.pink,.9,"2 3"),
      text(xx(hz),30,num(hz),{a:"middle",s:8.5,c:C.pink,b:true})));
    g.push(path(curve(rec.dense.map(([hz,v])=>[xx(hz),yy(v)])),C.teal,1.6));
    bins.forEach(([hz,v])=>g.push(dot(xx(hz),yy(v),N>=256?1.65:N>=128?2.1:2.8,C.brass,C.paper,N>=256?.32:.57)));
    const ticks=w?[10,12,14,16,18,20]:[5,7,9,11,13,15,17];
    ticks.forEach(v=>g.push(line(xx(v),91,xx(v),94,C.muted),text(xx(v),105,v,{a:"middle",s:8.8,c:C.muted})));
    g.push(text(389,116,"Hz",{a:"end",s:9,c:C.muted}),text(12,116,"局部单边幅度  2|X|/L",{s:8.8,c:C.muted}));
    return svg("实录 "+L+" 点，补零后 "+N+" 点。实线是这段记录的连续 DTFT，圆点是 DFT 采样，格距 "+num(64/N,3)+" Hz。",g);
  };

  const cxstr=z=>{
    const re=Math.abs(z[0])<1e-8?0:z[0],im=Math.abs(z[1])<1e-8?0:z[1];
    if(im===0)return num(re);
    const term=(Math.abs(Math.abs(im)-1)<1e-8?"":num(Math.abs(im)))+"j";
    return re===0?(im<0?"−":"")+term:num(re)+(im<0?"−":"＋")+term;
  };
  function outputs(a,b,flip){
    const plus=[a[0]+b[0],a[1]+b[1]],minus=[a[0]-b[0],a[1]-b[1]];
    return flip?[minus,plus]:[plus,minus];
  }
  plots[5]=(wave,picks)=>{
    const w=wave===1?1:0,mode=i(picks,0,3),direct=mode===0;
    // The 8-point view shows precisely the four-point transform in the upper root branch.
    // In direct mode the ghosted butterfly is only a reference; no butterfly is used by that choice.
    const turn=direct?0:i(picks,1,3),flip=!direct&&i(picks,2,2)===1;
    const source=w?[1,2,0,1,-1,0,3,2]:[1,2,0,1];
    let order;
    if(w){
      const rootEven=mode===1?[0,4,1,5]:[0,2,4,6];
      order=[rootEven[0],rootEven[2],rootEven[1],rootEven[3]];
    }else order=mode===2?[0,1,2,3]:[0,2,1,3];
    const input=order.map(n=>[source[n],0]);
    const mid=outputs(input[0],input[1],flip).concat(outputs(input[2],input[3],flip));
    const u=mid[3],t=turn===2?u:turn===1?[-u[1],u[0]]:[u[1],-u[0]];
    const a=outputs(mid[0],mid[2],flip),b=outputs(mid[1],t,flip);
    const out=[a[0],b[0],a[1],b[1]],name=w?"E":"X",budget=w?12:4,spent=direct?(w?64:16):budget;
    const normal=direct?"#879992":C.teal,tw=direct?"#aa9b83":C.brass,jt=turn===2?"1":turn===1?"＋j":"−j";
    const row=[34,56,78,100],start=52,middle=121,dest=212;
    const g=[text(10,15,w?"8 点帧 · 上方 4 点子变换":"4 点帧 · 两级蝶形",{b:true}),
      text(384,15,direct?"当前按定义直算 · 淡色线路供对照":"当前接线计算",{a:"end",s:9.6,c:direct?C.muted:C.teal,b:true}),
      line(280,24,280,111)];
    function link(x1,n1,x2,n2,rot=false){
      const col=rot?tw:normal;
      g.push(line(x1,row[n1],x2,row[n2],col,rot?1.58:1.12,rot?"4 2":""));
    }
    for(const [a1,b1] of [[0,1],[2,3]])for(const src of [a1,b1])for(const dst of [a1,b1])link(start,src,middle,dst);
    for(const [a1,b1] of [[0,2],[1,3]])for(const src of [a1,b1])for(const dst of [a1,b1])link(middle,src,dest,dst,src===3);
    for(let n=0;n<4;n++){
      g.push(text(7,row[n]+3,"x["+order[n]+"] "+num(source[order[n]]),{s:9.0,c:C.ink}),
        dot(start,row[n],2.05,normal),dot(middle,row[n],2.45,C.paper,normal,1.1),dot(dest,row[n],2.45,C.paper,normal,1.1),
        text(220,row[n]+3,name+"["+n+"] "+cxstr(out[n]),{s:9.4,c:normal,b:true}));
    }
    g.push(text(289,37,flip?"上减　下加":"上加　下减",{s:10,c:C.ink,b:true}),
      text(289,58,"虚线权重 ×"+jt,{s:9.6,c:tw,b:true}),
      text(289,80,"复乘 "+spent+" / "+budget,{s:10,c:direct?C.red:C.teal,b:true}),
      text(289,100,w?"E 是上支子谱":"X 是整帧频谱",{s:9,c:C.muted}),
      text(9,115,"输入时标",{s:8.3,c:C.muted}),text(120,115,"二点合并",{s:8.3,c:C.muted,a:"middle"}),
      text(213,115,"四点合并",{s:8.3,c:C.muted,a:"middle"}));
    return svg((w?"八点帧的上支四点子变换。":"四点蝶形。")+(direct?"当前直接 DFT，显示参照蝶形。":"虚线支路乘 "+jt+"。")+"实际复乘 "+spent+" 次，预算 "+budget+" 次。",g);
  };
})();

/* Vector readouts for the five coastal DSP instruments. Each plot is self-contained. */
(() => {
  "use strict";
  const plots = window.CoastPlots ||= {};
  const PI = Math.PI;
  const P = {paper:"#f8f4e9", ivory:"#fffaf0", ink:"#263e3d", muted:"#506963", grid:"#c8c4ad",
    teal:"#176e64", sea:"#d9e8dc", brass:"#986322", sand:"#efe0bb", plum:"#765572", red:"#a64935"};
  function pick(values,picks,idx) { return values[picks?.[idx]] ?? values[0]; }
  function xml(value) {
    return String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
  }
  const pos = number => Number(number.toFixed(2));
  const num = (number,digits=2) => String(Number(number.toFixed(digits))).replace("-","−");
  const point = (x,y) => pos(x)+","+pos(y);
  const trace = points => points.map(([x,y],j)=>(j?"L":"M")+point(x,y)).join("");
  function path(d,color,width=1,fill="none",dash="") {
    return '<path d="'+d+'" stroke="'+color+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round" fill="'+fill+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';
  }
  const line = (x,y,x2,y2,c=P.grid,width=1,dash="") => path("M"+point(x,y)+"L"+point(x2,y2),c,width,"none",dash);
  const rect = (x,y,w,h,fill,rx=0) => '<rect x="'+pos(x)+'" y="'+pos(y)+'" width="'+pos(w)+'" height="'+pos(h)+'" rx="'+rx+'" fill="'+fill+'"/>';
  const dot = (x,y,r,fill,stroke=fill,width=1) => '<circle cx="'+pos(x)+'" cy="'+pos(y)+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
  const diamond = (x,y,r,c) => path("M"+point(x,y-r)+"L"+point(x+r,y)+"L"+point(x,y+r)+"L"+point(x-r,y)+"Z",c,1,c);
  const square = (x,y,r,c) => path("M"+point(x-r,y-r)+"h"+(2*r)+"v"+(2*r)+"h"+(-2*r)+"Z",c,1.25,P.paper);
  function text(x,y,words,opts={}) {
    return '<text x="'+pos(x)+'" y="'+pos(y)+'" fill="'+(opts.c||P.ink)+'" text-anchor="'+(opts.a||"start")+'" font-size="'+(opts.s||10.5)+'" font-weight="'+(opts.b?700:500)+'">'+xml(words)+'</text>';
  }
  function frame(label,items) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120" width="100%" role="img" aria-label="'+xml(label)+'" font-family="system-ui,PingFang SC,Microsoft YaHei,sans-serif"><title>'+xml(label)+'</title><rect x=".5" y=".5" width="399" height="119" rx="9" fill="'+P.paper+'" stroke="'+P.grid+'"/>'+items.join("")+'</svg>';
  }

  const notchCenters=[12,20,28], radii=[.45,.75,.90,.96];
  function notch(f,center,r) {
    const theta=PI*center/40, w=PI*f/40;
    const K=(1-2*r*Math.cos(theta)+r*r)/(2-2*Math.cos(theta));
    const sq=v=>1-2*r*Math.cos(v)+r*r;
    return 2*K*Math.abs(Math.cos(w)-Math.cos(theta))/Math.sqrt(sq(w-theta)*sq(w+theta));
  }
  plots[6]=(wave,picks)=>{
    const center=pick(notchCenters,picks,0), r=pick(radii,picks,1);
    const [f1,f2]=wave===1?[25,28]:[8,20], g1=notch(f1,center,r), g2=notch(f2,center,r);
    const x=f=>29+226*f/40, y=g=>91-65*g/1.55;
    const rows=[text(11,16,"幅频增益 |H|",{b:true}),text(255,16,"中心 "+center+" Hz · r="+r.toFixed(2),{a:"end",s:10,c:P.muted}),
      line(265,8,265,111)];
    // A common vertical scale retains the gain above unity at high frequency
    // for the widest DC-normalised 12 Hz notch.
    [0,.5,1,1.5].forEach(g=>rows.push(line(x(0),y(g),x(40),y(g),P.grid,.7,g?"2 3":""),
      text(23,y(g)+3,num(g),{a:"end",s:8.6,c:P.muted})));
    [0,10,20,30,40].forEach(f=>rows.push(line(x(f),91,x(f),95,P.muted,.8),text(x(f),106,f,{a:"middle",s:9,c:P.muted})));
    const points=Array.from({length:401},(_,i)=>[x(i/10),y(notch(i/10,center,r))]);
    rows.push(path(trace([[x(0),91],...points,[x(40),91]])+"Z","none",0,P.sea),
      path(trace(points),P.teal,1.9),line(x(f1),91,x(f1),y(g1),P.teal,.85,"2 2"),
      line(x(f2),91,x(f2),y(g2),P.brass,.85,"2 2"),dot(x(f1),y(g1),3.35,P.ivory,P.teal,1.7),
      diamond(x(f2),y(g2),3.15,P.brass),text(143,116,"频率 (Hz)",{a:"middle",s:8.6,c:P.muted}),
      text(275,18,"1 V 输入的输出峰值",{b:true,s:10}),
      dot(279,38,3.3,P.ivory,P.teal,1.7),text(287,42,"信标 "+f1+" Hz",{c:P.teal,b:true}),
      text(287,60,num(g1,3)+" V",{b:true,s:13}),
      diamond(279,80,3.3,P.brass),text(287,84,"干扰 "+f2+" Hz",{c:P.brass,b:true}),
      text(287,103,num(g2,3)+" V",{b:true,s:13}));
    return frame("中心 "+center+" Hz，极点半径 "+r+"。"+f1+" Hz 的增益为 "+num(g1,4)+"，"+f2+" Hz 为 "+num(g2,4)+"。",rows);
  };

  const foldedWires=[[[0,7],[1,6],[2,5],[3,4]],[[0,4],[1,5],[2,6],[3,7]],[[0,1],[2,3],[4,5],[6,7]]];
  const firstHalf=[1,3,5,6], wireColors=[P.teal,P.brass,P.plum,"#52798c"];
  plots[7]=(wave,picks)=>{
    const anti=wave===1, pairs=pick(foldedWires,picks,0), mode=pick([0,1,2],picks,1);
    const input=anti?[3,1,-2,4,0,2,-1,1]:[2,-1,3,0,1,2,-2,4];
    const target=firstHalf.concat(anti?[-6,-5,-3,-1]:[6,5,3,1]);
    const sign=mode===2?(anti?-1:1):(mode===0?1:-1), current=Array(8).fill(0);
    const partials=pairs.map(([a,b],j)=>{
      current[a]=firstHalf[j];current[b]=sign*firstHalf[j];
      return firstHalf[j]*(input[a]+sign*input[b]);
    });
    const sum=partials.reduce((a,b)=>a+b,0), cost=mode===2?8:4;
    const x=i=>24+29*i, y=v=>57-4.35*v;
    const out=[text(10,15,"抽头 h[k]",{b:true}),dot(76,11.5,2.8,P.teal),text(83,15,"接线",{c:P.teal,s:9.4}),
      square(123,11.5,2.7,P.brass),text(130,15,"题给",{c:P.brass,s:9.4}),
      line(245,8,245,111),text(256,16,"样本下标",{s:9.8,b:true}),text(387,16,"支路贡献",{a:"end",s:9.8,b:true})];
    for(const level of [-6,0,6])out.push(line(20,y(level),235,y(level),P.grid,level===0?1:.65,level===0?"":"2 3"),
      text(15,y(level)+3,num(level),{a:"end",s:8,c:P.muted}));
    for(let k=0;k<8;k++){
      out.push(line(x(k),y(0),x(k),y(current[k]),P.teal,1.75),dot(x(k),y(current[k]),2.8,P.teal),
        square(x(k)+5,y(target[k]),2.2,P.brass),text(x(k)+1,95,k,{a:"middle",s:8.7,c:P.muted}));
    }
    pairs.forEach(([a,b],j)=>{
      const xa=x(a),xb=x(b),depth=4+(b-a)*1.65;
      out.push(path("M"+point(xa,99)+"Q"+point((xa+xb)/2,99+2*depth)+" "+point(xb,99),wireColors[j],1.35),
        dot(xa,99,1.4,wireColors[j]),dot(xb,99,1.4,wireColors[j]));
      const rowY=31+j*15;
      out.push(dot(259,rowY-3,2.5,wireColors[j]),text(267,rowY,a+" ↔ "+b,{s:9.9,c:P.muted}),
        text(387,rowY,(partials[j]>0?"+":"")+num(partials[j]),{a:"end",b:true,s:10.7,c:wireColors[j]}));
    });
    out.push(line(257,86,388,86,P.grid,.8),text(257,102,"合计 "+num(sum),{b:true,s:12}),
      text(389,102,cost+" 次乘法",{a:"end",s:9.5,c:P.muted}));
    return frame("折叠配对中的四条支路贡献 "+partials.map(v=>num(v)).join("、")+"。输出 "+num(sum)+"，"+cost+" 次乘法。方框是题给的系数。",out);
  };

  function attenuation(normalized,order,ep,type,reference) {
    const omega=2000*Math.tan(PI*normalized/2), v=omega/reference;
    const polynomial=type===0?v**order:(v<=1?Math.cos(order*Math.acos(v)):Math.cosh(order*Math.acosh(v)));
    return 10*Math.log10(1+ep*ep*polynomial*polynomial);
  }
  plots[8]=(wave,picks)=>{
    const [wp,ws,targetP,targetS]=wave===1?[.35,.55,1,32]:[.50,.75,10*Math.log10(2),15];
    const type=pick([0,1],picks,0), order=pick([1,2,3,4,5,6,7],picks,1), exact=pick([true,false],picks,2);
    const ref=exact?2000*Math.tan(PI*wp/2):1000*PI*wp, ep=Math.sqrt(10**(targetP/10)-1);
    const A=f=>attenuation(f,order,ep,type,ref), aP=A(wp),aS=A(ws), depth=wave===1?44:26;
    const x=f=>31+224*f, y=loss=>27+64*loss/depth;
    const chart=[text(10,16,type===0?"巴特沃斯":"切比雪夫Ⅰ型",{b:true}),text(116,16,order+" 阶",{s:10,c:P.muted}),
      text(255,16,"幅度 (dB)",{a:"end",s:9.4,c:P.muted}),line(265,8,265,111)];
    chart.push(rect(x(0),27,x(wp)-x(0),64,"#e3ebdd"),rect(x(ws),27,x(1)-x(ws),64,"#f1e6ce"));
    const middle=wave===1?20:10;
    [0,middle,depth].forEach(a=>chart.push(line(x(0),y(a),x(1),y(a),P.grid,.75,a?"2 3":""),
      text(26,y(a)+3,num(-a),{a:"end",s:8.5,c:P.muted})));
    chart.push(line(x(0),y(targetP),x(wp),y(targetP),P.teal,.95,"3 2"),
      line(x(ws),y(targetS),x(1),y(targetS),P.brass,1.1,"3 2"),
      line(x(wp),27,x(wp),91,P.teal,.8,"2 3"),line(x(ws),27,x(ws),91,P.brass,.8,"2 3"));
    // Stop at the plotting floor instead of drawing the clipped stopband as
    // a fictitious flat response. Exact edge readouts remain available.
    const series=[];
    let lastF=0, lastLoss=A(0);
    for(let i=0;i<=320;i++){
      const f=i/320, loss=A(Math.min(.99999999,f));
      if(loss>depth){
        const crossF=lastF+(f-lastF)*(depth-lastLoss)/(loss-lastLoss);
        series.push([x(crossF),91]);
        break;
      }
      series.push([x(f),y(loss)]);
      lastF=f;lastLoss=loss;
    }
    chart.push(path(trace(series),P.teal,1.85));
    function edgeMarker(f,a,isPass) {
      if(a<=depth) return isPass?dot(x(f),y(a),3.2,P.ivory,P.teal,1.55):diamond(x(f),y(a),3.2,P.brass);
      return path("M"+point(x(f)-3.1,86)+"L"+point(x(f)+3.1,86)+"L"+point(x(f),91)+"Z",isPass?P.teal:P.brass,1,isPass?P.teal:P.brass);
    }
    chart.push(edgeMarker(wp,aP,true),edgeMarker(ws,aS,false),text(x(0),104,"0",{a:"middle",s:9,c:P.muted}),
      text(x(wp),104,num(wp)+"π",{a:"middle",s:9,c:P.teal}),text(x(ws),104,num(ws)+"π",{a:"middle",s:9,c:P.brass}),
      text(x(1),104,"π",{a:"middle",s:9,c:P.muted}),text(143,116,"数字角频率 (rad/样本)",{a:"middle",s:8.5,c:P.muted}),
      text(275,17,"数字边缘的实际衰减",{s:10,b:true}),dot(280,33,3,P.ivory,P.teal,1.5),
      text(289,37,"通带 "+num(aP,2)+" dB",{b:true,c:P.teal}),diamond(280,52,3,P.brass),
      text(289,56,"阻带 "+num(aS,2)+" dB",{b:true,c:P.brass}),
      line(276,67,387,67,P.grid,.8),text(275,83,"本次原型通带边缘",{s:9.4,c:P.muted}),
      text(275,101,num(ref,1)+" rad/s",{b:true,s:11.3}));
    return frame("采用"+(exact?"逐边预畸变":"线性近似")+"标定原型，数字通带、阻带边缘的衰减为 "+num(aP,3)+" 和 "+num(aS,3)+" dB，曲线显示的是负衰减值。",chart);
  };

  plots[10]=(wave,picks)=>{
    const slow=wave===1,f=slow?.12:.70,rho=slow?.75:0;
    const same=pick([true,false],picks,0), a=pick([.5,.75,1],picks,1), b=1-a;
    const cov=same?4*rho:0;
    const terms=[4*a*a,4*b*b,2*a*b*cov];
    const variance=terms.reduce((sum,value)=>sum+value,0);
    const x=n=>22+n*16.6,y=v=>59-24*v;
    const waveAt=n=>Math.cos(PI*f*n);
    const before=[],after=[];
    for(let n=0;n<=12;n++){
      before.push([x(n),y(waveAt(n))]);
      after.push([x(n),y(a*waveAt(n)+b*waveAt(same?n:n-1))]);
    }
    const g=[text(10,16,"信标样值",{b:true}),dot(80,11.5,3.05,P.paper,P.brass,1.35),
      text(87,15,"输入",{s:9.5,c:P.brass}),diamond(128,11.5,2.8,P.teal),text(135,15,"合并",{s:9.5,c:P.teal}),
      line(234,8,234,111),text(245,16,"输出噪声方差",{b:true}),text(389,16,"mV²",{a:"end",c:P.muted,s:9.3})];
    [-1,0,1].forEach(v=>g.push(line(20,y(v),224,y(v),P.grid,v===0?1:.67,v===0?"":"2 3"),
      text(16,y(v)+3,num(v),{a:"end",s:8,c:P.muted})));
    g.push(path(trace(before),P.brass,1,"none","3 2"),path(trace(after),P.teal,1.4));
    before.forEach(([px,py])=>g.push(dot(px,py,3.15,P.paper,P.brass,1.2)));
    after.forEach(([px,py])=>g.push(diamond(px,py,1.85,P.teal)));
    [0,4,8,12].forEach(n=>g.push(text(x(n),99,n,{a:"middle",s:8.8,c:P.muted})));
    g.push(text(122,114,(same?"同拍两站":"相邻两拍")+" · "+num(f)+"π rad/样本",{a:"middle",s:9,c:P.muted}));
    const left=248,right=384, bx=v=>left+(right-left)*v/4;
    let acc=0;
    g.push(rect(left,31,right-left,11,"#e3dfd1",2));
    const colors=[P.teal,"#72a798",P.brass];
    terms.forEach((v,i)=>{
      if(v>0)g.push(rect(bx(acc),31,bx(acc+v)-bx(acc),11,colors[i]));
      acc+=v;
    });
    const limit=bx(2.1);
    g.push(line(limit,24,limit,46,P.red,1.45,"2 2"),text(left,55,"0",{a:"middle",s:8.6,c:P.muted}),
      text(limit,55,"限 2.1",{a:"middle",s:8.8,c:P.red}),text(right,55,"4",{a:"middle",s:8.6,c:P.muted}),
      text(245,74,"两路各自贡献",{s:9.6,c:P.muted}),text(389,74,num(terms[0])+" + "+num(terms[1]),{a:"end",s:10,b:true,c:P.teal}),
      text(245,90,"相关贡献 2abC",{s:9.6,c:P.muted}),text(389,90,"+"+num(terms[2]),{a:"end",s:10,b:true,c:P.brass}),
      text(245,109,"总方差",{s:9.6,b:true}),text(389,109,num(variance,3)+" mV²",{s:11.7,b:true,a:"end",c:variance<=2.1?P.teal:P.red}));
    return frame("图左为去掉噪声后的单位峰值信标输入、输出样值。图右将噪声方差分成 "+terms.map(v=>num(v)).join("、")+" 三项，总和 "+num(variance)+" 平方毫伏。",g);
  };

  const quantSets=[[.30,.34,-.42],[1.18,1.27,-1.12]];
  plots[11]=(wave,picks)=>{
    const strong=wave===1, samples=quantSets[strong?1:0];
    const bits=pick([3,4,5,6],picks,0),A=pick([.5,1,2],picks,1), half=2**(bits-1),step=A/half;
    const minCode=-half,maxCode=half-1;
    const encoded=samples.map(v=>{
      const near=Math.sign(v)*Math.round(Math.abs(v/step));
      const k=Math.min(maxCode,Math.max(minCode,near));
      return {k,q:k*step,saturated:k!==near};
    });
    const extent=strong?1.50:.50, x=v=>32+210*(v+extent)/(2*extent),y=v=>91-65*(v+extent)/(2*extent);
    const ticks=strong?[-1,0,1]:[-.5,0,.5];
    const g=[text(10,15,"Q(x) 对输入 x",{b:true}),text(241,15,bits+" 位 · ±"+num(A)+" V",{a:"end",c:P.muted,s:9.6}),
      line(250,8,250,111),text(260,16,"输入 → 输出 (V)",{b:true,s:10.2}),text(388,16,"码",{a:"end",b:true,s:9.9})];
    // Only the horizontal plateaus outside the nearest available code are
    // saturated. The physical voltage range is the same on both axes.
    const satLeft=(minCode-.5)*step,satRight=(maxCode+.5)*step;
    if(satLeft>-extent)g.push(rect(x(-extent),26,x(satLeft)-x(-extent),65,"#f0e0cf"));
    if(satRight<extent)g.push(rect(x(satRight),26,x(extent)-x(satRight),65,"#f0e0cf"));
    ticks.forEach(v=>g.push(line(x(-extent),y(v),x(extent),y(v),P.grid,v===0?.95:.65,v===0?"":"2 3"),
      text(26,y(v)+3,num(v),{a:"end",s:8.4,c:P.muted}),
      line(x(v),91,x(v),94,P.muted,.75),text(x(v),104,num(v),{a:"middle",s:8.7,c:P.muted})));
    g.push(line(x(0),26,x(0),91,P.grid,.8),line(x(-extent),y(-extent),x(extent),y(extent),P.brass,.85,"3 3"));
    // Intersect each nearest-rounding interval with the view. Code limits
    // continue horizontally all the way to the left/right plot edge.
    const stair=[];
    for(let k=minCode;k<=maxCode;k++){
      const lo=Math.max(-extent,k===minCode?-Infinity:(k-.5)*step);
      const hi=Math.min(extent,k===maxCode?Infinity:(k+.5)*step);
      if(hi<=lo)continue;
      stair.push([x(lo),y(k*step)],[x(hi),y(k*step)]);
    }
    g.push(path(trace(stair),P.teal,1.7),text(137,116,"输入 x (V) · 虚线为 Q=x",{a:"middle",s:8.7,c:P.muted}));
    const markers=[
      (px,py)=>dot(px,py,3.5,P.paper,P.teal,1.65),
      (px,py)=>diamond(px,py,2.9,P.brass),
      (px,py)=>square(px,py,2.6,P.plum)
    ];
    const inks=[P.teal,P.brass,P.plum];
    for(let j=0;j<samples.length;j++){
      const item=encoded[j],yy=35+j*17;
      g.push(markers[j](x(samples[j]),y(item.q)),markers[j](264,yy-3),
        text(272,yy,num(samples[j])+" → "+num(item.q,5),{s:10.1,c:inks[j]}),
        text(389,yy,num(item.k),{a:"end",s:10.4,b:true,c:item.saturated?P.red:inks[j]}));
    }
    const hits=encoded.filter(e=>e.saturated).length;
    g.push(line(261,79,388,79,P.grid,.8),text(260,94,"步长 Δ",{s:9.6,c:P.muted}),
      text(389,94,num(1000*step,3)+" mV",{a:"end",b:true,s:10.4}),text(260,109,"饱和次数",{s:9.6,c:P.muted}),
      text(389,109,hits+"/3",{a:"end",b:true,s:10,c:hits?P.red:P.teal}));
    return frame("最近值舍入的补码量化台阶，铜色虚线为连续输入，阴影表示最近码越界。三个样本的输出码分别为 "+encoded.map(o=>num(o.k)).join("、")+"，步长 "+num(step,6)+" 伏。",g);
  };
})();
