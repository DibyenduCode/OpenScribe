export async function transcribeSarvam(
  audioBuffer: Buffer,
  apiKey: string,
  model = 'saaras:v3',
  language = 'auto'
): Promise<string> {
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('Sarvam AI API Key is missing. Please configure it in OpenScribe settings.');
  }

  const langCodeMap: Record<string, string> = {
    bn: 'bn-IN',
    hi: 'hi-IN',
    en: 'en-IN',
    auto: 'unknown',
  };
  const langCode = langCodeMap[language] || 'unknown';

  const formData = new FormData();
  const blob = new Blob([new Uint8Array(audioBuffer)], { type: 'audio/wav' });
  formData.append('file', blob, 'recording.wav');
  formData.append('model', model || 'saaras:v3');
  formData.append('language_code', langCode);
  formData.append('with_diarization', 'false');

  const response = await fetch('https://api.sarvam.ai/speech-to-text', {
    method: 'POST',
    headers: {
      'api-subscription-key': apiKey.trim(),
    },
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Sarvam AI Error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return data?.transcript?.trim() || '';
}
