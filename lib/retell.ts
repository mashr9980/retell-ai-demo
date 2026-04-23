import Retell, { verify as retellVerify } from 'retell-sdk';
import type { DispositionType } from './types';

// Lazy singleton — avoids throwing at build time when env vars aren't present
let _client: Retell | null = null;

export function getRetellClient(): Retell {
  if (!process.env.RETELL_API_KEY) {
    throw new Error('RETELL_API_KEY environment variable is not set');
  }
  if (!_client) {
    _client = new Retell({ apiKey: process.env.RETELL_API_KEY });
  }
  return _client;
}

const DISPOSITIONS: DispositionType[] = [
  'INTERESTED',
  'NOT_INTERESTED',
  'CALLBACK',
  'VOICEMAIL',
  'NO_ANSWER',
];

export function extractDisposition(transcript: string): DispositionType {
  const upper = transcript?.toUpperCase() ?? '';
  return DISPOSITIONS.find((d) => upper.includes(d)) ?? 'UNKNOWN';
}

export async function verifyWebhookSignature(
  rawBody: string,
  signature: string,
): Promise<boolean> {
  if (!process.env.RETELL_API_KEY) return false;
  try {
    return await retellVerify(rawBody, process.env.RETELL_API_KEY, signature);
  } catch {
    return false;
  }
}
