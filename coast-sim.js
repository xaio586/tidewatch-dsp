/* Combat runs on a fixed clock. The 3D view replays these exact cast and hit times. */
(() => {
  'use strict';
  const R=window.CoastRules,step=.08,travel=.48,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const cooldown={prism:1.37,notch:1.14,guard:1.08,clock:1.28,fft:1.05,fir:1.52,lens:1.6,pole:1.34,codec:1.2};
  const freqAt=(e,t)=>t-e.at>=e.life*.49?e.endF:e.f;
  const spectra=new Map();
  function fft(values){
    if(values.length===1)return [[values[0],0]];
    const e=fft(values.filter((_,i)=>i%2===0)),o=fft(values.filter((_,i)=>i%2===1)),out=Array(values.length);
    for(let k=0;k<e.length;k++){const a=-2*Math.PI*k/values.length,re=Math.cos(a)*o[k][0]-Math.sin(a)*o[k][1],im=Math.sin(a)*o[k][0]+Math.cos(a)*o[k][1];out[k]=[e[k][0]+re,e[k][1]+im];out[k+e.length]=[e[k][0]-re,e[k][1]-im];}return out;
  }
  function measure(f,n,fast){
    const key=[f,n,fast].join('/');if(spectra.has(key))return spectra.get(key);
    const x=Array.from({length:n},(_,i)=>Math.cos(2*Math.PI*f*i/64)+.23*Math.cos(2*Math.PI*8*i/64));
    const bins=fast?fft(x):x.map((_,k)=>x.reduce(([re,im],v,i)=>{const a=-2*Math.PI*k*i/n;return [re+v*Math.cos(a),im+v*Math.sin(a)];},[0,0]));
    let peak=0,max=-1;for(let k=0;k<=n/2;k++){const mag=Math.hypot(...bins[k]);if(mag>max){peak=k;max=mag;}}
    const result=peak*64/n;spectra.set(key,result);return result;
  }
  function fold(x){const h=[1,3,5,6];return h.reduce((v,w,i)=>v+w*(x[i]+x[7-i]),0);}
  function sample(seed,n,channel,fast){let v=(seed^Math.imul(n+27,374761393)^Math.imul(channel+5,668265263))>>>0;v=Math.imul(v^(v>>>13),1274126177);const noise=((v^(v>>>16))>>>0)/4294967296-.5;return (fast?(n%2?-1:1):1)+noise;}
  function simulate(s){
    const foes=s.waves[s.wave].map(e=>({...e,hp:e.max,hits:[],finish:null,leak:false,mark:null,reserved:0}));
    const crew=s.field.filter(Boolean).map((u,i)=>({...u,ready:.62+i*.085,locks:[]}));
    const guide=window.CoastGuide,station=guide&&!(s.phase==='battle'&&!s.beforeWave)?guide.station(s):null;
    const reading=station?.instrument.evaluate(station.w,station.picks);
    const reception=reading?{ch:station.ch,w:station.w,title:station.instrument.title,ok:reading.quality===1,quality:reading.quality,reading:reading.reading}:null;
    const operators={1:['prism'],2:['clock','guard'],3:['pole','clock'],4:['prism','lens'],5:['fft','prism'],6:['notch'],7:['fir','clock'],8:['pole','notch'],10:['guard'],11:['codec','guard']};
    const processedBy=u=>station&&operators[station.ch].includes(u.id);
    let supportReady=Boolean(reception?.ok);
    const count=id=>crew.filter(u=>u.id===id).length;
    const stacks={...s.stacks},earned={select:0,fft:0,fold:0,mean:0},seen=new Set(),casts=[],notes=[],stackEvents=[],pending=[],kills={},operations={};
    const note=(t,msg)=>notes.push({t,msg});
    function grant(b,e,t){const k=b+e.id;if(seen.has(k)||earned[b]>=2||stacks[b]>=6)return;seen.add(k);earned[b]++;stacks[b]++;stackEvents.push({t,b,n:stacks[b]});if([3,6].includes(stacks[b]))note(t,`${R.bonds[b].name} ${stacks[b]} 层 · ${R.bonds[b].stages[stacks[b]===3?1:2]}`);}
    function priority(a,b,t){return (a.at+a.life-t)-(b.at+b.life-t);}
    function fire(u,e,t,amount,kind,tip,bond,layer=1){
      const event={key:'c'+casts.length,at:t,uid:u.uid,role:u.id,targetId:e.id,kind,layer};casts.push(event);
      if(processedBy(u)&&kind!=='support'){
        amount=Math.min(1,amount)+Math.max(0,amount-1)*clamp(reading.processing.efficiency,0,1);
        tip=R.crew[u.id].name+' · '+reading.reading;
        if(bond==='mean'&&!reading.processing.parallel&&station.ch===10)bond=null;
      }
      const value=amount*(1+(u.star-1)*.65);e.reserved+=value;pending.push({due:t+travel,e,value,u,tip,bond});
      operations[u.id]=(operations[u.id]||0)+1;
    }
    const end=Math.max(...foes.map(e=>e.at+e.life))+1.1;
    for(let tick=0;tick<=Math.ceil(end/step);tick++){
      const t=tick*step;
      while(pending.length&&pending[0].due<=t+1e-6){const {e,value,u,tip,bond}=pending.shift();e.reserved=Math.max(0,e.reserved-value);if(e.finish!==null)continue;
        const before=e.hp;e.hp=Math.max(0,e.hp-value);e.hits.push({t,hp:e.hp});if(tip)note(t,tip);if(bond&&before>e.hp)grant(bond,e,t);
        if(e.hp<.001){e.hp=0;e.finish=t;kills[u.id]=(kills[u.id]||0)+1;}
      }
      for(const e of foes)if(e.finish===null&&t>=e.at+e.life){e.finish=t;e.leak=true;note(t,`${R.foes[e.kind].name}抵港 · 港防受损`);}
      if(supportReady&&t>=1.6&&crew.length){
        const target=foes.find(e=>e.at<=t&&e.finish===null&&e.hp-e.reserved>.01);
        if(target){supportReady=false;fire(crew[0],target,t,2,'support','灯塔收到数据 · 支援 '+R.crew[crew[0].id].name+' 追加一次消波',null);}
      }
      for(const u of crew){
        if(u.ready>t)continue;
        const alive=foes.filter(e=>e.at<=t&&e.finish===null&&e.hp-e.reserved>.01).sort((a,b)=>priority(a,b,t));
        if(!alive.length)continue;
        const id=u.id;let e=alive[0],rest=cooldown[id],base=1.2,tip='',bond=null;
        if(processedBy(u)&&reading.processing.beats)rest*=reading.processing.beats;
        const pick=kind=>alive.find(v=>v.kind===kind)||e;
        if(id==='prism'){
          e=alive.find(v=>v.mark!==freqAt(v,t))||e;const n=count('lens')?64:16;e.mark=measure(freqAt(e,t),n,!!count('fft'));
          if(station?.ch===1){
            const fs=reading.processing.sampleRate;
            e.mark=Math.abs(((freqAt(e,t)+fs/2)%fs+fs)%fs-fs/2);
          }
          if(s.lesson===4&&station?.ch===4){const peaks=reading.processing.peaks.filter(Number.isFinite);if(peaks.length)e.mark=peaks.reduce((a,b)=>Math.abs(a-e.f)<Math.abs(b-e.f)?a:b);else e.mark=null;}
          if(count('fft')){rest*=stacks.fft>=6?.49:stacks.fft>=3?.56:.68;bond='fft';}
          if(n===64)rest*=1.14;tip=`${R.crew[id].name}读到 ${e.mark} Hz${count('fft')?' · 蝶形合并完成':''}`;base=1.28;
        }else if(id==='notch'){
          const partners=crew.filter(v=>v.id==='notch'&&v.uid!==u.uid),taken=partners.flatMap(v=>v.locks);
          if(!u.locks.length){const free=alive.find(v=>!taken.includes(freqAt(v,t)));if(!free&&partners.length){u.ready=t+.16;continue;}u.locks=[freqAt(free||e,t)];}
          const marked=alive.filter(v=>v.mark===freqAt(v,t));
          const desired=marked.find(v=>!u.locks.includes(v.mark)&&!taken.includes(v.mark));
          if(stacks.select>=6&&count('prism')&&desired&&u.locks.length<2)u.locks.push(desired.mark);
          else if(stacks.select>=3&&count('prism')&&desired&&!alive.some(v=>u.locks.includes(freqAt(v,t)))){u.locks[0]=desired.mark;tip=`改瞄 ${desired.mark} Hz`;}
          let hit=false;for(const f of u.locks){const match=alive.find(v=>freqAt(v,t)===f);if(!match)continue;hit=true;
            const pair=count('prism')&&match.mark===f;fire(u,match,t,pair?4.1:2.5,'notch',tip||`${f} Hz 陷波${u.locks.length===2?' · 双环':''}`,pair?'select':null,u.locks.length);}
          if(!hit){fire(u,e,t,.56,'pulse','频率偏离锁定中心 · 岸炮补位',null);}u.ready=t+rest;continue;
        }else if(id==='fft'){
          e=pick('burst');base=e.kind==='burst'?3.4:1.32;tip=e.kind==='burst'?'偶、奇两组蝶形合并 · 一批数据已读完':'';
        }else if(id==='fir'){
          e=pick('mirror');const paired=!!count('clock');base=e.kind==='mirror'?(paired?7.2:3.1):1.5;
          if(e.kind==='mirror'){const x=[1,0,2,1,0,2,1,0];tip=`八项卷积输出 ${fold(x)} · ${paired?'首尾配对，四条乘法支路':'直接结构，分两次处理'}`;if(paired){bond='fold';rest*=stacks.fold>=6?.54:stacks.fold>=3?.71:.88;}}
        }else if(id==='guard'){
          e=pick('noise');const dual=count('guard')>=2&&(station?.ch!==10||reading.processing.parallel),rolling=!!count('clock');base=e.kind==='noise'?(dual?3.7:rolling&&!e.fast?3.1:1.15):1.45;
          const n=Math.floor(t*2),read=sample(s.seed,n,0,e.fast);
          if(dual){bond='mean';rest*=stacks.mean>=6?.56:stacks.mean>=3?.76:1;const second=sample(s.seed,n,1,e.fast);tip=`同刻两次独立读数 ${read.toFixed(2)}、${second.toFixed(2)} · 平均 ${((read+second)/2).toFixed(2)}`;}
          else if(rolling&&e.kind==='noise'){const prev=sample(s.seed,n-1,0,e.fast);tip=`前后两拍 ${prev.toFixed(2)}、${read.toFixed(2)} · 平均 ${((prev+read)/2).toFixed(2)}`;}
          else if(e.kind==='noise')tip=`接收员本次读到 ${read.toFixed(2)} · ${e.fast?'快变':'慢变'}信标`;
        }else if(id==='pole'){
          const gain=.5/Math.sqrt(1.25-Math.cos(2*Math.PI*freqAt(e,t)/64));base=1.2+4.4*(1-gain);tip=`稳定低通 · 此频率幅度保留 ${Math.round(gain*100)}%`;
        }else if(id==='codec'){
          e=pick('reef');base=e.kind==='reef'?6.1:1.65;tip=e.kind==='reef'?'输入 0.13 和 0.17 · 5 位舍入分别读为 0.125 和 0.1875':'';
        }else if(id==='lens'){
          e=alive.find(v=>freqAt(v,t)%4!==0)||pick('burst');base=freqAt(e,t)%4!==0?3.5:1.35;tip='观察 64 个实际样本 · 频格间距 1 Hz';
        }else if(id==='clock'){
          const n=Math.floor(t*2),samples=[1,0,2,1,0,2,1,0];base=1.14;tip=`当前读到 ${samples[n%8]} · 延迟员留存上一拍 ${samples[(n+7)%8]}`;
        }
        fire(u,e,t,base,'skill',tip,bond);u.ready=t+rest;
      }
      if(foes.every(e=>e.finish!==null))break;
    }
    const leaks=foes.filter(e=>e.leak),damage=leaks.reduce((n,e)=>n+(e.kind==='boss'?3:1),0),duration=Math.max(...foes.map(e=>e.finish??end))+.95;
    const result={clean:foes.length-leaks.length,total:foes.length,damage,stacks,earned,kills,operations,leaks:leaks.map(e=>e.kind)};
    if(reception)result.reception=reception;
    return {foes,casts,notes,stackEvents,duration,result,initial:{...s.stacks}};
  }
  function frame(b,t){
    const foes=b.foes.filter(e=>t>=e.at&&(e.finish===null||t<e.finish+(e.leak?.17:.77))).map(e=>{
      let hp=e.max;for(const hit of e.hits){if(hit.t>t)break;hp=hit.hp;}
      return {id:e.id,kind:e.kind,lane:e.lane,p:clamp((Math.min(t,e.finish??t)-e.at)/e.life,0,1),hp,max:e.max,frequency:freqAt(e,t),progressDeath:!e.leak&&e.finish!==null&&t>=e.finish?clamp((t-e.finish)/.74,.001,1):0};});
    return {time:t,foes,casts:b.casts.filter(c=>c.at<=t&&c.at+1.15>t).map(c=>({...c,age:t-c.at})),upgrades:[]};
  }
  window.CoastSim=Object.freeze({simulate,frame,measure,fold,freqAt});
})();
