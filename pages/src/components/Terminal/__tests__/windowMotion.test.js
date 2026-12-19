import { animateWindow } from '../utils/windowMotion';

const element = (left, top, width, height) => ({
  getBoundingClientRect: () => ({ left, top, width, height }),
  closest: () => null,
  animate: jest.fn((frames, options) => ({ frames, options })),
});

test('the minimized rectangle converges on the Dock even for an off-center window', () => {
  const frame = element(24, 45, 790, 560);
  const icon = element(917, 1065, 66, 66);
  icon.closest = () => element(630, 955, 430, 66);
  const { frames } = animateWindow(frame, icon, 'minimize');
  const restore = animateWindow(frame, icon, 'restore');
  expect(restore.frames).toEqual(frames);
  expect(restore.options.direction).toBe('reverse');
  const last = frames.at(-1);
  const matrix = last.transform.slice(9, -1).split(',').map(Number);
  expect(24 + matrix[12] + 395 * matrix[0]).toBeCloseTo(950);
  expect(45 + matrix[13] + 280 * matrix[5]).toBeCloseTo(988);
  expect(last.opacity).toBe(0);
});

test('launch bounces the icon and reduced motion skips both animations', () => {
  const frame = element(40, 20, 900, 650);
  const icon = element(600, 745, 66, 66);
  const { frames } = animateWindow(frame, icon, 'launch');
  expect(frames.at(-1).opacity).toBe(1);
  expect(icon.animate).toHaveBeenCalledTimes(1);
  const original = window.matchMedia;
  try {
    window.matchMedia = query => ({ matches: query === '(prefers-reduced-motion: reduce)' });
    expect(animateWindow(frame, icon, 'launch')).toBeNull();
    expect(animateWindow(frame, icon, 'minimize')).toBeNull();
    expect(icon.animate).toHaveBeenCalledTimes(1);
    expect(frame.animate).toHaveBeenCalledTimes(1);
  } finally {
    window.matchMedia = original;
  }
});
