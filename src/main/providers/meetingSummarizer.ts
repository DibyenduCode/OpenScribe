import type { AppConfig, MeetingNote, TranscriptSegment, MeetingSection } from '../../types';

export function extractJsonFromText(rawText: string): any {
  let cleaned = rawText.trim();
  // Strip ```json ... ``` markdown code block
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.substring(firstBrace, lastBrace + 1);
  }

  // Attempt 1: Direct JSON.parse
  try {
    return JSON.parse(cleaned);
  } catch (_) {}

  // Attempt 2: Fix missing object closing brace before comma-brace `] , {` and trailing commas
  let fixed = cleaned.replace(/\]\s*,\s*\{/g, ']}, {');
  fixed = fixed.replace(/,\s*([\]}])/g, '$1');
  try {
    return JSON.parse(fixed);
  } catch (_) {}

  // Attempt 3: Resilient field-level extraction
  let title = 'Meeting Notes';
  let readTimeMinutes = 1;
  let speakersCount = 2;
  let executiveSummary = '';
  let sections: MeetingSection[] = [];
  let transcriptSegments: TranscriptSegment[] = [];
  let rawTranscript = '';
  let keyDecisions: string[] = [];
  let actionItems: string[] = [];
  let highlights: string[] = [];

  const tMatch = cleaned.match(/"title"\s*:\s*"((?:[^"\\]|\\.)*)"/);
  if (tMatch) title = tMatch[1].replace(/\\"/g, '"');

  const esMatch = cleaned.match(/"executiveSummary"\s*:\s*"((?:[^"\\]|\\.)*)"/);
  if (esMatch) executiveSummary = esMatch[1].replace(/\\"/g, '"').replace(/\\n/g, '\n');

  const rtMatch = cleaned.match(/"readTimeMinutes"\s*:\s*(\d+)/);
  if (rtMatch) readTimeMinutes = parseInt(rtMatch[1], 10);

  const scMatch = cleaned.match(/"speakersCount"\s*:\s*(\d+)/);
  if (scMatch) speakersCount = parseInt(scMatch[1], 10);

  const rawMatch = cleaned.match(/"rawTranscript"\s*:\s*"((?:[^"\\]|\\.)*)"/);
  if (rawMatch) rawTranscript = rawMatch[1].replace(/\\"/g, '"').replace(/\\n/g, '\n');

  // Extract transcript segments
  const segRegex = /\{\s*"speaker"\s*:\s*"([^"]+)"\s*,\s*"text"\s*:\s*"((?:[^"\\]|\\.)*)"\s*,\s*"timeOffset"\s*:\s*"([^"]*)"\s*\}/g;
  let match;
  while ((match = segRegex.exec(cleaned)) !== null) {
    transcriptSegments.push({
      speaker: match[1],
      text: match[2].replace(/\\"/g, '"').replace(/\\n/g, '\n'),
      timeOffset: match[3],
    });
  }

  // Extract sections
  const secRegex = /"heading"\s*:\s*"([^"]+)"\s*,\s*"points"\s*:\s*\[([\s\S]*?)\]/g;
  let sMatch;
  while ((sMatch = secRegex.exec(cleaned)) !== null) {
    const heading = sMatch[1];
    const pointsBlock = sMatch[2];
    const pts: string[] = [];
    const ptRegex = /"((?:[^"\\]|\\.)*)"/g;
    let pMatch;
    while ((pMatch = ptRegex.exec(pointsBlock)) !== null) {
      pts.push(pMatch[1].replace(/\\"/g, '"').replace(/\\n/g, '\n'));
    }
    sections.push({ heading, points: pts });
  }

  return {
    title,
    readTimeMinutes,
    speakersCount: transcriptSegments.length > 0 ? new Set(transcriptSegments.map((s) => s.speaker)).size : speakersCount,
    executiveSummary,
    sections,
    transcriptSegments,
    rawTranscript: rawTranscript || transcriptSegments.map((s) => `${s.speaker}: ${s.text}`).join('\n\n'),
    keyDecisions,
    actionItems,
    highlights,
  };
}

export async function summarizeMeetingAudio(
  audioBuffer: Buffer,
  config: AppConfig,
  durationMs: number,
  existingSegments?: TranscriptSegment[],
  onCreditsUpdate?: (credits: number) => void
): Promise<Omit<MeetingNote, 'id' | 'timestamp'>> {
  const provider = config.active_provider;
  const localGeminiKey = (provider === 'gemini' ? config.api_keys.gemini : '') || config.api_keys.gemini || '';
  const useCloud = provider === 'cloud' || (!localGeminiKey.trim() && !!config.auth_token);
  const model = config.models.gemini || 'gemini-2.5-flash';

  if (!useCloud && !localGeminiKey.trim()) {
    throw new Error('API Key missing. Please configure Google Gemini or sign in to OpenScribe Cloud to generate meeting notes.');
  }

  const base64Audio = audioBuffer.toString('base64');

  const segmentsContext =
    existingSegments && existingSegments.length > 0
      ? `\n\nPREVIOUSLY TRANSCRIBED LIVE DIALOGUE TURNS (Keep these verbatim):\n` +
        existingSegments.map((s) => `[${s.timeOffset || '0:00'}] ${s.speaker}: ${s.text}`).join('\n')
      : '';

  const prompt = `You are an expert executive meeting recorder, transcriber, and AI secretary.
Analyze this recorded meeting audio and return a structured JSON dossier summarizing the meeting.${segmentsContext}

CRITICAL INSTRUCTIONS:
1. Maintain the language spoken in the meeting:
   - If spoken in Bengali (বাংলা), write the transcript and summary in natural Bengali.
   - If spoken in English, write in English.
   - If mixed (Bengali + English code-switching), preserve natural code-switching and technical terms.
2. Separate the speakers (Diarization):
   - Identify distinct voices as "Dibyendu Kumar Khaskel (You)" (for the user/mic) and "Speaker 2", "Speaker 3", etc.
   - Break the conversation into chronological dialogue turns in "transcriptSegments".
3. Structure the JSON response with the following exact keys:
   - "title": A concise, descriptive title for the meeting (in the primary language spoken, e.g. "Event Booking Dashboard Design")
   - "readTimeMinutes": integer estimated reading time (e.g. 1 or 2)
   - "speakersCount": integer number of distinct speakers detected (e.g. 2)
   - "executiveSummary": A comprehensive, well-written overview paragraph of the meeting discussion (pure narrative string, NEVER stringified json)
   - "sections": Array of thematic sections, each with:
       - "heading": Section title in the discussion language (e.g. "ড্যাশবোর্ড বুকিং দেখানো")
       - "points": Array of detailed descriptive bullet points and observations
   - "keyDecisions": Array of strings, each being a clear decision agreed upon
   - "actionItems": Array of strings representing actionable tasks (who should do what)
   - "highlights": Array of strings highlighting major topics discussed
   - "transcriptSegments": Array of objects:
       - "speaker": string (e.g. "Dibyendu Kumar Khaskel (You)", "Speaker 2")
       - "text": string (the dialogue spoken in that turn)
       - "timeOffset": string (approximate timestamp, e.g. "0:12", "1:45")
   - "rawTranscript": Full combined chronological dialogue text

Return ONLY valid JSON matching this schema. Ensure every JSON object has matching closing brackets.`;

  let rawText = '{}';

  if (useCloud) {
    if (!config.auth_token) {
      throw new Error('Please sign in to OpenScribe Cloud to summarize meetings.');
    }
    const cloudRes = await fetch('http://localhost/openscribe/api/meeting_cloud.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.auth_token}`,
      },
      body: JSON.stringify({
        action: 'summarize',
        audio_base64: base64Audio,
        prompt,
      }),
    });
    const cloudData = await cloudRes.json();
    if (cloudRes.status === 402 || cloudData.code === 'CREDITS_EXHAUSTED') {
      onCreditsUpdate?.(typeof cloudData.cloud_credits === 'number' ? cloudData.cloud_credits : 0);
    }
    if (!cloudRes.ok || !cloudData.success) {
      throw new Error(cloudData.error || `Cloud Meeting AI error (${cloudRes.status})`);
    }
    if (typeof cloudData.remaining_credits === 'number') {
      onCreditsUpdate?.(cloudData.remaining_credits);
    }
    rawText = cloudData.raw_text || '{}';
  } else {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${localGeminiKey.trim()}`;
    const payload = {
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: 'audio/wav',
                data: base64Audio,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        response_mime_type: 'application/json',
        maxOutputTokens: 8192,
      },
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Meeting Notes API Error (${response.status}): ${errText.substring(0, 200)}`);
    }

    const data = await response.json();
    rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '{}';
  }

  try {
    const parsed = extractJsonFromText(rawText);

    let transcriptSegments: TranscriptSegment[] = Array.isArray(parsed.transcriptSegments)
      ? parsed.transcriptSegments.map((s: any) => ({
          speaker: s.speaker || 'Speaker',
          text: s.text || '',
          timeOffset: s.timeOffset || '',
        }))
      : [];

    if (transcriptSegments.length === 0 && existingSegments && existingSegments.length > 0) {
      transcriptSegments = existingSegments;
    }

    const sections: MeetingSection[] = Array.isArray(parsed.sections)
      ? parsed.sections.map((sec: any) => ({
          heading: sec.heading || '',
          points: Array.isArray(sec.points) ? sec.points : [],
        }))
      : [];

    const rawTranscript =
      parsed.rawTranscript ||
      transcriptSegments.map((s) => `${s.speaker}: ${s.text}`).join('\n\n');

    return {
      title: parsed.title || 'Meeting Notes',
      durationMs,
      provider: config.active_provider,
      executiveSummary: parsed.executiveSummary || 'Meeting completed.',
      keyDecisions: Array.isArray(parsed.keyDecisions) ? parsed.keyDecisions : [],
      actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems : [],
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
      rawTranscript,
      transcriptSegments,
      speakersCount:
        typeof parsed.speakersCount === 'number'
          ? parsed.speakersCount
          : transcriptSegments.length > 0
          ? new Set(transcriptSegments.map((s) => s.speaker)).size
          : 1,
      readTimeMinutes:
        typeof parsed.readTimeMinutes === 'number'
          ? parsed.readTimeMinutes
          : Math.max(1, Math.round(durationMs / 120000)),
      sections,
    };
  } catch (parseErr) {
    console.error('Failed to parse meeting JSON, attempting fallback extraction:', parseErr);

    let fallbackTitle = 'Meeting Notes';
    let fallbackSummary = 'Meeting discussion recorded.';

    const titleMatch = rawText.match(/"title"\s*:\s*"([^"]+)"/);
    if (titleMatch) fallbackTitle = titleMatch[1];

    const summaryMatch = rawText.match(/"executiveSummary"\s*:\s*"([^"]+)"/);
    if (summaryMatch) fallbackSummary = summaryMatch[1].replace(/\\n/g, '\n');

    return {
      title: fallbackTitle,
      durationMs,
      provider: config.active_provider,
      executiveSummary: fallbackSummary,
      keyDecisions: [],
      actionItems: [],
      highlights: [],
      rawTranscript: existingSegments ? existingSegments.map((s) => `${s.speaker}: ${s.text}`).join('\n\n') : '',
      transcriptSegments: existingSegments || [],
      speakersCount: existingSegments ? new Set(existingSegments.map((s) => s.speaker)).size : 1,
      readTimeMinutes: Math.max(1, Math.round(durationMs / 120000)),
      sections: [],
    };
  }
}

export async function askMeetingAI(
  question: string,
  meeting: MeetingNote,
  config: AppConfig,
  onCreditsUpdate?: (credits: number) => void
): Promise<string> {
  const provider = config.active_provider;
  const localGeminiKey = (provider === 'gemini' ? config.api_keys.gemini : '') || config.api_keys.gemini || '';
  const useCloud = provider === 'cloud' || (!localGeminiKey.trim() && !!config.auth_token);
  const model = config.models.gemini || 'gemini-2.5-flash';

  if (!useCloud && !localGeminiKey.trim()) {
    throw new Error('API Key missing. Please configure Google Gemini or sign in to OpenScribe Cloud to ask questions about meetings.');
  }

  const prompt = `You are an AI assistant helping a user with their recorded meeting note.
Meeting Title: ${meeting.title}
Meeting Duration: ${Math.round(meeting.durationMs / 60000)} minutes
Executive Summary:
${meeting.executiveSummary}

Key Decisions:
${meeting.keyDecisions?.join('\n') || 'None recorded'}

Action Items:
${meeting.actionItems?.join('\n') || 'None recorded'}

Transcript:
${meeting.rawTranscript || meeting.transcriptSegments?.map((s) => `${s.speaker}: ${s.text}`).join('\n') || ''}

User Question: ${question}

Instructions:
1. Answer the question accurately based on the meeting notes and transcript.
2. Reply in the same language as the question (Bengali, English, or mixed).
3. Be concise, helpful, and direct.`;

  if (useCloud) {
    if (!config.auth_token) {
      throw new Error('Please sign in to OpenScribe Cloud to ask meeting questions.');
    }
    const cloudRes = await fetch('http://localhost/openscribe/api/meeting_cloud.php', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.auth_token}`,
      },
      body: JSON.stringify({ action: 'ask', prompt }),
    });
    const cloudData = await cloudRes.json();
    if (cloudRes.status === 402 || cloudData.code === 'CREDITS_EXHAUSTED') {
      onCreditsUpdate?.(typeof cloudData.cloud_credits === 'number' ? cloudData.cloud_credits : 0);
    }
    if (!cloudRes.ok || !cloudData.success) {
      throw new Error(cloudData.error || `Cloud AI Query Error (${cloudRes.status})`);
    }
    if (typeof cloudData.remaining_credits === 'number') {
      onCreditsUpdate?.(cloudData.remaining_credits);
    }
    return (cloudData.raw_text || '').trim() || 'No answer generated.';
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${localGeminiKey.trim()}`;

  const payload = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.2, maxOutputTokens: 2048 },
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`AI Query Error (${response.status}): ${errText.substring(0, 200)}`);
  }

  const data = await response.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || 'No answer generated.';
}
