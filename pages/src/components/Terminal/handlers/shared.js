export function txt(text, cls = '') {
  return { type: 'text', text, cls };
}

export function html(content) {
  return { type: 'html', content };
}

// Escape text before interpolating it into an html() line. TerminalItem renders
// html items via dangerouslySetInnerHTML without a sanitizer, so any command
// that echoes user/file text into spans (cowsay, lolcat, figlet, grep, diff, ...)
// MUST run it through this first to avoid self-XSS.
export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Decorative multi-line ASCII art as ONE html item. Screen readers get the
// label instead of the glyphs read one character at a time. `rowsHtml` must
// already be escaped.
export function art(rowsHtml, label) {
  const rows = rowsHtml.map((r) => `<span style="display:block" aria-hidden="true">${r}</span>`).join('');
  return { type: 'html', content: `<div role="img" aria-label="${escapeHtml(label)}">${rows}</div>` };
}
