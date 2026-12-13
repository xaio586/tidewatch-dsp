/* 潮线频站 — the same crew, settings and filter response drive the desk and the harbor. */
"use strict";
window.TideGame=(()=>{
  const G=window.SignalGame,C=window.TideCoach,M=G.modules,E=escapeText;
  const key="coast-duty-3d-v1", asset=file=>(window.tideAsset||((x)=>x))(file);
  const $=s=>document.querySelector(s);
  const n=C.n,pct=C.pct;
  const portrait={
    clock:["tide-watchkeepers.webp",1536,1024,0,0,512,1024],prism:["tide-watchkeepers.webp",1536,1024,512,0,512,1024],notch:["tide-watchkeepers.webp",1536,1024,1024,0,512,1024],
    fft:["arena-crew.webp",1672,941,34,18,371,790],pole:["arena-crew.webp",1672,941,406,68,396,734],guard:["arena-crew.webp",1672,941,808,65,380,738],
    lens:["tide-observers.webp",1536,1024,0,0,512,1024],fir:["tide-observers.webp",1536,1024,512,0,512,1024],codec:["tide-observers.webp",1536,1024,1024,0,512,1024]
  };
  const sizes={clock:.03,prism:.04,notch:.035,fft:.095,pole:.035,guard:.035,lens:.06,fir:.04,codec:.045};
  function art(id,full=false){
    const [file,W,H,x,y,w,h]=portrait[id],crop=full?0:sizes[id]||0,height=full?h:Math.min(h,w*.94);
    return '<svg class="td-portrait" viewBox="'+[x,y+h*crop,w,height].join(" ")+'" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><image width="'+W+'" height="'+H+'" href="'+asset(file)+'"/></svg>';
  }
  const btn=(op,label,attrs="",cls="")=>'<button type="button" class="td-btn '+cls+'" data-td="'+op+'" '+attrs+'>'+label+'</button>';
  const idAttr=id=>'data-id="'+id+'"';
  const disabled=v=>v?"disabled":"";
  let g=null,checkpoint=null,world=null,dlg=null,playing=false,paused=false,rate=1,live=false,selected="clock",lastMsg="",restoreFocus=null,lastResult=null,prep3=false,paintCamera=true;
  let audio=null,enabledSound=disk.get("coast-sound",false),heard=new Set();
  function sound(kind){
    if(!enabledSound||!audio||audio.state!=="running")return;
    const pitches={deliver:[392,494,587],cancel:[698,440,294],synergy:[349,523,698],attenuate:[392],buy:[440,554],ready:[294,392]}[kind];
    if(!pitches)return;
    for(let i=0;i<pitches.length;i++){const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+i*.067;o.type=kind==="cancel"?"triangle":"sine";o.frequency.setValueAtTime(pitches[i],t);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(.042,t+.014);v.gain.exponentialRampToValueAtTime(.0001,t+.21);o.connect(v);v.connect(audio.destination);o.start(t);o.stop(t+.23);o.onended=()=>{o.disconnect();v.disconnect()}}
  }
  function audioOn(){if(!enabledSound)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(AC){audio??=new AC();audio.resume().catch(()=>{})}}catch{}}
  function fresh(seed){
    const a=G.makeRun(seed);Object.assign(a,{campaign:3,owned:{clock:1,prism:1,notch:1},line:["clock","prism","notch"],shop:["clock","prism","notch"],marks:{},helpStep:0});
    a.settings.target="manual";a.settings.manual=8;return a;
  }
  function store(){if(!disk.set(key,{g,checkpoint,selected,prep3})){lastMsg="浏览器未能保存进度，本页面中可以继续。"}}
  function read(){const v=disk.get(key,null);if(v?.g?.campaign===3&&Array.isArray(v.g.line)&&v.g.line.every(id=>M[id])&&v.g.round>=0&&v.g.round<6){g=v.g;checkpoint=v.checkpoint;selected=M[v.selected]?v.selected:"clock";prep3=!!v.prep3}else{g=fresh();checkpoint=null;prep3=false;selected="clock"}}
  function mutate(fn){
    if(playing||g.phase!=="prep")return false;
    const before=G.layer(g).points;
    if(fn()===false)return false;G.config(g);
    const after=G.layer(g).points,up=[];
    for(const tr in after)for(let j=0;j<3;j++)if(before[tr]<2*j+2&&after[tr]>=2*j+2)up.push(G.traits[tr].name+" "+(2*j+2)+" 层："+G.traits[tr].levels[j]);
    if(before.sel<6&&after.sel>=6)g.settings.twice=true;
    if(up.length)lastMsg=up.join("。");store();return true;
  }
  function close(){if(dlg?.open)dlg.close()}
  function sheet(title,body){
    if(!dlg){dlg=document.createElement("dialog");dlg.className="td-dialog";document.body.append(dlg);
      dlg.addEventListener("click",act);dlg.addEventListener("change",change);dlg.addEventListener("close",()=>restoreFocus?.isConnected&&restoreFocus.focus({preventScroll:true}));}
    if(!dlg.open)restoreFocus=document.activeElement;
    dlg.innerHTML='<header><h2>'+title+'</h2>'+btn("close","返回棋盘")+'</header><div class="td-sheetbody">'+body+'</div>';dlg.setAttribute("aria-label",title);
    if(!dlg.open)dlg.showModal();
  }
  function actionBar(){return '<div class="td-toolbar"><div class="td-logotype"><i>∿</i><strong>潮线频站</strong></div><span class="td-phase">'+(playing?"接收中":g.phase==="prep"?"整备":g.phase==="done"?"交接":"回执")+'</span><b>第 '+(g.round+1)+' / 6 波</b><span class="td-res"><em>物资</em> '+g.coins+'　<em>站况</em> '+g.hp+'/6</span><div class="td-tools">'+btn("book","公式册")+btn("tune","调参",disabled(playing))+btn("guide","玩法") + btn("more","⋯","aria-label=\"更多操作\"")+'</div></div>'}
  function traits(){
    const l=G.layer(g);return '<nav class="td-traits" aria-label="已激活联动与层数"><small>阵容联动</small>'+Object.entries(G.traits).map(([id,tr])=>{const v=l.points[id],lv=Math.min(3,Math.floor(v/2));const labels={obs:["可选 96 Hz","观测长度 ×2","可选 128 Hz"],sel:["低通强化","第二个陷波","两级可串联"],cal:["多 2 小数位","自动调量程","四次平均"]};
      return btn("trait",'<i>'+({obs:"◉",sel:"◇",cal:"≋"}[id])+'</i><span>'+tr.name.slice(0,2)+' <b>'+v+' 层</b></span><em>'+(!lv?'还差 '+(2-v)+' 层':labels[id][lv-1])+'</em>',idAttr(id)+' style="--tint:'+tr.tone+'"',"trait "+(lv?"lit":"sleep"));
    }).join("")+'</nav>';
  }
  function roster(){
    const bench=Object.keys(g.owned).filter(id=>!g.line.includes(id)),jobs={clock:"设采样率",prism:"划频格",notch:"消指定频率",fir:"对称低通",pole:"设计低通",guard:"采样前限带",fft:"蝶形速算",lens:"延长记录",codec:"量化读数"};
    const item=(id,seat)=>btn("piece",art(id)+'<span><b>'+M[id].name+' <em>'+jobs[id]+'</em></b><small>'+seat+' · '+g.owned[id]+' 阶</small></span>',idAttr(id),"owned "+(id===selected?"picked":""));
    return '<div class="td-roster"><div class="td-ownlabel"><b>已购棋子</b><small>上场 '+g.line.length+'/'+g.capacity+'</small></div><div class="td-team">'+g.line.map((id,i)=>item(id,"在场 "+(i+1))).join("")+'</div><div class="td-bench"><small>候补</small>'+ (bench.length?bench.map(id=>item(id,"候补")).join(""):'<span>空席</span>')+'</div>'+btn("supply","招募台",disabled(g.phase!=="prep"||playing),"supply-open")+'</div>';
  }
  const sceneDefault=()=>g.phase==="prep"&&!prep3&&g.line.join()==="clock,prism,notch";
  function sidebar(e,paint){
    const u=C.liveUnit(selected,g,e),original=selected==="clock"&&paint;
    return '<aside class="td-dossier '+(original?"original":"")+'">'+(original?"":'<div class="td-face">'+art(selected)+'</div><b>'+M[selected].name+'</b><span>'+u.role+'</span><div>'+u.formula+'</div>')+btn("piece",original?"点开 · 代入本波数字":"查看公式与本波代入",idAttr(selected),"side-link")+'</aside>';
  }
  function shopCard(id,i,original){
    if(!id)return '<div class="td-shopcard sold" aria-label="已招募">已招募</div>';
    const m=M[id],r=g.owned[id]||0,can=g.coins>=m.cost&&r<3;
    return btn("offer",(original?"":art(id)+'<b>'+m.name+'</b>')+'<small>'+(r?"升 "+(r+1)+" 阶":"招募")+' · '+m.cost+' 物资</small>','data-i="'+i+'" aria-label="'+m.name+'，'+(r?"升阶":"招募")+'，'+m.cost+' 物资"',"td-shopcard "+(original?"painted ":"")+(!can?"poor":""));
  }
  function shopOnBoard(){
    if(g.phase!=="prep"||playing)return '';
    return '<div class="td-shopline">'+g.shop.map((id,i)=>shopCard(id,i,id===["clock","prism","notch"][i])).join("")+'</div>';
  }
  function slider(e){
    const start=g.helpStep===0&&g.round===0;
    if(!start&&g.round>0)return '<div class="td-console-label">'+btn("tune","频率与滤波参数")+btn("coach",C.headings[g.round])+'</div>';
    const forced=g.settings.target==="manual"?g.settings.manual:e.ss[1].base;
    return '<div class="td-dial"><strong>陷波拨盘</strong>'+[e.w.fp,e.w.fs[0]].map((v,i)=>btn("dial",v+" Hz "+(i?"干扰":"信标"),'data-f="'+v+'" aria-pressed="'+(Math.abs(forced-v)<.01)+'"',"dialmark "+(i?"jam":"gold"))).join("")+'</div>';
  }
  function marker(e){
    if(e.c.fs!==64)return '<div class="td-live-meter">数字频带 0 – '+n(e.c.fs/2)+' Hz　·　陷波 '+(e.centers.map(v=>n(v)).join(" / ")||"无")+' Hz</div>';
    return e.centers.map((f,i)=>{const u=Math.max(0,Math.min(1,f/32));return '<span class="td-needle" style="left:'+(28.2+43.5*u)+'%;top:'+(63.8+8*(2*u-1)**2)+'%">'+(i?"辅":"陷")+' '+n(f)+'<i></i></span>'}).join("");
  }
  function dock(e){
    const paint=sceneDefault(),running=playing||g.phase!=="prep",originalScope=paint&&g.round===0;
    return '<div class="td-board '+(paint?"illustrated":"models")+(g.round===0&&g.phase==="prep"?(g.helpStep?" guide-start":" guide-aim"):"")+'" aria-label="战斗区域"><div class="td-original" aria-hidden="true"></div>'+(!paint?'<div class="td-world" id="tdWorld"></div>':'<div class="td-painted-crew">'+["clock","prism","notch"].map((id,i)=>btn("piece",M[id].name,idAttr(id),"spot spot"+i)).join("")+'</div>')+sidebar(e,paint)+
      (!originalScope?'<div class="td-scope"><b>✦ '+e.w.fp+' Hz 信标</b><span>≈ '+e.w.fs.join(" / ")+' Hz 干扰</span></div>':'')+
      (paint?btn("3d","查看 3D 棋盘","","view-toggle"):btn("camera",paintCamera?"切换自由视角":"返回原画视角","aria-label=\"切换三维棋盘视角\"","view-toggle"))+
      (paint||paintCamera?marker(e):"")+(running?'<div class="td-stagecaption"><b id="tdNarr">'+(g.phase==="done"?"本班已交接":"来波进港")+'</b><progress id="tdTime" max="1" value="0"></progress></div>':slider(e))+shopOnBoard()+
      (g.phase==="prep"&&!playing?btn("start","启动接收",'aria-label="启动接收，进入本波自动战斗"',"td-launch "+(paint?"paint-launch":"")):playing?'<div class="td-combat-controls">'+btn("pause","暂停")+btn("speed","1×")+btn("skip","看回执")+'</div>':'<div class="td-combat-controls">'+btn("report","本波回执")+btn(g.phase==="done"?"again":"next",g.phase==="done"?"新开一班":g.round===5||g.hp===0?"交接结算":"下一波","","primary")+'</div>')+'</div>';
  }
  function guidance(e){
    const why=g.round===0?(g.helpStep===0?"圆环现在瞄着金色 8 Hz，会误伤信标。点拨盘上的「20 Hz 干扰」。":"圆环已调过。看下方预测，满意就点「启动接收」。"):e.w.info;
    return '<div class="td-brief"><span><b>'+(playing?"接收中":g.phase==="prep"?(g.round===0?"第一波怎么玩":"本波目标"):"本波回执")+'</b> '+(playing?'看波头的 Hz 与剩余幅度，金色要到灯塔。':g.phase==="prep"?why:g.phase==="done"?"这班完成，可查看六波记录。":"点「本波回执」看哪些指标达标。")+'</span>'+btn("coach","为什么？算一次")+'</div>';
  }
  function forecast(e){
    return '<div class="td-forecast"><b>'+(g.phase==="prep"?"当前预测":"数值回读")+'</b>'+e.ss.map((s,i)=>'<span class="w'+i+'">'+(i?"干扰 ":"信标 ")+n(s.f)+' Hz　<strong>'+pct(s.gain)+'</strong></span>').join("")+'<small>占原幅度</small></div>';
  }
  function render(){
    if(!live)return;world?.dispose();world=null;
    const e=lastResult||G.simulate(g);
    main.innerHTML='<section class="td-game" aria-label="潮线频站单人自走棋" style="--key-art:url(&quot;'+asset("arena-board.webp")+'&quot;);--clean-art:url(&quot;'+asset("tide-stage-plate.webp")+'&quot;)">'+actionBar()+traits()+guidance(e)+dock(e)+roster()+forecast(e)+'<div class="td-message" id="tdMsg" role="status">'+E(lastMsg)+'</div></section>';
    main.onclick=act;const host=$("#tdWorld");if(host)world=TideStage.mount(host,g.line,g.owned,piece,paintCamera);
    if(!playing&&g.phase!=="prep"){$("#tdNarr").textContent=g.phase==="done"?"点回执复盘，或再开一局":(e.won?"本波达标 · 灯塔已回信":"本波需要调整 · 可以重布这波");$("#tdTime").value=1;}
  }
  function piece(id){
    if(!M[id])return;selected=id;store();const e=lastResult||G.simulate(g),m=M[id],u=C.liveUnit(id,g,e),idx=g.line.indexOf(id),ready=!playing&&g.phase==="prep",owned=g.owned[id]||0;
    let controls="";
    if(ready&&owned){if(idx>=0){
      controls=btn("shift","前移一席",idAttr(id)+' data-d="-1" '+disabled(idx===0))+btn("shift","后移一席",idAttr(id)+' data-d="1" '+disabled(idx===g.line.length-1))+btn("reserve","回候补",idAttr(id)+" "+disabled(g.line.length<=1));
    }else controls=g.line.length<g.capacity?btn("deploy","部署上场",idAttr(id),"primary"):'<p>选一名在场棋子换回候补</p>'+g.line.map(k=>btn("deploy","替换"+M[k].name,idAttr(id)+' data-replace="'+k+'"')).join("")}
    sheet(m.name+' · '+u.role,'<div class="td-character"><figure>'+art(id,true)+'</figure><div><p class="td-kicker">'+m.rig+' · '+u.status+(owned?" · "+owned+" 阶":"")+'</p><h3>'+u.role+'</h3><p>'+u.why+'</p><div class="td-equation">'+u.formula+'</div><p class="td-live">'+u.value+'</p><p>'+m.desc+'</p><div class="td-chips">'+m.traits.map(k=>btn("trait",G.traits[k].name,idAttr(k))).join("")+'</div></div></div><section class="td-actions">'+controls+'</section><section class="td-actions">'+btn("unitbook","对应课件公式",idAttr(id))+btn("practice","练一道对应题",idAttr(u.practice))+'</section>');
    if(!playing&&!world){const s=main.querySelector(".td-dossier");if(s)s.outerHTML=sidebar(e,sceneDefault())}
  }
  function trait(id){const t=G.traits[id],v=G.layer(g);if(!t)return;
    sheet(t.name+' · '+v.points[id]+' 层','<p>每位在场成员贡献自己的阶数。两名相邻棋子都有这项协定，会再加一层，每种协定最多加一层邻座奖励。</p><div class="td-tier">'+t.levels.map((s,i)=>'<p class="'+(v.points[id]>=(i+1)*2?"on":"")+'"><b>'+((i+1)*2)+' 层</b>　'+s+'　<small>'+(v.points[id]>=(i+1)*2?"已激活":"未激活")+'</small></p>').join("")+'</div><p>当前贡献　'+(g.line.filter(k=>M[k].traits.includes(id)).map(k=>M[k].name+' '+g.owned[k]).join(" + ")||"0")+(v.links[id]?" + 邻座 1":"")+' = '+v.points[id]+' 层。</p>');
  }
  function offer(i){
    const id=g.shop[i];if(!M[id]||playing||g.phase!=="prep")return;const m=M[id],u=C.liveUnit(id,g,G.simulate(g)),r=g.owned[id]||0,copy=JSON.parse(JSON.stringify(g));let next="";
    if(G.buy(copy,i)){const before=G.simulate(g),after=G.simulate(copy);next=copy.line.includes(id)?'信标保留 '+pct(before.keep)+' → '+pct(after.keep)+'。第一条干扰剩余 '+pct(before.ss[1].gain)+' → '+pct(after.ss[1].gain)+'。':'本次购入会进入候补席，换上场才计入阵容。';
      const l1=G.layer(g).points,l2=G.layer(copy).points;next+=" "+m.traits.map(k=>G.traits[k].name+' '+l1[k]+' → '+l2[k]+' 层').join("，")+"。";}
    sheet(m.name+' · '+(r?"升阶":"招募"),'<div class="td-character"><figure>'+art(id,true)+'</figure><div><h3>'+u.role+'</h3><p>'+u.why+'</p><div class="td-equation">'+u.formula+'</div><p>'+m.desc+'</p><p class="td-live">'+next+'</p></div></div><div class="td-actions">'+btn("buy",(r?"升到 "+(r+1)+" 阶":"招募棋子")+" · "+m.cost+" 物资",'data-i="'+i+'" '+disabled(g.coins<m.cost||r>=3),"primary")+btn("close","先不买")+'</div>');
  }
  function supply(){
    if(playing||g.phase!=="prep")return;
    sheet("本波招募台",'<p>相同棋子合并升阶。满场时，新成员进入候补。当前有 <b>'+g.coins+'</b> 物资。</p><div class="td-supplycards">'+g.shop.map((id,i)=>shopCard(id,i,false)).join("")+'</div><div class="td-actions">'+btn("roll","刷新 · 1 物资",disabled(g.coins<1))+btn("freeze",g.lock?"解冻牌面":"保留到下波")+btn("expand","扩建一席 · 5 物资",disabled(g.coins<5||g.capacity>=5))+'</div>');
  }
  function selectField(k,label,options,v){
    return '<label>'+label+'<select data-tdsetting="'+k+'">'+options.map(o=>{const [val,name]=Array.isArray(o)?o:[o,o];return '<option value="'+val+'" '+(String(val)===String(v)?"selected":"")+'>'+name+'</option>'}).join("")+'</select></label>';
  }
  function tune(){
    if(playing)return;const e=G.simulate(g),c=e.c,w=e.w;
    if(g.phase!=="prep"){report();return}
    sheet("调谐台",'<p>每次修改都会重新计算同一组来波。下图纵轴是输出与输入的幅度比，接近 0 的位置会被压低。</p><div class="td-inputs">'+
      selectField("fs","采样时钟 fₛ（Hz）",c.rates,c.fs)+selectField("target","主陷波瞄准",[[ "first","第一条干扰"],...(w.fs.length>1?[["second","第二条干扰"]]:[]),["manual","手动频率"]],g.settings.target)+
      (g.settings.target==="manual"?'<label>手动陷波 f₀（Hz）<input type="number" step=".125" min="0" max="'+c.fs/2+'" data-tdsetting="manual" value="'+g.settings.manual+'"></label>':'')+
      selectField("fc","低通截止 / 通带边缘（Hz）",[7,9,11,13,16,20],g.settings.fc)+
      (c.x.pole?selectField("proto","数字低通原型",[["butter","巴特沃斯"],["cheb","切比雪夫 I 型"]],g.settings.proto)+(g.settings.proto==="cheb"?selectField("ripple","通带纹波（dB）",[.25,.5,.75,1,2],g.settings.ripple):""):"")+
      (c.t.sel>=6?selectField("twice","数字滤波串联",[[0,"一级"],[1,"两级"]],Number(g.settings.twice)):"")+
      '</div>'+C.compareChart(e)+forecast(e)+'<small>图线是输入扫过 0 到 fₛ/2 的响应。带外干扰在采样前的衰减按原始模拟频率计算，实际读数列在上方。</small><div class="td-actions">'+btn("coach","手算本波")+btn("close","保留设置，回棋盘","","primary")+'</div>');
  }
  function change(ev){const field=ev.target.dataset.tdsetting;if(!field||g.phase!=="prep")return;
    const raw=ev.target.value;if(!raw)return;
    mutate(()=>{const numeric=["fs","manual","fc","ripple"];if(numeric.includes(field)){let v=Number(raw);if(!Number.isFinite(v))return false;if(field==="manual")v=Math.max(0,Math.min(G.caps(g).fs/2,v));g.settings[field]=v}else if(field==="twice")g.settings.twice=raw==="1";else if(["target","proto"].includes(field))g.settings[field]=raw;g.helpStep=1;g.calibration=null});
    render();tune();
  }
  function coach(free=false){
    const e=lastResult||G.simulate(g),q=C.lesson(g,e,free),tag=g.round+"-"+(free?"new":"live"),mark=g.marks[tag],align=g.phase==="prep"&&!playing&&!free;
    sheet((free?"换数再做":"本波手算")+' · '+q.label,'<p class="td-kicker">'+(free?"独立复核 · 这组数字只用于练习":"岸站教员 · 可开卷")+'</p><h3>'+q.prompt+'</h3><details class="td-hint" '+(free?'':'open')+'><summary>这一步用哪条公式</summary><div class="td-equation">'+q.formula+'</div><p>'+q.example+'</p></details><form id="tdAnswer" class="td-answer"><label>我的结果 <input id="tdAnswerValue" inputmode="text" autocomplete="off" placeholder="小数或分数" aria-label="我的计算结果"></label><b>'+q.unit+'</b><button class="td-btn primary" type="submit">验算'+(align&&g.round===0?"并调准圆环":"")+'</button></form><p id="tdVerdict" role="status">'+(mark?.correct?"本波已算对过，可换数复核。":"")+'</p><details class="td-hint" id="tdSteps"><summary>展开逐步代入</summary><ol>'+q.steps.map(s=>'<li>'+s+'</li>').join("")+'</ol></details><div class="td-actions">'+(free?btn("coach","回到本波"):btn("transfer","换一组数字自己算"))+btn("practice","练一道卷面题",idAttr(q.practice))+btn("book","翻公式册")+'</div>');
    $("#tdAnswer").onsubmit=ev=>{ev.preventDefault();
      const raw=$("#tdAnswerValue").value;let v=ArenaStudy.value(raw);
      if(g.round===0&&/π|pi/i.test(raw))v/=Math.PI;
      const ok=Number.isFinite(v)&&Math.abs(v-q.answer)<=Math.max(1e-7,Math.abs(q.answer)*.003);
      g.marks[tag]={correct:!!(ok||mark?.correct||g.marks[tag]?.correct),attempts:(g.marks[tag]?.attempts||0)+1};
      let msg=ok?"算对了。"+q.steps.at(-1):q.wrong;
      if(ok&&align&&g.phase==="prep"){if(g.round===0){g.settings.target="manual";g.settings.manual=e.ss[1].base;g.helpStep=1;g.calibration=G.signature(g);msg+=" 圆环已按你的答案调准。"}else if(g.round===2){g.settings.target="first";g.calibration=G.signature(g);msg+=" 已用真实频率校准。"}lastMsg=msg;render()}
      store();$("#tdVerdict").className=ok?"right":"retry";$("#tdVerdict").textContent=msg;if(ok)$("#tdSteps").open=true;
    };
  }
  function report(){
    if(!g.history.length||playing)return;const e=lastResult||G.simulate(g),row=g.history.at(-1);
    sheet(e.won?"接收回执 · 三项达标":"接收回执 · 找到需要重调的一步",'<p>本波保留金色 '+e.w.fp+' Hz，压低 '+e.w.fs.join("、")+' Hz。物资 +'+row.pay+'，站况 −'+row.damage+'。</p>'+forecast(e)+C.compareChart(e)+
      '<table class="td-table"><thead><tr><th>验收量</th><th>本波读数</th><th>边界</th></tr></thead><tbody>'+[["信标幅度保留",e.keep,"≥",e.w.keep],["残留均方根",e.spill,"≤",e.w.spill],["读幅绝对误差",e.err,"≤",e.w.err]].map(([a,v,sign,t],i)=>'<tr><td>'+(e.checks[i]?"✓ ":"× ")+a+'</td><td>'+n(v)+'</td><td>'+sign+' '+n(t)+'</td></tr>').join("")+'</tbody></table><p class="td-live">'+(!e.checks[0]?"信标被打弱了。检查主陷波是否瞄到金色频率，或者把低通截止调高。":!e.checks[1]?"信标到了，但干扰或读出噪声仍然太大。看逐级幅度，找出哪条漏过了。":!e.checks[2]?"保留量、残留已合格。延长真实观测或改善定点精度，再看读幅误差。":"信标、残留、读幅同时合格。换组数字，用同一条公式独立算一次。")+'</p>'+
      '<details><summary>逐条看波怎么变化</summary>'+e.ss.map((s,i)=>'<p><b>'+(i?"干扰 ":"信标 ")+s.f+' Hz</b> → 基带 '+n(s.base)+' Hz<br>输入 100%　'+s.trace.map(t=>'→ '+({guard:"模拟低通",fir:"FIR",pole:"IIR",notch:"主陷波",aux:"辅助陷波",cascade:"第二级"}[t.role])+' '+pct(t.after)).join("　")+'</p>').join("")+'</details><div class="td-actions">'+btn("transfer","换数自查")+btn("replay","重看动画")+btn("retry","重布本波",disabled(!checkpoint))+btn(g.phase==="done"?"summary":"next",g.phase==="done"?"整局记录":g.round===5||g.hp===0?"交接结算":"下一波","","primary")+'</div>');
  }
  function guide(){
    sheet("第一局怎么玩",'<ol class="td-guide"><li><b>先看颜色</b><p>金色是要交给灯塔的信标，紫色、青色是干扰。第一波只管 8 Hz 和 20 Hz。</p></li><li><b>点圆环的目标</b><p>钟摆员决定采多快，分光员决定一格多少 Hz，消谐员消掉瞄准的频率。先拨到 8，再拨到 20，看底部两个百分数互换。</p></li><li><b>开战，看结果</b><p>点「启动接收」。波头显示剩余幅度，消到零会碎开。灯塔按保留量、干扰和读数结算。</p></li><li><b>第二波开始配队</b><p>点招募牌看购买前后的数值。相同棋子升阶，在场同类相邻会多一层联动。点「已购棋子」可换位、上下场。</p></li></ol><div class="td-actions">'+btn("close","回去试拨","","primary")+btn("coach","用第一条公式试算")+'</div>');
    const film=document.createElement("details");film.className="td-hint";film.innerHTML='<summary>看 14 秒实机示范 · 六层选频</summary><video controls muted playsinline preload="none" aria-label="六层联动同时消除两条干扰，金色信标抵达灯塔" style="display:block;width:100%;border-radius:6px"></video><p>第 2 波把 20 Hz 和 28 Hz 两条干扰分别对准陷波，留意金色 8 Hz 走到了哪里。</p>';
    film.addEventListener("toggle",()=>{const v=film.querySelector("video");if(film.open&&!v.hasAttribute("src"))v.src=asset("tide-combat.mp4");if(!film.open)v.pause()});
    dlg.querySelector(".td-sheetbody").append(film);
  }
  function summary(){
    sheet("六波值守记录",'<p>已完成 '+g.history.length+' 波，其中 '+g.history.filter(v=>v.won).length+' 波达标。有 '+Object.entries(g.marks).filter(([k,m])=>k.endsWith("-new")&&m.correct).length+' 波通过了换数自查。</p><ol>'+g.history.map(h=>'<li>第 '+(h.round+1)+' 波　'+(h.won?"达标":"未达标")+'　信标保留 '+pct(h.keep)+'，残留 '+n(h.spill)+'</li>').join("")+'</ol><div class="td-actions">'+btn("retry","重布最后一波",disabled(!checkpoint))+btn("exam","换数卷面练习")+btn("again","再开一班","","primary")+'</div>');
  }
  function battle(replay=false){
    if(playing)return;let e;
    if(replay){if(!g.history.length||!checkpoint)return;e=G.simulate(checkpoint)}
    else{if(g.phase!=="prep")return;checkpoint=JSON.parse(JSON.stringify(g));e=G.resolve(g);if(!e)return;store()}
    close();playing=true;paused=false;rate=1;lastResult=e;heard.clear();audioOn();sound("ready");render();const cap=$("#tdNarr"),bar=$("#tdTime");
    world.play(e,(p,msg,impacts)=>{bar.value=p;if(cap.textContent!==msg)cap.textContent=msg;for(const v of impacts||[])if(!heard.has(v.id)){heard.add(v.id);sound(v.kind)}},endBattle);
  }
  function endBattle(){if(!playing||!live)return;playing=false;paused=false;lastResult=null;render();report()}
  function next(){if(playing||g.phase!=="report")return;close();const held=g.lock;G.advance(g);if(g.phase==="prep"){checkpoint=null;prep3=true;g.helpStep=1;g.settings.target="first";
      if(g.round===1&&!held)g.shop=["notch","guard","lens"].filter(k=>(g.owned[k]||0)<3);
      if(!g.shop.length)G.offer(g);G.config(g);lastMsg="选择招募，或用当前阵容启动接收。"}
    store();render();if(g.phase==="done")summary()}
  function act(ev){const b=ev.target.closest?.("[data-td]");if(!b||b.disabled||!live)return;const op=b.dataset.td,id=b.dataset.id,i=Number(b.dataset.i);
    if(op==="close"){close();return}
    if(op==="guide"){guide();return}if(op==="trait"){trait(id);return}if(op==="piece"){piece(id);return}
    if(op==="supply"){supply();return}if(op==="offer"){offer(i);return}
    if(op==="tune"){tune();return}if(op==="coach"||op==="transfer"){coach(op==="transfer");return}
    if(op==="report"){report();return}if(op==="summary"){summary();return}if(op==="start"||op==="replay"){battle(op==="replay");return}
    if(op==="next"){next();return}if(op==="skip"){endBattle();return}
    if(op==="pause"){paused=!paused;world?.pause(paused);b.textContent=paused?"继续":"暂停";return}
    if(op==="speed"){rate=rate===1?2:1;world?.speed(rate);b.textContent=rate+"×";return}
    if(op==="camera"){paintCamera=world?.switchView()??true;b.textContent=paintCamera?"切换自由视角":"返回原画视角";return}
    if(op==="3d"){prep3=true;store();render();return}
    if(op==="book"||op==="unitbook"){close();ArenaRef.open(op==="unitbook"?{lesson:M[id].lesson}:{});return}
    if(op==="practice"||op==="exam"){close();if(op==="practice")ArenaStudy.practice(id);else ArenaStudy.startExam();return}
    if(op==="more"){sheet("频站手册",'<div class="td-actions">'+btn("guide","玩法与目标")+btn("gallery","九名棋子")+btn("summary","整局记录")+btn("sound",enabledSound?"音效 · 已开启":"音效 · 已关闭")+btn("ask","记录或查询疑问")+'<a href="#map">课程知识地图</a><a href="#arena?view=study">卷面检修台</a><a href="#arena?view=art">概念原画</a>'+btn("original","原画整备台",disabled(g.phase!=="prep"||g.line.join()!=="clock,prism,notch"))+btn("again","重新开局")+'</div>');return}
    if(op==="sound"){enabledSound=!enabledSound;disk.set("coast-sound",enabledSound);audioOn();sound("ready");b.textContent=enabledSound?"音效 · 已开启":"音效 · 已关闭";return}
    if(op==="gallery"){sheet("九名棋子的工作",'<div class="td-gallery">'+Object.keys(M).map(k=>btn("piece",art(k)+'<b>'+M[k].name+'</b><small>'+C.pieces[k][0]+'</small>',idAttr(k))).join("")+'</div>');return}
    if(op==="ask"){close();window.askHere();return}
    if(op==="original"){close();prep3=false;store();render();return}
    if(op==="again"){sheet("换一班潮况",'<p>新班从第一波开始。课程检修台的练习记录会保存在此浏览器。</p><div class="td-actions">'+btn("confirmnew","开始新班","","primary")+btn("close","留在本班")+'</div>');return}
    if(op==="confirmnew"){close();playing=false;g=fresh();checkpoint=null;selected="clock";prep3=false;lastResult=null;lastMsg="";store();render();return}
    if(op==="retry"&&checkpoint&&!playing){close();g=JSON.parse(JSON.stringify(checkpoint));g.phase="prep";checkpoint=null;prep3=true;lastMsg="已回到这波开战前的物资与阵容。";store();render();return}
    if(playing||g.phase!=="prep")return;
    lastMsg="";
    if(op==="dial"){const f=Number(b.dataset.f);mutate(()=>{g.settings.target="manual";g.settings.manual=f;g.helpStep=f===G.wave(g).fp?0:1});lastMsg=f===G.wave(g).fp?"你对准了金色信标。看信标的保留量，再试另一档。":"圆环对准干扰。可以启动接收，或先用公式算出这个角度。";store();render();return}
    if(op==="buy"){const who=g.shop[i];if(!mutate(()=>G.buy(g,i)))return;audioOn();sound("buy");lastMsg=lastMsg||M[who].name+'已'+(g.line.includes(who)?"加入在场阵容。":"加入候补。");close();render();return}
    if(op==="shift"||op==="deploy"||op==="reserve"){
      if(!mutate(()=>op==="shift"?G.reorder(g,id,Number(b.dataset.d)):op==="deploy"?G.deploy(g,id,b.dataset.replace):g.line.length>1&&g.line.includes(id)?!!g.line.splice(g.line.indexOf(id),1):false))return;
      close();prep3=true;store();render();return}
    if(op==="roll"||op==="freeze"||op==="expand"){
      mutate(()=>{if(op==="roll"){if(g.coins<1)return false;g.coins--;G.offer(g)}if(op==="freeze")g.lock=!g.lock;if(op==="expand"){if(g.capacity>=5||g.coins<5)return false;g.coins-=5;g.capacity++}});render();supply();}
  }
  function open(params){leave();read();live=true;document.body.classList.add("tide-mode");lastMsg="";render();const id=params?.get("unit");if(M[id])piece(id);else if(params?.get("book"))ArenaRef.open({query:params.get("book")});else if(params?.get("topic")&&ArenaBank[params.get("topic")])ArenaStudy.practice(params.get("topic"))}
  function leave(){live=false;playing=false;lastResult=null;world?.dispose();world=null;if(main.onclick===act)main.onclick=null;close();document.body.classList.remove("tide-mode")}
  function snapshot(){if(!live)return window.Arena.snapshot();const w=G.wave(g);return{title:"潮线频站 · "+w.name,text:"第 "+(g.round+1)+" 波，信标 "+w.fp+" Hz，干扰 "+w.fs.join("/")+" Hz，采样率 "+G.caps(g).fs+" Hz，阵容 "+g.line.map(k=>M[k].name).join("、")+"。当前棋子 "+M[selected].name+"。",url:location.hash||"#arena",anchor:""}}
  return {open,leave,snapshot,active:()=>live,state:()=>live?{phase:g.phase,round:g.round,playing,renderer:world?.state(),line:g.line.slice(),layers:G.layer(g).points}:null};
})();
