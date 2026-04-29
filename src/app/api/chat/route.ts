import { NextResponse } from 'next/server';
import { z } from 'zod';
import { chatHistoryTurnSchema } from '@/lib/chat/schemas';
import { processGuestChatMessage } from '@/lib/chat/processGuestMessage';

const bodySchema = z.object({
  message: z.string(),
  sessionId: z.string(),
  conversationHistory: z.array(chatHistoryTurnSchema),
});

export async function POST(req: Request) {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid request body', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const result = await processGuestChatMessage(parsed.data);
  return NextResponse.json(result);
}
