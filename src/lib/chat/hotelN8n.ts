import {
  chatOutputSchema,
  type ChatHistoryTurn,
  type ChatOutput,
} from '@/lib/chat/schemas';

const FALLBACK_REPLY =
  "I'm experiencing a momentary technical difficulty. Please try again in a moment.";

/**
 * Orchestration runs in n8n (Docker). Next.js POSTs the guest payload to N8N_CHAT_WEBHOOK_URL.
 * n8n should respond with JSON matching chatOutputSchema.
 */
export async function runHotelChat(input: {
  message: string;
  sessionId: string;
  conversationHistory: ChatHistoryTurn[];
}): Promise<ChatOutput> {
  const url = process.env.N8N_CHAT_WEBHOOK_URL?.trim();
  if (!url) {
    return {
      cannotAnswer: true,
      reply:
        'The concierge workflow is not configured. Set N8N_CHAT_WEBHOOK_URL to your n8n webhook URL (see docs/n8n-chat-docker.md).',
    };
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        message: input.message,
        sessionId: input.sessionId,
        conversationHistory: input.conversationHistory,
      }),
      signal: AbortSignal.timeout(120_000),
    });
  } catch (err) {
    console.error('n8n webhook fetch failed', err);
    return { cannotAnswer: true, reply: FALLBACK_REPLY };
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    console.error('n8n webhook error', res.status, text);
    return { cannotAnswer: true, reply: FALLBACK_REPLY };
  }

  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return { cannotAnswer: true, reply: FALLBACK_REPLY };
  }

  const parsed = chatOutputSchema.safeParse(body);
  if (!parsed.success) {
    console.error('n8n webhook invalid JSON shape', parsed.error.flatten());
    return { cannotAnswer: true, reply: FALLBACK_REPLY };
  }

  return parsed.data;
}
