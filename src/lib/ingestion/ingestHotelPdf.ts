import { Document } from '@langchain/core/documents';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import type { Db } from 'mongodb';
import { createVoyageDocumentEmbeddings } from '@/lib/embeddings/voyageClient';
import { getChunksCollectionName, getVoyageApiKey } from '@/lib/mongodb/config';
import { getActiveKbVersion, publishKbVersion } from '@/lib/mongodb/kbMeta';

const CHUNK_SIZE = 1200;
const CHUNK_OVERLAP = 180;

export type IngestResult =
  | { ok: true; chunkCount: number; kbVersion: number }
  | { ok: false; error: string };

/** Minimal DOMMatrix polyfill for pdfjs-dist running in Node.js (no browser globals). */
function ensureDomMatrixPolyfill() {
  if (typeof globalThis.DOMMatrix !== 'undefined') return;

  class DOMMatrixPolyfill {
    a: number; b: number; c: number; d: number; e: number; f: number;
    m11: number; m12: number; m13: number; m14: number;
    m21: number; m22: number; m23: number; m24: number;
    m31: number; m32: number; m33: number; m34: number;
    m41: number; m42: number; m43: number; m44: number;
    is2D: boolean; isIdentity: boolean;

    constructor(init?: string | number[]) {
      this.a = 1; this.b = 0; this.c = 0; this.d = 1; this.e = 0; this.f = 0;
      this.m11 = 1; this.m12 = 0; this.m13 = 0; this.m14 = 0;
      this.m21 = 0; this.m22 = 1; this.m23 = 0; this.m24 = 0;
      this.m31 = 0; this.m32 = 0; this.m33 = 1; this.m34 = 0;
      this.m41 = 0; this.m42 = 0; this.m43 = 0; this.m44 = 1;
      this.is2D = true; this.isIdentity = true;

      if (Array.isArray(init)) {
        if (init.length === 6) {
          [this.a, this.b, this.c, this.d, this.e, this.f] = init;
          this.m11 = init[0]; this.m12 = init[1];
          this.m21 = init[2]; this.m22 = init[3];
          this.m41 = init[4]; this.m42 = init[5];
        } else if (init.length === 16) {
          [
            this.m11, this.m12, this.m13, this.m14,
            this.m21, this.m22, this.m23, this.m24,
            this.m31, this.m32, this.m33, this.m34,
            this.m41, this.m42, this.m43, this.m44,
          ] = init;
          this.a = this.m11; this.b = this.m12;
          this.c = this.m21; this.d = this.m22;
          this.e = this.m41; this.f = this.m42;
          this.is2D = false;
        }
      }
    }

    multiply(_other: DOMMatrixPolyfill) { return new DOMMatrixPolyfill(); }
    translate(_tx = 0, _ty = 0, _tz = 0) { return new DOMMatrixPolyfill(); }
    scale(_sx = 1, _sy?: number, _sz?: number) { return new DOMMatrixPolyfill(); }
    rotate(_angle = 0) { return new DOMMatrixPolyfill(); }
    inverse() { return new DOMMatrixPolyfill(); }
    transformPoint(point?: { x?: number; y?: number }) {
      return { x: point?.x ?? 0, y: point?.y ?? 0, z: 0, w: 1 };
    }
    toString() {
      return `matrix(${this.a}, ${this.b}, ${this.c}, ${this.d}, ${this.e}, ${this.f})`;
    }
  }

  (globalThis as unknown as Record<string, unknown>).DOMMatrix = DOMMatrixPolyfill;
}

async function loadPdfAsDocuments(
  pdfBuffer: Buffer,
  sourceFileName: string
): Promise<Document[]> {
  // Avoid `pdf-parse` here: it relies on `pdfjs-dist`'s worker bootstrapping which can break under
  // Next.js server bundling (notably Turbopack). We use `pdfjs-dist` directly with workers disabled.
  // pdfjs-dist references the browser-only DOMMatrix API; polyfill it before loading the module.
  ensureDomMatrixPolyfill();
  const pdfjs = (await import('pdfjs-dist/legacy/build/pdf.mjs')) as any;

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(pdfBuffer),
    // In Node/SSR we don't want any worker / fake-worker path resolution.
    disableWorker: true,
    useSystemFonts: true,
  });

  const pdf = await loadingTask.promise;
  try {
    const docs: Document[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const text = (content.items ?? [])
        .map((it: any) => (typeof it?.str === 'string' ? it.str : ''))
        .filter(Boolean)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (!text) continue;
      docs.push(
        new Document({
          pageContent: text,
          metadata: { source: sourceFileName, loc: { pageNumber } },
        })
      );
    }
    return docs;
  } finally {
    // `destroy()` exists on PDFDocumentProxy; ignore if absent for compatibility.
    await pdf.destroy?.();
  }
}

export async function ingestHotelPdfFromBuffer(
  db: Db,
  pdfBuffer: Buffer,
  sourceFileName: string
): Promise<IngestResult> {
  try {
    if (!getVoyageApiKey()) {
      return { ok: false, error: 'VOYAGEAI_API_KEY is not set.' };
    }

    const rawDocs = await loadPdfAsDocuments(pdfBuffer, sourceFileName);

    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: CHUNK_SIZE,
      chunkOverlap: CHUNK_OVERLAP,
      separators: ['\n\n', '\n', '. ', ' ', ''],
    });

    const docs = await splitter.splitDocuments(rawDocs);

    if (docs.length === 0) {
      return { ok: false, error: 'No text could be extracted from the PDF.' };
    }

    const texts = docs.map((d) => d.pageContent);
    const voyage = createVoyageDocumentEmbeddings();
    const vectors = await voyage.embedDocuments(texts);

    const current = await getActiveKbVersion(db);
    const newVersion = (current ?? 0) + 1;

    const chunks = db.collection(getChunksCollectionName());
    const now = new Date().toISOString();

    const docsToInsert = docs.map((doc, i) => ({
      text: doc.pageContent,
      embedding: vectors[i]!,
      page:
        typeof doc.metadata?.loc?.pageNumber === 'number'
          ? doc.metadata.loc.pageNumber
          : undefined,
      sourceFile: sourceFileName,
      kbVersion: newVersion,
      ingestedAt: now,
    }));

    await chunks.insertMany(docsToInsert);
    await chunks.deleteMany({ kbVersion: { $ne: newVersion } });
    await publishKbVersion(db, newVersion);

    return { ok: true, chunkCount: docsToInsert.length, kbVersion: newVersion };
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Ingest failed';
    return { ok: false, error: message };
  }
}
