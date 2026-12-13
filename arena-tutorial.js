"use strict";
window.ArenaTutorial = (() => {
  const G = window.SignalGame;
  const art = window.ArenaArt;
  const offers = ["notch", "guard", "lens"];
  const details = {
    notch: ["消谐员升二阶", "同名合并，占原来的席位。选频层数加 1。"],
    guard: ["招募岸哨", "加入选频队，在采样前先用模拟低通压低高频。"],
    lens: ["招募长窗员", "加入孔径队，记录更多样本，读频时能看得更细。"]
  };
  const key = "coast-duet-tutorial-v1";
  const empty = () => ({offer:null, adjacent:false, finished:false, previous:null});
  let trial = disk.get(key, null) || empty();
  if (!offers.includes(trial.offer)) trial = empty();
  let timer = null, step = -1;
  const fmt = n => Number(n).toFixed(3);

  function state() {
    const g = G.makeRun(6482028);
    Object.assign(g, {
      scenario:"harbor-duet", round:3, coins:3, capacity:4,
      owned:{prism:1, clock:1, notch:1}, line:["prism","clock","notch"], shop:offers.slice()
    });
    if (trial.offer) G.buy(g, offers.indexOf(trial.offer));
    if (trial.adjacent) G.reorder(g,"prism",1);
    return g;
  }
  function write() { disk.set(key, trial); }
  function stop() { if (timer !== null) clearTimeout(timer); timer=null; step=-1; }
  function refresh() { window.Arena.refresh(); }
  function control(action, label, classes="ar-btn", extra="") {
    return '<button type="button" class="'+classes+'" data-trial="'+action+'" '+extra+'>'+label+'</button>';
  }
  function choicePanel(g) {
    const cards=offers.map(id => {
      const picked=trial.offer===id;
      return '<button class="duet-pick" data-trial="buy" data-id="'+id+'" aria-pressed="'+picked+'" '+(trial.offer?'disabled':'')+'>'+
        '<span class="duet-portrait">'+art.icon(id,id==="notch"?2:1)+'</span><span><b>'+details[id][0]+'</b>'+
        '<small>'+details[id][1]+'</small><strong>'+(picked?'已招募':G.modules[id].cost+' 物资')+'</strong></span></button>';
    }).join("");
    return '<section class="duet-panel"><div class="duet-heading"><h3>商店</h3><span>可用物资 <b>'+g.coins+'</b> / 3</span></div><div class="duet-market">'+cards+'</div></section>';
  }
  function lineup(g) {
    const t=G.layer(g), selected=g.line.filter(id=>G.modules[id].traits.includes("sel"));
    const seats=g.line.map((id,i)=>{
      const links=i>0&&selected.includes(id)&&selected.includes(g.line[i-1]);
      return '<div class="duet-seat '+(selected.includes(id)?'selective':'')+' '+(links?'joined':'')+'">'+
        '<span>'+art.icon(id,g.owned[id])+'</span><b>'+G.modules[id].name+'</b><small>'+g.owned[id]+' 阶 · '+(selected.includes(id)?'选频':'孔径')+'</small></div>';
    }).join("");
    const count=selected.map(id=>G.modules[id].name+' '+g.owned[id]).join(' + ')+(t.links.sel?' + 邻座 1':'');
    const meters=Array.from({length:6},(_,i)=>'<i class="'+(i<t.points.sel?'lit':'')+'">'+(i+1)+'</i>').join("");
    return '<section class="duet-panel"><div class="duet-heading"><h3>场上阵容</h3><b class="duet-layers">选频 '+t.points.sel+' 层</b></div>'+
      '<div class="duet-bay"><div class="duet-sea" aria-hidden="true">'+art.scenery()+'</div><div class="duet-seats">'+seats+'</div></div><div class="duet-pips">'+meters+'</div><p class="duet-count">'+count+' = '+t.points.sel+' 层。'+
        (t.points.sel>=4?'达到 4 层，辅助陷波器就位。':'达到 4 层时，会自动增加一个陷波器。')+'</p>'+
      (trial.offer&&!trial.finished&&step<0?'<div class="duet-layout-options" aria-label="选择站位">'+
        control('apart','钟摆员站中间','ar-btn','aria-pressed="'+!trial.adjacent+'"')+
        control('together','分光员靠近消谐员','ar-btn','aria-pressed="'+trial.adjacent+'"')+'</div>':'')+'</section>';
  }
  function levels(e, output) {
    return '<div class="duet-tones" aria-label="三条信号分量的稳态幅度">'+e.ss.map((s,i)=>{
      const amplitude=s.amp*(output?s.gain:1);
      return '<div class="duet-tone '+(i?'jam':'beacon')+'"><label>'+s.f+' Hz · '+(i?'干扰':'信标')+'</label><span class="duet-rail"><i style="width:'+
        Math.min(100,100*amplitude)+'%"></i></span><b>'+fmt(amplitude)+'</b></div>';
    }).join("")+'</div>';
  }
  function record(g,e) {
    return {choice:trial.offer,adjacent:trial.adjacent,layers:G.layer(g).points.sel,spill:e.spill,won:e.won};
  }
  function snapshotLine(rec) {
    return details[rec.choice][0]+'，'+(rec.adjacent?'两人相邻':'钟摆居中')+'，'+rec.layers+' 层，残留 '+fmt(rec.spill)+'，'+(rec.won?'达标':'未达标');
  }
  function recap(g,e) {
    const prev=trial.previous,t=G.layer(g).points.sel;
    const why=trial.offer==="notch"?(t>=4?'二阶消谐员贡献 2 层，分光员贡献 1 层，相邻再加 1 层。第二个陷波器正好消掉 28 Hz。':'二阶消谐员和分光员共 3 层。钟摆员把他俩隔开了，20 Hz 被消掉，28 Hz 还在。'):
      trial.offer==="guard"?'岸哨也带选频标签。三个选频成员加一次邻座加成，一共 4 层；前置低通还会使 8 Hz 信标略微变弱。':
      '长窗员增加了真实记录长度。它能让频谱主瓣变窄，这一波剩余的 28 Hz 干扰仍会穿过接收阵列。';
    return '<p class="duet-why">'+why+'</p><div class="duet-score"><span>信标保留 <b>'+fmt(e.keep)+'</b> / 至少 0.67</span>'+
      '<span>残留 RMS <b>'+fmt(e.spill)+'</b> / 至多 0.32</span><span>读幅误差 <b>'+fmt(e.err)+'</b> / 至多 0.16</span></div>'+
      (prev?'<div class="duet-compare"><strong>同一波的两次记录</strong><p>上次　'+snapshotLine(prev)+'</p><p>本次　'+snapshotLine(record(g,e))+'</p></div>':'')+
      '<div class="duet-layout-options">'+control('flip','只换站位，再打一遍','ar-start')+control('again','重选商店')+'<a class="ar-btn" href="#arena">进入六波自由局</a></div>'+
      '<details class="duet-math"><summary>这一步在卷子上怎么算？</summary><p>本轮采样率为 64 Hz。要把某个频率消掉，在单位圆的对应角度放一对共轭零点。20 Hz 的角度为 2π × 20/64 = 5π/8，28 Hz 的角度为 7π/8。</p>'+
      '<p>令某一段的分子为 1 − 2 cos(ω₀) z<sup>−1</sup> + z<sup>−2</sup>。代入 z = e<sup>jω₀</sup>，分子等于零。两个不同中心的段串联后，两个频率处的总增益都为零，剩余噪声仍会计入残留。</p><button class="ar-btn" data-trial="book">查零极点和频响公式</button></details>';
  }
  function monitor(g) {
    const e=G.simulate(g);
    const finished=trial.finished, moving=step>=0;
    const title=finished?(e.won?'本波达标':'本波未达标'):moving?['来波进站','选频成员自动工作','接收机测量输出'][step]:'等待部署';
    const note=finished?'各分量的输出幅度':moving&&step===1?'已就位的陷波中心　'+e.centers.join('、')+' Hz':moving&&step===2?'各分量的输出幅度':'各分量的输入幅度';
    return '<section class="duet-panel duet-monitor"><div class="duet-heading"><h3>'+title+'</h3><span aria-live="polite">'+note+'</span></div>'+
      levels(e,finished||step===2)+(finished?recap(g,e):moving?'<div class="duet-running" role="status">'+['正在采样三条来波…','阵容已锁定，按各个滤波器的频响处理…','正在比较信标和干扰的实测幅度…'][step]+'</div>':
      (trial.offer?'<div class="duet-layout-options">'+control('run','让阵容自动接收','ar-start')+control('undo','重新招募')+'</div>':'<p class="duet-start-note">先在商店选一位。3 物资只够做一笔交易。</p>'))+'</section>';
  }
  function render() {
    const g=state();
    return '<div class="duet-wrap"><header class="duet-intro"><div><small>一回合上手</small><h2>两声干扰，一次招募</h2><p>保住 8 Hz 信标，同时压住 20 Hz 和 28 Hz。你管买谁、谁挨着谁，开波以后阵容自己工作。</p></div>'+
      '<div class="duet-target"><span>本波目标</span><b>8 <small>Hz</small></b><em>送回灯塔</em></div></header>'+
      '<div class="duet-grid"><div>'+choicePanel(g)+lineup(g)+'</div><div>'+monitor(g)+
      '<div class="duet-links"><a href="#arena?view=art">查看概念图</a><a href="#arena">六波自由局</a></div></div></div></div>';
  }
  function run() {
    stop();
    if(matchMedia("(prefers-reduced-motion: reduce)").matches){trial.finished=true;write();refresh();return}
    step=0;refresh();
    function next(){
      if(step<2){step++;refresh();timer=setTimeout(next,580)}
      else{stop();trial.finished=true;write();refresh()}
    }
    timer=setTimeout(next,580);
  }
  function handle(button) {
    const action=button.dataset.trial;
    if(action==="book"){ArenaRef.open({lesson:"roc",query:"零点"});return}
    if(step>=0)return;
    if(action==="buy"&&!trial.offer&&offers.includes(button.dataset.id))trial.offer=button.dataset.id;
    else if(action==="apart"||action==="together")trial.adjacent=action==="together";
    else if(action==="run"&&trial.offer&&!trial.finished){run();return}
    else if(action==="flip"&&trial.finished){
      const g=state();trial.previous=record(g,G.simulate(g));
      trial.finished=false;trial.adjacent=!trial.adjacent;write();run();return;
    } else if(action==="again"||action==="undo"){
      const g=state();const previous=trial.finished?record(g,G.simulate(g)):trial.previous;
      trial={...empty(),previous};
    } else return;
    write();refresh();
  }
  const concepts=[
    ["arena-board.webp","横屏部署台","补给、席位和来波信息同时入画，留给玩家的决定是怎样凑齐这一波的阵容。"],
    ["arena-crew.webp","公式小队","蝶算员展开基 2 蝶形，极点师携带 Z 平面。巴特沃斯与切比雪夫 I 型的器械分别画出平滑通带和等波纹通带。"],
    ["arena-surge.webp","六层选频协定","保住金色的 8 Hz 信标。图中的两个陷波中心展示四层解锁的辅助陷波，六层再允许两级串联，加深中心附近的衰减。"]
  ];
  let artIndex=0;
  function gallery(){
    const [src,title,caption]=concepts[artIndex];
    return '<section class="duet-gallery"><h2>潮线频站 · 概念图</h2><div class="duet-layout-options">'+concepts.map((a,i)=>'<button class="ar-btn" data-art="'+i+'" aria-pressed="'+(i===artIndex)+'">'+a[1]+'</button>').join("")+'</div>'+
      '<figure><img src="'+src+'" alt="'+title+'，'+caption+'"><figcaption>'+caption+'</figcaption></figure><div class="duet-links"><a href="#arena?view=round">亲手试一个回合</a><a href="'+src+'" target="_blank" rel="noopener">放大查看</a></div></section>';
  }
  main.addEventListener("click",ev=>{
    if(page!=="arena")return;
    const press=ev.target.closest("[data-trial]");
    if(press&&!press.disabled){handle(press);return}
    const choice=ev.target.closest("[data-art]");
    if(choice&&concepts[Number(choice.dataset.art)]){artIndex=Number(choice.dataset.art);refresh()}
  });
  return {render,gallery,leave:stop};
})();
