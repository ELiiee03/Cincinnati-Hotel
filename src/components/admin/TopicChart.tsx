'use client';

import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

type TopicChartProps = {
  data: Record<string, number>;
};

export function TopicChart({ data }: TopicChartProps) {
  const chartData = Object.entries(data).map(([name, value]) => ({
    name,
    value,
  })).sort((a, b) => b.value - a.value);

  if (chartData.length === 0) {
    return (
      <div className="h-[400px] flex flex-col items-center justify-center text-center p-8 bg-muted/10 rounded-lg border border-dashed border-primary/20">
        <p className="font-decorative italic text-xl text-primary/40">No conversations yet — awaiting your first guests.</p>
      </div>
    );
  }

  return (
    <div className="h-[400px] w-full bg-card/30 p-4 rounded-lg border border-border">
      <h3 className="font-headline text-2xl text-primary mb-8 px-4">Questions by Topic</h3>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#333" />
          <XAxis 
            dataKey="name" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: '#F5E6C8', fontSize: 12, fontFamily: 'DM Sans' }} 
            dy={10}
          />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            tick={{ fill: '#F5E6C8', fontSize: 12, fontFamily: 'DM Sans' }} 
          />
          <Tooltip 
            cursor={{ fill: 'rgba(201, 168, 76, 0.05)' }}
            contentStyle={{ 
              backgroundColor: '#1A1714', 
              border: '1px solid #C9A84C', 
              borderRadius: '8px',
              fontFamily: 'DM Sans',
              color: '#F5E6C8'
            }}
          />
          <Bar 
            dataKey="value" 
            radius={[4, 4, 0, 0]} 
            isAnimationActive={true}
            animationBegin={300}
            animationDuration={800}
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill="#C9A84C" fillOpacity={0.8 + (index * -0.1)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
