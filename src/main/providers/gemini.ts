export async function transcribeGemini(
  audioBuffer: Buffer,
  apiKey: string,
  model = 'gemini-2.5-flash',
  language = 'auto'
): Promise<string> {
  if (!apiKey || apiKey.trim() === '') {
    throw new Error('Google Gemini API Key is missing. Please configure it in OpenScribe settings.');
  }

  const base64Audio = audioBuffer.toString('base64');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey.trim()}`;

  const langConstraint = language === 'bn' 
    ? 'Strictly transcribe in Bengali (বাংলা script).' 
    : language === 'hi' 
    ? 'Strictly transcribe in Hindi (Devanagari script).' 
    : language === 'en' 
    ? 'Strictly transcribe in English Latin script. Never translate to any other language.'
    : 'Auto-detect the spoken language. If English, keep Latin script. If Bengali, keep Bengali script. If Hindi, keep Devanagari script.';

  const payload = {
    system_instruction: {
      parts: [
        {
          text: `You are an intelligent, high-accuracy speech-to-text transcriber with smart auto-formatting (Wispr Pro style).
CRITICAL RULES:
1. STRICT ACCURACY: Transcribe what was spoken accurately.
2. NO TRANSLATION: Maintain the exact language spoken. NEVER translate English to Bengali or Hindi. If English words are spoken, transcribe in English Latin script.
3. CODE-SWITCHING: If English terms are mixed with Bengali or Hindi (e.g. 'এই file টা open করো' or 'browser restart karo'), preserve English technical words in Latin script and Indic words in Indic script.
4. ${langConstraint}
5. SMART LIST & POINT-BY-POINT AUTO-FORMATTING (Wispr Pro Style):
   - When the speaker dictates items, lists, bullet points, numbered points, steps, or structured thoughts:
     * If the user is listing items (e.g. 'আম, জাম, কাঁঠাল', grocery items, tasks, key takeaways): format each item as a clean bullet point on its own line:
       - Item 1
       - Item 2
       - Item 3
     * If sequential points or numbered steps are spoken (e.g. '১ নম্বর...', '২ নম্বর...', 'point 1...', 'point 2...', 'firstly...', 'secondly...'): format as a numbered list on separate lines:
       1. First point
       2. Second point
       (or ১. ... \n ২. ... in Bengali)
     * When the speaker's tone is listing or pointing out key items, structure each point on a new line (\\n) with proper punctuation.
   - For regular narrative or conversational speech, format in standard sentences and paragraphs with proper punctuation.
6. DIRECT CLEAN OUTPUT: Return ONLY the transcribed text. Do NOT add conversational filler (do NOT say 'Here is your text:', 'Sure', or meta commentary).`
        }
      ]
    },
    contents: [
      {
        role: 'user',
        parts: [
          { text: 'Transcribe this audio with intelligent list and point formatting:' },
          {
            inline_data: {
              mime_type: 'audio/wav',
              data: base64Audio
            }
          }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.0,
      maxOutputTokens: 2048
    }
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API Error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
  return text;
}
