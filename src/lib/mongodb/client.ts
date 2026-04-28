import { MongoClient } from 'mongodb';
import { getMongoDbName, getMongoUri } from '@/lib/mongodb/config';

const g = globalThis as typeof globalThis & { __mongoClient?: MongoClient };

export async function getMongoClient(): Promise<MongoClient | null> {
  const uri = getMongoUri();
  if (!uri) return null;

  if (!g.__mongoClient) {
    g.__mongoClient = new MongoClient(uri);
    await g.__mongoClient.connect();
  }
  return g.__mongoClient;
}

export async function getDb() {
  const client = await getMongoClient();
  if (!client) return null;
  return client.db(getMongoDbName());
}
