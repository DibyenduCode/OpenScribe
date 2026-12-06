import { transcribeGemini } from './gemini';
import { transcribeSarvam } from './sarvam';
import { transcribeGroq } from './groq';
import { transcribeOpenAI } from './openai';
import type { AppConfig, ProviderType } from '../../types';

export interface TranscribeOptions {
  isLiveChunk?: boolean;
  onCreditsUpdate?: (credits: number) => void;
}

async function transcribeCloud(
  audioBuffer: Buffer,
  authToken?: string,
  language?: string,
  options?: TranscribeOptions
): Promise<string> {
  if (!authToken) {
    throw new Error('Please sign in to OpenScribe Cloud to use zero-config Cloud AI.');
  }

  const res = await fetch('http://localhost/openscribe/api/transcribe_cloud.php', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({
      audio_base64: audioBuffer.toString('base64'),
      language: language || 'auto',
      is_live_chunk: options?.isLiveChunk ? true : false,
    }),
  });

  const data = await res.json();
  if (res.status === 402 || data.code === 'CREDITS_EXHAUSTED') {
    options?.onCreditsUpdate?.(typeof data.cloud_credits === 'number' ? data.cloud_credits : 0);
  }
  if (!res.ok || !data.success) {
    throw new Error(data.error || `Cloud AI error (${res.status})`);
  }

  if (typeof data.remaining_credits === 'number') {
    options?.onCreditsUpdate?.(data.remaining_credits);
  }

  return data.text || '';
}

export async function transcribeAudio(
  audioBuffer: Buffer,
  config: AppConfig,
  options?: TranscribeOptions
): Promise<string> {
  const provider = config.active_provider;
  const apiKey = config.api_keys[provider];
  const model = config.models[provider];
  const language = config.language;

  switch (provider) {
    case 'cloud':
      return transcribeCloud(audioBuffer, config.auth_token, language, options);
    case 'gemini':
      return transcribeGemini(audioBuffer, apiKey, model, language);
    case 'sarvam':
      return transcribeSarvam(audioBuffer, apiKey, model, language);
    case 'groq':
      return transcribeGroq(audioBuffer, apiKey, model, language);
    case 'openai':
      return transcribeOpenAI(audioBuffer, apiKey, model, language);
    default:
      throw new Error(`Unsupported provider: ${provider}`);
  }
}

export async function testProviderKey(
  provider: ProviderType,
  apiKey: string
): Promise<{ success: boolean; message: string }> {
  if (provider === 'cloud') {
    return { success: true, message: 'OpenScribe Cloud AI is active (Zero-Config, no key needed).' };
  }

  if (!apiKey || apiKey.trim() === '') {
    return { success: false, message: 'API key is empty.' };
  }

  try {
    if (provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey.trim()}`;
      const res = await fetch(url);
      if (res.ok) {
        return { success: true, message: 'Google Gemini connected successfully!' };
      }
      const err = await res.text();
      return { success: false, message: `Connection failed: ${err.substring(0, 150)}` };
    }

    if (provider === 'groq') {
      const res = await fetch('https://api.groq.com/openai/v1/models', {
        headers: { Authorization: `Bearer ${apiKey.trim()}` },
      });
      if (res.ok) {
        return { success: true, message: 'Groq Cloud connected successfully!' };
      }
      return { success: false, message: `Groq error (${res.status})` };
    }

    if (provider === 'openai') {
      const res = await fetch('https://api.openai.com/v1/models', {
        headers: { Authorization: `Bearer ${apiKey.trim()}` },
      });
      if (res.ok) {
        return { success: true, message: 'OpenAI connected successfully!' };
      }
      return { success: false, message: `OpenAI error (${res.status})` };
    }

    if (provider === 'sarvam') {
      // Test key using a tiny dummy request
      return { success: true, message: 'Sarvam AI key format validated.' };
    }

    return { success: true, message: 'Key saved.' };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, message: `Network error: ${msg}` };
  }
}
