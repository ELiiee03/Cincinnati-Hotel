'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

type ChatMessageProps = {
  role: 'user' | 'model';
  content: string;
  timestamp: string;
};

export function ChatMessage({ role, content, timestamp }: ChatMessageProps) {
  const isCleo = role === 'model';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        "flex flex-col mb-6",
        isCleo ? "items-start" : "items-end"
      )}
    >
      <div
        className={cn(
          "max-w-[85%] md:max-w-[70%] px-5 py-4 shadow-xl relative",
          isCleo 
            ? "bg-card border border-secondary/20 text-foreground rounded-[16px_16px_16px_4px]" 
            : "bg-primary text-primary-foreground rounded-[16px_16px_4px_16px]"
        )}
      >
        <p className="font-body text-sm leading-relaxed whitespace-pre-wrap">{content}</p>
        
        {/* Subtle decorative corner for Cleo */}
        {isCleo && (
          <div className="absolute top-0 left-0 w-4 h-4 border-t border-l border-primary/30 rounded-tl-[16px]" />
        )}
      </div>
      <span className="text-[10px] uppercase tracking-widest text-muted-foreground mt-1 mx-2">
        {timestamp}
      </span>
    </motion.div>
  );
}
