import type { Db } from 'mongodb';
import { getChunksCollectionName } from '@/lib/mongodb/config';

const META_ID = 'hotel_kb' as const;

export type KbMetaDoc = {
  _id: typeof META_ID;
  version: number;
};

export function getKbMetaCollection(db: Db) {
  return db.collection<KbMetaDoc>('kb_meta');
}

export async function getActiveKbVersion(db: Db): Promise<number | null> {
  const metaCol = getKbMetaCollection(db);
  const meta = await metaCol.findOne({ _id: META_ID });
  if (meta?.version != null) return meta.version;

  const chunks = db.collection(getChunksCollectionName());
  const [row] = await chunks
    .aggregate([{ $group: { _id: null, v: { $max: '$kbVersion' } } }])
    .toArray();
  const max = row?.v;
  return typeof max === 'number' ? max : null;
}

/** Persists the active KB version after a successful ingest. */
export async function publishKbVersion(db: Db, version: number): Promise<void> {
  const metaCol = getKbMetaCollection(db);
  await metaCol.updateOne({ _id: META_ID }, { $set: { version } }, { upsert: true });
}

export async function countChunksForVersion(db: Db, kbVersion: number): Promise<number> {
  const chunks = db.collection(getChunksCollectionName());
  return chunks.countDocuments({ kbVersion });
}
