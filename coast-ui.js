(() => {
  'use strict';
  const R=window.CoastRules,S=window.CoastSim,G=window.CoastGuide,lessons=window.CoastLessons,by=id=>document.getElementById(id),dialog=by('sheet');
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
  let cue=null,stationOpen=false,promotions=[],backpay=0;
  function loadGame(which){const data=read(which);if(data?.state?.version===2&&Array.isArray(data.state.waves)&&data.state.field?.length===5&&data.state.bench?.length===6){backpay=R.migrateEconomy(data.state);return data;}const l=which==='formal'?null:chapter(Number(which.split('-')[1]));return {state:R.fresh(seed(),l),time:0};}
  function save(){write(mode,{state:game,time:elapsed});write('mode',mode);}
  function use(which,newRun=false){if(game)save();mode=which;const rec=newRun?{state:R.fresh(seed(),which==='formal'?null:chapter(Number(which.split('-')[1]))),time:0}:loadGame(which);game=rec.state;cue=null;stationOpen=false;promotions=[];R.promoteTriples(game,promotions);elapsed=rec.time||0;selected=null;tab='intel';intelIndex=0;shopOpen=false;frontWave=game.wave;paused=false;battle=null;liveStacks=null;lastNote=-1;lastEffect=-1;last=0;lastDraw=-1;if(game.phase==='battle'){battle=S.simulate(game);elapsed=Math.min(elapsed,battle.duration);}save();}
  function signal(text){by('toast').textContent=text;clearTimeout(toastTimer);toastTimer=setTimeout(()=>by('toast').textContent='',2800);}
  function ribbon(title,small='',duration=1950){by('callout').innerHTML=`<span class="ribbon">${esc(title)}${small?`<small>${esc(small)}</small>`:''}</span>`;clearTimeout(ribbonTimer);ribbonTimer=setTimeout(()=>by('callout').replaceChildren(),duration);}
  function audio(kind){if(!settings.sound)return;try{soundContext??=new (window.AudioContext||window.webkitAudioContext)();if(soundContext.state==='suspended')soundContext.resume().catch(()=>{});const pitches={buy:[392,494],merge:[392,494,587,784],start:[294,440],hit:[430],result:[392,494,587],level:[330,440,660]}[kind]||[370];pitches.forEach((f,i)=>{const o=soundContext.createOscillator(),g=soundContext.createGain(),t=soundContext.currentTime+i*.09;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.034,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.19);o.connect(g);g.connect(soundContext.destination);o.start(t);o.stop(t+.21);});}catch{}}
  function popup(type,title,html){sheetType=type;by('sheetTitle').textContent=title;by('sheetBody').innerHTML=html;if(!dialog.open)dialog.showModal();dialog.scrollTop=0;}
  function close(){if(dialog.open)dialog.close();sheetType='';last=0;}
  function overview(){const phaseNames={prep:'整备',battle:'接战',result:'归港',end:'航程结束'};const total=game.waves.length;
    by('voyage').innerHTML=`<div class="voy-title">${game.lesson?`第 ${game.lesson} 章演习`:'第 '+(game.wave+1)+' / '+total+' 波'} · ${phaseNames[game.phase]}</div><div class="voy-dots" aria-hidden="true">${game.waves.map((_,i)=>`<i class="${i<game.wave?'done':i===game.wave?'current':''}"></i>`).join('')}</div>`;
    by('coins').textContent=game.coins;by('hull').textContent=game.hull;const up=R.levelPrice(game),prep=game.phase==='prep';
    by('level').innerHTML=`<div><strong>${game.level} 本</strong><small>在场 ${count(game.field)} / ${R.capacity(game)}</small></div>${up?action('level',`${icon('rank')}升本 · ${up}`,'title="'+(game.coins<up?'还差 '+(up-game.coins)+' 物资。':'')+'多开放 1 个战斗位。升到二本、三本、四本依次需 2、4、6 物资。" '+(!prep||game.coins<up?'disabled':'')):''}`;
    by('benchLabel').innerHTML=`候补席 <b>${count(game.bench)} / 6</b>`;
    by('shopBtn').disabled=!prep;by('shopBtn').setAttribute('aria-expanded',String(shopOpen));
    const launch=by('launchBtn');launch.disabled=prep&&!count(game.field);launch.textContent=prep?'开战':game.phase==='battle'?(paused?'继续':'暂停'):game.phase==='result'?'本波战报':'查看航程';
    let hint='';if(game.phase==='battle')hint=`<span id="liveNote">${battle?.result.reception?.ok?'灯塔已收到数据，准备支援。':'棋子正在拦截来敌。'}</span> ${action('speed',`${speed}×`,'aria-label="切换战斗速度"')}`;
    else if(prep){
      const nextPay=R.income(game),available=R.levelPrice(game);
      hint=(available===null?'五个战斗位已全部开放。':'升本后可上 '+(R.capacity(game)+1)+' 人。')+(nextPay?'下波补给 ＋'+nextPay+'，余额结转。':'本波是最后一次整备。');
    }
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
    by('intel').innerHTML=`<div class="eyebrow">${l?'第 '+l.ch+' 章演习 · ':''}第 ${game.wave+1} 波来敌</div><figure class="enemy-art">${thumb(chosen.id,true)}<span>× ${chosen.units.length}</span></figure><h2>${e.name}</h2><div class="tags"><span class="tag">${e.tag}</span><span class="tag">${freqDesc(chosen.units)}</span></div><p>${e.text}</p>${list.length>1?`<div class="rail-links">${list.map((v,i)=>action('spec',R.foes[v.id].name,`data-i="${i}"`,i===intelIndex?'on':'')).join('')}</div>`:''}<div class="chunk"><div class="eyebrow">本波接收任务</div><p class="small">${esc(G.objective(game))}</p></div><div class="rail-links">${action('forecast',icon('eye')+' 完整预报')}${game.phase==='prep'&&game.wave===0?action('help','怎么玩'):''}</div>`;
  }
  function forecast(w){frontWave=Math.max(0,Math.min(game.waves.length-1,w));const list=game.waves[frontWave];popup('forecast','来敌预报',`<div class="wave-picks">${game.waves.map((_,i)=>action('forecastAt',`第 ${i+1} 波 <small>＋${R.supplies(game,i)} 物资</small>`,`data-i="${i}"`,i===frontWave?'current':'')).join('')}</div><p class="forecast-pay">第 ${frontWave+1} 波整备补给 <b>＋${R.supplies(game,frontWave)} 物资</b> · 余额可以带到下一波。升到二本、三本、四本各花 2、4、6 物资。</p><div class="forecast-grid">${group(list).map(g=>{const v=R.foes[g.id];return `<article class="forecast-card">${thumb(g.id,true)}<div><h3>${v.name} × ${g.units.length}</h3><span class="tag">${freqDesc(g.units)}</span><p>${v.text}</p><p class="small">${v.hint}</p></div></article>`;}).join('')}</div><h3>入港顺序</h3><table class="receipt"><tbody>${list.map(e=>`<tr><td>${e.at.toFixed(1)} 秒</td><td>${R.foes[e.kind].name}</td><td>航道 ${e.lane+1}</td><td>${freqDesc([e])}</td></tr>`).join('')}</tbody></table>`);}
  function bonds(){
    const box=by('bonds'),stack=liveStacks||game.stacks;
    const active=Object.keys(R.bonds).filter(k=>R.enabled(game,k));
    box.hidden=!active.length;
    box.innerHTML=active.map(k=>{
      const bond=R.bonds[k],n=stack[k]||0,effect=bond.stages[n>=6?2:n>=3?1:0];
      return '<div class="bond-readout" role="listitem"><span class="bond-symbol" aria-hidden="true">'+({select:'◎',fft:'⋈',fold:'⇄',mean:'≈'})[k]+'</span><span><b>'+esc(bond.name)+' <em>'+n+' 层</em></b><small>'+esc(effect)+'</small></span></div>';
    }).join('');
  }
  function bondPage(key){const b=R.bonds[key],n=(liveStacks||game.stacks)[key];popup('bond','阵容联动',`<div class="wave-picks">${Object.entries(R.bonds).map(([k,v])=>action('bond',v.name,`data-id="${k}"`,k===key?'current':'')).join('')}</div><h3>${b.roles.map(k=>R.crew[k].name).join(' ＋ ')}</h3><p>${b.how}</p><span class="pill">${R.enabled(game,key)?'已上场':'等待搭档'} · ${n} 层</span><table class="receipt"><tbody>${[0,3,6].map((v,i)=>`<tr><th>${i?v+' 层':'成阵'}</th><td>${b.stages[i]}</td></tr>`).join('')}</tbody></table><p class="small">每次配合处理一名新目标积 1 层，每波每种联动最多积 2 层。换下搭档会暂停效果，本局已累积的层数保留。</p>`);}
  function drawPads(){if(!scene)return;const nodes=[];for(const z of ['field','bench'])game[z].forEach((u,i)=>{
    const max=z==='field'?R.capacity(game):6;if(i>=max)return;const pos=scene.pad(z,i);if(!pos)return;const height=Math.max(z==='field'?44:33,pos.footY-pos.headY),width=Math.max(z==='field'?53:45,Math.min((by('world').clientWidth||640)/(z==='field'?9:13),height*.87));
    const active=game.phase==='prep',free=active&&!u&&((selected&&z==='field')||(selected&&z==='bench'&&R.locate(game,selected)?.zone==='field'));
    const lab=u?`${R.crew[u.id].name}${u.star>1?' '+('★'.repeat(u.star)):''}`:z==='field'?`部署 ${i+1}`:'';
    nodes.push(`<button type="button" aria-label="${z==='field'?'战场':'候补'} ${i+1}，${u?R.crew[u.id].name+' '+u.star+' 星':'空位'}" data-zone="${z}" data-slot="${i}" class="pad ${z} ${u?'':'empty'} ${free?'available':''} ${u&&selected===u.uid?'chosen':''}" style="left:${pos.x}px;top:${pos.footY}px;height:${height}px;width:${width}px;${!active&&!u?'pointer-events:none':''}"><span>${lab}</span></button>`);
  });by('pads').innerHTML=nodes.join('');if(cue?.selector.startsWith('.pad'))by('pads').querySelector(cue.selector)?.classList.add('guide-target');}
  function syncScene(){scene?.sync({field:game.field,bench:game.bench,capacity:R.capacity(game),selected});drawPads();if(!battle)scene?.frame({time:0,foes:game.phase==='prep'?game.waves[game.wave].slice(0,1).map(e=>({id:'scout-'+e.id,kind:e.kind,lane:e.lane,p:.045,hp:e.max,max:e.max,frequency:e.f,progressDeath:0})):[],casts:[],upgrades:[]});}
  function shop(){by('game').classList.toggle('shop-open',shopOpen);const el=by('shop');el.hidden=!shopOpen;if(!shopOpen)return;
    const full=!game.bench.includes(null);el.innerHTML=`<div class="shop-head"><h2>招募</h2><div class="shop-tools">${action('freeze',game.frozen?'已锁定':'锁定',`aria-pressed="${game.frozen}"`)}${action('refresh','刷新 · 1',game.coins<1?'disabled':'')}${action('collapse','收起')}</div></div><div class="market">${game.shop.map((id,i)=>{
      if(!id)return '<div class="offer bought"><b>已招募</b><small>棋子已归队</small></div>';const c=R.crew[id],held=R.copies(game,id).length;return `<button type="button" class="offer" data-do="buy" data-i="${i}" aria-label="招募${c.name}，${c.fee}物资" ${R.canBuy(game,id)?'':'disabled'}>${bust(id)}<span class="price">${icon('crate')}${c.fee}</span><span class="desc"><b>${c.name}${held?`<span class="stock">${held>=2?'买下升星':'已有 1/3'}</span>`:''}</b><small>${c.skill}</small></span></button>`;}).join('')}</div>${full?'<p class="small">候补席已满。能立即合成的第三枚仍可招募。</p>':''}`;}
  function updateCoach(){
    document.querySelectorAll('.guide-target').forEach(el=>el.classList.remove('guide-target'));
    const card=by('coach');
    cue=settings.coach!==false&&!stationOpen?G.next(game,selected,shopOpen):null;
    card.hidden=!cue;
    if(!cue){card.replaceChildren();return;}
    card.innerHTML='<b>'+esc(cue.title)+'</b><small>'+esc(cue.why)+'</small>';
    document.querySelector(cue.selector)?.classList.add('guide-target');
  }
  function showPromotions(){
    if(backpay){signal('已按新补给表补发 '+backpay+' 物资');backpay=0;}
    if(!promotions.length||!scene)return;
    const survivors=new Map();
    for(const event of promotions)if(R.locate(game,event.uid))survivors.set(event.uid,event);
    promotions=[];
    const names=[];
    for(const e of survivors.values()){
      scene.upgrade(e.uid);names.push(R.crew[e.id].name+' '+e.star+' 星');
    }
    if(names.length){audio('merge');ribbon(names.join(' · '),'三枚同名同星棋自动合成',3800);}
  }
  function renderStation(changed){
    const panel=by('stationPanel'),button=by('instrumentBtn'),{ch,w,instrument,picks}=G.station(game);
    button.textContent=instrument.title+(battle?.result.reception?(battle.result.reception.ok?' · 已收到':' · 未达标'):'');
    button.setAttribute('aria-expanded',String(stationOpen));
    panel.hidden=!stationOpen;
    if(!stationOpen){panel.replaceChildren();return;}
    const top=changed?panel.scrollTop:0,openNotes=changed&&panel.querySelector('details')?.open;
    const status=instrument.evaluate(w,picks),prep=game.phase==='prep';
    const controls=instrument.controls.map((control,i)=>{
      const switches=control.options.map((v,j)=>action('tune',esc(v),'data-control="'+i+'" data-option="'+j+'" aria-pressed="'+(picks[i]===j)+'"'+(prep?'':' disabled'))).join('');
      return '<fieldset><legend>'+esc(control.label)+'</legend><div class="switches">'+switches+'</div></fieldset>';
    }).join('');
    const meters=status.bars.map(b=>'<div class="meter"><small>'+esc(b.name)+'</small><span><i style="width:'+Math.round(b.value*100)+'%"></i></span><b>'+esc(b.label)+'</b></div>').join('');
    const label=status.quality===1?'可接收 · 灯塔支援就绪':'调整中 · 观察输出';
    panel.innerHTML='<header><div><small>第 '+ch+' 章 · 接收台</small><h2 id="stationName">'+esc(instrument.title)+'</h2></div>'+action('stationClose',icon('close'),'aria-label="收起接收台"','icon-button')+'</header>'+
      '<p class="station-goal">'+esc(G.objective(game))+'</p><div class="station-plot">'+window.CoastPlots[ch](w,picks)+'</div>'+controls+
      '<div class="station-values" aria-live="polite"><b class="read-state '+(status.quality===1?'good':'')+'">'+label+'</b>'+meters+'</div>'+
      '<details'+(openNotes?' open':'')+'><summary>看指标与公式</summary><p>'+esc(instrument.setup(w))+'</p><p>'+esc(status.reading)+'</p><div class="station-math">'+status.why+'</div></details>'+
      '<p class="station-quota">'+(game.lesson?'两波都收好数据即完成演习。':'六波守住灯塔，并收好至少四份数据。')+'</p>'+
      '<div class="station-actions">'+(prep&&status.quality<1?action('stationHint','给我一个提示'):'')+action('stationClose','回到棋盘','','primary')+'</div><p id="tuneHelp" role="status"></p>';
    panel.scrollTop=top;
    if(changed)panel.querySelector('[data-control="'+changed.dataset.control+'"][data-option="'+changed.dataset.option+'"]')?.focus({preventScroll:true});
  }
  function render(){overview();rail();bonds();shop();syncScene();updateCoach();renderStation();by('fightbar').hidden=game.phase!=='battle';showPromotions();}
  function selectSlot(zone,i){const u=game[zone]?.[i];if(!u&&!selected)return;
    if(game.phase!=='prep'){if(u){selected=u.uid;formulaId=u.id;tab='unit';rail();}return;}
    const old=R.locate(game,selected);
    if(old&&u?.uid!==selected&&(old.zone!==zone||!u)&&!(u&&zone==='bench'&&old.zone==='field')){move(old.unit.uid,zone,i);return;}
    if(u){if(selected===u.uid&&tab==='unit'){manage();return;}selected=u.uid;formulaId=u.id;tab='unit';render();}
  }
  function move(uid,z,i){if(!z||!R.deploy(game,uid,z,i))return;const u=R.locate(game,uid).unit;selected=null;formulaId=u.id;shopOpen=false;save();render();signal(z==='field'?`${R.crew[u.id].name}已上场`:`${R.crew[u.id].name}已回到候补席`);}
  function begin(){if(game.phase!=='prep'||!count(game.field))return;shopOpen=false;stationOpen=false;selected=null;game.beforeWave={wave:game.wave,hull:game.hull,stacks:{...game.stacks}};tab='intel';game.phase='battle';elapsed=0;last=0;lastNote=-1;lastEffect=-1;lastDraw=-1;liveStacks={...game.stacks};battle=S.simulate(game);paused=false;save();render();scene.frame({...S.frame(battle,0),speed});audio('start');ribbon(`第 ${game.wave+1} 波进港`,group(game.waves[game.wave]).map(g=>R.foes[g.id].name).join(' · '));}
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
    const reception=r.reception,reading=reception?`<div class="reception ${reception.ok?'good':''}"><b>${reception.ok?'灯塔收到本波数据':'灯塔未能收好本波数据'} · ${esc(reception.title)}</b><p>${esc(reception.reading)}</p></div>`:'';
    popup('result',`第 ${r.wave+1} 波 · ${r.damage?'来敌已过港':'全数守住'}`,`<div class="results"><div><small>拦截</small><b>${r.clean} / ${r.total}</b></div><div><small>港防</small><b>${game.hull} / 9</b></div>${!final?`<div><small>下波补给</small><b>＋${R.income(game)}</b></div>`:''}</div>${reading}<p>${r.damage?`漏过${r.leaks.map(id=>R.foes[id].name).join('、')}，本波港防减少 ${r.damage}。`:'所有来敌都在灯塔前消散。'}</p><div class="tags">${Object.keys(r.earned).filter(k=>r.earned[k]).map(k=>`<span class="pill">${R.bonds[k].name} ＋${r.earned[k]} · 共 ${r.stacks[k]} 层</span>`).join('')}</div>${l?`<details><summary>这一波的公式与卷面考点</summary><p>${l.tips[game.wave]}</p><div class="formula">${l.formula}</div><p class="small">${l.exam}</p></details>`:''}<div class="actions">${reception&&!reception.ok&&game.beforeWave?.wave===game.wave?action('retry','回整备再调一次','','primary'):''}${action('advance',final?'查看航程':'进入下一波','',reception&&!reception.ok?'':'primary')}${!final?action('forecastNext','先看下波来敌'):''}</div>`);}
  function finish(){const score=G.summary(game),won=score.won;const kills=game.history.reduce((a,v)=>a+v.clean,0);popup('end',game.lesson?(won?'章节接收完成':'章节演习记录'):won?'六波守港成功':game.hull?'守住灯塔 · 接收未达标':'港防耗尽',`<div class="results"><div><small>完成波次</small><b>${game.history.length} / ${game.waves.length}</b></div><div><small>成功拦截</small><b>${kills}</b></div><div><small>剩余港防</small><b>${game.hull}</b></div></div><p>${score.measured?`收到 ${score.passed} / ${score.measured} 份数据，本次目标 ${score.required} 份。`:''}</p><table class="receipt"><thead><tr><th>波次</th><th>拦截</th><th>接收</th><th>新积联动</th></tr></thead><tbody>${game.history.map((r,i)=>`<tr><td>第 ${i+1} 波</td><td>${r.clean} / ${r.total}</td><td>${r.reception?(r.reception.ok?'收到':'未收到'):'—'}</td><td>${Object.keys(r.earned).filter(k=>r.earned[k]).map(k=>R.bonds[k].name+' +'+r.earned[k]).join('、')||'—'}</td></tr>`).join('')}</tbody></table><div class="actions">${game.lesson?action('formal','回正式对局','','primary')+action('lessons','选一章演习'):action('again','重新出航','','primary')+action('lessons','章节演习')}</div>`);}
  function manage(){
    const f=R.locate(game,selected);if(!f)return;
    const u=f.unit,c=R.crew[u.id],held=R.copies(game,u.id,u.star).length;
    const progress=u.star===3?'已到三星。':'场上和候补席共有 '+held+' / 3 枚'+u.star+'星'+c.name+'。集齐第三枚会自动升到 '+(u.star+1)+' 星，优先保留场上的棋子。';
    popup('manage',c.name+' · '+'★'.repeat(u.star),'<div class="folio">'+thumb(u.id)+'<div><div class="eyebrow">'+(f.zone==='field'?'战场':'候补席')+' '+(f.index+1)+' · '+c.tool+'</div><p>'+c.detail+'</p><div class="formula">'+c.formula+'</div><h3>升星</h3><p>'+progress+'</p><p class="small">每多一星，单次处理量增加基础值的 65%。</p><div class="actions">'+action('sell','遣返 · '+R.refund(u),game.phase==='prep'?'':'disabled')+'</div></div></div>');
  }
  function folio(id){const c=R.crew[id];popup('folio',`${c.name} · ${c.tool}`,`<div class="folio">${thumb(id)}<div><span class="pill">${c.fee} 物资</span><h3>上场作用</h3><p>${c.detail}</p><div class="formula">${c.formula}</div><p class="small">${Object.values(R.bonds).filter(b=>b.roles.includes(id)).map(b=>b.name+' · '+b.how).join('<br>')}</p><div class="actions">${action('book','本章公式',`data-ch="${c.chapter}"`)}${action('gallery','棋子图鉴')}</div></div></div>`);}
  function library(ch=0){const cards=window.AtlasFormulaCards||[],chs=[...new Set(cards.map(v=>v.chapter))].sort((a,b)=>a-b);popup('book','随身公式册',`<div class="book-filters"><select aria-label="公式章节" id="bookCh"><option value="all">所有章节</option>${chs.map(n=>`<option value="${n}" ${ch===n?'selected':''}>${n?'第 '+n+' 章':'绪论'}</option>`).join('')}</select><input type="search" id="bookFind" placeholder="搜索 DFT、ROC、巴特沃斯…" aria-label="搜索公式"></div><div id="formulas"></div>`);if(!ch)by('bookCh').value='all';
    const refresh=()=>{const norm=s=>s.toLowerCase().replace(/巴特沃[斯思]|butterworth/gi,'butter').replace(/切比雪[夫甫弗]|cheby(shev)?/gi,'cheby').replace(/\s+/g,'');const q=norm(by('bookFind').value),sel=by('bookCh').value;
      const matched=cards.filter(c=>(sel==='all'||String(c.chapter)===sel)&&(!q||norm([c.title,c.lesson,c.source,...c.rows.flat()].join(' ')).includes(q)));by('formulas').innerHTML=`<p class="small">${matched.length} 个主题 · 按课件顺序</p>`+matched.map(c=>`<details class="formula-card"><summary>${c.chapter?'第 '+c.chapter+' 章':'绪论'} · ${esc(c.title)}</summary><p class="small">${esc(c.source)}</p>${c.rows.map(r=>`<article><b>${r[0]}</b><div>${r[1]}</div><p>${r[2]}</p></article>`).join('')}</details>`).join('');};refresh();by('bookCh').onchange=by('bookFind').oninput=refresh;}
  function help(){popup('help','第一次出航','<ol class="step-list"><li><b>招募一枚棋子。</b> 跟着棋盘上的金色指引点「招募」，再点被标出的角色卡。</li><li><b>让它上场。</b> 下排圆台是候补席。把小人拖到上排绿色战斗位，也可以依次点小人和绿台。</li><li><b>试一下接收机。</b> 点战场右上方的仪器，拨动开关就会看到输出。设置达标，灯塔收到这一波的数据，并给棋子一次支援。开战后棋子自动拦截来敌。</li><li><b>升本与升星。</b> 1 本能上两个，2 本能上三个。升到二本、三本、四本固定花 2、4、6 物资。场上与候补席合计三枚同名同星棋会自动升星。</li><li><b>补给。</b> 正式六波依次发 2、4、7、10、11、12 物资。上一波余额全部结转。章节演习首波发 5，第二波发 8。</li><li><b>怎样赢。</b> 守住灯塔，正式六波收好至少四份数据。章节演习收好两份。错过的数据可在当波战报里返回重调。</li></ol><div class="actions">'+action('close','回到棋盘','','primary')+action('lessons','按章节练习')+'</div>');}
  function lessonsPage(){popup('lessons','章节演习',`<p>每章两波，守住灯塔并收到两份数据。选一章可以先看要操纵哪台仪器。</p><div class="course-list">${lessons.map(l=>action('lesson',`<small>第 ${l.ch} 章</small><b>${esc(window.CoastInstruments[l.ch].title)}</b>`,`data-ch="${l.ch}"`)).join('')}</div>`);}
  function menu(){popup('menu','航海手册',`<div class="menu-tools">${action('help','新手指南')}${action('lessons','章节演习')}${action('book','随身公式')}${action('gallery','棋子图鉴')}${action('bond','联动图鉴','data-id="select"')}${action('forecast','来敌预报')}</div><h3>平板离线</h3><p id="offstate" class="download-state">${esc(offlineState)}</p>${window.COAST_PORTABLE?'<p class="small">这个文件可以直接断网运行。对局进度保存在当前浏览器。</p>':`<p class="small">联网打开后保存一次，再断网重开同一网址。iPad 可在 Safari 的分享菜单中添加到主屏幕。</p><div class="actions">${action('offline','保存到此设备')}<a class="button-link" download="潮线频站-六波自走棋.html" href="coast-portable.html">下载单文件离线版</a></div>`}<h3>棋盘与声音</h3><div class="menu-tools">${action('coachToggle','棋盘指引 · '+(settings.coach===false?'关':'开'))}${action('sound','声音 · '+(settings.sound?'开':'关'))}${action('quality','省电 · '+(settings.eco?'开':'关'))}${action('resetView','复位视角')}</div><div class="actions">${game.lesson?action('formal','回正式对局','','primary'):action('resetAsk','重新开局')}${action('close','回到棋盘')}</div>`);}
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
  function swapMode(which,newRun){close();use(which,newRun);render();if(game.phase==='result')result();else if(game.phase==='end')finish();else if(game.lesson&&!by('callout').textContent)ribbon(`第 ${game.lesson} 章演习`,chapter(game.lesson).title);}
  function handle(b){const op=b.dataset.do,id=b.dataset.id,i=Number(b.dataset.i),ch=Number(b.dataset.ch);
    switch(op){
      case 'close':close();break;case 'menu':menu();break;case 'help':help();break;case 'forecast':forecast(game.wave);break;case 'forecastAt':forecast(i);break;case 'forecastNext':forecast(game.wave+1);break;
      case 'spec':intelIndex=i;rail();break;case 'intel':tab='intel';rail();break;case 'unit':tab='unit';rail();break;case 'bond':bondPage(id);break;case 'folio':folio(id);break;case 'book':library(ch);break;
      case 'gallery':popup('gallery','棋子图鉴',`<div class="gallery">${Object.entries(R.crew).map(([k,v])=>action('folio',`${bust(k)}<b>${v.name}</b>`,`data-id="${k}"`)).join('')}</div>`);break;
      case 'shop':if(game.phase==='prep'){stationOpen=false;shopOpen=!shopOpen;render();}break;case 'collapse':shopOpen=false;render();break;
      case 'buy':{const unit=R.buy(game,i,promotions);if(!unit)break;selected=unit.uid;formulaId=unit.id;const promoted=promotions.length>0;if(promoted)shopOpen=false;save();render();if(!promoted){audio('buy');signal(R.crew[unit.id].name+'已到下方候补席');}break;}
      case 'refresh':if(R.refresh(game)){save();render();}break;case 'freeze':if(game.phase==='prep'){game.frozen=!game.frozen;save();shop();updateCoach();}break;
      case 'level':if(R.levelUp(game)){save();render();audio('level');ribbon(`升至 ${game.level} 本`,`${R.capacity(game)} 个上阵位${game.frozen?' · 已锁定招募栏':' · 新招募栏已到货'}`);}break;
      case 'manage':manage();break;
      case 'sell':if(R.sell(game,selected)){close();selected=null;tab='intel';save();render();}break;
      case 'launch':if(game.phase==='prep')begin();else if(game.phase==='result')result();else if(game.phase==='end')finish();else{paused=!paused;last=0;overview();}break;
      case 'speed':speed=speed===1?2:1;write('speed',speed);overview();break;
      case 'advance':if(R.advance(game)){close();stationOpen=false;R.promoteTriples(game,promotions);save();intelIndex=0;selected=null;tab='intel';render();if(game.phase==='end')finish();}break;
      case 'lessons':lessonsPage();break;case 'lesson':{const l=chapter(ch);popup('lesson',l.title,`<div class="eyebrow">第 ${ch} 章 · 两波演习</div><p>${l.intro}</p><h3>${esc(window.CoastInstruments[ch].title)}</h3><p>${esc(G.objective({lesson:ch,wave:0}))}</p><div class="formula">${l.formula}</div><p class="small">${l.exam}</p><div class="actions">${action('lessonStart','开始演习',`data-ch="${ch}"`,'primary')}${action('lessons','返回章节')}</div>`);break;}
      case 'lessonStart':swapMode('lesson-'+ch,true);break;case 'formal':swapMode('formal',false);break;case 'resetAsk':popup('confirm','重新出航',`<p>当前这局将结束。新一局从第一波、1 本、2 物资开始。</p><div class="actions">${action('again','重新出航','','primary')}${action('close','保留这一局')}</div>`);break;case 'again':swapMode('formal',true);break;
      case 'station':stationOpen=!stationOpen;shopOpen=false;shop();overview();updateCoach();renderStation();break;
      case 'stationClose':stationOpen=false;renderStation();updateCoach();by('instrumentBtn').focus({preventScroll:true});break;
      case 'stationHint':{const h=G.hint(game);if(h){by('tuneHelp').textContent=h.text;by('stationPanel').querySelector('[data-control="'+h.control+'"][data-option="'+h.option+'"]')?.classList.add('suggested');}break;}
      case 'tune':if(G.adjust(game,Number(b.dataset.control),Number(b.dataset.option))){save();bonds();updateCoach();renderStation(b);}break;
      case 'coachToggle':settings.coach=settings.coach===false;write('settings',settings);updateCoach();menu();break;
      case 'retry':if(R.retry(game)){close();stationOpen=true;R.promoteTriples(game,promotions);save();render();}break;
      case 'sound':settings.sound=!settings.sound;write('settings',settings);audio('buy');menu();break;case 'quality':settings.eco=!settings.eco;write('settings',settings);scene.quality(settings.eco?'eco':'high');menu();break;
      case 'resetView':scene.resetView();if(dialog.open)close();signal('已回到港口视角');break;case 'offline':offlineText(cached?'正在核对离线资源…':'正在保存离线资源…');offline();break;
    }
  }
  document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b&&!b.disabled)handle(b);});
  dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();});
  dialog.addEventListener('close',()=>{last=0;});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open&&(shopOpen||stationOpen)){shopOpen=false;stationOpen=false;render();}});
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
