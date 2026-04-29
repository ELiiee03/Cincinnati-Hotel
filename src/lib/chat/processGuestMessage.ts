import { runHotelChat } from '@/lib/chat/hotelN8n';
import type { ChatHistoryTurn, ChatOutput } from '@/lib/chat/schemas';
import { incrementSessionsMongo, trackTopicMongo } from '@/lib/mongodb/analytics';
import { getDb } from '@/lib/mongodb/client';
import { store } from '@/lib/store';

export async function processGuestChatMessage(input: {
  message: string;
  sessionId: string;
  conversationHistory: ChatHistoryTurn[];
}): Promise<ChatOutput> {
  if (input.conversationHistory.length === 0) {
    store.incrementSessions();
    const db = await getDb();
    if (db) {
      try {
        await incrementSessionsMongo(db);
      } catch {
        /* rely on in-memory store */
      }
    }
  }

  const result = await runHotelChat({
    message: input.message,
    sessionId: input.sessionId,
    conversationHistory: input.conversationHistory,
  });

  if (!result.cannotAnswer && result.topic) {
    store.trackTopic(result.topic);
    const db = await getDb();
    if (db) {
      try {
        await trackTopicMongo(db, result.topic);
      } catch {
        /* rely on in-memory store */
      }
    }
  }

  return result;
}
