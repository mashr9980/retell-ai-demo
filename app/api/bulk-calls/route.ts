import { NextRequest, NextResponse } from 'next/server';
import { getRetellClient } from '@/lib/retell';
import type { BulkCallPayload, ApiResponse } from '@/lib/types';

const MAX_LEADS = 50;
const DELAY_MS = 150; // small delay between API calls to avoid burst rate limits

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(req: NextRequest) {
  try {
    const body: BulkCallPayload = await req.json();
    const { leads } = body;

    if (!Array.isArray(leads) || leads.length === 0) {
      return NextResponse.json<ApiResponse>(
        { error: 'leads array is required and must not be empty' },
        { status: 400 },
      );
    }

    if (leads.length > MAX_LEADS) {
      return NextResponse.json<ApiResponse>(
        { error: `Maximum ${MAX_LEADS} leads per campaign batch` },
        { status: 400 },
      );
    }

    const agentId = process.env.RETELL_AGENT_ID;
    const fromNumber = process.env.RETELL_FROM_NUMBER;

    if (!agentId || !fromNumber) {
      return NextResponse.json<ApiResponse>(
        { error: 'RETELL_AGENT_ID and RETELL_FROM_NUMBER must be configured' },
        { status: 500 },
      );
    }

    const results: Array<{
      lead_name: string;
      phone: string;
      call_id?: string;
      status: 'registered' | 'error';
      error?: string;
    }> = [];

    for (const lead of leads) {
      try {
        const call = await getRetellClient().call.createPhoneCall({
          from_number: fromNumber,
          to_number: lead.phone,
          override_agent_id: agentId,
          metadata: {
            prospect_name: lead.name,
            company_name: lead.company,
            industry: lead.industry,
          },
          retell_llm_dynamic_variables: {
            prospect_name: lead.name,
            company_name: lead.company,
            industry: lead.industry || 'technology',
          },
        });

        results.push({
          lead_name: lead.name,
          phone: lead.phone,
          call_id: call.call_id,
          status: 'registered',
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        results.push({
          lead_name: lead.name,
          phone: lead.phone,
          status: 'error',
          error: message,
        });
      }

      await delay(DELAY_MS);
    }

    const registered = results.filter((r) => r.status === 'registered').length;
    const errors = results.filter((r) => r.status === 'error').length;

    return NextResponse.json<ApiResponse>({
      data: { total: leads.length, registered, errors, results },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[bulk-calls]', message);
    return NextResponse.json<ApiResponse>({ error: message }, { status: 500 });
  }
}
