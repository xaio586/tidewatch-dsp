"use strict";
window.TideCoach=(()=>{
  const G=window.SignalGame;
  const n=(v,p=3)=>Number(v.toFixed(p)).toString();
  const pct=v=>n(v*100,1)+"%";
  const frac=(a,b)=>'<span class="td-frac"><span>'+a+'</span><span>'+b+'</span></span>';
  const eq=(a)=>'<span class="td-math">'+a+'</span>';
  const pieces={
    clock:["决定一秒采几次","T = "+frac("1","fₛ")+"　ω = "+frac("2πf","fₛ"),"f 是进入岸站的频率（Hz），fₛ 是每秒采样次数。两次采样之间，正弦信号前进 ω 弧度。","samplingBase"],
    prism:["把频率排进格子","Δf = "+frac("fₛ","N")+"　k = "+frac("f","Δf"),"N 是计算的频点数。多补一些零可以把频率网格画细，分开邻近峰还取决于真实记录长度。","dftGrid"],
    notch:["让指定频率安静下来","ω₀ = "+frac("2πf₀","fₛ")+"　z₀ = e<sup>±jω₀</sup>","在单位圆上对准这个角度放一对零点，这个频率的幅度就变成零。拨错位置，信标也会被消掉。","rocPoles"],
    lens:["延长实际观察时间","T<sub>观测</sub> = "+frac("L","fₛ")+"　B<sub>主瓣</sub> = "+frac("2fₛ","L"),"L 是实际采的点数。固定时钟下看得越久，矩形窗的主瓣越窄，两条靠近的线越容易分开。","dftGrid"],
    guard:["在采样前挡住高频","|Hₐ(jΩ)|² = "+frac("1","1 + (Ω/Ω<sub>c</sub>)<sup>2n</sup>"),"模拟低通先让远高于截止值的干扰变小。等高频已经折回信标的位置，后面的数字陷波会连信标一起打中。","samplingBand"],
    fir:["用对称的几项做平滑","y[n] = ∑ h[m]x[n−m]　τ<sub>g</sub> = "+frac("M−1","2"),"每个输出用到最近 M 个样本。实系数对称时，在非零响应且相位可导处，群延迟固定为 (M−1)/2 个样本。","foldPhase"],
    pole:["按通带要求设计数字低通","Ω = "+frac("2","T")+" tan "+frac("ω","2"),"先预畸变，再把模拟原型变成数字滤波器。巴特沃斯通带单调，切比雪夫 I 型允许给定的通带纹波。","butterDesign"],
    fft:["在预算内算完更多频点","X[k] = E[k] + W<sub>N</sub><sup>k</sup>O[k]","把偶数位和奇数位分别变换，再用蝶形把上、下半谱算出来。相同输入和 N 时，FFT 与直接 DFT 得到相同结果。","fftFour"],
    codec:["把幅度记得更细","Δ = 2<sup>−B</sup>　|e| ≤ "+frac("Δ","2"),"B 是小数位数。多一位，最小刻度减半。在无溢出的舍入情形，最坏的舍入误差也减半。","roundNoise"]
  };
  function liveUnit(id,g,e){
    const c=e.c,w=e.w,rank=g.owned[id]||0,active=g.line.includes(id),f=e.ss[1].base;
    const values={
      clock:c.fs+" 次/秒 → 每 "+n(1000/c.fs)+" ms 采一点。"+w.fs[0]+" Hz 现在折回到 "+n(f)+" Hz。",
      prism:c.fs+" / "+c.N+" = "+n(c.fs/c.N)+" Hz/格。"+n(f)+" Hz 在第 "+n(f*c.N/c.fs)+" 格。",
      notch:"当前陷波中心 "+(e.centers.map(v=>n(v)+" Hz").join("、")||"尚未设置")+"。第一条干扰通过全阵后还剩 "+pct(e.ss[1].gain)+"。",
      lens:"实际记录 "+c.L+" 点，时长 "+n(c.L/c.fs)+" s。矩形窗主瓣零点间距 "+n(2*c.fs/c.L)+" Hz。",
      guard:"采样前，"+w.fs[0]+" Hz 这一项的幅度是输入的 "+pct(Math.hypot(...e.ss[1].pre))+"。数字滤波在它后面。",
      fir:active?"本阵 "+c.taps+" 抽头，群延迟 "+n((c.taps-1)/2)+" 个样本。":"上场后可用奇数个对称抽头，截止值在「调参」设置。",
      pole:active?"当前 "+c.order+" 阶，截止/通带边缘 "+n(c.fc)+" Hz，原型为"+(g.settings.proto==="cheb"?"切比雪夫 I 型":"巴特沃斯")+"。":"上场后可切换巴特沃斯与切比雪夫 I 型，比较通带读数。",
      fft:"本阵 "+c.N+" 点，直接 DFT 朴素计数 "+(c.N*c.N)+" 次复乘，基 2 FFT 常用计数 "+Math.round(c.N*Math.log2(c.N)/2)+" 次。",
      codec:"本阵 "+c.bits+" 个小数位，步长 "+n(e.delta,6)+"。无溢出时绝对舍入误差 ≤ "+n(e.delta/2,6)+"。"
    };
    return {role:pieces[id][0],formula:eq(pieces[id][1]),why:pieces[id][2],practice:pieces[id][3],value:values[id],status:active?"在场":rank?"候补":"待招募"};
  }
  const headings=["把陷波对准干扰","两条干扰要占几格","夹在两格之间","两级滤波相乘","找出冒充信标的高频","检查最后一位读数"];
  function lesson(g,e,transfer=false){
    const c=e.c,w=e.w,i=g.round,free=transfer;
    // Transfer uses a different numerical instance and never changes the battle.
    const fs=free?(c.fs===80?72:80):c.fs,N=free?40:c.N,f=free?15:e.ss[1].base;
    const task=(label,formula,prompt,answer,unit,steps,wrong,example,practice)=>({label,formula:eq(formula),prompt,answer,unit,steps,wrong,example,practice});
    if(i===0)return task("采样后的角度","ω₀ = "+frac("2πf","fₛ"),"干扰 "+f+" Hz，时钟 "+fs+" Hz。圆环应对准多少 π？",2*f/fs,"× π rad/样本",["每秒 "+f+" 圈，除以每秒 "+fs+" 个采样点，得到每个样本之间转 "+n(f/fs,5)+" 圈。","一圈是 2π，故 ω₀ = 2π × "+f+" / "+fs+" = "+n(2*f/fs,5)+"π。"],"答案框后面已经写了 π。先算 f/fₛ，再乘 2。","把这个角度写进消谐员，陷波就落在干扰所在频率。","samplingBase");
    if(i===1){const f2=free?30:e.ss[2].base;return task("第二个陷波位置","k = "+frac("fN","fₛ"),"时钟 "+fs+" Hz、"+N+" 点 DFT。第二条 "+f2+" Hz 干扰位于第几格？",f2*N/fs,"格",["相邻格间距 Δf = "+fs+" / "+N+" = "+n(fs/N)+" Hz。","格号从 0 开始。"+f2+" / "+n(fs/N)+" = "+n(f2*N/fs)+"。"],"问的是格号 k。用目标 Hz 除以每格的 Hz。","选频叠到 4 层会跟踪第二个位置，原来的陷波继续跟踪第一条。","dftGrid")}
    if(i===2){const drift=free?17:f;return task("频率网格与补零","k = "+frac("fN","fₛ"),drift+" Hz、"+fs+" Hz 采样、"+N+" 点变换。保留小数，理论格号是多少？",drift*N/fs,"格",["先算 Δf = "+fs+" / "+N+" = "+n(fs/N)+" Hz。","理论位置 k = "+drift+" / "+n(fs/N)+" = "+n(drift*N/fs)+"。自动接收取最近整数格，手动校准可保留真实频率。"],"先保留小数。四舍五入得到的是最近格，并非题目问的理论位置。","长窗员改变真实观测长度，分光员改变变换点数；两件事对频谱的影响不同。","dftGrid")}
    if(i===3){const trace=e.ss[1].trace.filter(v=>v.before>1e-6),real=!free&&trace.length>1;
      const a=real?trace[0].after:.8,b=real?trace[1].after/trace[1].before:.5,aa=+n(free?.6:a,3),bb=+n(free?.25:b,3);
      return task("串联后的幅度","|H| = |H₁| · |H₂|",(real?"取本阵前两级的近似读数。":"两级滤波的小实验。")+"第一层保留 "+aa+" 倍，第二层保留 "+bb+" 倍，总共保留几倍？",aa*bb,"倍",["设输入幅度为 1。第一层输出 1 × "+aa+"。","第二层继续乘 "+bb+"，总增益 = "+aa+" × "+bb+" = "+n(aa*bb,5)+"。"],"第二层处理的是第一层剩下的幅度。两次保留比例要相乘。","选频达到 6 层时能串联另一套数字滤波，信标的增益也会再乘一次。","butterDesign")}
    if(i===4){const orig=free?72:w.fs[0],fold=G.ali(orig,fs);return task("折回基带","f′ = min<sub>m∈ℤ</sub> |f − mfₛ|","模拟干扰 "+orig+" Hz，时钟 "+fs+" Hz。采样后它冒充多少 Hz？",fold,"Hz",["找离 "+orig+" 最近的采样率整数倍，即 "+Math.round(orig/fs)+" × "+fs+" Hz。","两者相差 "+n(fold)+" Hz。实余弦在基带里呈现为这个正频率。"],"折回结果要在 0 到 fₛ/2 之间。找离 f 最近的 fₛ 整数倍。","若答案等于金色信标的频率，换采样率或在采样前启用岸哨。","samplingBand")}
    const bits=free?c.bits+1:c.bits,delta=2**(-bits);return task("舍入误差","Δ = 2<sup>−B</sup>　|e|<sub>max</sub> = "+frac("Δ","2"),"有 "+bits+" 个小数位，采用就近舍入且无溢出。单次舍入误差的最大绝对值？",delta/2,"幅度单位",["相邻刻度间距 Δ = 1 / "+2**bits+" = "+n(delta,7)+"。","最多偏半格，即 Δ/2 = 1/"+2**(bits+1)+"。可直接输入这个分数。"],"最大误差是半个量化格；方差 Δ²/12 回答的是另一个问题。","守真层数与刻度员能让输出的幅度读数更细。","roundNoise");
  }
  function compareChart(e){
    const max=e.c.fs/2,x=f=>33+343*f/max,y=g=>89-66*Math.min(1.15,Math.max(0,g));
    const xs=new Set(Array.from({length:101},(_,i)=>max*i/100));for(const f of e.centers)xs.add(f);
    const d=Array.from(xs).sort((a,b)=>a-b).map((f,i)=>(i?"L":"M")+n(x(f),1)+" "+n(y(e.response(f).gain),1)).join(" ");
    const marks=e.ss.map((s,i)=>{const a=x(s.base),b=y(e.response(s.base).gain);return '<circle cx="'+a+'" cy="'+b+'" r="4" fill="'+["#ffd989","#c394f8","#72e7d8"][i]+'"><title>'+s.base+' Hz</title></circle>'}).join("");
    return '<svg class="td-response" viewBox="0 0 400 114" role="img" aria-label="采样后基带频率的幅度响应，圆点标在各分量折回的位置"><path d="M33 10 V89 H378 M33 23H378" stroke="#517274" fill="none"/><path d="'+d+'" fill="none" stroke="#a9ebcc" stroke-width="2.5"/>'+marks+'<g fill="#c7d5c9" font-size="10"><text x="5" y="27">1 倍</text><text x="6" y="92">0</text><text x="32" y="107">0 Hz</text><text x="343" y="107">'+n(max)+' Hz</text></g></svg>';
  }
  return {n,pct,frac,eq,pieces,liveUnit,lesson,headings,compareChart};
})();
