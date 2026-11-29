## Compare the RC schematic with its gain

The resistor and capacitor set the cutoff. Start from the circuit, then follow the response to see how the output attenuates above the cutoff.

```canvas-object
{"schema":1,"op":"create","key":"rc-schematic","renderer":"tikz","title":"RC low-pass circuit","summary":"A series resistor and shunt capacitor make a first-order low-pass.","props":{"source":"\\usepackage{circuitikz}\n\\begin{document}\n\\begin{circuitikz}\n\\draw (0,0) node[ground]{} to[sV,l=$V_i$] (0,2) to[R,l=$R$] (3,2) to[C,l=$C$] (3,0) node[ground]{};\n\\draw (3,2) -- (4,2) node[right]{$V_o$};\n\\end{circuitikz}\n\\end{document}"}}
```

The normalized frequency is \(f/f_c\). At \(f/f_c=1\), the gain is about −3 dB.

```canvas-object
{"schema":1,"op":"create","key":"rc-gain","renderer":"tikz","title":"RC low-pass gain","summary":"Gain in decibels against normalized frequency.","props":{"source":"\\usepackage{pgfplots}\n\\pgfplotsset{compat=1.17}\n\\begin{document}\n\\begin{tikzpicture}\n\\begin{semilogxaxis}[width=7cm,height=4cm,xlabel={$f/f_c$},ylabel={Gain (dB)},grid=major]\n\\addplot[blue,thick,domain=0.1:10,samples=40] {-10*ln(1+x*x)/ln(10)};\n\\end{semilogxaxis}\n\\end{tikzpicture}\n\\end{document}"}}
```

Open both objects beside the text in Canvas. Under **Organize objects**, select the circuit and then the gain plot. Under **Connections**, label the arrow **Predicts gain** and choose **Connect objects**. Select the connection name to bring both panes into view. Use either endpoint button to revisit its source, or **Reference connection** to draft a follow-up carrying both versions.
