import { NextRequest, NextResponse } from 'next/server';
import { retrieveHotelContext } from '@/lib/chat/retrieveHotelContext';

function unauthorized() {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

/**
 * Called by n8n only: returns retrieved KB context or an early reply when KB/config blocks chat.
 * Protect with N8N_INTERNAL_SECRET (Bearer token).
 */
export async function POST(req: NextRequest) {
  const secret = process.env.N8N_INTERNAL_SECRET?.trim();
  if (!secret) {
    return NextResponse.json(
      { error: 'Server misconfiguration (N8N_INTERNAL_SECRET not set).' },
      { status: 503 }
    );
  }

  const auth = req.headers.get('authorization');
  if (auth !== `Bearer ${secret}`) {
    return unauthorized();
  }

  let body: { message?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const message =
    typeof body.message === 'string' ? body.message.trim() : '';
  if (!message) {
    return NextResponse.json({ error: 'message is required' }, { status: 400 });
  }

  const result = await retrieveHotelContext(message);

  if (!result.ok) {
    return NextResponse.json({
      ok: false as const,
      cannotAnswer: true,
      reply: result.reply,
    });
  }

  return NextResponse.json({
    ok: true as const,
    retrievedContext: result.retrievedContext,
    kbVersion: result.kbVersion,
  });
}
