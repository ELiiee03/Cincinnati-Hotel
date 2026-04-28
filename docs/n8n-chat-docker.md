# n8n chat workflow (Docker)

Chat orchestration runs **entirely in n8n**. Next.js calls your **Webhook** URL (`N8N_CHAT_WEBHOOK_URL`). Retrieval stays in this app via a protected internal route so MongoDB + Voyage hybrid search are not duplicated.

## 1. Start n8n

```bash
copy .env.n8n.example .env.n8n
# Edit .env.n8n — set N8N_INTERNAL_SECRET, OPENAI_API_KEY, NEXT_INTERNAL_APP_URL if needed
docker compose --env-file .env.n8n up -d
```

Open `http://localhost:5678`, create an owner account on first visit.

## 2. Mirror secrets in Next.js

In `.env.local` (same values where applicable):

| Variable | Purpose |
|----------|---------|
| `N8N_CHAT_WEBHOOK_URL` | Production/Test URL from your Webhook node (after activate). Example: `http://localhost:5678/webhook/cincinnati-chat` |
| `N8N_INTERNAL_SECRET` | **Same string** as in `.env.n8n` — secures `POST /api/internal/chat-retrieve` |
| `MONGODB_URI`, `VOYAGEAI_API_KEY`, chunk/index env vars | Retrieval (unchanged) |

You do **not** need `OPENAI_API_KEY` in Next.js for chat if the model runs only in n8n (set it in `.env.n8n` / Docker).

## 3. Build the workflow

Create a workflow with these nodes (conceptually):

### Node A — Webhook

- **HTTP Method**: POST  
- **Path**: `cincinnati-chat` (then your webhook URL becomes `/webhook/cincinnati-chat` or `/webhook-test/...` while inactive)  
- **Response**: “Respond Using Respond to Webhook Node”  
- **Options**: Raw body / JSON — accept JSON body `{ message, sessionId, conversationHistory }`

### Node B — HTTP Request (retrieve context)

Call the Next.js internal API from inside Docker:

- **Method**: POST  
- **URL**: `{{ $env.NEXT_INTERNAL_APP_URL }}/api/internal/chat-retrieve`  
  Example resolved URL: `http://host.docker.internal:9002/api/internal/chat-retrieve`  
- **Authentication**: Header Auth — `Authorization` = `Bearer {{ $env.N8N_INTERNAL_SECRET }}`  
  (Or add a Header manually: `Authorization` → `Bearer ` + expression `{{ $env.N8N_INTERNAL_SECRET }}`.)  
- **Body**: JSON  
  - `message`: `={{ $json.body.message }}`  
  (Adjust expression if your webhook puts fields under `$json` instead of `$json.body` — inspect the Webhook output once.)

### Node C — IF / Switch

- If `{{ $json.ok }}` is `false` → go to **Respond** with JSON:

```json
{
  "cannotAnswer": true,
  "reply": "={{ $json.reply }}"
}
```

(Use the HTTP response fields from Node B: when `ok` is false the API returns `cannotAnswer` + `reply`.)

### Node D — Code (build OpenAI Chat Completions request)

When `ok` is true you have `retrievedContext`. Build a **`messages`** array for OpenAI: one **system** message (Cleo rules + context), then prior turns, then the latest user message.

Use this system message body (matches the former LangGraph behavior). Append `retrievedContext` at the end in code:

```text
You are the official AI concierge for Cincinnati Hotel — a luxury 5-star establishment.
Your name is "Cleo" and you speak with warmth, elegance, and professionalism.
You ONLY answer questions using the RETRIEVED CONTEXT below. Do not invent facts.

If the answer cannot be found in the context, respond with JSON:
{"cannotAnswer":true,"reply":"I'm sorry, I don't have that information right now."}

If you can answer, respond with JSON:
{"cannotAnswer":false,"reply":"<your helpful answer>","topic":"<one of: Rooms/Restaurant/Spa/Pricing/Amenities/General>"}

RETRIEVED CONTEXT:

```

- Map `conversationHistory` roles: `user` → `user`, `model` → `assistant` (OpenAI naming).
- Pull `message`, `conversationHistory` from the Webhook output, e.g. `$('Webhook').first().json.body`, and `retrievedContext` from the retrieve HTTP node output (`$input.first().json` on the true branch).

Return one item with `openaiBody` shaped for [Chat Completions](https://platform.openai.com/docs/api-reference/chat/create):

- `model`: `{{ $env.OPENAI_CHAT_MODEL }}` is set in Docker; you can also hardcode e.g. `gpt-4o-mini` in Code via `process.env.OPENAI_CHAT_MODEL`.
- `temperature`: `0`
- `response_format`: `{ "type": "json_object" }` so the assistant returns a single JSON object (your Cleo schema).
- `messages`: `[{ "role": "system", "content": "…" }, …]`

Example **Code** node (JavaScript) — adjust `'Webhook'` to your node name:

```javascript
const webhook = $('Webhook').first().json.body ?? $('Webhook').first().json;
const retrieve = $input.first().json;
const systemPrefix = `You are the official AI concierge for Cincinnati Hotel — a luxury 5-star establishment.
Your name is "Cleo" and you speak with warmth, elegance, and professionalism.
You ONLY answer questions using the RETRIEVED CONTEXT below. Do not invent facts.

If the answer cannot be found in the context, respond with JSON:
{"cannotAnswer":true,"reply":"I'm sorry, I don't have that information right now."}

If you can answer, respond with JSON:
{"cannotAnswer":false,"reply":"<your helpful answer>","topic":"<one of: Rooms/Restaurant/Spa/Pricing/Amenities/General>"}

RETRIEVED CONTEXT:
`;
const messages = [
  { role: 'system', content: systemPrefix + (retrieve.retrievedContext ?? '') },
];
for (const turn of webhook.conversationHistory ?? []) {
  const role = turn.role === 'model' ? 'assistant' : 'user';
  messages.push({ role, content: turn.content });
}
messages.push({ role: 'user', content: webhook.message ?? '' });

return [
  {
    json: {
      openaiBody: {
        model: process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini',
        temperature: 0,
        response_format: { type: 'json_object' },
        messages,
      },
    },
  },
];
```

### Node E — HTTP Request (OpenAI)

- **Method**: POST  
- **URL**: `https://api.openai.com/v1/chat/completions`  
- **Headers**:  
  - `Content-Type`: `application/json`  
  - `Authorization`: `Bearer {{ $env.OPENAI_API_KEY }}`  
- **Body**: JSON — `={{ $json.openaiBody }}` (from the Code node)

### Node E2 — Code (parse OpenAI response) — optional separate node

- Read **`$json.choices[0].message.content`** (string). `JSON.parse` it to an object with `cannotAnswer`, `reply`, optional `topic`.
- Pass that object into **Respond to Webhook**.

### Node F — Respond to Webhook

- **Respond With**: JSON  
- **Body**: Parsed Cleo JSON — must match:

```json
{
  "cannotAnswer": false,
  "reply": "string",
  "topic": "optional string"
}
```

## 4. Activate and copy URL

Activate the workflow. Copy the **Production Webhook URL** into `N8N_CHAT_WEBHOOK_URL` in `.env.local` and restart Next.js (`npm run dev`).

## 5. Troubleshooting

| Issue | Check |
|-------|--------|
| `401` from `/api/internal/chat-retrieve` | `Authorization` header matches `Bearer` + same secret as Next.js |
| `503` from `/api/internal/chat-retrieve` | `N8N_INTERNAL_SECRET` set in `.env.local` |
| n8n cannot reach Next | `NEXT_INTERNAL_APP_URL` uses `host.docker.internal` and port matches Next (default **9002**) |
| Chat returns generic error | n8n must return valid JSON exactly matching `cannotAnswer`, `reply`, optional `topic` |
| `401` from `api.openai.com` | `Authorization: Bearer {{ $env.OPENAI_API_KEY }}`; key set in `.env.n8n` and container restarted |
| OpenAI returns non-JSON | Use `response_format: json_object` and a model that supports it (e.g. `gpt-4o-mini`, `gpt-4o`) |

## Ports

- Next dev default in this repo: **9002** (`package.json` script).  
- n8n UI + webhooks: **5678**.
