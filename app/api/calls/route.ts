import { NextResponse } from 'next/server';
import { fetchCallResults } from '@/lib/sheets';
import type { ApiResponse } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const results = await fetchCallResults();
    return NextResponse.json<ApiResponse>({ data: results });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[calls]', message);
    return NextResponse.json<ApiResponse>({ error: message }, { status: 500 });
  }
}
