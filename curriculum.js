const ATLAS = {
  groups: [
    {name:"信号与系统", kids:["sampling","lti","dtft","roc"]},
    {name:"频谱的计算", kids:["dft","circular","fft"]},
    {name:"滤波器设计", kids:["response","fir","iir"]},
    {name:"随机信号与实现", kids:["random","precision"]}
  ],
  nodes: {
    sampling:["采样与混叠","第 1 章","20 Hz 怎么会变成 12 Hz？","dft"],
    lti:["LTI 与卷积","第 1–2 章","输出的一个样本用到了哪些输入？","dtft"],
    dtft:["DTFT","第 2 章","离散的样本怎样画出连续的频谱？","roc"],
    roc:["Z 变换与 ROC","第 3 章","同一个分式为什么会有两种时域序列？","dft"],
    dft:["DFT 与补零","第 4 章","频谱曲线上的这些点从哪来？","fft"],
    circular:["循环卷积","第 4 章","第四个输出去哪了？","fft"],
    fft:["FFT 蝶形","第 5 章","四个 DFT 系数怎样拆成两次短计算？","response"],
    response:["频率响应","第 6 章","一个滤波器怎样分别改变两个音调？","fir"],
    fir:["FIR 设计","第 7 章","保留低频时，滤波器长度改变了什么？","iir"],
    iir:["IIR 设计","第 8 章","如何从两条衰减要求算出一个滤波器？","response"],
    random:["自相关与功率谱","第 10 章","随机波形没有固定形状，滤波后还能算什么？","precision"],
    precision:["量化与极限环","第 11 章","输入归零后，输出为什么还会卡在一个值？","roc"]
  },
  routes: {
    spectrum:{tag:"从信号到频谱",title:"采样以后，频谱上的点怎么来的？",path:["sampling","dtft","dft","fft"]},
    system:{tag:"从变换到系统",title:"卷积、极点和频率响应怎么连起来？",path:["lti","roc","response","circular"]},
    design:{tag:"从指标到实现",title:"怎样保留低音，再看设计的代价？",path:["response","fir","iir","random","precision"]}
  }
};
const SOURCES = [
  ["《数字信号处理》 · 西安电子科技大学","课程把变换域分析和滤波器设计作为两条主线，专门指出采样、DTFT 与 DFT、Z 变换三者的关系。站内章号依照你的课程。","https://www.icourse163.org/course/XDU-1002200002"],
  ["探究活动设计指南 · PhET","先作出可检验的预测，再操作模型，用图和自己的话解释结果。站内实验可以自由试数，也可以先看问题再动手。","https://phet.colorado.edu/publications/activities-guide/contribution-guidelines.pdf"],
  ["Circles, Sines and Signals · Jack Schaedler","调整谐波并看合成波形，可作为傅里叶分析的另一个可操作视角。","https://jackschaedler.github.io/circles-sines-signals/dft_introduction.html"],
  ["Filter Demo · FAU","在同一输入下看滤波结果，并对照冲激响应、幅频和相频。站内滤波实验也保留同一输入用于比较。","https://lms-spt.e-technik.uni-erlangen.de/demos/filter/"]
];
const PROPERTIES = [
  {name:"时移",question:"把所有样本推迟两拍，哪一张频谱图会变？",dt:"x[n−d] ↔ e<sup>−jωd</sup>X(e<sup>jω</sup>)",z:"x[n−d] ↔ z<sup>−d</sup>X(z)",df:"x[(n−d) mod N] ↔ e<sup>−j2πkd/N</sup>X[k]",why:"在变换求和中换元 m=n−d，指数多出一个因子。它的模为 1，幅度保持，频率越高相位转得越多。DFT 对应循环移动。",check:"x=[1,2,0,0] 循环右移一拍成 [0,1,2,0]。第 1 格由 1−2j 乘 −j，得到 −2−j，模仍是 √5。"},
  {name:"频移",question:"给时域样本乘一个旋转因子，频谱会怎样移动？",dt:"e<sup>jω₀n</sup>x[n] ↔ X(e<sup>j(ω−ω₀)</sup>)",z:"e<sup>jω₀n</sup>x[n] ↔ X(ze<sup>−jω₀</sup>)",df:"e<sup>j2πmn/N</sup>x[n] ↔ X[(k−m) mod N]",why:"时域乘上的指数和定义中的负指数合并，频率变量变成差。DFT 只有在移整数个频点时才能直接这样挪下标。",check:"4 点序列 [1,1,1,1] 的谱为 [4,0,0,0]。逐项乘 [1,j,−1,−j] 后，谱变为 [0,4,0,0]。"},
  {name:"共轭与对称",question:"时域取共轭，对应频域哪一个下标？",dt:"x<sup>∗</sup>[n] ↔ X<sup>∗</sup>(e<sup>−jω</sup>)",z:"x<sup>∗</sup>[n] ↔ X<sup>∗</sup>(z<sup>∗</sup>)",df:"x<sup>∗</sup>[n] ↔ X<sup>∗</sup>[(−k) mod N]",why:"先把指数和系数一同取共轭，再把频率反号，就能恢复定义的负指数。实序列满足 x*=x，因此成对频点互为共轭；若还有循环偶对称，频谱就是实偶的。",check:"[1,2,0,0] 的 4 点 DFT 中 X[1]=1−2j，与它配对的是 X[3]=1+2j。k=0 和偶数 N 时的 k=N/2 自己配自己，值必为实数。"},
  {name:"卷积",question:"为什么频谱相乘，有时算出的是循环卷积？",dt:"x ∗ h ↔ X(e<sup>jω</sup>) H(e<sup>jω</sup>)",z:"x ∗ h ↔ X(z)H(z)",df:"N 点循环卷积 ↔ X[k]H[k]",why:"DTFT 和 Z 变换的时域是整条整数轴。N 点 DFT 按模 N 读下标，越过 N−1 的输出会绕回去。两段从零开始的有限序列，补到 N≥Lₓ+Lₕ−1 就可用 DFT 求线性卷积。",check:"[1,2,3] 与 [1,1] 线性卷积是 [1,3,5,3]。做 3 点循环卷积，尾部 3 加到开头 1，得到 [4,3,5]。"},
  {name:"能量",question:"不逐点积分频谱，怎么知道曲线下的能量？",dt:"∑ |x[n]|² = (1/2π) ∫<sub>−π</sub><sup>π</sup> |X(e<sup>jω</sup>)|² dω",z:"若单位圆上 DTFT 存在，可沿单位圆使用左式。",df:"∑<sub>n</sub> |x[n]|² = (1/N) ∑<sub>k</sub> |X[k]|²",why:"不同频率的复指数在一个周期上彼此正交。平方后积分或求和时交叉项抵消。这里采用正变换不带 1/N 的 DFT 约定。",check:"[1,2,0,0] 的能量为 5；其 4 个频点的模平方为 9、5、1、5，和为 20，除以 4 仍是 5。"}
];
