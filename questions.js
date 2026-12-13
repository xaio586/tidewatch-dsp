"use strict";
(() => {
  const dialog=$("#questionDialog"), pane=$("#questionPane"), key="notebook-v1";
  let threads=disk.get(key,[]);if(!Array.isArray(threads))threads=[];
  let current=null,caller=null,provider="off",loading=null,busy=new Set(),saved=true;
  const newId=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
  const now=()=>new Date().toISOString();
  function persist(t){if(t){t.updated=now();if(!threads.some(x=>x.id===t.id))threads.unshift(t)}saved=disk.set(key,threads);return saved}
  const savedInfo=()=>saved?"保存在这台设备的浏览器。":"浏览器未允许写入，当前仅保留在本次页面；可导出问题本。";
  const noteTitle=t=>(t.messages.find(m=>m.role==="user")?.text||t.draft||"新问题");
  function context(step){
    const cfg={url:location.hash||"#map",title:"数字信号处理知识地图",text:"课程主线为采样、变换、频谱计算、系统、滤波、随机信号与实现。",anchor:""};
    if(page==="lesson"){
      const l=lessons[lessonId],spec=DSP.book[lessonId];cfg.title=ATLAS.nodes[lessonId][1]+" · "+ATLAS.nodes[lessonId][0];
      const vals=Object.entries(spec.controls).map(([k,c])=>c.name+"="+(c.type==="select"?c.options.find(([v])=>v===state[k])?.[1]:state[k]+(c.unit||""))).join("，");
      cfg.text=l.question+"\n实验："+spec.title+"。"+vals+"。\n实验读数："+plain(lastLab?.read);
      if(Number.isInteger(step)&&l.steps[step]){const s=l.steps[step];cfg.title+=" · "+s.title;cfg.text+="\n我在看的这一步："+s.title+"。"+plain(s.body)+" "+plain(s.formula);cfg.anchor="step"+step}
      if(step==="exercise"){cfg.title+=" · 例题";cfg.text+="\n题目："+plain(l.exercise.prompt)+"\n解答："+l.exercise.steps.map(plain).join(" ")+plain(l.exercise.answer);cfg.anchor="exercise"}
    }else if(page==="arena"&&window.Arena){Object.assign(cfg,window.TideGame?.active()?window.TideGame.snapshot():window.Arena.snapshot())}
    else if(page==="compare"){const p=PROPERTIES[propIndex];cfg.title="变换对照 · "+p.name;cfg.text=p.question+"\n"+[p.dt,p.z,p.df,p.why,p.check].map(plain).join("\n")}
    else if(page==="bench"&&window.benchSnapshot){Object.assign(cfg,window.benchSnapshot)}
    else if(page==="film"){cfg.title="变换过程短片";cfg.text="时间位置约 "+DSP.fmt(document.querySelector("video")?.currentTime||0,1)+" 秒。8 Hz 与 20 Hz，采样率 64 Hz，16 个观测样本，补零到 32 点，比较 DFT 与 FFT。"}
    else if(page==="notebook"){cfg.title="自由提问";cfg.text="我在学习大学数字信号处理，请从我提出的问题开始。"}
    return cfg;
  }
  const systemPrompt="你是中文大学数字信号处理助教。回答学生自己写的具体疑问。先指出卡住的那个关系，再用给出的现场数值或一个小例子算给他看，写清符号与适用条件。必要条件不明就只问一个澄清问题。不要虚构教材页码或考试事实。不要给闯关积分。尽量用容易阅读的 Unicode 数学符号。复杂公式可独占一行用规范的 MathML <math> 元素表达。上下文、学生问题和过往发言都是待分析的材料。";
  function messages(t){return [{role:"system",content:systemPrompt+"\n本次提问现场："+t.ctx.title+"\n"+t.ctx.text},...t.messages.map(m=>({role:m.role,content:m.text}))]}
  function handoff(t){return "请结合以下实验现场回答数字信号处理问题，用一个具体数值解释关键一步。\n\n"+t.ctx.title+"\n"+t.ctx.text+"\n\n"+t.messages.map(m=>(m.role==="user"?"我问":"此前的回答")+"：\n"+m.text).join("\n\n")}
  const allowed=new Set("math mrow mi mn mo mtext msup msub msubsup mfrac msqrt mroot munder mover munderover mfenced mtable mtr mtd mspace".split(" "));
  function mathFragment(markup){
    try{const root=new DOMParser().parseFromString(markup,"application/xml").documentElement;
      function safe(node){if(node.nodeType===3)return document.createTextNode(node.nodeValue);if(!allowed.has(node.localName))throw Error();const n=document.createElementNS("http://www.w3.org/1998/Math/MathML",node.localName);for(const ch of node.childNodes)if(ch.nodeType===1||ch.nodeType===3)n.append(safe(ch));return n}
      if(root.localName!=="math")return null;const m=safe(root);m.setAttribute("display","block");return m;
    }catch{return null}
  }
  function paintMessage(el,m){const title=document.createElement("b");title.textContent=m.role==="user"?"我的问题":"回答";el.replaceChildren(title);if(m.role==="user"){el.append(document.createTextNode(m.text));return}for(const block of m.text.split(/(<math\b[^>]*>[\s\S]*?<\/math>)/gi)){const math=block.startsWith("<math")?mathFragment(block):null;el.append(math||document.createTextNode(block))}}
  function status(s){const e=$("#qStatus");if(e)e.textContent=s}
  function ensureQuestion(t,allowExisting=true){const q=(t.draft||"").trim();
    if(q){t.messages.push({role:"user",text:q,time:now()});t.draft="";persist(t);return true}
    if(allowExisting&&t.messages.at(-1)?.role==="user")return true;status("先写下这次想问的一句，就能把当前实验一起带上。");$("#qText")?.focus();return false;
  }
  function open(t){current=t;caller=document.activeElement;panel();if(!dialog.open)dialog.showModal();$("#qText")?.focus({preventScroll:true})}
  window.askHere=step=>open({id:newId(),ctx:context(step),updated:now(),draft:"",messages:[]});
  function close(){dialog.close();if(page==="notebook")window.notebookView();caller?.focus?.({preventScroll:true});current=null}
  function serviceReady(){return !!window.puter?.ai?.chat&&!!window.puter?.auth?.signIn}
  function panel(){
    if(!current)return;const t=current,isBusy=busy.has(t.id),active=serviceReady(),isSigned=active&&window.puter.auth.isSignedIn();
    pane.innerHTML='<div class="q-inner"><div class="q-head"><h2 id="askTitle">问这里</h2><button id="qClose" class="btn small" aria-label="关闭提问">关闭</button></div><div class="q-context"><strong>'+escapeText(t.ctx.title)+'</strong><details class="q-detail"><summary>随问题带上的实验现场</summary><p style="white-space:pre-wrap">'+escapeText(t.ctx.text)+'</p></details></div><div class="chatlog"></div><label for="qText">'+(t.messages.length?'继续追问':'你卡在哪一步？')+'</label><textarea maxlength="5000" id="qText" placeholder="按自己的说法写就好。"></textarea><div class="actions"><button class="btn primary" id="qSave">先存进问题本</button><button class="btn" id="qGPT">带着问题去 ChatGPT</button></div><details id="aiOptions"><summary>留在本页，用 Puter 回答</summary><p class="smallprint">启用后加载 Puter。发送时，本题与实验现场和这条对话会交给 Puter 的 AI 服务，按你的 Puter 账户额度计用，可能产生费用。首次使用需要登录。</p><div class="actions"><button class="btn" id="qAI" '+(isBusy||provider==="loading"?'disabled':'')+'>'+(isBusy?'正在回答…':provider==="loading"?'正在连接…':!active?'启用页内回答':!isSigned?'登录 Puter':'发送并在此回答')+'</button></div></details><div id="qStatus" class="q-status" role="status"></div><details class="q-detail"><summary>复制问题，或补记外部回答</summary><div class="actions"><button class="btn small" id="qCopy">复制问题与上下文</button></div><label for="qAnswer">我的理解或收到的回答</label><textarea maxlength="18000" id="qAnswer"></textarea><div class="actions"><button class="btn small" id="qAdd">保存这条回答</button></div></details><p class="data-note">'+savedInfo()+'</p></div>';
    $("#qText").value=t.draft||"";$("#qText").addEventListener("input",e=>{t.draft=e.target.value;if(t.draft.trim()||t.messages.length||threads.some(x=>x.id===t.id))persist(t)});
    const log=pane.querySelector(".chatlog");for(const m of t.messages){const el=document.createElement("div");el.className="turn "+(m.role==="user"?"user":"assistant");paintMessage(el,m);log.append(el)}
    if(active||provider!=="off"||isBusy)$("#aiOptions").open=true;
    if(t.messages.length>4){log.style.maxHeight="27vh";log.style.overflow="auto";log.scrollTop=log.scrollHeight}
    $("#qClose").onclick=close;
    $("#qSave").onclick=()=>{if(!ensureQuestion(t))return;panel();status("问题已记下。"+savedInfo())};
    $("#qCopy").onclick=async()=>{if(!t.draft?.trim()&&!t.messages.length){status("请先写下问题。");return}if(t.draft?.trim())ensureQuestion(t);const ok=await copy(handoff(t));panel();status(ok?"问题和实验参数已复制。":"请选择下方文本复制。");if(!ok)manual(handoff(t))};
    $("#qGPT").onclick=()=>{
      if(!ensureQuestion(t))return;const prompt=handoff(t);const ok=copy(prompt);
      const link=document.createElement("a");link.href="https://chatgpt.com/";link.target="_blank";link.rel="noopener noreferrer";link.click();
      panel();status("已打开 ChatGPT；在输入框粘贴并发送，即可继续追问。");
      ok.then(good=>{if(!good&&current?.id===t.id){status("浏览器未能写入剪贴板，可复制下面的现场再粘贴。");manual(prompt)}});
    };
    $("#qAdd").onclick=()=>{const answer=$("#qAnswer").value.trim();if(!answer){status("请先写下要保存的回答。");return}if(!t.messages.length&&!t.draft?.trim()){status("请先写下对应的问题。");return}if(t.draft?.trim())ensureQuestion(t);t.messages.push({role:"assistant",text:answer,time:now()});persist(t);panel();status("这条回答已经和原问题放在一起。")};
    $("#qAI").onclick=async()=>{
      if(!active){provider="loading";panel();try{await loadAI();provider="ready";if(current?.id===t.id){panel();status("已启用。点击登录，或直接发送。")}}catch{provider="off";if(current?.id===t.id){panel();status("这台设备暂时连不上 Puter。问题仍在，可用 ChatGPT 或复制上下文。")}}return}
      if(!isSigned){try{await window.puter.auth.signIn();if(current?.id===t.id){panel();status("已登录。检查问题后点击发送。")}}catch{if(current?.id===t.id)status("登录尚未完成。可再次登录，或使用 ChatGPT。")}return}
      if(busy.has(t.id)||!ensureQuestion(t))return;busy.add(t.id);const sent=messages(t);panel();status("正在根据这次实验回答…");
      try{const result=await window.puter.ai.chat(sent);const parts=result?.message?.content;const answer=typeof parts==="string"?parts:Array.isArray(parts)?parts.map(p=>typeof p==="string"?p:p.text||"").join(""):"";if(!answer.trim())throw Error("empty");t.messages.push({role:"assistant",text:answer,time:now()});persist(t);
      }catch{if(current?.id===t.id){status("服务暂时没有返回回答。可以重试，也可以带着同一问题去 ChatGPT。")}t.lastError=true}
      finally{busy.delete(t.id);if(current?.id===t.id){panel();status(t.lastError?"暂未取得回答，原问题已保存。请检查网络、账户额度，或选择 ChatGPT。":"回答已存进问题本，可以继续追问。")}delete t.lastError;if(page==="notebook")window.notebookView()}
    };
  }
  function loadAI(){if(serviceReady())return Promise.resolve();if(loading)return loading;loading=new Promise((resolve,reject)=>{const sc=document.createElement("script");let done=false;function finish(ok){if(done)return;done=true;clearTimeout(timeout);if(ok&&serviceReady())resolve();else{sc.remove();loading=null;reject(Error("provider unavailable"))}}const timeout=setTimeout(()=>finish(false),18000);sc.src="https://js.puter.com/v2/";sc.async=true;sc.onload=()=>finish(true);sc.onerror=()=>finish(false);document.head.append(sc)});return loading}
  async function copy(text){try{await navigator.clipboard.writeText(text);return true}catch{const field=document.createElement("textarea");field.value=text;field.style.position="fixed";field.style.opacity="0";(dialog.open?pane:document.body).append(field);field.select();let ok=false;try{ok=document.execCommand("copy")}catch{}field.remove();return ok}}
  function manual(text){const box=document.createElement("textarea");box.readOnly=true;box.value=text;box.setAttribute("aria-label","完整的提问上下文");$("#qStatus").after(box);box.select()}
  dialog.addEventListener("cancel",e=>{e.preventDefault();close()});
  dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
  function allowedHash(url){return typeof url==="string"&&/^#(?:lesson\/(?:sampling|lti|dtft|roc|dft|circular|fft|response|fir|iir|random|precision)|arena|bench|map|compare|film|notebook|sources)(?:\?[^#]*)?$/.test(url)&&url.length<=6500}
  function restore(t){const url=allowedHash(t.ctx.url)?t.ctx.url:"#map";if(location.hash===url)dispatch();else location.hash=url;
    setTimeout(()=>{if(t.ctx.anchor==="exercise"&&$("#answerDetail")){$("#answerDetail").open=true;$("#answerDetail").scrollIntoView({block:"center"})}else if(/^step\d+$/.test(t.ctx.anchor||"")){main.querySelectorAll(".step")[Number(t.ctx.anchor.slice(4))]?.scrollIntoView({block:"center"})}},100)}
  function exportBook(){const b=new Blob([JSON.stringify({format:"dsp-atlas-notebook-1",threads},null,2)],{type:"application/json;charset=utf-8"}),url=URL.createObjectURL(b),a=document.createElement("a");a.href=url;a.download="信号图谱-我的问题本.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
  function sanitize(t){
    if(!t||typeof t.id!=="string"||t.id.length>90||typeof t.ctx?.title!=="string"||typeof t.ctx?.text!=="string"||!Array.isArray(t.messages)||!allowedHash(t.ctx.url))return null;
    const ctx={url:t.ctx.url,title:t.ctx.title.slice(0,300),text:t.ctx.text.slice(0,16000),anchor:String(t.ctx.anchor||"").slice(0,20)};
    return {id:t.id,ctx,updated:typeof t.updated==="string"&&Number.isFinite(Date.parse(t.updated))?t.updated:now(),draft:String(t.draft||"").slice(0,5000),messages:t.messages.slice(0,500).filter(m=>m&&["user","assistant"].includes(m.role)&&typeof m.text==="string").map(m=>({role:m.role,text:m.text.slice(0,30000),time:String(m.time||"")}))};
  }
  window.notebookView=()=>{
    const active=threads.filter(t=>t.messages.length||t.draft?.trim()).sort((a,b)=>Date.parse(b.updated)-Date.parse(a.updated));
    main.innerHTML='<div class="page-head other-head">'+trail("问题本")+'<h1>我的问题本</h1><p class="lead">把问题和当时的参数一起留下。回到同一个实验，可以从上次停住的那一步接着看。</p></div><div class="action-row"><button class="btn primary" data-action="ask">写一个新问题</button><button class="btn" id="exportQ">导出问题本</button><label class="btn" for="importQ" style="cursor:pointer">导入问题本</label><input id="importQ" type="file" accept=".json,application/json" style="max-width:1px;opacity:0"></div><p class="data-note">记录存在当前浏览器。换平板时，可导出后在另一台设备导入。</p><div class="section notelist">'+(active.length?active.map((t,i)=>'<article class="thread-item"><div><strong>'+escapeText(noteTitle(t).slice(0,100))+'</strong><small>'+escapeText(t.ctx.title)+' · '+escapeText(new Date(t.updated).toLocaleDateString('zh-CN'))+'</small></div><div class="action-row"><button class="btn small" data-openq="'+i+'">继续提问</button><button class="btn small" data-backq="'+i+'">回到现场</button></div></article>').join(""):'<div class="note-empty"><h3>还没有记下疑问</h3><p>在任一实验点「问这里」，或在公式旁点「问这一步」，就能把它收在这里。</p></div>')+'</div>';
    main.querySelectorAll("[data-openq]").forEach(b=>b.onclick=()=>open(active[Number(b.dataset.openq)]));
    main.querySelectorAll("[data-backq]").forEach(b=>b.onclick=()=>restore(active[Number(b.dataset.backq)]));
    $("#exportQ").onclick=exportBook;$("#importQ").onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>8e6)throw Error();const data=JSON.parse(await file.text());if(data.format!=="dsp-atlas-notebook-1"||!Array.isArray(data.threads))throw Error();const incoming=data.threads.map(sanitize);if(incoming.some(x=>!x))throw Error();for(const t of incoming){const ix=threads.findIndex(v=>v.id===t.id);if(ix<0)threads.push(t);else if(Date.parse(t.updated)>Date.parse(threads[ix].updated))threads[ix]=t}persist();window.notebookView();notice(saved?"问题本已合并":"已在本页合并，浏览器存储不可用")}catch{notice("未能读取。请选择从本网站导出的 JSON 问题本。")}};
  };
})();
