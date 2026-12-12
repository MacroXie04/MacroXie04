import { FeaturedProjects } from '../Projects';

export default function TerminalItem({ item, idx }) {
  if (item.type === 'projects') return <FeaturedProjects />;
  if (item.type === 'profile') {
    return (
      <div key={idx} className="t-profile-card">
        <img src={item.imgSrc} alt={item.name} className="t-profile-img" />
        <div className="t-profile-info">
          <h2 className="t-profile-name">{item.name}</h2>
          <div className="t-profile-role">{item.role}</div>
          <div className="t-profile-edu">{item.education}</div>
          <div className="t-profile-links" onClick={event => event.stopPropagation()}>
            <a href={`mailto:${item.email}`} className="t-link">{item.email}</a>
            <a href={item.github} target="_blank" rel="noopener noreferrer" className="t-link">
              {item.github.replace('https://', '')}
              <span className="t-sr-only"> (opens in new tab)</span>
            </a>
            <a href={`tel:${item.phone.replace(/[^\d+]/g, '')}`} className="t-link">{item.phone}</a>
            {item.linkedin && <a href={item.linkedin} target="_blank" rel="noopener noreferrer" className="t-link">LinkedIn<span className="t-sr-only"> (opens in new tab)</span></a>}
          </div>
        </div>
      </div>
    );
  }

  if (item.type === 'iframe') {
    return (
      <div key={idx} className="t-line t-iframe-wrap">
        <iframe
          src={item.src}
          title={item.title}
          width={item.width || '100%'}
          height={item.height || 352}
          frameBorder="0"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          loading="lazy"
          style={{ borderRadius: 12, display: 'block', maxWidth: '100%' }}
          onClick={e => e.stopPropagation()}
        />
      </div>
    );
  }

  if (item.type === 'html') {
    return (
      <div
        key={idx}
        className="t-line"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: item.content }}
      />
    );
  }

  if (item.type === 'link') {
    const isExternal = item.href.startsWith('http');
    // Keep indentation outside the anchor so the underline only spans the visible text.
    const [, indent, label] = item.text.match(/^(\s*)([\s\S]*)$/);
    return (
      <div key={idx} className="t-line">
        {indent}
        <a
          href={item.href}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
          download={item.download || undefined}
          className={`t-link ${item.cls || ''}`}
          onClick={e => e.stopPropagation()}
        >
          {label}
          {isExternal && <span className="t-sr-only"> (opens in new tab)</span>}
        </a>
      </div>
    );
  }

  return (
    <div key={idx} className={`t-line ${item.cls || ''}`}>
      {item.text}
    </div>
  );
}
