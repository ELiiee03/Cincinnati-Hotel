// This is a simple singleton to hold our in-memory state on the server.
// Note: In a real production Next.js app on a serverless environment (like Vercel),
// global variables are not reliable for long-term storage, but for this exercise,
// it meets the "in-memory only" requirement.

export type ContactLead = {
  id: string;
  name: string;
  phone: string;
  email: string;
  question: string;
  conversation: any[];
  timestamp: string;
};

class HotelStore {
  private static instance: HotelStore;
  
  public totalSessions: number = 0;
  public topicStats: Record<string, number> = {};
  public contactLeads: ContactLead[] = [];

  private constructor() {}

  public static getInstance(): HotelStore {
    if (!HotelStore.instance) {
      HotelStore.instance = new HotelStore();
    }
    return HotelStore.instance;
  }

  public incrementSessions() {
    this.totalSessions++;
  }

  public trackTopic(topic: string) {
    if (!this.topicStats[topic]) {
      this.topicStats[topic] = 0;
    }
    this.topicStats[topic]++;
  }

  public addLead(lead: Omit<ContactLead, 'id' | 'timestamp'>) {
    const newLead: ContactLead = {
      ...lead,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString()
    };
    this.contactLeads.push(newLead);
  }

  public removeLead(leadId: string) {
    this.contactLeads = this.contactLeads.filter((l) => l.id !== leadId);
  }

  public removeTopicStat(topicKey: string) {
    delete this.topicStats[topicKey];
  }
}

export const store = HotelStore.getInstance();
