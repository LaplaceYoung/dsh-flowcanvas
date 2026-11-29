## Buck 的电感电流

开关导通时，电感两端的电压为输入减输出。关断后，二极管接管电流，电感电压变为负值。把占空比调到 60%，然后点电感电流的第一个峰值继续追问。

```canvas-object
{"schema":1,"op":"create","key":"buck","renderer":"power","title":"Buck 变换器","summary":"24 V、100 kHz 的理想 Buck 实验，连续导通时可查看关断拐点。","props":{"type":"buck","inputVolt":24,"switchingHz":100000,"duty":0.5,"inductanceHenry":0.0001,"loadOhm":10}}
```

## 课程卡片

试一下「继续学习」按钮。它会切换预览状态。切到 360 px，选择「引用组件元素」，再点按钮，即可针对它提出修改。

```canvas-object
{"schema":1,"op":"create","key":"course-card","renderer":"html","title":"课程卡片","summary":"显示课程进度和继续学习按钮，支持从按钮发起局部修改。","props":{"height":248,"targets":{"primary-action":"继续学习按钮","progress":"学习进度"},"body":"<style>.course{max-width:440px;padding:18px;background:light-dark(#edf5f0,#20342d);border-radius:12px}.course h3{margin:0 0 6px}.course button{margin-top:12px;padding:12px 18px;background:#18614e;color:white;font:inherit;border:0;border-radius:6px}.course button:hover,.course button:focus-visible{outline:2px solid #51ab8d;outline-offset:3px}.course button[aria-pressed=true]{background:#343c78}@media(max-width:380px){.course button{width:100%}}</style><article class='course'><h3>开关电源基础</h3><p>下一节：电感电流与连续导通模式</p><p data-canvas-target='progress'>学习进度 <meter value='3' min='0' max='8'>3 / 8</meter></p><button type='button' data-canvas-target='primary-action' data-toggle='started'>继续学习</button></article>"}}
```
