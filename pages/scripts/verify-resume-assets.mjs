import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const pagesDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoDir = resolve(pagesDir, '..');
const manifestPath = resolve(repoDir, 'assets/data/terminal/filesystem.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const metadata = manifest.resumePdf;

function fail(message) {
  throw new Error(`Resume asset verification failed: ${message}`);
}

if (!metadata?.filename || !metadata?.source) {
  fail('filesystem.json must define resumePdf.filename and resumePdf.source');
}

const pdfPath = resolve(repoDir, 'assets/resume', metadata.filename);
const sourcePath = resolve(repoDir, 'assets/resume', metadata.source);
const pdf = readFileSync(pdfPath);
const source = readFileSync(sourcePath);
const sha256 = value => createHash('sha256').update(value).digest('hex');
const normalizedSource = source.toString('utf8').replace(/\r\n/g, '\n');
const version = /^%PDF-(\d\.\d)/.exec(pdf.subarray(0, 8).toString('ascii'))?.[1];
if (!version) fail(`${metadata.filename} has an invalid PDF header`);
const checksum = sha256(pdf);
const sourceChecksum = sha256(normalizedSource);

// Updating the manifest is explicit. CI and normal builds remain read-only.
if (process.argv.includes('--sync')) {
  if (metadata.sha256 === checksum && metadata.sourceSha256 !== sourceChecksum) {
    fail(`${metadata.source} changed but the PDF is unchanged. Regenerate the PDF first.`);
  }
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const task = getDocument({ data: new Uint8Array(pdf), stopAtErrors: true });
  try {
    const document = await task.promise;
    Object.assign(metadata, {
      bytes: pdf.byteLength, version, pages: document.numPages,
      sha256: checksum, sourceSha256: sourceChecksum,
    });
  } finally {
    await task.destroy();
  }
  const output = JSON.stringify(manifest, null, 2) + '\n';
  if (readFileSync(manifestPath, 'utf8') !== output) writeFileSync(manifestPath, output);
}

if (version !== metadata.version) {
  fail(`${metadata.filename} is not the declared PDF ${metadata.version} artifact`);
}
if (pdf.byteLength !== metadata.bytes) {
  fail(`${metadata.filename} is ${pdf.byteLength} bytes; expected ${metadata.bytes}`);
}
if (checksum !== metadata.sha256) {
  fail(`${metadata.filename} checksum does not match filesystem.json`);
}
if (sourceChecksum !== metadata.sourceSha256) {
  fail(`${metadata.source} changed; regenerate the PDF and update resumePdf metadata`);
}

console.log(`Verified ${metadata.filename} (${metadata.bytes} bytes, PDF ${metadata.version}, ${metadata.pages} pages).`);
