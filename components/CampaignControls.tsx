'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { CampaignStatus, Lead } from '@/lib/types';

interface CampaignControlsProps {
  leads: Lead[];
  onCampaignComplete: () => void;
}

const IDLE_STATUS: CampaignStatus = {
  status: 'idle',
  total: 0,
  fired: 0,
  current_lead: '',
  errors: [],
};

export function CampaignControls({ leads, onCampaignComplete }: CampaignControlsProps) {
  const [campaign, setCampaign] = useState<CampaignStatus>(IDLE_STATUS);
  const [isLoading, setIsLoading] = useState(false);

  const progress =
    campaign.total > 0 ? Math.round((campaign.fired / campaign.total) * 100) : 0;

  async function startCampaign() {
    if (!leads.length) return;
    setIsLoading(true);
    setCampaign({
      status: 'running',
      total: leads.length,
      fired: 0,
      current_lead: leads[0]?.name ?? '',
      errors: [],
    });

    try {
      const res = await fetch('/api/bulk-calls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leads }),
      });

      const json = await res.json();

      if (!res.ok || json.error) {
        setCampaign((prev) => ({
          ...prev,
          status: 'error',
          errors: [json.error ?? 'Unknown error'],
        }));
        return;
      }

      const { registered, errors: errorCount, results } = json.data;
      const errorMessages = results
        .filter((r: { status: string; error?: string; lead_name?: string }) => r.status === 'error')
        .map((r: { lead_name?: string; error?: string }) => `${r.lead_name}: ${r.error}`);

      setCampaign({
        status: 'completed',
        total: leads.length,
        fired: registered,
        current_lead: '',
        errors: errorMessages,
      });

      onCampaignComplete();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Network error';
      setCampaign((prev) => ({
        ...prev,
        status: 'error',
        errors: [message],
      }));
    } finally {
      setIsLoading(false);
    }
  }

  function reset() {
    setCampaign(IDLE_STATUS);
  }

  const statusColors: Record<CampaignStatus['status'], string> = {
    idle: 'secondary',
    running: 'default',
    completed: 'default',
    error: 'destructive',
  };

  const statusLabels: Record<CampaignStatus['status'], string> = {
    idle: 'Idle',
    running: 'Running',
    completed: 'Completed',
    error: 'Error',
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Campaign Controls</CardTitle>
          <Badge variant={statusColors[campaign.status] as 'secondary' | 'default' | 'destructive'}>
            {statusLabels[campaign.status]}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Lead count summary */}
        <div className="rounded-lg bg-muted/50 p-4 text-sm space-y-1">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Leads loaded</span>
            <span className="font-medium">{leads.length}</span>
          </div>
          {campaign.status !== 'idle' && (
            <>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Calls registered</span>
                <span className="font-medium">{campaign.fired}</span>
              </div>
              {campaign.errors.length > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Errors</span>
                  <span className="font-medium text-destructive">
                    {campaign.errors.length}
                  </span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Progress bar */}
        {campaign.status === 'running' && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Registering calls…</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} />
            {campaign.current_lead && (
              <p className="text-xs text-muted-foreground">
                Processing: {campaign.current_lead}
              </p>
            )}
          </div>
        )}

        {campaign.status === 'completed' && (
          <div className="rounded-lg border border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950/30 p-3 text-sm text-green-800 dark:text-green-300">
            {campaign.fired} call{campaign.fired !== 1 ? 's' : ''} registered.
            Results will appear in the log as calls complete.
          </div>
        )}

        {campaign.errors.length > 0 && (
          <Alert variant="destructive">
            <AlertDescription className="space-y-1">
              {campaign.errors.slice(0, 3).map((e, i) => (
                <p key={i} className="text-xs">{e}</p>
              ))}
              {campaign.errors.length > 3 && (
                <p className="text-xs">…and {campaign.errors.length - 3} more</p>
              )}
            </AlertDescription>
          </Alert>
        )}

        {/* Action buttons */}
        <div className="flex gap-2">
          {campaign.status === 'idle' || campaign.status === 'error' ? (
            <Button
              onClick={startCampaign}
              disabled={!leads.length || isLoading}
              className="flex-1"
            >
              {isLoading ? 'Starting…' : `Start Campaign (${leads.length} leads)`}
            </Button>
          ) : campaign.status === 'completed' ? (
            <Button onClick={reset} variant="outline" className="flex-1">
              Reset for New Campaign
            </Button>
          ) : (
            <Button disabled className="flex-1">
              Registering calls…
            </Button>
          )}
        </div>

        {!leads.length && (
          <p className="text-xs text-muted-foreground text-center">
            Upload a CSV file to enable campaign start
          </p>
        )}
      </CardContent>
    </Card>
  );
}
