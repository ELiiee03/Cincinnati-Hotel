/**
 * Any MongoDB URI the driver accepts: `mongodb+srv://…` or `mongodb://host:27017,…`.
 *
 * **SRV lookups:** If you see `querySrv ECONNREFUSED` / DNS errors on `_mongodb._tcp.…mongodb.net`,
 * your resolver cannot query SRV records (VPN, ISP, firewall). Use Atlas’s **standard connection
 * string** (comma-separated hosts + ports, `tls=true` / `retryWrites=true` in the query string)
 * instead of SRV—the app does not require `mongodb+srv`.
 */
export function getMongoUri(): string | undefined {
  return process.env.MONGODB_URI?.trim() || undefined;
}

export function getMongoDbName(): string {
  return process.env.MONGODB_DB?.trim() || 'cincinnati_hotel';
}

export function getChunksCollectionName(): string {
  return process.env.MONGODB_CHUNKS_COLLECTION?.trim() || 'hotel_chunks';
}

export function getVectorSearchIndexName(): string {
  return process.env.MONGODB_VECTOR_INDEX?.trim() || 'hotel_vector_index';
}

export function getTextSearchIndexName(): string {
  return process.env.MONGODB_SEARCH_INDEX?.trim() || 'hotel_search_index';
}

/** Google AI Studio / Gemini API key for chat. */
export function getGoogleApiKey(): string | undefined {
  return process.env.GOOGLE_API_KEY?.trim() || undefined;
}

export function getGeminiChatModel(): string {
  return process.env.GEMINI_CHAT_MODEL?.trim() || 'gemini-2.0-flash-lite';
}

/**
 * Voyage AI API key (LangChain default env name).
 * MongoDB Atlas hybrid RAG examples often use Voyage embeddings with Atlas Vector Search.
 */
export function getVoyageApiKey(): string | undefined {
  return process.env.VOYAGEAI_API_KEY?.trim() || undefined;
}

export function getVoyageEmbeddingModel(): string {
  return process.env.VOYAGE_EMBEDDING_MODEL?.trim() || 'voyage-3-large';
}

/**
 * Must match Atlas Vector Search `numDimensions` and Voyage `output_dimension`.
 * Default 1024 matches voyage-3-large matryoshka default.
 */
export function getVoyageEmbeddingDimensions(): number {
  const raw = process.env.VOYAGE_EMBEDDING_DIMENSIONS?.trim();
  if (raw) {
    const n = Number.parseInt(raw, 10);
    if (!Number.isNaN(n) && n > 0) return n;
  }
  return 1024;
}
