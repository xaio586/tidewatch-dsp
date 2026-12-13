"use strict";
window.Arena=(()=>{
  const G=window.SignalGame,A=window.ArenaArt,Study=window.ArenaStudy,refs=window.ArenaRef;
  const E=escapeText,key="coast-duty-v2",labels={obs:"孔径",sel:"选频",cal:"守真"},M=G.modules;
  const f=(v,p=3)=>Number(v.toFixed(p)).toString().replace(/^-/,"−");
  let g=disk.get(key,null);if(!g||g.version!==2)g=G.makeRun();
  let active="clock",trait="",viewMode="",animation=null,raf=0,info=null,replacing="",alertText="";
  const $id=id=>document.getElementById(id);
  const button=(act,text,opt="")=>'<button type="button" class="ar-btn" data-go="'+act+'" '+opt+'>'+text+'</button>';
  const contractKey=()=>"duty-"+g.seed+"-"+g.round;
  const waveStudy=[["samplingBase","dftGrid"],["samplingBand","rocPoles"],["convFold","fftFour"],["foldPhase","chebyOrder"],["whiteFeedback","roundNoise"],["butterDesign","fftEight"]];
  const formula={
    clock:[["采样时钟","T = 1/fₛ　　ω = 2πf/fₛ"],["折回主频带","f′ = |((f + fₛ/2) mod fₛ) − fₛ/2|"]],
    lens:[["实际观测时间","T<sub>obs</sub> = L/fₛ"],["矩形窗主瓣零点间宽度","Δf<sub>主瓣</sub> = 2fₛ/L"]],
    prism:[["频点位置","fₖ = k fₛ/N　　Δf = fₛ/N"],["频率采样","X[k] = X<sub>L</sub>(e<sup>j2πk/N</sup>)"]],
    guard:[["模拟低通幅度平方","|Hₐ(jΩ)|² = 1 / [1 + (Ω/Ωc)<sup>2n</sup>]"],["抗混叠位置","先 Hₐ(jΩ)，再在 t=nT 采样"]],
    notch:[["陷波零点","z₁,₂ = e<sup>±jω₀</sup>　　ω₀ = 2πf′/fₛ"],["一对零极点","H(z) = K (1−2cosω₀ z<sup>−1</sup>+z<sup>−2</sup>) / (1−2r cosω₀ z<sup>−1</sup>+r²z<sup>−2</sup>)"]],
    fir:[["窗函数设计","h[n] = w[n]h<sub>d</sub>[n]　　n = 0,…,M−1"],["线性相位","h[n]=h[M−1−n]　　τ<sub>g</sub>=(M−1)/2"]],
    pole:[["巴特沃斯","|H(jΩ)|² = 1 / (1 + (Ω/Ωc)<sup>2n</sup>)"],["切比雪夫 I 型","|H(jΩ)|² = 1 / (1 + ε² C<sub>n</sub>²(Ω/Ωp))"],["双线性预畸变","Ω = (2/T) tan(ω/2)"]],
    fft:[["偶奇支合并","X[k] = E[k] + W<sub>N</sub><sup>k</sup> O[k]"],["另一半输出","X[k+N/2] = E[k] − W<sub>N</sub><sup>k</sup> O[k]"]],
    codec:[["定点间隔","Δ = 2<sup>−B</sup>　　|e| ≤ Δ/2（舍入且无溢出）"],["常用白噪声模型","σ<sub>e</sub>² = Δ²/12（误差近似均匀时）"]]
  };
  function write(){g.rev++;if(!disk.set(key,g))alertText="本次值守仍可继续，浏览器空间不足，退出前请留意存档。"}
  function sync(){const latest=disk.get(key,null);if(latest?.version===2&&(latest.seed!==g.seed||latest.rev>g.rev))g=latest}
  function transaction(fn){sync();const before=G.layer(g).points;if(fn()===false)return;G.config(g);const after=G.layer(g).points;
    if(before.sel<6&&after.sel>=6)g.settings.twice=true;
    const up=[];for(const tr in before)for(let i=0;i<3;i++){const k=(i+1)*2;if(before[tr]<k&&after[tr]>=k)up.push(G.traits[tr].name+" "+k+" 层，"+G.traits[tr].levels[i])}
    if(up.length)alertText=up.join("。")+"。";write();render();
  }
  function tabs(){return '<div class="ar-top"><div class="ar-title"><span class="ar-emblem" aria-hidden="true">∿</span><div><small>海岸信号观测站</small><h1>潮线频站</h1></div></div><nav class="ar-tabs" aria-label="频站操作区"><a href="#arena?view=round" aria-current="'+(viewMode==="round"?'page':'false')+'">一回合上手</a><a href="#arena" aria-current="'+(viewMode==="field"?'page':'false')+'">阵列值守</a><a href="#arena?view=study" aria-current="'+(viewMode==="study"?'page':'false')+'">检修台</a><button data-go="book">公式册</button></nav><div class="ar-top-right"><a class="ar-text" href="#arena?view=art">概念图</a>'+button("guide","玩法")+'</div></div>'}
  function status(){return '<div class="ar-status"><span>班次 <b>'+Math.min(g.round+1,G.lastRound)+' / '+G.lastRound+'</b></span><span>站况 <b>'+g.hp+' / 6</b></span><span>物资 <b>'+g.coins+'</b></span><span>席位 <b>'+g.line.length+' / '+g.capacity+'</b></span></div>'}
  function traitPanel(){const v=G.layer(g);return '<div class="ar-contracts" aria-label="协定层数">'+Object.entries(G.traits).map(([k,m])=>{const l=v.points[k],hi=Math.min(3,Math.floor(l/2));return '<button class="ar-contract '+(trait===k?'sel':'')+'" data-go="trait" data-id="'+k+'" style="--tr:'+m.tone+'"><span><b>'+m.name+'</b><strong>'+l+' 层</strong></span><i>'+[2,4,6].map(n=>'<em class="'+(l>=n?'lit':'')+'">'+n+'</em>').join("")+'</i><small>'+(hi?m.levels[hi-1]:'再叠 '+(2-l)+' 层激活')+'</small></button>'}).join("")+'</div>'}
  function topMission(){const w=G.wave(g);return '<div class="ar-mission"><div><small>第 '+(g.round+1)+' 波</small><h2>'+w.name+'</h2><p>'+w.info+'</p></div><div class="ar-frequencies"><span>信标 <b>'+w.fp+' Hz</b></span><span>模拟干扰 <b>'+w.fs.map(x=>f(x,1)).join(' / ')+' Hz</b></span></div></div>'}
  function board(){const seats=Array.from({length:g.capacity},(_,i)=>{const id=g.line[i],m=M[id];if(!m)return '<div class="ar-slot empty"><span>＋</span><small>空席 '+(i+1)+'</small></div>';return '<button class="ar-slot '+(active===id&&!trait?'chosen':'')+'" data-go="unit" data-id="'+id+'" aria-label="'+m.name+'，'+m.rig+'，'+g.owned[id]+' 阶"><small class="ar-pips">'+'◆'.repeat(g.owned[id])+'</small>'+A.icon(id,g.owned[id])+'<b>'+m.name+'</b><small>'+m.rig+'</small></button>'}).join("");
    return '<div class="ar-deck"><div class="ar-scenery" aria-hidden="true">'+A.scenery()+'</div><div class="ar-deck-label">海岸接收阵列</div><svg id="arPackets" class="ar-packets" viewBox="0 0 800 88" aria-hidden="true"></svg><div class="ar-seats" style="--seats:'+g.capacity+'">'+seats+'</div></div>';
  }
  function roster(){const l=g.line.indexOf(active),m=M[active],rank=g.owned[active]||0,prep=g.phase==="prep";if(trait){const t=G.traits[trait],layer=G.layer(g);return '<section class="ar-dossier"><small>协定说明</small><h3>'+t.name+' · '+layer.points[trait]+' 层</h3><p>每名在场成员贡献其阶级数。相邻两名都属于本协定时，再加 1 层，邻接加成每种协定最多 1 层。</p><ul class="ar-techtree">'+t.levels.map((s,i)=>'<li class="'+(layer.points[trait]>=(i+1)*2?'live':'')+'"><b>'+(2*i+2)+' 层</b><span>'+s+'</span></li>').join("")+'</ul><small>能加入的成员</small><div class="ar-actions">'+Object.keys(M).filter(id=>M[id].traits.includes(trait)).map(id=>'<button class="ar-chip" data-go="unit" data-id="'+id+'">'+M[id].name+'</button>').join("")+'</div></section>'}
    const actions=prep&&rank?l>=0?button("left","左移",'aria-label="左移'+m.name+'" '+(l===0?'disabled':''))+button("right","右移",'aria-label="右移'+m.name+'" '+(l===g.line.length-1?'disabled':''))+button("bench","候补") :button("deploy",g.line.length<g.capacity?"上场":"选择替换席位"):"";
    return '<section class="ar-dossier"><div class="ar-unit-head"><div class="ar-big-sprite">'+A.icon(active,Math.max(1,rank))+'</div><div><small>'+m.rig+' · '+(rank?rank+' 阶':'可招募')+'</small><h3>'+m.name+'</h3><div class="ar-tags">'+m.traits.map(k=>'<span style="color:'+G.traits[k].tone+'">'+labels[k]+'</span>').join("")+'</div></div></div><p>'+m.desc+'</p><div class="ar-actions">'+actions+'</div><h4>出勤公式</h4>'+formula[active].map(([a,b])=>'<div class="ar-pocket"><small>'+a+'</small><div>'+b+'</div></div>').join("")+'<button class="ar-btn book-btn" data-go="unitBook">展开本模块全部公式</button><details class="ar-module-index"><summary>本模块公式目录</summary><div class="ar-family-links">'+refs.cards.filter(card=>card.lesson===m.lesson).map(card=>'<button class="ar-text" data-go="refCard" data-id="'+card.id+'">'+E(card.title)+'</button>').join("")+'</div></details></section>';
  }
  function shop(){const prep=g.phase==="prep",reserve=Object.keys(g.owned).filter(id=>!g.line.includes(id));return '<section class="ar-market"><div class="ar-line-head"><h3>补给台</h3><div class="ar-actions">'+button("roll","刷新 · 1 物资",!prep||g.coins<1?'disabled':'')+button("hold",g.lock?"已保留补给":"保留到下波",'aria-pressed="'+g.lock+'" '+(!prep?'disabled':''))+'</div></div><div class="ar-offers">'+g.shop.map((id,i)=>{if(!id)return '<div class="ar-offer sold">这一席已招募</div>';const m=M[id],r=g.owned[id]||0;return '<article class="ar-offer"><button class="ar-offer-face" data-go="unit" data-id="'+id+'">'+A.icon(id,Math.min(3,r+1))+'<span><b>'+m.name+'</b><small>'+m.traits.map(k=>labels[k]).join(' / ')+'</small></span></button><button class="ar-buy" data-go="buy" data-i="'+i+'" '+(!prep||g.coins<m.cost||r>=3?'disabled':'')+'>'+(r?'升至 '+(r+1)+' 阶':'招募')+' · '+m.cost+' 物资</button></article>'}).join("")+'</div><div class="ar-bench"><b>候补席</b>'+(reserve.length?reserve.map(id=>'<button class="ar-chip" data-go="unit" data-id="'+id+'">'+M[id].name+' '+g.owned[id]+' 阶</button>').join(""):'<span>目前为空</span>')+(g.capacity<5&&prep?button("expand","扩一席 · 5 物资",g.coins<5?'disabled':''):'')+'</div></section>'}
  function options(xs,sel){return xs.map(x=>{const [v,t]=Array.isArray(x)?x:[x,x];return '<option value="'+E(v)+'" '+(String(v)===String(sel)?'selected':'')+'>'+E(t)+'</option>'}).join("")}
  function settings(){const c=G.caps(g),w=G.wave(g),off=g.phase!=="prep"?' disabled':'';
    const control=(key,label,items,selected)=>'<label>'+label+'<select data-set="'+key+'"'+off+'>'+options(items,selected)+'</select></label>';
    return '<section class="ar-console"><div class="ar-line-head"><h3>接收参数</h3><small>按信号通过的实际次序结算</small></div><div class="ar-tuners">'+control("fs","采样率 / Hz",c.rates,c.fs)+
      ((c.x.guard||c.x.fir||c.x.pole)?control("fc","低通边缘 / Hz",Array.from({length:19},(_,i)=>i+6).filter(v=>v<=Math.floor(c.fs*.47)),g.settings.fc):'')+
      (c.x.notch?control("target","陷波目标",[["first","第一条干扰"],...(w.fs.length>1?[["second","第二条干扰"]]:[]),["manual","手动输入 Hz"]],g.settings.target):'')+
      (c.x.notch&&g.settings.target==="manual"?'<label>中心频率 / Hz<input data-set="manual" type="number" min="0" max="'+c.fs/2+'" step="0.25" value="'+g.settings.manual+'"'+off+'></label>':'')+
      (c.x.pole?control("proto","数字低通原型",[["butter","巴特沃斯"],["cheb","切比雪夫 I 型"]],g.settings.proto):'')+
      (c.x.pole&&g.settings.proto==="cheb"?control("ripple","通带纹波 / dB",[.25,.5,.75,1,2],g.settings.ripple):'')+
      (c.t.sel>=6?control("twice","数字选频级数",[["no","一级"],["yes","两级串联"]],c.twice?'yes':'no'):'')+
      '</div><p class="ar-telemetry">实测 <b>'+c.L+'</b> 点 · 实算 <b>'+c.N+'</b> 点 '+(c.x.fft?'FFT':'DFT')+' · 栅格 <b>'+f(c.fs/c.N)+' Hz</b> · 小数位 <b>'+c.bits+'</b>'+(c.N<c.wanted?' · 乘法预算限制了网格':'')+'</p></section>';
  }
  function tuning(){const t=G.tune(g),fixed=g.calibration===G.signature(g),w=G.wave(g),target=g.settings.target;const freq=target==="manual"?g.settings.manual:w.fs[target==="second"&&w.fs.length>1?1:0];
    return '<details class="ar-calibrate" '+(g.tuneDraft.some(Boolean)||fixed?'open':'')+'><summary>手动校准'+(fixed?' · 已锁定真实频率':' · 允许查公式')+'</summary><p>当前时钟 '+t.fs+' Hz，'+(target==="manual"?'手设基带目标':'目标模拟干扰')+'为 '+freq+' Hz。算准两项，就用你定的位置取代最近的 DFT 栅格，并显示接收预估。</p><div class="ar-tuners"><label>主频带折回值 f′ / Hz<input data-tune="0" value="'+E(g.tuneDraft[0]||"")+'" '+(fixed?'readonly':'')+'></label><label>角度 ω₀ / π<input data-tune="1" value="'+E(g.tuneDraft[1]||"")+'" '+(fixed?'readonly':'')+'></label></div><div class="ar-actions">'+button("tune",fixed?'已校准':'应用校准',fixed?'disabled':'')+button("tuneHint","展开公式")+'</div><p class="ar-small" id="arTuneMsg" role="status">'+(g.tuneHint?'f′ = |((f + fₛ/2) mod fₛ) − fₛ/2|，且 ω₀/π = 2f′/fₛ。':'')+'</p></details>';
  }
  function training(){const choices=waveStudy[g.round];return '<div class="ar-commission"><small>本波检修委托</small><p>'+(g.trainBonus?'本波委托已领取 2 物资。仍可练另一题。':'任选一道开卷题，核对全部中间量后可领 2 物资。每波限一次。')+'</p><div class="ar-actions">'+choices.map(id=>'<button class="ar-btn mini" data-go="training" data-id="'+id+'">'+E(ArenaBank[id].title)+'</button>').join("")+'</div></div>'}
  function report(e,preview=false){const w=e.w;let diagnosis="";
    if(e.ss.slice(1).some(s=>Math.abs(s.base-w.fp)<1e-8))diagnosis="有干扰折回 "+w.fp+" Hz，与信标占了同一个数字频率。采样前限带或更换时钟，能在它们重合前把它们分开。";
    else if(!e.checks[0])diagnosis="信标本身被压低。查看低通截止与陷波位置，附近的通带损耗也会计入验收。";
    else if(!e.checks[1])diagnosis="输出里还留着较强干扰。对照下方各分量的增益，再决定提高选择性、换截止，还是对准陷波中心。";
    else if(!e.checks[2])diagnosis="读出的幅度受有限记录影响。延长实际窗口，或减少进入该频点的干扰，再比较投影的结果。";
    else diagnosis="本配置保住了信标，并把干扰与幅度误差控制在要求内。换一波时先看模拟干扰是否会折回信标。";
    const metrics=[["信标保留",e.keep,"≥ "+w.keep],["残留 RMS",e.spill,"≤ "+w.spill],["读幅误差",e.err,"≤ "+w.err]];
    return '<section class="ar-report"><div class="ar-line-head"><h3>'+(preview?'校准预估':e.won?'接收达标':'接收未达标')+'</h3><small>'+(preview?'当前阵容':g.history.at(-1)?'本波物资 +'+g.history.at(-1).pay+' · 站况 −'+g.history.at(-1).damage:'')+'</small></div><div class="ar-metrics">'+metrics.map(([name,v,goal],i)=>'<div class="'+(e.checks[i]?'pass':'miss')+'"><small>'+name+'</small><strong>'+f(v)+'</strong><span>'+(e.checks[i]?'✓':'×')+' '+goal+'</span></div>').join("")+'</div><p>'+diagnosis+'</p><details><summary>逐分量检查增益与读数</summary><div class="ar-table-wrap"><table><thead><tr><th>模拟输入</th><th>折回频率</th><th>采样前增益</th><th>全链增益</th></tr></thead><tbody>'+e.ss.map(s=>'<tr><td>'+f(s.f)+' Hz</td><td>'+f(s.base)+' Hz</td><td>'+f(Math.hypot(...s.pre))+'</td><td>'+f(s.gain)+'</td></tr>').join("")+'</tbody></table></div><p>陷波中心 '+(e.centers.map(x=>f(x)+' Hz').join('、')||'无')+'，输出估计幅度 '+f(e.estimate)+'。残留 RMS 用输出减去经本链路处理的纯信标再求均方根。</p></details></section>';
  }
  function scope(e,stage=2){const width=680,height=103,a=e.out,b=e.signal;
    const list=stage<2?Array.from({length:e.c.L},(_,n)=>e.ss.reduce((s,v)=>{const gain=stage? v.pre:[1,0];const ph=2*Math.PI*v.f*n/e.c.fs+v.phi;return s+v.amp*(gain[0]*Math.cos(ph)-gain[1]*Math.sin(ph))},0)):a;
    const scale=Math.max(1.5,...list.map(Math.abs),...b.map(Math.abs)),step=width/(list.length-1);const path=vals=>vals.map((v,i)=>(i?'L':'M')+f(i*step,1)+' '+f(49-v*39/scale,1)).join(" ");
    return '<div class="ar-osc"><div><b>'+(stage===0?'接收的离散样本':stage===1?'采样前限带后取样':'输出样本')+'</b><span>横轴 n = 0…'+(a.length-1)+' · 纵轴 ±'+f(scale,2)+'</span></div><svg viewBox="0 0 '+width+' '+height+'" role="img" aria-label="接收样本的时域波形"><path d="M0 49H680 M170 4V95 M340 4V95 M510 4V95" fill="none" stroke="#426068" stroke-dasharray="3 5"/>'+(stage>=2?'<path fill="none" stroke="#f0c276" stroke-dasharray="4 4" stroke-width="2" d="'+path(b)+'"/>':'')+'<path fill="none" stroke="#77e0cf" stroke-width="2.6" d="'+path(list)+'"/></svg><small>'+ (stage>=2?'薄荷色为含干扰输出，金色虚线为单独通过链路的信标。':'按当前时钟取样，同频分量会叠在同一条离散波形中。')+'</small></div>';
  }
  function settleText(){const w=G.wave(g);return '<div class="ar-runbar"><div><b>本波验收</b><small>信标增益 ≥ '+w.keep+'　残留 RMS ≤ '+w.spill+'　读幅误差 ≤ '+w.err+'</small></div><button class="ar-start" data-go="run">启动自动接收</button></div>'}
  function done(){const wins=g.history.filter(v=>v.won).length,verified=g.history.filter(v=>v.trained).length;return '<section class="ar-end">'+A.icon(g.line[0]||"clock",3)+'<h2>'+(g.hp>0?'本班交接完成':'本班设备已撤收')+'</h2><p>达标 '+wins+' / '+g.history.length+' 波，手动校准 '+g.history.filter(v=>v.cal).length+' 次，完成检修委托 '+verified+' 次。</p><div class="ar-actions"><button class="ar-start" data-go="reset">换一班潮况</button><button class="ar-btn" data-go="exam">用新数值试做七题</button><button class="ar-btn" data-go="book">翻公式册</button></div></section>'}
  function overlay(title,body){if(!info){info=document.createElement("dialog");info.className="ar-modal ar-info";info.id="arInfo";document.body.append(info);info.addEventListener("click",ev=>{const t=ev.target.closest("[data-ov]");if(!t)return;const op=t.dataset.ov;if(op==="close")info.close();if(op==="replace"){info.close();const id=replacing;transaction(()=>G.deploy(g,id,t.dataset.id));replacing=""}if(op==="reset"){info.close();newRun()}})}info.setAttribute("aria-label",title);info.innerHTML='<div class="ar-dialog-head"><h2>'+E(title)+'</h2><button class="ar-btn" data-ov="close">返回</button></div><div class="ar-dialog-main">'+body+'</div>';if(!info.open)info.showModal()}
  function guide(){overlay("怎样值一班",'<ol class="ar-how"><li><b>先看要保谁。</b> 金色信标必须保留，蓝紫色干扰需要衰减。每波给出三个数值指标。</li><li><b>选人并调整相邻席位。</b> 从补给台招募或升阶，点棋子可看它的公式和上场操作。协定在 2、4、6 层依次生效，同类邻座额外算一层。</li><li><b>选择时钟、频率和滤波原型。</b> 参数由你的阵容解锁。手动校准可以把陷波对准格点之间的干扰。</li><li><b>放手自动接收，再读记录。</b> 每个分量按实际采样关系和所选滤波器频响计算。每波有 4 物资，达标多 1，每存 5 物资多 1，利息最高 2。第三波自动至少开到 4 席。</li><li><b>拿一道卷题检修。</b> 棋子、委托和公式册开局就能查看。闭卷试做会另外记录新参数下独立算对了哪些步骤。</li></ol><details><summary>本局采用的信号模型</summary><p>信标幅度为 1，干扰频率已由岸站通报。用各正弦分量的稳态复频响计算模拟限带、采样、数字选频，再叠加接收机读出噪声，饱和舍入到定点。读幅值取已知信标频率的 2/L 倍复投影。未模拟启动瞬态。同种子、相同配置的噪声可重复。</p><p>选频器按物理处理阶段运作。棋盘邻座影响协定的层数，模拟前置站始终在采样之前工作。数字巴特沃斯边缘为半功率点，切比雪夫 I 型边缘由给定通带纹波确定。</p></details>')}
  function render(){if(page!=="arena"||window.TideGame?.active())return;
    let content;if(viewMode==="round")content=ArenaTutorial.render();else if(viewMode==="art")content=ArenaTutorial.gallery();else if(viewMode==="study")content=Study.lobby();else if(g.phase==="done")content=done();else{
      const prep=g.phase==="prep",inMotion=!!animation;
      const address=alertText||(!g.history.length&&g.shopDraw===0?"第一班可先招募分光员，观察孔径、选频两种协定怎样因邻座亮起。也可以直接按当前阵容接收。":"点任意棋子查看公式。可随时收起游戏，回来会继续当前班次。");
      const e=!prep||g.calibration===G.signature(g)?G.simulate(g):null;
      const progress=inMotion?'<div class="ar-runbar"><div><b id="arStage">采集模拟分量</b><small id="arStageNote">接收过程可暂停或直接看测量值。</small></div>'+button("pause",animation.paused?'继续':'暂停')+button("skip","看结果")+'</div>':'';
      content=topMission()+status()+'<div class="ar-layout"><aside class="ar-side">'+traitPanel()+roster()+'</aside><div class="ar-core">'+board()+'<div class="ar-banner" role="status">'+E(address)+'</div>'+
      (inMotion?progress+'<div id="arScope">'+scope(e,0)+'</div>':prep?settleText():report(e)+scope(e)+'<div class="ar-actions"><button class="ar-start" data-go="next">'+(g.round===5||g.hp<=0?'完成交接':'领取补给，进入下一波')+'</button>'+button("replay","回放接收")+'</div>')+
      (!inMotion?settings():'')+(prep?tuning()+(e?report(e,true):'')+shop()+training():'')+'</div></div><div class="ar-bottom"><button class="ar-text" data-go="reset">重新开班</button><button class="ar-text" data-go="ask">带着阵容提问</button></div>';
    }
    main.innerHTML='<div class="ar-shell">'+tabs()+content+'</div>';if(viewMode==="study")Study.bind();if(animation)paintFrame();
  }
  function finishMotion(){cancelAnimationFrame(raf);animation=null;render()}
  function paintFrame(){if(!animation||page!=="arena")return;const a=animation,e=a.e;
    const progress=Math.min(1,a.elapsed/5400),stage=Math.min(2,Math.floor(progress*3));const node=$id("arPackets");if(!node)return;
    node.innerHTML=e.ss.map((s,i)=>{const t=Math.max(0,Math.min(1,(progress-i*.022)/(1-i*.022))),xx=16+760*t,yy=16+i*26;const gain=t<.33?1:t<.61?Math.hypot(...s.pre):s.gain;const r=3+Math.min(13,10*s.amp*gain),col=["#f4cc88","#83c5fb","#c9aafa"][i];return '<path d="M3 '+yy+'H790" fill="none" stroke="'+col+'" opacity=".25" stroke-dasharray="3 7"/><circle cx="'+f(xx,1)+'" cy="'+yy+'" r="'+f(r,1)+'" fill="'+col+'" opacity=".85"/><text x="'+Math.min(727,xx+14)+'" y="'+(yy+4)+'" fill="'+col+'" font-size="13">'+f(t<.4?s.f:s.base,1)+' Hz</text>'}).join("");
    if(a.stage!==stage){a.stage=stage;$id("arStage").textContent=["采集 · 模拟分量进站","取样 · 折回主频带","选频与读出 · 计算输出"][stage];$id("arScope").innerHTML=scope(e,stage)}
  }
  function tick(time){if(!animation||animation.paused)return;const a=animation;if(a.prev!==null)a.elapsed+=Math.min(150,time-a.prev);a.prev=time;paintFrame();if(a.elapsed>=5500){finishMotion();return}raf=requestAnimationFrame(tick)}
  function startMotion(e){animation={e,elapsed:0,prev:null,paused:false,stage:-1};if(matchMedia("(prefers-reduced-motion: reduce)").matches){finishMotion();return}render();raf=requestAnimationFrame(tick)}
  function newRun(){g=G.makeRun();active="clock";trait="";alertText="";write();render()}
  function handle(ev){const b=ev.target.closest("[data-go]");if(!b||page!=="arena"||b.disabled)return;const op=b.dataset.go,id=b.dataset.id,i=Number(b.dataset.i);
    if(op==="refCard"){refs.open({id});return}if(op==="guide"){guide();return}if(op==="book"){refs.open();return}if(op==="unitBook"){refs.open({lesson:M[active].lesson});return}if(op==="ask"){window.askHere();return}if(op==="exam"){Study.startExam();return}if(op==="training"){const index=waveStudy[g.round]?.indexOf(id)??-1;if(index>=0)Study.practice(id,{contract:contractKey(),seed:(g.seed+(g.round+1)*2029+index*317)>>>0});return}
    if(op==="unit"){if(M[id]){active=id;trait="";render()}return}if(op==="trait"){trait=id;render();return}
    if(op==="reset"){if(g.phase==="done"){newRun();return}overlay("重新开班",'<p>这会结束本班阵容，保留检修台的作答记录。</p><button class="ar-btn" data-ov="reset">结束本班并重开</button>');return}
    if(op==="pause"&&animation){const a=animation;a.paused=!a.paused;a.prev=null;cancelAnimationFrame(raf);b.textContent=a.paused?'继续':'暂停';if(!a.paused)raf=requestAnimationFrame(tick);return}
    if(op==="skip"){finishMotion();return}if(op==="replay"&&g.phase==="report"){startMotion(G.simulate(g));return}
    sync();if(op==="next"&&g.phase==="report"){transaction(()=>{alertText="";return G.advance(g)});return}
    if(g.phase!=="prep")return;
    if(op==="run"){const e=G.resolve(g);if(e){write();alertText="";startMotion(e)}return}
    if(op==="buy"){const mod=g.shop[i];transaction(()=>{if(!G.buy(g,i))return false;active=mod;trait="";alertText=M[mod].name+(g.line.includes(mod)?"已在阵列中。":"已进入候补席。")});return}
    if(op==="roll"){transaction(()=>{if(g.coins<1)return false;g.coins--;g.lock=false;G.offer(g);alertText="补给台已更新。"});return}
    if(op==="hold"){transaction(()=>{g.lock=!g.lock;alertText=g.lock?"下波将保留剩余补给。":"已取消保留。"});return}
    if(op==="expand"){transaction(()=>{if(g.coins<5||g.capacity>=5)return false;g.coins-=5;g.capacity++;alertText="新增一个阵列席位。"});return}
    if(op==="left"||op==="right"){transaction(()=>G.reorder(g,active,op==="left"?-1:1));return}
    if(op==="bench"){transaction(()=>{const pos=g.line.indexOf(active);if(pos<0)return false;g.line.splice(pos,1);alertText=M[active].name+"已转入候补，可随时上场。"});return}
    if(op==="deploy"){if(g.line.length<g.capacity){transaction(()=>G.deploy(g,active));return}replacing=active;overlay("让谁回候补席？",'<div class="ar-actions">'+g.line.map(id=>'<button class="ar-btn" data-ov="replace" data-id="'+id+'">'+M[id].name+'</button>').join("")+'</div>');return}
    if(op==="tuneHint"){g.tuneHint=true;write();$id("arTuneMsg").textContent="f′ = |((f + fₛ/2) mod fₛ) − fₛ/2|，再算 ω₀/π = 2f′/fₛ。";return}
    if(op==="tune"){const v=G.tune(g),answers=g.tuneDraft.map(Study.value);const one=Math.abs(answers[0]-v.f)<=.005,two=Math.abs(answers[1]-v.ratio)<=.0006;if(one&&two){g.calibration=G.signature(g);alertText="手动校准生效。当前波使用精确中心，预估面板已打开。";write();render()}else $id("arTuneMsg").textContent=!one?"先检查折回主频带后的 Hz 数。把相差整数倍采样率的频率放到同一格。":"折回频率正确。第二格求 ω₀/π，用 2f′/fₛ。";return}
  }
  main.addEventListener("click",handle);
  main.addEventListener("change",ev=>{if(page!=="arena"||g.phase!=="prep"||!ev.target.dataset.set)return;const k=ev.target.dataset.set,v=ev.target.value;if(!Object.hasOwn(g.settings,k))return;transaction(()=>{if(k==="fs"){g.settings.fs=Number(v);g.settings.fc=Math.min(g.settings.fc,Math.floor(g.settings.fs*.47))}else if(k==="twice")g.settings.twice=v==="yes";else if(["fc","ripple","manual"].includes(k)){const n=Number(v);if(!Number.isFinite(n)||!v.trim())return false;g.settings[k]=k==="manual"?Math.max(0,Math.min(n,G.caps(g).fs/2)):n}else g.settings[k]=v;alertText="已更新接收参数。"})});
  main.addEventListener("input",ev=>{if(page==="arena"&&g.phase==="prep"&&ev.target.hasAttribute("data-tune")){g.tuneDraft[Number(ev.target.dataset.tune)]=ev.target.value.slice(0,90);write()}});
  Study.setBonus(contract=>{sync();if(g.phase==="prep"&&contract===contractKey()&&!g.trainBonus){g.coins+=2;g.trainBonus=true;alertText="检修委托已核验，补给增加 2 物资。";write()}});
  function view(p){sync();viewMode=["round","art","study"].includes(p.get("view"))?p.get("view"):"field";const unit=p.get("unit");if(M[unit]){active=unit;trait=""}render();if(p.get("book"))refs.open({query:p.get("book")});if(p.get("topic")&&ArenaBank[p.get("topic")])Study.practice(p.get("topic"))}
  function leave(){ArenaTutorial.leave();cancelAnimationFrame(raf);animation=null;refs.close();Study.close();if(info?.open)info.close()}
  function snapshot(){const w=G.wave(g),c=G.caps(g);return{title:"潮线频站 · "+w.name,text:"当前棋子："+g.line.map(id=>M[id].name+" "+g.owned[id]+" 阶").join("、")+"。信标 "+w.fp+" Hz，干扰 "+w.fs.join("、")+" Hz，采样率 "+c.fs+" Hz，L="+c.L+"，N="+c.N+"，截止 "+c.fc+" Hz。选中的组件是 "+M[active].name+"。",url:location.hash,anchor:""}}
  window.addEventListener("storage",ev=>{if(page==="arena"&&ev.key==="signal-atlas:"+key&&!animation&&!Study.active()){sync();render()}});
  return {view,leave,refresh:render,snapshot};
})();
