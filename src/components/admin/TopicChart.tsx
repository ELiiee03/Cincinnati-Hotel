'use client';

import React, { useRef, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { FileDown, Trash2 } from 'lucide-react';
import { deleteTopicStat } from '@/app/actions';
import { Button } from '@/components/ui/button';

type TopicChartProps = {
  data: Record<string, number>;
  onDataChange?: () => void | Promise<void>;
};

async function buildTopicStatsPdf(chartEl: HTMLElement | null, data: Record<string, number>) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentW = pageWidth - 2 * margin;

  doc.setFontSize(16);
  doc.text('Cincinnati Hotel — Questions by topic', margin, 18);
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);
  doc.text(`Generated ${new Date().toLocaleString()}`, margin, 26);
  doc.setTextColor(0, 0, 0);

  let cursorY = 36;

  if (chartEl) {
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Bar chart', margin, cursorY);
    doc.setFont('helvetica', 'normal');
    cursorY += 6;

    await new Promise((r) => setTimeout(r, 900));

    const canvas = await html2canvas(chartEl, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#1f1d18',
      logging: false,
      foreignObjectRendering: false,
    });
    const imgData = canvas.toDataURL('image/png');
    const imgProps = doc.getImageProperties(imgData);

    /** Fit chart across page width, cap height so first page stays readable */
    let imgWmm = contentW;
    let imgHmm = (imgProps.height / imgProps.width) * imgWmm;
    const maxChartMm = 95;
    if (imgHmm > maxChartMm) {
      imgHmm = maxChartMm;
      imgWmm = (imgProps.width / imgProps.height) * imgHmm;
    }

    if (cursorY + imgHmm > 270) {
      doc.addPage();
      cursorY = 20;
    }
    doc.addImage(imgData, 'PNG', margin, cursorY, imgWmm, imgHmm);
    cursorY += imgHmm + 10;
  }

  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);

  doc.setFontSize(11);
  if (cursorY > 235) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.text('Topic counts', margin, cursorY);
  cursorY += 8;
  doc.text('Topic', margin, cursorY);
  doc.text('Count', pageWidth - margin - 22, cursorY);
  cursorY += 6;
  doc.setFont('helvetica', 'normal');

  const tableMaxW = contentW - 38;

  for (const [name, value] of entries) {
    const lines = doc.splitTextToSize(name, tableMaxW);
    const rowH = Math.max(lines.length * 6, 8);

    if (cursorY + rowH > 285) {
      doc.addPage();
      cursorY = 20;
    }
    doc.text(lines, margin, cursorY);
    doc.text(String(value), pageWidth - margin, cursorY, { align: 'right' });
    cursorY += rowH + 3;
  }

  doc.save(`hotel-topics-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function TopicChart({ data, onDataChange }: TopicChartProps) {
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const chartCaptureRef = useRef<HTMLDivElement>(null);

  const chartData = Object.entries(data)
    .map(([name, value]) => ({
      name,
      value,
    }))
    .sort((a, b) => b.value - a.value);

  const handleDeleteTopic = async (topicKey: string) => {
    if (!confirm('Remove all recorded counts for this topic? This cannot be undone.')) {
      return;
    }
    setDeletingKey(topicKey);
    try {
      await deleteTopicStat(topicKey);
      await onDataChange?.();
    } finally {
      setDeletingKey(null);
    }
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      await buildTopicStatsPdf(chartCaptureRef.current, data);
    } finally {
      setExportingPdf(false);
    }
  };

  if (chartData.length === 0) {
    return (
      <div className="h-[400px] flex flex-col items-center justify-center text-center p-8 bg-muted/10 rounded-lg border border-dashed border-primary/20">
        <p className="font-decorative italic text-xl text-primary/40">
          No conversations yet — awaiting your first guests.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 px-1">
        <h3 className="font-headline text-2xl text-primary">Questions by Topic</h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="border-primary/40 text-primary hover:bg-primary/10"
          disabled={exportingPdf}
          onClick={() => void handleExportPdf()}
        >
          <FileDown className="w-4 h-4" />
          {exportingPdf ? 'Exporting…' : 'Export PDF'}
        </Button>
      </div>

      <div
        ref={chartCaptureRef}
        className="h-[400px] w-full bg-card/30 p-4 rounded-lg border border-border"
      >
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
              }}
              labelStyle={{ color: '#F5E6C8' }}
              itemStyle={{ color: '#F5E6C8' }}
            />
            <Bar
              dataKey="value"
              radius={[4, 4, 0, 0]}
              isAnimationActive={true}
              animationBegin={300}
              animationDuration={800}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill="#C9A84C" fillOpacity={0.8 + index * -0.1} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="rounded-lg border border-border bg-card/20 overflow-hidden">
        <div className="grid grid-cols-[1fr_auto_auto] gap-3 px-4 py-2 border-b border-border text-[10px] uppercase tracking-widest text-muted-foreground font-body">
          <span>Topic</span>
          <span className="text-right">Count</span>
          <span className="w-10 text-center"> </span>
        </div>
        <ul className="divide-y divide-border">
          {chartData.map((row) => (
            <li
              key={row.name}
              className="grid grid-cols-[1fr_auto_auto] gap-3 items-center px-4 py-3 text-sm font-body"
            >
              <span className="text-foreground break-words">{row.name}</span>
              <span className="text-right tabular-nums text-primary">{row.value}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="text-destructive hover:text-destructive hover:bg-destructive/10 shrink-0"
                disabled={deletingKey === row.name}
                aria-label={`Delete topic ${row.name}`}
                onClick={() => handleDeleteTopic(row.name)}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
