Choose how many points the course card should show before asking for a matching prototype. The number below reflects the slider.

```a2ui
{"version":"1.0","createSurface":{"surfaceId":"course-card","catalogId":"https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json","dataModel":{"points":40,"description":"Course preview · Intro to Signals"}}}
{"version":"1.0","updateComponents":{"surfaceId":"course-card","components":[{"id":"root","component":"Card","child":"body"},{"id":"body","component":"Column","children":["description","points","actions"]},{"id":"description","component":"Text","text":{"@path":"/description"}},{"id":"points","component":"Slider","label":"Points to show","min":0,"max":100,"steps":10,"value":{"@path":"/points"}},{"id":"actions","component":"Row","children":["preview","compact"]},{"id":"preview","component":"Button","variant":"primary","child":"request-label","action":{"event":{"name":"requestPreview","userMessage":"Draft the course card","context":{"points":{"@path":"/points"},"layout":"full"}}}},{"id":"request-label","component":"Text","text":"Draft the course card"},{"id":"compact","component":"Button","child":"compact-label","action":{"event":{"name":"requestPreview","userMessage":"Draft a compact course card","context":{"points":{"@path":"/points"},"layout":"compact"}}}},{"id":"compact-label","component":"Text","text":"Try a compact layout"}]}}
{"version":"1.0","updateDataModel":{"surfaceId":"course-card","path":"/points","value":50}}
```

Review the reference in your draft, add any constraints, and send it when ready.
