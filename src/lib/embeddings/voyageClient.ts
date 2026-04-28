import { VoyageEmbeddings } from '@langchain/community/embeddings/voyage';
import {
  getVoyageApiKey,
  getVoyageEmbeddingDimensions,
  getVoyageEmbeddingModel,
} from '@/lib/mongodb/config';

const VOYAGE_API_URL = 'https://api.voyageai.com/v1/embeddings';
const BATCH_SIZE = 128;

interface VoyageSuccessResponse {
  object: string;
  data: Array<{ object: string; embedding: number[]; index: number }>;
  model: string;
  usage: { total_tokens: number };
}

interface VoyageErrorResponse {
  detail?: string;
  message?: string;
  error?: string | { message: string };
}

async function callVoyageApi(
  texts: string[],
  inputType: 'document' | 'query'
): Promise<number[][]> {
  const apiKey = getVoyageApiKey();
  if (!apiKey) throw new Error('VOYAGEAI_API_KEY is not set');

  const model = getVoyageEmbeddingModel();
  const outputDimension = getVoyageEmbeddingDimensions();

  const allEmbeddings: number[][] = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);

    const res = await fetch(VOYAGE_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        input: batch,
        input_type: inputType,
        truncation: true,
        output_dimension: outputDimension,
      }),
    });

    const json: VoyageSuccessResponse | VoyageErrorResponse = await res.json();

    if (!res.ok || !('data' in json) || !Array.isArray(json.data)) {
      const err = json as VoyageErrorResponse;
      const detail =
        typeof err.error === 'object'
          ? err.error?.message
          : (err.error ?? err.detail ?? err.message ?? `HTTP ${res.status}`);
      throw new Error(`Voyage AI error: ${detail}`);
    }

    for (const item of (json as VoyageSuccessResponse).data) {
      allEmbeddings.push(item.embedding);
    }
  }

  return allEmbeddings;
}

/**
 * Thin embeddings wrapper that matches the LangChain `Embeddings` interface
 * but calls the Voyage API directly so API errors surface as proper messages
 * instead of "Cannot read properties of undefined (reading '0')".
 */
class SafeVoyageEmbeddings {
  constructor(private readonly inputType: 'document' | 'query') {}

  async embedDocuments(texts: string[]): Promise<number[][]> {
    return callVoyageApi(texts, this.inputType);
  }

  async embedQuery(text: string): Promise<number[]> {
    const results = await callVoyageApi([text], this.inputType);
    return results[0]!;
  }
}

/** Ingestion: Voyage recommends `document` input type for chunked PDF text. */
export function createVoyageDocumentEmbeddings(): SafeVoyageEmbeddings {
  return new SafeVoyageEmbeddings('document');
}

/** Retrieval: `query` input type for the user message embedding. */
export function createVoyageQueryEmbeddings(): SafeVoyageEmbeddings {
  return new SafeVoyageEmbeddings('query');
}

/** Keep the LangChain-based factory available for anything that needs the full VoyageEmbeddings class. */
export function createVoyageEmbeddingsLC(inputType: 'document' | 'query'): VoyageEmbeddings {
  const apiKey = getVoyageApiKey();
  if (!apiKey) throw new Error('VOYAGEAI_API_KEY is not set');
  return new VoyageEmbeddings({
    apiKey,
    modelName: getVoyageEmbeddingModel(),
    inputType,
    truncation: true,
    outputDimension: getVoyageEmbeddingDimensions(),
  });
}
