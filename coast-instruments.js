/* Offline chapter instruments. The sampling clock, finite record and cost model are explicit. */
(() => {
  "use strict";
  const instruments=window.CoastInstruments ||= {};
  const tau=2*Math.PI;
  const bound=v=>Math.max(0,Math.min(1,v));
  const index=(p,i,n)=>Number.isInteger(p?.[i])&&p[i]>=0&&p[i]<n?p[i]:0;
  const range=n=>Array.from({length:n},(_,i)=>i);
  const meanPower=x=>x.reduce((s,v)=>s+v*v,0)/x.length;
  const grade=(pass,progress)=>pass?1:Math.min(.95,bound(progress));
  const fmt=(v,d=2)=>Math.abs(v)<.5*10**(-d)?Number(0).toFixed(d):v.toFixed(d);
  const bar=(name,v,scale,label)=>({name,value:bound(Math.abs(v)/scale),label});
  const abs=z=>Math.hypot(z[0],z[1]);
  const complex=(z,d=2)=>fmt(z[0],d)+(z[1]<-.5*10**(-d)?"−":"＋")+fmt(Math.abs(z[1]),d)+"j";
  const fold=(f,fs)=>Math.abs(((f+fs/2)%fs+fs)%fs-fs/2);

  function binTone(x,k,nfft=x.length){
    let re=0,im=0;
    for(let n=0;n<x.length;n++){
      const phase=tau*k*n/nfft;
      re+=x[n]*Math.cos(phase);im-=x[n]*Math.sin(phase);
    }
    return [re,im];
  }
  function probe(fs,inputFrequency,receiverFrequency,amplitude){
    // A one-second rectangular record contains integer cycles of every source in this instrument.
    const x=range(fs).map(n=>amplitude*Math.cos(tau*inputFrequency*n/fs));
    const k=fold(receiverFrequency,fs),self=k===0||2*k===fs;
    return (self?1:2)*abs(binTone(x,k))/fs;
  }
  const rates=[24,32,48,64],lockHz=[8,12,16,20];
  instruments[1]={
    title:"采样接收机",label:"采样率与锁定频率",
    controls:[{label:"采样率",options:rates.map(v=>v+" Hz")},{label:"接收频格",options:lockHz.map(v=>v+" Hz")}],
    defaults:[0,0],
    setup(wave){
      const [f,j]=wave===1?[12,20]:[8,16];
      return "导频 "+f+" Hz（幅度 1），干扰 "+j+" Hz（幅度 0.75），均为零初相实余弦。两音都须低于半采样率，并让导频输出≥0.95、干扰输出≤0.05。";
    },
    evaluate(wave,picks){
      const [f,j]=wave===1?[12,20]:[8,16],fs=rates[index(picks,0,4)],receive=lockHz[index(picks,1,4)];
      const f1=fold(f,fs),f2=fold(j,fs),fk=fold(receive,fs);
      const keep=probe(fs,f,receive,1),leak=probe(fs,j,receive,.75),margin=fs/2-Math.max(f,j);
      const passed=margin>0&&keep>=.95&&leak<=.05;
      const limits=margin===0?"最高音恰在奈奎斯特点，未留下本波要求的余量。":margin<0?"最高音超过半采样率，样本已经折回。":"两种原频率都低于半采样率。";
      const collision=f1===f2?"两路采样余弦逐拍同形，锁定这个频格会同时收进两路。":"两音落在不同的数字频率。接收器只保留锁定的频格。";
      return {
        processing:{efficiency:keep*(1-leak/.75),sampleRate:fs},
        quality:grade(passed,.37*bound(keep)+.34*(1-bound(leak/.75))+.24*(margin>0)),
        reading:"折回后 "+f1+" / "+f2+" Hz，实际锁 "+fk+" Hz；导频 "+fmt(keep)+"，干扰 "+fmt(leak)+"，奈奎斯特余量 "+fmt(margin,0)+" Hz。",
        why:"ω＝2πf/f<sub>s</sub>。实余弦在 +ω、−ω 及各自加 2π 的整数倍时给出相同样本。"+limits+collision+" 这里分别投影两路的一秒记录，直流和奈奎斯特点按单个频格计幅。",
        bars:[bar("导频输出",keep,1,fmt(keep)+" / 1"),bar("干扰输出",leak,.75,fmt(leak)+" / 0.75"),
          bar("两音数字间距",f1-f2,fs/2,fmt(Math.abs(f1-f2),0)+" Hz")],diagram:"samples"
      };
    }
  };

  const reference=[1,.5,-.5,.25],weights=[1,.5,-.5,-1,0];
  const refAt=n=>n>=0&&n<reference.length?reference[n]:0;
  instruments[2]={
    title:"回波配准器",label:"延迟抽头与相减权重",
    controls:[{label:"参考延迟 D",options:["0 拍","1 拍","2 拍","3 拍"]},
      {label:"相减权重 b",options:["＋1","＋0.5","−0.5","−1","0（旁路）"]}],
    defaults:[0,0],
    setup(wave){
      const trace=wave===1?"0，0，−1，−0.5":"0，0.5，0.25，−0.25";
      return "已知参考前四拍为 [1，0.5，−0.5，0.25]，单独测到回波前四拍为 ["+trace+"]。从混合输入中扣除配准的参考，使整段输出误差 RMS≤0.02。";
    },
    evaluate(wave,picks){
      const d=wave===1?2:1,a=wave===1?-1:.5,D=index(picks,0,4),b=weights[index(picks,1,weights.length)];
      const samples=range(10),goal=samples.map(n=>Math.cos(tau*n/5)*.6);
      const echo=samples.map(n=>a*refAt(n-d));
      const out=samples.map(n=>goal[n]+echo[n]-b*refAt(n-D)),res=out.map((v,n)=>v-goal[n]);
      const before=Math.sqrt(meanPower(echo)),after=Math.sqrt(meanPower(res));
      const first=res.findIndex(v=>Math.abs(v)>.00001),n=first<0?d:first;
      return {
        processing:{efficiency:1-after/before},
        quality:grade(after<=.02, .82*bound(1-after/(1.7*before))+.10*(D===d)),
        reading:"回波 RMS "+fmt(before,3)+" → 剩余 "+fmt(after,3)+"；第 "+n+" 拍输出 "+fmt(out[n],3)+"，目标 "+fmt(goal[n],3)+"。",
        why:"y[n]＝m[n]−b·r[n−D]。本波的实测回波是 "+a+"·r[n−"+d+"]，扣除的是 "+b+"·r[n−"+D+"]。第 "+n+" 拍的差等于 "+fmt(echo[n],3)+"−("+fmt(b*refAt(n-D),3)+")＝"+fmt(res[n],3)+"。对零延拓的整段 10 拍求均方根。",
        bars:[bar("扣除前 RMS",before,1,fmt(before,3)),bar("扣除后 RMS",after,1,fmt(after,3)),
          bar("核验拍误差",res[n],2,fmt(res[n],3))],diagram:"delay"
      };
    }
  };

  const poles=[.5,.8,1,2];
  instruments[3]={
    title:"极点与收敛域",label:"调极点，展开同一分式",
    controls:[{label:"极点 a",options:poles.map(a=>String(a))},
      {label:"展开方向",options:["内域 |z|＜a · 左边序列","外域 |z|＞a · 右边序列"]}],
    defaults:[0,0],
    setup(wave){
      return wave===1?"离线校准：整段数据已录完，可读取未来输入。选稳定左边核，要求 h[−1]＝−0.25（误差≤0.01），且所有 n≥0 的 h[n] 都为 0。":
        "实时接收：选因果、BIBO 稳定的反馈核，要求到达前无响应、h[0]＝0.50、h[1]＝0.25（幅值误差≤0.01）。";
    },
    evaluate(wave,picks){
      const a=poles[index(picks,0,poles.length)],right=index(picks,1,2)===1,offline=wave===1;
      const h=n=>right?(n>=0?.5*a**n:0):(n<0?-.5*a**n:0);
      const stable=right?a<1:a>1,area=stable?(right?.5/(1-a):.5/(a-1)):Infinity;
      const err=offline?Math.abs(h(-1)+.25):Math.max(Math.abs(h(0)-.5),Math.abs(h(1)-.25));
      const direction=offline?!right:right,pass=direction&&stable&&err<=.01,roc=(right?"|z|＞":"|z|＜")+a;
      const expansion=right?"h[n]＝0.5a<sup>n</sup>u[n]，只读当前及过去输入。":"h[n]＝−0.5a<sup>n</sup>u[−n−1]，核位于负拍，计算输出需要未来输入。";
      return {
        processing:{efficiency:Number(stable&&direction)/(1+err)},
        quality:grade(pass,.34*direction+.29*stable+.30/(1+8*err)),
        reading:roc+"，"+(stable?"含":"不含")+"单位圆；h[−1], h[0], h[1]＝["+[h(-1),h(0),h(1)].map(v=>fmt(v)).join("，")+"]；绝对和 "+(stable?fmt(area):"∞")+"。",
        why:"H(z)＝0.5/(1−az<sup>−1</sup>)，"+expansion+" 当前 ROC "+(stable?"包含":"不包含")+"单位圆，故 "+(stable?"BIBO 稳定。":"不满足 BIBO 稳定条件。")+(offline?"这波的负拍响应只用于离线回放；现场实时棋子仍须使用因果实现。":"实时输出同时要求因果性与稳定性。"),
        bars:[-2,-1,0,1].map(n=>bar("h["+n+"]",h(n),2,fmt(h(n)))),diagram:"poles"
      };
    }
  };

  // Search actual samples of the spectrum. A peak requires two neighbours and the
  // dip requires an independently sampled bin strictly between the peaks.
  const lengths=[16,32,64,128],pads=[1,2,4],spectrumCache=new Map();
  function inspectSpectrum(w,L,N){
    const key=[w,L,N].join("/");
    if(spectrumCache.has(key))return spectrumCache.get(key);
    const fs=64,f=w?[14.5,15.5]:[10,12],phase=w?.2:0,step=fs/N;
    const x=range(L).map(n=>Math.cos(tau*f[0]*n/fs+phase)+Math.cos(tau*f[1]*n/fs+phase));
    const amp=range(N/2+1).map(k=>2*abs(binTone(x,k,N))/L);
    const peaks=[],span=f[1]-f[0];
    for(let k=1;k<N/2;k++){
      const hz=k*step;
      if(hz<f[0]-.8*span||hz>f[1]+.8*span)continue;
      if(amp[k]>=amp[k-1] && amp[k]>amp[k+1] && amp[k]>.30)peaks.push({k,hz,a:amp[k]});
    }
    const nearest=target=>peaks.reduce((best,p)=>!best||Math.abs(p.hz-target)<Math.abs(best.hz-target)?p:best,null);
    const left=nearest(f[0]),right=nearest(f[1]);
    const split=!!(left&&right&&left.k<right.k);
    let valley=null,ratio=null;
    if(split&&right.k-left.k>=2){
      valley=Math.min(...amp.slice(left.k+1,right.k));ratio=valley/Math.min(left.a,right.a);
    }
    const err=split?Math.max(Math.abs(left.hz-f[0]),Math.abs(right.hz-f[1])):Infinity;
    const out={left,right,split,valley,ratio,err};spectrumCache.set(key,out);return out;
  }
  instruments[4]={
    title:"记录窗与频谱仪",label:"实测长度与补零分别控制",
    controls:[{label:"实际录入 L",options:lengths.map(n=>n+" 个样本")},
      {label:"变换长度 N",options:["L 点（不补零）","2L 点（尾部补零）","4L 点（尾部补零）"]}],
    defaults:[0,0],
    setup(wave){
      return wave===1?"64 Hz 采样，实测 14.5 与 15.5 Hz 两音。两峰位置误差都须≤0.26 Hz、格距≤0.5 Hz；两峰间要实测到不高于较弱峰 70% 的谷。":
        "64 Hz 采样，实测 10 与 12 Hz 两音，最多等 32 拍。两峰位置误差都须≤0.55 Hz，且峰间实测谷值不高于较弱峰的 70%。";
    },
    evaluate(wave,picks){
      const w=wave===1?1:0,L=lengths[index(picks,0,4)],N=L*pads[index(picks,1,3)],step=64/N;
      const {left,right,split,valley,ratio,err}=inspectSpectrum(w,L,N);
      const tol=w?.26:.55,constraint=w?step<=.5:L<=32;
      const pass=split&&err<=tol&&ratio!==null&&ratio<=.70&&constraint;
      const positions=split?fmt(left.hz)+" / "+fmt(right.hz)+" Hz":left?"合为 "+fmt(left.hz)+" Hz 一峰":"目标带内无局部峰";
      const dip=ratio===null?"未采到峰间谷":fmt(ratio*100,0)+"%";
      const cause=split?"记录中检出两个局部峰。":"当前频格中的主峰尚不能对应两种不同的音调。";
      const budget=w?"此波要求频格≤0.5 Hz。":"此波的等待预算是 32 个真实样本。";
      const source=w?"两支余弦各为单位幅度，初相同为 0.2 rad。":"两支余弦各为单位幅度，初相都为零。";
      return {
        processing:{efficiency:Number(split),peaks:[left?.hz,right?.hz]},
        quality:grade(pass,.19*constraint+.24*split+.27*(ratio!==null?bound((1-ratio)/.45):0)+.23*(Number.isFinite(err)?1/(1+err/tol):0)),
        reading:"录 "+L+" 拍，算 "+N+" 点；格距 "+fmt(step,3)+" Hz，"+positions+"，谷/弱峰 "+dip+"。",
        why:source+"谱峰读数采用 2|X[k]|/L。矩形窗中心至首零点的距离 f<sub>s</sub>/L＝"+fmt(64/L,3)+" Hz；绘出的格距 f<sub>s</sub>/N＝"+fmt(step,3)+" Hz。补零只加密同一记录的频谱采样，延长真实记录才会缩窄窗谱主瓣。"+cause+budget,
        bars:[bar("第一峰",left?.a||0,2,left?fmt(left.a,2)+" @ "+fmt(left.hz,2)+" Hz":"未检出"),
          bar("两峰之间",valley??0,2,valley===null?"未分出":fmt(valley,2)+" · "+dip),
          bar("第二峰",split?right.a:0,2,split?fmt(right.a,2)+" @ "+fmt(right.hz,2)+" Hz":"未分出"),
          bar("真实记录时长",L/64,2,fmt(L/64,2)+" s")],diagram:"bins"
      };
    }
  };

  function rotate(v,k,n,turn){
    const a=turn===2?0:(turn===1?1:-1)*tau*k/n,c=Math.cos(a),s=Math.sin(a);
    return [v[0]*c-v[1]*s,v[0]*s+v[1]*c];
  }
  function merge(even,odd,turn,flip){
    const m=even.length,full=2*m,out=new Array(full);
    for(let k=0;k<m;k++){
      const e=even[k],t=rotate(odd[k],k,full,turn);
      const plus=[e[0]+t[0],e[1]+t[1]],minus=[e[0]-t[0],e[1]-t[1]];
      out[k]=flip?minus:plus;out[k+m]=flip?plus:minus;
    }
    return out;
  }
  function smallFFT(x,turn,flip){
    if(x.length===1)return [[x[0],0]];
    return merge(smallFFT(x.filter((_,i)=>i%2===0),turn,flip),smallFFT(x.filter((_,i)=>i%2===1),turn,flip),turn,flip);
  }
  const clips=[[1,2,0,1],[1,2,0,1,-1,0,3,2]];
  instruments[5]={
    title:"蝶形接线台",label:"配对、旋转与上下支路",
    controls:[
      {label:"如何读输入",options:["逐频直接 DFT","分取偶数格、奇数格","分取前半格、后半格"]},
      {label:"蝶形权重",options:["顺时针 exp(−j2πk/N)","逆时针 exp(＋j2πk/N)","所有支路都乘 1"]},
      {label:"两只输出口",options:["上加、下减","上减、下加"]}
    ],
    defaults:[0,0,0],
    setup(wave){
      return wave===1?"8 点帧已分两块送达：时标 [0,2,4,6 | 1,3,5,7]，样本 [1,0,−1,3 | 2,1,0,2]。做正 DFT，全谱最大误差≤0.001，至多 12 次复乘。":
        "4 点帧按自然时标 [0,1,2,3] 送来 [1,2,0,1]。做正 DFT，全谱最大误差≤0.001，至多 4 次复乘。两波都按常规蝶形预算计入乘 1。";
    },
    evaluate(wave,picks){
      const w=wave===1?1:0,x=clips[w],n=x.length,m=n/2;
      const evens=x.filter((_,i)=>i%2===0),odds=x.filter((_,i)=>i%2===1);
      const memory=w?evens.concat(odds):x,mode=index(picks,0,3),turn=index(picks,1,3),flip=index(picks,2,2)===1;
      const expected=range(n).map(k=>binTone(x,k));let measured,detail;
      if(mode===0){
        measured=expected;
        detail="直接路线按样本的真实时间标签逐频求和，结果正确。两项蝶形设置在这条路线中没有执行。";
      }else{
        const eIn=mode===1?memory.filter((_,i)=>i%2===0):memory.slice(0,m);
        const oIn=mode===1?memory.filter((_,i)=>i%2===1):memory.slice(m);
        const e=smallFFT(eIn,turn,flip),o=smallFFT(oIn,turn,flip),t=rotate(o[1],1,n,turn);
        measured=merge(e,o,turn,flip);
        detail="当前两路实际读 ["+eIn+"]、["+oIn+"]。末级 k＝1 时 E＝"+complex(e[1])+"，O＝"+complex(o[1])+"，旋转后 t＝"+complex(t)+"。当前上路取 E"+(flip?"−":"＋")+"t，下路取 E"+(flip?"＋":"−")+"t。";
      }
      const error=Math.max(...expected.map((v,k)=>Math.hypot(measured[k][0]-v[0],measured[k][1]-v[1])));
      const budget=m*Math.log2(n),spent=mode===0?n*n:budget,pass=error<=.001&&spent<=budget;
      return {
        processing:{efficiency:1/(1+error),beats:spent/budget},
        quality:grade(pass,.55/(1+error)+.38*Math.min(1,budget/spent)),
        reading:"X[1]＝"+complex(measured[1])+"，正确值 "+complex(expected[1])+"；全谱最大误差 "+fmt(error,3)+"，复乘 "+spent+" / "+budget+"。",
        why:detail+" 正变换的合并为 X[k]＝E[k]＋W<sub>N</sub><sup>k</sup>O[k]，X[k＋N/2]＝E[k]−W<sub>N</sub><sup>k</sup>O[k]。每级 N/2 个蝶形，共 log₂N 级；直接法按 N² 个复乘计。",
        bars:[bar("计算所得 |X[1]|",abs(measured[1]),n,fmt(abs(measured[1]))),
          bar("目标 |X[1]|",abs(expected[1]),n,fmt(abs(expected[1]))),
          bar("全谱误差",error,n,fmt(error,3)),bar("复乘次数",spent,n*n,spent+" / 预算 "+budget)],diagram:"butterfly"
      };
    }
  };
})();

(function () {
  "use strict";
  const book = window.CoastInstruments ??= {};
  const PI = Math.PI;
  const clamp = n => Math.max(0, Math.min(1, n));
  const fmt = (n, digits = 3) => Number(n.toFixed(digits)).toString().replace("-", "−");
  const vector = (values, digits = 3) => "[" + values.map(x => fmt(x, digits)).join("，") + "]";
  const bar = (name, value, label) => ({name, value: clamp(value), label});
  function quality(passed, ...ratios) {
    return passed ? 1 : Math.min(.98, ...ratios.map(clamp));
  }
  function choice(values, picks, index) {
    return values[picks[index]] ?? values[0];
  }

  // A conjugate pair of zeros on the unit circle, and two stable poles
  // directly underneath. K sets the DC gain to 1 for every configuration.
  const centers = [12, 20, 28];
  const radii = [.45, .75, .90, .96];
  const notchWaves = [
    {want: 8, noise: 20, min: .94, max: .10},
    {want: 25, noise: 28, min: .95, max: .10}
  ];
  function notchGain(f, center, radius) {
    const omega = 2 * PI * f / 80, theta = 2 * PI * center / 80;
    const k = (1 - 2 * radius * Math.cos(theta) + radius*radius) / (2 - 2 * Math.cos(theta));
    const distanceSquared = phi => 1 - 2 * radius * Math.cos(phi) + radius*radius;
    const denominator = Math.sqrt(distanceSquared(omega-theta) * distanceSquared(omega+theta));
    return k * 2 * Math.abs(Math.cos(omega) - Math.cos(theta)) / denominator;
  }
  book[6] = {
    title: "把陷波对准干扰", label: "调陷波器",
    controls: [
      {label: "陷波中心", options: centers.map(x => x + " Hz")},
      {label: "极点半径 r", options: radii.map(x => x.toFixed(2))}
    ],
    defaults: [0, 0],
    setup(wave) {
      const w = notchWaves[wave];
      return "第六章零极点频响改编。采样率 80 Hz，两支输入各为 1 V 峰值。让 "+w.want+" Hz 信标输出至少 "+fmt(w.min)+" V，同时把 "+w.noise+" Hz 干扰压到 "+fmt(w.max)+" V 以下或恰好达到此值。";
    },
    evaluate(wave, picks) {
      const w = notchWaves[wave], center = choice(centers,picks,0), r = choice(radii,picks,1);
      const signal = notchGain(w.want,center,r), noise = notchGain(w.noise,center,r);
      const theta = 2*PI*center/80, k = (1-2*r*Math.cos(theta)+r*r)/(2-2*Math.cos(theta));
      const ok = signal >= w.min && noise <= w.max;
      return {
        processing:{efficiency:signal*(1-noise)},
        quality: quality(ok, (signal/w.min)**3, w.max/Math.max(noise,1e-14)),
        reading: "信标 "+fmt(signal)+" V（需 ≥"+fmt(w.min)+"），干扰 "+fmt(noise)+" V（需 ≤"+fmt(w.max)+"）。",
        why: "每一支正弦都单独乘以它所在频率的模增益。令 q=z<sup>−1</sup>，θ=2π×"+center+"/80，H(z)=K(1−2cosθ·q+q²)/(1−2r cosθ·q+r²q²)。取 K="+fmt(k,5)+" 使直流增益为 1。在两个信号各自的 q=e<sup>−j2πf/80</sup> 处取模，得到 "+fmt(signal,5)+" 和 "+fmt(noise,5)+"。中心频率处有零点，r 越接近 1，陷波越窄。"+(center===w.noise ? "当前零点正好对准干扰。":"当前零点在 "+center+" Hz，错开了干扰。"),
        bars: [
          bar("信标输出",signal,fmt(signal)+" V"),
          bar("干扰输出",noise,fmt(noise)+" V")
        ],
        diagram: "notch"
      };
    }
  };

  const wires = [
    [[0,7],[1,6],[2,5],[3,4]],
    [[0,4],[1,5],[2,6],[3,7]],
    [[0,1],[2,3],[4,5],[6,7]]
  ];
  const taps = [1,3,5,6];
  const firWaves = [
    {sign:1, h:[1,3,5,6,6,5,3,1], v:[2,-1,3,0,1,2,-2,4]},
    {sign:-1, h:[1,3,5,6,-6,-5,-3,-1], v:[3,1,-2,4,0,2,-1,1]}
  ];
  const convolutionSample = w => w.h.reduce((y,h,k)=>y+h*w.v[k],0);
  book[7] = {
    title: "把八个抽头折成四条支路", label: "接折叠支路",
    controls: [
      {label:"配对走线",options:["镜像（0,7）起","跨四拍（0,4）起","相邻（0,1）起"]},
      {label:"每对怎样运算",options:["先加后乘","先减后乘","两端各乘，再合并"]}
    ],
    defaults:[1,0],
    setup(wave) {
      const w=firWaves[wave];
      const source=wave===0?"采用课堂样卷第六题的 8 个对称系数，输入样本为练习新设。":"换成反对称抽头的练习变式。";
      return source+"h="+vector(w.h)+"，按 x[n] 至 x[n−7] 排列的输入为 "+vector(w.v)+"。请复现本拍卷积输出 "+convolutionSample(w)+"，最多用 4 个乘法器。";
    },
    evaluate(wave,picks) {
      const w=firWaves[wave], pairs=choice(wires,picks,0), mode=choice([0,1,2],picks,1);
      const sign=mode===2?w.sign:(mode===0?1:-1), cost=mode===2?8:4;
      const pairSamples=pairs.map(([a,b])=>w.v[a]+sign*w.v[b]);
      const partial=pairSamples.map((v,i)=>v*taps[i]);
      const actual=partial.reduce((a,b)=>a+b,0), target=convolutionSample(w), error=Math.abs(actual-target);
      const h=Array(8).fill(0);
      pairs.forEach(([a,b],i)=>{h[a]=taps[i];h[b]=sign*taps[i];});
      const signText=sign===1?"相加":"前端减后端";
      const pairText=pairs.map(([a,b])=>"("+a+","+b+")").join("、");
      const math=mode===2
        ?"每对的两端分别乘本支路系数 "+vector(taps)+"，第二端系数按目标抽头取"+(sign===1?"正号":"负号")+"。每对用 2 个乘法器。"
        :"每对输入先"+signText+"，得到 "+vector(pairSamples)+"，再逐项乘 "+vector(taps)+"。每对只用 1 个乘法器。";
      return {
        processing:{efficiency:1/(1+error),beats:cost/4},
        quality: quality(error===0 && cost<=4,1/(1+error/6),(4/cost)**2),
        reading:"本拍输出 "+fmt(actual)+"（目标 "+fmt(target)+"），用 "+cost+" 个乘法器（上限 4）。",
        why:"当前分组为 "+pairText+"。"+math+"四条支路贡献 "+vector(partial)+"，相加得 "+fmt(actual)+"。当前接线等效的 h="+vector(h)+"。目标卷积是 Σh[k]x[n−k]="+fmt(target)+"。镜像抽头同号可先加、异号可先减。",
        bars:[
          bar("输出吻合程度",1/(1+error/6),"误差 "+fmt(error)),
          bar("乘法器占用",cost/8,cost+" 个／预算 4 个")
        ],
        diagram:"fold"
      };
    }
  };

  // BLT at T=1 ms. Inspect the response at the actual digital edges even
  // when the learner deliberately calibrates the analogue prototype badly.
  const iirWaves=[
    {wp:.50,ws:.75,ap:10*Math.log10(2),as:15,cap:2,monotone:true},
    {wp:.35,ws:.55,ap:1,as:32,cap:4,monotone:false}
  ];
  const orders=[1,2,3,4,5,6,7];
  const warp=f=>2000*Math.tan(PI*f/2);
  function cheby(n,x) {
    return x <= 1 ? Math.cos(n*Math.acos(x)) : Math.cosh(n*Math.acosh(x));
  }
  function analogAttenuation(n,x,eps,prototype) {
    const v=prototype===0 ? x**n : cheby(n,x);
    return 10*Math.log10(1+(eps*v)**2);
  }
  book[8] = {
    title:"设计一台低通接收机",label:"配置低通原型",
    controls:[
      {label:"模拟低通原型",options:["巴特沃斯","切比雪夫Ⅰ型"]},
      {label:"原型阶数",options:orders.map(n=>n+" 阶")},
      {label:"数字边缘换算",options:["逐边预畸变","用线性近似 Ω=ω/T"]}
    ],
    defaults:[0,1,1],
    setup(wave) {
      if(wave===0) return "课堂样卷第五题的指标。通带、阻带单调，0.5π 衰减 3.01 dB（半功率），0.75π 至少衰减 15 dB。本台 T=1 ms，限 2 个极点，比较设计阶数。";
      return "改编的四极点接收机，T=1 ms。到 0.35π 的整个通带最多衰减 1 dB，从 0.55π 起至少衰减 32 dB。允许通带等波纹，极点位共 4 个。";
    },
    evaluate(wave,picks) {
      const w=iirWaves[wave], proto=choice([0,1],picks,0), n=choice(orders,picks,1), exact=choice([true,false],picks,2);
      const op=warp(w.wp), os=warp(w.ws), reference=exact?op:1000*Math.PI*w.wp;
      const eps=Math.sqrt(10**(w.ap/10)-1), epsS=Math.sqrt(10**(w.as/10)-1), rho=os/op;
      const limit=proto===0?Math.log(epsS/eps)/Math.log(rho):Math.acosh(epsS/eps)/Math.acosh(rho);
      const ap=analogAttenuation(n,op/reference,eps,proto), as=analogAttenuation(n,os/reference,eps,proto);
      // Both candidate calibrations put the true passband edge at x >= 1.
      // Every Chebyshev ripple at smaller x is bounded by the value at x=1.
      const monotone=proto===0||n===1, shapeOK=!w.monotone||monotone;
      const passOK=wave===0 ? Math.abs(ap-w.ap)<=.0050001 : ap<=w.ap+1e-10;
      const passScore=wave===0 ? 1/(1+Math.abs(ap-w.ap)) : w.ap/Math.max(w.ap,ap);
      const stopOK=as+1e-10>=w.as, costOK=n<=w.cap;
      const formula=proto===0?"x<sup>2N</sup>":"C<sub>N</sub>²(x)";
      return {
        processing:{efficiency:10**(-ap/20)*(1-10**(-as/20))},
        quality:quality(passOK && stopOK && shapeOK && costOK,passScore,(as/w.as)**2,shapeOK?1:.32,(w.cap/n)**2),
        reading:"通带边缘 "+fmt(ap,3)+" dB（"+(wave===0?"目标 3.01":"上限 1")+"），阻带边缘 "+fmt(as,3)+" dB（至少 "+w.as+"）。"+n+"/"+w.cap+" 个极点，"+(monotone?"幅度单调。":"通带有纹波。"),
        why:"双线性变换的真实映射是 Ω=(2/T)tan(ω/2)。两条真实边缘为 "+fmt(op,1)+"、"+fmt(os,1)+" rad/s。本次把原型通带边缘定在 "+fmt(reference,1)+" rad/s，令 x=Ω/该边缘，ε="+fmt(eps,5)+"。用 A=10log₁₀(1+ε²"+formula+") 验得上面两项。"+(proto===0?"巴特沃斯幅度单调。":"Ⅰ型在 0≤x≤1 时 Cₙ=cos(N arccos x)，x>1 时 Cₙ=cosh(N arcosh x)。本题真实通带的最坏衰减出现在边缘或与边缘相同。")+"正确预畸变时，ρ=Ωₛ/Ωₚ="+fmt(rho,4)+"，仅按衰减指标要求 N≥"+fmt(limit,4)+"，向上取整为 "+Math.ceil(limit-1e-12)+"。"+(!shapeOK?"当前等波纹通带违反本波单调条件。":""),
        bars:[
          bar("通带边缘衰减",ap/(2*w.ap),fmt(ap,3)+" dB"),
          bar("阻带边缘衰减",as/w.as,fmt(as,3)+" dB"),
          bar("极点位置用量",n/w.cap,n+" 个／预算 "+w.cap+" 个")
        ],
        diagram:"lowpass"
      };
    }
  };

  // The two receivers see a common deterministic sinusoid. Their additive
  // noises are temporally white; the same-tick covariance changes by wave.
  const weights=[.5,.75,1];
  const noiseWaves=[
    {f:.70,rho:0,min:.90,max:2.10},
    {f:.12,rho:.75,min:.97,max:2.10}
  ];
  book[10]={
    title:"两份观测怎样平均",label:"合并接收读数",
    controls:[
      {label:"第二份观测来自",options:["B 站同一拍","A 站前一拍"]},
      {label:"当前 A 站的权重",options:["1/2（等权）","3/4","1（只用当前 A）"]}
    ],
    defaults:[0,1],
    setup(wave) {
      const w=noiseWaves[wave];
      return "平稳噪声通过线性系统的改编实验。两站同拍看到相同的 "+fmt(w.f)+"π 正弦。每站零均值噪声方差 4 mV²，每站相邻两拍不相关，两站同拍噪声相关系数 "+fmt(w.rho)+"。保住至少 "+fmt(w.min*100)+"% 的信标振幅，同时把噪声方差降到 "+fmt(w.max)+" mV² 或更低。";
    },
    evaluate(wave,picks) {
      const w=noiseWaves[wave], same=choice([true,false],picks,0), a=choice(weights,picks,1), b=1-a;
      const covariance=same?4*w.rho:0;
      const variance=4*(a*a+b*b)+2*a*b*covariance;
      const omega=PI*w.f;
      const gain=same?1:Math.sqrt(a*a+b*b+2*a*b*Math.cos(omega));
      const check=gain+1e-12>=w.min && variance<=w.max+1e-12;
      return {
        processing:{efficiency:gain*gain*2/variance,parallel:same&&b>0},
        quality:quality(check,(gain/w.min)**3,(w.max/variance)**2),
        reading:"信标振幅保留 "+fmt(100*gain,1)+"%（至少 "+fmt(w.min*100)+"%），噪声方差 "+fmt(variance)+" mV²（上限 "+fmt(w.max)+"）。",
        why:"第一份权重 a="+fmt(a)+"，第二份 b="+fmt(b)+"。Var(aX+bY)=a²Var(X)+b²Var(Y)+2abCov(X,Y)。"+(same
          ?"两站同拍的噪声协方差为 ρσₐσᵦ="+fmt(w.rho)+"×2×2="+fmt(covariance)+" mV²。信标完全同相，振幅增益为 a+b=1。"
          :"同站相邻两拍的噪声协方差为 0。延迟一拍使信标多出相位 −ω，振幅增益为 |a+b e<sup>−jω</sup>|="+fmt(gain,5)+"。等权时化成 |cos(ω/2)|，因此快信标比慢信标损失更多。")
          +"噪声方差为 4×("+fmt(a)+"²+"+fmt(b)+"²)+2×"+fmt(a)+"×"+fmt(b)+"×"+fmt(covariance)+"="+fmt(variance)+" mV²。",
        bars:[
          bar("保留的信标振幅",gain,fmt(gain*100,1)+"%"),
          bar("噪声方差／单站方差",variance/4,fmt(variance)+" mV²"),
          bar("两份噪声的协方差",covariance/4,fmt(covariance)+" mV²")
        ],
        diagram:"noise"
      };
    }
  };

  const bitOptions=[3,4,5,6];
  const ranges=[.5,1,2];
  const adcWaves=[
    {samples:[.30,.34,-.42],tol:.020},
    {samples:[1.18,1.27,-1.12],tol:.040}
  ];
  function encode(x,step,halfCodes) {
    const nearest=Math.sign(x)*Math.round(Math.abs(x/step));
    const code=Math.max(-halfCodes,Math.min(halfCodes-1,nearest));
    return {code, decoded:code*step, error:code*step-x, saturated:code!==nearest};
  }
  book[11]={
    title:"选量程与量化位数",label:"调整 A/D 转换器",
    controls:[
      {label:"总位数（含符号位）",options:bitOptions.map(n=>n+" 位")},
      {label:"双极标称量程",options:ranges.map(n=>"±"+n+" V")}
    ],
    defaults:[0,1],
    setup(wave) {
      const w=adcWaves[wave];
      return "定点补码 A/D 改编实验，最近值舍入，越界就饱和。三个输入为 "+vector(w.samples)+" V。让前两点得到不同码，三点都不饱和，最大绝对误差不超过 "+fmt(w.tol*1000)+" mV。";
    },
    evaluate(wave,picks) {
      const w=adcWaves[wave], B=choice(bitOptions,picks,0), A=choice(ranges,picks,1);
      const halfCodes=2**(B-1), step=A/halfCodes, values=w.samples.map(x=>encode(x,step,halfCodes));
      const codes=values.map(v=>v.code), decoded=values.map(v=>v.decoded);
      const diff=Math.abs(codes[1]-codes[0]), hits=values.filter(v=>v.saturated).length;
      const maxError=Math.max(...values.map(v=>Math.abs(v.error)));
      const ok=diff>=1 && hits===0 && maxError<=w.tol+1e-12;
      return {
        processing:{efficiency:Number(diff>0)/(1+hits)},
        quality:quality(ok,diff>=1?1:.35,hits===0?1:1/(1+hits),w.tol/Math.max(maxError,w.tol)),
        reading:"前两点相差 "+diff+" 码（至少 1），饱和 "+hits+" 次（要求 0），最大误差 "+fmt(1000*maxError,2)+" mV（上限 "+fmt(1000*w.tol)+"）。",
        why:"总位数 B="+B+"、满量程幅值 A="+fmt(A)+" V，Δ=2A/2<sup>B</sup>="+fmt(step,6)+" V。最近整数码为 round(x/Δ)，平局远离零，再限到 ["+fmt(-halfCodes)+"，"+(halfCodes-1)+"]。实际码 "+vector(codes)+"，乘回 Δ 得 "+vector(decoded,6)+" V。有符号误差 Q(x)−x 依次为 "+vector(values.map(v=>1000*v.error),3)+" mV。"+(hits?"超出可用码的样本发生饱和，误差可能超过半个步长。":diff===0?"前两个输入落在同一刻度，读数丢失了这次变化。":"前两点已分开，另用最大误差和过载次数核对全部指标。"),
        bars:[
          bar("两读数的码距",diff/3,diff+" 码"),
          bar("饱和样本数",hits/w.samples.length,hits+"／"+w.samples.length),
          bar("最大误差／容限",maxError/w.tol,fmt(1000*maxError,2)+" mV"),
          bar("量化步长",step/.5,fmt(1000*step,2)+" mV")
        ],
        diagram:"quantize"
      };
    }
  };
})();
