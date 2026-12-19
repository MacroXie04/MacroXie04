import { useState } from 'react';
import projects from '@assets/data/content/projects.json';
import { PROFILE } from '../Terminal/data/profile';

const folder = '/images/mac-folder.png';

export function Finder({ open }) {
  const [current, setCurrent] = useState(null);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState('');
  const matches = projects.filter(p => [p.name, ...p.tech].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="finder desk-content">
      <aside>
        <h3>Favorites</h3>
        <button className="chosen" onClick={() => { setCurrent(null); setQuery(''); }}>
          <img src={folder} alt="" />Projects
        </button>
        <button onClick={() => open('preview')}><img src="/images/mac-preview.png" alt="" />Résumé</button>
        <button onClick={() => open('contacts')}><img src="/images/mac-contacts.png" alt="" />Contacts</button>
      </aside>
      <div className="finder-files">
        <div className="app-toolbar">
          {current && <button onClick={() => setCurrent(null)} aria-label="Back to projects">‹ Back</button>}
          <strong>{current?.name || 'Projects'}</strong>
          {!current && <input type="search" placeholder="Search projects" aria-label="Search projects" value={query}
            onChange={e => { setQuery(e.target.value); setSelected(null); }} />}
        </div>
        {current ? (
          <article className="finder-details app-scroll" key={current.slug}>
            <div className="finder-heading">
              <img src={folder} alt="" />
              <div><h2>{current.name}</h2><span>{current.date}</span></div>
            </div>
            <p>{current.desc}</p>
            <div className="tech-list">{current.tech.map(t => <span key={t}>{t}</span>)}</div>
            <h3>Engineering decision</h3>
            <p>{current.caseStudy.decision}</p>
            <div className="finder-links">
              <a href={`/#/projects/${current.slug}`} target="_blank" rel="noopener noreferrer">Read case study ↗</a>
              <a href={current.repo} target="_blank" rel="noopener noreferrer">Source on GitHub ↗</a>
            </div>
          </article>
        ) : (
          <>
            <div className="finder-grid app-scroll">
              {matches.map(p => (
                <button key={p.slug} aria-pressed={selected === p}
                  onClick={e => e.detail === 0 || window.matchMedia?.('(pointer: coarse)').matches ? setCurrent(p) : setSelected(p)}
                  onDoubleClick={() => setCurrent(p)}>
                  <img src={folder} alt="" draggable="false" /><span>{p.name}</span>
                </button>
              ))}
              {!matches.length && <p>No matching projects</p>}
            </div>
            {selected && <div className="finder-selection">
              <div><strong>{selected.name}</strong><p>{selected.summary}</p></div>
              <button onClick={() => setCurrent(selected)}>Open</button>
            </div>}
            <footer>{matches.length} {matches.length === 1 ? 'folder' : 'folders'} · Double-click a folder to open</footer>
          </>
        )}
      </div>
    </div>
  );
}

export function Contacts() {
  const entries = [
    ['Email', PROFILE.email, `mailto:${PROFILE.email}`],
    ['Mobile', PROFILE.phone, `tel:${PROFILE.phone.replace(/[^\d+]/g, '')}`],
    ['GitHub', PROFILE.github.replace('https://', ''), PROFILE.github],
    ['LinkedIn', PROFILE.linkedin.replace('https://www.', '').replace(/\/$/, ''), PROFILE.linkedin],
  ];
  return (
    <article className="contacts desk-content app-scroll">
      <img src={PROFILE.imgSrc} alt="" />
      <h2>{PROFILE.name}</h2>
      <p>{PROFILE.role}</p>
      <p>{PROFILE.education}</p>
      <dl>
        {entries.map(([label, value, href]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd><a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">{value}</a></dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

const TXT = '0ghlgldX5Dd6720Q3qFyQB';

export function Music() {
  return (
    <div className="music desk-content app-scroll">
      <iframe
        title="TOMORROW X TOGETHER on Spotify"
        src={`https://open.spotify.com/embed/artist/${TXT}?utm_source=generator`}
        width="100%" height="352"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
      />
      <a href={`https://open.spotify.com/artist/${TXT}`} target="_blank" rel="noopener noreferrer">
        TOMORROW X TOGETHER on Spotify ↗
      </a>
    </div>
  );
}

export const WALLPAPERS = [
  { id: 'pond', label: 'By the pond', image: '/images/wallpaper-hd.webp' },
  { id: 'yeonjun', label: 'Yeonjun', image: '/images/wallpaper-yeonjun.jpg' },
  { id: 'jeonghan', label: 'Jeonghan', image: '/images/wallpaper-jeonghan.jpg' },
];

export function Settings({ preferences }) {
  const { wallpaper, chooseWallpaper, hour12, changeClock } = preferences;
  return (
    <div className="system-settings desk-content app-scroll">
      <h2>Wallpaper</h2>
      <div className="wallpapers" role="group" aria-label="Wallpaper">
        {WALLPAPERS.map(({ id, label, image }) => (
          <button key={id} aria-pressed={id === wallpaper} onClick={() => chooseWallpaper(id)}>
            <img src={image} alt="" draggable="false" />{label}
          </button>
        ))}
      </div>
      <h2>Menu bar</h2>
      <label>24-hour time
        <input type="checkbox" role="switch" checked={!hour12} onChange={e => changeClock(!e.target.checked)} />
      </label>
    </div>
  );
}
