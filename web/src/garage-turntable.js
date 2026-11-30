// The floor owns the gesture. Car cards, paint swatches and navigation keep
// their own touch targets, even when a finger slides past the edge of the floor.
export function bindGarageTurntable(surface, initialAngle, rotate) {
  let angle = initialAngle;
  let pointer = null;
  let previousX = 0;
  let radiansPerPixel = 0;

  function setAngle(value) {
    const turn = 2 * Math.PI;
    angle = ((value % turn) + turn) % turn;
    const degrees = Math.round(angle * 180 / Math.PI) % 360;
    surface.setAttribute('aria-valuenow', String(degrees));
    surface.setAttribute('aria-valuetext', degrees + ' degrees');
    rotate(angle);
  }

  surface.addEventListener('pointerdown', event => {
    if (pointer !== null || event.button !== 0 || !event.isPrimary) return;
    pointer = event.pointerId;
    previousX = event.clientX;
    radiansPerPixel = 2 * Math.PI / Math.min(660, surface.clientWidth * .9);
    surface.setPointerCapture(pointer);
    surface.classList.add('turning');
  });
  function move(event) {
    if (pointer !== event.pointerId || event.clientX === previousX) return;
    setAngle(angle + (event.clientX - previousX) * radiansPerPixel);
    previousX = event.clientX;
  }
  surface.addEventListener('pointermove', move);
  function release(event) {
    if (pointer !== event.pointerId) return;
    // A busy WebView can coalesce the last move into the lift event.
    if (event.type === 'pointerup') move(event);
    pointer = null;
    surface.classList.remove('turning');
    if (surface.hasPointerCapture(event.pointerId)) surface.releasePointerCapture(event.pointerId);
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) surface.addEventListener(type, release);
  surface.addEventListener('keydown', event => {
    const step = Math.PI / 12;
    const changes = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step };
    if (event.key === 'Home') setAngle(0);
    else if (event.key === 'End') setAngle(359 * Math.PI / 180);
    else if (event.key in changes) setAngle(angle + changes[event.key]);
    else return;
    event.preventDefault();
  });
  setAngle(angle);
}
