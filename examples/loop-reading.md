# Reading loop gain at the crossover

At the crossover, the loop gain is 0 dB. The phase at that same frequency determines the phase margin.

```stem-sheet
{
  "blocks": [
    {
      "type": "pair",
      "text": "Find the crossover before reading the phase. In this example, the loop crosses 0 dB at 10 kHz.",
      "visual": {
        "type": "formula",
        "title": "Phase margin at crossover",
        "tex": ["|L(j\\omega_c)|=1", "\\mathrm{PM}=180^\\circ+\\angle L(j\\omega_c)"],
        "note": "Here $L$ is the complex loop gain."
      }
    },
    {
      "type": "pair",
      "layout": "stack",
      "text": "Move the shared cursor to 10 kHz. The two panels show 0 dB and −128° at the same point, giving 52° of phase margin. These are illustrative samples.",
      "visual": {
        "type": "plot",
        "title": "Measured loop response",
        "x": {"label": "Frequency", "unit": "Hz", "scale": "log"},
        "panels": [
          {
            "name": "Loop gain magnitude",
            "y": {"label": "Gain above unity", "unit": "dB"},
            "series": [{"name": "Example response", "samples": [[100, 41], [1000, 20], [10000, 0], [100000, -27], [1000000, -61]]}]
          },
          {
            "name": "Loop gain phase",
            "y": {"label": "Phase relative to the command signal", "unit": "°"},
            "series": [{"name": "Example response", "samples": [[100, -82], [1000, -94], [10000, -128], [100000, -174], [1000000, -225]]}]
          }
        ]
      }
    }
  ]
}
```
