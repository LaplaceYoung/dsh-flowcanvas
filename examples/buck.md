改变占空比，观察同一周期内开关导通时间与电感电流的变化。理想连续导通时，平均输出电压等于输入电压乘以占空比。

~~~stem-sheet
{
  "title": "Buck 变换器实验",
  "blocks": [
    {
      "type": "grid",
      "columns": [
        [
          {"type":"markdown","text":"**导通时**\n\n开关接通，电感电压为 $V_{\\mathrm{in}}-V_{\\mathrm{out}}$，电流上升。"}
        ],
        [
          {"type":"markdown","text":"**关断时**\n\n二极管续流，电感电压为 $-V_{\\mathrm{out}}$，电流下降。"}
        ]
      ]
    },
    {
      "type":"power",
      "setup":{"type":"buck","inputVolt":24,"switchingHz":100000,"duty":0.5,"inductanceHenry":0.0001,"loadOhm":10}
    },
    {
      "type":"html",
      "title":"PWM 脉宽观察器",
      "height":140,
      "body":"<style>.period{width:min(100%,360px);height:22px;display:flex;align-items:flex-end}.on{height:100%;width:calc(var(--pulse,50)*1%);border:2px solid #4385b7;border-bottom:0}.off{flex:1;border-bottom:2px solid #4385b7}.readout{display:flex;gap:10px;align-items:center}</style><strong>用脉宽观察一个周期</strong><p class='readout'><label for='pulse'>脉宽比例</label><input id='pulse' type='range' min='5' max='95' value='50' data-bind='pulse'><span><output for='pulse' data-value='pulse'>50</output>%</span></p><div class='period' aria-label='单周期 PWM 示意'><span class='on'></span><span class='off'></span></div><details><summary>脉宽变长时会发生什么？</summary><p>开关每周期导通更久，理想 Buck 的平均输出电压上升。</p></details>"
    }
  ]
}
~~~

试把占空比从 50% 调到 60%，再看电感电流开始下降的时刻移到了哪里。
