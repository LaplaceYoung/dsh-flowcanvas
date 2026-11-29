## 从信号看占空比

占空比表示每个周期内信号处在高电平的时间比例。把占空比拉到 75%，观察同一个周期里哪一段变长。

```stem-sheet
{
  "blocks": [
    {
      "type": "pair",
      "position": "end",
      "text": "**只改变高电平的长度。** 一个周期固定为 10 µs。占空比从 50% 增到 75% 时，高电平从 5 µs 增到 7.5 µs，低电平缩短到 2.5 µs。",
      "visual": {
        "type": "html",
        "title": "可调占空比",
        "height": 150,
        "body": "<style>.pulse{padding:12px 8px}.pulse label{display:block}.pulse input{width:100%;margin:10px 0;accent-color:#3876da}.track{height:6px;background:light-dark(#e5e7eb,#3e414a)}.high{height:100%;width:calc(var(--duty)*1%);background:#3876da}</style><div class='pulse'><label for='duty'>占空比 <output data-value='duty'>50</output>%</label><input id='duty' data-bind='duty' type='range' min='5' max='95' step='5' value='50'><div class='track'><div class='high'></div></div></div>"
      }
    },
    {
      "type": "table",
      "caption": "周期为 10 µs 时的三个工况",
      "columns": ["占空比 (%)", "高电平 (µs)", "低电平 (µs)"],
      "rows": [[25, 2.5, 7.5], [50, 5, 5], [75, 7.5, 2.5]]
    },
    {
      "type": "disclosure",
      "label": "为什么改变占空比不改变频率？",
      "blocks": [{"type": "markdown", "text": "频率只取决于完整周期的长度。这里的周期固定为 10 µs，所以频率一直是 100 kHz。滑块只改变周期内的高、低电平分配。"}]
    }
  ]
}
```

比较三个工况时，先核对每一行的高、低电平时间之和，再观察哪个量随占空比增加。
