import { act, fireEvent, render, screen } from '@testing-library/react';
import TerminalWindow from '../TerminalWindow';

const originalObserver = window.ResizeObserver;
let resize;

beforeEach(() => {
  window.ResizeObserver = class {
    constructor(callback) { this.callback = callback; }
    observe(element) {
      resize = (width, height) => {
        Object.defineProperties(element, {
          clientWidth: { configurable: true, value: width },
          clientHeight: { configurable: true, value: height },
        });
        act(this.callback);
      };
    }
    disconnect() {}
  };
});

afterEach(() => {
  window.ResizeObserver = originalObserver;
});

function setup() {
  const { container } = render(
    <TerminalWindow settings={<button>Settings</button>}>
      <input aria-label="Command" />
    </TerminalWindow>
  );
  resize(1440, 900);
  const frame = container.querySelector('.t-window');
  const bar = frame.querySelector('.t-titlebar');
  const edge = direction => frame.querySelector(`.t-resize-${direction}`);
  return { frame, bar, edge };
}

// jsdom has no pointer capture. Deliver the captured events to the same target.
function pointer(target, type, clientX, clientY, pointerId = 1) {
  if (type === 'pointerdown') target.setPointerCapture = jest.fn();
  const event = new MouseEvent(type, { bubbles: true, clientX, clientY });
  fireEvent(target, Object.assign(event, { pointerId }));
}

function drag(target, dx, dy) {
  pointer(target, 'pointerdown', 200, 200);
  pointer(target, 'pointermove', 200 + dx, 200 + dy);
  pointer(target, 'pointerup', 200 + dx, 200 + dy);
}

test('keeps the title bar on screen and ignores other pointers and cancelled drags', () => {
  const { frame, bar } = setup();
  drag(bar, -900, -800);
  expect(frame).toHaveStyle({ left: '8px', top: '8px' });
  pointer(bar, 'pointerdown', 10, 10);
  pointer(bar, 'pointermove', 100, 100, 2);
  pointer(bar, 'pointercancel', 10, 10);
  pointer(bar, 'pointermove', 800, 700);
  expect(frame).toHaveStyle({ left: '8px', top: '8px' });
  drag(bar, 2000, 1000);
  expect(frame).toHaveStyle({ left: '372px', top: '156px' });
});

test('resizes from opposite corners with fixed anchors, minimum size and viewport limits', () => {
  const { frame, edge } = setup();
  drag(edge('nw'), -500, -500);
  expect(frame).toHaveStyle({ left: '8px', top: '8px', width: '1242px', height: '714px' });
  drag(edge('se'), -1000, -1000);
  expect(frame).toHaveStyle({ left: '8px', top: '8px', width: '520px', height: '416px' });
  drag(edge('e'), 1000, 200);
  expect(frame).toHaveStyle({ width: '1424px', height: '416px' });
  drag(edge('s'), -150, 1000);
  expect(frame).toHaveStyle({ width: '1424px', height: '788px' });
});

test('fits to smaller desktops, switches to full screen on narrow or short views and preserves input', () => {
  const { frame, edge } = setup();
  const input = screen.getByLabelText('Command');
  fireEvent.change(input, { target: { value: 'projects' } });
  drag(edge('se'), 120, 100);
  resize(1200, 700);
  expect(frame).toHaveStyle({ left: '12px', top: '8px', width: '1180px', height: '588px' });
  resize(1120, 900);
  expect(edge('se')).toBeNull();
  expect(frame.style.width).toBe('');
  resize(1440, 390);
  expect(edge('nw')).toBeNull();
  resize(1440, 900);
  expect(frame).toHaveStyle({ left: '190px', top: '82px', width: '1180px', height: '714px' });
  expect(screen.getByLabelText('Command')).toHaveValue('projects');
});

test('supports keyboard movement and resizing, and restores the rectangle after maximizing', () => {
  const { frame, bar, edge } = setup();
  const zoom = screen.getByRole('button', { name: 'Enter full screen' });
  fireEvent.keyDown(zoom, { key: 'ArrowRight' });
  fireEvent.keyDown(zoom, { key: 'ArrowUp', shiftKey: true });
  const expected = { left: '206px', top: '82px', width: '1060px', height: '624px' };
  expect(frame).toHaveStyle(expected);
  const settings = screen.getByRole('button', { name: 'Settings' });
  drag(settings, 40, 20);
  fireEvent.doubleClick(settings);
  expect(frame).toHaveStyle(expected);
  fireEvent.doubleClick(bar);
  expect(edge('e')).toBeNull();
  expect(frame.style.left).toBe('');
  fireEvent.click(screen.getByRole('button', { name: 'Exit full screen' }));
  expect(frame).toHaveStyle(expected);
});

test('switches the green button glyph and favicon only during visible desktop full screen', () => {
  const favicon = document.createElement('link');
  favicon.rel = 'icon';
  favicon.href = '/images/mac-terminal.png';
  document.head.append(favicon);
  try {
    const { rerender, unmount, container } = render(<TerminalWindow />);
    resize(1440, 900);
    const button = screen.getByRole('button', { name: 'Enter full screen' });
    const glyph = () => button.querySelector('path').getAttribute('d');
    const enterGlyph = glyph();
    fireEvent.click(button);
    expect(button).toHaveAccessibleName('Exit full screen');
    expect(button).toHaveAttribute('title', 'Exit full screen');
    expect(glyph()).not.toBe(enterGlyph);
    expect(container.querySelector('.t-desktop')).toHaveAttribute('data-zooming');
    expect(favicon).toHaveAttribute('href', '/images/mac-imac.png');
    rerender(<TerminalWindow minimized />);
    expect(favicon).toHaveAttribute('href', '/images/mac-terminal.png');
    rerender(<TerminalWindow />);
    expect(favicon).toHaveAttribute('href', '/images/mac-imac.png');
    resize(800, 900);
    expect(favicon).toHaveAttribute('href', '/images/mac-terminal.png');
    resize(1440, 900);
    const exit = screen.getByRole('button', { name: 'Exit full screen' });
    fireEvent.click(exit);
    expect(exit).toHaveAccessibleName('Enter full screen');
    expect(exit.querySelector('path')).toHaveAttribute('d', enterGlyph);
    expect(favicon).toHaveAttribute('href', '/images/mac-terminal.png');
    fireEvent.click(exit);
    unmount();
    expect(favicon).toHaveAttribute('href', '/images/mac-terminal.png');
  } finally {
    favicon.remove();
  }
});
