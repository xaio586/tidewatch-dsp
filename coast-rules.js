/* Rules shared by the match, shop, forecast and chapter practice. */
(() => {
  'use strict';
  const crew = {
    prism: {name:'分光员', fee:1, tool:'三棱镜', color:'#b96738', chapter:4, skill:'测出频率，给消谐员指路。', detail:'对每批输入做 DFT，找出最亮的频格。搭配蝶算员能更早读完同一批数据。', formula:'Δf = f<sub>s</sub> / N'},
    notch: {name:'消谐员', fee:1, tool:'谐振环', color:'#86669b', chapter:3, skill:'锁住一种频率，让干扰衰减。', detail:'每个环守住一个频率。和分光员联手后，选频 3 层能在战斗中改瞄，6 层能同时开两个环。', formula:'z<sub>0</sub> = e<sup>±jω₀</sup>'},
    clock: {name:'延迟员', fee:1, tool:'黄铜怀表', color:'#497977', chapter:2, skill:'留下前一次读数，供队友使用。', detail:'让织窗员同时取到首尾两端的样本。与接收员配合时可以取前后两次平均，适合慢变的信标。', formula:'y[n] = x[n−1]'},
    guard: {name:'接收员', fee:1, tool:'岸哨接收盾', color:'#977440', chapter:10, skill:'独立接收。两人同时观测可以降噪。', detail:'两位接收员会分别读取同一刻的信号，再合并读数。有用信号变化很快时，这样也能保住它的起落。', formula:'y[n] = (x₁[n] + x₂[n]) / 2'},
    fft: {name:'蝶算员', fee:2, tool:'蝶形运算架', color:'#4e7a94', chapter:5, skill:'用蝶形运算加快整批频谱计算。', detail:'把偶数位和奇数位分开计算，再交叉合并。与分光员共用结果，赶得上接连到港的数据批次。', formula:'X[k] = E[k] + W<sub>N</sub><sup>k</sup>O[k]'},
    fir: {name:'织窗员', fee:2, tool:'金线织框', color:'#648051', chapter:7, skill:'按系数加权，把对称的两端配成一对。', detail:'卷中的八个系数是 1、3、5、6、6、5、3、1。延迟员备齐样本后，四条乘法支路一次就能完成整批。', formula:'h[n] = h[7−n]'},
    lens: {name:'长窗员', fee:2, tool:'黄铜望远镜', color:'#567c8b', chapter:4, skill:'观察更长一段信号，分清靠近的频率。', detail:'采样率为 64 Hz。把实际观测记录从 16 点延长到 64 点，频格由 4 Hz 变为 1 Hz，代价是多等一些样本。', formula:'Δf = f<sub>s</sub> / N'},
    pole: {name:'极点师', fee:3, tool:'反馈星盘', color:'#52716c', chapter:8, skill:'稳定低通反馈，持续削弱高频干扰。', detail:'这枚棋子采用因果一阶低通，极点在 0.5，收敛域为 |z| > 0.5。高频干扰多时，反馈能持续发挥作用。', formula:'H(z) = 0.5 / (1−0.5z<sup>−1</sup>)'},
    codec: {name:'刻度员', fee:3, tool:'精密量尺', color:'#9d7891', chapter:11, skill:'提高小数位数，减小量化误差。', detail:'同一满量程内，从 3 位升级到 5 位，步长缩为四分之一。量化晶石最怕精细读数。', formula:'Δ = R / 2<sup>B</sup>'}
  };
  const foes = {
    mote:{name:'浮灯水母', tag:'固定频率', hue:'#5d9b99', text:'游得慢，频率固定。第一波一枚基础棋就能守住。', hint:'买两枚基础棋可立即养联动，也可以留一块提前买进阶棋。', hp:3, life:6.6, f:16},
    drift:{name:'变调鳐',tag:'途中换频',hue:'#946cab',text:'游到半程会换频，之前对准的环可能落空。',hint:'选频 3 层能改瞄。也可用低通或让其他棋子补上后半程。',hp:11,life:6.5,f:16},
    twins:{name:'双生海马',tag:'双频并进',hue:'#b67a5e',text:'金紫两路同时抵港，各有一个固定频率。',hint:'两位消谐员可一人守一个频率。选频 6 层后，一位就能展开双环。',hp:10,life:7.0,f:20},
    burst:{name:'梭光飞鱼',tag:'短时成批',hue:'#68899f',text:'几批数据接连抵港，留给每一批的计算时间很短。',hint:'分光员配蝶算员能赶上下一批。多一名接收员也能分担。',hp:7,life:4.7,f:20},
    mirror:{name:'镜纹扇贝',tag:'八项对称 FIR',hue:'#b18264',text:'八个系数首尾成对，每批只给四条乘法支路。',hint:'延迟员存好样本，织窗员把对称的两端合用一次乘法。',hp:14,life:7.7,f:16},
    noise:{name:'雾泡群',tag:'随机噪声',hue:'#648c77',text:'信标藏在起伏的噪声里。本波预告会标明信标变化快慢。',hint:'两位接收员同时读数。信标缓慢时，也可用延迟员取前后两次平均。',hp:12,life:7.1,f:12},
    reef:{name:'阶纹晶礁',tag:'定点精度',hue:'#8c7997',text:'微弱的输入落在量化台阶之间，粗刻度容易丢掉细节。',hint:'刻度员能减小量化步长。也可以派多名输出棋在到港前协作处理。',hp:13,life:8,f:24},
    boss:{name:'回声鲸',tag:'复合干扰',hue:'#486c84',text:'鲸鸣中途换频，还会有其他种类的来敌与它同时进港。',hint:'留一位能应付伴生来敌的队员。预告里的名单就是这局真正的来敌。',hp:33,life:11.4,f:20}
  };
  const bonds={select:{name:'选频',roles:['prism','notch'],how:'分光员认出目标，消谐员命中同一频率。',stages:['锁定一个频率','换频后可改瞄','每人同时开双环']},fft:{name:'蝶形',roles:['prism','fft'],how:'蝶算员和分光员共同读完一批数据。',stages:['加快频谱计算','两组数据并行','连续批次流水处理']},fold:{name:'对称配对',roles:['clock','fir'],how:'延迟员与织窗员完成一组首尾对称的卷积。',stages:['四组共用四个权重','两批交叠处理','并行吞吐再提高']},mean:{name:'同步观测',roles:['guard','guard'],how:'两名接收员在同一时刻独立测量，再合并结果。',stages:['双路平均','更快完成读数','并行接收更多批次']}};
  const levelCost=[0,2,4,6];
  const waveSupplies=[2,4,7,10,11,12],lessonSupplies=[5,8];
  function supplies(s,wave){return (s.lesson?lessonSupplies:waveSupplies)[wave]??0;}
  function levelPrice(s){return levelCost[s.level]??null;}
  function migrateEconomy(s){
    if(s.economy===2)return 0;
    const previous=s.lesson?(s.economy===1?[5,6]:[5,4]):(s.economy===1?[2,4,6,7,8,9]:[2,3,3,4,4,5]);
    let credit=0;
    if(s.phase!=='end')for(let w=1;w<=s.wave;w++)credit+=supplies(s,w)-previous[w];
    s.coins+=credit;s.economy=2;delete s.levelSince;
    return credit;
  }
  const capacity=state=>Math.min(5,state.level+1);
  function random(state){let x=state.rng>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;state.rng=x>>>0;return state.rng/4294967296;}
  function shuffled(state,items){const list=[...items];for(let i=list.length-1;i>0;i--){const j=Math.floor(random(state)*(i+1));[list[i],list[j]]=[list[j],list[i]];}return list;}
  function waveList(state,lesson){
    if(lesson)return [[lesson.fixture,lesson.fixture],Array(lesson.fixture==='twins'?4:3).fill(lesson.fixture)];
    const early=shuffled(state,['drift','twins']);const middle=shuffled(state,['mirror','noise']);
    const escorts=early[1]==='twins'?['twins','twins']:[early[1]];
    return [['mote','mote'],[early[0],early[0],'mote'],[middle[0],middle[0],'burst'],['burst','burst',early[1],early[1]],[middle[1],middle[1],'reef','reef'],['boss',...escorts,'burst',middle[0],'reef']];
  }
  function manifest(state,lesson){return waveList(state,lesson).map((list,w)=>{
    let at=.55,twinIndex=0;const entries=list.map((kind,i)=>{
      const species=foes[kind];const paired=kind==='twins'&&twinIndex++%2===1;
      if(i)at+=paired?0:kind==='burst'?.98:1.85;
      const f=kind==='twins'&&lesson?.ch===4?(w?(paired?15.5:14.5):(paired?12:10)):kind==='twins'?(paired?28:16):lesson?.ch===1&&w?20:kind==='burst'&&w>=3&&i%2?19:species.f;
      const endF=kind==='drift'||kind==='boss'?(f===16?24:28):f;
      return {id:`w${w}-${i}`,kind,lane:i%3,at,life:species.life+(lesson?.5:0),max:lesson?Math.max(3,Math.round(species.hp*(w?.82:.42))):Math.round(species.hp*(w===5?1.14:1)),f,endF,fast:kind==='noise'&&(w%2===0||i%2===1)};
    });return entries;});}
  function shopRoll(state,up=false){
    const choices=Object.keys(crew).filter(id=>crew[id].fee<=Math.min(3,state.level));const store=shuffled(state,choices).slice(0,4);
    if(up&&state.level<=3){const special=shuffled(state,choices.filter(id=>crew[id].fee===state.level))[0];if(special&&!store.includes(special))store[0]=special;}
    if(state.lesson){const chapter=(window.CoastLessons||[]).find(l=>l.ch===state.lesson);if(chapter)return chapter.shop.concat(store.filter(x=>!chapter.shop.includes(x))).slice(0,4);}
    return store;
  }
  function fresh(seed,lesson=null){
    const s={version:2,rng:(seed>>>0)||7007,seed:(seed>>>0)||7007,lesson:lesson?.ch||0,level:lesson?Math.max(...lesson.shop.map(k=>crew[k].fee)):1,wave:0,coins:lesson?lessonSupplies[0]:waveSupplies[0],hull:9,phase:'prep',field:Array(5).fill(null),bench:Array(6).fill(null),nextId:1,stacks:{select:0,fft:0,fold:0,mean:0},frozen:false,history:[],shop:[]};
    s.economy=2;s.waves=manifest(s,lesson);s.shop=lesson?shopRoll(s):['prism','notch','guard','clock'];return s;
  }
  function locate(s,uid){for(const zone of ['field','bench']){const index=s[zone].findIndex(v=>v?.uid===uid);if(index>=0)return {zone,index,unit:s[zone][index]};}return null;}
  function enabled(s,b){
    const members=s.field.filter(Boolean).map(v=>v.id);
    if(!bonds[b].roles.every(id=>{const i=members.indexOf(id);if(i<0)return false;members.splice(i,1);return true;}))return false;
    if(b==='mean'&&window.CoastGuide){
      const station=window.CoastGuide.station(s);
      if(station.ch===10)return station.instrument.evaluate(station.w,station.picks).processing.parallel;
    }
    return true;
  }
  function copies(s,id,star=1){return [...s.field,...s.bench].filter(u=>u&&u.id===id&&u.star===star);}
  // Old saves used two copies per upgrade. Keep their actual sale value on migration.
  function refund(u){return u.invested??crew[u.id].fee*2**(u.star-1);}
  function canBuy(s,id){return s.phase==='prep'&&!!crew[id]&&s.coins>=crew[id].fee&&(s.bench.includes(null)||copies(s,id).length>=2);}
  function combine(s,group,events){
    const [keeper,...spent]=group;
    keeper.invested=group.reduce((sum,u)=>sum+refund(u),0);
    keeper.star++;
    for(const u of spent){const src=locate(s,u.uid);if(src)s[src.zone][src.index]=null;}
    events.push({uid:keeper.uid,id:keeper.id,star:keeper.star,spent:spent.map(u=>u.uid)});
    return keeper;
  }
  function promoteTriples(s,events=[],ids=Object.keys(crew)){
    if(s.phase!=='prep')return events;
    for(const id of ids)for(let star=1;star<3;star++){
      const available=copies(s,id,star);
      while(available.length>=3)combine(s,available.splice(0,3),events);
    }
    return events;
  }
  function buy(s,index,events=[]){
    const id=s.shop[index];
    if(!canBuy(s,id))return;
    const unit={uid:'u'+s.nextId++,id,star:1},pair=copies(s,id);
    s.coins-=crew[id].fee;s.shop[index]=null;
    if(pair.length<2){s.bench[s.bench.indexOf(null)]=unit;return unit;}
    let keeper=combine(s,[pair[0],pair[1],unit],events);
    promoteTriples(s,events,[id]);
    for(const e of events)if(e.spent.includes(keeper.uid))keeper=locate(s,e.uid)?.unit||keeper;
    return keeper;
  }
  function deploy(s,uid,zone,index){if(s.phase!=='prep'||!['field','bench'].includes(zone)||!Number.isInteger(index)||index<0||index>=(zone==='field'?capacity(s):s.bench.length))return false;const from=locate(s,uid);if(!from)return false;const other=s[zone][index];s[from.zone][from.index]=other;s[zone][index]=from.unit;return true;}
  function levelUp(s){const cost=levelPrice(s);if(s.phase!=='prep'||cost===null||s.coins<cost)return false;s.coins-=cost;s.level++;if(!s.frozen)s.shop=shopRoll(s,true);return true;}
  function refresh(s){if(s.phase!=='prep'||s.coins<1)return false;s.coins--;s.frozen=false;s.shop=shopRoll(s);return true;}
  function sell(s,uid){if(s.phase!=='prep')return false;const v=locate(s,uid);if(!v)return false;s.coins+=refund(v.unit);s[v.zone][v.index]=null;return true;}
  function settle(s,outcome){if(s.phase!=='battle')return;s.stacks={...outcome.stacks};s.hull=Math.max(0,s.hull-outcome.damage);s.history.push({...outcome,wave:s.wave});s.phase='result';}
  function advance(s){if(s.phase!=='result')return false;if(s.wave===s.waves.length-1||s.hull===0){s.phase='end';return true;}s.coins+=income(s);s.wave++;s.phase='prep';if(!s.frozen)s.shop=shopRoll(s);s.frozen=false;return true;}
  function income(s){if(s.wave>=s.waves.length-1||s.hull===0)return 0;return supplies(s,s.wave+1);}
  function retry(s){
    const before=s.beforeWave;
    if(s.phase!=='result'||before?.wave!==s.wave||s.history.at(-1)?.wave!==s.wave)return false;
    s.history.pop();s.hull=before.hull;s.stacks={...before.stacks};s.phase='prep';delete s.beforeWave;return true;
  }
  window.CoastRules=Object.freeze({crew,foes,bonds,capacity,levelCost,levelPrice,migrateEconomy,supplies,enabled,locate,fresh,buy,canBuy,copies,promoteTriples,refund,deploy,levelUp,refresh,sell,settle,advance,income,retry});
})();
