// Height is measured above the local road profile. At the lip the tires are
// already ramp.rise above that profile. Both the player and rivals start there.
export function launchVelocity(ramp, gravity) {
  return ramp.power * gravity ** .25;
}

export function flightDuration(ramp, gravity) {
  const velocity = launchVelocity(ramp, gravity);
  const acceleration = 18 * gravity;
  return (velocity + Math.sqrt(velocity * velocity + 2 * acceleration * ramp.rise)) / acceleration;
}

export function flightHeight(ramp, gravity, seconds) {
  if (seconds < 0) return 0;
  return Math.max(0, ramp.rise + launchVelocity(ramp, gravity) * seconds - 9 * gravity * seconds * seconds);
}
