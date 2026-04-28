import type { Db, Document } from 'mongodb';
import {
  getChunksCollectionName,
  getTextSearchIndexName,
  getVectorSearchIndexName,
} from '@/lib/mongodb/config';

export type RetrievedChunk = {
  text: string;
  page?: number;
  sourceFile?: string;
  section?: string;
  score?: number;
};

export type HybridRetrieveParams = {
  queryText: string;
  queryVector: number[];
  kbVersion: number;
  limit: number;
};

const RRF_K = 60;

function rrfScore(rank: number): number {
  return 1 / (RRF_K + rank + 1);
}

/**
 * Hybrid search via manual Reciprocal Rank Fusion (RRF).
 * Runs $vectorSearch and $search as separate pipelines, then merges results
 * in application code. This avoids requiring $rankFusion (Atlas 8.0+).
 */
export async function hybridRetrieve(db: Db, params: HybridRetrieveParams): Promise<RetrievedChunk[]> {
  const collName = getChunksCollectionName();
  const vectorIndex = getVectorSearchIndexName();
  const textIndex = getTextSearchIndexName();
  const col = db.collection(collName);

  const fetchLimit = Math.max(params.limit * 2, 20);
  const numCandidates = Math.max(100, Math.min(300, params.limit * 25));

  const [vectorDocs, textDocs] = await Promise.all([
    col.aggregate<Document>([
      {
        $vectorSearch: {
          index: vectorIndex,
          path: 'embedding',
          queryVector: params.queryVector,
          numCandidates,
          limit: fetchLimit,
          filter: { kbVersion: { $eq: params.kbVersion } },
        },
      },
      { $limit: fetchLimit },
      { $project: { text: 1, page: 1, sourceFile: 1, section: 1, score: { $meta: 'vectorSearchScore' } } },
    ]).toArray(),

    col.aggregate<Document>([
      {
        $search: {
          index: textIndex,
          compound: {
            must: [{ text: { query: params.queryText, path: 'text' } }],
            filter: [{ equals: { path: 'kbVersion', value: params.kbVersion } }],
          },
        },
      },
      { $limit: fetchLimit },
      { $project: { text: 1, page: 1, sourceFile: 1, section: 1, score: { $meta: 'searchScore' } } },
    ]).toArray(),
  ]);

  // Merge by document _id using RRF
  const scoreMap = new Map<string, { doc: Document; rrf: number }>();

  vectorDocs.forEach((doc, rank) => {
    const id = String(doc._id);
    const entry = scoreMap.get(id) ?? { doc, rrf: 0 };
    entry.rrf += rrfScore(rank);
    scoreMap.set(id, entry);
  });

  textDocs.forEach((doc, rank) => {
    const id = String(doc._id);
    const entry = scoreMap.get(id) ?? { doc, rrf: 0 };
    entry.rrf += rrfScore(rank) * 0.8; // text weight relative to vector
    scoreMap.set(id, entry);
  });

  const merged = Array.from(scoreMap.values())
    .sort((a, b) => b.rrf - a.rrf)
    .slice(0, params.limit);

  return merged.map(({ doc, rrf }) => ({
    text: String(doc.text ?? ''),
    page: typeof doc.page === 'number' ? doc.page : undefined,
    sourceFile: typeof doc.sourceFile === 'string' ? doc.sourceFile : undefined,
    section: typeof doc.section === 'string' ? doc.section : undefined,
    score: rrf,
  }));
}
