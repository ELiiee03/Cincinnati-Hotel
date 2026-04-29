import { z } from 'zod';

const ingestWebhookResponseSchema = z.discriminatedUnion('success', [
  z.object({
    success: z.literal(true),
    chunkCount: z.number(),
    kbVersion: z.number().optional(),
  }),
  z.object({
    success: z.literal(false),
    error: z.string(),
  }),
]);

/** n8n "Respond to Webhook" sometimes sends a leading `=` (expression artifact) before `{...}`. */
function parseWebhookJsonBody(raw: string): unknown {
  const trimmed = raw.trim().replace(/^\uFEFF/, '');
  const brace = trimmed.indexOf('{');
  const bracket = trimmed.indexOf('[');
  const start =
    brace === -1 ? bracket : bracket === -1 ? brace : Math.min(brace, bracket);
  if (start === -1) {
    throw new SyntaxError('No JSON object or array in response');
  }
  return JSON.parse(trimmed.slice(start));
}

/**
 * Forwards the admin PDF to `N8N_INGEST_WEBHOOK_URL`. The workflow should return JSON
 * `{ success, chunkCount?, kbVersion?, error? }`, typically after calling
 * `POST /api/internal/hotel-ingest` with the same multipart file.
 */
export async function forwardHotelPdfIngestToN8n(file: File): Promise<
  | { success: true; chunkCount: number; kbVersion?: number }
  | { success: false; error: string }
> {
  const url = process.env.N8N_INGEST_WEBHOOK_URL?.trim();
  const secret = process.env.N8N_INTERNAL_SECRET?.trim();
  if (!url) {
    return { success: false, error: 'N8N_INGEST_WEBHOOK_URL is not set.' };
  }
  if (!secret) {
    return { success: false, error: 'N8N_INTERNAL_SECRET is not set.' };
  }

  const formData = new FormData();
  formData.append('file', file);

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${secret}`,
      },
      body: formData,
      signal: AbortSignal.timeout(300_000),
    });
  } catch (err) {
    console.error('n8n ingest webhook fetch failed', err);
    return {
      success: false,
      error:
        'Could not reach the ingest workflow. Check that n8n is running and N8N_INGEST_WEBHOOK_URL is correct.',
    };
  }

  const rawText = await res.text().catch(() => '');
  if (!res.ok) {
    console.error('n8n ingest webhook error', res.status, rawText.slice(0, 500));
    let message = rawText.trim() || `Ingest workflow returned HTTP ${res.status}.`;
    try {
      const parsed = rawText ? parseWebhookJsonBody(rawText) : null;
      const shaped = ingestWebhookResponseSchema.safeParse(parsed);
      if (shaped.success && !shaped.data.success) {
        message = shaped.data.error;
      }
    } catch {
      /* use message as-is */
    }
    return { success: false, error: message };
  }

  let body: unknown;
  try {
    body = rawText ? parseWebhookJsonBody(rawText) : null;
  } catch {
    console.error('n8n ingest returned non-JSON', rawText.slice(0, 500));
    return {
      success: false,
      error: 'Ingest workflow returned invalid JSON (check the Respond to Webhook node).',
    };
  }

  const parsed = ingestWebhookResponseSchema.safeParse(body);
  if (!parsed.success) {
    console.error('n8n ingest invalid JSON shape', parsed.error.flatten());
    return {
      success: false,
      error: 'Ingest workflow returned an unexpected JSON shape.',
    };
  }

  const data = parsed.data;
  if (!data.success) {
    return { success: false, error: data.error };
  }

  return {
    success: true,
    chunkCount: data.chunkCount,
    kbVersion: data.kbVersion,
  };
}
