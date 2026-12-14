/* The board coach follows the real shop, bench, deployment and receiver settings. */
(() => {
  'use strict';
  const R=window.CoastRules;
  const crews={
    1:[['prism','notch'],['prism','notch','guard']],
    2:[['guard'],['guard','clock']],3:[['clock'],['clock','pole']],
    4:[['prism'],['prism','lens']],5:[['prism'],['prism','fft']],
    6:[['notch'],['notch','prism']],7:[['clock'],['clock','fir']],
    8:[['notch'],['notch','pole']],10:[['guard','guard'],['guard','clock']],
    11:[['guard'],['guard','codec']]
  };
  const observations={
    1:'让接收机分开信标和干扰。',2:'把参考回波推迟到同一拍，再相减。',3:'看看同一个分式可以展开成哪一边的序列。',
    4:'让两根谱线真正分开。',5:'给偶、奇两路接线，在运算预算内得到正确的频谱。',
    6:'观察信标和干扰经过陷波器后分别还剩多少。',7:'把两端的抽头配对，然后看输出和乘法支路数。',
    8:'用实测衰减检查低通滤波器的设计。',10:'同时看有用信标的幅度和剩下的噪声方差。',
    11:'调量程和位数，观察两个输入会不会落在同一格。'
  };
  const chapterByFoe={mote:1,twins:4,drift:6,burst:5,mirror:7,noise:10,reef:11,boss:8};
  function station(s){
    const ch=s.lesson||chapterByFoe[s.waves[s.wave][0].kind],w=s.lesson?s.wave:Number(s.wave>=3);
    const instrument=window.CoastInstruments[ch],picks=s.tuning?.[s.wave]||instrument.defaults;
    return {ch,w,instrument,picks};
  }
  function readout(s){const {instrument,w,picks}=station(s);return instrument.evaluate(w,picks);}
  function adjust(s,control,option){
    if(s.phase!=='prep')return false;
    const {instrument,picks}=station(s);
    if(!Number.isInteger(option)||instrument.controls[control]?.options[option]===undefined)return false;
    s.tuning??={};s.tuning[s.wave]=[...picks];s.tuning[s.wave][control]=option;return true;
  }
  const recipes=new Map();
  function hint(s){
    const {ch,w,instrument,picks}=station(s),key=ch+'-'+w;
    if(!recipes.has(key)){
      let sets=[[]];
      for(const c of instrument.controls)sets=sets.flatMap(p=>c.options.map((_,i)=>[...p,i]));
      recipes.set(key,sets.filter(p=>instrument.evaluate(w,p).quality===1));
    }
    const distance=p=>p.reduce((n,v,i)=>n+Number(v!==picks[i]),0);
    const best=recipes.get(key).reduce((a,p)=>!a||distance(p)<distance(a)?p:a,null);
    if(!best)return null;
    const i=best.findIndex((v,i)=>v!==picks[i]);
    return i<0?null:{control:i,option:best[i],text:'试试把「'+instrument.controls[i].label+'」调到「'+instrument.controls[i].options[best[i]]+'」，观察下方读数。'};
  }
  function goals(s,ch){
    if(s.lesson)return crews[ch][Math.min(1,s.wave)].slice(0,R.capacity(s));
    if(!s.wave)return ['prism','notch'];
    const roles={twins:['prism','notch','notch'],drift:['prism','notch','guard'],mirror:['clock','fir'],noise:['guard','guard'],reef:['codec','guard'],burst:['prism','fft'],boss:['prism','notch','pole']};
    return (roles[s.waves[s.wave][0].kind]||['prism','notch']).slice(0,R.capacity(s));
  }
  const step=(selector,title,why)=>({selector,title,why});
  const pad=(zone,index)=>'.pad[data-zone="'+zone+'"][data-slot="'+index+'"]';
  function next(s,selected,shopOpen){
    if(s.phase!=='prep')return null;
    const {ch,instrument}=station(s),cap=R.capacity(s),team=s.field.slice(0,cap),owned=team.filter(Boolean);
    if(s.wave===1&&s.level===1&&owned.length&&s.coins>=R.levelPrice(s)&&(!s.lesson||s.lesson===1)){
      const cost=R.levelPrice(s);
      return step('[data-do="level"]','点「升本 · '+cost+'」，打开第 3 个战斗位','花 '+cost+' 物资，上排的第三个 × 就能站人。');
    }
    const reserved=new Set(),needs=[];
    for(const id of goals(s,ch)){
      const i=team.findIndex((u,i)=>u?.id===id&&!reserved.has(i));
      if(i>=0)reserved.add(i);else needs.push(id);
    }
    function deploy(id,bench){
      const name=R.crew[id].name;
      if(shopOpen)return step('[data-do="collapse"]','点「收起」，让'+name+'上场','已买的棋子在下方圆形候补席。');
      const index=team.includes(null)?team.indexOf(null):team.findIndex((_,i)=>!reserved.has(i));
      if(index<0)return null;
      if(selected!==s.bench[bench].uid)return step(pad('bench',bench),'点下排候补席的「'+name+'」','也可以按住这个小人，拖到上排第 '+(index+1)+' 个绿色战斗位。');
      const other=team[index];
      return step(pad('field',index),other?'点上排的「'+R.crew[other.id].name+'」，换上'+name:'点上排「部署 '+(index+1)+'」放上'+name,other?'换下的棋子会回到候补席。':name+'已选中。'+R.crew[id].skill);
    }
    for(const id of needs){
      const name=R.crew[id].name,bench=s.bench.findIndex(u=>u?.id===id);
      if(bench>=0){const d=deploy(id,bench);if(d)return d;}
      const offer=s.shop.indexOf(id);
      if(offer>=0&&R.canBuy(s,id)){
        if(!shopOpen)return step('#shopBtn','点「招募」，找'+name,R.crew[id].skill);
        return step('.offer[data-i="'+offer+'"]','买这张「'+name+'」 · '+R.crew[id].fee+' 物资',R.crew[id].skill);
      }
    }
    if(!owned.length){
      const bench=s.bench.findIndex(Boolean);
      if(bench>=0)return deploy(s.bench[bench].id,bench);
      const index=s.shop.findIndex(id=>R.canBuy(s,id));
      if(index>=0){const id=s.shop[index];return step(shopOpen?'.offer[data-i="'+index+'"]':'#shopBtn','招募'+R.crew[id].name+'上场','这枚棋子现在买得起。'+R.crew[id].skill);}
      if(s.coins>1)return step(shopOpen?'[data-do="refresh"]':'#shopBtn','刷新招募栏找一名基础棋','保留 1 物资购买第一枚棋子。');
      return step('[data-do="menu"]','本局暂时没有可上场的棋子','可在菜单里重新出航，再先买一枚基础棋。');
    }
    if(shopOpen)return step('[data-do="collapse"]','点「收起」，回到棋盘','上排已经有可出战的棋子。');
    if(readout(s).quality<1)return step('#instrumentBtn','打开「'+instrument.title+'」',observations[ch]);
    const spare=s.bench.find(Boolean),held=spare&&owned.length===cap?'候补的'+R.crew[spare.id].name+'可以留到后面。':'棋子会自动出手。';
    return step('#launchBtn','点「开战」','接收设置已达标。'+held);
  }
  function summary(s){
    const measured=s.history.filter(r=>r.reception);
    const passed=measured.filter(r=>r.reception.ok).length;
    const required=s.lesson?measured.length:Math.ceil(measured.length*2/3);
    return {measured:measured.length,passed,required,won:s.hull>0&&passed>=required};
  }
  function objective(s){
    const {ch,w}=station(s);
    const jobs={
      1:['保住 8 Hz 信标，滤掉 16 Hz 干扰。两条曲线重合时，调高采样率试试。','这次留住 12 Hz 信标，滤掉 20 Hz 干扰。'],
      2:['挪动参考回波，和回声对齐；再调大小，把回声抵掉。','新的回声晚了，而且上下颠倒。让相减后的波形贴回原信号。'],
      3:['给实时反馈器选极点和展开方向。让它在输入到达后开始响应，随后逐拍衰减。','现在可以回放整段录音。找一个向左展开、越往过去越小的响应。'],
      4:['两艘船的频率挨得很近。试试多录几拍，再试试只给录音末尾补零。','这次两音靠得更近。让频谱上两座峰之间出现可辨认的谷。'],
      5:['把四路数据接进蝶形，观察接线改变了哪个输出。','这次有八路数据。既要合对两支子谱，也要在复乘预算里完成。'],
      6:['对准干扰的频率开一个陷波，再看有用信标还剩多少。','干扰贴近信标了。收窄陷波，尽量保住旁边的信标。'],
      7:['把相同系数的两个抽头接成一对，四个乘法器就能算完八项。','镜像位置的系数变成一正一负。换一下配对后的加减，观察输出。'],
      8:['配一台通带平坦的低通接收机，观察两处指定频率实际衰减多少。','允许通带有小幅起伏。用原型和阶数换取更窄的过渡带。'],
      10:['信标变化很快。两名接收员同时听，噪声各不相同。把两份读数合起来，看信标和噪声各剩多少。','这次信标变慢了，两站却听到了相似的噪声。试试把同一站前后两拍的读数平均。'],
      11:['两次输入很接近。调精度，让它们落到不同台阶。','这次还有一个较大的输入。调量程和位数，既要分出小差别，也要容得下峰值。']
    };
    return jobs[ch][w];
  }
  window.CoastGuide=Object.freeze({station,readout,adjust,hint,next,summary,objective});
})();
