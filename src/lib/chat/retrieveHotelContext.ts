import { createVoyageQueryEmbeddings } from '@/lib/embeddings/voyageClient';
import { getVoyageApiKey } from '@/lib/mongodb/config';
import { getDb } from '@/lib/mongodb/client';
import { countChunksForVersion, getActiveKbVersion } from '@/lib/mongodb/kbMeta';
import { hybridRetrieve } from '@/lib/mongodb/hybridRetrieve';
import { NO_KB_REPLY } from '@/lib/chat/schemas';

const TOP_K = 8;

function formatContext(chunks: Awaited<ReturnType<typeof hybridRetrieve>>) {
  return chunks
    .filter((c) => c.text.trim().length > 0)
    .map((c, i) => {
      const src =
        c.page != null
          ? `[${i + 1}, page ${c.page}${c.sourceFile ? `, ${c.sourceFile}` : ''}]`
          : `[${i + 1}]`;
      return `${src}\n${c.text.trim()}`;
    })
    .join('\n\n---\n\n');
}

export type RetrieveHotelContextResult =
  | { ok: true; retrievedContext: string; kbVersion: number }
  | { ok: false; reply: string };

/**
 * Hybrid retrieval only (used by n8n via internal HTTP route).
 * Mirrors former LangGraph loadContext + retrieve nodes without Gemini.
 */
export async function retrieveHotelContext(message: string): Promise<RetrieveHotelContextResult> {
  const db = await getDb();
  if (!db) {
    return { ok: false, reply: NO_KB_REPLY };
  }

  const version = await getActiveKbVersion(db);
  if (version == null) {
    return { ok: false, reply: NO_KB_REPLY };
  }

  const count = await countChunksForVersion(db, version);
  if (count === 0) {
    return { ok: false, reply: NO_KB_REPLY };
  }

  if (!getVoyageApiKey()) {
    return {
      ok: false,
      reply:
        'Search is not configured yet. Please set VOYAGEAI_API_KEY for embeddings.',
    };
  }

  const voyage = createVoyageQueryEmbeddings();
  const queryVector = await voyage.embedQuery(message);
  const chunks = await hybridRetrieve(db, {
    queryText: message,
    queryVector,
    kbVersion: version,
    limit: TOP_K,
  });

  return {
    ok: true,
    retrievedContext: formatContext(chunks),
    kbVersion: version,
  };
}
