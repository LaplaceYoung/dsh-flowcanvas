## Why does the phase cross zero at resonance?

Drive a series RLC circuit and measure across the resistor. Let \(R=20\,\Omega\), \(L=10\,\mathrm{mH}\), and \(C=1\,\mu\mathrm{F}\). The gain peaks at about **1.59 kHz**, where the inductor and capacitor have equal and opposite reactances. The branches of the derivation show how that cancellation appears in the amplitude and phase plots.

```tikz
% alt: An AC source drives a single series loop through resistor R, inductor L, and capacitor C. The output voltage is measured across R.
\usepackage{circuitikz}
\begin{document}
\begin{circuitikz}
\draw (0,0) to[sV,l=$V_{\mathrm{in}}$] (0,2)
  to[R,l=$R$] (2,2) to[L,l=$L$] (4,2)
  to[C,l=$C$] (6,2) -- (6,0) -- (0,0);
\draw[<->] (0.16,1.35) -- (1.84,1.35) node[midway,below] {$V_R$};
\end{circuitikz}
\end{document}
```

```stem-derive
{
  "title": "Series RLC frequency response",
  "steps": [
    {
      "name": "Below resonance",
      "at": 0.5,
      "prose": "The capacitor dominates the net reactance at 0.5 kHz. The resistor output is proportional to the current, so its phase leads the drive. The same reactance suppresses the gain.",
      "tex": [
        "\\begin{aligned}X(\\omega)&=\\omega L-\\frac{1}{\\omega C}\\\\ H_R(j\\omega)&=\\frac{R}{R+jX(\\omega)}\\end{aligned}",
        "\\angle H_R=-\\arctan\\!\\left(\\frac{X}{R}\\right)"
      ]
    },
    {
      "name": "At resonance",
      "at": 1.59155,
      "prose": "The two reactances cancel. At the marked frequency, the amplitude reaches 0 dB and the phase crosses 0°. Both traces refer to the same output voltage.",
      "tex": [
        "\\begin{aligned}\\omega_0 L&=\\frac{1}{\\omega_0 C}\\\\ f_0&=\\frac{1}{2\\pi\\sqrt{LC}}\\approx1.592\\,\\mathrm{kHz}\\end{aligned}",
        "H_R(j\\omega_0)=1"
      ]
    },
    {
      "name": "Half-power bandwidth",
      "at": 1.75864,
      "prose": "At half power, the squared gain is 1/2. The cursor marks the upper half-power point at about 1.759 kHz. The lower point is about 1.440 kHz. The two frequencies differ by about 318 Hz.",
      "tex": [
        "\\begin{aligned}|H_R|^2&=\\frac{R^2}{R^2+X^2}=\\frac12\\\\ |X|&=R,\\qquad \\Delta f=\\frac{R}{2\\pi L}\\end{aligned}"
      ]
    }
  ],
  "plot": {
    "title": "Calculated Bode response",
    "x": {"label": "Frequency", "unit": "kHz", "scale": "log"},
    "panels": [
      {
        "name": "Amplitude",
        "y": {"label": "Gain", "unit": "dB"},
        "series": [{"name": "Across R", "samples": [
          [0.1,-37.98],[0.2,-31.86],[0.3,-28.17],[0.5,-23.15],[0.7,-19.3],[1,-13.84],[1.2,-9.63],
          [1.35,-5.72],[1.44033,-3.01],[1.52,-0.83],[1.59155,0],[1.67,-0.91],[1.75864,-3.01],[1.9,-6.2],
          [2.2,-10.74],[3,-16.71],[5,-23.02],[10,-29.72],[20,-35.91],[30,-39.46],[100,-49.94]
        ]}]
      },
      {
        "name": "Phase",
        "y": {"label": "Angle", "unit": "°"},
        "series": [{"name": "Across R", "samples": [
          [0.1,89.28],[0.2,88.54],[0.3,87.76],[0.5,86.01],[0.7,83.78],[1,78.27],[1.2,70.74],
          [1.35,58.84],[1.44033,45],[1.52,24.71],[1.59155,0],[1.67,-25.7],[1.75864,-45],[1.9,-60.68],
          [2.2,-73.11],[3,-81.6],[5,-85.95],[10,-88.13],[20,-89.08],[30,-89.39],[100,-89.82]
        ]}]
      }
    ]
  }
}
```

Try moving the sample cursor to the low side of the peak. Why do the two half-power points have the same gain but opposite phase signs?
