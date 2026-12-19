import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Terminal from '../../Terminal';
import Preview from '../Preview';
import { loadPdf } from '../pdfEngine';

jest.mock('../pdfEngine', () => ({ loadPdf: jest.fn() }));

const click = name => fireEvent.click(screen.getByRole('button', { name }));
const originalFetch = global.fetch;
const url = new URL('resume/Hongzhe_CV.pdf', document.baseURI).href;
const bytes = new ArrayBuffer(8);

beforeEach(() => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => bytes });
  jest.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(632);
});
afterEach(() => {
  global.fetch = originalFetch;
  jest.restoreAllMocks();
  loadPdf.mockReset();
});

function mockDocument(numPages) {
  const renderPage = jest.fn(() => ({ promise: Promise.resolve(), cancel: jest.fn() }));
  const getPage = jest.fn(async () => ({
    getViewport: ({ scale }) => ({ width: 600 * scale, height: 800 * scale }),
    render: renderPage,
  }));
  const destroy = jest.fn();
  loadPdf.mockReturnValueOnce({ promise: Promise.resolve({ numPages, getPage }), destroy });
  return { getPage, destroy, renderPage };
}

test('Preview paints PDF bytes, zooms and pages through a live replacement without requesting a screenshot', async () => {
  const first = mockDocument(1);
  const next = mockDocument(2);
  render(<Terminal />);
  click('Open Finder');
  click('Résumé');
  const canvas = await screen.findByLabelText('Résumé page 1 of 1');
  await waitFor(() => expect(first.renderPage).toHaveBeenCalled());
  expect(global.fetch).toHaveBeenCalledWith(url, expect.objectContaining({ cache: 'no-store' }));
  expect(loadPdf).toHaveBeenCalledWith(bytes);
  expect(canvas.width).toBe(600);
  expect(screen.getByRole('link', { name: 'Download' })).toHaveAttribute('href', url);
  expect(screen.getByRole('link', { name: /Open PDF/ })).toHaveAttribute('href', url);
  click('Zoom in');
  await waitFor(() => expect(canvas.width).toBe(750));
  click('Zoom out');
  await waitFor(() => expect(canvas.width).toBe(600));
  click('Fit width');
  click('Minimize Preview');
  click('Restore Preview');
  expect(global.fetch).toHaveBeenCalledTimes(1);
  click('Reload PDF');
  await screen.findByLabelText('Résumé page 1 of 2');
  expect(first.destroy).toHaveBeenCalled();
  expect(global.fetch).toHaveBeenCalledTimes(2);
  click('Next page');
  expect(next.getPage).toHaveBeenLastCalledWith(2);
  expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  click('Previous page');
  expect(next.getPage).toHaveBeenLastCalledWith(1);
  click('Close Preview');
  expect(next.destroy).toHaveBeenCalled();
  expect(global.fetch.mock.calls[1][1].signal.aborted).toBe(true);
});

test('the original file remains available if loading fails, and retry reads it again', async () => {
  global.fetch.mockResolvedValueOnce({ ok: false });
  mockDocument(1);
  render(<Preview />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Preview unavailable');
  expect(screen.getByRole('link', { name: 'Download' })).toHaveAttribute('href', url);
  click('Reload PDF');
  await screen.findByLabelText('Résumé page 1 of 1');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('cv and resume share the current Preview window, and reopening after close fetches fresh bytes', async () => {
  mockDocument(1);
  mockDocument(2);
  render(<Terminal />);
  const input = screen.getByLabelText('Terminal input');
  function enter(command) {
    fireEvent.change(input, { target: { value: command } });
    fireEvent.keyDown(input, { key: 'Enter' });
  }
  enter('cv');
  const sheet = await screen.findByLabelText('Résumé page 1 of 1');
  click('Focus terminal');
  enter('resume');
  expect(screen.getByRole('region', { name: 'Preview' })).toHaveFocus();
  expect(screen.getByLabelText('Résumé page 1 of 1')).toBe(sheet);
  expect(global.fetch).toHaveBeenCalledTimes(1);
  click('Close Preview');
  click('Open Preview');
  await screen.findByLabelText('Résumé page 1 of 2');
  expect(global.fetch).toHaveBeenCalledTimes(2);
});
