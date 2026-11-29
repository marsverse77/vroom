import './star-pickups.css';

const quietMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// A small pool of compositor layers. The track supplies the contact point,
// and the counter supplies the destination in either phone orientation.
export function createStarFeedback(counter, world) {
  const pill = counter.parentElement;
  const layer = document.createElement('div');
  layer.className = 'star-pickups';
  layer.setAttribute('aria-hidden', 'true');
  pill.closest('.race-ui').append(layer);

  const slots = Array.from({ length: 3 }, () => {
    const glow = document.createElement('i');
    const token = document.createElement('i');
    glow.className = 'star-contact';
    token.className = 'star-flight';
    layer.append(glow, token);
    return { glow, token };
  });
  let next = 0;
  let pulse;

  return function collect(index, time, gentle) {
    const quiet = gentle || quietMotion.matches;
    const star = world.track.stars[index];
    const frame = world.track.sample(star.s, world.effectFrame);
    const point = frame.p.addScaledVector(frame.right, star.lane);
    point.y += 1.3 + Math.sin(time * 3 + index) * .18;
    point.project(world.camera);
    const visible = point.z >= -1 && point.z <= 1 && Math.abs(point.x) < 1 && Math.abs(point.y) < 1;
    const fly = visible && !quiet;

    pulse?.cancel();
    pulse = pill.animate(quiet ? [
      { color: '#fffaf0', borderColor: '#fff3a2' },
      { color: '#ffe36a', borderColor: '#0d5caa' },
    ] : [
      { transform: 'rotate(-3deg) scale(1)' },
      { transform: 'rotate(-3deg) scale(1.17)', borderColor: '#fff3a2', offset: .35 },
      { transform: 'rotate(-3deg) scale(1)' },
    ], { duration: quiet ? 380 : 280, delay: fly ? 385 : 0, easing: 'ease-out' });
    if (!visible) return;

    const slot = slots[next];
    next = (next + 1) % slots.length;
    for (const element of [slot.glow, slot.token]) {
      for (const animation of element.getAnimations()) animation.cancel();
    }
    const area = layer.getBoundingClientRect();
    const x = (.5 + point.x * .5) * area.width;
    const y = (.5 - point.y * .5) * area.height;
    slot.glow.style.left = x + 'px';
    slot.glow.style.top = y + 'px';
    slot.glow.animate(quiet ? [
      { opacity: .8, transform: 'scale(.55)' },
      { opacity: 0, transform: 'scale(.55)' },
    ] : [
      { opacity: .95, transform: 'scale(.40) rotate(-14deg)' },
      { opacity: 1, transform: 'scale(.9) rotate(3deg)', offset: .33 },
      { opacity: 0, transform: 'scale(1.22) rotate(9deg)' },
    ], { duration: quiet ? 180 : 360, easing: 'ease-out' });
    if (!fly) return;

    const goal = pill.getBoundingClientRect();
    const dx = goal.left - area.left + goal.width * .30 - x;
    const dy = goal.top - area.top + goal.height * .50 - y;
    const lift = Math.min(80, Math.abs(dy) * .40, y * .32);
    // Follow a short upward arc with a warm tracer behind the token.
    slot.token.style.left = x + 'px';
    slot.token.style.top = y + 'px';
    slot.token.style.setProperty('--tail-angle', Math.atan2(dy, dx) + 'rad');
    const flight = (u, scale) =>
      `translate(${dx*u}px,${dy*u-4*lift*u*(1-u)}px) scale(${scale})`;
    slot.token.animate([
      { opacity: .1, transform: flight(0, .55) },
      { opacity: 1, transform: flight(.10, 1.25), offset: .25 },
      { opacity: 1, transform: flight(.45, 1), offset: .60 },
      { opacity: 1, transform: flight(.75, .82), offset: .83 },
      { opacity: 0, transform: flight(1, .55) },
    ], { duration: 465, easing: 'ease-in' });
  };
}
