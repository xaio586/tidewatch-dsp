(() => {
  "use strict";

  const math = (label, expression) =>
    `<math xmlns="http://www.w3.org/1998/Math/MathML" display="block" aria-label="${label}">${expression}</math>`;

  window.transformLessons = {
    sampling: {
      question: "一个 20 Hz 的分量，为什么采完样可能只看得见 12 Hz？",
      intro: "从同一段信号出发。它包含幅度为 1 的 8 Hz 余弦和幅度为 0.5 的 20 Hz 余弦。每隔 T 秒记录一个数，得到的就是 x[n]。",
      steps: [
        {
          title: "先看频率是按秒数，还是按样本数",
          body: "频率 <var>f</var> 表示一秒转几圈，单位是 Hz。模拟角频率 Ω 表示一秒转多少弧度。相邻样本隔 T 秒，所以两次采样之间实际转过 ΩT 弧度，这就是数字角频率 ω。",
          formula: math("T 等于采样率的倒数，数字角频率等于二派乘信号频率除以采样率",
            "<mi>T</mi><mo>=</mo><mfrac><mn>1</mn><msub><mi>f</mi><mi>s</mi></msub></mfrac><mo>,</mo><mspace width='.5em'/><mi>ω</mi><mo>=</mo><mi>Ω</mi><mi>T</mi><mo>=</mo><mfrac><mrow><mn>2</mn><mi>π</mi><mi>f</mi></mrow><msub><mi>f</mi><mi>s</mi></msub></mfrac>")
        },
        {
          title: "把同一段信号用 64 Hz 采样",
          body: "取 <var>t</var>＝<var>n</var>/64。8 Hz 每个样本前进 2π×8/64＝π/4，20 Hz 前进 5π/8。没有量化时，记录的数就是原曲线在这些时刻的高度。两个分量的幅度仍分别为 1 和 0.5。",
          formula: math("采样序列是余弦派 n 除以四，加二分之一余弦五派 n 除以八",
            "<mi>x</mi><mo>[</mo><mi>n</mi><mo>]</mo><mo>=</mo><mi>cos</mi><mo>(</mo><mfrac><mrow><mi>π</mi><mi>n</mi></mrow><mn>4</mn></mfrac><mo>)</mo><mo>+</mo><mfrac><mn>1</mn><mn>2</mn></mfrac><mi>cos</mi><mo>(</mo><mfrac><mrow><mn>5</mn><mi>π</mi><mi>n</mi></mrow><mn>8</mn></mfrac><mo>)</mo>")
        },
        {
          title: "降到 32 Hz，比较两条曲线的采样点",
          body: "20 Hz 每步转 5π/4，与反向转 3π/4 的落点相同。余弦只取这个落点的横坐标，正转和反转给出相同读数。于是 20 Hz 与 32−20＝12 Hz 的余弦在每个采样时刻都相等。采样率的一半 16 Hz 叫奈奎斯特频率。",
          formula: math("对于整数 n，余弦五派 n 除以四等于余弦三派 n 除以四",
            "<mi>cos</mi><mo>(</mo><mfrac><mrow><mn>5</mn><mi>π</mi><mi>n</mi></mrow><mn>4</mn></mfrac><mo>)</mo><mo>=</mo><mi>cos</mi><mo>(</mo><mfrac><mrow><mn>3</mn><mi>π</mi><mi>n</mi></mrow><mn>4</mn></mfrac><mo>)</mo>")
        },
        {
          title: "画采样谱时，先写清横轴",
          body: "理想冲激采样后，在 Ω 轴上每隔 2π/T 复制原谱，各份高度乘 1/T。把横坐标再乘 T 就得到序列的 ω 轴，相邻副本恰好相距 2π。实基带信号的最高频率若为 B，为留出间隔可取采样率大于 2B。恰等于 2B 时要单看频带端点上的谱线。",
          formula: math("模拟角频率轴上的复制间隔是二派除以 T，数字角频率轴上的复制间隔是二派",
            "<msub><mi>Ω</mi><mi>s</mi></msub><mo>=</mo><mfrac><mrow><mn>2</mn><mi>π</mi></mrow><mi>T</mi></mfrac><mo>,</mo><mspace width='.5em'/><msub><mi>Ω</mi><mi>s</mi></msub><mi>T</mi><mo>=</mo><mn>2</mn><mi>π</mi>")
        }
      ],
      exercise: {
        prompt: "一幅模拟频谱只画了一块左高右低的三角形，端点是 400π 和 600π rad/s。令 T＝π/(600π) 秒。怎样在 ω 轴上画出它及两边相邻的副本？",
        steps: [
          "先约分得到 T＝1/600 s。两端都乘 T，左端变成 2π/3，右端变成 π。先在这段上画左高右低的三角形。",
          "整块左移 2π，端点为 −4π/3、−π。整块右移 2π，端点为 8π/3、3π。每次平移都保持斜边方向。",
          "若模拟谱的峰高标为 A，按照这里的连续和离散傅里叶变换定义，序列 DTFT 的对应峰高是 A/T＝600A。原图只给出单侧频带时，按给出的频带作图。"
        ],
        answer: "中央一块在 [2π/3, π]。全部副本的区间是 [2π/3＋2πk, π＋2πk]，其中 k 取任意整数。"
      },
      bridge: "采样给出了一串数。接下来，把每个样本单独送进系统再相加，就能算出整串数经过系统后的结果。"
    },

    lti: {
      question: "知道系统对一个冲激的反应，怎样算出它对整段信号的反应？",
      intro: "δ[n] 只在 n＝0 取 1，别处都是 0。把它移到 k，再乘 x[k]，就能放回第 k 个样本。把这些单个样本加起来，便还原了整个输入。",
      steps: [
        {
          title: "用线性与时不变性各走一步",
          body: "在零初始状态下，把对 δ[n] 的响应记为 h[n]。时不变性保证输入延迟 k 个样本后，响应也延迟 k 个样本。线性保证每份响应可以乘上原权重 x[k] 再相加。这个和就是卷积。",
          formula: math("y[n] 等于对所有 k 求和，x[k] 乘 h[n−k]",
            "<mi>y</mi><mo>[</mo><mi>n</mi><mo>]</mo><mo>=</mo><munderover><mo>∑</mo><mrow><mi>k</mi><mo>=</mo><mo>−</mo><mi>∞</mi></mrow><mi>∞</mi></munderover><mi>x</mi><mo>[</mo><mi>k</mi><mo>]</mo><mi>h</mi><mo>[</mo><mi>n</mi><mo>−</mo><mi>k</mi><mo>]</mo>")
        },
        {
          title: "把两点平均写成卷积",
          body: "设 h[0]＝h[1]＝1/2，其余为 0。计算时刻 n 的输出时，只有 k＝n 与 k＝n−1 的项保留下来。例如输入依次为 2、4、0，之前全为 0，则 y[0]＝1，y[1]＝3，y[2]＝2。",
          formula: math("两点平均的输出是当前样本与前一个样本之和的一半",
            "<mi>y</mi><mo>[</mo><mi>n</mi><mo>]</mo><mo>=</mo><mfrac><mrow><mi>x</mi><mo>[</mo><mi>n</mi><mo>]</mo><mo>+</mo><mi>x</mi><mo>[</mo><mi>n</mi><mo>−</mo><mn>1</mn><mo>]</mo></mrow><mn>2</mn></mfrac>")
        },
        {
          title: "判断因果时，检查负编号的 h",
          body: "也可以把卷积写成各个 h[k] 乘 x[n−k] 的和。若 k＝−2，输出就可能用到未来的 x[n＋2]。因此零状态离散 LTI 系统因果的充要条件是对每个 k＜0 都有 h[k]＝0。h[0] 可以非零。",
          formula: math("当 k 小于零时，因果系统的 h[k] 等于零",
            "<mi>h</mi><mo>[</mo><mi>k</mi><mo>]</mo><mo>=</mo><mn>0</mn><mspace width='.7em'/><mo>(</mo><mi>k</mi><mo>&lt;</mo><mn>0</mn><mo>)</mo>")
        },
        {
          title: "判断稳定时，给输出算一个上界",
          body: "如果所有输入样本的绝对值都不超过 M，卷积的绝对值至多是 M 乘以所有 |h[k]| 的和。离散 LTI 系统有界输入有界输出（BIBO）稳定，当且仅当这串绝对值的总和有限。两点平均的总和为 1。",
          formula: math("单位冲激响应绝对值的总和小于无穷大",
            "<munderover><mo>∑</mo><mrow><mi>k</mi><mo>=</mo><mo>−</mo><mi>∞</mi></mrow><mi>∞</mi></munderover><mo>|</mo><mi>h</mi><mo>[</mo><mi>k</mi><mo>]</mo><mo>|</mo><mo>&lt;</mo><mi>∞</mi>")
        }
      ],
      exercise: {
        prompt: "若 h[n]＝u[n−n₀]，其中 n₀ 是未给定的整数，能直接判断系统是否因果吗？它在什么情况下稳定？",
        steps: [
          "把阶跃的开关时刻找出来。n＜n₀ 时 h[n]＝0，从 n＝n₀ 起 h[n]＝1。",
          "若 n₀≥0，负编号位置全为 0，系统因果。若 n₀＜0，取负编号 n＝n₀ 就有 h[n]＝1，这已经足以判定非因果。",
          "无论开关何时打开，从那个时刻起都有无穷多个 1。因此 ∑|h[n]| 发散。"
        ],
        answer: "因果的充要条件是 n₀≥0。任意有限整数 n₀ 都给出 BIBO 不稳定的系统。"
      },
      bridge: "同一个 LTI 系统遇到一个复指数时，只会改变它的幅度和相位。用 DTFT 把各频率分开看，卷积就能写成乘法。"
    },

    dtft: {
      question: "离散序列只有一串样本，频谱为什么却可以画成连续的曲线？",
      intro: "把频率旋钮停在某个 ω，每个样本 x[n] 乘一个随 n 旋转的复数，再把它们相加，得到一个复数频谱值。ω 可以连续调节。对本课的有限序列，得到的曲线也连续。",
      steps: [
        {
          title: "先算两个最简的频率",
          body: "ω＝0 时，所有旋转因子都等于 1，直接加样本。ω＝π 时，第 n 个旋转因子等于 (−1)<sup>n</sup>，按正、负交替加样本。画幅度图时取复数结果的模。",
          formula: math("离散时间傅里叶变换的定义",
            "<mi>X</mi><mo>(</mo><msup><mi>e</mi><mrow><mi>j</mi><mi>ω</mi></mrow></msup><mo>)</mo><mo>=</mo><munderover><mo>∑</mo><mrow><mi>n</mi><mo>=</mo><mo>−</mo><mi>∞</mi></mrow><mi>∞</mi></munderover><mi>x</mi><mo>[</mo><mi>n</mi><mo>]</mo><msup><mi>e</mi><mrow><mo>−</mo><mi>j</mi><mi>ω</mi><mi>n</mi></mrow></msup>")
        },
        {
          title: "从指数的角度看周期和镜像",
          body: "把 ω 增加 2π，每一项多转 n 圈。n 是整数，所有项都回到原位，所以图每隔 2π 重复。若 x[n] 全为实数，把 ω 换成 −ω 会让每个旋转因子取共轭，因此两侧频谱共轭，幅度相等。",
          formula: math("实序列在负频率处的频谱等于正频率处频谱的共轭",
            "<mi>X</mi><mo>(</mo><msup><mi>e</mi><mrow><mo>−</mo><mi>j</mi><mi>ω</mi></mrow></msup><mo>)</mo><mo>=</mo><msup><mrow><mo>[</mo><mi>X</mi><mo>(</mo><msup><mi>e</mi><mrow><mi>j</mi><mi>ω</mi></mrow></msup><mo>)</mo><mo>]</mo></mrow><mo>∗</mo></msup>")
        },
        {
          title: "移位产生相位，卷积产生乘法",
          body: "给输入延迟 d 个样本，在求和里改元 m＝n−d，能把因子 exp(−jωd) 整体提出。于是幅度不变，相位多了 −ωd。把这件事用到卷积的每个移位项上，就得到零状态响应的 Y＝HX。这里各变换要存在。",
          formula: math("输出频谱等于系统频率响应乘以输入频谱",
            "<mi>Y</mi><mo>(</mo><msup><mi>e</mi><mrow><mi>j</mi><mi>ω</mi></mrow></msup><mo>)</mo><mo>=</mo><mi>H</mi><mo>(</mo><msup><mi>e</mi><mrow><mi>j</mi><mi>ω</mi></mrow></msup><mo>)</mo><mi>X</mi><mo>(</mo><msup><mi>e</mi><mrow><mi>j</mi><mi>ω</mi></mrow></msup><mo>)</mo>")
        },
        {
          title: "遇到整周期的频谱能量积分，回到样本",
          body: "对能量有限的序列，帕塞瓦尔等式把频谱模平方在一个周期上的积分换成样本模平方和。采用本页定义时，积分前有 1/(2π)。考试直接问积分，要把时域平方和乘回 2π。",
          formula: math("时域样本模平方和等于频谱模平方一周期积分除以二派",
            "<munder><mo>∑</mo><mi>n</mi></munder><mo>|</mo><mi>x</mi><mo>[</mo><mi>n</mi><mo>]</mo><msup><mo>|</mo><mn>2</mn></msup><mo>=</mo><mfrac><mn>1</mn><mrow><mn>2</mn><mi>π</mi></mrow></mfrac><msubsup><mo>∫</mo><mrow><mo>−</mo><mi>π</mi></mrow><mi>π</mi></msubsup><mo>|</mo><mi>X</mi><mo>(</mo><msup><mi>e</mi><mrow><mi>j</mi><mi>ω</mi></mrow></msup><mo>)</mo><msup><mo>|</mo><mn>2</mn></msup><mi>d</mi><mi>ω</mi>")
        }
      ],
      exercise: {
        prompt: "从 n＝0 起，六个样本依次为 [0, −1, 2, 0, −2, 1]，其余为 0。求 DTFT 在 0、π 处的值，6 点 DFT 的 X[0]、X[3]，以及一个周期上的频谱模平方积分。",
        steps: [
          "在 ω＝0，只加非零项，−1＋2−2＋1＝0。在 ω＝π，把奇数下标的样本变号，得到 1＋2−2−1＝0。",
          "6 点 DFT 的第 k 个频率是 2πk/6。k＝0 对应 0，k＝3 对应 π。上一行的两个结果可以直接搬过来。",
          "样本平方和是 1＋4＋4＋1＝10。因此从 −π 到 π 的 |X|² 积分等于 2π×10。"
        ],
        answer: "两个 DTFT 值与两个 DFT 值均为 0。频谱模平方积分为 20π。"
      },
      bridge: "DTFT 里的旋转因子对应单位圆上的点。把这个圆的半径也变成变量，就能用 Z 变换同时研究频率与收敛。"
    },

    roc: {
      question: "同一个有理分式为什么能对应两个完全不同的时间序列？",
      intro: "Z 变换对 x[n] 乘 z 的负 n 次幂再求和。把 z 写成 r 与单位复指数的乘积，角度控制旋转，半径决定每一项缩小或放大的速度。那些能使和绝对收敛的 z 组成收敛域（ROC）。",
      steps: [
        {
          title: "先把右边序列写成等比级数",
          body: "取实数 a＞0。对于 x[n]＝a<sup>n</sup>u[n]，有效项在 n≥0，总和从 1 开始，公比为 a/z。公比的模小于 1 才能得到下面的分式，因此 ROC 在极点圆的外侧。",
          formula: math("右边序列的 Z 变换为一除以一减 a 乘 z 的负一次幂，收敛域为 z 的模大于 a",
            "<mi>X</mi><mo>(</mo><mi>z</mi><mo>)</mo><mo>=</mo><mfrac><mn>1</mn><mrow><mn>1</mn><mo>−</mo><mi>a</mi><msup><mi>z</mi><mrow><mo>−</mo><mn>1</mn></mrow></msup></mrow></mfrac><mo>,</mo><mspace width='.5em'/><mo>|</mo><mi>z</mi><mo>|</mo><mo>&gt;</mo><mi>a</mi>")
        },
        {
          title: "换成左边序列，再算同一个和",
          body: "取 x[n]＝−a<sup>n</sup>u[−n−1]。令 m＝−n，m 从 1 起算。总和变成 −∑(z/a)<sup>m</sup>，公比要求 |z|＜a。把这个和化简得到 z/(z−a)，和上一个分式相同。只有 ROC 能告诉你样本在哪一边。",
          formula: math("负 z 除以 a，再除以一减 z 除以 a，等于 z 除以 z 减 a",
            "<mo>−</mo><mfrac><mrow><mi>z</mi><mo>/</mo><mi>a</mi></mrow><mrow><mn>1</mn><mo>−</mo><mi>z</mi><mo>/</mo><mi>a</mi></mrow></mfrac><mo>=</mo><mfrac><mi>z</mi><mrow><mi>z</mi><mo>−</mo><mi>a</mi></mrow></mfrac>")
        },
        {
          title: "把单位圆放到你选的 ROC 里",
          body: "若整个单位圆在 ROC 内，令 z＝e<sup>jω</sup>，Z 变换就在圆上给出绝对收敛的 DTFT。对系统函数 H，这与 h[n] 绝对可和、系统 BIBO 稳定是同一个判断。例如 a＝2 时，外域对应的因果序列不断增长，内域对应的左边序列却稳定。",
          formula: math("在收敛域包含单位圆时，沿单位圆取 Z 变换得到 DTFT",
            "<mi>z</mi><mo>=</mo><msup><mi>e</mi><mrow><mi>j</mi><mi>ω</mi></mrow></msup><mo>,</mo><mspace width='.5em'/><mo>|</mo><mi>z</mi><mo>|</mo><mo>=</mo><mn>1</mn>")
        },
        {
          title: "逆变换的围线积分在挑哪一项",
          body: "在 ROC 内取一条绕原点逆时针一圈的圆 C。把 X(z) 的每项 x[m]z<sup>−m</sup> 乘上 z<sup>n−1</sup> 再积分。只有 m＝n 时幂次为 −1，这一项绕圆积分得 2πj·x[n]，其余整数幂绕圆积分都为 0。除以 2πj 就只留下想找的样本。",
          formula: math("逆 Z 变换围线积分公式",
            "<mi>x</mi><mo>[</mo><mi>n</mi><mo>]</mo><mo>=</mo><mfrac><mn>1</mn><mrow><mn>2</mn><mi>π</mi><mi>j</mi></mrow></mfrac><msub><mo>∮</mo><mi>C</mi></msub><mi>X</mi><mo>(</mo><mi>z</mi><mo>)</mo><msup><mi>z</mi><mrow><mi>n</mi><mo>−</mo><mn>1</mn></mrow></msup><mi>d</mi><mi>z</mi>")
        }
      ],
      exercise: {
        prompt: "H(z)＝1/(1−0.5z⁻¹)＋1/(1−2z⁻¹)。题目只说系统稳定。两个分式分别取哪一侧？系统因果吗？",
        steps: [
          "极点半径为 0.5 和 2。稳定要求 ROC 含半径 1，因此只能选环域 0.5＜|z|＜2。",
          "相对 0.5，环域在外面，第一项还原为 (0.5)<sup>n</sup>u[n]。相对 2，环域在里面，第二项还原为 −2<sup>n</sup>u[−n−1]。",
          "取 n＝−1 时，第一项为 0，第二项为 −1/2。仅这一个负时刻的非零值就足以证明系统非因果。"
        ],
        answer: "h[n]＝(0.5)<sup>n</sup>u[n]−2<sup>n</sup>u[−n−1]。系统稳定、非因果。"
      },
      bridge: "对有限记录，单位圆上的每个角度都可以求频谱。只挑 N 个等间隔角度，就得到便于用计算机保存的 N 点 DFT。"
    },

    dft: {
      question: "同一串数据有一整条 DTFT 曲线，为什么 DFT 只给 N 个数？",
      intro: "拿到 L 个样本，先约定记录之外全为 0，再选择 N≥L 做 DFT。此时每个 DFT 值，就是这段有限记录的 DTFT 在指定角度上的取值。计算点数与实际观测长度可以不同。",
      steps: [
        {
          title: "把第 k 个点换算成真正的频率",
          body: "N 个点把单位圆等分。第 k 个点角度是 2πk/N，间隔是 2π/N。若信号的采样率为 fₛ，对应频率格距是 fₛ/N。把频率画在正负对称的区间时，k＞N/2 的点应读成 (k−N)fₛ/N。",
          formula: math("第 k 个 DFT 点是 DTFT 在二派 k 除以 N 处的值",
            "<mi>X</mi><mo>[</mo><mi>k</mi><mo>]</mo><mo>=</mo><mi>X</mi><mo>(</mo><msup><mi>e</mi><mrow><mi>j</mi><mn>2</mn><mi>π</mi><mi>k</mi><mo>/</mo><mi>N</mi></mrow></msup><mo>)</mo>")
        },
        {
          title: "给 8 Hz 与 20 Hz 找到各自的点",
          body: "用 64 Hz 采下 16 个样本，做 16 点 DFT。每格 4 Hz，8 Hz 对应 k＝2，20 Hz 对应 k＝5。实余弦的负频率分量落在 k＝14 和 11。两种余弦都正好落格，所以其他格的理论值全为零。",
          formula: math("正频率八赫兹和二十赫兹，对应序号二和五",
            "<mi>Δ</mi><mi>f</mi><mo>=</mo><mfrac><mn>64</mn><mn>16</mn></mfrac><mo>=</mo><mn>4</mn><mspace width='.25em'/><mtext>Hz</mtext>")
        },
        {
          title: "用镜像与共轭检查下标",
          body: "一般复序列取共轭后，它的 DFT 等于原频谱先按模 N 反向取点、再取共轭。若原序列为实数，取共轭后序列没变，因此频谱中 k 与 (−k) mod N 两个点互为共轭。k＝0 总与自己配对。N 为偶数时，k＝N/2 也如此。",
          formula: math("x 的共轭的 DFT 在 k 处等于 X 在负 k 模 N 处的共轭",
            "<mi>DFT</mi><mo>{</mo><msup><mi>x</mi><mo>∗</mo></msup><mo>}</mo><mo>[</mo><mi>k</mi><mo>]</mo><mo>=</mo><msup><mi>X</mi><mo>∗</mo></msup><mo>[</mo><mo>(</mo><mo>−</mo><mi>k</mi><mo>)</mo><mspace width='.25em'/><mi>mod</mi><mspace width='.25em'/><mi>N</mi><mo>]</mo>")
        },
        {
          title: "分两次试，把点数和观测长度拆开",
          body: "只在那 16 个样本后补 48 个零，做 64 点 DFT，频率格距变成 1 Hz。原来的 16 个值仍出现在新频谱每隔四格的位置，中间添的是同一条 DTFT 曲线上的取值。再改成真正观测 64 个样本，矩形观察窗时长从 0.25 秒增至 1 秒，这才会缩窄窗谱的主瓣，让接近的谱峰更容易分开。",
          formula: math("旧的十六点变换值等于补零后六十四点变换的每第四个值",
            "<msub><mi>X</mi><mn>16</mn></msub><mo>[</mo><mi>k</mi><mo>]</mo><mo>=</mo><msub><mi>X</mi><mn>64</mn></msub><mo>[</mo><mn>4</mn><mi>k</mi><mo>]</mo>")
        }
      ],
      exercise: {
        prompt: "上面的两条余弦幅度分别为 1 和 0.5，初相位均为 0。按正变换不除以 N 的约定，16 点 DFT 的四个非零值各是多少？",
        steps: [
          "欧拉公式把 A cos(ωn) 拆成两个方向相反的复指数，每个方向的系数都是 A/2。",
          "当 DFT 计算频率与其中一个复指数完全对齐时，16 项同相相加，结果是 16A/2。不同的整数频率格上，这 16 项绕整圈相加为 0。",
          "8 Hz 的 A＝1，正、负两个点都得到 8。20 Hz 的 A＝0.5，两个点都得到 4。这是未归一化的 DFT 值。"
        ],
        answer: "X[2]＝X[14]＝8，X[5]＝X[11]＝4，其余均为 0。四个点的实际频率分别是 ＋8、−8、＋20、−20 Hz。"
      },
      bridge: "DFT 的下标绕 N 一圈会回到原处。这条规则也会出现在时域，所以频域逐点相乘时，时域得到的是循环卷积。"
    },

    circular: {
      question: "为什么用 DFT 相乘再逆变换，卷积尾巴有时会加到开头？",
      intro: "线性卷积把有限序列外的值当成 0。N 点循环卷积让每个序列按 N 周期延拓，于是样本下标相差 N 的位置代表同一个格。差别集中在超出这一周期的那几项。",
      steps: [
        {
          title: "先在直线上算一遍",
          body: "取 x＝[1, 2, 3]，h＝[1, 1]，都从 n＝0 开始。h 的两项表示输出是当前 x 加前一个 x。依次得到 1＋0、2＋1、3＋2、0＋3，线性卷积为 [1, 3, 5, 3]。",
          formula: math("线性卷积的输出为当前和前一个输入之和",
            "<mi>y</mi><mo>[</mo><mi>n</mi><mo>]</mo><mo>=</mo><mi>x</mi><mo>[</mo><mi>n</mi><mo>]</mo><mo>+</mo><mi>x</mi><mo>[</mo><mi>n</mi><mo>−</mo><mn>1</mn><mo>]</mo>")
        },
        {
          title: "只留三个格，看看 n＝3 去哪里",
          body: "在线性结果里，n＝3 的值是 3。在三点循环的下标里，3 mod 3＝0，它要加到第 0 格已有的 1 上。因此三个格依次为 4、3、5。直接用周期输入算第 0 格同样得到 x[0]＋x[2]＝4。",
          formula: math("三点循环卷积的第零个样本等于线性卷积的第零个与第三个样本之和",
            "<msub><mi>y</mi><mn>3</mn></msub><mo>[</mo><mn>0</mn><mo>]</mo><mo>=</mo><mi>y</mi><mo>[</mo><mn>0</mn><mo>]</mo><mo>+</mo><mi>y</mi><mo>[</mo><mn>3</mn><mo>]</mo><mo>=</mo><mn>4</mn>")
        },
        {
          title: "补到足够长就能保留线性卷积",
          body: "两段从 0 起、长度分别为 Lₓ 与 Lₕ 的序列相卷，最后可能非零的下标为 (Lₓ−1)＋(Lₕ−1)。因此取 N≥Lₓ＋Lₕ−1，再给两段信号分别补零至 N 点，就能容纳全部结果。本例 N＝4 时输出为 [1, 3, 5, 3]。",
          formula: math("用于线性卷积的 DFT 长度须至少为两序列长度之和减一",
            "<mi>N</mi><mo>≥</mo><msub><mi>L</mi><mi>x</mi></msub><mo>+</mo><msub><mi>L</mi><mi>h</mi></msub><mo>−</mo><mn>1</mn>")
        },
        {
          title: "换到频域就能逐点相乘",
          body: "同长度 N 的两个频谱逐点相乘，再做 N 点 IDFT，结果恰好是 N 点循环卷积。做题时先确定题目指定的 N 与想要的卷积类型，再决定是否需要补零。实际长序列常借助 FFT 完成正、逆变换。",
          formula: math("循环卷积等于两序列的 DFT 逐点相乘后的逆变换",
            "<msub><mi>y</mi><mi>N</mi></msub><mo>[</mo><mi>n</mi><mo>]</mo><mo>=</mo><msub><mi>IDFT</mi><mi>N</mi></msub><mo>{</mo><mi>X</mi><mo>[</mo><mi>k</mi><mo>]</mo><mi>H</mi><mo>[</mo><mi>k</mi><mo>]</mo><mo>}</mo>")
        }
      ],
      exercise: {
        prompt: "换一组数，x＝[2, 0, 1]，h＝[1, 2]。求线性卷积和三点循环卷积。若用 DFT 得到完整线性结果，最少取几点？",
        steps: [
          "h 的第二个系数为 2，因此 y[n]＝x[n]＋2x[n−1]。沿直线从 n＝0 算到 n＝3，得到 2、4、1、2。",
          "将 n＝3 的末项 2 折回 n＝0，首项由 2 变为 4，其他两项保持原值。",
          "线性卷积长度为 3＋2−1＝4，取 N＝4 即可容纳这四个数。"
        ],
        answer: "线性卷积为 [2, 4, 1, 2]，三点循环卷积为 [4, 4, 1]，所需最小 DFT 长度是 4。"
      },
      bridge: "频域卷积要算好几次 DFT。把一次长 DFT 拆成几个可以重复使用的短 DFT，就得到了 FFT 的思路。"
    },

    fft: {
      question: "四点 FFT 的蝶形到底在加减什么，为什么算完仍是原来那四个 DFT 值？",
      intro: "基 2 按时间抽取 FFT 按输入下标的奇偶分组。每一组先算半长 DFT，再用旋转因子把两组拼成完整频谱。每个输出都等于按 DFT 定义逐项求和的结果。",
      steps: [
        {
          title: "写出偶下标组 E 和奇下标组 O",
          body: "取四点输入 x＝[1, 2, 0, 0]。偶数组 [x[0], x[2]]＝[1, 0]，奇数组 [x[1], x[3]]＝[2, 0]。二点 DFT 依次是两数之和与两数之差，所以 E＝[1, 1]，O＝[2, 2]。",
          formula: math("二点 DFT 将一对值变为它们的和与差",
            "<mo>[</mo><mi>u</mi><mo>,</mo><mi>v</mi><mo>]</mo><mo>↦</mo><mo>[</mo><mi>u</mi><mo>+</mo><mi>v</mi><mo>,</mo><mi>u</mi><mo>−</mo><mi>v</mi><mo>]</mo>")
        },
        {
          title: "同一对中间量给出两个输出",
          body: "对每个 k，先算旋转后的奇数组值 W<sub>N</sub><sup>k</sup>O[k]，其中 N 是变换点数。将它与 E[k] 相加得到 X[k]，相减得到 X[k＋N/2]。同一份乘积可复用。画流图时，两条线在这里分出和、差两路。",
          formula: math("旋转因子 W N 的 k 次幂等于指数负 j 二派 k 除以 N",
            "<msubsup><mi>W</mi><mi>N</mi><mi>k</mi></msubsup><mo>=</mo><msup><mi>e</mi><mrow><mo>−</mo><mi>j</mi><mn>2</mn><mi>π</mi><mi>k</mi><mo>/</mo><mi>N</mi></mrow></msup>")
        },
        {
          title: "把两个蝶形算到底，按自然顺序写结果",
          body: "k＝0 时旋转因子为 1，同一组 E[0]＝1、O[0]＝2 同时给出 X[0]＝3 与 X[2]＝−1。k＝1 时 W₄＝−j，乘 O[1] 得 −2j，同一组给出 X[1]＝1−2j 与 X[3]＝1＋2j。",
          formula: math("四点 DFT 依自然顺序为三、一减二 j、负一、一加二 j",
            "<mi>X</mi><mo>=</mo><mo>[</mo><mn>3</mn><mo>,</mo><mn>1</mn><mo>−</mo><mn>2</mn><mi>j</mi><mo>,</mo><mo>−</mo><mn>1</mn><mo>,</mo><mn>1</mn><mo>+</mo><mn>2</mn><mi>j</mi><mo>]</mo>")
        },
        {
          title: "拿傅里叶性质检查计算",
          body: "X[0] 应等于全部输入样本之和 3。输入为实数，还应有 X[3]＝X[1] 的共轭，这里虚部符号正好相反。以同样方法递归拆分 N＝2 的整数次幂的输入，共有 log₂N 级，每级有 N/2 个蝶形。",
          formula: math("四点 FFT 有二级，每级两个蝶形",
            "<msub><mi>log</mi><mn>2</mn></msub><mn>4</mn><mo>=</mo><mn>2</mn><mo>,</mo><mspace width='.5em'/><mn>4</mn><mo>/</mo><mn>2</mn><mo>=</mo><mn>2</mn>")
        }
      ],
      exercise: {
        prompt: "课堂样卷给了四点序列 [1, 1, 1, 1]，又给了八点序列 [1, 0, 1, 0, 1, 0, 1, 0]。怎样复用同一个四点 DFT 结果求出两题？",
        steps: [
          "四点全 1 的偶、奇两组都是 [1, 1]，其二点 DFT 均为 [2, 0]。合并后 X₄[0]＝2＋2＝4，X₄[2]＝2−2＝0，另两点也为 0。",
          "八点序列的偶下标组成 [1, 1, 1, 1]，直接复用刚算出的 E＝[4, 0, 0, 0]。奇下标全为 0，故 O 的每个频点均为 0。",
          "由于 O 全为 0，四个和分支与四个差分支都等于 E。将 E 顺次写两遍就是八点结果。"
        ],
        answer: "四点 DFT 是 [4, 0, 0, 0]。八点 DFT 是 [4, 0, 0, 0, 4, 0, 0, 0]。"
      },
      bridge: "现在既能读频谱，也能高效计算频谱。进入滤波器时，把系统频率响应与已有的输入频谱逐点相乘，就能预判哪些分量会保留或衰减。"
    }
  };
})();
