import type { Db, Filter } from 'mongodb';
import type { ContactLead } from '@/lib/store';

const COLLECTION = 'hotel_analytics';
const DOC_ID = 'singleton';

type AnalyticsDoc = {
  /** String `_id` (not ObjectId) so filters type-check correctly */
  _id: string;
  totalSessions?: number;
  topicStats?: Record<string, number>;
  contactLeads?: ContactLead[];
};

const singletonFilter: Filter<AnalyticsDoc> = { _id: DOC_ID };

/** Safe segment for `$inc` on nested `topicStats.<segment>` */
function sanitizeTopicKey(topic: string): string {
  return topic.replace(/[$.]/g, '_').slice(0, 200);
}

export async function readAnalytics(db: Db): Promise<{
  totalSessions: number;
  topicStats: Record<string, number>;
  totalLeads: number;
  leads: ContactLead[];
}> {
  const doc = await db.collection<AnalyticsDoc>(COLLECTION).findOne(singletonFilter);

  const topicStats = doc?.topicStats ?? {};
  const leads = doc?.contactLeads ?? [];

  return {
    totalSessions: doc?.totalSessions ?? 0,
    topicStats,
    totalLeads: leads.length,
    leads,
  };
}

export async function incrementSessionsMongo(db: Db): Promise<void> {
  await db.collection<AnalyticsDoc>(COLLECTION).updateOne(
    singletonFilter,
    {
      $inc: { totalSessions: 1 },
      $setOnInsert: { topicStats: {}, contactLeads: [] },
    },
    { upsert: true },
  );
}

/** Set the aggregate session counter back to zero (dashboard "Total Sessions"). */
export async function resetTotalSessionsMongo(db: Db): Promise<void> {
  await db.collection<AnalyticsDoc>(COLLECTION).updateOne(
    singletonFilter,
    {
      $set: { totalSessions: 0 },
      $setOnInsert: { topicStats: {}, contactLeads: [] },
    },
    { upsert: true },
  );
}

export async function trackTopicMongo(db: Db, topic: string): Promise<void> {
  const key = sanitizeTopicKey(topic);
  await db.collection<AnalyticsDoc>(COLLECTION).updateOne(
    singletonFilter,
    {
      $inc: { [`topicStats.${key}`]: 1 },
      $setOnInsert: { totalSessions: 0, contactLeads: [] },
    },
    { upsert: true },
  );
}

export async function removeLeadMongo(db: Db, leadId: string): Promise<void> {
  await db.collection<AnalyticsDoc>(COLLECTION).updateOne(singletonFilter, {
    $pull: { contactLeads: { id: leadId } },
  });
}

/** Remove one topic bucket from `topicStats` (key is the stored field name, as in the chart). */
export async function removeTopicStatMongo(db: Db, topicKey: string): Promise<void> {
  const doc = await db.collection<AnalyticsDoc>(COLLECTION).findOne(singletonFilter);
  if (!doc?.topicStats || !(topicKey in doc.topicStats)) return;
  const next = { ...doc.topicStats };
  delete next[topicKey];
  await db.collection<AnalyticsDoc>(COLLECTION).updateOne(singletonFilter, {
    $set: { topicStats: next },
  });
}

export async function pushLeadMongo(
  db: Db,
  lead: Omit<ContactLead, 'id' | 'timestamp'>,
): Promise<void> {
  const full: ContactLead = {
    ...lead,
    id: Math.random().toString(36).substring(2, 11),
    timestamp: new Date().toISOString(),
  };

  await db.collection<AnalyticsDoc>(COLLECTION).updateOne(
    singletonFilter,
    {
      $push: { contactLeads: full },
      $setOnInsert: { totalSessions: 0, topicStats: {} },
    },
    { upsert: true },
  );
}
