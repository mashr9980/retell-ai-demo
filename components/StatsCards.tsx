'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { CallResult, DispositionType } from '@/lib/types';

interface StatsCardsProps {
  results: CallResult[];
}

function countBy(results: CallResult[], disposition: DispositionType) {
  return results.filter((r) => r.disposition === disposition).length;
}

function avgDuration(results: CallResult[]) {
  const connected = results.filter((r) => r.duration_sec > 0);
  if (!connected.length) return '—';
  const avg = connected.reduce((sum, r) => sum + r.duration_sec, 0) / connected.length;
  const m = Math.floor(avg / 60);
  const s = Math.round(avg % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function StatsCards({ results }: StatsCardsProps) {
  const total = results.length;
  const interested = countBy(results, 'INTERESTED');
  const callbacks = countBy(results, 'CALLBACK');
  const conversionRate = total > 0 ? Math.round((interested / total) * 100) : 0;

  const stats = [
    {
      title: 'Total Calls',
      value: total,
      sub: 'all time',
    },
    {
      title: 'Interested',
      value: interested,
      sub: `${conversionRate}% conversion`,
    },
    {
      title: 'Callbacks',
      value: callbacks,
      sub: 'follow-ups scheduled',
    },
    {
      title: 'Avg Duration',
      value: avgDuration(results),
      sub: 'connected calls only',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {stats.map((s) => (
        <Card key={s.title}>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {s.title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold tracking-tight">{s.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{s.sub}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
