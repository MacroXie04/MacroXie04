import { useEffect, useRef, useState } from 'react';
import { getPdfUrl } from '../Terminal/handlers/utilCommands';

function PdfPage({ pdf, number, zoom, onError }) {
  const area = useRef(null);
  const canvas = useRef(null);
  useEffect(() => {
    const container = area.current;
    const sheet = canvas.current;
    let stopped = false;
    let render;
    let timer;
    let observer;
    async function draw(page) {
      try {
        // Fit the page to the window at 100%, keeping text sharp on Retina displays.
        const width = Math.min(980, container.clientWidth - 32) * zoom / 100;
        if (width <= 0) return;
        const density = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: width * density / page.getViewport({ scale: 1 }).width });
        render?.cancel();
        sheet.width = Math.ceil(viewport.width);
        sheet.height = Math.ceil(viewport.height);
        sheet.style.width = width + 'px';
        render = page.render({ canvas: sheet, viewport });
        await render.promise;
      } catch (error) {
        if (!stopped && error.name !== 'RenderingCancelledException') onError(true);
      }
    }
    pdf.getPage(number).then(page => {
      if (stopped) return;
      draw(page);
      if (!window.ResizeObserver) return;
      let lastWidth = container.clientWidth;
      observer = new ResizeObserver(() => {
        if (lastWidth === container.clientWidth) return;
        lastWidth = container.clientWidth;
        clearTimeout(timer);
        timer = setTimeout(() => draw(page), 100);
      });
      observer.observe(container);
    }, () => { if (!stopped) onError(true); });
    return () => {
      stopped = true;
      clearTimeout(timer);
      observer?.disconnect();
      render?.cancel();
    };
  }, [pdf, number, zoom, onError]);

  return (
    <div className="pdf-scroll app-scroll" ref={area}>
      <canvas ref={canvas} aria-label={`Résumé page ${number} of ${pdf.numPages}`} />
    </div>
  );
}

export default function Preview() {
  const url = getPdfUrl();
  const [revision, setRevision] = useState(0);
  const [pdf, setPdf] = useState(null);
  const [error, setError] = useState(false);
  const [number, setNumber] = useState(1);
  const [zoom, setZoom] = useState(100);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let task;
    async function open() {
      const [engine, response] = await Promise.all([
        import('./pdfEngine'),
        fetch(url, { cache: 'no-store', signal }),
      ]);
      if (!response.ok) throw new Error('Could not load résumé');
      const data = await response.arrayBuffer();
      if (signal.aborted) return;
      task = engine.loadPdf(data);
      const document = await task.promise;
      if (!signal.aborted) setPdf(document);
    }
    open().catch(() => { if (!signal.aborted) setError(true); });
    return () => {
      controller.abort();
      task?.destroy();
    };
  }, [url, revision]);

  function reload() {
    setError(false);
    setPdf(null);
    setNumber(1);
    setRevision(value => value + 1);
  }
  return (
    <div className="preview desk-content">
      <div className="app-toolbar">
        {pdf?.numPages > 1 && <>
          <button aria-label="Previous page" disabled={number === 1} onClick={() => setNumber(number - 1)}>‹</button>
          <span>{number} / {pdf.numPages}</span>
          <button aria-label="Next page" disabled={number === pdf.numPages} onClick={() => setNumber(number + 1)}>›</button>
        </>}
        <button aria-label="Zoom out" disabled={zoom <= 50} onClick={() => setZoom(zoom - 25)}>−</button>
        <button aria-label="Fit width" title="Fit width" onClick={() => setZoom(100)}>{zoom}%</button>
        <button aria-label="Zoom in" disabled={zoom >= 200} onClick={() => setZoom(zoom + 25)}>+</button>
        <button aria-label="Reload PDF" title="Reload PDF" onClick={reload}>↻</button>
        <a href={url} target="_blank" rel="noopener noreferrer">Open PDF ↗</a>
        <a href={url} download>Download</a>
      </div>
      {error ? <p role="alert">Preview unavailable. Try reloading or open the PDF directly.</p>
        : pdf ? <PdfPage key={number} pdf={pdf} number={number} zoom={zoom} onError={setError} />
          : <p role="status">Loading PDF…</p>}
    </div>
  );
}
