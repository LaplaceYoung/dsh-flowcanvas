Compare the input and output timing. The output stays low until the next rising edge.

```html-figure 420x112
<!-- alt: Clock and output waveform with two labeled signal rows -->
<svg width="420" height="104" viewBox="0 0 420 104">
  <text x="2" y="33" fill="currentColor">CLK</text>
  <text x="2" y="81" fill="currentColor">Q</text>
  <path d="M58 34H114V12H170V34H226V12H282V34H338V12H402" fill="none" stroke="#159b80" stroke-width="3"/>
  <path d="M58 81H226V59H338V81H402" fill="none" stroke="#bf702d" stroke-width="3"/>
  <path d="M226 8V94" stroke="currentColor" stroke-dasharray="4 4"/>
</svg>
```

The output transition follows the timing relationship below.

```latex-figure
% alt: First-order step response with gain and time constant
\(\displaystyle v_o(t)=K V_0\left(1-e^{-t/\tau}\right),\qquad\tau=R C.\)
```

Use the circuit labels to check which node the modeled output refers to.

```tikz
% alt: Low-pass RC circuit with output across the capacitor
\usepackage{circuitikz}
\begin{document}
\begin{circuitikz}
\draw (0,0) to[sV,l=$v_i$] (0,2) to[R,l=$R$] (3,2)
 to[C,l=$C$] (3,0) -- (0,0);
\draw (3,2) -- (4,2) node[ocirc,label=right:$v_o$]{};
\end{circuitikz}
\end{document}
```
