For a course-card prototype, start by choosing a target width and a density. Compare the layout at that size first, then add the page context if you want a more specific design recommendation.

```stem-form
{
  "id": "course-card-brief",
  "title": "Course card design brief",
  "fields": [
    {"type":"number","id":"width","label":"Preview width","unit":"px","min":280,"max":1440,"initial":390},
    {"type":"choice","id":"density","label":"Content density","initial":"comfortable","options":[{"label":"Comfortable","value":"comfortable"},{"label":"Compact","value":"compact"}]},
    {"type":"toggle","id":"show-progress","label":"Show course progress","initial":true},
    {"type":"text","id":"page","label":"Where will the card appear?","required":true}
  ],
  "actions": [
    {"id":"compare-density","label":"Compare density","fields":["width","density"]},
    {"id":"draft-prototype","label":"Draft this prototype","fields":["width","density","show-progress","page"]}
  ]
}
```

After an action adds your settings to the composer, add a question such as “How much of the title is visible before it wraps?”
