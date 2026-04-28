# n8n workflow — step-by-step (beginner)

This project separates **ingestion** (PDF → database) from **chat** (question → retrieve → LLM). Understanding that split is the main thing when designing nodes.

## How the PDF connects to the LLM (important)

```
Admin uploads PDF in Next.js (browser)
        │
        ▼
Next.js: PDF → text chunks → Voyage embeddings → MongoDB Atlas (hotel_chunks)
        │
        │   (Nothing here passes through n8n.)
        ▼
Later: Guest asks a question in the chat UI
        │
        ▼
Next.js → POST n8n Webhook  { message, conversationHistory, sessionId }
        │
        ▼
n8n → POST Next.js /api/internal/chat-retrieve  { message }
        │
        ▼
Next.js searches MongoDB (hybrid: vector + text) → returns RETRIEVED TEXT SNIPPETS
        │
        ▼
n8n puts that text into an **OpenAI** chat prompt → JSON answer → back to Next.js → guest
```

**You do not upload the PDF inside n8n.** After ingestion, the knowledge lives in MongoDB. Retrieval picks the best chunks for each question—same idea as feeding “relevant pages” to the model without sending the whole PDF every time.

---

## Before you wire nodes

| Requirement | Why |
|-------------|-----|
| Next.js runs (`npm run dev`, port **9002**) | Chat UI + retrieve API |
| `docker compose` n8n runs (`localhost:5678`) | Visual workflows |
| Same `N8N_INTERNAL_SECRET` in `.env.local` and `.env.n8n` | Bearer auth for retrieve |
| PDF already uploaded via **Admin** in the app | So MongoDB has chunks |
| `MONGODB_URI`, `VOYAGEAI_API_KEY` in `.env.local` | Retrieval uses them |

From **inside** the n8n container, “localhost” is the container itself—not your PC. So the retrieve URL uses **`host.docker.internal:9002`** to reach Next.js on the host (Docker Desktop Windows/Mac).

---

## Step 1 — Create a workflow

1. Open `http://localhost:5678`.
2. **Workflows** → **Add workflow**.
3. Name it e.g. `Cincinnati Hotel Chat`.

---

## Step 2 — Webhook (entry)

1. Add node **Webhook**.
2. **HTTP Method**: POST.
3. **Path**: `cincinnati-chat` (final URL will be like `/webhook/cincinnati-chat`).
4. **Response**: choose **Using Respond to Webhook Node** (you’ll add that node at the end).
5. Save. Copy the **Test URL** or **Production URL** shown on the node—you’ll paste it into Next.js as `N8N_CHAT_WEBHOOK_URL` after activation.

**Payload from this app** (what you’ll see after Execute Step):

```json
{
  "message": "What time is checkout?",
  "sessionId": "...",
  "conversationHistory": [{ "role": "user"|"model", "content": "..." }]
}
```

In expressions, fields are often under **`$json.body`** when Webhook wraps the body—click **Execute workflow** once from the app or use **Test URL** with curl/Postman and inspect the output panel to see the exact path (`$json.body.message` vs `$json.message`).

---

## Step 3 — HTTP Request (get PDF-derived context)

Add **HTTP Request**.

| Field | Value |
|-------|--------|
| Method | POST |
| URL | `{{ $env.NEXT_INTERNAL_APP_URL }}/api/internal/chat-retrieve` |
| Authentication | Generic Credential **Header Auth**, or add header manually |

If env vars are not visible in expressions, set them in **Docker Compose** for the n8n service (see `.env.n8n.example`) so `$env.NEXT_INTERNAL_APP_URL` resolves to e.g. `http://host.docker.internal:9002`.

**Headers**

- `Content-Type`: `application/json`
- `Authorization`: `Bearer {{ $env.N8N_INTERNAL_SECRET }}`

**Body** → **JSON**:

```json
{
  "message": "={{ $json.body.message }}"
}
```

Adjust `{{ $json.body.message }}` to match what Step 2 actually outputs.

**What comes back**

Success:

```json
{ "ok": true, "retrievedContext": "...", "kbVersion": 1 }
```

Blocked (no PDF / bad config):

```json
{ "ok": false, "cannotAnswer": true, "reply": "..." }
```

Execute this node alone until you see `ok: true` after uploading a PDF in the app.

---

## Step 4 — IF (branch on retrieval result)

Add **IF** (or **Switch**).

- Condition: **`{{ $json.ok }}`** equals `true` (boolean).

- **False** → goes straight to **Respond to Webhook** with body:

```json
{
  "cannotAnswer": true,
  "reply": "={{ $json.reply }}"
}
```

- **True** → continues to OpenAI path (Step 5).

---

## Step 5 — Code (build Cleo + OpenAI body)

Add **Code** (JavaScript). Goal: build `openaiBody` for **POST /v1/chat/completions**.

Inputs you need:

- From the retrieve HTTP node: `retrievedContext` (string)
- From the Webhook: `conversationHistory`, `message` — use **$('Webhook').first().json.body** (or merge nodes)

Build **`messages`**: one **`system`** message (Cleo rules + `RETRIEVED CONTEXT:` + `retrievedContext`), then map history: `user` → `user`, `model` → **`assistant`**, then add the latest user message.

Return `{ openaiBody: { model, temperature: 0, response_format: { type: 'json_object' }, messages } }`. Use `process.env.OPENAI_CHAT_MODEL` or hardcode a model (e.g. `gpt-4o-mini`).

Full example and system text: **`docs/n8n-chat-docker.md`** (Node D).

---

## Step 6 — HTTP Request (OpenAI)

Add **HTTP Request**.

- Method: POST  
- URL: `https://api.openai.com/v1/chat/completions`  
- Headers: `Content-Type: application/json`, `Authorization: Bearer {{ $env.OPENAI_API_KEY }}`  
- Body: JSON expression `={{ $json.openaiBody }}` (from Code node)

---

## Step 7 — Code (parse OpenAI response)

Read **`choices[0].message.content`**, `JSON.parse` to get `cannotAnswer`, `reply`, optional `topic`.

---

## Step 8 — Respond to Webhook

Add **Respond to Webhook**.

- **Respond With**: JSON  
- Body: the parsed object from Step 7 (must match app schema: `cannotAnswer`, `reply`, optional `topic`).

Connect **Webhook** → … → **Respond to Webhook** only on the branches that should finish the HTTP response.

---

## Step 9 — Activate + env

1. **Activate** the workflow (toggle).
2. Put the **Production Webhook URL** into `.env.local` as `N8N_CHAT_WEBHOOK_URL`.
3. Restart Next.js.

---

## Quick test checklist

1. Upload PDF in Admin → confirm ingest succeeds.  
2. Run **Execute Workflow** on Webhook with sample JSON body → retrieve returns `ok: true`.  
3. Full path returns valid Cleo JSON.  
4. Open guest chat in browser → send a question.

---

## Common Docker Desktop issues

| Symptom | Fix |
|---------|-----|
| Retrieve fails / connection refused | `NEXT_INTERNAL_APP_URL=http://host.docker.internal:9002`, Next running on 9002 |
| 401 on retrieve | Bearer token matches `N8N_INTERNAL_SECRET` everywhere |
| Empty context | No chunks yet — upload PDF again; check MongoDB / Atlas indexes per `docs/atlas-hotel-chunks-setup.md` |

---

## Summary

- **PDF** → handled by **Next.js ingestion**, not n8n.  
- **n8n** → orchestrates **retrieve + LLM** so each answer uses **chunk text from your uploaded PDF** via MongoDB search.
