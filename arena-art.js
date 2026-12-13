"use strict";

// Original, self-contained vector art for the coastal signal station.
(() => {
  const ink = "#132638";
  const seam = "#233d50";
  const snow = "#eef8df";
  const gold = "#ffce80";
  const glass = "#243947";
  const hardware = "#71949b";
  const crewNames = {
    clock:"采样时钟阵列", lens:"长窗天线", prism:"频栅棱镜",
    guard:"前置低通站", notch:"陷波环", fir:"对称窗核塔",
    pole:"极点舱", fft:"蝶形架", codec:"定点匣"
  };
  const colors = {
    clock:{light:"#dcffd9", main:"#83e4c3", mid:"#4d9e9d", shade:"#35616f"},
    lens:{light:"#e3fbef", main:"#99e8e6", mid:"#579eae", shade:"#3c647a"},
    prism:{light:"#f7eaff", main:"#d3baf9", mid:"#9d85d4", shade:"#625a94"},
    guard:{light:"#fff3c7", main:"#f4cf87", mid:"#ba895d", shade:"#785f59"},
    notch:{light:"#efe6ff", main:"#c8aff5", mid:"#9988c9", shade:"#5b598c"},
    fir:{light:"#fff1c1", main:"#ebc477", mid:"#bb935b", shade:"#766757"},
    pole:{light:"#e6eaff", main:"#b7b9fb", mid:"#848dd6", shade:"#555e95"},
    fft:{light:"#dbfcea", main:"#83d4cc", mid:"#589aa0", shade:"#436877"},
    codec:{light:"#ecf3ff", main:"#a1c8ed", mid:"#779ec4", shade:"#4f6c94"}
  };
  const roles = {
    sampling:"clock", sample:"clock", lti:"guard", convolution:"fir", dtft:"prism",
    ctft:"lens", ft:"lens", dfs:"clock", idft:"fft", idtft:"prism",
    roc:"pole", z:"pole", iz:"pole", dft:"lens", circular:"notch", fft:"fft", response:"guard",
    fir:"fir", iir:"pole", bilinear:"pole", random:"prism", precision:"codec", quantization:"codec"
  };
  const ids = Object.keys(crewNames);
  const line = (d,color,width=2,extra="") =>
    '<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" '+extra+'/>';
  const shape = (d,fill,edge=ink,width=1.5) =>
    '<path d="'+d+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="'+width+'"/>';
  const dot = (x,y,r,fill,edge="none",width=1.5) =>
    '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="'+width+'"/>';
  const oval = (x,y,rx,ry,fill,edge="none",width=1.5) =>
    '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="'+width+'"/>';
  const panel = (x,y,w,h,rad,fill,edge=ink,width=1.5) =>
    '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rad+'" fill="'+fill+'" stroke="'+edge+'" stroke-width="'+width+'"/>';
  const group = (transform,body) => '<g transform="'+transform+'">'+body+'</g>';

  function box(x,y,rx,ry,h,top,left,right){
    return shape('M'+(x-rx)+' '+(y-h)+'l'+rx+' '+ry+'v'+h+'l'+(-rx)+' '+(-ry)+'Z',left)
      +shape('M'+x+' '+(y-h+ry)+'l'+rx+' '+(-ry)+'v'+h+'l'+(-rx)+' '+ry+'Z',right)
      +shape('M'+x+' '+(y-h-ry)+'l'+rx+' '+ry+' '+(-rx)+' '+ry+' '+(-rx)+' '+(-ry)+'Z',top);
  }
  function footplate(c,rank){
    let s=oval(56,87,43,9,"#071721", "none")
      +box(56,78,43,17,5,"#436276","#314759","#273f51")
      +line("M16 73l39 16 39-16","#879d9e",1.3)
      +line("M23 71l17-7m36 1 14 6","#69868b",1.3)
      +shape("M18 78l5 2.2v3l-5-2.2Z",hardware,"none")
      +shape("M87 81l6-2.6v2.4l-6 2.7Z",hardware,"none");
    for(let n=0;n<rank;n++)s+=line("M"+(59+5*n)+" "+(90-2*n)+"l2.3-1",rank===3?gold:c.main,2);
    return s;
  }
  function aerial(x,y,height,lamp){
    return line("M"+x+" "+y+"v-"+height,ink,3.5)
      +line("M"+x+" "+y+"v-"+height,hardware,1.5)
      +dot(x,y-height,2.3,lamp,ink,.8);
  }
  function shard(x,y,scale,c){
    return group('translate('+x+' '+y+') scale('+scale+')',
      shape("M0-27l12 17-11 18-10-14Z",c.shade,c.mid,1)
      +shape("M0-27l1 35-10-14Z",c.main,c.light,.9)
      +shape("M0-27l12 17L1 8Z",c.mid,c.light,.9)
      +line("M-7-7l7-9",c.light,1.5));
  }

  const machines = {
    clock(c,r){
      let s=box(55,77,25,10,6,c.mid,c.shade,seam)
        +line("M43 68l6-23m11 24 10-22",ink,5)
        +line("M43 68l6-23m11 24 10-22",hardware,2.5);
      if(r>=2)s+=aerial(77,68,26,gold)+shard(77,44,.36,c);
      if(r>=3)s+=aerial(36,67,23,c.main)+line("M77 37q6 4 5 11m-3-14q10 6 9 17",c.light,1.5);
      const face=oval(5,-2,20,24,c.shade,ink,2)+oval(0,0,20,24,c.mid,ink,2)
        +oval(0,0,16,19,glass,c.light,1.9);
      let marks="";
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4, xx=Math.sin(a), yy=-Math.cos(a);
        marks+=line("M"+(14*xx).toFixed(2)+" "+(16*yy).toFixed(2)+"l"+(-2.5*xx).toFixed(2)+" "+(-3*yy).toFixed(2),i%2===0?c.light:c.mid,1.5);
      }
      return s+group("translate(54 43) rotate(12)",face+marks
        +line("M-7 6l7-6 6-12",gold,2.6)+dot(0,0,2.4,snow));
    },
    lens(c,r){
      let s=box(56,77,21,9,5,c.mid,c.shade,seam)
        +line("M38 73l17-27 16 26m-16-25 3 30",ink,5.8)
        +line("M38 73l17-27 16 26m-16-25 3 30",hardware,2.8);
      if(r>=2)s+=aerial(76,67,26,gold)+line("M70 46l13-4m-10 0 7-2",c.light,1.7);
      const dish=shape("M-29 0Q-20 17 0 22Q22 17 29 0Z",c.shade,c.mid,1.4)
        +oval(0,0,29,11,c.mid,ink,2)+oval(0,0,25,8,c.main,c.light,1.5)
        +line("M-24 1Q0 9 24-1M-15-6q3 8 15 13M2-8q5 7 2 15",c.shade,1.2)
        +line("M-20-1L0-21 19 0M0-21v21",ink,2.5)
        +dot(0,-20,3,gold);
      if(r>=3)s+=line("M49 9q12-7 23-2m-19-3q13-6 23 0",c.light,1.5);
      return s+group("translate(53 37) rotate(-25)",dish);
    },
    prism(c,r){
      let s=box(56,78,27,11,6,c.mid,c.shade,seam)
        +box(54,70,13,6,4,hardware,seam,glass);
      if(r>=2)s+=shard(77,59,.53,c);
      if(r>=3)s+=shard(33,50,.44,c)+line("M57 14l4-7m-10 5 1-6",c.light,1.5);
      s+=shard(55,53,1.43,c)
        +line("M25 58l18-8","#f3f2d2",2)
        +line("M64 43l24-16","#f3c18f",2)
        +line("M67 45l26-10","#b8e9ce",1.8)
        +line("M66 48l28-1","#b7beff",1.9);
      return s;
    },
    guard(c,r){
      let s=box(55,78,28,12,15,c.mid,c.shade,"#4d4c50")
        +shape("M32 63l3-20 21-10 24 10-2 18-21 11Z",c.main)
        +shape("M56 33l24 10-22 10-23-10Z",c.light,c.shade)
        +shape("M58 53l22-10-2 18-21 11Z",c.mid,c.shade)
        +line("M38 47l15 6m-16-1 15 6m-15-1 14 5",ink,2.2)
        +line("M64 51l11-5m-12 9 11-5m-12 9 11-5",c.light,1.5)
        +aerial(56,41,19,gold);
      if(r>=2)s+=aerial(70,40,23,c.main)+line("M66 23l9-4",c.light,2);
      if(r>=3)s+=shape("M22 60q-2-25 18-39l5 3q-15 12-14 34Z",c.shade,c.light)
        +line("M26 51q0-13 10-24",gold,2);
      return s;
    },
    notch(c,r){
      let s=box(55,78,24,10,6,c.mid,c.shade,seam)
        +line("M44 69l5-24m12 26 7-24",ink,5)+line("M44 69l5-24m12 26 7-24",hardware,2.3);
      if(r>=2)s+=group("translate(68 41) rotate(17)",
        oval(0,0,14,22,"none",c.shade,5)+line("M-5-21q8-3 14 4",c.light,1.6));
      s+=group("translate(54 42) rotate(17)",
        oval(2,-2,19,25,"none",ink,8)
        +oval(0,0,19,25,"none",c.mid,6)
        +line("M-18-7q2-15 13-17m10 48q12-4 14-18",c.light,3)
        +shape("M-6-28l12 .5-1 8-9-.8Z",glass,c.light,1.3)
        +line("M-11 6l6-1.5 4 2.5 4-10 4 10 4-2",gold,2));
      if(r>=3)s+=dot(32,28,3.2,gold,c.light,1)+line("M29 31q-6 8-5 17m55-11q6 12 1 23",c.light,1.6);
      return s;
    },
    fir(c,r){
      let s=box(55,78,23,10,6,c.mid,c.shade,seam)
        +box(56,71,8,4,40,c.light,c.mid,c.shade);
      const stages=[{y:64,rx:26},{y:52,rx:20},{y:41,rx:14}];
      for(const stage of stages){
        const y=stage.y,rx=stage.rx;
        s+=box(56,y,rx,rx*.34,4,c.main,c.shade,c.mid)
          +dot(56-rx+2,y-4,2,c.light)+dot(54+rx,y-4,2,c.light)
          +line("M51 "+(y-3)+"l5 2 5-2",gold,1.6);
      }
      if(r>=2)s+=box(56,31,9,4,4,c.light,c.shade,c.mid)+aerial(56,25,8,gold);
      if(r>=3)s+=line("M27 61l-3-13m59 13 3-13",c.light,2.1)
        +dot(24,47,2.6,gold)+dot(86,47,2.6,gold);
      return s;
    },
    pole(c,r){
      let s=box(55,78,24,10,7,c.mid,c.shade,seam)
        +shape("M51 67l-3-32 7-14 9 13-4 34-5 4Z",c.mid)
        +shape("M55 21l9 13-4 34-5 4 3-37Z",c.shade)
        +line("M52 38l2 23",c.light,2.4)
        +group("rotate(-17 55 45)",oval(55,45,21,7,"none",c.light,2.2))
        +dot(72,37,4,gold,ink,1.2)
        +dot(55,24,4,c.light,ink,1.3)
        +line("M54 18V9",c.main,1.8);
      if(r>=2)s+=group("rotate(29 53 56)",oval(53,56,19,5,"none",c.mid,2.4))
        +dot(36,46,2.6,gold);
      if(r>=3)s+=shard(77,52,.50,c)+line("M72 49l-8-8",c.light,1.4);
      return s;
    },
    fft(c,r){
      let s=box(56,78,25,10,6,c.mid,c.shade,seam)
        +box(55,69,6,3,35,c.light,c.mid,c.shade)
        +shape("M52 47L33 29 26 39l4 18 22 6Z",c.shade,c.main,1.9)
        +shape("M58 46l20-21 9 9-2 19-26 12Z",c.mid,c.light,1.9)
        +line("M33 36l19 20m-20-3 18-9m12 9 15-21m-16 13 17 5",c.light,1.5)
        +dot(32,36,3,gold,ink,1)+dot(32,53,3,c.light,ink,1)
        +dot(79,32,3.2,gold,ink,1)+dot(80,50,3.2,c.light,ink,1)
        +shape("M52 43l4-5 5 6-2 11-5 1Z",c.main,ink,1.5);
      if(r>=2)s+=line("M33 29l-5-10m51 5 5-10",hardware,2.7)+dot(28,19,2.2,gold)+dot(84,14,2.2,gold);
      if(r>=3)s+=line("M25 49l-5-1-2-10m71 1 5-9",c.light,1.8)
        +dot(19,37,2.7,c.main)+dot(94,29,2.7,c.main);
      return s;
    },
    codec(c,r){
      let s=box(56,78,26,11,7,c.mid,c.shade,seam)
        +shape("M32 59V37l16-10 31 7v25L59 71Z",c.mid)
        +shape("M32 37l16-10 31 7-20 12Z",c.light)
        +shape("M59 46l20-12v25L59 71Z",c.shade)
        +shape("M36 42l18 6v14l-18-6Z",glass,ink)
        +line("M38 54l3 1.1v-4l4 1.3v-5l4 1.3v-2",gold,1.6)
        +line("M64 49l11-6m-11 11 11-6m-11 11 11-6",c.main,2)
        +line("M38 67l5 2m4-1 4 1",c.light,1.6);
      if(r>=2)s+=box(52,37,8,4,13,c.light,c.mid,c.shade)+line("M48 24l6 2",gold,1.3);
      if(r>=3)s+=aerial(73,37,20,gold)+line("M69 24l9-5",c.light,1.8);
      return s;
    }
  };

  const helmets = {
    clock:c=>shape("M-12-31q-1-11 8-13 12-3 17 10l-2 3-8-6-12 6Z",c.main)
      +line("M-8-39l4-3m7 0 4 3",c.light,1.7)+dot(-10,-32,3.5,gold,ink,1),
    lens:c=>shape("M-13-31l1-11 8 2 11-2 5 8-3 4-10-7-9 6Z",c.main)
      +shape("M-13-39l-4-6 4-6 8 13Z",c.shade,c.light,1.1)
      +line("M1-37l8-2",snow,1.5),
    prism:c=>shape("M-13-32l4-11 8 3 8-10 6 17-4 3-8-6-10 6Z",c.mid)
      +shape("M-2-39l9-11-3 14Z",c.light,c.shade,1)
      +dot(-9,-35,2.2,gold),
    guard:c=>shape("M-12-33q-4-14 9-14 12-1 14 12l4 2-1 3-25-1Z",c.main)
      +line("M-1-45l3 9",c.light,2.1)+line("M-12-33l23 .5",c.shade,1.6),
    notch:c=>line("M-13-29q-1-18 12-18 13 0 15 16",c.main,3)
      +panel(-15,-35,6,13,3,c.mid,ink,1.5)+panel(9,-35,6,12,3,c.main,ink,1.5)
      +line("M-12-40q4-7 11-7",c.light,1.3),
    fir:c=>shape("M-13-31l-2-8 7 2 4-9 5 7 6-6 7 13-3 2-11-6-10 6Z",c.main)
      +line("M-7-38l3-5m7 5 3-5",c.light,1.4),
    pole:c=>shape("M-12-32q-1-11 9-12 12-2 15 11l-4 2-9-6-9 6Z",c.main)
      +line("M-7-41l-3-9m15 8 4-7",c.light,1.8)
      +dot(-10,-50,2.3,gold)+dot(10,-49,2,c.light),
    fft:c=>shape("M-12-31l-5-11 7 3 2-6 8 6 9-7v7l7-2-5 11-12-6Z",c.mid)
      +line("M-13-39l7 4m10-1 6-7",c.light,1.5),
    codec:c=>shape("M-12-31v-10l5-3 17 3 3 11-11-4-11 5Z",c.mid)
      +line("M-9-39l12-1",c.light,1.7)+panel(4,-48,5,9,1,c.main,ink,1)
  };
  const handTools = {
    clock:c=>line("M14-17l9-12",c.light,2.4)+dot(24,-30,2.8,gold,ink,1),
    lens:c=>shape("M13-19l7-4 8 1-6 5-7 2Z",c.main)+dot(23,-23,2.5,c.light),
    prism:c=>shape("M17-22l6-10 4 6-7 8Z",c.light,c.mid,1.1),
    guard:c=>shape("M14-18l7-14 5 2-3 5-5 8Z",hardware)+line("M22-29l3-4",gold,2),
    notch:c=>line("M17-18l3-7",c.light,2)+oval(21,-28,4,5,"none",c.main,2),
    fir:c=>line("M14-17l10-13",c.light,2.1)+line("M18-26l6 4m-4-7 6 4",gold,1.5),
    pole:c=>line("M15-17l10-11",c.light,1.8)+dot(25,-29,3,c.main,ink,1),
    fft:c=>line("M15-18l7-7m0 0-1-6m1 6 6-2",c.light,1.9)+dot(21,-31,1.8,gold),
    codec:c=>shape("M13-19l4-9 10 3-4 9Z",c.mid)+line("M18-24l5 1",c.light,1.5)
  };
  function hash(text){
    let h=2166136261;
    for(const letter of String(text)){h^=letter.codePointAt(0);h=Math.imul(h,16777619)}
    return h>>>0;
  }
  function roleId(role){
    const key=String(role||"clock").toLowerCase();
    if(Object.hasOwn(crewNames,key))return key;
    return Object.hasOwn(roles,key)?roles[key]:ids[hash(key)%ids.length];
  }
  function tier(value){
    const n=Number(value);
    return Number.isFinite(n)?Math.min(3,Math.max(1,Math.floor(n))):1;
  }
  function fieldKit(model,c,trim){
    switch(model){
      case 0:return shape("M-8-24l-10-4-1 10 8 7 5-5Z",c.shade,ink,1.5)
        +line("M-17-25l4 9",trim,1.7);
      case 1:return panel(-20,-26,8,19,3,c.mid,ink,1.5)
        +panel(-17,-31,3,6,1,trim,ink,.8)+line("M-19-19h5m-5 5h5",c.light,1.2);
      case 2:return shape("M-9-27l-5-11-1 8-6-3 3 13 8 8Z",c.mid)
        +line("M-16-29l4 9",trim,1.5);
      case 3:return line("M-12-12l-7-17 2-7",hardware,2.4)
        +group("translate(-17 -35) rotate(28)",oval(0,0,5,7,"none",trim,2.4));
      case 4:return shape("M-8-24l-9 3-6 16 10-2 7-11Z",c.shade)
        +line("M-15-16l-4 8 5-1",trim,1.6);
      case 5:return panel(-20,-22,9,12,1,c.mid)+line("M-19-22l4-12m-1 7 6-4",trim,2)
        +dot(-14,-35,2,trim,ink,.8);
      case 6:return group("translate(-16 -22) rotate(-17)",oval(0,0,6,10,c.shade,ink,1.5)
        +oval(0,0,3.3,6.5,"none",trim,1.7));
      default:return shape("M-11-29l-8-6 2 11-6 3 11 8 6-8Z",c.mid,ink,1.5)
        +line("M-17-29l5 7-5 2",trim,1.4);
    }
  }
  function member(id,seed,rank,personalized){
    const c=colors[id], n=hash(id+"|"+seed);
    const boots=personalized&&((n>>>8)%2===1);
    const trim=personalized?[c.main,gold,"#f1a7a2","#aee5ef","#d5c2f9"][n%5]:c.main;
    const coat=personalized?[c.mid,"#648fa2","#88799f","#aa8a66","#55968d","#718db2","#aa858d"][(n>>>16)%7]:c.mid;
    const tool=personalized?group("rotate("+((n%997)/997*43-17).toFixed(1)+" 17 -18)",handTools[id](c)):handTools[id](c);
    let s=oval(1,0,15.5,4,"#152a39","none")
      +panel(-13,-24,7,14,2,c.shade)+line("M-12-23l-1-7",hardware,2);
    if(personalized)s+=fieldKit((n>>>21)%8,c,trim);
    if(rank>=2)s+=panel(-16,-26,5.5,14,2,c.mid)+dot(-13.2,-25,1.6,gold);
    if(rank>=3)s+=line("M-14-27l-4-9",c.light,1.4)+dot(-18,-37,2.3,gold);
    s+=shape(boots?"M-8-12l6 1-4 10-7-1 1-3 3-1Z":"M-8-12l6 1-2 10-7-1 1-3 2-1Z",seam)
      +shape("M2-12l6-1 2 8 4 2v3l-9-1Z",seam)
      +line("M-9-3l4 .5m12 2 4 .3",c.light,1.5)
      +shape("M-7-27l11-1 7 8-2 11-8 3-13-5 1-10Z",coat)
      +shape("M-7-25l6 .4 2 17-8-2Z",c.shade,"none")
      +shape("M-6-25l8-.3 4 3-3 3-9-2Z",trim,c.shade,1)
      +line("M-1-18l6-1m-13 6 13 3",c.light,1.2)
      +shape("M-9-22q-4-2-6 3l-1 7 4 2 5-8Z",c.mid)+dot(-14,-11,2.6,c.light,ink,1)
      +shape("M7-24l5 2 3 4 4-2 2 3-8 4-7-7Z",c.main)+dot(18,-18,2.7,c.light,ink,1)
      +tool;
    const head=panel(-12,-40,25,18,6,c.light,ink,1.8)
      +shape("M-10-31q7-5 21-4l-1 9q-6 6-18 3Z",glass,ink,1);
    s+=head+helmets[id](c);
    const eyes=n%3;
    if(eyes===0)s+=line("M-5-29l3-.5m5-.4 2.6-.3",c.light,2);
    else if(eyes===1)s+=dot(-4,-28.5,1.4,c.light)+dot(4,-29.2,1.4,c.light);
    else s+=line("M-6-29l2-1 2 .4m5-.2 2-1",c.light,1.5);
    if(personalized){
      if(((n>>>12)%3)===0)s+=shape("M-8-19l5 2-2 10-5-3Z",trim,ink,1);
      if(((n>>>12)%3)===1)s+=line("M-8-20l12 9",trim,2);
      switch((n>>>3)%6){
        case 0:s+=line("M-12-34l-6-5",trim,1.8)+dot(-19,-40,2.4,trim,ink,1);break;
        case 1:s+=shape("M-13-32l-7 4 6 1-3 4 8-5Z",trim,ink,1);break;
        case 2:s+=shape("M4-40l2-5 6 3-4 4Z",trim,ink,1);break;
        case 3:s+=dot(-11,-32,4,trim,ink,1)+line("M-12-32h2",glass,1);break;
        case 4:s+=line("M11-32l5 3-3 5h-3",trim,1.5);break;
        case 5:s+=shape("M-9-36l9-3 1 3-8 3Z",trim,ink,.8);break;
      }
    }
    if(rank>=2)s+=line("M-7-16l2.4 1 2.4-1",gold,1.4);
    if(rank>=3)s+=line("M-7-13.3l2.4 1 2.4-1",gold,1.3);
    return s;
  }
  const svgHeader=(which,title)=>'<svg xmlns="http://www.w3.org/2000/svg" class="'+which+'" width="100%" height="100%" viewBox="0 0 112 102" preserveAspectRatio="xMidYMid meet" role="img" focusable="false" stroke-linejoin="round" stroke-linecap="round"><title>'+title+'</title>';
  function icon(role,level=1,variant){
    const id=roleId(role),r=tier(level),c=colors[id];
    return svgHeader("arena-token-art",crewNames[id]+"与观测员 · "+r+" 阶")
      +footplate(c,r)+group("translate(13 -3) scale(.89)",machines[id](c,r))
      +group("translate(34 82) scale(1.02)",member(id,variant??id,r,variant!==undefined))
      +"</svg>";
  }
  function agent(role,seed){
    const id=roleId(role),livery=String(role??"")+"|"+String(seed??role??"");
    return svgHeader("arena-crew-art",crewNames[id]+"观测员")
      +group("translate(50 87) scale(1.56)",member(id,livery,1,true))+"</svg>";
  }

  let sceneNumber=0;
  function scenery(){
    const prefix="coast-ar-"+(++sceneNumber)+"-";
    const gradient=(key,colours,x2,y2)=>'<linearGradient id="'+prefix+key+'" x1="0" y1="0" x2="'+x2+'" y2="'+y2+'">'+colours.map(([where,color])=>'<stop offset="'+where+'" stop-color="'+color+'"/>').join("")+'</linearGradient>';
    const paint=key=>'url(#'+prefix+key+')';
    const sky=gradient("sky",[["0%","#0a1728"],["58%","#172e42"],["100%","#3d5363"]],"0","1");
    const sea=gradient("sea",[["0%","#35515e"],["34%","#203e4b"],["100%","#122d39"]],"0","1");
    const cliff=gradient("cliff",[["0%","#223d4a"],["100%","#101f31"]],"0","1");
    let s='<svg xmlns="http://www.w3.org/2000/svg" class="arena-coast-art" width="100%" height="100%" viewBox="0 0 850 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" stroke-linejoin="round" stroke-linecap="round"><defs>'+sky+sea+cliff+'</defs>'
      +'<rect width="850" height="260" fill="'+paint("sky")+'"/>';
    const stars=[[25,30,1],[69,16,.8],[109,46,1],[182,15,1],[229,43,.9],[290,27,.9],[347,63,.7],[455,34,1],[520,15,.8],[622,45,.8],[661,20,1],[700,58,.8],[794,30,1],[837,51,.8]];
    for(const [x,y,r] of stars)s+=dot(x,y,r,"#9fbac5");
    s+=dot(744,42,19,"#5e807f","none")+dot(744,42,16,"#9dbbab","none")
      +line("M727 46h23m-19 4h9m6-22h8","#789b95",1.4)
      +shape("M0 100l37-18 24 6 48-27 35 15 26-7 49 25 26-9 62 21 41-4 38 4 36-12 41 4 27-12 39 1 48-21 36 9 48-12 32 13 44-23 45 14 34-10 53 18 25-13v69H0Z","#2c4556","none")
      +shape("M0 111l55-24 30 6 28-11 39 21 44-4 38 16 40-5 26 9 53-5 33 4 29-7 53 6 39-10 26 5 31-13 31 3 39-14 33 5 39-20 26 7 29-6 30 10 37-15 42 12 55-11v74H0Z","#243c4d","none")
      +'<rect y="124" width="850" height="136" fill="'+paint("sea")+'"/>';
    s+=line("M0 126h154m21 0h61m61-1h122m24 2h31m41-2h98m61 .5h46","#5b7480",.8)
      +shape("M0 89l12 4 13 7 10-1 20 13 37 5 22 11 62 4 33 5-35 5-48-1-26 3-31-2-28 4-41-1Z","#183444","none")
      +shape("M850 88l-17 2-18 12-24 3-14 12-34 4-32 7-59 8-17 4 67 4 38-1 38 6 41-2 31 2Z","#173140","none");
    // A distant landing stage on the left; the main radio mast is on the right.
    s+=shape("M24 114l17-6 18 7v8H24Z","#243e47","#112c36",1)
      +line("M28 118h9m5 0h8",gold,1.1)+line("M53 113l9-14 9 17m-13-7 8 1",seam,1.8)
      +dot(62,99,1.4,"#f1ab82");
    const mast=shape("M-12 50l10-54h3l13 54Z","#26424e","#76949a",1.3)
      +line("M-10 44L9 37-6 27l12-6-9-5 5-5m-9 29 16 7",hardware,1.2)
      +line("M-15 50h31m-16-52V-14",hardware,1.8)
      +dot(0,-14,3.3,"#b38078")+dot(0,-14,1.6,"#ffd4a4")
      +line("M-9-14q0-6 4-10m15 9q0-6-4-9", "#75aba9",.9)
      +shape("M-5 49l17-4 16 8-2 8H-7Z",seam,"#172b37",1)
      +line("M10 52h5m4 1 4 1","#e8bb86",1.4);
    s+=group("translate(769 81)",mast)
      +line("M728 126q6-17 19-21-4 13-13 16l5 8m-8-11 8-7","#6a8990",1.6)
      +line("M705 132l16-2m29-1 9-1m44 2h6","#e0b587",1.2);
    for(let i=0;i<43;i++){
      const x=(i*97+19)%844, y=137+((i*43)%96), len=4+(i*13)%25;
      s+=line("M"+x+" "+y+"q"+(len/2)+"-1 "+len+" 0",i%4?"#385564":"#486673",i%3?.8:1.25);
    }
    s+=shape("M0 191l25-6 20 2 32-9 14 2 21-8 27-1 24-9 30 3-19 9-26 7-8 9-27 8-24 5-10 9-35 6-14 10-30 5Z",paint("cliff"),"none")
      +line("M0 192l25-6 20 2 32-9 14 2 21-8 27-1 24-9", "#466470",1.4)
      +shape("M850 177l-30-4-22 8-30 4-16 7-19-1-22 6-22 15-36 9-26 15-38 10-11 14H850Z",paint("cliff"),"none")
      +line("M850 178l-30-4-22 8-30 4-16 7-19-1-22 6", "#456673",1.4)
      +shape("M0 237l63-16 28 6 35 18 34 15H0Z","#101e2e","none")
      +shape("M850 217l-56-5-40 13-31 5-58 30h185Z","#101e2e","none");
    return s+"</svg>";
  }
  window.ArenaArt=Object.freeze({icon,agent,scenery});
})();
