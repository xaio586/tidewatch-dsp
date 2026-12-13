const DSP = (() => {
  const tau=2*Math.PI, mint="#8be5c6", gold="#ffc68b", blue="#97c6ff", violet="#d0b0fa";
  const span=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const sum=xs=>xs.reduce((a,b)=>a+b,0);
  const mod=(n,p)=>((n%p)+p)%p;
  const fmt=(n,p=2)=>Math.abs(n)<.5*10**(-p)?"0":Number(n.toFixed(p)).toString().replace(/^-/, "−");
  const cfmt=([a,b])=>Math.abs(b)<1e-8?fmt(a):((Math.abs(a)<1e-8?"":fmt(a))+(b<0?"−":Math.abs(a)<1e-8?"":"+")+(Math.abs(Math.abs(b)-1)<1e-8?"":fmt(Math.abs(b)))+"j");
  const ft=(xs,w)=>xs.reduce(([a,b],x,n)=>[a+x*Math.cos(w*n),b-x*Math.sin(w*n)],[0,0]);
  const mag=z=>Math.hypot(...z);
  const sample=(f,t)=>Math.cos(tau*8*t)+.5*Math.cos(tau*f*t);
  const folded=(f,rate)=>Math.abs(mod(f+rate/2,rate)-rate/2);
  const firKernel=(m,fc,win)=>{
    const d=(m-1)/2;
    const h=span(m,n=>{const k=n-d;return (k===0?2*fc/64:Math.sin(tau*fc*k/64)/(Math.PI*k))*(win==="hamming"?.54-.46*Math.cos(tau*n/(m-1)):1)});
    const gain=sum(h);return h.map(v=>v/gain);
  };
  const butter=(fc,stop,atten)=>{
    const ratio=Math.tan(Math.PI*stop/64)/Math.tan(Math.PI*fc/64);
    const order=Math.max(1,Math.ceil(Math.log(10**(atten/10)-1)/(2*Math.log(ratio))));
    const loss=f=>f>=32?Infinity:10*Math.log10(1+(Math.tan(Math.PI*f/64)/Math.tan(Math.PI*fc/64))**(2*order));
    return {order,ratio,loss};
  };
  const conv=(x,h)=>span(x.length+h.length-1,n=>sum(x.map((v,k)=>v*(h[n-k]||0))));
  const circle=(x,h,N)=>span(N,n=>sum(span(N,k=>(x[k]||0)*(h[mod(n-k,N)]||0))));
  const roundSym=n=>Math.sign(n)*Math.floor(Math.abs(n)+.5);
  const ticks=(start,end,step)=>span(Math.floor((end-start)/step+1e-9)+1,i=>start+i*step);
  const pts=(n,fn,lo=0,hi=1)=>span(n,i=>{const x=lo+(hi-lo)*i/(n-1);return [x,fn(x)]});
  const seq=(arr)=>arr.map((v,i)=>[i,v]);
  const curve=(p,c=mint,type="line",r=3)=>({p,c,type,r});
  const L=(name,min,max,step,def,unit="")=>({type:"range",name,min,max,step,def,unit});
  const S=(name,options,def)=>({type:"select",name,options,def});
  const legend=pairs=>'<div class="plot-legend">'+pairs.map(([c,label])=>'<span><i style="background:'+c+'"></i>'+label+'</span>').join("")+'</div>';
  function chart(title,xlabel,xlim,ylim,xticks,yticks,layers,height=177){
    if(document.body.classList.contains("focus-mode")&&innerWidth>innerHeight){
      const available=Math.max(height,innerHeight-160),twoPlots=lessonId==="fir"||lessonId==="random";
      height=Math.round(Math.max(height,Math.min(height*1.85,available*(twoPlots?.44:.83))));
    }
    const width=Math.min(840,Math.max(282,Math.round(document.querySelector(".scope")?.clientWidth||560)));
    const left=45,right=20,top=29,bottom=height-27,inner=width-left-right;
    const X=x=>left+inner*(x-xlim[0])/(xlim[1]-xlim[0]), Y=y=>bottom-(bottom-top)*(y-ylim[0])/(ylim[1]-ylim[0]);
    const baseline=Y(Math.max(ylim[0],Math.min(0,ylim[1]))), coord=v=>v.toFixed(2);
    let out='<svg class="plot" viewBox="0 0 '+width+' '+height+'" role="img" aria-label="'+title+'"><title>'+title+'</title><text x="4" y="16">'+title+'</text><text text-anchor="end" x="'+(width-2)+'" y="16">'+xlabel+'</text>';
    for(const v of xticks){const [n,t]=Array.isArray(v)?v:[v,fmt(v)];out+='<path class="grid" d="M'+X(n)+' '+top+'V'+bottom+'"/><text text-anchor="middle" x="'+X(n)+'" y="'+(height-7)+'">'+t+'</text>'}
    for(const v of yticks){const [n,t]=Array.isArray(v)?v:[v,fmt(v)];out+='<path class="grid" d="M'+left+' '+Y(n)+'H'+(width-right)+'"/><text text-anchor="end" x="'+(left-5)+'" y="'+(Y(n)+4)+'">'+t+'</text>'}
    out+='<path class="axis" d="M'+left+' '+baseline+'H'+(width-right)+'"/>';
    for(const {p,c,type,r} of layers){
      const pp=p.filter(([x,y])=>Number.isFinite(y)&&x>=xlim[0]-1e-7&&x<=xlim[1]+1e-7).map(([x,y])=>[coord(X(x)),coord(Y(Math.max(ylim[0],Math.min(ylim[1],y))))]);
      if(type==="line"||type==="dash"){out+='<path fill="none" stroke="'+c+'" stroke-width="2.2" '+(type==="dash"?'stroke-dasharray="5 4"':'')+' d="'+pp.map(([x,y],i)=>(i?"L":"M")+x+" "+y).join(" ")+'"/>'}
      else{out+=pp.map(([x,y])=>(type==="stem"?'<path stroke="'+c+'" stroke-width="1.6" d="M'+x+' '+baseline+'V'+y+'"/>':'')+'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>').join("")}
    }
    return out+'</svg>';
  }
  const book = {
    sampling:{title:"同一个信号，换一个采样率",instruction:"先看 64 Hz，再把采样率拖到 32 Hz。盯着连续曲线与圆点，判断它们还能区分哪两个频率。",controls:{rate:L("采样率",16,96,1,64," Hz"),tone:L("第二个频率",10,28,1,20," Hz")},draw(s){
      const f=s.tone,r=s.rate,alias=folded(f,r),end=.25;
      const actual=pts(361,t=>sample(f,t),0,end),samples=span(Math.floor(r*end)+1,n=>[n/r,sample(f,n/r)]),recon=pts(361,t=>sample(alias,t),0,end);
      const p=chart("幅值","时间 t / s",[0,end],[-1.65,1.65],[0,.125,.25],[-1,0,1],[curve(actual,mint),curve(recon,gold,"dash"),curve(samples,blue,"dot",3.5)],213);
      return {graph:p+legend([[mint,"模拟输入"],[blue,"采样值"],[gold,"基带等效曲线"]]),read:'奈奎斯特频率 <b>'+fmt(r/2)+' Hz</b>。'+f+' Hz 分量在主频带中对应 <b>'+fmt(alias)+' Hz</b>，数字角频率为 '+fmt(2*f/r,3)+'π rad/样本（折回前）。'+(Math.abs(alias-f)>.001?'两条曲线都穿过每个采样点。':'输入分量均在奈奎斯特频率以内或边界上，两条线重合。')};
    }},
    lti:{title:"把卷积拆成每一项乘法",instruction:"移动输出下标。看哪个输入样本乘上哪个系数，再把该列加起来。",controls:{n:L("输出下标 n",0,4,1,2)},draw(s){
      const x=[1,2,3],h=[1,-1,.5],y=conv(x,h),n=s.n;
      return {graph:chart("输出 y[n]","下标 n",[0,4],[-3,4],ticks(0,4,1),[-2,0,2,4],[curve(seq(y),mint,"stem"),curve([[n,y[n]]],gold,"dot",6)],191)+legend([[mint,"全部输出"],[gold,"当前求和位置"]]),read:'固定 n='+n+'，三个乘积为 '+x.map((v,k)=>v+' × ('+fmt(h[n-k]||0)+')').join(' ＋ ')+'，相加得 <b>y['+n+'] = '+fmt(y[n])+'</b>。输入 x=[1, 2, 3]，响应 h=[1, −1, ½]，范围外取零。'};
    }},
    dtft:{title:"沿着连续频率逐点求和",instruction:"取课堂题那六个样值，拖动 ω。左图标出该频率的模，读数同时显示相加得到的复数。",controls:{w:L("数字频率 ω/π",0,2,.025,0)},draw(s){
      const x=[0,-1,2,0,-2,1],v=ft(x,Math.PI*s.w);
      return {graph:chart("幅度 |X|","ω / π",[0,2],[0,6],[0,.5,1,1.5,2],[0,2,4,6],[curve(pts(289,t=>mag(ft(x,Math.PI*t)),0,2)),curve([[s.w,mag(v)]],gold,"dot",5)],199)+legend([[mint,"六个样本的 DTFT"],[gold,"当前连续频率"]]),read:'ω = <b>'+fmt(s.w,3)+'π</b>，复数和为 <b>'+cfmt(v)+'</b>，模为 '+fmt(mag(v),3)+'。在 0 处直接相加，在 π 处交替加减。再前进 2π，各项转过整数圈，回到同一个和。'};
    }},
    roc:{title:"同一极点，切换收敛域",instruction:"拖动实极点 a，再切换序列方向。虚线圆是单位圆，着色区满足当前的收敛条件。",controls:{a:L("实极点 a",.2,1.6,.05,.65),side:S("收敛域",[["out","外侧 · 右边序列"],["in","内侧 · 左边序列"]],"out")},draw(s){
      const outside=s.side==="out",a=s.a,rad=56,rr=rad*a,cx=140,cy=106;
      const g='<svg class="plot" viewBox="0 0 280 210" style="max-height:230px" role="img" aria-label="z 平面、极点和收敛域"><defs><clipPath id="rocBox"><rect x="24" y="7" width="230" height="192" rx="8"/></clipPath></defs><g clip-path="url(#rocBox)"><rect x="24" y="7" width="230" height="192" fill="'+(outside?'#2a5752':'#102e35')+'"/><circle cx="140" cy="106" r="'+rr+'" fill="'+(outside?'#102e35':'#2a5752')+'" stroke="#8be5c6" stroke-width="1.5"/><path class="axis" d="M30 106H250 M140 12V193"/><circle cx="140" cy="106" r="56" stroke="#ffc68b" fill="none" stroke-dasharray="4 3" stroke-width="2"/><path d="M'+(cx+rr-5)+' 101l10 10m0-10l-10 10" stroke="#ffb87c" stroke-width="3"/></g><text x="225" y="125">Re</text><text x="148" y="22">Im</text><text x="127" y="124">0</text></svg>';
      const stable=outside?a<1:a>1;
      return {graph:g+legend([[mint,"收敛域边界"],[gold,"单位圆（虚线）与实极点 ×"]]),read:'ROC 为 <b>|z| '+(outside?'&gt;':'&lt;')+' '+fmt(a)+'</b>。逆变换是 '+(outside?'aⁿu[n]，由 n=0 向右延伸':'−aⁿu[−n−1]，由 n=−1 向左延伸')+'。若这是冲激响应，系统'+(outside?'因果':'非因果')+'，且'+(stable?'单位圆在域内，BIBO 稳定。':'单位圆未包含在域内，BIBO 不稳定。')};
    }},
    dft:{title:"在同一条 DTFT 曲线上取点",instruction:"先固定观测长度，只增加 DFT 点数。再换成 8 与 10 Hz，增加实际记录长度，比较曲线本身怎样变化。",controls:{len:S("实际记录 L",[[16,"16 个样本"],[32,"32 个样本"],[64,"64 个样本"]],16),N:S("DFT 点数 N",[[16,"16 点"],[32,"32 点"],[64,"64 点"],[128,"128 点"]],16),tone:S("输入分量",[[20,"8 Hz 与 20 Hz"],[10,"8 Hz 与 10 Hz"]],20)},draw(s){
      const N=s.N,L=s.len,x=span(L,n=>sample(s.tone,n/64));const F=f=>mag(ft(x,tau*f/64));
      const peak=Math.ceil(Math.max(...pts(257,F,0,32).map(p=>p[1]))/4)*4;
      const dots=span(N/2+1,k=>[k*64/N,F(k*64/N)]);
      return {graph:chart("幅度 |X|","正频率 f / Hz",[0,32],[0,peak],[0,8,16,24,32],[0,peak/2,peak],[curve(pts(321,F,0,32)),curve(dots,gold,"stem",N>64?2:3)],215)+legend([[mint,"有限记录的连续 DTFT"],[gold,"等间距 DFT 点"]]),read:'fₛ=64 Hz，观察 <b>'+fmt(L/64,3)+' s</b>，补 '+(N-L)+' 个零，频点间隔 <b>'+fmt(64/N,3)+' Hz</b>。8 Hz 对应 k='+fmt(8*N/64)+'。改变 N 只改变取点的疏密，改变 L 会改变窗宽和谱形。'};
    }},
    circular:{title:"看尾巴怎样折回开头",instruction:"先算完整的四项输出，再把 DFT 长度从 4 改成 3。移动下标核对当前点。",controls:{N:S("循环长度 N",[[3,"3 点"],[4,"4 点"],[5,"5 点"]],3),n:L("输出下标 n",0,4,1,0)},draw(s){
      const N=s.N,n=s.n,x=[1,2,3],h=[1,1],lin=conv(x,h),y=circle(x,h,N),indices=span(lin.length,i=>i).filter(i=>i%N===n);
      return {graph:chart("卷积输出","下标 n",[-.2,4.2],[0,6],[0,1,2,3,4],[0,3,6],[curve(seq(lin).map(([i,v])=>[i-.07,v]),blue,"stem"),curve(seq(y).map(([i,v])=>[i+.07,v]),mint,"stem"),curve([[n+.07,y[n]]],gold,"dot",5)],190)+legend([[blue,"线性卷积"],[mint,"N 点循环卷积"]]),read:'把下标除以 '+N+' 后余数相同的线性输出相加。当前 n='+n+'，'+(indices.length?indices.map(i=>'y线['+i+']').join(' + ')+' = '+indices.map(i=>lin[i]).join(' + '):'没有对应的非零项')+'，得 <b>'+fmt(y[n])+'</b>。循环输出为 ['+y.join(', ')+']。'};
    }},
    fft:{title:"逐级看 4 点基 2 蝶形",instruction:"输入 x=[1,2,0,0]，按偶、奇分组。用滑块逐级看中间值，也可以播放这段推导。",controls:{stage:L("蝶形阶段",0,2,1,0)},play:"stage",draw(s){
      const stage=s.stage, cols=[[1,0,2,0],[1,1,2,2],["3","1−2j","−1","1+2j"]];
      const xs=[62,200,343],ys=[48,83,118,153],edges=[[0,0],[0,1],[1,0],[1,1],[2,2],[2,3],[3,2],[3,3]];
      let g='<svg class="plot" viewBox="0 0 407 185" role="img" aria-label="四点 FFT 蝶形的两级加减，先按偶奇排序，再合并输出">';
      [[edges,0],[[[0,0],[0,2],[2,0],[2,2],[1,1],[1,3],[3,1],[3,3]],1]].forEach(([es,p])=>{for(const [u,v] of es)g+='<path d="M'+(xs[p]+20)+' '+ys[u]+' L'+(xs[p+1]-22)+' '+ys[v]+'" stroke="'+(stage===p+1?gold:'#53706c')+'" fill="none" stroke-width="'+(stage===p+1?2:1)+'"/>'});
      ["偶奇排列","两次 2 点 DFT","自然顺序 X[k]"].forEach((t,i)=>{g+='<text x="'+xs[i]+'" y="17" text-anchor="middle">'+t+'</text>';for(let n=0;n<4;n++)g+='<rect x="'+(xs[i]-29)+'" y="'+(ys[n]-12)+'" width="58" height="24" rx="6" fill="'+(stage===i?'#305851':'#193b40')+'"/><text x="'+xs[i]+'" y="'+(ys[n]+5)+'" text-anchor="middle">'+(i<=stage?cols[i][n]:'·')+'</text>'});
      const desc=['按 x[0], x[2], x[1], x[3] 排列，偶支为 [1,0]，奇支为 [2,0]。','每个 2 点 DFT 做一加一减，得到 E=[1,1]、O=[2,2]。','W₄=−j。X[1]=1−2j，X[3]=1+2j。四个输出按 k 排列为 [3, 1−2j, −1, 1+2j]。'];
      return {graph:g+'</svg>',read:desc[stage]};
    }},
    response:{title:"在频响上读两个音调的增益",instruction:"滑动反馈系数。图上的两个点就是输入 8 Hz 和 20 Hz 分别要乘的幅度。",controls:{a:L("反馈系数 a",-.85,.95,.05,.6)},audio:true,draw(s){
      const a=s.a,g=f=>(1-a)/Math.hypot(1-a*Math.cos(tau*f/64),a*Math.sin(tau*f/64)),pk=Math.max(1,g(32));
      return {graph:chart("增益 |H|","频率 f / Hz",[0,32],[0,pk*1.05],[0,8,16,24,32],[0,pk/2,pk],[curve(pts(241,g,0,32)),curve([[8,g(8)],[20,g(20)]],gold,"dot",5)],190)+legend([[mint,"(1−a)/(1−az⁻¹) 的幅频"],[gold,"输入的两个频率"]]),read:'8 Hz 增益 <b>'+fmt(g(8),3)+'</b>，20 Hz 增益 <b>'+fmt(g(20),3)+'</b>。输入两项的幅度是 1 和 0.5，稳态输出幅度是 '+fmt(g(8),3)+' 和 '+fmt(.5*g(20),3)+'。试听将频率同比放大 40 倍。',gains:[g(8),g(20)],phases:[8,20].map(f=>-Math.atan2(a*Math.sin(tau*f/64),1-a*Math.cos(tau*f/64)))};
    }},
    fir:{title:"从有限抽头看出低通的边界",instruction:"用同一个截止频率，先增加抽头数，再比较两种窗。观察过渡带和阻带起伏。",controls:{m:L("抽头数 M",7,63,2,17),fc:L("理想截止",5,25,1,14," Hz"),win:S("窗函数",[["hamming","汉明窗"],["rect","矩形窗"]],"hamming")},audio:true,draw(s){
      const h=firKernel(s.m,s.fc,s.win),g=f=>mag(ft(h,tau*f/64)),db=f=>Math.max(-80,20*Math.log10(Math.max(1e-9,g(f))));
      const g1=chart("幅频 / dB","频率 f / Hz",[0,32],[-80,6],[0,8,16,24,32],[-80,-40,0],[curve(pts(321,db,0,32)),curve([[8,db(8)],[20,db(20)]],gold,"dot",4)],166);
      const v=Math.max(...h.map(Math.abs));return {graph:g1+chart("冲激响应 h[n]","抽头 n",[0,s.m-1],[-v*.45,v*1.05],[0,(s.m-1)/2,s.m-1],[0,v],[curve(seq(h),blue,"stem",2.4)],128),read:'M='+s.m+'，因果对称 FIR 的群延迟是 <b>'+(s.m-1)/2+' 个样本</b>（相位可定义的频段）。直流增益已归一。20 Hz 衰减 '+fmt(-20*Math.log10(Math.max(1e-9,g(20))),2)+' dB。试听使用同一输入，频率同比放大 40 倍。',gains:[g(8),g(20)],phases:[8,20].map(f=>{const z=ft(h,tau*f/64);return Math.atan2(z[1],z[0])})};
    }},
    iir:{title:"把两条边缘指标放到一张图上",instruction:"半功率边缘固定在 16 Hz。把阻带边缘移近或提高要求，看看满足指标的最低阶数何时跳变。",controls:{stop:L("阻带边缘",18,30,1,24," Hz"),atten:L("最小阻带衰减",6,42,1,15," dB")},draw(s){
      const b=butter(16,s.stop,s.atten),cap=Math.max(48,s.atten+12),act=b.loss(s.stop);
      return {graph:chart("幅度 / dB","频率 f / Hz",[0,32],[-cap,2],[0,8,16,24,32],[-cap,-cap/2,0],[curve(pts(321,f=>-Math.min(cap,b.loss(f)),0,32)),curve([[s.stop,-s.atten],[32,-s.atten]],gold,"dash"),curve([[16,-b.loss(16)],[s.stop,-act]],blue,"dot",4)],200)+legend([[mint,"Butterworth 数字低通"],[gold,"阻带幅度上限"],[blue,"实际边缘值"]]),read:'fₛ=64 Hz，预畸变后频率比 <b>'+fmt(b.ratio,3)+'</b>，最低阶数 <b>N='+b.order+'</b>。半功率处衰减 3.0103 dB，阻带边缘实际衰减 '+fmt(act,2)+' dB，要求至少 '+s.atten+' dB。'};
    }},
    random:{title:"同一个系数怎样改变相关和功率谱",instruction:"给零均值白噪声加一份延时的自身。改变 a 的正负，比较零频、π 处的功率谱与左右相邻点的相关。",controls:{a:L("延时支路 a",-1,1,.05,.5),v:L("输入方差 σ²",.25,2,.25,1)},draw(s){
      const {a,v}=s,P=w=>v*(1+a*a+2*a*Math.cos(w*Math.PI)),peak=v*(1+Math.abs(a))**2;
      return {graph:chart("功率谱 Sᵧ","ω / π",[-1,1],[0,peak*1.05],[-1,-.5,0,.5,1],[0,peak/2,peak],[curve(pts(161,P,-1,1))],155)+chart("自相关 Rᵧ[m]","时延 m",[-2,2],[-v*1.1,v*(1+a*a)*1.1],[-2,-1,0,1,2],[-v,0,v*(1+a*a)],[curve([[-2,0],[-1,v*a],[0,v*(1+a*a)],[1,v*a],[2,0]],gold,"stem")],133),read:'Rᵧ[0]=<b>'+fmt(v*(1+a*a),3)+'</b> 是输出功率，Rᵧ[±1]='+fmt(v*a,3)+'。Sᵧ(0)='+fmt(P(0),3)+'，Sᵧ(π)='+fmt(P(1),3)+'。两张图是一对 DTFT。'};
    }},
    precision:{title:"零输入下追踪反馈量化误差",instruction:"理想递推 y[n]=a y[n−1] 本会衰减到零。切换量化方法，看每次把反馈写回寄存器后的输出。",controls:{a:L("反馈系数 a",-.95,.95,.05,.75),bits:L("小数位数 B",2,8,1,3),method:S("量化方式",[["round","舍入 · 半步远离零"],["trunc","向零截断"]],"round")},draw(s){
      const step=2**(-s.bits),quant=v=>(s.method==="round"?roundSym(v/step):Math.trunc(v/step))*step;
      const y=[.75];for(let n=1;n<=24;n++)y.push(quant(s.a*y[n-1]));
      return {graph:chart("零输入响应","样本 n",[0,24],[-.85,.85],[0,6,12,18,24],[-.75,0,.75],[curve(span(25,n=>[n,.75*s.a**n]),blue,"dash"),curve(seq(y)),curve(seq(y),mint,"dot",2.2)],190)+legend([[blue,"无限精度"],[mint,"每步量化"]]),read:'初始 y[0]=0.75，量化步长 <b>'+fmt(step,5)+'</b>。最后四项为 ['+y.slice(-4).map(v=>fmt(v,5)).join(', ')+']。'+(y.at(-1)===0?'当前递推已归零。':(Math.abs(y.at(-1))===Math.abs(y.at(-2))?'有限精度状态进入非零定点或两点循环。':'当前时间窗内仍在衰减。'))};
    }}
  };
  return {book,fmt,ft,mag,folded,conv,circle,firKernel,butter,roundSym};
})();
