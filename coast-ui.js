(() => {
  'use strict';
  const R=window.CoastRules,S=window.CoastSim,lessons=window.CoastLessons,by=id=>document.getElementById(id),dialog=by('sheet');
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon=id=>`<svg aria-hidden="true"><use href="#i-${id}"></use></svg>`;
  const asset=f=>window.coastAsset?window.coastAsset(f):f;
  const art=(id,enemy=false)=>asset(`coast-${enemy?'enemy-':''}${id}.webp`);
  const action=(id,text,extra='',cls='')=>`<button type="button" data-do="${id}" ${extra} class="${cls}">${text}</button>`;
  const chapter=n=>lessons.find(l=>l.ch===n);
  const count=list=>list.filter(Boolean).length;
  const read=(k,d=null)=>{try{return JSON.parse(localStorage.getItem('coast-2-'+k))??d;}catch{return d;}};
  const write=(k,v)=>{try{localStorage.setItem('coast-2-'+k,JSON.stringify(v));}catch{}}
  const seed=()=>{if(window.crypto?.getRandomValues)return crypto.getRandomValues(new Uint32Array(1))[0];return Date.now()>>>0;};
  let mode=read('mode','formal'),game,selected=null,tab='intel',shopOpen=false,scene,battle=null,elapsed=0,last=0,speed=read('speed',1),paused=false,settings=read('settings',{sound:false,eco:matchMedia('(prefers-reduced-motion:reduce)').matches}),soundContext;
  let frontWave=0,intelIndex=0,formulaId='notch',sheetType='',drag=null,lastNote=-1,lastEffect=-1,lastDraw=-1,liveStacks=null,toastTimer,ribbonTimer,storeTimer=0,offlineState=window.COAST_PORTABLE?'单文件已包含全部游戏资源':'正在检查离线资源',cached=false;
  function loadGame(which){const data=read(which);if(data?.state?.version===2&&Array.isArray(data.state.waves)&&data.state.field?.length===5&&data.state.bench?.length===6)return data;const l=which==='formal'?null:chapter(Number(which.split('-')[1]));return {state:R.fresh(seed(),l),time:0};}
  function save(){write(mode,{state:game,time:elapsed});write('mode',mode);}
  function use(which,newRun=false){if(game)save();mode=which;const rec=newRun?{state:R.fresh(seed(),which==='formal'?null:chapter(Number(which.split('-')[1]))),time:0}:loadGame(which);game=rec.state;elapsed=rec.time||0;selected=null;tab='intel';intelIndex=0;shopOpen=false;frontWave=game.wave;paused=false;battle=null;liveStacks=null;lastNote=-1;lastEffect=-1;last=0;lastDraw=-1;if(game.phase==='battle'){battle=S.simulate(game);elapsed=Math.min(elapsed,battle.duration);}save();}
  function signal(text){by('toast').textContent=text;clearTimeout(toastTimer);toastTimer=setTimeout(()=>by('toast').textContent='',2800);}
  function ribbon(title,small=''){by('callout').innerHTML=`<span class="ribbon">${esc(title)}${small?`<small>${esc(small)}</small>`:''}</span>`;clearTimeout(ribbonTimer);ribbonTimer=setTimeout(()=>by('callout').replaceChildren(),1950);}
  function audio(kind){if(!settings.sound)return;try{soundContext??=new (window.AudioContext||window.webkitAudioContext)();if(soundContext.state==='suspended')soundContext.resume().catch(()=>{});const pitches={buy:[392,494],merge:[392,494,587,784],start:[294,440],hit:[430],result:[392,494,587],level:[330,440,660]}[kind]||[370];pitches.forEach((f,i)=>{const o=soundContext.createOscillator(),g=soundContext.createGain(),t=soundContext.currentTime+i*.09;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.034,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.19);o.connect(g);g.connect(soundContext.destination);o.start(t);o.stop(t+.21);});}catch{}}
  function popup(type,title,html){sheetType=type;by('sheetTitle').textContent=title;by('sheetBody').innerHTML=html;if(!dialog.open)dialog.showModal();dialog.scrollTop=0;}
  function close(){if(dialog.open)dialog.close();sheetType='';last=0;}
  function overview(){const phaseNames={prep:'整备',battle:'接战',result:'归港',end:'航程结束'};const total=game.waves.length;
    by('voyage').innerHTML=`<div class="voy-title">${game.lesson?`第 ${game.lesson} 章演习`:'第 '+(game.wave+1)+' / '+total+' 波'} · ${phaseNames[game.phase]}</div><div class="voy-dots" aria-hidden="true">${game.waves.map((_,i)=>`<i class="${i<game.wave?'done':i===game.wave?'current':''}"></i>`).join('')}</div>`;
    by('coins').textContent=game.coins;by('hull').textContent=game.hull;const up=R.levelCost[game.level],prep=game.phase==='prep';
    by('level').innerHTML=`<div><strong>${game.level} 本</strong><small>在场 ${count(game.field)} / ${R.capacity(game)}</small></div>${up?action('level',`${icon('rank')}升本 · ${up}`,!prep||game.coins<up?'disabled':''):''}`;
    by('benchLabel').innerHTML=`候补席 <b>${count(game.bench)} / 6</b>`;
    by('shopBtn').disabled=!prep;by('shopBtn').setAttribute('aria-expanded',String(shopOpen));
    const launch=by('launchBtn');launch.disabled=prep&&!count(game.field);launch.textContent=prep?'开战':game.phase==='battle'?(paused?'继续':'暂停'):game.phase==='result'?'本波战报':'查看航程';
    let hint='';if(game.phase==='battle')hint=`<span id="liveNote">来敌进港，棋子自动接战。</span> ${action('speed',`${speed}×`,'aria-label="切换战斗速度"')}`;
    else if(prep){const l=chapter(game.lesson);if(l)hint=esc(l.guide[game.wave]);else if(!count(game.field)&&!count(game.bench))hint='先看来敌，再点「招募」选第一枚棋子。';else if(!count(game.field))hint='按住候补棋子拖上绿台，或点棋子再点空位。';else if(selected&&R.locate(game,selected)?.zone==='bench')hint='点绿台部署，点已上场的棋子可交换位置。';else if(game.wave===0)hint='一枚基础棋即可守住。余钱可以留给下一波升本。';else hint=`守住这波可继续航行${game.wave<total-1?`，结算后补给 ${R.income(game)} 物资`:''}。`;}
    else hint=game.phase==='end'?'航程已经记入本机的对局记录。':'战报里可以查看联动层数与下一波补给。';by('instruction').innerHTML=hint;
  }
  function group(list){const out=[];for(const e of list){let g=out.find(x=>x.id===e.kind);if(!g){g={id:e.kind,units:[]};out.push(g);}g.units.push(e);}return out;}
  function freqDesc(es){return [...new Set(es.map(e=>e.kind==='noise'?(e.fast?'快变信标':'慢变信标'):e.kind==='mirror'?'8 项 · 4 对':e.kind==='reef'?'定点读数':e.endF===e.f?`${e.f} Hz`:`${e.f} → ${e.endF} Hz`))].join(' / ');}
  function thumb(id,enemy=false){return `<img src="${art(id,enemy)}" alt="${esc((enemy?R.foes:R.crew)[id].name)}${enemy?'来敌图鉴':'立绘'}" draggable="false">`;}
  // Keep the full silhouette above the eyes. Tall hats, goggles and antennas need different headroom.
  // Camera position within each full-height illustration for a landscape, shoulder-up crop.
  const portraitFocus={clock:6.1,prism:7.9,notch:7.9,guard:14.7,fft:16.0,fir:7.3,lens:7.7,pole:12.4,codec:9.1};
  function bust(id){return `<span class="bust" data-person="${id}" style="--portrait-focus:${portraitFocus[id]}%">${thumb(id)}</span>`;}
  function rail(){const isIntel=tab==='intel';by('intelTab').classList.toggle('active',isIntel);by('unitTab').classList.toggle('active',!isIntel);
    if(!isIntel){const found=R.locate(game,selected),u=found?.unit,id=u?.id||formulaId,c=R.crew[id];by('intel').innerHTML=`<div class="eyebrow">${u?(found.zone==='field'?'已部署':'候补席'):'棋子手册'} · ${u?'★'.repeat(u.star):c.tool}</div><figure class="unit-art">${bust(id)}</figure><h2>${c.name}</h2><p>${c.skill}</p><div class="chunk"><div class="eyebrow">随身公式</div><div class="formula">${c.formula}</div></div><div class="rail-links">${action('folio','看立绘与技能',`data-id="${id}"`)}${u&&game.phase==='prep'?action('manage','调度与升星'):' '}${action('book','本章公式',`data-ch="${c.chapter}"`)}</div>`;return;}
    const list=group(game.waves[game.wave]);const chosen=list[intelIndex]||list[0],e=R.foes[chosen.id],l=chapter(game.lesson);
    by('intel').innerHTML=`<div class="eyebrow">${l?'第 '+l.ch+' 章演习 · ':''}第 ${game.wave+1} 波来敌</div><figure class="enemy-art">${thumb(chosen.id,true)}<span>× ${chosen.units.length}</span></figure><h2>${e.name}</h2><div class="tags"><span class="tag">${e.tag}</span><span class="tag">${freqDesc(chosen.units)}</span></div><p>${e.text}</p>${list.length>1?`<div class="rail-links">${list.map((v,i)=>action('spec',R.foes[v.id].name,`data-i="${i}"`,i===intelIndex?'on':'')).join('')}</div>`:''}<div class="chunk"><div class="eyebrow">整备建议</div><p class="small">${l?l.guide[game.wave]:e.hint}</p></div><div class="rail-links">${action('forecast',icon('eye')+' 完整预报')}${game.phase==='prep'&&game.wave===0?action('help','怎么玩'):''}</div>`;
  }
  function forecast(w){frontWave=Math.max(0,Math.min(game.waves.length-1,w));const list=game.waves[frontWave];popup('forecast','来敌预报',`<div class="wave-picks">${game.waves.map((_,i)=>action('forecastAt',`第 ${i+1} 波`,`data-i="${i}"`,i===frontWave?'current':'')).join('')}</div><div class="forecast-grid">${group(list).map(g=>{const v=R.foes[g.id];return `<article class="forecast-card">${thumb(g.id,true)}<div><h3>${v.name} × ${g.units.length}</h3><span class="tag">${freqDesc(g.units)}</span><p>${v.text}</p><p class="small">${v.hint}</p></div></article>`;}).join('')}</div><h3>入港顺序</h3><table class="receipt"><tbody>${list.map(e=>`<tr><td>${e.at.toFixed(1)} 秒</td><td>${R.foes[e.kind].name}</td><td>航道 ${e.lane+1}</td><td>${freqDesc([e])}</td></tr>`).join('')}</tbody></table>`);}
  function bonds(){const stack=liveStacks||game.stacks;const labels=Object.keys(R.bonds).filter(k=>R.enabled(game,k)||stack[k]);by('bonds').innerHTML=`<div class="bond-list">${labels.length?labels.map(k=>action('bond',`${R.bonds[k].name} <b>${stack[k]} 层</b>${R.enabled(game,k)?'':' · 暂歇'}`,`data-id="${k}"`,'bond')).join(''):action('bond','阵容联动',`data-id="select"`,'bond unlit')}</div>`;}
  function bondPage(key){const b=R.bonds[key],n=(liveStacks||game.stacks)[key];popup('bond','阵容联动',`<div class="wave-picks">${Object.entries(R.bonds).map(([k,v])=>action('bond',v.name,`data-id="${k}"`,k===key?'current':'')).join('')}</div><h3>${b.roles.map(k=>R.crew[k].name).join(' ＋ ')}</h3><p>${b.how}</p><span class="pill">${R.enabled(game,key)?'已上场':'等待搭档'} · ${n} 层</span><table class="receipt"><tbody>${[0,3,6].map((v,i)=>`<tr><th>${i?v+' 层':'成阵'}</th><td>${b.stages[i]}</td></tr>`).join('')}</tbody></table><p class="small">每次配合处理一名新目标积 1 层，每波每种联动最多积 2 层。换下搭档会暂停效果，本局已累积的层数保留。</p>`);}
  function drawPads(){if(!scene)return;const nodes=[];for(const z of ['field','bench'])game[z].forEach((u,i)=>{
    const max=z==='field'?R.capacity(game):6;if(i>=max)return;const pos=scene.pad(z,i);if(!pos)return;const height=Math.max(z==='field'?44:33,pos.footY-pos.headY),width=Math.max(z==='field'?53:45,Math.min((by('world').clientWidth||640)/(z==='field'?9:13),height*.87));
    const active=game.phase==='prep',free=active&&!u&&((selected&&z==='field')||(selected&&z==='bench'&&R.locate(game,selected)?.zone==='field'));
    const lab=u?`${R.crew[u.id].name}${u.star>1?' '+('★'.repeat(u.star)):''}`:z==='field'?`部署 ${i+1}`:'';
    nodes.push(`<button type="button" aria-label="${z==='field'?'战场':'候补'} ${i+1}，${u?R.crew[u.id].name+' '+u.star+' 星':'空位'}" data-zone="${z}" data-slot="${i}" class="pad ${z} ${u?'':'empty'} ${free?'available':''} ${u&&selected===u.uid?'chosen':''}" style="left:${pos.x}px;top:${pos.footY}px;height:${height}px;width:${width}px;${!active&&!u?'pointer-events:none':''}"><span>${lab}</span></button>`);
  });by('pads').innerHTML=nodes.join('');}
  function syncScene(){scene?.sync({field:game.field,bench:game.bench,capacity:R.capacity(game),selected});drawPads();if(!battle)scene?.frame({time:0,foes:game.phase==='prep'?game.waves[game.wave].slice(0,1).map(e=>({id:'scout-'+e.id,kind:e.kind,lane:e.lane,p:.045,hp:e.max,max:e.max,frequency:e.f,progressDeath:0})):[],casts:[],upgrades:[]});}
  function shop(){by('game').classList.toggle('shop-open',shopOpen);const el=by('shop');el.hidden=!shopOpen;if(!shopOpen)return;
    const full=!game.bench.includes(null);el.innerHTML=`<div class="shop-head"><h2>招募</h2><div class="shop-tools">${action('freeze',game.frozen?'已锁定':'锁定',`aria-pressed="${game.frozen}"`)}${action('refresh','刷新 · 1',game.coins<1?'disabled':'')}${action('collapse','收起')}</div></div><div class="market">${game.shop.map((id,i)=>{
      if(!id)return '<div class="offer bought"><b>已招募</b><small>棋子已归队</small></div>';const c=R.crew[id];return `<button type="button" class="offer" data-do="buy" data-i="${i}" aria-label="招募${c.name}，${c.fee}物资" ${game.coins<c.fee||full?'disabled':''}>${bust(id)}<span class="price">${icon('crate')}${c.fee}</span><span class="desc"><b>${c.name}</b><small>${c.skill}</small></span></button>`;}).join('')}</div>${full?'<p class="small">候补席已满，先部署、升星或遣返一名棋子。</p>':''}`;}
  function render(){overview();rail();bonds();shop();syncScene();by('fightbar').hidden=game.phase!=='battle';}
  function selectSlot(zone,i){const u=game[zone]?.[i];if(!u&&!selected)return;
    if(game.phase!=='prep'){if(u){selected=u.uid;formulaId=u.id;tab='unit';rail();}return;}
    const old=R.locate(game,selected);
    if(old&&u?.uid!==selected&&(old.zone!==zone||!u)){move(old.unit.uid,zone,i);return;}
    if(u){if(selected===u.uid&&tab==='unit'){manage();return;}selected=u.uid;formulaId=u.id;tab='unit';render();}
  }
  function move(uid,z,i){if(!z||!R.deploy(game,uid,z,i))return;const u=R.locate(game,uid).unit;selected=uid;formulaId=u.id;shopOpen=false;save();render();signal(z==='field'?`${R.crew[u.id].name}已上场`:`${R.crew[u.id].name}已回到候补席`);}
  function begin(){if(game.phase!=='prep'||!count(game.field))return;shopOpen=false;selected=null;tab='intel';game.phase='battle';elapsed=0;last=0;lastNote=-1;lastEffect=-1;lastDraw=-1;liveStacks={...game.stacks};battle=S.simulate(game);paused=false;save();render();scene.frame({...S.frame(battle,0),speed});audio('start');ribbon(`第 ${game.wave+1} 波进港`,group(game.waves[game.wave]).map(g=>R.foes[g.id].name).join(' · '));}
  function loop(now){if(battle&&game.phase==='battle'){
    const frozen=paused||document.hidden||dialog.open;const dt=last?Math.min(.25,(now-last)/1000):0;if(!frozen)elapsed=Math.min(battle.duration,elapsed+dt*speed);
    scene?.frame({...S.frame(battle,elapsed),paused:frozen,speed});const bars=by('fightbar');if(!bars.firstChild)bars.innerHTML='<i></i>';bars.firstChild.style.width=(100*elapsed/battle.duration)+'%';
    while(lastNote+1<battle.notes.length&&battle.notes[lastNote+1].t<=elapsed){lastNote++;const n=battle.notes[lastNote];if(by('liveNote'))by('liveNote').textContent=n.msg;}
    while(lastEffect+1<battle.stackEvents.length&&battle.stackEvents[lastEffect+1].t<=elapsed){const x=battle.stackEvents[++lastEffect];liveStacks??={...game.stacks};liveStacks[x.b]=x.n;bonds();if([3,6].includes(x.n)){ribbon(R.bonds[x.b].name+' '+x.n+' 层',R.bonds[x.b].stages[x.n===3?1:2]);audio('merge');}}
    if(!frozen&&settings.sound&&Math.floor(elapsed*1.8)!==lastDraw){lastDraw=Math.floor(elapsed*1.8);if(battle.casts.some(c=>Math.abs(c.at+.4-elapsed)<.22))audio('hit');}
    if(now-storeTimer>1250){save();storeTimer=now;}
    if(elapsed>=battle.duration){R.settle(game,battle.result);battle=null;liveStacks=null;elapsed=0;paused=false;clearTimeout(ribbonTimer);by('callout').replaceChildren();save();render();audio('result');result();}
  }last=now;requestAnimationFrame(loop);}
  function result(){const r=game.history.at(-1);if(!r)return;const final=game.wave===game.waves.length-1||game.hull===0;const l=chapter(game.lesson);
    popup('result',`第 ${r.wave+1} 波 · ${r.damage?'来敌已过港':'全数守住'}`,`<div class="results"><div><small>拦截</small><b>${r.clean} / ${r.total}</b></div><div><small>港防</small><b>${game.hull} / 9</b></div>${!final?`<div><small>下波补给</small><b>＋${R.income(game)}</b></div>`:''}</div><p>${r.damage?`漏过${r.leaks.map(id=>R.foes[id].name).join('、')}，本波港防减少 ${r.damage}。`:'所有来敌都在灯塔前消散。'}</p><div class="tags">${Object.keys(r.earned).filter(k=>r.earned[k]).map(k=>`<span class="pill">${R.bonds[k].name} ＋${r.earned[k]} · 共 ${r.stacks[k]} 层</span>`).join('')}</div>${l?`<h3>这一波的公式</h3><p>${l.tips[game.wave]}</p><div class="formula">${l.formula}</div><p class="small">${l.exam}</p>`:''}<div class="actions">${action('advance',final?'查看航程':'进入下一波','','primary')}${!final?action('forecastNext','先看下波来敌'):''}</div>`);}
  function finish(){const won=game.hull>0;const kills=game.history.reduce((a,v)=>a+v.clean,0);popup('end',game.lesson?'章节演习结束':won?'六波守港成功':'灯塔等待下一次出航',`<div class="results"><div><small>完成波次</small><b>${game.history.length} / ${game.waves.length}</b></div><div><small>成功拦截</small><b>${kills}</b></div><div><small>剩余港防</small><b>${game.hull}</b></div></div><table class="receipt"><thead><tr><th>波次</th><th>拦截</th><th>新积联动</th></tr></thead><tbody>${game.history.map((r,i)=>`<tr><td>第 ${i+1} 波</td><td>${r.clean} / ${r.total}</td><td>${Object.keys(r.earned).filter(k=>r.earned[k]).map(k=>R.bonds[k].name+' +'+r.earned[k]).join('、')||'—'}</td></tr>`).join('')}</tbody></table><div class="actions">${game.lesson?action('formal','回正式对局','','primary')+action('lessons','选一章演习'):action('again','重新出航','','primary')+action('lessons','章节演习')}</div>`);}
  function manage(){const f=R.locate(game,selected);if(!f)return;const u=f.unit,c=R.crew[u.id],other=R.twin(game,u);popup('manage',`${c.name} · ${'★'.repeat(u.star)}`,`<div class="folio">${thumb(u.id)}<div><div class="eyebrow">${f.zone==='field'?'战场':'候补席'} ${f.index+1} · ${c.tool}</div><p>${c.detail}</p><div class="formula">${c.formula}</div><h3>升星</h3><p class="small">两枚同星同名棋可合并，保留当前这枚。每升一星，单次处理量增加基础值的 65%。也可以分别部署。</p><div class="actions">${action('merge',u.star===3?'已满星':other?'合成 '+(u.star+1)+' 星':'还需一枚同星棋',other&&game.phase==='prep'?'':'disabled','primary')}${action('sell','遣返 · '+c.fee*2**(u.star-1),game.phase==='prep'?'':'disabled')}</div></div></div>`);}
  function folio(id){const c=R.crew[id];popup('folio',`${c.name} · ${c.tool}`,`<div class="folio">${thumb(id)}<div><span class="pill">${c.fee} 物资</span><h3>上场作用</h3><p>${c.detail}</p><div class="formula">${c.formula}</div><p class="small">${Object.values(R.bonds).filter(b=>b.roles.includes(id)).map(b=>b.name+' · '+b.how).join('<br>')}</p><div class="actions">${action('book','本章公式',`data-ch="${c.chapter}"`)}${action('gallery','棋子图鉴')}</div></div></div>`);}
  function library(ch=0){const cards=window.AtlasFormulaCards||[],chs=[...new Set(cards.map(v=>v.chapter))].sort((a,b)=>a-b);popup('book','随身公式册',`<div class="book-filters"><select aria-label="公式章节" id="bookCh"><option value="all">所有章节</option>${chs.map(n=>`<option value="${n}" ${ch===n?'selected':''}>${n?'第 '+n+' 章':'绪论'}</option>`).join('')}</select><input type="search" id="bookFind" placeholder="搜索 DFT、ROC、巴特沃斯…" aria-label="搜索公式"></div><div id="formulas"></div>`);if(!ch)by('bookCh').value='all';
    const refresh=()=>{const norm=s=>s.toLowerCase().replace(/巴特沃[斯思]|butterworth/gi,'butter').replace(/切比雪[夫甫弗]|cheby(shev)?/gi,'cheby').replace(/\s+/g,'');const q=norm(by('bookFind').value),sel=by('bookCh').value;
      const matched=cards.filter(c=>(sel==='all'||String(c.chapter)===sel)&&(!q||norm([c.title,c.lesson,c.source,...c.rows.flat()].join(' ')).includes(q)));by('formulas').innerHTML=`<p class="small">${matched.length} 个主题 · 按课件顺序</p>`+matched.map(c=>`<details class="formula-card"><summary>${c.chapter?'第 '+c.chapter+' 章':'绪论'} · ${esc(c.title)}</summary><p class="small">${esc(c.source)}</p>${c.rows.map(r=>`<article><b>${r[0]}</b><div>${r[1]}</div><p>${r[2]}</p></article>`).join('')}</details>`).join('');};refresh();by('bookCh').onchange=by('bookFind').oninput=refresh;}
  function help(){popup('help','第一次出航',`<ol class="step-list"><li><b>先看怪。</b> 左侧预告显示这一波的种类，完整预报里还有入港时间和后续五波。</li><li><b>买棋再上场。</b> 点「招募」，选一名 1 费棋。收起招募栏，把下方候补拖上绿色站位。平板也支持点棋再点位置。</li><li><b>点开战。</b> 棋子会自己出手。分光员测频，消谐员在同一频率命中就积一层选频。</li><li><b>下一波自己选。</b> 物资可以买第二个人、升本多开一位，或留给下一波。点同名同星棋的「调度与升星」可以合并。</li></ol><div class="actions">${action('close','回到整备','','primary')}${action('lessons','按章节练习')}</div>`);}
  function lessonsPage(){popup('lessons','章节演习',`<p>每章两波。招募、上阵和战斗都与正式局相同。每章单独开局，随时可以回到正式对局。</p><div class="course-list">${lessons.map(l=>action('lesson',`<small>第 ${l.ch} 章</small><b>${l.title}</b>`,`data-ch="${l.ch}"`)).join('')}</div>`);}
  function menu(){popup('menu','航海手册',`<div class="menu-tools">${action('help','新手指南')}${action('lessons','章节演习')}${action('book','随身公式')}${action('gallery','棋子图鉴')}${action('forecast','来敌预报')}</div><h3>平板离线</h3><p id="offstate" class="download-state">${esc(offlineState)}</p>${window.COAST_PORTABLE?'<p class="small">这个文件可以直接断网运行。对局进度保存在当前浏览器。</p>':`<p class="small">联网打开后保存一次，再断网重开同一网址。iPad 可在 Safari 的分享菜单中添加到主屏幕。</p><div class="actions">${action('offline','保存到此设备')}<a class="button-link" download="潮线频站-六波自走棋.html" href="coast-portable.html">下载单文件离线版</a></div>`}<h3>棋盘与声音</h3><div class="menu-tools">${action('sound','声音 · '+(settings.sound?'开':'关'))}${action('quality','省电 · '+(settings.eco?'开':'关'))}${action('resetView','复位视角')}</div><div class="actions">${game.lesson?action('formal','回正式对局','','primary'):action('resetAsk','重新开局')}${action('close','回到棋盘')}</div>`);}
  function offlineText(s){offlineState=s;if(by('offstate'))by('offstate').textContent=s;}
  function activeWorker(reg){
    const worker=reg.installing||reg.waiting||reg.active;
    if(!worker)return Promise.reject();
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>finish(false),90000);
      function finish(ok){clearTimeout(timer);worker.removeEventListener('statechange',check);ok?resolve(worker):reject();}
      function check(){if(worker.state==='activated')finish(true);else if(worker.state==='redundant')finish(false);}
      worker.addEventListener('statechange',check);check();
    });
  }
  let saving=null;
  async function offline(){
    if(window.COAST_PORTABLE)return;
    if(saving)return saving;
    saving=(async()=>{
      try{
        if(!('serviceWorker'in navigator)||!window.isSecureContext)throw Error();
        const reg=await navigator.serviceWorker.register('./coast-sw.js',{scope:'./'});
        const sw=await activeWorker(reg);
        await new Promise((ok,fail)=>{const pipe=new MessageChannel(),timer=setTimeout(()=>{pipe.port1.close();fail();},90000);pipe.port1.onmessage=e=>{clearTimeout(timer);pipe.port1.close();e.data?.ok?ok():fail();};sw.postMessage({type:'cache-coast'},[pipe.port2]);});
        cached=true;offlineText('已可离线游玩 · 六波、立绘、3D 模型与公式均已保存');
      }catch{offlineText('此浏览器尚未缓存完成。可重试，或下载单文件离线版。');}
    })();
    try{return await saving;}finally{saving=null;}
  }
  function swapMode(which,newRun){close();use(which,newRun);render();if(game.phase==='result')result();else if(game.phase==='end')finish();else if(game.lesson)ribbon(`第 ${game.lesson} 章演习`,chapter(game.lesson).title);}
  function handle(b){const op=b.dataset.do,id=b.dataset.id,i=Number(b.dataset.i),ch=Number(b.dataset.ch);
    switch(op){
      case 'close':close();break;case 'menu':menu();break;case 'help':help();break;case 'forecast':forecast(game.wave);break;case 'forecastAt':forecast(i);break;case 'forecastNext':forecast(game.wave+1);break;
      case 'spec':intelIndex=i;rail();break;case 'intel':tab='intel';rail();break;case 'unit':tab='unit';rail();break;case 'bond':bondPage(id);break;case 'folio':folio(id);break;case 'book':library(ch);break;
      case 'gallery':popup('gallery','棋子图鉴',`<div class="gallery">${Object.entries(R.crew).map(([k,v])=>action('folio',`${bust(k)}<b>${v.name}</b>`,`data-id="${k}"`)).join('')}</div>`);break;
      case 'shop':if(game.phase==='prep'){shopOpen=!shopOpen;shop();overview();}break;case 'collapse':shopOpen=false;shop();overview();break;
      case 'buy':{const unit=R.buy(game,i);if(!unit)return;selected=unit.uid;formulaId=unit.id;save();render();audio('buy');signal(`${R.crew[unit.id].name}已到下方候补席`);break;}
      case 'refresh':if(R.refresh(game)){save();render();}break;case 'freeze':if(game.phase==='prep'){game.frozen=!game.frozen;save();shop();}break;
      case 'level':if(R.levelUp(game)){save();render();audio('level');ribbon(`升至 ${game.level} 本`,`${R.capacity(game)} 个上阵位${game.frozen?' · 已锁定招募栏':' · 新招募栏已到货'}`);}break;
      case 'manage':manage();break;case 'merge':if(R.merge(game,selected)){const u=R.locate(game,selected).unit;close();save();render();scene.upgrade(u.uid);ribbon(`${R.crew[u.id].name}升至 ${u.star} 星`);audio('merge');}break;
      case 'sell':if(R.sell(game,selected)){close();selected=null;tab='intel';save();render();}break;
      case 'launch':if(game.phase==='prep')begin();else if(game.phase==='result')result();else if(game.phase==='end')finish();else{paused=!paused;last=0;overview();}break;
      case 'speed':speed=speed===1?2:1;write('speed',speed);overview();break;
      case 'advance':if(R.advance(game)){close();save();intelIndex=0;selected=null;tab='intel';render();if(game.phase==='end')finish();}break;
      case 'lessons':lessonsPage();break;case 'lesson':{const l=chapter(ch);popup('lesson',l.title,`<div class="eyebrow">第 ${ch} 章 · 两波演习</div><p>${l.intro}</p><div class="formula">${l.formula}</div><p class="small">${l.exam}</p><div class="actions">${action('lessonStart','开始演习',`data-ch="${ch}"`,'primary')}${action('lessons','返回章节')}</div>`);break;}
      case 'lessonStart':swapMode('lesson-'+ch,true);break;case 'formal':swapMode('formal',false);break;case 'resetAsk':popup('confirm','重新出航',`<p>当前这局将结束。新一局从第一波、1 本、2 物资开始。</p><div class="actions">${action('again','重新出航','','primary')}${action('close','保留这一局')}</div>`);break;case 'again':swapMode('formal',true);break;
      case 'sound':settings.sound=!settings.sound;write('settings',settings);audio('buy');menu();break;case 'quality':settings.eco=!settings.eco;write('settings',settings);scene.quality(settings.eco?'eco':'high');menu();break;
      case 'resetView':scene.resetView();if(dialog.open)close();signal('已回到港口视角');break;case 'offline':offlineText(cached?'正在核对离线资源…':'正在保存离线资源…');offline();break;
    }
  }
  document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b&&!b.disabled)handle(b);});
  dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();});
  dialog.addEventListener('close',()=>{last=0;});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&shopOpen&&!dialog.open){shopOpen=false;shop();overview();}});
  function showGhost(uid,x,y){const g=by('dragGhost'),loc=R.locate(game,uid);if(!loc)return;g.textContent=R.crew[loc.unit.id].name;g.hidden=false;g.style.left=x+'px';g.style.top=y+'px';}
  function hitFrom(x,y){const rect=by('world').getBoundingClientRect();let best=null,bestD=Infinity;for(const z of ['field','bench']){for(let i=0;i<(z==='field'?R.capacity(game):6);i++){const p=scene.pad(z,i);const dx=Math.abs(x-rect.left-p.x),dy=y-rect.top-p.footY,dist=dx+Math.abs(dy+10)*.45;if(dx<Math.max(30,rect.width/(z==='field'?16:20))&&dy<24&&dy>Math.min(-43,p.headY-p.footY-12)&&dist<bestD){bestD=dist;best={z,i};}}}return best;}
  const pads=by('pads');pads.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-slot]');if(!b)return;drag={id:e.pointerId,z:b.dataset.zone,i:+b.dataset.slot,x:e.clientX,y:e.clientY,moving:false};pads.setPointerCapture?.(e.pointerId);e.preventDefault();});
  pads.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||game.phase!=='prep')return;const u=game[drag.z][drag.i];if(!u||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7&&!drag.moving)return;drag.moving=true;const r=by('world').getBoundingClientRect();showGhost(u.uid,e.clientX-r.left,e.clientY-r.top);});
  pads.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;by('dragGhost').hidden=true;const u=game[d.z][d.i];if(d.moving&&u){const hit=hitFrom(e.clientX,e.clientY);if(hit)move(u.uid,hit.z,hit.i);}else selectSlot(d.z,d.i);});pads.addEventListener('pointercancel',()=>{drag=null;by('dragGhost').hidden=true;});
  pads.addEventListener('click',e=>{if(e.detail===0){const b=e.target.closest('[data-slot]');if(b)selectSlot(b.dataset.zone,+b.dataset.slot);}});
  function canvasDrag(phase,zone,i,x,y,origin){const u=origin&&game[origin.zone]?.[origin.index];if(!u||game.phase!=='prep')return;if(phase==='start'||phase==='move')showGhost(u.uid,x,y);else{by('dragGhost').hidden=true;if(phase==='end'&&zone)move(u.uid,zone,i);}}
  use(mode);scene=window.CoastScene.mount(by('world'),{onView:drawPads,onSlot:selectSlot,onDrag:canvasDrag,quality:settings.eco?'eco':'high'});render();if(game.phase==='result')result();if(game.phase==='end')finish();requestAnimationFrame(loop);
  document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden)save();});window.addEventListener('pagehide',save);if(!window.COAST_PORTABLE)offline();
})();
