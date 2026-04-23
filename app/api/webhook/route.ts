import { NextRequest, NextResponse } from 'next/server';
import { extractDisposition, verifyWebhookSignature } from '@/lib/retell';
import { appendCallResult, ensureHeaders } from '@/lib/sheets';
import type { CallResult } from '@/lib/types';

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get('x-retell-signature') ?? '';

  // Verify webhook authenticity — skip in local dev if no signature
  if (signature) {
    const isValid = await verifyWebhookSignature(rawBody, signature);
    if (!isValid) {
      console.error('[webhook] Invalid signature');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const event = payload.event as string;

  // Only process call_ended events
  if (event !== 'call_ended') {
    return NextResponse.json({ ok: true, skipped: event });
  }

  const call = payload.call as Record<string, unknown>;

  const transcript =
    typeof call.transcript === 'string' ? call.transcript : '';
  const disposition = extractDisposition(transcript);

  const metadata = (call.metadata ?? {}) as Record<string, string>;
  const analysis = (call.call_analysis ?? {}) as Record<string, string>;

  const result: CallResult = {
    call_id: String(call.call_id ?? ''),
    timestamp: new Date(Number(call.start_timestamp ?? Date.now())).toISOString(),
    prospect_name: metadata.prospect_name ?? '',
    company: metadata.company_name ?? '',
    phone: String(call.to_number ?? ''),
    disposition,
    duration_sec: Math.round(Number(call.duration_ms ?? 0) / 1000),
    recording_url: String(call.recording_url ?? ''),
    summary: analysis.summary ?? '',
  };

  try {
    await ensureHeaders();
    await appendCallResult(result);
    console.log(`[webhook] Logged call ${result.call_id} — ${disposition}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[webhook] Sheets error:', message);
    // Return 200 to prevent Retell from retrying — log the error internally
  }

  return NextResponse.json({ ok: true });
}
