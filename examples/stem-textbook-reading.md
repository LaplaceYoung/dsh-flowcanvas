# 从教材图读出受力、概率和成键

## 工程静力学 · 从节点图列平衡方程

先看节点 C。假设两根杆都是受拉，未知力的箭头都从节点指向杆件。竖直向下的箭头是已知荷载 \(P\)。

```tikz
% alt: 节点 C 的自由体图，两根杆的假设拉力沿斜杆向外，荷载 P 向下
\begin{tikzpicture}[>=stealth]
\coordinate (C) at (0,0);
\draw[->,thick,blue!65!black] (C) -- (-2,-1.35) node[left] {$F_{CA}$};
\draw[->,thick,blue!65!black] (C) -- (2,-1.35) node[right] {$F_{CB}$};
\draw[->,thick,red!65!black] (C) -- (0,-2) node[below] {$P$};
\fill (C) circle (1.8pt) node[above] {$C$};
\end{tikzpicture}
```

令水平方向向右、竖直方向向上。平面节点的条件是 \(\sum F_x=0\) 与 \(\sum F_y=0\)。图中的两根杆在受拉假设下都给出向下的分量。在这个对称模型里，解出的两根杆力均为负，表示实际为受压。[Engineering Statics §6.4 节点法](https://engineeringstatics.org/method-of-joints.html)

## 概率统计 · 从横轴读尾概率

横轴用标准差表示。观察蓝色竖线右侧，阴影对应 \(P(Z\ge 1)\)。曲线纵轴表示概率密度，阴影面积才表示概率。

```tikz
% alt: 标准正态密度曲线，z 等于 1 的右尾涂蓝，横轴以标准差计
\usepackage{pgfplots}
\begin{document}
\begin{tikzpicture}
\begin{axis}[width=8cm,height=4.3cm,axis lines=left,xmin=-3.5,xmax=3.5,
  ymin=0,ymax=0.45,xtick={-3,-2,-1,0,1,2,3},ytick={0,0.2,0.4},
  xlabel={$z$},ylabel={$\phi(z)$},xlabel style={at={(axis description cs:1,0)},anchor=west}]
\addplot[draw=none,fill=blue!45,domain=1:3.5,samples=45] {exp(-x^2/2)/sqrt(2*pi)} \closedcycle;
\addplot[thick,domain=-3.5:3.5,samples=90] {exp(-x^2/2)/sqrt(2*pi)};
\addplot[blue!65!black,thick] coordinates {(1,0) (1,0.2419707)};
\end{axis}
\end{tikzpicture}
\end{document}
```

先用均值和标准差把原始值换成 \(z\)，再在图上定位。短表格可用 LaTeX 把符号和单位一起排出来。[OpenIntro Statistics 第 4 版 §4.1](https://www.openintro.org/book/os/)

```latex-figure
% alt: 原始观测值、均值、标准差与标准分数的符号和单位对照表
\begin{tabular}{lcc}
Quantity & Symbol & Unit\\ \hline
Observation & \(x\) & \(\mathrm{cm}\)\\
Mean & \(\mu\) & \(\mathrm{cm}\)\\
Standard deviation & \(\sigma\) & \(\mathrm{cm}\)\\
Standard score & \(z=(x-\mu)/\sigma\) & \(1\)
\end{tabular}
```

## 有机化学 · 从双键读出分子结构

乙烯 \(\mathrm{C_2H_4}\) 有五条 \(\sigma\) 键和一条 \(\pi\) 键。先找图中两条平行线表示的碳碳双键，再看每个碳连着的两个氢。

```tikz
% alt: 乙烯结构式，碳碳双键，两侧碳原子各连接两个氢
\usepackage{chemfig}
\begin{document}
\chemfig{C(-[:150]H)(-[:-150]H)=C(-[:30]H)(-[:-30]H)}
\end{document}
```

碳的 \(sp^2\) 杂化轨道形成共面的 \(\sigma\) 键。两侧垂直于分子平面的 \(2p_z\) 轨道侧向重叠形成 \(\pi\) 键。需要判断轨道相位时，用教材的彩色轨道图，并保留两色和节面。[Chemistry LibreTexts §1.8](https://chem.libretexts.org/Bookshelves/Organic_Chemistry/Organic_Chemistry_I_(Morsch_et_al.)/01%3A_Structure_and_Bonding/1.08%3A_sp_Hybrid_Orbitals_and_the_Structure_of_Ethylene)
