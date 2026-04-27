'use client';

import React, { useEffect } from 'react';
import { motion, useMotionValue, useTransform, animate } from 'framer-motion';
import { Card } from '@/components/ui/card';

type StatsCardProps = {
  label: string;
  value: number;
  icon: React.ReactNode;
};

export function StatsCard({ label, value, icon }: StatsCardProps) {
  const count = useMotionValue(0);
  const rounded = useTransform(count, (latest) => Math.round(latest));

  useEffect(() => {
    const controls = animate(count, value, { duration: 2, ease: "easeOut" });
    return controls.stop;
  }, [value, count]);

  return (
    <Card className="bg-card border border-border overflow-hidden relative group">
      <div className="absolute top-0 left-0 w-full h-1 bg-primary" />
      
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-[0.2em] text-primary/60 font-medium">{label}</span>
          <div className="text-primary/40 group-hover:text-primary/80 transition-colors">
            {icon}
          </div>
        </div>
        
        <div className="flex items-baseline space-x-2">
          <motion.span className="text-4xl md:text-5xl font-headline text-foreground">
            {rounded}
          </motion.span>
        </div>
      </div>
      
      {/* Decorative corner accent */}
      <div className="absolute bottom-1 right-1 w-2 h-2 border-b border-r border-primary/20" />
    </Card>
  );
}
