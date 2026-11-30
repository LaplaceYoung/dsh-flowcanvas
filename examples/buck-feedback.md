## How a buck converter corrects its output voltage

The converter compares the sensed output with the reference. When the output falls, the voltage error increases. In this simplified loop the controller increases duty cycle, which raises the output. Select **Voltage sense** to trace the return path.

```stem-topology
{
  "title": "Buck converter voltage feedback",
  "nodes": [
    {"id":"compare","label":"Error amplifier","detail":"Compares the voltage reference with the sensed output. The feedback input is subtracted."},
    {"id":"pwm","label":"PWM modulator","detail":"Turns the controller command into the switch duty cycle."},
    {"id":"buck","label":"Buck power stage","detail":"The switch, inductor and capacitor convert the input into a lower DC output."},
    {"id":"sense","label":"Voltage sense","detail":"A divider scales the output voltage before it returns to the negative input."}
  ],
  "edges": [
    {"from":"compare","to":"pwm","label":"Command"},
    {"from":"pwm","to":"buck","label":"Duty cycle"},
    {"from":"buck","to":"sense","label":"Output"},
    {"from":"sense","to":"compare","label":"Feedback","dashed":true}
  ]
}
```

Around a steady operating point, loop gain describes how much a small perturbation changes after one trip around the loop. The [guided RLC example](rlc-resonance.md) shows how a frequency sweep can place magnitude and phase on a shared logarithmic axis.

```stem-sheet
{
  "blocks": [
    {
      "type":"disclosure",
      "label":"See the ideal steady-state relation",
      "blocks":[
        {"type":"markdown","text":"In continuous conduction, the inductor's average voltage is zero over one switching period. For an ideal buck this gives $V_{out} = D V_{in}$. The feedback loop adjusts $D$ to maintain the target against changes in input or load."}
      ]
    }
  ]
}
```
