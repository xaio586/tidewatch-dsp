/* Parameterized exam exercises. DFT convention: an unscaled forward transform. */
(() => {
  "use strict";

  const bank = window.ArenaBank ||= {};
  const num = (label, answer, hint, tol = 0.005) => ({ label, kind: "number", answer, hint, tol });
  const vec = (label, answer, hint, tol = 0.005) => ({ label, kind: "vector", answer, hint, tol });
  const choice = (label, answer, options, hint) => ({ label, kind: "choice", answer, options, hint });
  const sum = values => values.reduce((a, b) => a + b, 0);
  const show = v => String(Number(v.toFixed(4))).replace("-", "−");
  const list = a => "[" + a.map(show).join(", ") + "]";
  const term = n => n < 0 ? "(" + show(n) + ")" : show(n);
  const diff = (a, b) => show(a) + " − " + term(b);
  const addText = a => a.map(term).join(" + ");
  const power = (base, exponent) => term(base) + "<sup>" + show(exponent) + "</sup>";
  const indexPair = (re, im) => "[实部, 虚部] = " + list([re, im]);

  bank.samplingBase = {
    lesson: "sampling", title: "采样率、数字角频率与混叠",
    source: "第 1 章课件第 44–51 页 · 分章卷 1-07 · 课后题 1.25 的余弦反推",
    make(r, transfer) {
      const fs = r.pick([40, 48, 64, 80, 96]);
      const d = r.pick([1, 2, 3]);
      const low = fs * d / 8;
      const high = fs - low;
      const positive = 2 * low / fs;
      if (transfer) return {
        statement: "采样率为 <b>" + fs + " Hz</b>，得到 x[n] = cos(" + show(positive) + "πn)。原信号是相位为零的单一余弦，频率在 0 与 " + fs + " Hz 之间。分别找出位于奈奎斯特频率两侧的两个可能原频率，并倒算采样周期。",
        fields: [
          vec("两个可能原频率，由小到大（Hz）", [low, high], "先用 f = (ω/2π)fₛ，再利用离散余弦的偶性与 2π 周期。"),
          num("较高原频率对应的未折回 ω/π", 2 * high / fs, "把较高的 f 代回 ω=2πf/fₛ，保留折回前的数。"),
          num("采样周期 T（ms，保留两位小数即可）", 1000 / fs, "每秒样本数取倒数得到秒，再乘 1000。", 0.011)
        ],
        solution: [
          "由 ω/π=2f/fₛ，主频带内的 f = " + show(positive) + " × " + fs + "/2 = " + show(low) + " Hz。",
          "另一个可能值是 fₛ−f = " + fs + "−" + show(low) + " = " + show(high) + " Hz，未折回 ω/π = " + show(2 * high / fs) + "。",
          "因为 n 是整数，cos[(2π−ω)n] = cos(2πn−ωn) = cos(ωn)。T = 1000/" + fs + " ≈ " + show(1000 / fs) + " ms。"
        ]
      };
      return {
        statement: "已知实基带信号只在 |f| &lt; " + high + " Hz 内有频谱，边界没有冲激谱线。另做一次单音实验，将 " + fs + " Hz 的采样器用于 cos(2π·" + high + "t)。求完整基带的理论临界采样率，再求单音在这次采样后落到主频带的哪个频率。",
        fields: [
          num("完整基带的理论临界采样率（Hz）", 2 * high, "左右两侧频带一起算，它们总共占多宽？"),
          num("此次采样，单音未折回的 ω/π", 2 * high / fs, "以 2πf 除以 fₛ，再去掉 π。"),
          num("折回 [0, fₛ/2] 后的余弦频率（Hz）", low, "当 fₛ/2 < f < fₛ 时，比较 cos(2πfn/fₛ) 和 cos(2π(fₛ−f)n/fₛ)。")
        ],
        solution: [
          "频谱从 −" + high + " 到 " + high + " Hz，复制间隔 fₛ 至少要等于 " + 2 * high + " Hz。本题端点条件允许临界接触。",
          "这次单音的 ω/π = 2×" + high + "/" + fs + " = " + show(2 * high / fs) + "。减去 2 得 " + show(-positive) + "，即主周期内角频率为 −" + show(positive) + "π。",
          "余弦关于角频率是偶函数，所以基带频率取正，f = " + fs + " − " + high + " = " + low + " Hz。"
        ]
      };
    }
  };

  bank.samplingBand = {
    lesson: "sampling", title: "单侧带通谱如何移动与复制",
    source: "第 1 章课件第 44–50 页 · 课后题 1.27 图示单侧频带",
    make(r, transfer) {
      const width = r.pick([4, 6, 8, 10]);
      const m = r.int(2, 5);
      const fs = transfer ? 4 * width : 2 * m * width;
      const low = transfer ? (m + r.pick([9, 10, 11]) / 16) * fs : (m - 1) * width;
      const high = low + width;
      const periods = transfer ? m + 1 : 0;
      const ends = [2 * low / fs - 2 * periods, 2 * high / fs - 2 * periods];
      return {
        statement: "复带通信号的模拟谱仅在 <b>" + show(low) + " &lt; f &lt; " + show(high) + " Hz</b> 非零，其他频率全为零，端点无谱线。均匀采样率 fₛ = " + fs + " Hz。把这一份频带画进数字主周期 [−π, π)，边界只需写极限位置。",
        fields: [
          vec("主周期内两端的 ω/π（从小到大）", ends, "先把两个 f 都换成 2f/fₛ，再给二者减去相同的 2 的整数倍。", 0.01),
          num("每侧相邻谱副本在 ω 轴上相距多少个 π", 2, "整数样本的 DTFT 的周期是多少？"),
          num("该单侧谱避免重叠的理论最低采样率（Hz）", width, "只有题目明确给出的这一带。比较模拟谱宽和相邻副本间距。"),
          ...(transfer ? [num("从折回后的 Hz 频带恢复到原位置，要向右搬移多少 Hz", periods * fs, "数字频率每绕回一圈，Hz 标度下就减去一个 fₛ。")] : [])
        ],
        solution: [
          "原始两端的 ω/π = 2f/fₛ，代入得到 " + list([2 * low / fs, 2 * high / fs]) + "。每减 2 等于沿数字频率轴向左移动一整圈。",
          (periods ? "两端都减去 " + 2 * periods + "，得到 " : "这份频带已在所选一圈内，得到 ") + list(ends) + "。绘图时按此处形状每隔 2π 再复制。",
          "模拟频谱复制的间距为 fₛ，单份宽度为 " + show(high) + " − " + show(low) + " = " + width + " Hz。故 fₛ ≥ " + width + " Hz 即能分开各份。这个结论使用了题设的单侧复谱和理想端点。",
          ...(transfer ? ["按 f = ωfₛ/(2π) 变回 Hz 后，当前一份与原带相距 " + periods + "fₛ，恢复原位置需向右搬移 " + (periods * fs) + " Hz。"] : [])
        ],
        paper: {task:"画出主周期和左右相邻的两份频谱支撑区间。",rubric:["给横轴标 rad/样本和 −π、π。","主周期端点按 2π 取模，保留带宽。","区间整体平移 ±2π，题设没有的负频镜像不另添。"]}
      };
    }
  };

  bank.ltiShift = {
    lesson: "lti", title: "从冲激响应查因果、稳定和输出样本",
    source: "第 2 章课件第 42–52 页 · 课堂样卷 一(1)",
    make(r, transfer) {
      const delay = transfer ? -r.int(1, 3) : r.int(0, 3);
      const a = r.pick([0.25, -0.5, 0.5, 0.75]);
      const b = r.pick([-3, -2, 1, 2, 3]);
      const target = transfer ? 2 : 1;
      const out = a ** target + b * a ** (target - 1);
      return {
        statement: "零状态 LTI 系统的 h[n] = a<sup>n−d</sup>u[n−d]，a = " + show(a) + "，d = " + show(delay) + "，u[0]=1。输入 x[n] = δ[n] + (" + show(b) + ")δ[n−1]。从第一个非零抽头开始，检查系统的时间支撑、绝对可和性和指定时刻的输出。",
        fields: [
          num("h[n] 第一个非零样本的下标", delay, "阶跃的自变量从负变为零时，对应哪一个 n？"),
          choice("系统因果性", delay >= 0 ? "因果" : "非因果", ["因果","非因果"], "检查是否存在负下标且 h[n] ≠ 0。"),
          num("所有 |h[n]| 的和（可填小数）", 1 / (1 - Math.abs(a)), "从 n=d 开始，公比是 |a|，首项为 1。"),
          num("y[" + (delay + target) + "]", out, "单位冲激与 h 卷积得到 h；延迟一拍的冲激给出 h[n−1]。")
        ],
        solution: [
          "u[n−d] 要求 n≥d，故首个非零样本 h[" + show(delay) + "]=1。"+ (delay >= 0 ? "所有 n<0 时 h[n]=0，系统因果。" : "这个样本已经位于负下标，系统非因果。"),
          "令 m=n−d。绝对和等于从 m=0 起的几何级数 1/(1−|a|)=" + show(1 / (1 - Math.abs(a))) + "，有限，所以符合 BIBO 稳定条件。",
          "线性与移不变性给出 y[n]=h[n]+(" + show(b) + ")h[n−1]。在 n=d+" + target + "，两项指数分别为 " + target + " 和 " + (target - 1) + "。",
          "y[" + (delay + target) + "] = " + power(a,target) + " + " + term(b) + "×" + power(a,target-1) + " = " + show(out) + "。"
        ]
      };
    }
  };

  bank.dtftEnergy = {
    lesson: "dtft", title: "从六个样本算特殊频点和频谱积分",
    source: "第 2 章课件第 20、24–26 页、第 3 章第 53–54 页 · 分章卷 2-01（2013–2014 一·1）",
    make(r, transfer) {
      const d = r.int(1, 4), e = r.int(1, 3);
      const x = transfer ? [d,-e,0,d+1,-1,e] : [r.int(-1,1),-d,e,r.int(0,2),-r.int(1,3),d+r.int(-2,2)];
      const dc = sum(x), altern = sum(x.map((v,i)=>v*(i%2?-1:1)));
      const energy = sum(x.map(v=>v*v));
      const lag1 = sum(x.slice(1).map((v,i)=>v*x[i]));
      return {
        statement: "x[n] 在 n=0,…,5 依次为 <b>" + list(x) + "</b>，其余为零，X[k] 取 6 点 DFT，X(e<sup>jω</sup>) 为 DTFT。先读出常量和交替的两个频率分量，再计算积分" + (transfer ? "。附加的带权积分中，权为 e<sup>jω</sup>。" : "。"),
        fields: [
          vec("按 [X[0], X[3]] 填写", [dc,altern], "第 0 格权重全 1；第 3 格取到 ω=π，权重交替为 1、−1。"),
          num("将谱模平方从 −π 积到 π，结果写成 Cπ，求 C", 2*energy, "先在时域算样本的模平方和，然后留意 DTFT 逆变换的 1/(2π)。"),
          ...(transfer ? [num("将谱模平方乘给定的权，从 −π 积到 π 后除以 2π，求结果", lag1, "展开两个求和，积分只保留两序列下标相差一的乘积。")] : [num("6 点 DFT 所有频点的模平方和", 6*energy, "正变换不带缩放，DFT 的 Parseval 关系为频域模平方和等于 N 倍时域能量。")])
        ],
        solution: [
          "ω=0 对应 k=0，直接求和得 " + show(dc) + "。ω=π 对应 k=6/2=3，权为 (−1)<sup>n</sup>，带符号的各项为 " + list(x.map((v,i)=>v*(i%2?-1:1))) + "，和为 " + show(altern) + "。",
          "时域能量 E = " + x.map(v=>power(v,2)).join(" + ") + " = " + energy + "。Parseval 给出 ∫|X|²dω=2πE，因此 C=" + 2*energy + "。",
          transfer ? "展开 |X|² 并乘 e<sup>jω</sup>，完整一圈积分使 n−m=1 的项留下。结果为 Σ x[m+1]x[m]，即 " + addText(x.slice(1).map((v,i)=>v*x[i])) + " = " + show(lag1) + "。" : "改用 6 点 DFT，∑|X[k]|² = 6E = " + 6*energy + "。这里一个式子是积分，另一个式子是有限求和。"
        ]
      };
    }
  };

  bank.dtftInverse = {
    lesson: "dtft", title: "把矩形频带积分回时域",
    source: "第 2 章课件第 23–25 页 · 分章卷 2-02",
    make(r, transfer) {
      const lo = transfer ? r.pick([1/6,1/4,1/3]) : 0;
      const hi = r.pick([1/2,2/3,3/4]);
      const height = r.int(1, 4);
      const finite = n => height * (Math.sin(Math.PI * hi * n) - Math.sin(Math.PI * lo * n)) / n;
      const labels = new Map([[0,"0"],[1/6,"π/6"],[1/4,"π/4"],[1/3,"π/3"],[1/2,"π/2"],[2/3,"2π/3"],[3/4,"3π/4"]]);
      return {
        statement: "一个 2π 周期的实偶 DTFT 在主周期内仅在 " + (lo ? labels.get(lo)+" ≤ |ω| ≤ " : "|ω| ≤ ") + labels.get(hi) + " 时取值 " + height + "，其余取零。答案可保留两位小数。",
        fields: [
          num("零号样本 x[0]", height*(hi-lo), "n=0 时被积指数恒为 1，积分面积除以 2π。", 0.011),
          vec("按 [πx[1], πx[2]] 填写", [finite(1),finite(2)], "频谱偶对称，两边的正弦部分抵消；只在正频通过的区间积分 cos(nω)。", 0.011)
        ],
        solution: [
          "逆 DTFT 为 x[n]=(1/2π)∫X(e<sup>jω</sup>)e<sup>jωn</sup>dω。n=0 时总占用带宽是 2π×(" + show(hi) + "−" + show(lo) + ")，故 x[0]≈" + show(height*(hi-lo)) + "。",
          "n≠0 时，利用偶对称得 x[n]=(" + height + "/π)∫ cos(nω)dω，正频积分下限为 " + labels.get(lo) + "，上限为 " + labels.get(hi) + "。",
          "因此 πx[n]=(" + height + "/n)[sin(n·" + labels.get(hi) + ")−sin(n·" + labels.get(lo) + ")]。代入 n=1、2 得 " + list([finite(1),finite(2)]) + "。"
        ],
        paper:{task:"写下 n≠0 的通式，并解释为何 n=0 应单算。",rubric:["有逆变换的 1/(2π) 及正确的积分区间。","用实偶性把双边积分归为余弦积分。","在 n=0 直接积常数或单独取极限。"]}
      };
    }
  };

  bank.rocPoles = {
    lesson: "roc", title: "由 ROC 选对每一个极点的左右支",
    source: "第 3 章课件第 13–23、32–34、63 页 · 课堂样卷 二(2) · 分章卷 3-01",
    make(r, transfer) {
      const a = r.pick([0.25,0.5,0.75]), b = r.pick([2,3,4]);
      const C = r.int(1,4), D = r.pick([-3,-1,1,2]);
      const A = C+D, B = C*b+D*a;
      const ring = show(a)+" < |z| < "+show(b);
      const outside = "|z| > "+show(b), inside = "|z| < "+show(a);
      const x0 = transfer ? A : C, x1 = transfer ? C*a+D*b : C*a;
      return {
        statement: "令 q=z<sup>−1</sup>。某 LTI 系统的 H(z) = [" + A + " − (" + show(B) + ")q] / [(1−" + a + "q)(1−" + b + "q)]。令部分分式为 C/(1−" + a + "q)+D/(1−" + b + "q)。已知系统 <b>" + (transfer?"因果":"BIBO 稳定") + "</b>。先定系数，再定位 ROC，最后算三个冲激响应样本。大小关系按普通复平面理解。",
        fields: [
          vec("按 [C, D] 填写部分分式系数", [C,D], "通分，比较常数项和 q 项。"),
          choice("收敛域", transfer ? outside:ring, [inside,ring,outside], transfer?"因果有理系统取所有极点以外的共同收敛域。":"BIBO 稳定要求冲激响应绝对可和，单位圆要落入收敛域。"),
          vec("按 [h[−1], h[0], h[1]] 填写", [transfer?0:-D/b,x0,x1], "对每一个极点单独判断。右支为 aⁿu[n]，左支为 −aⁿu[−n−1]。", 0.01)
        ],
        solution: [
          "比较分子有 C+D=" + A + "，" + b + "C+" + a + "D=" + show(B) + "。联立得到 C=" + C + "、D=" + show(D) + "。",
          transfer ? "因果要求两项都取右支，所以 |z|>"+b+"。单位圆落在收敛域外，系统不稳定。" : "稳定要求 |z|=1 包含在域内，因此 " + show(a) + " &lt; |z| &lt; " + b + "。极点 " + a + " 取右支，极点 " + b + " 取左支。",
          transfer ? "h[n]=[" + C + "·" + a + "<sup>n</sup>+(" + show(D) + ")·" + b + "<sup>n</sup>]u[n]。负拍为零，第 0 拍为 C+D，第 1 拍为 Ca+Db。" : "h[n]=C·" + a + "<sup>n</sup>u[n]−D·" + b + "<sup>n</sup>u[−n−1]。第 −1 拍是 −D/" + b + "，第 0、1 拍为 C、Ca。",
          "把数代入可得 " + list([transfer ? 0:-D/b,x0,x1]) + "。"
        ]
      };
    }
  };

  bank.rocContour = {
    lesson: "roc", title: "沿给定的圆积分，抽出逆 Z 变换系数",
    source: "第 3 章课件第 24–31、35–36 页（围线积分与幂级数） · 分章卷 3-01 的 ROC 变式",
    make(r, transfer) {
      const a = r.pick([0.5, 0.75, 1.5, 2]), gain = r.int(1,4);
      const radius = transfer ? a/2 : 2*a;
      const answers = transfer ? [-gain/(a*a),-gain/a,0] : [0,gain,gain*a];
      return {
        statement: "X(z)=" + gain + "z/(z−" + a + ")。用于反演的逆时针圆周 |z|=" + show(radius) + " 完全位于收敛域。由 x[k]=(1/2πj)∮ X(z)z<sup>k−1</sup>dz 求样本，可使用对应收敛域内的几何级数。",
        fields: [
          num("积分时 z 的哪一次幂能绕一圈留下非零值？填指数", -1, "把 z 写成 ρeʲᶿ，dz 中还会提供一个 z 因子。"),
          choice("给定圆周属于哪个 ROC", transfer?"|z| < "+a:"|z| > "+a, ["|z| < "+a,"|z| > "+a], "把圆半径与极点的模比较。"),
          vec(transfer?"按 [x[−2], x[−1], x[0]] 填写":"按 [x[−1], x[0], x[1]] 填写", answers, "展开成 z 的幂，x[k] 是 z 的 −k 次幂的系数。", 0.011)
        ],
        solution: [
          "X(z)z<sup>k−1</sup> 的各项形如 x[n]z<sup>k−n−1</sup>。正规化围线积分只保留指数为 −1 的项，故仅 n=k 留下。",
          transfer ? "圆半径 "+show(radius)+" 小于极点模 "+a+"。把式子写成 X(z)=−"+gain+"(z/"+a+")/[1−z/"+a+"]，按 |z/a|&lt;1 展开。" : "圆半径 "+show(radius)+" 大于极点模 "+a+"。把式子写成 X(z)="+gain+"/(1−"+a+"z<sup>−1</sup>)，按 |a/z|&lt;1 展开。",
          transfer ? "前两项是 −("+gain+"/"+a+")z 和 −("+gain+"/"+power(a,2)+")z²，没有常数项。按题目顺序取 z²、z、1 的系数，得 "+list(answers)+"。" : "前两项是 "+gain+" 和 "+show(gain*a)+"z<sup>−1</sup>，没有 z 的一次项。按题目顺序读出 "+list(answers)+"。"
        ]
      };
    }
  };

  bank.dftConjugate = {
    lesson: "dft", title: "从一对复数频点分离时域实部与虚部",
    source: "第 4 章课件第 49–52 页 · 课堂样卷 三的对称性预备",
    make(r, transfer) {
      const N = r.pick([8,10,12]), k=r.int(1,N/2-1), mirror=N-k;
      const a=r.int(1,5), b=r.pick([-3,-1,1,3]), c=r.int(-3,3), d=r.pick([-4,-2,2,4]);
      const realTime=[(a+c)/2,(b-d)/2];
      const imagTime=[(b+d)/2,(c-a)/2];
      const jImagTime=[(a-c)/2,(b+d)/2];
      return {
        statement:"一个复序列的 "+N+" 点 DFT 在 k="+k+" 处为 "+show(a)+" + ("+show(b)+")j，在 k="+mirror+" 处为 "+show(c)+" + ("+show(d)+")j。令 u[n]=Re{x[n]}，v[n]=Im{x[n]}。全部复数按 [实部, 虚部] 作答。",
        fields:[
          vec("DFT{x*} 在 k="+k+" 的值", [c,-d], "先按 k 找 −k mod N，再取共轭。"),
          vec("DFT{u} 在 k="+k+" 的值", realTime, "时域实部等于 x 与其共轭的半和。"),
          vec((transfer?"DFT{v}":"DFT{jv}")+" 在 k="+k+" 的值", transfer?imagTime:jImagTime, transfer?"v=(x−x*)/(2j)，最后一步“除以 j”等于乘 −j。":"jv=(x−x*)/2，留意题目有无 j。")
        ],
        solution:[
          "−"+k+" 对 "+N+" 取模为 "+mirror+"；镜像后共轭得到 "+list([c,-d])+"。",
          "U[k]=(X[k]+X*[N−k])/2，逐分量取平均得 "+list(realTime)+"。",
          "jV[k]=(X[k]−X*[N−k])/2="+list(jImagTime)+"。"+(transfer?"再乘 −j，将 [p,q] 变成 [q,−p]，所以 V[k]="+list(imagTime)+"。":"题目所求保留因子 j，半差即为答案。"),
          "复核：U[k]+jV[k] 应还原 X[k]，两分量相加得 "+list([a,b])+"。"
        ]
      };
    }
  };

  bank.dftProof = {
    lesson: "dft", title: "配对消去虚部，并检验实偶性的条件",
    source: "第 4 章课件第 49–52 页 · 课堂样卷 三（实偶 DFT 证明）",
    make(r, transfer) {
      const a=r.int(-2,4), b=r.int(1,4), c=r.int(0,3), d=r.int(-2,3);
      const delta=transfer?r.pick([-3,-2,2,3]):0;
      const x=[a,b,c,d,c,b+delta];
      const re=a+b-c-d+delta/2, im=delta*Math.sqrt(3)/2;
      return {
        statement:"实序列 x[0],…,x[5] = <b>"+list(x)+"</b>，按 6 周期下标计算。将 n 和 (−n) mod 6 配对，求 X[1]、X[5] 并判断整个频谱能否保证为实偶。近似值可保留两位小数。",
        fields:[
          vec("与 n=1、2 配对的下标，按顺序填写", [5,4], "对 6 取模，写在 0,…,5 中。"),
          vec("X[1] 的 [实部, 虚部]", [re,im], "k=1 的基频角是 π/3。用 n=0、3 自配，1 与 5、2 与 4 两两配对。",0.011),
          vec("X[5] 的 [实部, 虚部]", [re,-im], "输入为实数，镜像的两个频点互为共轭。",0.011)
        ],
        solution:[
          "1 和 5 配对、2 和 4 配对，0 和 3 自配。k=1 时自配项之和为 "+diff(a,d)+"。",
          "余弦加权实部是 "+show(a)+"−"+term(d)+"+("+b+"+"+term(b+delta)+")/2−("+c+"+"+c+")/2="+show(re)+"。两组正弦的第二组完全相消，第一组虚部为 ("+term(b+delta)+"−"+b+")√3/2≈"+show(im)+"。",
          "故 X[1] 的 "+indexPair(re,im)+"。x[n] 为实数，X[5]=X*[1]，所以 X[5] 的 "+indexPair(re,-im)+"。",
          transfer ? "这次 x[5]≠x[1]，已算得非零虚部。仅凭实数条件，可推出共轭对称。" : "所有配对的虚部对每个 k 都相消，故 X[k] 为实数。再用实序列的共轭对称，便有 X[6−k]=X[k]（按模 6）。"
        ],
        paper:{task:transfer?"从定义证明一般实序列的 DFT 共轭对称，并指出本题不能再推出实偶的那一步。":"写出任意 N 点实循环偶序列的 DFT 也实循环偶的证明。",rubric:[
          "把 −n 和 −k 写成模 N 的下标，明确循环偶的对称中心。",
          transfer?"从实数 x[n] 可把求和整体取共轭，指数变号。":"展开 e 的余弦和正弦，说明配对的正弦项抵消；自配处正弦为零。",
          transfer?"指出数值反例 x[1]≠x[5] 或 Im X[1]≠0。":"再由余弦的偶性或共轭对称推出 X[(−k) mod N]=X[k]。"
        ]}
      };
    }
  };

  bank.convFold = {
    lesson: "circular", title: "手算线性卷积，再折成 N 点循环卷积",
    source: "第 2 章课件第 44–48 页、第 4 章第 60–70 页 · 分章卷 4-13（2012–2013 五·4，原卷第 4 页）",
    make(r, transfer) {
      const x=[r.int(1,3),r.pick([-2,-1,1,2]),r.int(0,3),r.int(1,3)];
      const h=transfer ? [1,r.pick([-2,-1,1,2]),r.pick([-2,-1,1,2])] : [r.int(1,2),r.int(0,2),r.int(1,3),r.int(1,2)];
      const N=transfer?4:6, size=x.length+h.length-1;
      const products=Array.from({length:size},(_,n)=>x.flatMap((v,k)=>n-k>=0&&n-k<h.length?[v*h[n-k]]:[]));
      const linear=products.map(sum);
      const circular=Array.from({length:N},(_,n)=>sum(linear.filter((_,i)=>i%N===n)));
      return {
        statement:"两个序列均从 n=0 起，x="+list(x)+"，h="+list(h)+"，范围外均为零。先在整数轴上逐点卷积，再把结果按 N="+N+" 折回。计算按 n 递增作答，负号要保留。",
        fields:[
          num("既保留全部样本，又保证循环卷积等于线性卷积的最小 N",size,"把两个输入的最后下标相加，再数上 n=0 那一项。"),
          vec("完整的线性卷积序列",linear,"固定输出 n，令 m 从 max(0,n−Lₕ+1) 到 min(n,Lₓ−1)，逐项加 x[m]h[n−m]。"),
          vec(N+" 点循环卷积序列",circular,"把线性输出中下标除以 N 余数相同的项加起来。")
        ],
        solution:[
          "最大非零下标为 ("+x.length+"−1)+("+h.length+"−1)="+(size-1)+"。含 n=0 共 "+size+" 项，故两序列若用 DFT 做无折叠卷积，至少取 "+size+" 点。",
          "用 y[n]=Σx[m]h[n−m] 对齐。各输出的实际乘积之和依次为 "+products.map((terms,n)=>"y["+n+"]="+addText(terms)+"="+show(linear[n])).join("，")+"。",
          "完整的线性卷积为 "+list(linear)+"。折回的项为 "+linear.slice(N).map((v,i)=>"y["+i+"]+y["+(i+N)+"]="+show(linear[i])+"+"+term(v)+"="+show(circular[i])).join("，")+"，其余位置保持原值。",
          "所以 "+N+" 点循环卷积为 "+list(circular)+"。核对两种输出的总和，它们都等于 (Σx)(Σh)="+sum(x)*sum(h)+"。"
        ],
        paper:{task:"在草稿上把 n=2 的卷积和展开成原样本相乘，并画箭头标出哪些末项回卷。",rubric:["h 的索引是 n−m。","乘积只包括两个序列同时有定义的范围。","每条箭头回到同余下标，带负号的项照原符号相加。"]}
      };
    }
  };

  bank.fftFour = {
    lesson:"fft",title:"四点蝶形的中间值与正反推",
    source:"第 5 章课件第 14–26、53–54 页 · 课堂样卷 四 · 分章卷 5-01",
    make(r,transfer) {
      const a=r.int(1,4), b=r.int(1,3), c=r.pick([-2,-1,0]), d=r.pick([-3,-2,0]);
      const x=[a,b,c,d], even=[a+c,a-c], odd=[b+d,b-d];
      const X0=even[0]+odd[0], X2=even[0]-odd[0], X1=[even[1],-odd[1]], X3=[even[1],odd[1]];
      const statement=transfer
        ? "四点 DFT 正变换没有归一化。实输入的 X[0]="+show(X0)+"，X[2]="+show(X2)+"，X[1] 的 "+indexPair(...X1)+"。逆向走两级蝶形，找回偶样本与奇样本。"
        : "按时间抽取计算 x="+list(x)+" 的四点 DFT。E 是 x[0]、x[2] 的二点 DFT，O 是 x[1]、x[3] 的二点 DFT。规定 W₄=e<sup>−j2π/4</sup>。";
      return {
        statement,
        fields:transfer?[
          vec("由 X[0] 和 X[2] 解出 [E[0], O[0]]", [even[0],odd[0]], "上下输出先相加、相减，各除以 2。"),
          vec("由 X[1] 解出 [E[1], O[1]]", [even[1],odd[1]], "这里 E[1]、O[1] 都是实数，X[1]=E[1]−jO[1]。"),
          vec("自然顺序下的四个输入 x[n]",x,"分别逆二点蝶形，偶支放回 0、2，奇支放回 1、3。")
        ]:[
          vec("偶支 [E[0], E[1]]",even,"对 x[0],x[2] 做一加一减。"),
          vec("奇支 [O[0], O[1]]",odd,"对 x[1],x[3] 做一加一减。"),
          vec("按 [X[0], X[2]] 填写", [X0,X2], "k=0 的旋转因子为 1，用偶、奇支的第 0 项合并。"),
          vec("X[1] 的 [实部, 虚部]", X1, "k=1 的旋转因子 W₄=−j，作用于奇支。")
        ],
        solution:transfer?[
          "X[0]=E[0]+O[0]、X[2]=E[0]−O[0]。把给定的 "+show(X0)+"、"+show(X2)+" 分别取半和、半差，得到 "+list([even[0],odd[0]])+"。",
          "X[1]=E[1]−jO[1]，所以 E[1]="+show(even[1])+"、O[1]="+show(odd[1])+"。最后一个频点由共轭对称决定，X[3] 的 "+indexPair(...X3)+"。",
          "E[0]、E[1] 的半和、半差还原 [x[0],x[2]]="+list([a,c])+"。对 O 同样处理得 [x[1],x[3]]="+list([b,d])+"。交错放回是 "+list(x)+"。"
        ]:[
          "先分两支。偶支 "+list([a,c])+" 的二点 DFT 是 "+list(even)+"；奇支 "+list([b,d])+" 的二点 DFT 是 "+list(odd)+"。",
          "第 0 对蝶形给 X[0]=E[0]+O[0]="+show(X0)+"、X[2]=E[0]−O[0]="+show(X2)+"。",
          "第 1 对的旋转因子为 −j，所以上支 X[1]=E[1]−jO[1]，其 "+indexPair(...X1)+"；下支 X[3]=E[1]+jO[1]，其 "+indexPair(...X3)+"。"
        ],
        paper:{task:"画出两级基 2 DIT 流图，每一级写下蝶形的两个输入和两个输出。",rubric:["从上至下写 x[0]、x[2]、x[1]、x[3]。","第一级的二点变换写成和与差。","末级在相应奇支标 W₄=−j，输出恢复自然顺序。"]}
      };
    }
  };

  bank.fftEight = {
    lesson:"fft",title:"八点 DIT 的末级旋转因子",
    source:"第 5 章课件第 18–26、30–35 页 · 课堂样卷 四 · 分章卷 5-02",
    make(r,transfer) {
      const even=[r.int(2,4),r.int(0,2),r.int(-2,0),r.int(-2,1)];
      const odd=[r.int(1,3),r.int(2,4),r.int(-3,-1),r.int(-2,0)];
      const x=even.flatMap((v,i)=>[v,odd[i]]), k=transfer?1:2;
      const atBranch=v=>transfer?[v[0]-v[2],v[3]-v[1]]:[v[0]-v[1]+v[2]-v[3],0];
      const E=atBranch(even), O=atBranch(odd);
      const rot=transfer?[(O[0]+O[1])/Math.SQRT2,(O[1]-O[0])/Math.SQRT2]:[O[1],-O[0]];
      const plus=[E[0]+rot[0],E[1]+rot[1]],minus=[E[0]-rot[0],E[1]-rot[1]];
      return {
        statement:"计算 x="+list(x)+" 的 8 点基 2 DIT。只需要第 k="+k+" 组末级蝶形。偶、奇下标各做 4 点 DFT，分别记为 E、O。下列每个复数都按 [实部, 虚部] 填写，可保留两位小数。",
        fields:[
          vec("偶支 E["+k+"]",E,"先写偶下标的四项，再取它们的四点 DFT 的第 "+k+" 格。",0.011),
          vec("奇支 O["+k+"]",O,"把同一套权重用在奇下标的四项上。",0.011),
          vec("旋转后的 W₈ᵏO[k]",rot,transfer?"W₈=(1−j)/√2，展开一次复数乘法。":"W₈²=−j，留意虚部符号。",0.011),
          vec("按 [Re X[k], Im X[k], Re X[k+4], Im X[k+4]] 填写",[...plus,...minus],"在同一个 E 上分别加、减旋转后的奇支。",0.011)
        ],
        solution:[
          "偶支样本为 "+list(even)+"，奇支样本为 "+list(odd)+"。它们各自的频率格距对应 4 点。",
          (transfer?"4 点第 1 格的权重是 [1,−j,−1,j]。每支 [u,v,w,t] 产生 (u−w)+j(t−v)。":"4 点第 2 格的权重是 [1,−1,1,−1]。每支做一次交替加减。")+"因此 E["+k+"] 的 "+indexPair(...E)+"，O["+k+"] 的 "+indexPair(...O)+"。",
          (transfer?"W₈=(1−j)/√2，若 O=p+jq，乘积为 [(p+q)+j(q−p)]/√2。":"W₈²=−j，若 O=p+jq，乘积为 q−jp。")+"本题乘积的 "+indexPair(...rot)+"。",
          "上支取和得到 X["+k+"] 的 "+indexPair(...plus)+"；下支取差得到 X["+(k+4)+"] 的 "+indexPair(...minus)+"。两者的半和回到 E，可用来验算。"
        ],
        paper:{task:"将这对蝶形放回完整八点 DIT 流图，画出三层并标出该支路的旋转因子。",rubric:["原位迭代 DIT 的输入位倒序是 0,4,2,6,1,5,3,7。","各级蝶距依次为 1、2、4。","同一末级蝶形的两个输出下标相差 4。"]}
      };
    }
  };

  bank.dftGrid = {
    lesson:"dft",title:"补零后频点变密，实际记录有多长",
    source:"第 4 章课件第 89–99 页 · 分章卷 4-02、4-29 至 4-32",
    make(r,transfer) {
      const fs=r.pick([64,96,128,192,256]), L=r.pick([8,16,32]), factor=r.pick([2,4,8]);
      const N=L*factor, bin=r.int(1,L/2-1), a=r.int(1,4), f=bin*fs/L;
      if(transfer) {
        const delta=fs/(2*L);
        return {
          statement:"采样率 "+fs+" Hz，实际连续记录 L="+L+" 点，使用矩形窗，再补零作 N="+N+" 点 DFT。两条谱线相距 "+show(delta)+" Hz。本题明定可分辨判据为“两线中心距至少等于矩形窗主瓣中心到第一零点的距离 fₛ/L”。",
          fields:[
            vec("按 [DFT 频点间隔, 主瓣中心到第一零点的距离]（Hz）填写",[fs/N,fs/L],"前者取决于变换点数，后者取决于实际记录长度。"),
            num("两线间隔相当于几个 DFT 网格间隔",delta/(fs/N),"用两线中心距除以网格间隔。"),
            num("按给定判据，实测记录的最少样本数",Math.ceil(fs/delta),"使 fₛ/L新 ≤ 两线中心距，对 L新 向上取整。")
          ],
          solution:[
            "当前 DFT 网格间隔 fₛ/N="+fs+"/"+N+"="+show(fs/N)+" Hz。",
            "矩形窗 DTFT 有因子 sin(Lω/2)/sin(ω/2)。离中心最近的零点对应 fₛ/L="+show(fs/L)+" Hz，补零不改变这个零点。",
            "两线相隔 "+show(delta/(fs/N))+" 个网格间隔，但 "+show(delta)+" Hz 小于 "+show(fs/L)+" Hz，现有记录达不到题定判据。",
            "要求 L新 ≥ fₛ/Δf线="+fs+"/"+show(delta)+"="+Math.ceil(fs/delta)+"，须获得这么多真实样本。"
          ]
        };
      }
      return {
        statement:"采样率 "+fs+" Hz，连续取 L="+L+" 个真实样本 x[n]="+a+"cos(2π·"+show(f)+"n/"+fs+")，随后补零到 N="+N+"。该音调刚好落在原 "+L+" 点网格的正频非直流、非奈奎斯特格上。正 DFT 不乘归一化因子。",
        fields:[
          num("补零后每格间隔（Hz）",fs/N,"一圈包含 fₛ Hz，均分 N 格。"),
          vec("同一正频率在补零前、后的 k 值",[bin,factor*bin],"分别计算 fL/fₛ 和 fN/fₛ。"),
          num("补零后该频点的 |X[k]|",a*L/2,"余弦分成两个复指数。在正频对应点，有 L 项同相累加。")
        ],
        solution:[
          "两个网格的间隔依次为 fₛ/L="+show(fs/L)+" Hz 和 fₛ/N="+show(fs/N)+" Hz。固定频率 "+show(f)+" Hz，正频下标由 "+bin+" 变为 "+factor*bin+"。",
          "cos 贡献两个系数各为 A/2 的指数。正频支相位全部抵消，得到 A·L/2 = "+a+"×"+L+"/2 = "+a*L/2+"。另一支在 L 项中恰好绕整数圈相消。",
          "补入的 "+(N-L)+" 个样本都是零，原 DTFT 曲线保持，实际记录时宽仍为 L/fₛ = "+show(L/fs)+" s。"
        ]
      };
    }
  };
})();
