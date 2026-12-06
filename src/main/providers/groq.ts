export async function transcribeGroq(
  audioBuffer: Buffer,
  apiKey: string,
  model = 'whisper-large-v3-turbo',
  language = 'auto'
): Promise<string> {
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('Groq API Key is missing. Please configure it in OpenScribe settings.');
  }

  const formData = new FormData();
  const blob = new Blob([new Uint8Array(audioBuffer)], { type: 'audio/wav' });
  formData.append('file', blob, 'audio.wav');
  formData.append('model', model || 'whisper-large-v3-turbo');
  formData.append('response_format', 'json');
  formData.append('temperature', '0.0');

  if (language && language !== 'auto') {
    formData.append('language', language);
    if (language === 'bn') {
      formData.append('prompt', 'বাংলা ভাষায় সঠিক বানানে লিখুন।');
    } else if (language === 'hi') {
      formData.append('prompt', 'हिन्दी में सही वर्तनी के साथ लिखें।');
    }
  }

  const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey.trim()}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Groq API Error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return data?.text?.trim() || '';
}
