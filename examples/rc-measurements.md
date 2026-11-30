## Where does the capacitor charge fastest?

In a 1 kΩ, 1 µF RC low-pass driven by a 5 V step, compare the capacitor voltage with the charging current at the same time. Select **1 ms** to see the ideal voltage reach about 63% of its final value. The bench-style points and uncertainty are illustrative, simulated data.

```stem-plot
{
  "title": "RC step response",
  "x": {"label": "Time", "unit": "ms"},
  "panels": [
    {
      "name": "Capacitor",
      "y": {"label": "Voltage", "unit": "V"},
      "series": [
        {"name": "Ideal", "samples": [[0,0],[0.25,1.11],[0.5,1.97],[0.75,2.64],[1,3.16],[1.5,3.88],[2,4.32],[3,4.75],[4,4.91]]},
        {"name": "Simulated readings", "mode": "scatter", "samples": [[0.5,1.9,0.12],[1,3.05,0.18],[2,4.28,0.11],[4,4.88,0.10]]}
      ]
    },
    {
      "name": "Charging current",
      "y": {"label": "Current", "unit": "mA"},
      "series": [
        {"name": "Ideal", "samples": [[0,5],[0.25,3.89],[0.5,3.03],[0.75,2.36],[1,1.84],[1.5,1.12],[2,0.68],[3,0.25],[4,0.09]]}
      ]
    }
  ]
}
```

At 1 ms, the simulated capacitor value is 3.05 ± 0.18 V. Does the interval include the ideal prediction of 3.16 V? Use **Reference this sample** to carry the coordinate and readings into the next question.
