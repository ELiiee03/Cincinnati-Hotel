'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, FileUp, MessageSquareMore, LogOut, Users, Tag, MailOpen, Clock, Trash2, Loader2 } from 'lucide-react';
import { StatsCard } from '@/components/admin/StatsCard';
import { TopicChart } from '@/components/admin/TopicChart';
import { UploadZone } from '@/components/admin/UploadZone';
import { deleteLead, getStats } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

type Tab = 'dashboard' | 'upload' | 'inquiries';

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [stats, setStats] = useState<any>(null);
  const [statsLoaded, setStatsLoaded] = useState(false);
  const [deletingLeadId, setDeletingLeadId] = useState<string | null>(null);
  const fetchStats = async () => {
    try {
      const data = await getStats();
      setStats(data);
    } finally {
      setStatsLoaded(true);
    }
  };

  const handleDeleteLead = async (leadId: string) => {
    if (!confirm('Remove this inquiry from the list? This cannot be undone.')) {
      return;
    }
    setDeletingLeadId(leadId);
    try {
      await deleteLead(leadId);
      await fetchStats();
    } finally {
      setDeletingLeadId(null);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'upload', label: 'Upload PDF', icon: FileUp },
    { id: 'inquiries', label: 'Inquiries', icon: MessageSquareMore },
  ];

  return (
    <main className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Sidebar - Desktop */}
      <nav className="hidden md:flex w-64 bg-card border-r border-border flex-col p-6 sticky top-0 h-screen">
        <div className="absolute top-0 left-0 w-full h-1 bg-primary" />
        
        <div className="flex items-center space-x-3 mb-12">
          <div className="w-10 h-10 border border-primary/40 flex items-center justify-center rounded">
            <span className="font-headline text-primary text-xl">CH</span>
          </div>
          <span className="font-headline text-primary tracking-widest text-sm uppercase">Concierge Admin</span>
        </div>

        <div className="flex-1 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as Tab)}
              className={cn(
                "w-full flex items-center space-x-3 px-4 py-3 rounded-md transition-all relative group",
                activeTab === item.id 
                  ? "bg-primary/10 text-primary border-l-2 border-primary" 
                  : "text-muted-foreground hover:text-primary hover:bg-primary/5"
              )}
            >
              <item.icon className="w-5 h-5" />
              <span className="font-body text-sm font-medium tracking-wide">{item.label}</span>
              {activeTab === item.id && (
                <div className="absolute right-3 w-1.5 h-1.5 bg-primary rounded-full shadow-[0_0_8px_hsl(var(--primary))]" />
              )}
            </button>
          ))}
        </div>

        <Link href="/" className="mt-auto flex items-center space-x-3 px-4 py-3 text-muted-foreground hover:text-primary transition-colors">
          <LogOut className="w-5 h-5" />
          <span className="font-body text-sm">Return to Hotel</span>
        </Link>
      </nav>

      {/* Main Content */}
      <div className="flex-1 p-6 md:p-12 overflow-y-auto">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              {!statsLoaded ? (
                <div
                  className="flex flex-col items-center justify-center gap-4 py-24 rounded-lg border border-border bg-card/30"
                  role="status"
                  aria-live="polite"
                  aria-label="Loading dashboard data"
                >
                  <Loader2 className="h-10 w-10 animate-spin text-primary" aria-hidden />
                  <p className="text-sm text-muted-foreground font-body">Loading dashboard…</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-2">
                      <StatsCard label="Total Sessions" value={stats?.totalSessions || 0} icon={<Users className="w-6 h-6" />} />
                    </div>
                    <StatsCard label="Topics Tracked" value={Object.keys(stats?.topicStats || {}).length} icon={<Tag className="w-6 h-6" />} />
                    <StatsCard label="Guest Inquiries" value={stats?.totalLeads || 0} icon={<MailOpen className="w-6 h-6" />} />
                  </div>

                  <TopicChart data={stats?.topicStats || {}} onDataChange={fetchStats} />
                </>
              )}
            </motion.div>
          )}

          {activeTab === 'upload' && (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <UploadZone />
            </motion.div>
          )}

          {activeTab === 'inquiries' && (
            <motion.div
              key="inquiries"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-3xl font-headline text-primary mb-2">Guest Inquiries</h2>
                <p className="text-muted-foreground font-body">Review inquiries where Cleo was unable to provide an immediate answer.</p>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {!statsLoaded ? (
                  <div
                    className="flex flex-col items-center justify-center gap-4 py-24 rounded-lg border border-border bg-card/30"
                    role="status"
                    aria-live="polite"
                    aria-label="Loading inquiries"
                  >
                    <Loader2 className="h-10 w-10 animate-spin text-primary" aria-hidden />
                    <p className="text-sm text-muted-foreground font-body">Loading inquiries…</p>
                  </div>
                ) : stats?.leads && stats.leads.length > 0 ? (
                  stats.leads.map((lead: any) => (
                    <div key={lead.id} className="bg-card border border-border p-6 rounded-lg space-y-4 hover:border-primary/30 transition-colors">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <h3 className="font-headline text-xl text-primary">{lead.name}</h3>
                          <p className="text-sm text-muted-foreground font-body">{lead.email} • {lead.phone}</p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <div className="flex items-center text-[10px] uppercase tracking-widest text-muted-foreground">
                            <Clock className="w-3 h-3 mr-1" />
                            {format(new Date(lead.timestamp), 'MMM dd, yyyy • HH:mm')}
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="border-destructive/40 text-destructive hover:bg-destructive/10"
                            disabled={deletingLeadId === lead.id}
                            aria-label={`Delete inquiry from ${lead.name}`}
                            onClick={() => handleDeleteLead(lead.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                            Delete
                          </Button>
                        </div>
                      </div>
                      
                      <div className="bg-background/50 p-4 rounded border border-border italic text-sm text-foreground">
                        "{lead.question}"
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center p-20 bg-muted/5 rounded-lg border border-dashed border-border">
                    <p className="text-muted-foreground font-decorative italic text-xl">No guest inquiries yet.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Bar - Mobile */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full bg-card border-t border-border flex items-center justify-around p-3 z-50">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id as Tab)}
            className={cn(
              "flex flex-col items-center space-y-1 p-2",
              activeTab === item.id ? "text-primary" : "text-muted-foreground"
            )}
          >
            <item.icon className="w-5 h-5" />
            <span className="text-[10px] font-body uppercase tracking-widest">{item.label.split(' ')[0]}</span>
          </button>
        ))}
      </nav>
    </main>
  );
}
