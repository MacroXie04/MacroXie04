import { useId, useLayoutEffect, useRef, useState } from 'react';
import ui from '@assets/data/ui.json';
import './TerminalWindow.css';

const MARGIN = 8;
const MIN_WIDTH = 520;
const MIN_HEIGHT = 416;
const DOCK_SPACE = 96;
// The original 1080px text column plus its two 20px gutters.
export const COMPACT_WIDTH = 1120;
const EDGES = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
const ARROWS = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] };
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

// Keep the preferred rectangle intact when the browser temporarily gets smaller.
function fitWindow(desktop, preferred, layout = {}) {
  const width = clamp(preferred?.width ?? layout.width ?? Math.min(Math.round(desktop.width * 0.86), 1060),
    MIN_WIDTH, desktop.width - 2 * MARGIN);
  const height = clamp(preferred?.height ?? layout.height ?? Math.min(Math.round(desktop.height * 0.8), 640),
    MIN_HEIGHT, desktop.height - 2 * MARGIN);
  return {
    width, height,
    left: clamp(preferred?.left ?? Math.round((desktop.width - width) / 2 + (layout.x || 0)), MARGIN, desktop.width - width - MARGIN),
    top: clamp(preferred?.top ?? Math.round((desktop.height - height) / 2 + (layout.y || 0)), MARGIN, desktop.height - height - MARGIN),
  };
}

function adjustWindow(rect, edge, dx, dy, desktop) {
  if (edge === 'move') {
    return fitWindow(desktop, { ...rect, left: rect.left + dx, top: rect.top + dy });
  }
  // Move only the grabbed edges, even when the cursor passes a size limit.
  let { left, top } = rect;
  let right = left + rect.width;
  let bottom = top + rect.height;
  if (edge.includes('w')) left = clamp(left + dx, MARGIN, right - MIN_WIDTH);
  if (edge.includes('n')) top = clamp(top + dy, MARGIN, bottom - MIN_HEIGHT);
  if (edge.includes('e')) right = clamp(right + dx, left + MIN_WIDTH, desktop.width - MARGIN);
  if (edge.includes('s')) bottom = clamp(bottom + dy, top + MIN_HEIGHT, desktop.height - MARGIN);
  return { left, top, width: right - left, height: bottom - top };
}

export default function TerminalWindow({
  name = 'terminal', title = ui.terminal.windowTitle, layout, active = true,
  settings, minimized, onClose, onMinimize, terminalOnly = false, children,
}) {
  const helpId = useId();
  const desktopRef = useRef(null);
  const drag = useRef(null);
  const [desktop, setDesktop] = useState(null);
  const [preferred, setPreferred] = useState(null);
  const [maximized, setMaximized] = useState(false);
  const [zooming, setZooming] = useState(false);

  useLayoutEffect(() => {
    const element = desktopRef.current;
    const measure = () => {
      drag.current = null;
      setZooming(false);
      const width = element.clientWidth;
      const height = element.clientHeight - DOCK_SPACE;
      setDesktop(!terminalOnly && width > COMPACT_WIDTH && height >= MIN_HEIGHT + 2 * MARGIN ? { width, height } : null);
    };
    measure();
    if (terminalOnly) return undefined;
    if (!window.ResizeObserver) {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [terminalOnly]);

  // Narrow screens fill the viewport automatically, without entering desktop full screen.
  const fullScreenVisible = Boolean(active && desktop && maximized && !minimized);
  useLayoutEffect(() => {
    if (!fullScreenVisible) return undefined;
    const favicon = document.querySelector('link[rel="icon"]');
    if (!favicon) return undefined;
    const original = favicon.getAttribute('href');
    favicon.href = '/images/mac-imac.png';
    return () => { favicon.href = original; };
  }, [fullScreenVisible]);

  const rect = desktop && !maximized ? fitWindow(desktop, preferred, layout) : null;
  const zoomLabel = maximized ? 'Exit full screen' : 'Enter full screen';
  const toggleZoom = () => {
    drag.current = null;
    setZooming(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    setMaximized(value => !value);
  };

  function startDrag(event, edge) {
    if (!rect || drag.current || event.button !== 0 || event.target.closest('button, .t-settings-panel')) return;
    event.preventDefault();
    setZooming(false);
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { rect, edge, pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  }

  function onPointerMove(event) {
    const start = drag.current;
    if (!start || start.pointerId !== event.pointerId || !rect) return;
    setPreferred(adjustWindow(start.rect, start.edge, event.clientX - start.x, event.clientY - start.y, desktop));
  }

  function endDrag(event) {
    if (drag.current?.pointerId === event.pointerId) drag.current = null;
  }

  function onWindowKey(event) {
    const delta = ARROWS[event.key];
    if (!rect || !delta || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    setZooming(false);
    setPreferred(adjustWindow(rect, event.shiftKey ? 'se' : 'move', ...delta, desktop));
  }

  return (
    <div className={rect ? 't-desktop is-floating' : 't-desktop'} ref={desktopRef} data-zooming={zooming || undefined}>
      <div
        className="t-window"
        role="region"
        aria-label={name}
        tabIndex={-1}
        style={rect}
        onTransitionEnd={event => {
          if (event.target === event.currentTarget && event.propertyName === 'height') setZooming(false);
        }}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
      >
        <div
          className="t-titlebar"
          onPointerDown={event => startDrag(event, 'move')}
          onDoubleClick={event => {
            if (desktop && !event.target.closest('button, .t-settings-panel')) toggleZoom();
          }}
        >
          <div className="t-dots">
            {terminalOnly ? <>
              <span className="t-dot t-dot-red" />
              <span className="t-dot t-dot-yellow" />
            </> : <>
              <button type="button" className="t-dot t-dot-red" aria-label={`Close ${name}`} title={`Close ${name}`} onClick={onClose} />
              <button type="button" className="t-dot t-dot-yellow" aria-label={`Minimize ${name}`} title={`Minimize ${name}`} onClick={onMinimize} />
            </>}
            {desktop ? (
              <button
                type="button"
                className="t-dot t-dot-green"
                aria-label={zoomLabel}
                title={zoomLabel}
                data-fullscreen={maximized}
                aria-describedby={rect ? helpId : undefined}
                onClick={toggleZoom}
                onKeyDown={onWindowKey}
              >
                <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
                  <path d={maximized
                    ? 'M0.5 5H5V0.5ZM11.5 7H7V11.5Z'
                    : 'M1.5 1.5H8L1.5 8ZM10.5 10.5H4L10.5 4Z'} />
                </svg>
              </button>
            ) : <span className="t-dot t-dot-green" />}
          </div>
          <div className="t-titlebar-title" title={desktop ? (rect ? 'Drag to move or double-click to enter full screen' : 'Double-click to exit full screen') : undefined}>
            {title}
          </div>
          {settings}
        </div>
        {children}
        {rect && <>
          <span className="t-sr-only" id={helpId}>Use arrow keys to move the window, or Shift and arrow keys to resize.</span>
          {EDGES.map(edge => (
            <div
              key={edge}
              className={`t-resize t-resize-${edge}`}
              aria-hidden="true"
              onPointerDown={event => startDrag(event, edge)}
            />
          ))}
        </>}
      </div>
    </div>
  );
}
