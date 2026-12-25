import { EmotionId } from './emotionSpaces';

export interface KindLetter { id: string; text: string; emotion: EmotionId; timestamp: number; paper?: string; }
export type LetterReportReason = 'abuse' | 'defamation' | 'privacy' | 'sexual' | 'dangerous' | 'spam' | 'other';
export class LetterError extends Error {
  constructor(public code: string, public needsSupport = false, public urgent = false) { super(code); }
}

async function request(options: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 28000);
  try {
    const response = await fetch('/api/letters', { ...options, signal: controller.signal });
    if (response.status === 429) throw new LetterError('rate_limit');
    const data = await response.json();
    if (!response.ok) throw new LetterError(data.error || 'unavailable', data.needsSupport === true, data.urgent === true);
    return data;
  } finally { clearTimeout(timeout); }
}

export function receiveLetter(emotion: EmotionId): Promise<{ letter: KindLetter | null }> {
  return request({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'receive', emotion }) });
}

export function writeLetter(emotion: EmotionId, text: string, language: string, paper?: string): Promise<{ ok: true }> {
  return request({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'write', emotion, text, language, paper }) });
}

export function thankForLetter(id: string, emotion: EmotionId, text: string, language: string): Promise<{ ok: true }> {
  return request({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'thank', id, emotion, text, language }) });
}

export function reportLetter(id: string, emotion: EmotionId, reason: LetterReportReason): Promise<{ ok: true; forwarded: boolean }> {
  return request({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'report', id, emotion, reason }) });
}
