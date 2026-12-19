// Map the top and bottom edges independently, so the bottom narrows into
// the Dock first. The perspective transform keeps the real terminal live.
function dockFrames(width, height, x, y) {
  const scale = Math.min(40 / width, 36 / height);
  const left = x - width * scale / 2;
  const top = y - height * scale / 2;
  const ease = t => t * t * (3 - 2 * t);

  return Array.from({ length: 31 }, (_, index) => {
    const t = index / 30;
    const upper = ease(Math.max(0, (t - 0.16) / 0.84));
    const lower = ease(Math.min(1, t / 0.84));
    const upperWidth = 1 - (1 - scale) * upper;
    const lowerWidth = 1 - (1 - scale) * lower;
    const ratio = upperWidth / lowerWidth;
    const tx = left * upper;
    const ty = top * upper;
    const bottom = height + (top + height * scale - height) * lower;
    const skew = (left * lower * ratio - tx) / height;
    const stretch = (bottom * ratio - ty) / height;
    const perspective = (ratio - 1) / height;
    return {
      transformOrigin: '0 0',
      transform: `matrix3d(${upperWidth},0,0,0, ${skew},${stretch},0,${perspective}, 0,0,1,0, ${tx},${ty},0,1)`,
      opacity: Math.min(1, (1 - t) * 6),
    };
  });
}

export function animateWindow(frame, launcher, action) {
  if (!frame.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null;
  if (action === 'close') {
    return frame.animate([
      { transform: 'scale(1)', opacity: 1 },
      { transform: 'scale(.94)', opacity: 0 },
    ], { duration: 170, easing: 'ease-out' });
  }

  const rect = frame.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  // The glass panel may still be sliding up. Aim at its resting position.
  const anchor = launcher.closest('.t-dock-anchor') || launcher;
  const icon = launcher.getBoundingClientRect();
  const dock = anchor.getBoundingClientRect();
  const x = icon.left + icon.width / 2 - rect.left;
  const y = dock.top + dock.height / 2 - rect.top;
  if (action === 'launch') {
    launcher.animate([
      { translate: '0 0' }, { translate: '0 -19px', offset: 0.35 },
      { translate: '0 0', offset: 0.68 }, { translate: '0 -4px', offset: 0.84 },
      { translate: '0 0' },
    ], { duration: 480, easing: 'ease-in-out' });
    return frame.animate([
      { transform: `translate(${x - rect.width / 2}px, ${y - rect.height / 2}px) scale(.08)`, opacity: 0 },
      { transform: 'translate(0, 0) scale(1.015)', opacity: 1, offset: 0.8 },
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
    ], { duration: 380, easing: 'cubic-bezier(.2,.7,.3,1)' });
  }

  return frame.animate(dockFrames(rect.width, rect.height, x, y), {
    duration: 420,
    direction: action === 'restore' ? 'reverse' : 'normal',
  });
}
