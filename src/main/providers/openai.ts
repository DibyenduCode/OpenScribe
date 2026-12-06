export async function transcribeOpenAI(
  audioBuffer: Buffer,
  apiKey: string,
  model = 'whisper-1',
  language = 'auto'
): Promise<string> {
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('OpenAI API Key is missing. Please configure it in OpenScribe settings.');
  }

  const formData = new FormData();
  const blob = new Blob([new Uint8Array(audioBuffer)], { type: 'audio/wav' });
  formData.append('file', blob, 'audio.wav');
  formData.append('model', model || 'whisper-1');
  formData.append('response_format', 'json');

  if (language && language !== 'auto') {
    formData.append('language', language);
  }

  const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey.trim()}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`OpenAI API Error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return data?.text?.trim() || '';
}
