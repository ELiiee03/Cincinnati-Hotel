# MongoDB Atlas: `hotel_chunks` hybrid search setup

Your cluster must run **MongoDB 8.0+** so aggregation can use [`$rankFusion`](https://www.mongodb.com/docs/atlas/atlas-vector-search/hybrid-search/) (full-text + vector). The app expects a database (default `cincinnati_hotel`) and collection (default `hotel_chunks`) with documents shaped like:

- `text` (string) — chunk for Atlas Search and LLM context  
- `embedding` (number[]) — length must match **Voyage** `output_dimension` and the Atlas vector index (default **1024** for `voyage-3-large`)  
- `kbVersion` (number) — active version; ingestion removes other versions  
- `page` (optional number), `sourceFile` (string), `ingestedAt` (string)

Environment variables (see `.env.example`):

- `MONGODB_URI` — Atlas connection string (**SRV or standard**). If `mongodb+srv` fails with `querySrv` / `_mongodb._tcp` DNS errors, use the **standard** URI from Atlas (hosts + `:27017`, no SRV)—the driver supports both.  
- `MONGODB_DB` — optional, default `cincinnati_hotel`  
- `MONGODB_CHUNKS_COLLECTION` — optional, default `hotel_chunks`  
- `MONGODB_VECTOR_INDEX` — optional, default `hotel_vector_index`  
- `MONGODB_SEARCH_INDEX` — optional, default `hotel_search_index`  
- `OPENAI_API_KEY` / `OPENAI_CHAT_MODEL` — optional on the host; chat LLM runs in **n8n** via `.env.n8n` (see `docs/n8n-chat-docker.md`)  
- `VOYAGEAI_API_KEY` — Voyage embeddings (ingest + query vectors)  
- `VOYAGE_EMBEDDING_MODEL` — optional, default `voyage-3-large`  
- `VOYAGE_EMBEDDING_DIMENSIONS` — optional, default `1024` (must match Atlas `numDimensions`)

## 1. Vector Search index

Create a **Vector Search** index on `hotel_chunks` (name must match `MONGODB_VECTOR_INDEX`). Example definition for **cosine** similarity and **1024** dimensions (default for this app’s Voyage settings):

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 1024,
      "similarity": "cosine"
    },
    {
      "type": "filter",
      "path": "kbVersion"
    }
  ]
}
```

If you change `VOYAGE_EMBEDDING_MODEL` or `VOYAGE_EMBEDDING_DIMENSIONS`, update `numDimensions` here and **re-ingest** all chunks.

## 2. Atlas Search (full-text) index

Create a **Search** index on the same collection (name must match `MONGODB_SEARCH_INDEX`). Example static mapping:

```json
{
  "mappings": {
    "dynamic": false,
    "fields": {
      "text": {
        "type": "string",
        "analyzer": "lucene.english"
      },
      "kbVersion": {
        "type": "number"
      }
    }
  }
}
```

## 3. Hybrid query shape (reference)

The app runs a single aggregation with `$rankFusion`, combining:

- a sub-pipeline starting with `$vectorSearch` on `embedding` (with `filter` on `kbVersion`)  
- a sub-pipeline starting with `$search` on `text` (with a `compound` `equals` filter on `kbVersion`)  

Weights used in code: vector **1.0**, text **0.8** (RRF-style fusion per Atlas docs). Adjust in `src/lib/mongodb/hybridRetrieve.ts` if needed.

## 4. Verification

1. In Atlas, confirm both indexes are **Active**.  
2. From the admin UI, upload `docs/Cincinnati_Hotel_Information.pdf`.  
3. In Compass or `mongosh`, confirm documents exist in `hotel_chunks` and `kb_meta` has `version`.  
4. Ask factual and paraphrased questions on `/chat` and confirm answers follow the PDF.
