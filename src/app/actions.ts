'use server';

import { store } from '@/lib/store';
import { guestHotelInformationQuery } from '@/ai/flows/guest-hotel-information-query';

export async function getStats() {
  return {
    totalSessions: store.totalSessions,
    topicStats: store.topicStats,
    totalLeads: store.contactLeads.length,
    leads: store.contactLeads
  };
}

export async function uploadHotelInfo(text: string) {
  store.hotelPdfText = text;
  return { success: true };
}

export async function processChat(input: {
  message: string;
  sessionId: string;
  conversationHistory: any[];
}) {
  if (input.conversationHistory.length === 0) {
    store.incrementSessions();
  }

  const result = await guestHotelInformationQuery({
    ...input,
    hotelPdfText: store.hotelPdfText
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
  store.addLead(lead);
  // Email logic would go here in a real app with nodemailer
  console.log('New inquiry received from:', lead.name);
  return { success: true };
}

export async function getHealth() {
  return {
    status: 'ok',
    hasPdf: store.hotelPdfText !== null
  };
}
