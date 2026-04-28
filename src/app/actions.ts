'use server';

import { sendEscalationEmail } from '@/lib/email/sendEscalationEmail';
import { runHotelChat } from '@/lib/chat/hotelN8n';
import { ingestHotelPdfFromBuffer } from '@/lib/ingestion/ingestHotelPdf';
import { getDb } from '@/lib/mongodb/client';
import { countChunksForVersion, getActiveKbVersion } from '@/lib/mongodb/kbMeta';
import { store } from '@/lib/store';

export async function getStats() {
  return {
    totalSessions: store.totalSessions,
    topicStats: store.topicStats,
    totalLeads: store.contactLeads.length,
    leads: store.contactLeads,
  };
}

export async function uploadHotelInfo(formData: FormData) {
  const file = formData.get('file');
  if (!file || typeof file === 'string') {
    return { success: false as const, error: 'No PDF file provided.' };
  }

  const db = await getDb();
  if (!db) {
    return {
      success: false as const,
      error: 'Database is not configured (set MONGODB_URI).',
    };
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const res = await ingestHotelPdfFromBuffer(db, buf, file.name);

  if (!res.ok) {
    return { success: false as const, error: res.error };
  }

  return {
    success: true as const,
    chunkCount: res.chunkCount,
    kbVersion: res.kbVersion,
  };
}

export async function processChat(input: {
  message: string;
  sessionId: string;
  conversationHistory: any[];
}) {
  if (input.conversationHistory.length === 0) {
    store.incrementSessions();
  }

  const result = await runHotelChat({
    message: input.message,
    sessionId: input.sessionId,
    conversationHistory: input.conversationHistory,
  });

  if (!result.cannotAnswer && result.topic) {
    store.trackTopic(result.topic);
  }

  return result;
}

export async function submitContact(lead: {
  name: string;
  phone: string;
  email: string;
  question: string;
  conversation: any[];
}) {
  const sent = await sendEscalationEmail({
    guestName: lead.name,
    phone: lead.phone,
    guestEmail: lead.email,
    unansweredQuestion: lead.question,
    conversation: lead.conversation,
  });

  if (!sent.ok) {
    return { success: false as const, error: sent.error };
  }

  store.addLead(lead);
  console.log('New inquiry received from:', lead.name);
  return { success: true as const };
}

export async function getHealth() {
  const db = await getDb();
  if (!db) {
    return { status: 'ok' as const, hasPdf: false };
  }

  const version = await getActiveKbVersion(db);
  if (version == null) {
    return { status: 'ok' as const, hasPdf: false };
  }

  const n = await countChunksForVersion(db, version);
  return { status: 'ok' as const, hasPdf: n > 0 };
}
