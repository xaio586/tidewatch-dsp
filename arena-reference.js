"use strict";
window.ArenaRef=(()=>{
  const cards=window.AtlasFormulaCards||[],pages=window.ArenaPages||{};
  const chapters=Object.keys(pages).map(Number).sort((a,b)=>a-b),chapterName=n=>n===0?"绪论":"第 "+n+" 章";
  const norm=v=>String(v).toLowerCase().replace(/巴特沃[思斯]|butterworth/g,"butter").replace(/切比雪[夫甫]|切比雪[弗夫]|chebyshev/g,"cheby").replace(/傅[里立利]叶/g,"傅里叶").replace(/\s+/g,"");
  const extra={sampling:"采样 混叠 奈奎斯特 ctft 奈奎斯特",dtft:"dtft 序列傅里叶",roc:"z变换 z transform roc 收敛域",fft:"fft 蝶形",dft:"dft",fir:"fir 有限脉冲响应",iir:"iir 模拟 数字 滤波",random:"随机",precision:"量化 误差"};
  const index=new Map(cards.map(c=>[c.id,norm([c.title,c.source,c.lesson,extra[c.lesson]||"",...c.rows.flat().map(x=>plain(x))].join(" "))]));
  const totalRows=cards.reduce((s,c)=>s+c.rows.length,0),totalPages=chapters.reduce((s,c)=>s+pages[c].pages.length,0);
  let d,mode,ch,q,selected,pCh,pNum,zoom=false,topic="",returnTarget=null;
  const el=id=>document.getElementById(id);
  function ensure(){if(d)return;d=document.createElement("dialog");d.id="arenaReference";d.className="ar-modal ar-book-modal";d.setAttribute("aria-labelledby","bookTitle");document.body.append(d);
    d.addEventListener("click",e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();return}const b=e.target.closest("[data-ref]");if(!b)return;
      switch(b.dataset.ref){
        case "close":d.close();break;
        case "mode":mode=b.dataset.mode;q="";topic="";if(mode==="pages"&&ch!=="all")pCh=+ch;build();break;
        case "card":selected=b.dataset.id;content();break;
        case "page":if(mode!=="pages")q="";mode="pages";pCh=+b.dataset.ch;pNum=+b.dataset.p;ch=pCh;topic="";zoom=false;build();break;
        case "next":pNum=Math.max(1,Math.min(pages[pCh].pages.length,pNum+Number(b.dataset.by)));zoom=false;content();break;
        case "jump":{const v=Number(el("refPageInput").value);if(Number.isInteger(v)&&v>=1&&v<=pages[pCh].pages.length){pNum=v;zoom=false;content()}else el("refPageInput").reportValidity();break}
        case "zoom":zoom=!zoom;content();break;
        case "all":ch="all";q="";topic="";build();break;
      }});
    d.addEventListener("close",()=>{ArenaOriginals.release();returnTarget?.focus?.({preventScroll:true});returnTarget=null});
  }
  function open(opts={}){ensure();returnTarget=document.activeElement;mode=opts.mode||"cards";topic=opts.lesson||"";ch=opts.chapter??"all";q=opts.query||"";selected=opts.id||"";pCh=Number(opts.chapter??1);if(!pages[pCh])pCh=1;pNum=Math.max(1,Math.min(pages[pCh].pages.length,Number(opts.page)||1));zoom=false;build();if(!d.open)d.showModal()}
  function build(){
    const opts=(mode==="cards"?'<option value="all">全部章节</option>':"")+chapters.filter(n=>mode==="pages"||cards.some(c=>c.chapter===n)).map(n=>'<option value="'+n+'">'+chapterName(n)+' · '+escapeText(pages[n].title)+'</option>').join("");
    d.innerHTML='<div class="ar-dialog-head"><div><h2 id="bookTitle">随身公式册</h2><p>'+totalRows+' 条公式与判据 · '+totalPages+' 页课件对照</p></div><button class="ar-btn" data-ref="close">收起手册</button></div><div class="ar-ref-filters"><div class="ar-tabs"><button data-ref="mode" data-mode="cards" aria-pressed="'+(mode==="cards")+'">公式角色</button><button data-ref="mode" data-mode="pages" aria-pressed="'+(mode==="pages")+'">课件原页</button></div><label>章节 <select id="refCh">'+opts+'</select></label><label class="ar-search"><span>搜索</span><input type="search" id="refQ" aria-label="搜索公式或课件页" placeholder="如 DFT、巴特沃斯、留数"></label>'+(topic?'<button class="ar-btn mini" data-ref="all">清除模块筛选</button>':'')+'</div><div id="refBody"></div>';
    el("refCh").value=String(mode==="pages"?pCh:ch);el("refQ").value=q;el("refQ").oninput=e=>{q=e.target.value;content()};el("refCh").onchange=e=>{topic="";ch=e.target.value==="all"?"all":Number(e.target.value);if(mode==="pages"){pCh=+ch;pNum=1;zoom=false}q="";selected="";build()};content();
  }
  function content(){ArenaOriginals.release();const box=el("refBody"),needle=norm(q);if(mode==="cards"){
      const avail=cards.filter(c=>(ch==="all"||c.chapter===Number(ch))&&(!topic||c.lesson===topic)&&(!needle||index.get(c.id).includes(needle)));
      const c=avail.find(v=>v.id===selected)||avail[0];selected=c?.id;
      if(!c){box.innerHTML='<div class="ar-padding"><p>当前范围没有匹配项。</p><button class="ar-btn" data-ref="all">查看全部公式</button></div>';return}
      box.innerHTML='<div class="ar-book-grid"><aside class="ar-book-index" aria-label="公式主题">'+avail.map(v=>'<button data-ref="card" data-id="'+escapeText(v.id)+'" aria-pressed="'+(c===v)+'"><small>'+chapterName(v.chapter)+'</small>'+escapeText(v.title)+'</button>').join("")+'</aside><section class="ar-book-article"><h3>'+escapeText(c.title)+'</h3><p>'+escapeText(c.source)+'</p>'+c.rows.map((r,i)=>'<div class="ar-formula-row"><div class="ar-portrait" aria-hidden="true">'+ArenaArt.agent(c.lesson,c.id+"-"+i)+'</div><div><b>'+r[0]+'</b><div class="ar-math">'+r[1]+'</div><p>'+r[2]+'</p></div></div>').join("")+'<div class="ar-actions">'+(c.pages||[]).filter(v=>Number.isInteger(v)&&v>0&&v<=pages[c.chapter]?.pages.length).map(p=>'<button class="ar-btn mini" data-ref="page" data-ch="'+c.chapter+'" data-p="'+p+'">原第 '+p+' 页</button>').join("")+'</div></section></div>';
      return;
    }
    const meta=pages[pCh],hits=[];if(needle)for(let i=0;i<meta.pages.length;i++)if(norm(meta.pages[i]).includes(needle)||String(i+1)===q.trim())hits.push(i+1);
    const nums=needle?hits:[...new Set([1,pNum-2,pNum-1,pNum,pNum+1,pNum+2,meta.pages.length])].filter(v=>v>0&&v<=meta.pages.length).sort((a,b)=>a-b);
    box.innerHTML='<div class="ar-pages"><div class="ar-page-tools"><button class="ar-btn mini" data-ref="next" data-by="-1" '+(pNum===1?'disabled':'')+'>上一页</button><label>第 <input type="number" step="1" id="refPageInput" min="1" max="'+meta.pages.length+'" value="'+pNum+'" aria-label="课件页码"> / '+meta.pages.length+' 页</label><button class="ar-btn mini" data-ref="jump">跳转</button><button class="ar-btn mini" data-ref="next" data-by="1" '+(pNum===meta.pages.length?'disabled':'')+'>下一页</button><button class="ar-btn mini" data-ref="zoom">'+(zoom?'适应屏宽':'放大原式')+'</button></div>'+(needle?'<p>本章匹配 '+hits.length+' 页</p>':'')+'<div class="ar-page-hits">'+nums.map(n=>'<button data-ref="page" data-ch="'+pCh+'" data-p="'+n+'" aria-pressed="'+(n===pNum)+'">'+n+'</button>').join("")+'</div><div class="ar-slide-frame '+(zoom?'zoom':'')+'"></div></div>';
    ArenaOriginals.show(box.querySelector(".ar-slide-frame"),pCh,pNum,content);el("refPageInput").onkeydown=e=>{if(e.key==="Enter")d.querySelector('[data-ref="jump"]').click()};
  }
  return {open,close:()=>{if(d?.open)d.close()},stats:()=>({rows:totalRows,pages:totalPages,cards:cards.length}),cards};
})();
