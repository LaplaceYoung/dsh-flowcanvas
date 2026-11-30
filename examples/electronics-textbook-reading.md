## 模电：反相放大器

先沿着反馈电阻 \(R_f\) 从输出走回反相端。它与输入电阻 \(R_i\) 在同一节点相接，同相端接地。

```tikz
% alt: 反相放大器，标出输入电阻、反馈电阻和输出负载
\usepackage{circuitikz}
\begin{document}
\begin{circuitikz}
\ctikzset{tripoles/op amp/font=\normalsize}
\node[op amp] (A) at (0,0) {};
\draw (A.-) -- ++(-0.65,0) coordinate (S)
      to[R,l_=$R_i$,-o] ++(-2,0) node[left] {$v_i$};
\draw (A.+) -- ++(-0.65,0) node[ground] {};
\draw (A.out) -- ++(0.65,0) coordinate (O)
      to[short,-o] ++(1.35,0) node[right] {$v_o$};
\coordinate (F) at (0,1.55);
\draw (S) node[circ] {} -- (S |- F)
      to[R,l=$R_f$] (O |- F) -- (O) node[circ] {}
      to[R,l_=$R_L$] ++(0,-1.65) node[ground] {};
\end{circuitikz}
\end{document}
```

在线性区、理想运放近似下，反相端近似为零伏，输入电阻和反馈电阻的电流大小相同。因此输出与输入反相，并由电阻比决定幅值。[Fiore §4.2，图 7](https://eng.libretexts.org/Bookshelves/Electrical_Engineering/Electronics/Operational_Amplifiers_and_Linear_Integrated_Circuits_-_Theory_and_Application_(Fiore)/04%3A_Basic_Op_Amp_Circuits/4.02%3A_Inverting_and_Noninverting_Amplifiers)

```latex-figure
% alt: 反相放大器的理想电压增益等于负的反馈电阻与输入电阻之比
\[\frac{v_o}{v_i}=-\frac{R_f}{R_i}\]
```

## 电力电子：从二极管桥到相控桥

先看理想二极管桥的输出。细虚线代表输入正弦，实线把两个半周都翻到正向。横轴用角度，电压用输入峰值归一化，忽略交流侧电抗和二极管压降。

```tikz
% alt: 理想全波整流波形，输入为虚线正弦，输出在两个半周均为正
\usepackage{pgfplots}
\pgfplotsset{compat=1.15}
\begin{document}
\begin{tikzpicture}
\begin{axis}[
    width=10.5cm,height=4.6cm,
    xmin=0,xmax=360,ymin=-1.15,ymax=1.28,
    xlabel={Phase (deg)},ylabel={$v/V_m$},
    xtick={0,90,180,270,360},ytick={-1,0,1},
    axis lines=left, legend columns=2,
    legend style={draw=none,fill=none,at={(1,1.05)},anchor=south east},
]
\addplot[domain=0:360,samples=81,dashed,thick] {sin(x)};
\addlegendentry{Input}
\addplot[domain=0:360,samples=81,very thick,teal] {abs(sin(x))};
\addlegendentry{Output}
\end{axis}
\end{tikzpicture}
\end{document}
```

再对照原书里的全控桥，找出门极脉冲和输出跳变是否发生在同一个横轴刻度。图 4.4 把电路、电压及两组门极时序放在一张图上。可按教材清单里的页码和坐标裁出它，并用 `stem-lineart` 显示。[MIT 6.334，第 4 章图 4.3–4.4](https://ocw.mit.edu/courses/6-334-power-electronics-spring-2007/resources/ch4/)
