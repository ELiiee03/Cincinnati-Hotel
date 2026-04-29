import {
  chatOutputSchema,
  type ChatHistoryTurn,
  type ChatOutput,
} from '@/lib/chat/schemas';

const FALLBACK_REPLY =
  "I'm experiencing a momentary technical difficulty. Please try again in a moment.";

/** n8n "Respond to Webhook" sometimes sends a leading `=` (expression artifact) before `{...}`. */
function parseWebhookJsonBody(raw: string): unknown {
  const trimmed = raw.trim().replace(/^\uFEFF/, '');
  const brace = trimmed.indexOf('{');
  const bracket = trimmed.indexOf('[');
  const start =
    brace === -1
      ? bracket
      : bracket === -1
        ? brace
        : Math.min(brace, bracket);
  if (start === -1) {
    throw new SyntaxError('No JSON object or array in response');
  }
  return JSON.parse(trimmed.slice(start));
}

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

  const rawText = await res.text().catch(() => '');
  let body: unknown;
  try {
    const trimmed = rawText.trim();
    if (!trimmed) {
      console.error(
        'n8n webhook returned an empty HTTP body (ensure Respond to Webhook sends JSON with cannotAnswer, reply, and optional topic)',
      );
      return { cannotAnswer: true, reply: FALLBACK_REPLY };
    }
    body = parseWebhookJsonBody(rawText);
  } catch {
    console.error(
      'n8n webhook returned non-JSON body (check Respond to Webhook output)',
      rawText.slice(0, 500),
    );
    return { cannotAnswer: true, reply: FALLBACK_REPLY };
  }

  if (
    body === null ||
    typeof body !== 'object' ||
    Array.isArray(body)
  ) {
    console.error(
      'n8n webhook must return a JSON object { cannotAnswer, reply, topic? }; received:',
      body === null ? 'null' : Array.isArray(body) ? 'array' : typeof body,
    );
    return { cannotAnswer: true, reply: FALLBACK_REPLY };
  }

  const parsed = chatOutputSchema.safeParse(body);
  if (!parsed.success) {
    console.error('n8n webhook invalid JSON shape', parsed.error.flatten());
    return { cannotAnswer: true, reply: FALLBACK_REPLY };
  }

  return parsed.data;
}
