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

async function loadPdfAsDocuments(
  pdfBuffer: Buffer,
  sourceFileName: string
): Promise<Document[]> {
  // Avoid `pdf-parse` here: it relies on `pdfjs-dist`'s worker bootstrapping which can break under
  // Next.js server bundling (notably Turbopack). We use `pdfjs-dist` directly with workers disabled.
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
