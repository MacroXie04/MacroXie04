import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { resumePdf } from '@assets/data/terminal/filesystem.json';
import AppWindow, { COMPACT_WIDTH } from '../Terminal/TerminalWindow';
import { animateWindow } from '../Terminal/utils/windowMotion';
import { readPreference, savePreference } from '../Terminal/utils/displayPreferences';
import { Finder, Contacts, Music, Settings, WALLPAPERS } from './Apps';
import Preview from './Preview';
import './Desktop.css';

const APPS = [
  { id: 'finder', name: 'Finder', component: Finder, layout: { width: 812, height: 526, x: -140, y: -65 } },
  { id: 'preview', name: 'Preview', title: resumePdf.filename, component: Preview, layout: { width: 780, height: 780, x: 125 } },
  { id: 'contacts', name: 'Contacts', component: Contacts, layout: { width: 570, height: 434, x: 165, y: -36 } },
  { id: 'terminal', name: 'Terminal' },
  { id: 'music', name: 'Music', component: Music, layout: { width: 550, height: 492, x: -210, y: 60 } },
  { id: 'settings', name: 'System Settings', component: Settings, layout: { width: 626, height: 416, x: -252, y: 42 } },
];

const icon = id => `/images/mac-${id}.png`;
const appFor = id => APPS.find(app => app.id === id);
const TERMINAL_WINDOWS = [{ id: 'terminal', minimized: false }];

function useTerminalOnly() {
  const [touch] = useState(() => window.matchMedia?.('(hover: none) and (pointer: coarse)'));
  const [terminalOnly, setTerminalOnly] = useState(() => window.innerWidth <= COMPACT_WIDTH || Boolean(touch?.matches));
  useLayoutEffect(() => {
    const update = () => setTerminalOnly(window.innerWidth <= COMPACT_WIDTH || Boolean(touch?.matches));
    window.addEventListener('resize', update);
    touch?.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      touch?.removeEventListener?.('change', update);
    };
  }, [touch]);
  return terminalOnly;
}

function Clock({ hour12 }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <time dateTime={now.toISOString()}>
      <span>{now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
      {now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12 })}
    </time>
  );
}

function Wallpaper({ selected }) {
  const [layers, setLayers] = useState(() => [{ ...selected, key: 0, ready: true }]);

  useEffect(() => {
    setLayers(previous => {
      const last = previous.at(-1);
      if (last.id === selected.id) return previous;
      // Discard a superseded download, but let any visible fades continue.
      const visible = previous.filter(layer => layer.ready);
      if (visible.at(-1).id === selected.id) return visible;
      return [...visible, { ...selected, key: last.key + 1, ready: false }];
    });
  }, [selected]);

  function reveal(layer) {
    if (layer.ready) return;
    setLayers(previous => previous.map(item => item === layer ? { ...item, ready: true } : item));
  }

  return layers.map(layer => (
    <picture key={layer.key} className="desk-wallpaper" data-image={layer.id} data-ready={layer.ready}
      aria-hidden="true" onAnimationEnd={() => {
        // A newer layer may already be fading over this one.
        setLayers(previous => previous.filter(item => item.key >= layer.key));
      }}>
      {layer.id === 'pond' && <source media="(max-aspect-ratio: 5/4)" srcSet="/images/wallpaper.jpeg" />}
      <img src={layer.image} alt="" draggable="false" onLoad={() => reveal(layer)} />
    </picture>
  ));
}

function MenuBar({ active, windows, open, change, hour12 }) {
  const [menu, setMenu] = useState(null);
  const bar = useRef(null);
  useEffect(() => {
    if (!menu) return undefined;
    function dismiss(event) {
      if (event.type === 'blur' || !bar.current.contains(event.target)) setMenu(null);
    }
    function escape(event) {
      if (event.key !== 'Escape') return;
      bar.current.querySelector('[aria-expanded="true"]')?.focus();
      setMenu(null);
    }
    document.addEventListener('pointerdown', dismiss, true);
    document.addEventListener('keydown', escape);
    window.addEventListener('blur', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss, true);
      document.removeEventListener('keydown', escape);
      window.removeEventListener('blur', dismiss);
    };
  }, [menu]);

  const toggle = name => setMenu(menu === name ? null : name);
  return (
    <header className="desk-bar" ref={bar} onBlur={e => {
      if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setMenu(null);
    }}>
      <div className="desk-menu">
        <button className="desk-name" aria-expanded={menu === 'profile'} onClick={() => toggle('profile')}>Hongzhe X.</button>
        {menu === 'profile' && (
          <div className="desk-list" onClick={() => setMenu(null)}>
            <button onClick={() => open('contacts')}>About Hongzhe Xie</button>
            <hr />
            <button onClick={() => open('finder')}>Browse Projects</button>
            <button onClick={() => open('preview')}>View Résumé</button>
            <hr />
            <button onClick={() => open('settings')}>System Settings…</button>
          </div>
        )}
      </div>
      <span className="desk-active">{appFor(active)?.name || 'Desktop'}</span>
      <div className="desk-menu">
        <button aria-expanded={menu === 'windows'} onClick={() => toggle('windows')}>Window</button>
        {menu === 'windows' && (
          <div className="desk-list" onClick={() => setMenu(null)}>
            {active && <>
              <button onClick={() => change(active, 'minimized')}>Minimize</button>
              <button onClick={() => change(active, 'closed')}>Close Window</button>
              <hr />
            </>}
            {APPS.map(({ id, name }) => (
              <button key={id} onClick={() => open(id)}>
                <img src={icon(id)} alt="" />{name}
                <span>{id === active ? '✓' : windows.find(w => w.id === id)?.minimized ? '−' : ''}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <Clock hour12={hour12} />
    </header>
  );
}

export default function Desktop({ terminal: TerminalSession }) {
  // Store stacking order separately from DOM order so changing focus never reloads an iframe.
  const terminalOnly = useTerminalOnly();
  const [desktopWindows, setWindows] = useState(TERMINAL_WINDOWS);
  const windows = terminalOnly ? TERMINAL_WINDOWS : desktopWindows;
  const active = windows.findLast(w => !w.minimized)?.id;
  const workspace = useRef(null);
  const [wallpaper, setWallpaper] = useState(() =>
    readPreference('desktop-wallpaper', WALLPAPERS[0].id, WALLPAPERS.map(item => item.id)));
  const background = WALLPAPERS.find(item => item.id === wallpaper);
  const [hour12, setHour12] = useState(() => readPreference('desktop-clock', '12') === '12');
  const preferences = {
    wallpaper, hour12,
    chooseWallpaper(value) { setWallpaper(value); savePreference('desktop-wallpaper', value); },
    changeClock(value) { setHour12(value); savePreference('desktop-clock', value ? '12' : '24'); },
  };
  function bringForward(id) {
    setWindows(prev => [...prev.filter(w => w.id !== id), { id, minimized: false }]);
  }

  useLayoutEffect(() => {
    if (!terminalOnly) return;
    // Cancel only after the Dock is gone, so a late callback cannot hide Terminal.
    const moving = workspace.current.querySelector('[data-app="terminal"][data-motion]');
    if (moving) {
      delete moving.dataset.motion;
      moving.querySelector('.t-window').getAnimations?.().forEach(animation => animation.cancel());
    }
    // Carry the session back to desktop even if it was previously closed or minimized.
    bringForward('terminal');
  }, [terminalOnly]);

  function focusApp(layer) {
    const input = !window.matchMedia?.('(pointer: coarse)').matches && layer.querySelector('.t-input');
    (input || layer.querySelector('.t-window'))?.focus({ preventScroll: true });
  }
  function changeWindow(id, next) {
    const host = workspace.current;
    const launcher = host.querySelector(`[data-launch="${id}"]`);
    if (launcher.dataset.motion) return;
    const current = windows.find(w => w.id === id);
    const opening = next === 'open';
    const layerFor = () => host.querySelector(`[data-app="${id}"]`);
    if (opening && current && !current.minimized) {
      if (active !== id) flushSync(() => bringForward(id));
      focusApp(layerFor());
      return;
    }
    const action = opening ? (current ? 'restore' : 'launch') : (next === 'closed' ? 'close' : 'minimize');
    launcher.dataset.motion = action;
    if (opening) flushSync(() => bringForward(id));
    const layer = layerFor();
    layer.dataset.motion = action;
    const animation = animateWindow(layer.querySelector('.t-window'), launcher, action);
    function finish() {
      if (!layer.isConnected || !launcher.isConnected) return;
      const wasFront = layer.dataset.active === 'true';
      if (!opening) {
        flushSync(() => setWindows(prev => next === 'closed'
          ? prev.filter(w => w.id !== id)
          : prev.map(w => w.id === id ? { ...w, minimized: true } : w)));
      }
      delete layer.dataset.motion;
      delete launcher.dataset.motion;
      if (!wasFront) return;
      if (opening) focusApp(layer);
      else if (host.querySelector('[data-active="true"]')) focusApp(host.querySelector('[data-active="true"]'));
      else launcher.focus({ preventScroll: true });
    }
    if (animation) {
      animation.onfinish = finish;
      animation.oncancel = finish;
    } else {
      finish();
    }
  }
  const open = id => changeWindow(id, 'open');

  return (
    <div className="t-workspace" ref={workspace} data-state={active ? 'open' : 'idle'}
      data-terminal-only={terminalOnly || undefined} data-wallpaper={wallpaper}>
      {!terminalOnly && <Wallpaper selected={background} />}
      {!terminalOnly && <MenuBar active={active} windows={windows} open={open} change={changeWindow} hour12={hour12} />}
      {APPS.map(({ id, name, title, layout, component: Content }) => {
        const index = windows.findIndex(w => w.id === id);
        if (index < 0) return null;
        const { minimized } = windows[index];
        const activate = () => {
          if (id !== active && !minimized) bringForward(id);
        };
        const windowProps = {
          active: id === active, minimized, layout, terminalOnly,
          onClose: () => changeWindow(id, 'closed'),
          onMinimize: () => changeWindow(id, 'minimized'),
        };
        return (
          <div key={id} className="desk-layer" data-app={id} data-active={id === active}
            style={{ zIndex: index + 1 }} hidden={minimized}
            onPointerDownCapture={activate} onFocusCapture={activate}>
            {id === 'terminal' ? <TerminalSession windowProps={windowProps} open={terminalOnly ? undefined : open} /> : (
              <AppWindow {...windowProps} name={name} title={title || name}>
                <Content open={open} preferences={preferences} />
              </AppWindow>
            )}
          </div>
        );
      })}
      {!terminalOnly && <div className="t-dock-anchor">
        <div className="t-dock" role="group" aria-label="Dock">
          {APPS.map(({ id, name }) => {
            const current = windows.find(w => w.id === id);
            const action = !current ? 'Open' : current.minimized ? 'Restore' : 'Focus';
            return (
              <button key={id} type="button" className="t-launcher" data-launch={id}
                data-running={Boolean(current)}
                aria-label={`${action} ${id === 'terminal' ? id : name}`} onClick={() => open(id)}>
                <img src={icon(id)} alt="" draggable="false" />
                <span aria-hidden="true">{name}</span>
              </button>
            );
          })}
        </div>
      </div>}
    </div>
  );
}
