"use strict";
window.ArenaOriginals = (() => {
  const files=new Map();
  let zip=null, table=null, restored=null, dbPromise=null, url=null, request=0, warning="";
  const total=Object.values(window.ArenaPages).reduce((n,c)=>n+c.pages.length,0);
  function database(){
    if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{
      const job=indexedDB.open("coast-local-course",1);
      job.onupgradeneeded=()=>job.result.createObjectStore("files");
      job.onsuccess=()=>resolve(job.result);job.onerror=()=>reject(job.error);
    });
    return dbPromise;
  }
  async function remember(key,file){
    try{
      const db=await database();
      await new Promise((resolve,reject)=>{
        const t=db.transaction("files","readwrite");t.objectStore("files").put(file,key);
        t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error);
      });
    }catch{warning="本次可查看原页。浏览器空间不足或未启用存储，下次可重选文件。"}
  }
  async function entries(file){
    const tail=new DataView(await file.slice(-65557).arrayBuffer());
    let i=tail.byteLength-22;
    while(i>=0&&tail.getUint32(i,true)!==0x06054b50)i--;
    if(i<0||tail.getUint16(i+10,true)!==total)throw Error("请选择频站配套的 "+total+" 页原页 ZIP。");
    const p=tail.getUint32(i+16,true),len=tail.getUint32(i+12,true);
    if(len>200000||p+len>file.size)throw Error("原页包目录不完整。");
    const bytes=new Uint8Array(await file.slice(p,p+len).arrayBuffer()),v=new DataView(bytes.buffer),result=new Map();
    const dec=new TextDecoder();
    for(let n=0;n+46<=len;){
      if(v.getUint32(n,true)!==0x02014b50||v.getUint16(n+10,true)!==0)throw Error("原页包格式不匹配。");
      const size=v.getUint32(n+20,true),pos=v.getUint32(n+42,true),names=v.getUint16(n+28,true);
      const name=dec.decode(bytes.subarray(n+46,n+46+names));
      if(!/^pages\/(0|[1-8]|10|11)\/\d{3}\.webp$/.test(name)||size<10||pos+size>p)throw Error("原页包中的页码无效。");
      result.set(name,{size,pos});n+=46+names+v.getUint16(n+30,true)+v.getUint16(n+32,true);
    }
    for(const [ch,meta] of Object.entries(ArenaPages))for(let j=0;j<meta.pages.length;j++){
      if(!result.has(pageName(ch,j+1)))throw Error("课件缺页，请选完整的原页包。");
    }
    return result;
  }
  function pageName(ch,page){return "pages/"+ch+"/"+String(page).padStart(3,"0")+".webp"}
  async function restore(){
    if(restored)return restored;
    restored=(async()=>{
      try{
        const db=await database();
        const stored=await new Promise((resolve,reject)=>{
          const out=[],r=db.transaction("files").objectStore("files").openCursor();
          r.onsuccess=()=>{const c=r.result;if(!c){resolve(out);return}out.push([c.key,c.value]);c.continue()};r.onerror=()=>reject(r.error);
        });
        for(const [k,v] of stored)if(k==="zip"){table=await entries(v);zip=v}else files.set(k,v);
      }catch{}
    })();return restored;
  }
  async function source(ch,page){
    if(zip&&table){
      const {pos,size}=table.get(pageName(ch,page));
      const local=new DataView(await zip.slice(pos,pos+30).arrayBuffer());
      if(local.getUint32(0,true)!==0x04034b50)throw Error("这一页的压缩包记录无效。");
      const from=pos+30+local.getUint16(26,true)+local.getUint16(28,true);
      return {data:zip.slice(from,from+size,"image/webp"),image:true};
    }
    const pdf=files.get("pdf-"+ch);return pdf?{data:pdf,image:false}:null;
  }
  function release(){request++;if(url){URL.revokeObjectURL(url);url=null}}
  function choose(parent,ch,refresh){
    const label=document.createElement("label");label.className="ar-btn ar-import";
    label.append("在本机选本章 PDF 或整套原页 ZIP");
    const input=document.createElement("input");input.type="file";input.accept=".pdf,.zip";input.setAttribute("aria-label","选择本章 PDF 或整套原页 ZIP");label.append(input);parent.append(label);
    input.onchange=async()=>{
      const file=input.files[0];if(!file)return;input.disabled=true;
      try{
        warning="";await restore();
        if(file.name.toLowerCase().endsWith(".zip")){
          const index=await entries(file);zip=file;table=index;await remember("zip",file);
        }else{
          const header=await file.slice(0,5).text();if(header!=="%PDF-")throw Error("请选择 PDF 或配套原页 ZIP。");
          files.set("pdf-"+ch,file);await remember("pdf-"+ch,file);
        }
        refresh();
      }catch(e){input.disabled=false;const note=document.createElement("p");note.textContent=e.message;note.setAttribute("role","alert");parent.append(note)}
    };
  }
  async function show(frame,ch,page,refresh){
    release();const token=request;frame.innerHTML="";
    try{
      await restore();if(request!==token||!frame.isConnected)return;
      const raw=await source(ch,page);if(request!==token||!frame.isConnected)return;
      const label=(ch===0?"绪论":"第 "+ch+" 章")+" · 课件第 "+page+" 页";
      if(raw){
        url=URL.createObjectURL(raw.data);
        if(raw.image){const img=new Image();img.alt=label;img.src=url;frame.append(img)}
        else{
          const link=document.createElement("a");link.className="ar-btn";link.target="_blank";link.rel="noopener";link.href=url+"#page="+page;link.textContent="打开本章 PDF · 第 "+page+" 页";frame.append(link);
          const note=document.createElement("p");note.textContent="若平板阅读器打开了封面，可在阅读器中输入页码 "+page+"。";frame.append(note);
        }
        if(warning){const p=document.createElement("p");p.textContent=warning;frame.append(p)}
        const more=document.createElement("details");more.className="ar-private-source";more.innerHTML="<summary>更换本机课件</summary>";choose(more,ch,refresh);frame.append(more);
      }else{
        const div=document.createElement("div");div.className="ar-private-source";
        const b=document.createElement("b");b.textContent=label;
        const p=document.createElement("p");const topics=ArenaPages[ch].pages[page-1];
        p.textContent=(topics?"这一页相关的知识点有 "+topics+"。":"")+"选择课件后可以对照原式，文件保存在当前浏览器。";
        div.append(b,p);choose(div,ch,refresh);frame.append(div);
      }
    }catch{if(frame.isConnected&&token===request){frame.textContent="这份本机课件暂时无法读取。";choose(frame,ch,refresh)}}
  }
  return {show,release};
})();
