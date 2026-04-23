export type DispositionType =
  | 'INTERESTED'
  | 'NOT_INTERESTED'
  | 'CALLBACK'
  | 'VOICEMAIL'
  | 'NO_ANSWER'
  | 'UNKNOWN';

export interface Lead {
  name: string;
  phone: string;
  company: string;
  industry: string;
  email?: string;
}

export interface CallResult {
  call_id: string;
  timestamp: string;
  prospect_name: string;
  company: string;
  phone: string;
  disposition: DispositionType;
  duration_sec: number;
  recording_url: string;
  summary: string;
}

export interface CampaignStatus {
  status: 'idle' | 'running' | 'completed' | 'error';
  total: number;
  fired: number;
  current_lead: string;
  errors: string[];
}

export interface StartCallPayload {
  to_number: string;
  prospect_name: string;
  company_name: string;
  industry: string;
}

export interface BulkCallPayload {
  leads: Lead[];
}

export interface ApiResponse<T = unknown> {
  data?: T;
  error?: string;
}
