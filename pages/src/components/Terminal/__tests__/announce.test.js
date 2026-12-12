import { summarizeOutput } from '../utils/announce';

describe('summarizeOutput', () => {
  test('empty output yields empty summary', () => {
    expect(summarizeOutput([])).toBe('');
  });
  test('reads html, link and profile items instead of dropping them', () => {
    const out = summarizeOutput([
      { type: 'html', content: '<span class="x">Hello</span> &amp; <b>world</b>' },
      { type: 'link', text: 'Open PDF', href: '/x' },
      { type: 'profile', name: 'Ada', role: 'Engineer' },
    ]);
    expect(out).toBe('Hello & world. Open PDF. Ada, Engineer');
  });
  test('long output is trimmed on a word boundary and reports the remainder', () => {
    const lines = Array.from({ length: 30 }, (_, i) => ({ type: 'text', text: `line number ${i} with some words` }));
    const out = summarizeOutput(lines);
    expect(out).toMatch(/more lines above\.$/);
    expect(out.length).toBeLessThan(260);
  });
});
