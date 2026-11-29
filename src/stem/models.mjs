export function rcResponse(inputVolt, resistance, capacitance) {
  const tau = resistance * capacitance;
  return {
    tau,
    cutoff: 1 / (2 * Math.PI * tau),
    atTau: -inputVolt * Math.expm1(-1),
    points: Array.from({ length: 121 }, (_, i) => {
      const time = i / 24;
      return [time * tau, -inputVolt * Math.expm1(-time)];
    }),
  };
}

export function rcBode(resistance, capacitance) {
  const cutoff = 1 / (2 * Math.PI * (resistance * capacitance));
  const gain = [];
  const phase = [];
  for (let index = 0; index <= 120; index += 1) {
    const ratio = 10 ** (index / 30 - 2);
    gain.push([ratio * cutoff, -10 * Math.log10(1 + ratio ** 2)]);
    phase.push([ratio * cutoff, -Math.atan(ratio) * 180 / Math.PI]);
  }
  return { cutoff, gain, phase };
}

export function converter(spec, duty) {
  const { type, inputVolt, switchingHz, inductanceHenry, loadOhm } = spec;
  const switchingPeriod = 1 / switchingHz;
  const onTime = duty * switchingPeriod;
  const boost = type === 'boost';
  const outputVolt = boost ? inputVolt / (1 - duty) : inputVolt * duty;
  const averageCurrent = (outputVolt / loadOhm) / (boost ? 1 - duty : 1);
  const ripple = (boost ? inputVolt : inputVolt - outputVolt) * onTime / inductanceHenry;
  const lower = averageCurrent - ripple / 2;
  const upper = averageCurrent + ripple / 2;
  return {
    outputVolt, ripple, lower, upper, continuous: lower > 0,
    voltage: [[0, 0], [0, 1], [onTime, 1], [onTime, 0], [switchingPeriod, 0],
      [switchingPeriod, 1], [switchingPeriod + onTime, 1], [switchingPeriod + onTime, 0], [2 * switchingPeriod, 0]],
    current: [[0, lower], [onTime, upper], [switchingPeriod, lower],
      [switchingPeriod + onTime, upper], [2 * switchingPeriod, lower]],
  };
}

export function numberLabel(value) {
  const magnitude = Math.abs(value);
  if (value === 0) return '0';
  return magnitude >= 1e5 || magnitude < 1e-3
    ? value.toExponential(2)
    : Number(value.toPrecision(4)).toString();
}
