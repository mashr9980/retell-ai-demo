import { NextRequest, NextResponse } from 'next/server';
import { getRetellClient } from '@/lib/retell';
import type { StartCallPayload, ApiResponse } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body: StartCallPayload = await req.json();
    const { to_number, prospect_name, company_name, industry } = body;

    if (!to_number || !prospect_name || !company_name) {
      return NextResponse.json<ApiResponse>(
        { error: 'to_number, prospect_name, and company_name are required' },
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

    const call = await getRetellClient().call.createPhoneCall({
      from_number: fromNumber,
      to_number,
      override_agent_id: agentId,
      metadata: { prospect_name, company_name, industry },
      retell_llm_dynamic_variables: {
        prospect_name,
        company_name,
        industry: industry || 'technology',
      },
    });

    return NextResponse.json<ApiResponse>({
      data: {
        call_id: call.call_id,
        call_status: call.call_status,
        to_number,
        prospect_name,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[start-call]', message);
    return NextResponse.json<ApiResponse>({ error: message }, { status: 500 });
  }
}
