'use client';

import { useState, useEffect, useCallback } from 'react';

const STORAGE_KEY = 'cincinnati_hotel_session_id';

export function useSessionId() {
  const [sessionId, setSessionId] = useState<string | null>(null);

  useEffect(() => {
    let id = localStorage.getItem(STORAGE_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(STORAGE_KEY, id);
    }
    setSessionId(id);
  }, []);

  /** New browser session ID for the concierge — clears the prior chat identity (messages are client-only). */
  const startNewConversation = useCallback(() => {
    const id = crypto.randomUUID();
    localStorage.setItem(STORAGE_KEY, id);
    setSessionId(id);
  }, []);

  return { sessionId, startNewConversation };
}
