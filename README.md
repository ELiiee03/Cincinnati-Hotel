# Cincinnati Hotel — Grand Concierge AI

A luxury hotel AI chatbot application built with Next.js, featuring an "Opulent" design aesthetic and powered by Genkit AI flows.

## Architecture Overview
```
Browser (React/NextJS) 
   │
   ├─> Server Actions (NextJS Backend)
   │     ├─> Genkit AI Flows (GPT-4o Mini)
   │     ├─> In-Memory Storage Singleton
   │     └─> Nodemailer (Optional Implementation)
   │
   └─> Local Storage (Session Persistence)
```

## How It Works
- **Knowledge Injection**: Admins upload a PDF in the Admin Dashboard. Text is extracted and stored in a server-side singleton store.
- **AI Processing**: Every guest chat message is sent to the `guestHotelInformationQueryFlow`, which uses the extracted PDF text as context for the LLM.
- **Escalation**: If the AI determines it cannot answer based on the context (`cannotAnswer: true`), an inline contact form appears for the guest to submit details.
- **Analytics**: Admin stats are updated in real-time as guests interact with the chatbot, with topic categorization performed by the AI.

## Setup Instructions
1. **Prerequisites**: Node.js 20+, OpenAI API Key.
2. **Installation**:
   ```bash
   npm install
   ```
3. **Environment**:
   Create a `.env.local` file with:
   ```env
   GOOGLE_GENAI_API_KEY=your_openai_key_if_using_google_plugin_or_configured_provider
   ```
4. **Development**:
   ```bash
   npm run dev
   ```

## API / Action Reference
| Feature | Logic | Input | Output |
|---------|-------|-------|--------|
| Chat | `processChat` | message, history, session | reply, topic, cannotAnswer |
| Stats | `getStats` | - | totalSessions, topicStats, leads |
| Upload | `uploadHotelInfo` | text | success: boolean |
| Contact | `submitContact` | name, email, phone, question | success: boolean |

---
© Cincinnati Hotel. All rights reserved.
