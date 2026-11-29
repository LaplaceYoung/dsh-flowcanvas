The voltage sweep has two stages. First establish the sweep range, then measure the response. The stage names below describe the simulation as it runs.

```ag-ui-progress
{"type":"RUN_STARTED","threadId":"rc-lab","runId":"voltage-sweep"}
{"type":"STATE_SNAPSHOT","snapshot":{"title":"RC voltage sweep","detail":"Preparing the frequency range","percent":0}}
{"type":"STEP_STARTED","stepName":"Prepare sweep"}
{"type":"STATE_DELTA","delta":[{"op":"replace","path":"/percent","value":25}]}
{"type":"STEP_FINISHED","stepName":"Prepare sweep"}
{"type":"STEP_STARTED","stepName":"Measure response"}
{"type":"STATE_DELTA","delta":[{"op":"replace","path":"/detail","value":"Measuring the frequency response"},{"op":"replace","path":"/percent","value":60}]}
{"type":"STEP_FINISHED","stepName":"Measure response"}
{"type":"STATE_SNAPSHOT","snapshot":{"title":"RC voltage sweep","detail":"Response calculated across the frequency range","percent":100}}
{"type":"RUN_FINISHED","threadId":"rc-lab","runId":"voltage-sweep"}
```

The cutoff is where the magnitude falls to (1/\sqrt{2}) of the low-frequency value.
