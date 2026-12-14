"use strict";
window.ArenaLoader=(()=>{
  const files=["arena-art","arena-engine","arena-spectrum","arena-filters","atlas-formulas-a","atlas-formulas-b","arena-pages","arena-originals","arena-reference","arena-study","arena-tutorial","arena","tide-three","tide3d-crew","tide3d-harbor","tide3d-effects","tide3d-stage","tide-coach","tide-game"];
  const loaded=new Set();let pending=null;
  async function load(){for(const name of files){if(loaded.has(name)||document.querySelector('link[data-tidefile="'+name+'"]'))continue;const link=document.createElement("link");link.rel="preload";link.as="script";link.href=name+".js";link.dataset.tidefile=name;document.head.append(link)}for(const name of files){if(loaded.has(name))continue;await new Promise((yes,no)=>{const s=document.createElement("script");s.src=name+".js";s.onload=()=>{loaded.add(name);yes()};s.onerror=()=>{s.remove();no(Error(name))};document.head.append(s)})}}
  async function show(params){
    if(!["study","art"].includes(params.get("view"))){location.assign('coast.html');return;}
    if(!window.TideGame){main.innerHTML='<section class="page-head"><h1>潮线频站</h1><p role="status">正在准备棋盘与公式册…</p></section>';
      try{pending??=load().finally(()=>{pending=null});await pending}catch{if(page==="arena"){main.innerHTML='<section class="page-head"><h1>潮线频站</h1><p>这次未能载入完整资源。</p><button class="btn" id="retryArena">重新载入</button></section>';document.getElementById("retryArena").onclick=()=>show(params)}return}}
    if(page==="arena")route(new URLSearchParams(location.hash.split("?")[1]||""));
  }
  function route(params){if(["study","art"].includes(params.get("view")))window.Arena.view(params);else window.TideGame.open(params)}
  return {show,route};
})();
