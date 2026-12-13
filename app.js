"use strict";
const $=s=>document.querySelector(s);
const escapeText=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const plain=html=>{const t=document.createElement("div");t.innerHTML=html||"";for(const m of t.querySelectorAll("math[aria-label]"))m.replaceWith(document.createTextNode(m.getAttribute("aria-label")));return t.textContent.replace(/\s+/g," ").trim()};
const disk={
  get(k,d){try{return JSON.parse(localStorage.getItem("signal-atlas:"+k)??"null")??d}catch{return d}},
  set(k,v){try{localStorage.setItem("signal-atlas:"+k,JSON.stringify(v));return true}catch{return false}}
};
let page="",lessonId="",routeId="",state={},timer=0,audioContext=null,audioNodes=[],mapWatch=null,labWatch=null,lastLab=null,lastWidth=0,propIndex=0;
const lessons={...window.transformLessons,...window.filterLessons};
const main=$("#main");
function storyLink(id,route=""){return "#lesson/"+id+(route?"?route="+encodeURIComponent(route):"")}
function btn(url,label,cls=""){return '<a class="btn '+cls+'" href="'+escapeText(url)+'">'+escapeText(label)+'</a>'}
function trail(label){return '<div class="trail"><a href="#map">知识地图</a><span aria-hidden="true">/</span>'+escapeText(label)+'</div>'}
function wave(){let d="";for(let i=0;i<=160;i++){const x=i/160;const y=27-15*Math.sin(x*2*Math.PI*3.5)*(.65+.33*Math.sin(x*Math.PI)) -5*Math.sin(x*2*Math.PI*10);d+=(i?"L":"M")+i+" "+y.toFixed(1)}return '<svg aria-hidden="true" viewBox="0 0 160 54"><path class="refline" d="M0 27H160"/><path class="wave" d="'+d+'"/></svg>'}
function home(){
  const last=disk.get("last",""),valid=typeof last==="string"&&/^#lesson\/[a-z]+(?:\?|$)/.test(last)&&ATLAS.nodes[last.split(/[/?]/)[1]];
  const clusters=ATLAS.groups.map((g,i)=>'<section class="cluster g'+i+'"><h2>'+g.name+'</h2><div class="leaves">'+g.kids.map(id=>'<a class="leaf" href="'+storyLink(id)+'"><strong>'+ATLAS.nodes[id][0]+'</strong><small>'+ATLAS.nodes[id][1]+'</small></a>').join("")+'</div></section>').join("");
  main.innerHTML='<div class="heading-line page-head"><div><h1>数字信号处理知识地图</h1><p class="lead">点一个概念，把它的图、公式和一道题放在一起看。</p></div>'+(valid?btn(last,"继续上次实验"):"")+'</div><div class="map-board"><svg class="map-links" aria-hidden="true"></svg><div class="hub">'+wave()+'<b>数字信号处理</b><small>采样 · 变换 · 滤波</small></div>'+clusters+'</div><section class="section"><h2>从一个问题开始</h2><div class="route-grid">'+Object.entries(ATLAS.routes).map(([r,x])=>'<a class="route-card" href="'+storyLink(x.path[0],r)+'"><span class="route-tag">'+x.tag+'</span><b>'+x.title+'</b><span>'+x.path.map(i=>ATLAS.nodes[i][0]).join(' · ')+'</span></a>').join("")+'</div><div class="home-study">'+btn("#bench","拿自己的序列试")+btn("#film","看变换过程短片")+btn("#compare","对照变换性质")+'</div></section>';
  const board=$(".map-board");const draw=()=>{if(!board.isConnected)return;const base=board.getBoundingClientRect(),hub=$(".hub").getBoundingClientRect(),svg=$(".map-links");svg.setAttribute("viewBox","0 0 "+base.width+" "+base.height);
    let paths="";const mobile=matchMedia("(max-width:710px)").matches;
    document.querySelectorAll(".cluster").forEach((a,i)=>{const group=a.getBoundingClientRect(),h=a.querySelector("h2").getBoundingClientRect(),left=mobile?i%2===0:i<2,c=getComputedStyle(a).getPropertyValue("--branch").trim(),ty=(mobile?h.top+h.height/2:h.bottom+8)-base.top,tx=(left?group.right+1:group.left-1)-base.left;
      const x0=mobile?hub.left+hub.width/2-base.left:(left?hub.left:hub.right)-base.left,y0=mobile?hub.bottom-base.top:hub.top+hub.height/2-base.top;
      const d=mobile?'M'+x0+' '+y0+' V'+(ty-9)+' Q'+x0+' '+ty+' '+tx+' '+ty:'M'+x0+' '+y0+' C'+((x0+tx)/2)+' '+y0+' '+((x0+tx)/2)+' '+ty+' '+tx+' '+ty;
      paths+='<path stroke="'+c+'" d="'+d+'"/><circle fill="'+c+'" cx="'+tx+'" cy="'+ty+'" r="3"/>'});svg.innerHTML=paths};
  const playLink=document.createElement("a");playLink.href="#arena?view=round";playLink.className="btn primary";playLink.textContent="去频站下一个回合";main.querySelector(".heading-line").append(playLink);
  const hub=board.querySelector(".hub");hub.innerHTML=wave()+'<b>DSP</b><small>数字信号处理</small>';
  const menu=document.createElement("div");menu.className="map-menu";menu.innerHTML='<label for="routeMap">看跨章联系</label><select id="routeMap"><option value="">完整章节图</option>'+Object.entries(ATLAS.routes).map(([id,r])=>'<option value="'+id+'">'+r.tag+'</option>').join("")+'</select><small id="routeHint">可选择一条路线，查看各步怎样相连。</small>';board.before(menu);
  const routeLine=document.createElement("div");routeLine.className="map-route";routeLine.hidden=true;board.after(routeLine);
  const rels={spectrum:["取到样本","求连续频谱","在曲线上取点","快速算同一组点"],system:["由冲激求输出","找系统函数与收敛域","沿单位圆看增益","用有限长块做卷积"],design:["读出增益目标","用有限个抽头实现","用反馈实现","计算输出功率","检查有限字长误差"]};
  const nodes=board.querySelectorAll(".leaf");const selector=menu.querySelector("select");selector.onchange=()=>{
    const route=selector.value,ids=ATLAS.routes[route]?.path||[];board.classList.toggle("route-on",!!route);
    nodes.forEach(a=>{const id=a.hash.split("/")[1].split("?")[0],i=ids.indexOf(id);a.classList.toggle("on-path",i>=0);if(i>=0){a.dataset.stage=String(i+1);a.href=storyLink(id,route)}else{delete a.dataset.stage;a.href=storyLink(id)}});
    routeLine.hidden=!route;if(!route){routeLine.innerHTML="";return}
    routeLine.innerHTML='<strong>'+escapeText(ATLAS.routes[route].title)+'</strong><div>'+ids.map((id,i)=>'<a href="'+storyLink(id,route)+'">'+(i+1)+' · '+rels[route][i]+'</a>').join('<span aria-hidden="true"> → </span>')+'</div>';
  };draw();if(window.ResizeObserver){mapWatch=new ResizeObserver(draw);mapWatch.observe(board)}
}
function renderControls(id){
  const spec=DSP.book[id];
  let html=Object.entries(spec.controls).map(([k,c])=>{const sid='ctl-'+k;const head='<label class="ctl" for="'+sid+'"><span>'+c.name+(c.type==="range"?'<output id="out-'+k+'"></output>':"")+'</span>';
    if(c.type==="range")return head+'<input type="range" data-key="'+k+'" id="'+sid+'" min="'+c.min+'" max="'+c.max+'" step="'+c.step+'" value="'+state[k]+'"></label>';
    return head+'<select id="'+sid+'" data-key="'+k+'">'+c.options.map(([v,t])=>'<option value="'+v+'" '+(String(v)===String(state[k])?'selected':'')+'>'+t+'</option>').join("")+'</select></label>';
  }).join("");
  if(spec.play)html+='<button class="btn small" id="play" type="button" aria-pressed="false">播放蝶形推导</button>';
  if(spec.audio)html+='<div class="room-controls"><button class="btn small" data-audio="in">听输入</button><button class="btn small" data-audio="out">听输出</button></div>';
  html+='<button class="btn small" data-action="resetLab">恢复起始值</button>';return html;
}
function readState(id,params){
  const result={};for(const [k,c] of Object.entries(DSP.book[id].controls)){let val=params.get(k);
    if(val===null||val.trim()===""){result[k]=c.def;continue}
    if(c.type==="select"){result[k]=c.options.find(([v])=>String(v)===val)?.[0]??c.def;continue}
    let v=Number(val);result[k]=Number.isFinite(v)?+Math.max(c.min,Math.min(c.max,c.min+Math.round((v-c.min)/c.step)*c.step)).toFixed(5):c.def;
  }return result;
}
function syncState(changed){
  if(lessonId==="dft"&&state.N<state.len){if(changed==="N")state.len=state.N;else state.N=state.len}
  if(lessonId==="circular"){state.n=Math.min(state.n,state.N-1);$("#ctl-n").max=state.N-1}
  const q=new URLSearchParams();if(routeId)q.set("route",routeId);
  for(const [k,c] of Object.entries(DSP.book[lessonId].controls)){
    const v=state[k];$("#ctl-"+k).value=v;
    if(c.type==="range")$("#out-"+k).textContent=DSP.fmt(v,4)+(c.unit||"");
    if(v!==c.def)q.set(k,String(v));
  }
  const tag="#lesson/"+lessonId+(q.size?"?"+q:"");if(location.hash!==tag){try{history.replaceState(null,"",tag)}catch{}}
  disk.set("last",tag);drawLab();
}
function drawLab(){if(!lessonId||!$(".scope"))return;lastLab=DSP.book[lessonId].draw(state);$(".scope").innerHTML=lastLab.graph;$(".live-reading").innerHTML=lastLab.read}
function nextBlock(){
  const route=routeId&&ATLAS.routes[routeId],path=route?.path||[],idx=path.indexOf(lessonId),nxt=route?(path[idx+1]||null):ATLAS.nodes[lessonId][3];
  const links=(nxt?btn(storyLink(nxt,routeId),"去看"+ATLAS.nodes[nxt][0],"primary"):btn("#map","回到知识地图","primary"))+btn("#compare","对照变换性质")+btn("#bench","代入自己的数");
  return '<div class="bridge"><h3>'+(route?route.tag+' · '+(idx+1)+' / '+path.length:'和下一步连起来')+'</h3><p>'+escapeText(lessons[lessonId].bridge)+'</p><div class="action-row">'+links+'</div></div>';
}
function lesson(id,params){
  const l=lessons[id],spec=DSP.book[id];routeId=Object.hasOwn(ATLAS.routes,params.get("route"))&&ATLAS.routes[params.get("route")].path.includes(id)?params.get("route"):"";state=readState(id,params);
  const steps=l.steps.map((v,i)=>'<article class="step"><div class="step-head"><h3>'+escapeText(v.title)+'</h3><button class="ask-mini" data-askstep="'+i+'">问这一步</button></div><p>'+v.body+'</p>'+(v.formula?'<div class="formula">'+v.formula+'</div>':"")+'</article>').join("");
  main.innerHTML='<div class="page-head lesson-head">'+trail(ATLAS.nodes[id][1]+' · '+ATLAS.nodes[id][0])+'<div class="heading-line"><h1>'+escapeText(l.question)+'</h1><button class="btn" data-action="ask">问这里</button></div><p class="lead">'+escapeText(l.intro)+'</p></div><section class="lab" aria-label="互动实验"><div class="lab-title"><h2>'+spec.title+'</h2><p>'+spec.instruction+'</p></div><div class="lab-content"><div class="scope"></div><div class="lab-controls">'+renderControls(id)+'</div></div><p class="live-reading"></p></section><section class="section learn-grid"><div><div class="section-title"><h2>沿着公式走一遍</h2></div><div class="stack">'+steps+'</div></div><aside class="stack"><div class="section-title"><h2>做一道题</h2></div><article class="work"><p>'+l.exercise.prompt+'</p><details id="answerDetail"><summary>展开分步解答</summary><ol>'+l.exercise.steps.map(t=>'<li>'+t+'</li>').join("")+'</ol><p class="answer">'+l.exercise.answer+'</p><button class="ask-mini" data-action="askExercise">问这道题</button></details></article>'+nextBlock()+'</aside></section>';
  const enlarge=document.createElement("button");enlarge.id="enlargeLab";enlarge.type="button";enlarge.className="btn small";enlarge.textContent="放大实验";enlarge.setAttribute("aria-pressed","false");$(".lab-title").prepend(enlarge);
  const askGraph=document.createElement("button");askGraph.type="button";askGraph.className="btn small focus-ask";askGraph.dataset.action="ask";askGraph.textContent="问这张图";enlarge.after(askGraph);
  syncState();const scope=$(".scope");lastWidth=scope.clientWidth;if(window.ResizeObserver){labWatch=new ResizeObserver(()=>{if(scope.isConnected&&Math.abs(scope.clientWidth-lastWidth)>1){lastWidth=scope.clientWidth;drawLab()}});labWatch.observe(scope)}
}
function compare(){
  const table=[
    ["CTFT","连续时间 xₐ(t)","连续角频率 Ω，rad/s","看模拟信号的带宽、采样前的频谱。","sampling"],
    ["DTFT","整数 n 上的 x[n]","连续的 ω，周期 2π","画整条频谱，说明移位、卷积或系统响应。","dtft"],
    ["Z 变换","x[n] 和相应的收敛域","复平面 z，需写 ROC","由极点和 ROC 判断时域支撑、因果与稳定。单位圆在 ROC 内时沿圆可得 DTFT。","roc"],
    ["DFT","N 个样本（含补零）","整数 k=0,…,N−1","对该有限记录的 DTFT 等间隔取 N 点，可逆出这 N 项。","dft"],
    ["FFT","同一组 DFT 输入","同一组 X[k]","把 DFT 分成短计算，改变计算成本。","fft"]
  ];
  main.innerHTML='<div class="page-head other-head">'+trail("变换对照")+'<h1>同一段信号，该用哪种变换？</h1><p class="lead">先看时间变量，再看你需要一条曲线、有限个数，还是整个复平面的收敛信息。</p></div><div class="comptable"><table><thead><tr><th>工具</th><th>输入</th><th>输出坐标</th><th>做题时用来做什么</th></tr></thead><tbody>'+table.map(([a,b,c,d,id])=>'<tr><th><a href="'+storyLink(id)+'">'+a+'</a></th><td>'+b+'</td><td>'+c+'</td><td>'+d+'</td></tr>').join("")+'</tbody></table></div><section class="section"><h2>同一条性质，换一种变换怎么看？</h2><div class="tabs" aria-label="选择变换性质">'+PROPERTIES.map((p,i)=>'<button type="button" data-prop="'+i+'">'+p.name+'</button>').join("")+'</div><article class="panel props" id="propPanel"></article></section>';
  showProp(propIndex);
}
function showProp(i){propIndex=i;const p=PROPERTIES[i];document.querySelectorAll("[data-prop]").forEach((b,k)=>{b.classList.toggle("selected",k===i);b.setAttribute("aria-pressed",String(k===i))});$("#propPanel").innerHTML='<h3>'+p.question+'</h3><p>'+p.why+'</p>'+[["DTFT",p.dt],["Z 变换",p.z],["DFT",p.df]].map(([a,b])=>'<div class="formula"><b>'+a+'</b>　'+b+'</div>').join("")+'<p><b>代一个数。</b> '+p.check+'</p><div class="action-row compare-actions"><button class="btn" data-action="ask">问这条性质</button>'+btn("#bench","自己算一组")+'</div>'}
function sources(){main.innerHTML='<div class="page-head other-head">'+trail("延伸阅读")+'<h1>课程与实验参考</h1><p class="lead">章节和例题围绕你的课件与课堂题整理。这些公开材料提供了学习路线和动手探索的思路。</p></div><div class="source-list">'+SOURCES.map(([name,desc,url])=>'<article class="source"><h3>'+name+'</h3><p>'+desc+'</p><a href="'+url+'" target="_blank" rel="noopener noreferrer">打开原资料</a></article>').join("")+'</div>'}
function film(){main.innerHTML='<div class="page-head other-head">'+trail("变换过程短片")+'<h1>同一段信号，从采样看到 FFT</h1><p class="lead">可以拖动进度条停在任意一步，回到实验里用相同的数重算。</p></div><video style="width:100%;max-height:62vh;background:#102e35;border-radius:15px" controls playsinline preload="metadata" poster="spectrum-poster.jpg" aria-label="采样、16 点 DFT、补零和 FFT 过程动画"><source src="spectrum-walk.mp4" type="video/mp4"></video><section class="section panel"><h3>边看边核对</h3><p>采样率 64 Hz，16 项记录的频率间隔为 4 Hz。8 和 20 Hz 对应 k=2 和 5，实信号的镜像在 k=14 和 11。补到 32 点后网格加密，同一记录仍只有 16 项实际观测。FFT 快速算出相同长度 DFT 的结果。</p><div class="action-row">'+btn(storyLink("sampling","spectrum"),"从采样开始","primary")+btn(storyLink("dft"),"动手补零")+'<button class="btn" data-action="ask">问这段动画</button></div></section>'}
function stopPlay(){if(timer)clearInterval(timer);timer=0;const button=$("#play");if(button){button.textContent="播放蝶形推导";button.setAttribute("aria-pressed","false")}}
function stopAudio(){for(const n of audioNodes){try{n.stop()}catch{}}audioNodes=[]}
async function playAudio(which){if(!window.AudioContext&&!window.webkitAudioContext){notice("当前浏览器不支持音频。");return}try{stopAudio();audioContext??=new (window.AudioContext||window.webkitAudioContext)();await audioContext.resume();const t=audioContext.currentTime,tot=1.7;
    if(!lastLab?.gains)return;const gains=which==="out"?lastLab.gains:[1,1],ph=which==="out"?lastLab.phases:[0,0];const gain=audioContext.createGain();gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.17,t+.045);gain.gain.setValueAtTime(.17,t+tot-.08);gain.gain.linearRampToValueAtTime(0,t+tot);gain.connect(audioContext.destination);
    [320,800].forEach((hz,i)=>{const osc=audioContext.createOscillator(),level=audioContext.createGain(),phase=ph?.[i]||0;osc.setPeriodicWave(audioContext.createPeriodicWave(new Float32Array([0,Math.cos(phase)]),new Float32Array([0,-Math.sin(phase)]),{disableNormalization:true}));osc.frequency.value=hz;level.gain.value=gains[i]*(i?.5:1);osc.connect(level);level.connect(gain);osc.start(t);osc.stop(t+tot);osc.onended=()=>{osc.disconnect();level.disconnect();if(i===1)gain.disconnect()};audioNodes.push(osc)});notice(which==="out"?"正在试听滤波后的两音输入":"正在试听原始两音输入");
  }catch{notice("音频未能播放，可用增益读数比较两个频率。")}}
function notice(s){$("#toast").textContent=s;clearTimeout(notice._timer);notice._timer=setTimeout(()=>{$("#toast").textContent=""},2400)}
function focusLab(on){const box=$(".lab"),button=$("#enlargeLab");if(!box||!button)return;box.classList.toggle("lab-focused",on);document.body.classList.toggle("focus-mode",on);button.textContent=on?"收起实验":"放大实验";button.setAttribute("aria-pressed",String(on));document.querySelector(".mast").inert=on;document.querySelector("footer").inert=on;Array.from(main.children).forEach(x=>{if(x!==box)x.inert=on});button.focus({preventScroll:true});requestAnimationFrame(drawLab)}
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.body.classList.contains("focus-mode"))focusLab(false)});
function dispatch(){if(document.body.classList.contains("focus-mode"))focusLab(false);stopPlay();stopAudio();mapWatch?.disconnect();labWatch?.disconnect();mapWatch=labWatch=null;const incoming=location.hash.slice(1).split("?"),parts=(incoming[0]||"arena").split("/"),params=new URLSearchParams(incoming[1]);page=parts[0];lessonId="";routeId="";lastLab=null;
  window.TideGame?.leave();window.Arena?.leave();document.body.classList.toggle("arena-mode",page==="arena");
  if(page==="arena")window.ArenaLoader.show(params);
  else if(page==="lesson"&&Object.hasOwn(lessons,parts[1])&&Object.hasOwn(ATLAS.nodes,parts[1])){lessonId=parts[1];lesson(lessonId,params)}
  else if(page==="compare"){const p=Number(params.get("p"));if(Number.isInteger(p)&&p>=0&&p<PROPERTIES.length)propIndex=p;compare()}
  else if(page==="bench")window.benchView(params);
  else if(page==="notebook")window.notebookView();
  else if(page==="film"){film();const v=main.querySelector("video"),bar=document.createElement("div");bar.className="action-row film-chapters";bar.setAttribute("aria-label","切换短片内容");for(const [s,t] of [[0,"采样"],[8,"16 点 DFT"],[17,"补零到 32 点"],[25.5,"FFT 复核"]]){const b=document.createElement("button");b.className="btn small";b.textContent=t;b.onclick=()=>{if(v.readyState>=1)v.currentTime=s;else v.addEventListener("loadedmetadata",()=>v.currentTime=s,{once:true})};bar.append(b)}v.after(bar)}
  else if(page==="sources")sources();
  else {page="map";home()}
  document.title=(lessonId?ATLAS.nodes[lessonId][0]:({map:"知识地图",arena:"潮线频站",compare:"变换对照",notebook:"问题本",sources:"课程与实验参考",film:"变换过程短片",bench:"序列工作台"}[page]))+' · 信号图谱';
  document.querySelectorAll("[data-nav]").forEach(a=>{if(a.dataset.nav===page||a.dataset.nav==="map"&&page==="lesson")a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});window.scrollTo(0,0);
}
main.addEventListener("click",e=>{const t=e.target.closest("button");if(!t)return;
  if(t.hasAttribute("data-prop")){const i=Number(t.dataset.prop);showProp(i);history.replaceState(null,"","#compare?p="+i)}
  if(t.hasAttribute("data-askstep"))window.askHere(Number(t.dataset.askstep));
  if(t.dataset.action==="ask")window.askHere();
  if(t.dataset.action==="askExercise")window.askHere("exercise");
  if(t.dataset.action==="resetLab"){stopPlay();state=readState(lessonId,new URLSearchParams());syncState()}
  if(t.dataset.audio)playAudio(t.dataset.audio);
  if(t.id==="enlargeLab")focusLab(!document.body.classList.contains("focus-mode"));
  if(t.id==="play"){if(timer){stopPlay();return}if(state.stage>=2){state.stage=0;syncState()}t.textContent="暂停推导";t.setAttribute("aria-pressed","true");timer=setInterval(()=>{state.stage=Math.min(2,state.stage+1);syncState();if(state.stage===2)stopPlay()},1550)}
});
main.addEventListener("input",e=>{const k=e.target.dataset.key;if(!lessonId||!k)return;const c=DSP.book[lessonId].controls[k];state[k]=c.type==="range"?Number(e.target.value):c.options.find(([v])=>String(v)===e.target.value)[0];if(k==="stage")stopPlay();syncState(k)});
window.addEventListener("hashchange",dispatch);
window.addEventListener("DOMContentLoaded",dispatch);
