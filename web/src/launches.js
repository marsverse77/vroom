// A jump is a physical stretch of road. Its spline interval and width are shared
// by the tyres, the launch detector, the painted approach and both cut faces.
const materials = {
  meadow:'wood', canyon:'dirt', station:'neon', city:'lane', snow:'ice',
  beach:'wood', jungle:'stone', volcano:'stone', candy:'pink', moon:'stone',
  autumn:'wood', rainbow:'pink', ice:'ice', pirate:'wood', dino:'dirt',
  toy:'lane', sunset:'wood', crystal:'stone', reef:'stone', galaxy:'neon',
};
export function makeLaunches(theme, fractions, length, sample) {
  return fractions.map((fraction, i) => {
    const s = fraction * length;
    const span = [18, 25, 20, 22][i];
    const gradeCorrection = Math.max(0, sample(s-span).p.y - sample(s).p.y);
    const rise = [2.4, 3.45, 2.85, 3.1][i] + gradeCorrection;
    return {
      s, start:s - span, rise, gradeCorrection, halfWidth:theme.width / 2, gapEnd:s + [12, 20, 14, 15][i],
      surface:materials[theme.assetFamily??theme.id], power:[8.5, 11, 9.5, 10][i], spin:i % 2 === 1,
    };
  });
}
export function rampHeight(ramp, s) {
  const t = (s - ramp.start) / (ramp.s - ramp.start);
  return t < 0 || t > 1 ? 0 : (ramp.rise-ramp.gradeCorrection)*t*t + ramp.gradeCorrection*t;
}
