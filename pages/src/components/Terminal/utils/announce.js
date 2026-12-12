// Plain-text summary of a command result for the aria-live region. Handles every
// item type (text, html, link, profile, projects) and avoids cutting mid-word.
const MAX_CHARS = 200;

function stripTags(markup) {
  return String(markup).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
}

function itemText(item) {
  switch (item?.type) {
  case 'html': return stripTags(item.content);
  case 'link': return item.text;
  case 'profile': return `${item.name}, ${item.role}`;
  case 'projects': return 'Selected projects';
  case 'iframe': return item.title;
  default: return item?.text;
  }
}

export function summarizeOutput(output = []) {
  const lines = output.map(itemText).map((t) => (t || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (!lines.length) return '';
  let summary = lines[0];
  let used = 1;
  while (used < lines.length && summary.length + lines[used].length + 2 <= MAX_CHARS) {
    summary += `. ${lines[used]}`;
    used += 1;
  }
  if (summary.length > MAX_CHARS) summary = `${summary.slice(0, MAX_CHARS).replace(/\s+\S*$/, '')}…`;
  const rest = lines.length - used;
  return rest > 0 ? `${summary}. ${rest} more lines above.` : summary;
}
