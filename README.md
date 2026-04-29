# Cincinnati Hotel — Grand Concierge AI

A luxury hotel AI chatbot application built with Next.js, featuring an "Opulent" design aesthetic. Chat orchestration runs in **n8n** (see `docker-compose.yml` and `docs/n8n-chat-docker.md`). Retrieval uses **MongoDB Atlas** hybrid RAG (`$vectorSearch` + `$search` + `$rankFusion`) via an internal API route called by n8n.

## Architecture Overview
```
Browser (React/NextJS)
   │
   ├─> Server Actions (NextJS Backend)
   │     ├─> n8n (Docker): webhook → OpenAI “Cleo” JSON reply
   │     │      └─> POST /api/internal/chat-retrieve (Bearer secret) → Voyage + hybrid retrieve
   │     ├─> Admin PDF → ingest in-process (chunk/embed → MongoDB)
   │     ├─> MongoDB Atlas: hotel_chunks + kb_meta
   │     ├─> In-Memory Storage Singleton (sessions, topics, leads)
   │     └─> Nodemailer (Optional Implementation)
   │
   └─> Local Storage (Session Persistence)
```

## How It Works
- **Knowledge injection**: Admins upload a PDF in the Admin Dashboard. The server ingests **in-process** (chunking, **Voyage AI** embeddings, MongoDB). The optional internal route `POST /api/internal/hotel-ingest` exposes the same pipeline for scripts or tooling (Bearer secret).
- **AI processing**: Each guest message is sent to your **n8n webhook** (`N8N_CHAT_WEBHOOK_URL`). The workflow calls this app for retrieval, then calls the **OpenAI** Chat Completions API in n8n and returns structured JSON for Cleo.
- **Escalation**: If the model sets `cannotAnswer: true`, an inline contact form appears for the guest to submit details.
- **Analytics**: Admin stats use the in-memory store; topic categorization comes from the structured LLM output when the question is answered.

## Setup Instructions
1. **Prerequisites**: Node.js 20+, MongoDB Atlas cluster (**8.0+** for `$rankFusion`), **OpenAI** (n8n chat) and **Voyage AI** API keys.
2. **Installation**:
   ```bash
   npm install
   ```
3. **Environment**:
   Copy `.env.local.example` to `.env.local` and set `MONGODB_URI`, `VOYAGEAI_API_KEY`, `N8N_CHAT_WEBHOOK_URL`, `N8N_INTERNAL_SECRET`, and optional overrides. Start n8n with Docker (`docs/n8n-chat-docker.md`). Set `OPENAI_API_KEY` in `.env.n8n` for the LLM step in n8n.
4. **Development**:
   ```bash
   npm run dev
   ```

## API / Action Reference
| Feature | Logic | Input | Output |
|---------|-------|-------|--------|
| Chat | `processChat` | message, history, session | reply, topic, cannotAnswer |
| Stats | `getStats` | - | totalSessions, topicStats, leads |
| Upload | `uploadHotelInfo` | FormData (`file`: PDF) | success, chunkCount (or error) |
| Contact | `submitContact` | name, email, phone, question | success: boolean |

---
© Cincinnati Hotel. All rights reserved.
