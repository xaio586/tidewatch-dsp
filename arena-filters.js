(() => {
  "use strict";
  const bank = window.ArenaBank ||= {};
  const pi = Math.PI;
  const nice = (x, digits = 5) => Number(x.toFixed(digits)).toString().replace("-", "−");
  const list = (values, digits = 5) => "[" + values.map(x => nice(x, digits)).join(", ") + "]";
  const num = (label, answer, hint, tol = 0.001) => ({label, kind:"number", answer, tol, hint});
  const vec = (label, answer, hint, tol = 0.001) => ({label, kind:"vector", answer, tol, hint});
  const piLabel = f => f === 1 ? "π" : nice(f) + "π";
  const polyProduct = (left, right) => {
    const product = Array(left.length + right.length - 1).fill(0);
    left.forEach((a, i) => right.forEach((b, j) => product[i + j] += a * b));
    return product;
  };

  bank.edgeGain = {
    lesson:"response", title:"从两个频率读出稳态输出", source:"第6章课件第3–5、15–16页",
    make(r, transfer) {
      const a = r.pick([-0.5, 0.25, 0.5, 0.75]);
      const b = r.pick([-0.25, 0.25, 0.5, 0.75].filter(v => v !== -a));
      const dc = (1+b)/(1-a), ny = (1-b)/(1+a);
      const c = r.int(1, 3), d = r.pick([-2, -1, 1, 2]);
      return {
        statement: transfer
          ? `稳定系统满足 y[n]=a y[n−1]+x[n]+b x[n−1]，b=${nice(b)}。对常值 1 的稳态输出是 ${nice(dc, 8)}。另一试验输入 x[n]=${c}+(${nice(d)})(−1)<sup>n</sup>。求未标明的系数和该试验的稳态输出。`
          : `系统满足 y[n]=a y[n−1]+x[n]+b x[n−1]，a=${nice(a)}，b=${nice(b)}。稳态输入 x[n]=${c}+(${nice(d)})(−1)<sup>n</sup>，需要分别读出常量与交替分量的增益。`,
        fields:[
          transfer ? num("反馈系数 a",a,"把常值 1 代入差分方程，求稳态输出与 a 的关系。") : num("直流增益 H(1)",dc,"把所有延时作用在常值 1 上。"),
          num("交替分量的有符号增益 H(−1)",ny,"在 ω=π 处，每延时一拍，信号翻一次符号。"),
          vec("稳态的 [偶数拍输出，奇数拍输出]",[c*dc+d*ny,c*dc-d*ny],"每个分量分别乘上对应的增益，再相加。")
        ],
        solution:[
          `令 q=z⁻¹。零状态关系为 (1−a q)Y=(1+b q)X，于是 H=(1+b q)/(1−a q)。取 q=1 得 H(1)=(1+b)/(1−a)=${nice(dc)}。`,
          transfer ? `由实测直流增益回推 a=1−(1+b)/H(1)=${nice(a)}。单位脉冲响应的暂态按 aⁿ 衰减。` : `极点是 ${nice(a)}，位于单位圆内，暂态会衰减。常量分量的输出为 ${c}×H(1)=${nice(c*dc)}。`,
          `交替输入对应 q=−1，H(−1)=(1−b)/(1+a)=${nice(ny)}。稳态 y[n]=${nice(c*dc)}+(${nice(d*ny)})(−1)ⁿ，偶数、奇数两拍分别为 ${list([c*dc+d*ny,c*dc-d*ny])}。`
        ]
      };
    }
  };

  bank.stateRail = {
    lesson:"response", title:"把二阶系统接成直接Ⅱ型", source:"第8章课件第133–138、151–152页；课堂样卷第五题结构部分",
    make(r, transfer) {
      const u=r.pick([0.25,0.5,0.75]), v=r.pick([-0.5,-0.25,0.125]);
      const f1=u+v, f2=-u*v, b=[1,r.pick([0.25,0.5,1]),0.375];
      const x=transfer ? [r.pick([1,2]),r.pick([-1,1,2]),-1] : [1,0,0];
      const w=[x[0],x[1]+f1*x[0]];
      w.push(x[2]+f1*w[1]+f2*w[0]);
      const y2=b[0]*w[2]+b[1]*w[1]+b[2]*w[0];
      return {
        statement:`用一条延迟链实现 H(z)=(1+${nice(b[1])}q+0.375q²)/[(1−(${nice(u)})q)(1−(${nice(v)})q)]，q=z<sup>−1</sup>。设内部状态 w[n]=x[n]+f₁w[n−1]+f₂w[n−2]，此前全为零。输入的前三项是 ${list(x)}。`,
        fields:[
          vec("反馈支路 [f₁, f₂]",[f1,f2],"先展开分母，再把延时项移到等号右边。"),
          vec("送入延迟链的 [w[0], w[1], w[2]]",w,"第 1 拍先用 w[0]，第 2 拍才同时用到 w[0] 和 w[1]。"),
          num("输出 y[2]",y2,"用分子的三个数依次乘 w[2]、w[1]、w[0]。")
        ],
        solution:[
          `分母为 1−(u+v)q+uvq²，故 f₁=u+v=${nice(f1)}，f₂=−uv=${nice(f2)}。`,
          `w[0]=${x[0]}，w[1]=${x[1]}+(${nice(f1)})×${x[0]}=${nice(w[1])}。再算 w[2]=${x[2]}+(${nice(f1)})×${nice(w[1])}+(${nice(f2)})×${w[0]}=${nice(w[2])}。`,
          `y[2]=${nice(w[2])}+${nice(b[1])}×${nice(w[1])}+0.375×${nice(w[0])}=${nice(y2)}。`
        ],
        paper:{task:"画出规范型流图，沿图手指一遍 w[2] 到 y[2] 的路径。",rubric:["w[n] 后串接两只单位延迟器，两个节点依次标成 w[n−1]、w[n−2]。","将两个延迟节点分别乘 f₁、f₂，接回生成 w[n] 的加法器。","输出加法器从同一条链取三个抽头，按 q 的升幂顺序标分子系数。"]}
      };
    }
  };

  bank.foldPhase = {
    lesson:"fir", title:"折叠 FIR，算出幅度和相位", source:"第6章课件第21–35、49页；第7章第141–145页；课堂样卷第六题",
    make(r, transfer) {
      const c=transfer ? r.pick([[1,3,5,8],[2,4,6,7],[2,3,6,8],[1,4,5,7]]) : r.pick([[1,3,5,6],[1,2,4,7],[2,3,6,8],[2,4,6,7]]);
      const h=c.concat((transfer?c.slice(0,-1):c).slice().reverse());
      const D=(h.length-1)/2, w=pi/2;
      const A=h.reduce((s,v,n)=>s+v*Math.cos((n-D)*w),0);
      const re=h.reduce((s,v,n)=>s+v*Math.cos(n*w),0);
      const im=h.reduce((s,v,n)=>s-v*Math.sin(n*w),0);
      const angle=Math.atan2(im,re)/pi;
      return {
        statement:`因果 FIR 的 h[0] 至 h[${h.length-1}] 为 ${list(h)}。写成 H(e<sup>jω</sup>)=e<sup>−jDω</sup>A(ω)，A(ω) 是可带符号的实数。求 ω=π/2 的响应。相角主值取 (−π,π]。`,
        fields:[
          num("非零响应频段的群延迟 D（拍）",D,"先找对称序列的中心。"),
          num("A(π/2)，保留符号",A,"配对 n 和 N−1−n，每对给出 2h[n]cos((D−n)ω)。奇数长度的中心项单列。"),
          vec("[幅度，主值相角除以 π]",[Math.abs(A),angle],"先取 |A|。当 A 为负时，将线性相角加 π 后折回主值区间。"),
          num("折叠后加权支路数（含系数为 1 的支路）",c.length,"每一对样本只需一条加权支路，若有中心样本则单独一条。")
        ],
        solution:[
          `长度 N=${h.length}，每一对的位置和都是 ${h.length-1}，中心 D=(N−1)/2=${D}。群延迟在 H≠0 且相位可局部展开时等于 D。`,
          `把成对的指数相加，得到 A(ω)=${c.slice(0,Math.floor(h.length/2)).map((v,k)=>`${2*v}cos(${nice(D-k)}ω)`).join(" + ")}${transfer?" + "+c.at(-1):""}。代入 π/2，A=${nice(A)}。`,
          `|H|=|A|=${nice(Math.abs(A))}，∠H=−Dω${A<0?" + π":""}（按 2π 取模），主值为 ${nice(angle)}π。直接按定义求得 [Re H, Im H]=${list([re,im])}，可检查象限。`,
          `直接型使用 ${h.length-1} 拍延时。将关于 D 的两路输入先相加再加权，合计 ${c.length} 条加权支路。`
        ],
        paper:{task:"在纸上分别画出直接型和折叠型，写出对零点处相位的处理。",rubric:[`直接型沿 x[n] 到 x[n−${h.length-1}] 标齐各抽头乘数。`,`折叠型首尾配对，最外一对为 ${c[0]}(x[n]+x[n−${h.length-1}])。`,transfer?"中心样本不重复计数。":"四对加权结果汇入同一输出。","注明 H=0 处相位与群延迟未定义。"]}
      };
    }
  };

  bank.windowTaps = {
    lesson:"fir", title:"用窗函数写出实际抽头", source:"第7章课件第12–17、33、42–50页",
    make(r, transfer) {
      const L=r.pick([5,7,9]), D=(L-1)/2, [lo,hi]=r.pick([[0.2,0.4],[0.25,0.5],[0.3,0.5],[0.3,0.6]]);
      const fc=(lo+hi)/2, w=0.54-0.46*Math.cos(2*pi*(D+1)/(L-1));
      const center=transfer?1-fc:fc, neighbor=(transfer?-1:1)*Math.sin(pi*fc)*w/pi;
      return {
        statement:`设计长度 ${L} 的实对称${transfer?"高":"低"}通 FIR。过渡带两端为 ${piLabel(lo)}、${piLabel(hi)} rad/样本，理想截止取其中点。用 w[n]=0.54−0.46cos(2πn/(L−1))，0≤n&lt;L，设计完保留原始系数，不做增益归一化。`,
        fields:[
          num("理想截止频率 ωc / π",fc,"先在同一频率单位下取两端平均。"),
          num("因果化平移 D（拍）",D,"长度 L 对称窗的中心是 (L−1)/2。"),
          num("中心抽头 h[D]",center,"中心窗值是 1。在中心，直接用理想频响的积分，或用 sinc 在零点的极限。"),
          num("相邻抽头 h[D+1]",neighbor,"把 n−D=1 代入矩形频带的逆变换，再乘此处的窗值。")
        ],
        solution:[
          `取 ωc=(${piLabel(lo)}+${piLabel(hi)})/2=${piLabel(fc)}，中心 D=${D}。令 m=n−D。`,
          `理想低通冲激 h低[m] 在 m≠0 时等于 sin(ωc m)/(πm)，在 m=0 时等于 ωc/π=${nice(fc)}。${transfer?"理想高通写为 δ[m]−h低[m]。":""}`,
          `h[D]=${transfer?"1−ωc/π":"ωc/π"}=${nice(center)}。w[D+1]=0.54−0.46cos(2π×${D+1}/${L-1})=${nice(w)}。`,
          `h[D+1]=${transfer?"−":""}sin(${piLabel(fc)})×${nice(w)}/π=${nice(neighbor)}。由于窗和理想冲激响应都关于 D 对称，h[D−1] 也取此值。`
        ]
      };
    }
  };

  bank.firGrid = {
    lesson:"fir", title:"从频率采样设计反推抽头", source:"第7章课件第57–68、73–80页",
    make(r, transfer) {
      const N=r.pick([5,7,9]), D=(N-1)/2, k=transfer?2:1, c=r.pick([1,2,3]), s=r.pick([0.5,1,1.5]);
      const ang=2*pi*k*D/N, H=[s*Math.cos(ang),-s*Math.sin(ang)];
      const mid=(c+2*s)/N, next=(c+2*s*Math.cos(2*pi*k/N))/N;
      return {
        statement:`构造 N=${N} 点线性相位 FIR。零相位采样 A[0]=${c}，A[${k}]=A[${N-k}]=${nice(s)}，其余均为 0。实际 H[m]=A[m]e<sup>−j2πmD/N</sup>，D=(N−1)/2。用带 1/N 的 IDFT 求 h。`,
        fields:[
          vec(`H[${k}] 的 [实部，虚部]`,H,"把频率序号和群延迟一起代入负指数。"),
          num("中心 h[D]",mid,"在中心位置，两项旋转相位都被抵消。"),
          num("相邻 h[D+1]",next,"把共轭的一对相加，再用 IDFT 的 1/N。")
        ],
        solution:[
          `D=${D}，H[${k}]=${nice(s)}e<sup>−j2π×${k}×${D}/${N}</sup>，实部与虚部分别为 ${list(H)}。H[${N-k}] 与其共轭。`,
          `只保留三项非零频率采样。共轭对合并后 h[n]=(${c}+2×${nice(s)}cos(2π×${k}(n−${D})/${N}))/${N}。`,
          `代 n=D 得 ${nice(mid)}，代 n=D+1 得 ${nice(next)}。这组 h[n] 实且对称，并且所有抽头相加应恢复 H[0]=${c}。`
        ]
      };
    }
  };

  function butterDigital(order, t) {
    let b=[1], a=[1];
    if(order%2) {
      b=[t,t];
      a=[1+t,t-1];
    }
    for(let k=1;k<=Math.floor(order/2);k++) {
      const c=2*Math.sin((2*k-1)*pi/(2*order));
      b=polyProduct(b,[t*t,2*t*t,t*t]);
      a=polyProduct(a,[1+c*t+t*t,2*t*t-2,1-c*t+t*t]);
    }
    const a0=a[0];
    return {b:b.map(x=>x/a0),a:a.map(x=>x/a0)};
  }
  bank.butterDesign = {
    lesson:"iir", title:"巴特沃斯从边缘指标算到数字系数", source:"第8章课件第42–45、52–58、64–68页；课堂样卷第五题",
    make(r, transfer) {
      const [fp,fs,As]=r.pick(transfer ? [[0.5,0.7,16],[0.4,0.65,21],[0.3,0.53,18],[0.4,0.7,16]] : [[0.5,0.75,15],[0.4,0.7,16],[0.3,0.6,15],[0.5,0.7,16]]);
      const T=r.pick([0.5,1,2]), t=Math.tan(pi*fp/2), oc=2*t/T, os=2*Math.tan(pi*fs/2)/T, ratio=os/oc;
      const bound=Math.log(10**(As/10)-1)/(2*Math.log(ratio)), N=Math.ceil(bound);
      const {b,a}=butterDigital(N,t);
      const actual=10*Math.log10(1+ratio**(2*N));
      const prototype=N===2?"1/(1+√2P+P²)":"1/[(1+P)(1+P+P²)]";
      return {
        statement:`设计 Butterworth 数字低通。T=${nice(T)} s，半功率边缘 ωc=${piLabel(fp)}，ωs=${piLabel(fs)} rad/样本处至少衰减 ${As} dB，直流增益取 1。采用双线性变换与最低阶原型。令 q=z<sup>−1</sup>，按 q 的升幂填写系数，分母首项归一为 1。小数可保留三位。`,
        fields:[
          vec("预畸变后的 [Ωc, Ωs]（rad/s）",[oc,os],"对两个数字边缘分别使用 (2/T)tan(ω/2)。"),
          num("满足阻带的最小阶数 N",N,"将阻带要求代入 10 log₁₀(1+(Ωs/Ωc)²ᴺ)，最后向上取整。"),
          vec("分子 [b₀,…,bₙ]",b,"令 P=s/Ωc=(1−q)/(tan(ωc/2)(1+q))。先消去复分式，再除以分母常数项。"),
          vec("分母 [a₁,…,aₙ]（不含常数 1）",a.slice(1),"保留分母多项式自身的符号，结构中的反馈支路还要反号。"),
          num("阻带边缘的实际正衰减（dB）",actual,"用取整后的 N 代回幅度平方式。",0.02)
        ],
        solution:[
          `Ωc=(2/T)tan(ωc/2)=${nice(oc)}，Ωs=(2/T)tan(ωs/2)=${nice(os)} rad/s，边缘比 r=Ωs/Ωc=${nice(ratio)}。`,
          `半功率给出 |H|²=1/(1+(Ω/Ωc)<sup>2N</sup>)。阻带需 r<sup>2N</sup>≥10<sup>${As}/10</sup>−1，所以 N≥${nice(bound)}，最小整数为 ${N}。`,
          `归一化原型 Hₚ(P)=${prototype}，P=s/Ωc。代入 P=(1−q)/[${nice(t)}(1+q)]。${N===3?"先把一阶因子写成 [(1+t)+(t−1)q]/[t(1+q)]，再与二阶因子相乘。":""}对二阶因子 1+cP+P²，通分后分子系数为 [1+ct+t², 2t²−2, 1−ct+t²]，其中 t=tan(ωc/2)，c=${N===2?"√2":"1"}。这是 H 的分母因子。`,
          `约去公分母并使 a₀=1，得到 b=${list(b)}，a=${list(a)}。在 q=1 处，分子系数和与分母系数和相等。阻带实际衰减 10 log₁₀(1+r<sup>2N</sup>)=${nice(actual,3)} dB，符合 ${As} dB 指标。`
        ],
        paper:{task:"根据刚算的系数，画正准型流图，并在图旁写两条状态方程。",rubric:[`用一条 ${N} 级延迟链，生成内部节点 w[n] 到 w[n−${N}]。`,`在输入加法器用反馈系数 −aₖ，即 ${list(a.slice(1).map(x=>-x))}。`,`用 b=${list(b)} 连接各延迟抽头与输出加法器。`]}
      };
    }
  };

  bank.chebyOrder = {
    lesson:"iir", title:"切比雪夫Ⅰ型的纹波、阶数与阻带验算", source:"第8章课件第52–57、69–79页（通带等波纹）",
    make(r, transfer) {
      const rp=r.pick([0.5,1,2]), as=r.pick([18,22,28,32]), op=r.pick([2,4,6]);
      const q=r.pick([1.5,2,2.5]), os=q*op;
      const O=transfer
        ? `数字边缘 ωp=π/2，ωs=2 arctan(${nice(q)}) rad/样本，将作双线性变换。`
        : `模拟通带边缘 Ωp=${op} rad/s，阻带边缘 Ωs=${nice(os)} rad/s。`;
      const e=Math.sqrt(10**(rp/10)-1), needed=Math.sqrt(10**(as/10)-1)/e;
      const bnd=Math.acosh(needed)/Math.acosh(q), N=Math.ceil(bnd), C=Math.cosh(N*Math.acosh(q));
      const aReal=10*Math.log10(1+e*e*C*C), butterN=Math.ceil(Math.log(needed)/Math.log(q));
      return {
        statement:`${O}通带最大衰减 Rₚ=${rp} dB，阻带至少 ${as} dB。按通带最大增益为 1 的切比雪夫Ⅰ型设计。边缘归一化为 x=Ω/Ωp。再比较相同指标下的巴特沃斯最低阶数。`,
        fields:[
          num("振幅纹波参数 ε",e,"先把 Rₚ 转成功率比。通带边缘 Cₙ(1)=1。"),
          num("归一化阻带边缘 xs",q,transfer?"将两端的 tan(ω/2) 相除，2/T 会抵消。":"用模拟阻带频率除以通带频率。"),
          num("切比雪夫Ⅰ型最低阶数 N",N,"阻带用 cosh(N arcosh xs)，解出下界后向上取整。"),
          num("该阶的 Cₙ(xs)",C,"可用双曲余弦，也可由 C₀=1、C₁=x 递推。",0.012),
          num("实际阻带边缘正衰减（dB）",aReal,"将算出的 Cₙ(xs) 代回 10 log₁₀(1+ε²Cₙ²)。",0.03),
          num("同样指标、通带边缘恰衰减 Rₚ 的巴特沃斯最低阶数",butterN,"巴特沃斯幅度平方分母为 1+ε²x²ᴺ。除去 ε 后比较两种多项式的增长速度。")
        ],
        solution:[
          `ε=√(10<sup>${rp}/10</sup>−1)=${nice(e)}。${transfer?"预畸变给 xs=tan(ωs/2)/tan(π/4)":"频率归一化给 xs=Ωs/Ωp"}=${nice(q)}。`,
          `令 S=√(10<sup>${as}/10</sup>−1)/ε=${nice(needed)}。需要 cosh(N arcosh xs)≥S，所以 N≥arcosh(S)/arcosh(xs)=${nice(bnd)}，得到 N=${N}。`,
          `C<sub>${N}</sub>(${nice(q)})=cosh(${N} arcosh(${nice(q)}))=${nice(C)}。因此实际衰减为 10 log₁₀(1+ε²C²)=${nice(aReal,3)} dB。`,
          `同一通带边缘标定下，巴特沃斯要使 xs<sup>N</sup>≥S，N≥ln(S)/ln(xs)=${nice(Math.log(needed)/Math.log(q))}，最低 ${butterN} 阶。Ⅰ型切比雪夫把给定纹波用在通带，改变了过渡到阻带的速度。`
        ]
      };
    }
  };

  bank.chebyPole = {
    lesson:"iir", title:"由纹波求切比雪夫极点与直流增益", source:"第8章课件第70–78页",
    make(r, transfer) {
      const N=transfer?r.pick([3,4,5]):r.pick([2,3,4]), eps=r.pick([0.25,0.5,0.75]), op=r.pick([1,2,4]);
      const theta=pi/(2*N), mu=Math.asinh(1/eps)/N;
      const re=-op*Math.sinh(mu)*Math.sin(theta), im=op*Math.cosh(mu)*Math.cos(theta);
      const g=N%2===0?1/Math.sqrt(1+eps*eps):1;
      const x=transfer?1:0.5, C=Math.cos(N*Math.acos(x)), pass=1/Math.sqrt(1+(eps*C)**2);
      const rp=10*Math.log10(1+eps*eps);
      return {
        statement:`模拟切比雪夫Ⅰ型低通，N=${N}，Ωp=${op} rad/s，通带最大增益为 1。${transfer?`通带纹波 Rₚ=${nice(rp,9)} dB。`:`已知 ε=${nice(eps)}。`}取 θ₁=π/(2N)，按上半平面中虚部最大的稳定极点编号 k=1。求这一极点、直流增益及 Ω=${nice(x*op)} rad/s 的幅度。`,
        fields:[
          transfer?num("从 Rₚ 反求 ε",eps,"ε² 是通带最大与最小功率之比减一。"):num("对应通带纹波 Rₚ（dB）",rp,"带内最大幅度归一为 1，最小幅度为 1/√(1+ε²)。",0.015),
          vec("极点 p₁ 的 [实部，虚部]（rad/s）",[re,im],"先算 μ=asinh(1/ε)/N，椭圆半轴还要乘 Ωp。"),
          num("归一化直流幅度 |H(0)|",g,"用 Cₙ(0)=cos(Nπ/2)，留意阶数的奇偶。"),
          num(`Ω=${nice(x*op)} 处的幅度`,pass,"在通带内代 Cₙ(x)=cos(N arccos x)。")
        ],
        solution:[
          `Rₚ=10 log₁₀(1+ε²)=${nice(rp,4)} dB，反用可得 ε=${nice(eps)}。μ=asinh(1/ε)/N=${nice(mu)}，θ₁=π/(2N)=π/${2*N}。`,
          `p₁=Ωp[−sinh(μ)sin(θ₁)+j cosh(μ)cos(θ₁)]，数值 [Re p₁, Im p₁]=${list([re,im])}。负实部对应稳定的因果模拟滤波器。`,
          `C<sub>${N}</sub>(0)=cos(${N}π/2)=${nice(Math.cos(N*pi/2))}，所以 |H(0)|=${nice(g)}。在 x=Ω/Ωp=${nice(x)} 时 C<sub>${N}</sub>(x)=${nice(C)}，幅度 1/√(1+ε²C²)=${nice(pass)}。`
        ]
      };
    }
  };

  bank.analogBand = {
    lesson:"iir", title:"把归一化低通变为带通或带阻", source:"第8章课件第89–98、102–107页",
    make(r, transfer) {
      const mult=r.pick([1,2,3]), edges=r.pick([[1,4],[1,9],[2,8],[2,18]]);
      const lo=mult*edges[0],hi=mult*edges[1],B=hi-lo,oc=Math.sqrt(lo*hi);
      const bs=transfer, b=bs?[1,0,lo*hi]:[0,B,0];
      return {
        statement:`归一化模拟低通原型 Hₚ(P)=1/(1+P)。把它变成${bs?"带阻":"带通"}，半功率边缘为 Ω₁=${lo}、Ω₂=${hi} rad/s。写成 H(s)=(b₂s²+b₁s+b₀)/(s²+a₁s+a₀)，缺的项填 0。`,
        fields:[
          vec("[带宽 B，中心角频率 Ω₀]（rad/s）",[B,oc],"两频率相减得到带宽，相乘后开根得到模拟变换的中心。"),
          vec("分子系数 [b₂,b₁,b₀]",b,bs?"将 P=Bs/(s²+Ω₀²) 代入原型，通分。":"将 P=(s²+Ω₀²)/(Bs) 代入原型，通分。"),
          vec("分母系数 [a₁,a₀]",[B,oc*oc],"分母最高次项已经归一。"),
          num("中心处 |H(jΩ₀)|",bs?0:1,"在所得有理式中令 s=jΩ₀，使 s²+Ω₀² 抵消。")
        ],
        solution:[
          `B=Ω₂−Ω₁=${B}，Ω₀=√(Ω₁Ω₂)=${nice(oc)}，Ω₀²=${lo*hi}。`,
          bs?`带阻取 P=Bs/(s²+Ω₀²)。于是 H(s)=(s²+${lo*hi})/(s²+${B}s+${lo*hi})，中心 jΩ₀ 使分子为 0。`:`带通取 P=(s²+Ω₀²)/(Bs)。于是 H(s)=${B}s/(s²+${B}s+${lo*hi})，中心 jΩ₀ 使分子与分母相同。`,
          `分子按降幂排列是 ${list(b)}，分母是 ${list([1,B,oc*oc])}。把 s=jΩ₁ 或 jΩ₂ 代入时 |P|=1，因此两边缘的增益都是 1/√2。`
        ]
      };
    }
  };

  bank.impulseMap = {
    lesson:"iir", title:"冲激响应不变法的增益与极点", source:"第8章课件第10–23页；分章汇编 8-01",
    make(r, transfer) {
      const T=r.pick([0.2,0.25,0.5,1]), a=r.pick([0.5,1,1.5,2]), g=r.pick([1,2,3]);
      const p=Math.exp(-a*T), b0=T*g;
      return {
        statement: transfer
          ? `从一个因果模拟单极点系统 Hₐ(s)=g/(s+a) 做 h[n]=T hₐ(nT) 采样，T=${nice(T)} s。测得 h[0]=${nice(b0)}，h[1]=${nice(b0*p,9)}。由这两项反推模拟参数，并求数字直流增益。`
          : `给定因果 Hₐ(s)=${g}/(s+${a})，采样周期 T=${nice(T)} s。采用 h[n]=T hₐ(nT) 的冲激响应不变法，取 u[0]=1，写成 H(z)=b₀/(1−p z⁻¹)。`,
        fields:transfer?[
          num("数字极点 p",p,"响应自 n=0 起构成一条等比序列。"),
          vec("模拟参数 [a,g]",[a,g],"由 p=e⁻ᵃᵀ 反推 a，再从 h[0] 反推留数。"),
          num("数字直流增益 H(1)",b0/(1-p),"把因果指数的所有样本加起来。",0.003)
        ]:[
          num("极点 p",p,"将模拟极点 s=−a 按 z=eˢᵀ 映射。"),
          num("分子常数 b₀",b0,"本题的采样约定在 hₐ(nT) 前带 T。"),
          num("数字直流增益 H(1)",b0/(1-p),"在单位圆零频点 q=1 求值。",0.003)
        ],
        solution:[
          `拉氏反变换给 hₐ(t)=g e<sup>−at</sup>u(t)。数字冲激响应 h[n]=Tg(e<sup>−aT</sup>)<sup>n</sup>u[n]。`,
          `公比 h[1]/h[0]=p=e<sup>−${a}×${nice(T)}</sup>=${nice(p,7)}。因此 a=−ln(p)/T=${a}，g=h[0]/T=${g}，b₀=Tg=${nice(b0)}。`,
          `几何级数给 H(z)=${nice(b0)}/(1−${nice(p,7)}z⁻¹)，ROC 为 |z|&gt;${nice(p,7)}。单位圆在 ROC 内，直流增益为 ${nice(b0)}/(1−${nice(p,7)})=${nice(b0/(1-p))}。`
        ]
      };
    }
  };

  bank.whiteFeedback = {
    lesson:"random", title:"白噪声经反馈，算自相关与功率谱", source:"第10章课件第24–27、36–39页例3；课堂样卷第七题",
    make(r, transfer) {
      const a=r.pick([-0.75,-0.5,-0.25,0.25,0.5,0.75]), v=r.pick([0.5,1,2,3]);
      const R=v/(1-a*a), r1=a*R, edges=[v/(1-a)**2,v/(1+a)**2];
      return {
        statement:transfer
          ? `零均值实平稳白噪声驱动稳定因果网络 y[n]=x[n]+a y[n−1]。已测到输出在稳态的 Rᵧ[0]=${nice(R,9)}、Rᵧ[1]=${nice(r1,9)}。反推 a、输入方差和输出功率谱的两个边缘值。`
          : `零均值实平稳白噪声 x[n] 的方差为 ${nice(v)}。网络 y[n]=x[n]+(${nice(a)})y[n−1] 已进入稳态。求自相关 Rᵧ 和功率谱 Sᵧ（每 2π 归一的离散时间功率谱）。`,
        fields:transfer?[
          num("反馈系数 a",a,"m=1 时，当前白噪声与过去输出不相关，故 Rᵧ[1]=aRᵧ[0]。"),
          num("输入 σₓ²",v,"在零延时使用稳态方差方程 Var(y)=Var(x)+a²Var(y)。"),
          vec("[Rᵧ[2], Rᵧ[−2]]",[a*a*R,a*a*R],"正延时继续按 a 递推，实自相关函数为偶函数。"),
          vec("[Sᵧ(0), Sᵧ(π)]",edges,"H=1/(1−az⁻¹)，将 |H|² 乘输入的平坦功率谱。")
        ]:[
          num("输出功率 Rᵧ[0]",R,"将差分方程平方后取期望，交叉项为 0，两侧的输出方差相同。"),
          vec("[Rᵧ[1], Rᵧ[2]]",[r1,a*a*R],"对 m≥1，Rᵧ[m] 与 Rᵧ[m−1] 相差因子 a。"),
          vec("[Sᵧ(0), Sᵧ(π)]",edges,"分母是 |1−a e⁻ʲᵚ|²，在两端分别等于 (1−a)² 和 (1+a)²。")
        ],
        solution:[
          `因果稳定系统 h[n]=aⁿu[n]，|a|=${nice(Math.abs(a))}&lt;1。当前 x[n] 与过去输出不相关，故 Rᵧ[0]=σₓ²+a²Rᵧ[0]。得到 Rᵧ[0]=σₓ²/(1−a²)=${nice(R)}。`,
          `对 m≥1，将 y[n] 与 y[n−m] 相乘取期望，得到 Rᵧ[m]=aRᵧ[m−1]。若反求参数，a=Rᵧ[1]/Rᵧ[0]=${nice(a)}，σₓ²=(1−a²)Rᵧ[0]=${nice(v)}。`,
          `实自相关对称，Rᵧ[m]=${nice(R)}·(${nice(a)})<sup>|m|</sup>。例如 Rᵧ[1]=${nice(r1)}，Rᵧ[2]=${nice(a*a*R)}。`,
          `由 H=1/(1−a z⁻¹)，Sᵧ(ω)=σₓ²/(1+a²−2a cosω)。代入 0 和 π 分别得到 ${list(edges)}。`
        ],
        paper:{task:"在纸上把 k=0 的方差方程和 k≥1 的相关递推分别推一遍。",rubric:["写明稳态、|a|<1 及输入与过去输出不相关。","零时延保留输入方差。正时延递推并借助实偶性补全负时延。","独立由 |H|²Sₓ 写出功率谱的分母，说明反馈通过 y[n−1] 接入。"]}
      };
    }
  };

  bank.whiteFeedforward = {
    lesson:"random", title:"白噪声经两抽头，比较正负时延", source:"第10章课件第24–27、33–35页例2（前馈 FIR）",
    make(r, transfer) {
      const a=r.pick([-0.75,-0.5,0.25,0.5,0.75]), v=r.pick([0.5,1,2,4]);
      const delay=transfer?r.pick([2,3]):1;
      const R=v*(1+a*a), c=v*a;
      const edges=[v*(1+a)**2,v*(1+a*((-1)**delay))**2];
      return {
        statement:`零均值实平稳白噪声方差 σₓ²=${nice(v)}。将一份延迟 ${delay} 拍的输入加回来，y[n]=x[n]+(${nice(a)})x[n−${delay}]。求输出自相关的非零值和功率谱。`,
        fields:[
          num("输出平均功率 Rᵧ[0]",R,"不同输入时刻不相关，注意各项系数须平方。"),
          vec(`[Rᵧ[−${delay}], Rᵧ[${delay}], Rᵧ[${delay+1}]]`,[c,c,0],"比较两份 y 的白噪声项。只有时间下标完全相同的乘积有非零期望。"),
          vec("[Sᵧ(0), Sᵧ(π)]",edges,"两侧的相关脉冲合成 2cos(dω)，其中 d 是前馈延时。")
        ],
        solution:[
          `两个非零抽头为 h[0]=1，h[${delay}]=${nice(a)}。白噪声不同拍的交叉期望为 0，方差 Rᵧ[0]=σₓ²(1+a²)=${nice(R)}。`,
          `相隔 ${delay} 拍时，两个输出恰有一份共同输入，系数乘积为 a。Rᵧ[±${delay}]=aσₓ²=${nice(c)}。其余非零时延的相关值为 0。`,
          `功率谱为 Sᵧ(ω)=σₓ²[1+a²+2a cos(${delay}ω)]。等价地，将 H=1+a e<sup>−j${delay}ω</sup> 的模平方乘 σₓ²。代入 ω=0、π 得 ${list(edges)}。`
        ]
      };
    }
  };

  bank.roundNoise = {
    lesson:"precision", title:"量化噪声经系统后剩多少功率", source:"第11章课件第33–45、61–64页",
    make(r, transfer) {
      const B=r.pick([3,4,5,6,7]), a=r.pick([-0.5,0.25,0.5,0.75]);
      const d=2**(-B), p=d*d/12, gain=transfer?1+a*a:1/(1-a*a), q=p*gain;
      const H=transfer?`H(z)=1+(${nice(a)})z<sup>−1</sup>`:`H(z)=1/[1−(${nice(a)})z<sup>−1</sup>]`;
      return {
        statement:`定点量化器含 ${B} 位小数，步长 Δ=2<sup>−B</sup>。采用四舍五入且没有过载，建模误差均匀分布在 [−Δ/2, Δ/2]，不同采样时刻互不相关。误差只在系统输入端引入一次。后接因果系统 ${H}，求输出噪声功率。`,
        fields:[
          num("量化步长 Δ",d,"B 位小数的最低位权为 2 的负 B 次方。",0.00005),
          num("输入噪声方差 × 10⁶",1e6*p,"均匀分布区间的宽度为 Δ，方差为宽度平方除以 12。",0.02),
          num("噪声功率增益 ∑|h[n]|²",gain,transfer?"写出两只抽头，平方后相加。":"冲激响应是因果指数，对其平方求几何级数。"),
          num("输出噪声功率 × 10⁶",1e6*q,"输入白噪声功率乘以系统冲激响应能量。",0.03)
        ],
        solution:[
          `Δ=2<sup>−${B}</sup>=${nice(d,8)}。由对称均匀误差模型，均值为 0，方差 σₑ²=Δ²/12=${nice(1e6*p,4)}×10<sup>−6</sup>。`,
          transfer?`h[0]=1，h[1]=${nice(a)}，其余为 0。冲激响应能量为 1+a²=${nice(gain)}。`:`h[n]=aⁿu[n]。由于 |a|&lt;1，冲激响应能量为 1+a²+a⁴+…=1/(1−a²)=${nice(gain)}。`,
          `不同拍的误差互不相关，输出功率 σₒ²=σₑ²∑|h[n]|²=${nice(1e6*q,4)}×10<sup>−6</sup>。保持系统相同，多一位小数使步长减半、噪声方差降为原来的四分之一。`
        ]
      };
    }
  };

  bank.feedbackRounding = {
    lesson:"precision", title:"逐拍检查零输入极限环", source:"第11章课件第81–90页；课堂样卷第一题第（4）问",
    make(r, transfer) {
      const B=r.pick([3,4,5]), abs=r.pick([0.625,0.75,0.875]), a=(transfer?-1:1)*abs;
      const d=2**(-B), start=r.pick([2,3,4]), y=[start];
      for(let i=0;i<5;i++) {const f=a*y.at(-1);y.push(Math.sign(f)*Math.floor(Math.abs(f)+0.5))}
      const amp=Math.abs(y.at(-1))*d, period=a<0?2:1;
      return {
        statement:`零输入时，y[n]=Q(a y[n−1])，a=${nice(a)}，单位步长 Δ=2<sup>−${B}</sup>，初值 y[0]=${start}Δ。Q 取最近格点，遇到半步时向远离零的方向舍入。设无溢出，每拍只在写回 y 时量化一次。`,
        fields:[
          vec("依次写出 y[1] 到 y[4]，均以 Δ 为单位",y.slice(1,5),"先在格点编号上乘以 a，再把结果舍入整数。下一拍要使用刚舍入的数。"),
          num("长期输出的绝对值（实际幅度单位）",amp,"找出反复出现的格点编号，再乘 Δ。",0.00005),
          num("进入重复状态后的最小周期（拍）",period,"数清从同一个带符号的状态回到它要经过几拍。")
        ],
        solution:[
          `把 u[n]=y[n]/Δ 写成整数，u[0]=${start}。每一步都是 u[n]=round(a u[n−1])。`,
          `前几次写回依次为 ${y.slice(1,5).map((v,i)=>`${nice(a*y[i])} → ${nice(v)}`).join("，")}。从 u[0] 起的格点轨迹是 ${list(y)}。`,
          `末态${period===1?"保持同一个非零格点":"在一正一负的两个格点间切换"}，代回递推即可验证。长期绝对值为 ${Math.abs(y.at(-1))}Δ=${nice(amp,7)}，最小周期为 ${period} 拍。`,
          `在无限精度下为 y[n]=aⁿy[0] 并衰减到 0。此处每拍写回格点引入非线性，反馈会重复使用这次舍入后的状态。`
        ]
      };
    }
  };
})();
