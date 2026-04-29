import { MongoClient } from 'mongodb';
import type { MongoClientOptions } from 'mongodb';
import { getMongoDbName, getMongoUri } from '@/lib/mongodb/config';

/**
 * Aligns with Atlas on Windows/Linux (IPv6 SRV quirks) and sets sane timeouts.
 * Explicit TLS avoids odd defaults; transient Atlas overload sometimes surfaces as
 * ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR + SystemOverloadedError labels — see https://dochub.mongodb.org/core/atlas-connection-string
 */
const atlasFriendlyOptions = {
  family: 4 as const,
  tls: true,
  retryReads: true,
  retryWrites: true,
  serverSelectionTimeoutMS: 45_000,
  connectTimeoutMS: 20_000,
  heartbeatFrequencyMS: 10_000,
} satisfies MongoClientOptions;

const CONNECT_RETRIES = 2;
const RETRY_DELAY_MS = 750;

const g = globalThis as typeof globalThis & { __mongoClient?: MongoClient };

function invalidateMongoClient(): void {
  g.__mongoClient = undefined;
}

async function closeQuietly(client: MongoClient): Promise<void> {
  await client.close().catch(() => {});
}

/**
 * Drops the cached singleton so the next request opens a fresh connection.
 * Useful after handshake / TLS failures that would otherwise stick until process restart (dev/HMR).
 */
export function resetMongoConnectionCache(): void {
  invalidateMongoClient();
}

export async function getMongoClient(): Promise<MongoClient | null> {
  const uri = getMongoUri();
  if (!uri) return null;

  if (!g.__mongoClient) {
    let lastErr: unknown;
    for (let attempt = 0; attempt < CONNECT_RETRIES; attempt++) {
      const client = new MongoClient(uri, atlasFriendlyOptions);
      try {
        await client.connect();
        g.__mongoClient = client;
        break;
      } catch (err) {
        lastErr = err;
        await closeQuietly(client);
        invalidateMongoClient();
        if (attempt < CONNECT_RETRIES - 1) {
          await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
        }
      }
    }
    if (!g.__mongoClient && lastErr) throw lastErr;
  }
  return g.__mongoClient ?? null;
}

export async function getDb() {
  const client = await getMongoClient();
  if (!client) return null;
  return client.db(getMongoDbName());
}
