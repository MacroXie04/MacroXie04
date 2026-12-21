import { fireEvent, render, screen } from '@testing-library/react';
import Terminal from '../../Terminal';

const initialWidth = window.innerWidth;
const originalMatchMedia = window.matchMedia;
const click = name => fireEvent.click(screen.getByRole('button', { name }));

function resize(width) {
  window.innerWidth = width;
  fireEvent.resize(window);
}

function expectTerminalOnly() {
  expect(screen.getByRole('region', { name: 'terminal' })).toBeVisible();
  expect(screen.queryByRole('banner')).toBeNull();
  expect(screen.queryByRole('group', { name: 'Dock' })).toBeNull();
  expect(document.querySelector('.desk-wallpaper, .t-dots button, .t-resize')).toBeNull();
  expect(document.querySelectorAll('[data-app]')).toHaveLength(1);
}

afterEach(() => {
  window.innerWidth = initialWidth;
  window.matchMedia = originalMatchMedia;
  jest.restoreAllMocks();
});

test.each(['cv', 'resume'])('%s opens the PDF directly on a phone and keeps the terminal available', command => {
  window.innerWidth = 390;
  const open = jest.spyOn(window, 'open').mockImplementation(() => {});
  render(<Terminal />);
  expectTerminalOnly();
  const input = screen.getByLabelText('Terminal input');
  fireEvent.change(input, { target: { value: command } });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(open).toHaveBeenCalledWith(new URL('resume/Hongzhe_CV.pdf', document.baseURI).href,
    '_blank', 'noopener,noreferrer');
  expect(screen.queryByText(/in Preview/)).toBeNull();
  expectTerminalOnly();
  click('Settings');
  expect(screen.getByRole('button', { name: 'Settings' })).toHaveAttribute('aria-expanded', 'true');
});

test('touch-only devices stay in Terminal even with a wide viewport', () => {
  window.matchMedia = query => ({
    matches: query.includes('pointer: coarse'),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  });
  render(<Terminal />);
  expectTerminalOnly();
});

test('crossing 1120px restores a minimized terminal and keeps its history and draft', () => {
  render(<Terminal />);
  const input = screen.getByLabelText('Terminal input');
  fireEvent.change(input, { target: { value: 'echo still-here' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  fireEvent.change(input, { target: { value: 'proj' } });
  click('Minimize terminal');
  click('Open Music');
  click('Window');
  resize(1120);
  expectTerminalOnly();
  expect(document.querySelector('iframe')).toBeNull();
  expect(screen.getByLabelText('Terminal input')).toBe(input);
  expect(input).toHaveValue('proj');
  expect(screen.getByText('still-here')).toBeVisible();
  resize(1121);
  expect(screen.getByRole('group', { name: 'Dock' })).toBeVisible();
  expect(screen.getByLabelText('Terminal input')).toBe(input);
  expect(input).toHaveValue('proj');
  click('Open Finder');
  expect(screen.getByRole('searchbox')).toBeVisible();
});

test('shrinking after closing the terminal starts a usable new session', () => {
  render(<Terminal />);
  click('Close terminal');
  resize(768);
  expectTerminalOnly();
  expect(screen.getByLabelText('Terminal input')).toHaveValue('');
});

test.each(['Minimize', 'Close'])('interrupting %s during resize keeps Terminal usable in both layouts', action => {
  render(<Terminal />);
  const frame = screen.getByRole('region', { name: 'terminal' });
  const motion = { cancel: jest.fn(() => motion.oncancel()) };
  frame.getBoundingClientRect = () => ({ width: 800, height: 600, left: 80, top: 60 });
  frame.animate = () => motion;
  frame.getAnimations = () => [motion];
  click(`${action} terminal`);
  resize(900);
  expect(motion.cancel).toHaveBeenCalled();
  expectTerminalOnly();
  expect(frame.closest('[data-app]')).not.toHaveAttribute('data-motion');
  resize(1440);
  expect(screen.getByRole('region', { name: 'terminal' })).toBe(frame);
  expect(screen.getByRole('button', { name: 'Focus terminal' })).toBeVisible();
});
