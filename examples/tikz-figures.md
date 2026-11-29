The RC low-pass takes its output across the capacitor. The arrow at the top marks the node whose voltage is measured.

```tikz
% alt: RC low-pass schematic, with the output node between the resistor and capacitor.
\usepackage{circuitikz}
\begin{document}
\begin{circuitikz}
\draw (0,0) to[sV,l=$V_{\mathrm{in}}$] (0,2)
  to[R,l=$R$] (3,2) to[C,l=$C$] (3,0) -- (0,0);
\draw (3,2) node[circ]{} -- (4,2) node[ocirc]{} node[right] {$V_{\mathrm{out}}$};
\end{circuitikz}
\end{document}
```

The magnitude is \(20\log_{10}|H(f)|\). At \(f=f_c\), the magnitude drops to about \(-3\,\mathrm{dB}\).

```tikz
% alt: Log-frequency magnitude plot with a knee near the cutoff and a falling high-frequency asymptote.
\usepackage{pgfplots}
\begin{document}
\begin{tikzpicture}
\begin{semilogxaxis}[width=9cm,height=5.5cm,xlabel={$f/f_c$},ylabel={Gain (dB)},grid=major]
\addplot[blue,thick,domain=0.1:10,samples=80] {-10*ln(1+x*x)/ln(10)};
\addplot[only marks,mark=*] coordinates {(1,-3.0103)};
\end{semilogxaxis}
\end{tikzpicture}
\end{document}
```
