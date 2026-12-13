"use strict";
window.ArenaStudy=(()=>{
  const bank=window.ArenaBank,G=window.SignalGame,key="arena-workbook-v2";
  const db=disk.get(key,{drafts:{},exam:null,marks:{}});let dlg=null,current=null,closeFocus=null,onBonus=null,lobbyFilter="all",paperEdit=false;
  const E=escapeText,bankKeys=Object.keys(bank),numfmt=v=>String(+Number(v).toFixed(5)).replace(/^-/, "−");
  function value(raw){
    let text=String(raw??"").trim().replace(/[−–﹣]/g,"-").replace(/[×·]/g,"*").replace(/[÷]/g,"/").replace(/π/g,"pi").replace(/√/g,"sqrt").replace(/[（）]/g,c=>c==="（"?"(":")").replace(/\s+/g,"").toLowerCase();
    if(!text||text.length>100)return NaN;
    const ts=text.match(/sqrt|pi|(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?|[+*/()^\-]/g)||[];if(ts.join("")!==text)return NaN;let j=0;
    const stop=()=>{throw Error()};
    function atom(){const t=ts[j++];if(t==="("){const n=add();if(ts[j++]!==")")stop();return n}if(t==="sqrt")return Math.sqrt(atom());if(t==="pi")return Math.PI;if(t&&/^[.\d]/.test(t))return Number(t);stop()}
    function power(){const a=atom();if(ts[j]==="^"){j++;return a**unary()}return a}
    function unary(){if(ts[j]==="+"){j++;return unary()}if(ts[j]==="-"){j++;return -unary()}return power()}
    function multiply(){let v=unary();while(j<ts.length){const t=ts[j];if(t==="*"||t==="/"){j++;const u=unary();v=t==="*"?v*u:v/u}else if(t==="pi"||t==="sqrt"||t==="("){v*=unary()}else break}return v}
    function add(){let v=multiply();while(ts[j]==="+"||ts[j]==="-"){const t=ts[j++],u=multiply();v=t==="+"?v+u:v-u}return v}
    try{const n=add();return j===ts.length&&Number.isFinite(n)?n:NaN}catch{return NaN}
  }
  function grade(f,raw){if(typeof raw!=="string"||!raw.trim())return false;if(f.kind==="choice")return raw===f.answer;
    const near=(v,a)=>Number.isFinite(v)&&Math.abs(v-a)<=(f.tol??.005)+1e-10*Math.abs(a);
    if(f.kind==="number")return near(value(raw),f.answer);
    let s=raw.trim().replace(/，|、|；|;/g,",");if((s.startsWith("[")&&s.endsWith("]"))||(s.startsWith("【")&&s.endsWith("】"))||(s.startsWith("(")&&s.endsWith(")")&&s.includes(",")))s=s.slice(1,-1);
    const vals=(s.includes(",")?s.split(","):s.split(/\s+/)).map(value);return vals.length===f.answer.length&&vals.every((v,i)=>near(v,f.answer[i]));
  }
  const answerText=f=>Array.isArray(f.answer)?"["+f.answer.map(numfmt).join(", ")+"]":typeof f.answer==="number"?numfmt(f.answer):f.answer;
  function save(){if(!disk.set(key,db))notice("浏览器空间不足。当前作答仍保留在本页。")}
  function entry(id,seed,transfer){return {id,seed,transfer,text:[],work:"",ink:[],review:false,usedHint:false,peek:false,rubric:[],submits:0,last:[]}}
  const question=e=>bank[e.id].make(G.random(e.seed),e.transfer);
  function getMark(e,r,mode){const id=mode+":"+e.id+":"+e.seed;db.marks[id]={id:e.id,mode,correct:r.every(Boolean),hits:r.filter(Boolean).length,total:r.length,help:e.usedHint||e.peek,paper:!!question(e).paper,paperOK:e.rubric.filter(Boolean).length,time:Date.now()}}
  function practice(id,opts={}){if(!bank[id])return;const k=opts.contract?opts.contract+":"+id:"practice:"+id,old=db.drafts[k];let e=old;
    if(!e||opts.again){const before=e&&JSON.stringify(question(e).fields.map(f=>f.answer));let seed=opts.seed??G.freshSeed();for(let i=0;i<12;i++,seed=(seed+6143)>>>0){e=entry(id,seed,!!opts.again||!!opts.transfer);if(!before||JSON.stringify(question(e).fields.map(f=>f.answer))!==before)break}db.drafts[k]=e;save()}
    current={mode:"practice",slot:k,entry:e,contract:opts.contract,again:!!opts.again};open();
  }
  function startExam(replace=false){if(!db.exam||replace){const seed=G.freshSeed(),r=G.random(seed);
      const groups=[["ltiShift","feedbackRounding","roundNoise"],["rocPoles","rocContour"],["dftProof","dftConjugate"],["fftFour","fftEight"],["butterDesign"],["foldPhase"],["whiteFeedback"]];
      db.exam={seed,pos:0,graded:false,items:groups.map(a=>entry(r.pick(a.filter(k=>bank[k])),r.int(1,0x7fffffff),true))};save()}
    current={mode:"exam",entry:db.exam.items[db.exam.pos]};open();
  }
  function ensure(){if(dlg)return;dlg=document.createElement("dialog");dlg.className="ar-modal ar-study-modal";dlg.id="arStudy";dlg.setAttribute("aria-labelledby","arTaskTitle");document.body.append(dlg);
    dlg.addEventListener("close",()=>{closeFocus?.focus?.({preventScroll:true});current=null;if(page==="arena")window.Arena?.refresh()});
    dlg.addEventListener("input",ev=>{if(!current)return;const f=ev.target;if(f.hasAttribute("data-field")){current.entry.text[Number(f.dataset.field)]=f.value;const feedback=f.parentElement.querySelector(".ar-field-result");if(feedback)feedback.remove();current.entry.last=[];save()}if(f.id==="arScratch"){current.entry.work=f.value;save()}});
    dlg.addEventListener("click",ev=>{const a=ev.target.closest("[data-task]");if(!a||!current)return;const e=current.entry,q=question(e),exam=current.mode==="exam";switch(a.dataset.task){
      case "close":dlg.close();break;
      case "book":{e.usedHint=true;save();ArenaRef.open({lesson:bank[e.id].lesson});break}
      case "hint":{e.usedHint=true;save();const p=a.parentElement.querySelector(".ar-hint");p.hidden=!p.hidden;a.setAttribute("aria-expanded",String(!p.hidden));break}
      case "check":{const result=q.fields.map((f,i)=>grade(f,e.text[i]));e.submits++;e.last=result;getMark(e,result,"practice");if(result.every(Boolean)){e.review=true;if(current.contract&&!e.peek)onBonus?.(current.contract)}save();render();break}
      case "solve":e.peek=true;e.usedHint=true;e.review=true;getMark(e,q.fields.map((f,i)=>grade(f,e.text[i])),"practice");save();render();break;
      case "again":practice(e.id,{again:true,contract:current.contract});break;
      case "examNav":db.exam.pos=Number(a.dataset.i);current.entry=db.exam.items[db.exam.pos];save();render();break;
      case "examSubmit":{const incomplete=db.exam.items.some(v=>question(v).fields.some((_,i)=>!String(v.text[i]||"").trim()));if(incomplete&&!a.dataset.sure){a.dataset.sure="1";a.textContent="有空项，仍然交卷";break}db.exam.graded=true;for(const v of db.exam.items){v.last=question(v).fields.map((f,i)=>grade(f,v.text[i]));getMark(v,v.last,"exam")}save();render();break}
      case "newExam":startExam(true);break;
      case "rubric":{const n=Number(a.dataset.i);e.rubric[n]=a.checked;getMark(e,q.fields.map((f,i)=>grade(f,e.text[i])),exam?"exam":"practice");save();break}
      case "inkUndo":e.ink.pop();save();drawPad(e,exam&&db.exam.graded);break;
    }});
  }
  function open(){ensure();closeFocus=document.activeElement;render();if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
  function render(){const e=current.entry,t=bank[e.id],q=question(e),exam=current.mode==="exam",graded=exam&&db.exam.graded,show=graded||(!exam&&e.review),result=graded?e.last:e.last||[];
    const left=exam?'<nav class="ar-exam-nav" aria-label="七道自测题">'+db.exam.items.map((v,i)=>'<button data-task="examNav" data-i="'+i+'" aria-pressed="'+(db.exam.pos===i)+'">'+(i+1)+(graded?(v.last.every(Boolean)?" ✓":" · "+v.last.filter(Boolean).length+"/"+v.last.length):v.text.some(Boolean)?" · 已写":"")+'</button>').join("")+'</nav>':'';
    const fields=q.fields.map((f,i)=>{const raw=e.text[i]||"",h='<label class="ar-field"><span>'+(i+1)+'. '+E(f.label)+'</span>';
      const input=f.kind==="choice"?'<select aria-label="'+E(f.label)+'" data-field="'+i+'" '+(graded?'disabled':'')+'><option value="">选择结论</option>'+f.options.map(v=>'<option value="'+E(v)+'" '+(raw===v?'selected':'')+'>'+E(v)+'</option>').join("")+'</select>':'<input type="text" data-field="'+i+'" aria-label="'+E(f.label)+'" value="'+E(raw)+'" maxlength="800" autocomplete="off" autocapitalize="off" spellcheck="false" '+(graded?'readonly':'')+' placeholder="'+(f.kind==="vector"?"按题目顺序，以逗号分隔":"数字、分数或含 π 的算式")+'">';
      const check=result.length?'<small class="ar-field-result '+(result[i]?'good':'bad')+'">'+(result[i]?'✓ 这一步对了':'重新核对这一项')+'</small>':'';
      const hint=exam?'':'<div class="ar-hint-box"><button class="ar-text" aria-expanded="false" data-task="hint">看这一项的提示</button><p class="ar-hint" hidden>'+E(f.hint||"回到题中给的定义，先写出代入式。")+'</p></div>';
      return '<div>'+h+input+check+'</label>'+hint+'</div>';
    }).join("");
    const paper=q.paper?'<section class="ar-paper"><h3>纸面推导或结构图</h3><p>'+q.paper.task+'</p><textarea '+(graded?'readonly':'')+' id="arScratch" maxlength="3500" placeholder="写推导，或在下方用笔画图">'+E(e.work)+'</textarea><figure><svg id="arInk" tabindex="0" role="img" aria-label="可以用手写笔画线的草稿纸" viewBox="0 0 600 190" preserveAspectRatio="none"></svg></figure>'+(!graded?'<button class="ar-btn mini" data-task="inkUndo">撤销上一笔</button>':'')+(show?'<div class="ar-rubric"><strong>对照评分点，自评纸面部分</strong>'+q.paper.rubric.map((r,i)=>'<label><input type="checkbox" data-task="rubric" data-i="'+i+'" '+(e.rubric[i]?'checked':'')+'> '+r+'</label>').join("")+'</div>':'')+'</section>':'';
    let summary="";if(graded){const hits=db.exam.items.reduce((s,v)=>s+v.last.filter(Boolean).length,0),total=db.exam.items.reduce((s,v)=>s+v.last.length,0);summary='<div class="ar-callout good">本卷填空与判断答对 <b>'+hits+' / '+total+'</b> 项。切换题号可看推导；证明与画图在各题的评分点中单独自评。</div>'}
    dlg.innerHTML='<div class="ar-dialog-head"><div><small>'+(exam?'闭卷试做 · 第 '+(db.exam.pos+1)+' / 7 题':current.contract?'本班技术委托 · 开卷':'自由检修 · 开卷')+'</small><h2 id="arTaskTitle">'+E(t.title)+'</h2></div><button class="ar-btn" data-task="close">存下并返回</button></div><div class="ar-dialog-main">'+left+summary+'<p class="ar-source">'+E(t.source)+'</p><div class="ar-statement">'+q.statement+'</div>'+(!exam?'<button class="ar-btn mini" data-task="book">翻这组公式</button>':'')+'<div class="ar-fields">'+fields+'</div><p class="ar-input-note">可写 3/8、sqrt(2)、π/4。数列可写成 [1, 2, 3]，小数建议保留四至五位。</p>'+paper+'<div class="ar-actions">'+(exam?(db.exam.pos<6?'<button class="ar-btn" data-task="examNav" data-i="'+(db.exam.pos+1)+'">下一题</button>':'')+(graded?'<button class="ar-btn" data-task="newExam">再出一份新卷</button>':'<button class="ar-btn primary" data-task="examSubmit">交卷并核对</button>'):'<button class="ar-btn primary" data-task="check">核对各步</button><button class="ar-btn" data-task="solve">展开完整推导</button>')+'</div>'+
      (show?'<div class="ar-solution"><h3>计算过程</h3><ol>'+q.solution.map(s=>'<li>'+s+'</li>').join("")+'</ol><div class="ar-answers">'+q.fields.map(f=>'<div><b>'+E(f.label)+'</b>　'+E(answerText(f))+'</div>').join("")+'</div>'+(!exam?'<button data-task="again" class="ar-btn">换一组数独立再算</button>':'')+'</div>':'')+'</div>';
    if(q.paper)drawPad(e,graded);
  }
  function drawPad(e,readonly){const svg=document.getElementById("arInk");if(!svg)return;
    const path=a=>a.map(([x,y],i)=>(i?"L":"M")+x+" "+y).join(" ");const draw=()=>{svg.innerHTML=e.ink.map(a=>'<path d="'+path(a)+'" fill="none" stroke="#275a64" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>').join("")};draw();if(readonly)return;
    let pointer=null;function point(ev){const b=svg.getBoundingClientRect();return[Math.round(Math.max(0,Math.min(600,600*(ev.clientX-b.left)/b.width))),Math.round(Math.max(0,Math.min(190,190*(ev.clientY-b.top)/b.height)))]}
    svg.onpointerdown=ev=>{if(pointer!==null||e.ink.length>=120)return;pointer=ev.pointerId;svg.setPointerCapture(pointer);const a=point(ev);e.ink.push([a,[a[0]+.1,a[1]]]);draw()};
    svg.onpointermove=ev=>{if(ev.pointerId!==pointer)return;const pts=e.ink[e.ink.length-1];if(pts.length<400)pts.push(point(ev));draw()};
    svg.onpointerup=svg.onpointercancel=ev=>{if(ev.pointerId===pointer){pointer=null;save()}};
  }
  function lobby(){
    const ids=bankKeys.filter(id=>lobbyFilter==="all"||bank[id].lesson===lobbyFilter);
    const options=Object.keys(ATLAS.nodes).map(id=>'<option value="'+id+'" '+(lobbyFilter===id?'selected':'')+'>'+E(ATLAS.nodes[id][0])+'</option>').join("");
    let list=ids.map(id=>{const d=bank[id],records=Object.values(db.marks).filter(v=>v.id===id),exam=records.filter(v=>v.mode==="exam"),open=records.filter(v=>v.mode==="practice");return '<button class="ar-problem-card" data-practice="'+id+'"><small>'+E(ATLAS.nodes[d.lesson][1])+' · '+E(ATLAS.nodes[d.lesson][0])+'</small><strong>'+E(d.title)+'</strong><span>'+E(d.source)+'</span>'+(records.length?'<em>开卷 '+open.filter(v=>v.correct).length+' 次全对 · 闭卷 '+exam.filter(v=>v.correct).length+' 次全对</em>':'')+'</button>'}).join("");
    return '<div class="ar-study-home"><div class="ar-section-head"><div><small>检修台</small><h2>从阵容回到考卷</h2><p>平时每题都能翻公式。闭卷七题会换数并收起提示，提交后核对中间量，再按评分点检查证明与结构图。</p></div><button class="ar-btn primary" id="beginExam">'+(db.exam?(db.exam.graded?'看上次闭卷与解析':'继续上次闭卷'):'独立试做七题')+'</button></div><label class="ar-filter">选知识点 <select id="arTopic"><option value="all">所有知识点</option>'+options+'</select></label><div class="ar-problem-list">'+list+'</div></div>';
  }
  function bind(){document.getElementById("arTopic").onchange=e=>{lobbyFilter=e.target.value;window.Arena.refresh()};document.getElementById("beginExam").onclick=()=>startExam();document.querySelectorAll("[data-practice]").forEach(b=>b.onclick=()=>practice(b.dataset.practice))}
  return {practice,lobby,bind,grade,value,startExam,stats:()=>Object.values(db.marks),setBonus:f=>{onBonus=f},close:()=>{if(dlg?.open)dlg.close()},active:()=>!!dlg?.open};
})();
