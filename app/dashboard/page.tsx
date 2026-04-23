'use client';

import { useCallback, useEffect, useState } from 'react';
import { Separator } from '@/components/ui/separator';
import { StatsCards } from '@/components/StatsCards';
import { LeadUploader } from '@/components/LeadUploader';
import { CampaignControls } from '@/components/CampaignControls';
import { CallLogTable } from '@/components/CallLogTable';
import type { CallResult, Lead } from '@/lib/types';

const POLL_INTERVAL_MS = 30_000;

export default function DashboardPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [results, setResults] = useState<CallResult[]>([]);
  const [loadingResults, setLoadingResults] = useState(true);

  const fetchResults = useCallback(async () => {
    setLoadingResults(true);
    try {
      const res = await fetch('/api/calls');
      const json = await res.json();
      if (json.data) setResults(json.data);
    } catch {
      // silently ignore fetch errors — table shows stale data
    } finally {
      setLoadingResults(false);
    }
  }, []);

  // Initial load + polling
  useEffect(() => {
    fetchResults();
    const id = setInterval(fetchResults, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [fetchResults]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                Retell AI — Cold Call Campaign Manager
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                AI-powered outbound lead qualification
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
              </span>
              <span className="text-xs text-muted-foreground">Live</span>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        {/* Stats */}
        <StatsCards results={results} />

        <Separator />

        {/* Upload + Campaign in two columns */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <LeadUploader onLeadsReady={setLeads} />
          <CampaignControls leads={leads} onCampaignComplete={fetchResults} />
        </div>

        <Separator />

        {/* Call log */}
        <CallLogTable
          results={results}
          loading={loadingResults}
          onRefresh={fetchResults}
        />
      </main>
    </div>
  );
}
