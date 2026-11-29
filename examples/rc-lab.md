## Why does the cutoff move?

For an ideal RC low-pass, the time constant is \(\tau=RC\) and the cutoff is \(f_c=1/(2\pi RC)\). Sweep resistance with the slider, then select a different capacitor. Watch how the current point and the full cutoff curve move.

```stem-lab
{
  "title": "RC low-pass cutoff",
  "controls": [
    {"type":"range","id":"r","label":"Resistance","min":1,"max":20,"step":0.5,"initial":10,"unit":"kΩ"},
    {"type":"choice","id":"c","label":"Capacitance","initial":1,"options":[{"label":"0.47 µF","value":0.47},{"label":"1 µF","value":1},{"label":"2.2 µF","value":2.2}]}
  ],
  "results": [
    {"id":"tau","label":"Time constant","unit":"ms","formula":{"op":"multiply","args":["r","c"]}},
    {"id":"denominator","label":"Cutoff denominator","hidden":true,"formula":{"op":"multiply","args":["tau",6.283185307179586]}},
    {"id":"cutoff","label":"Cutoff","unit":"Hz","formula":{"op":"divide","args":[1000,"denominator"]}}
  ],
  "plot":{"input":"r","result":"cutoff","xLabel":"Resistance (kΩ)","yLabel":"Cutoff (Hz)"}
}
```

Doubling resistance doubles the time constant and halves the cutoff. Larger capacitance lowers the curve at every resistance in this sweep.
