"use strict";
(() => {
  const modes={dft:"N 点 DFT",dtft:"DTFT 单点",lin:"线性卷积",circ:"循环卷积"};
  const add=([a,b],[c,d])=>[a+c,b+d],mul=([a,b],[c,d])=>[a*c-b*d,a*d+b*c],polar=w=>[Math.cos(w),Math.sin(w)];
  const sum=v=>v.reduce(add,[0,0]);const lookup=(x,k)=>x[k]||[0,0];
  function complex(z){const [a,b]=z;const f=x=>DSP.fmt(x,4);if(Math.abs(b)<.00005)return f(a);return (Math.abs(a)<.00005?"":f(a))+(b<0?"−":Math.abs(a)<.00005?"":"+")+(Math.abs(Math.abs(b)-1)<.00005?"":f(Math.abs(b)))+"j"}
  function samples(value){
    const parts=value.trim().replace(/^[\[【{(]|[\]】})]$/g,"").replace(/，|、|；|;/g,",").replace(/−/g,"-").split(/[,\s]+/).filter(Boolean);
    if(!parts.length||parts.length>64)throw Error("每个序列请输入 1 至 64 项，用逗号或空格分隔。");
    function num(raw){const re=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:\/[+-]?(?:\d+(?:\.\d*)?|\.\d+))?$/;if(!re.test(raw))throw Error("“"+raw+"” 不能识别。可输入 2、−0.5、1/2 或 1+2j。");const vs=raw.split("/").map(Number);const v=vs[0]/(vs[1]??1);if(!Number.isFinite(v)||Math.abs(v)>1e6)throw Error("数值必须有限，绝对值不超过 1000000。");return v}
    return parts.map(value=>{const s=value.toLowerCase().replace(/i$/,"j");if(!s.endsWith("j"))return [num(s),0];let a=s.slice(0,-1),idx=-1;for(let i=1;i<a.length;i++)if((a[i]==="+"||a[i]==="-")&&a[i-1]!=="/"){idx=i;break}
      const imag=idx<0?a:a.slice(idx);return [idx<0?0:num(a.slice(0,idx)),imag===""||imag==="+"?1:imag==="-"?-1:num(imag)]});
  }
  function int(raw,lo,hi,label){const v=Number(raw);if(!String(raw).trim()||!Number.isInteger(v)||v<lo||v>hi)throw Error(label+'须为 '+lo+' 至 '+hi+' 的整数。');return v}
  function compute(m,x,h,N,k,w){
    if((m==="dft"||m==="circ")&&(x.length>N||m==="circ"&&h.length>N))throw Error("当前 N 小于输入长度。请增大 N，或手动写明希望保留的样本。");
    if(m==="dtft"||m==="dft"){const coeff=n=>sum(x.map((t,i)=>mul(t,polar(-2*Math.PI*n*i/N))));const angle=m==="dtft"?Math.PI*w:2*Math.PI*k/N,terms=x.map((t,i)=>mul(t,polar(-angle*i)));return {v:sum(terms),terms,all:m==="dft"?Array.from({length:N},(_,n)=>coeff(n)):null,head:m==="dft"?"X["+k+"]":"X(eʲʷ)，ω="+DSP.fmt(w,4)+"π",action:"给每个输入乘相应的旋转因子，然后做复数加法。"}}
    const size=m==="lin"?x.length+h.length-1:N, termAt=(n,i)=>mul(x[i],lookup(h,m==="lin"?n-i:((n-i)%N+N)%N));const all=Array.from({length:size},(_,n)=>sum(x.map((_,i)=>termAt(n,i))));return {v:all[k],terms:x.map((_,i)=>termAt(k,i)),all,head:"y["+k+"]",action:m==="lin"?"每一项取 x[m]h[n−m]，超出输入范围的项取零。":"当前下标 n="+k+"。先把 n−m 对 N 取模，再读 h 中对应的样本。"}
  }
  function config(){const m=$("#bm").value;$("#bhwrap").hidden=!["lin","circ"].includes(m);$("#bnwrap").hidden=!["dft","circ"].includes(m);$("#bkwrap").hidden=m==="dtft";$("#bwwrap").hidden=m!=="dtft";$("#bklabel").textContent=m==="dft"?"频点 k":"输出下标 n"}
  function calculate(push=true){
    const m=$("#bm").value;config();
    try{const x=samples($("#bx").value),h=["lin","circ"].includes(m)?samples($("#bh").value):[],N=["dft","circ"].includes(m)?int($("#bn").value,1,128,"点数 N"):1,w=m==="dtft"?Number($("#bw").value):0;
      if(m==="dtft"&&(!$("#bw").value.trim()||!Number.isFinite(w)||Math.abs(w)>128))throw Error("请输入有限频率倍数，范围为 −128 至 128。");
      const k=m==="dtft"?0:int($("#bk").value,0,(m==="lin"?x.length+h.length-1:N)-1,"下标");const z=compute(m,x,h,N,k,w);const shown=z.terms.slice(0,8).map(v=>'('+complex(v)+')').join(' + ')+(z.terms.length>8?' + …':'');
      const full=z.all?'<details><summary>看全部 '+z.all.length+' 个输出</summary><p class="sequence-values">['+z.all.map(complex).join(', ')+']</p></details>':"";
      $("#benchResult").innerHTML='<h3>'+escapeText(z.head)+' = '+escapeText(complex(z.v))+'</h3><p>'+z.action+'</p><div class="formula">'+escapeText(shown)+' = '+escapeText(complex(z.v))+'</div><details><summary>逐项看乘积</summary><p class="sequence-values">'+z.terms.map((v,i)=>'第 '+i+' 项 = '+complex(v)).join('　')+'</p></details>'+full+'<button class="btn small" data-action="ask">带这组数提问</button>';
      const p=new URLSearchParams({m,x:x.map(complex).join(',')});if(h.length)p.set("h",h.map(complex).join(','));if(["dft","circ"].includes(m))p.set("N",String(N));if(m==="dtft")p.set("w",String(w));else p.set("k",String(k));
      if(push)history.replaceState(null,"","#bench?"+p);
      window.benchSnapshot={title:"序列工作台 · "+modes[m],text:"从 n=0 开始，"+p.toString().split("&").map(a=>decodeURIComponent(a.replace(/\+/g," "))).join("，")+"。"+z.head+"="+complex(z.v)+"，逐项相加为 "+shown,url:location.hash};$("#benchError").textContent="";
    }catch(e){$("#benchError").textContent=e.message;$("#benchResult").innerHTML="";window.benchSnapshot=null}
  }
  window.benchView=params=>{
    const ex=(key,fallback)=>escapeText((params.get(key)||fallback).slice(0,900));
    main.innerHTML='<div class="page-head other-head">'+trail("序列工作台")+'<h1>拿自己的序列试</h1><p class="lead">把题里的样本输进来，选一个下标，看它究竟由哪几项相加得到。实数、分数和复数都可以。</p></div><div class="learn-grid"><form id="benchForm" class="panel bench-form"><label>计算方法<select id="bm">'+Object.entries(modes).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join("")+'</select></label><label>输入 x[n]，从 n=0 开始<input id="bx" maxlength="900" value="'+ex("x","1, 2, 0, 0")+'"></label><label id="bhwrap">响应 h[n]，从 n=0 开始<input id="bh" maxlength="900" value="'+ex("h","1, 1")+'"></label><div class="bench-pair"><label id="bnwrap">点数 N<input id="bn" type="number" min="1" max="128" value="'+ex("N","4")+'"></label><label id="bkwrap"><span id="bklabel">频点 k</span><input id="bk" type="number" min="0" value="'+ex("k","1")+'"></label><label id="bwwrap">ω / π<input id="bw" type="number" step="any" value="'+ex("w","0.5")+'"></label></div><button class="btn primary">计算并展开</button><p role="status" class="help" id="benchError"></p></form><article class="work" id="benchResult" aria-live="polite"></article></div>';
    $("#bm").value=Object.hasOwn(modes,params.get("m"))?params.get("m"):"dft";config();calculate(false);
    $("#bm").addEventListener("change",()=>{config();calculate()});$("#benchForm").addEventListener("submit",e=>{e.preventDefault();calculate()});
  };
  window.benchMath={samples,compute};
})();
