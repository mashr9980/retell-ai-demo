'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { CallResult, DispositionType } from '@/lib/types';

interface CallLogTableProps {
  results: CallResult[];
  loading: boolean;
  onRefresh: () => void;
}

const dispositionConfig: Record<
  DispositionType,
  { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }
> = {
  INTERESTED: { label: 'Interested', variant: 'default' },
  CALLBACK: { label: 'Callback', variant: 'secondary' },
  NOT_INTERESTED: { label: 'Not Interested', variant: 'destructive' },
  VOICEMAIL: { label: 'Voicemail', variant: 'outline' },
  NO_ANSWER: { label: 'No Answer', variant: 'outline' },
  UNKNOWN: { label: 'Unknown', variant: 'outline' },
};

function formatDuration(seconds: number): string {
  if (!seconds) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatTimestamp(iso: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function CallLogTable({ results, loading, onRefresh }: CallLogTableProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Call Log</h2>
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={loading}
        >
          {loading ? 'Refreshing…' : 'Refresh'}
        </Button>
      </div>

      <div className="rounded-lg border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Time</TableHead>
              <TableHead>Prospect</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Disposition</TableHead>
              <TableHead>Duration</TableHead>
              <TableHead>Summary</TableHead>
              <TableHead>Recording</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {results.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="h-32 text-center text-muted-foreground"
                >
                  {loading
                    ? 'Loading call results…'
                    : 'No calls yet. Start a campaign to see results here.'}
                </TableCell>
              </TableRow>
            ) : (
              results.map((r) => {
                const config = dispositionConfig[r.disposition] ?? dispositionConfig.UNKNOWN;
                return (
                  <TableRow key={r.call_id}>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatTimestamp(r.timestamp)}
                    </TableCell>
                    <TableCell className="font-medium">{r.prospect_name || '—'}</TableCell>
                    <TableCell>{r.company || '—'}</TableCell>
                    <TableCell className="font-mono text-xs">{r.phone}</TableCell>
                    <TableCell>
                      <Badge variant={config.variant}>{config.label}</Badge>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatDuration(r.duration_sec)}
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <p
                        className="truncate text-xs text-muted-foreground"
                        title={r.summary}
                      >
                        {r.summary || '—'}
                      </p>
                    </TableCell>
                    <TableCell>
                      {r.recording_url ? (
                        <a
                          href={r.recording_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary underline underline-offset-2 hover:no-underline"
                        >
                          Listen
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {results.length > 0 && (
        <p className="text-xs text-muted-foreground text-right">
          {results.length} call{results.length !== 1 ? 's' : ''} total · auto-refreshes every 30s
        </p>
      )}
    </div>
  );
}
