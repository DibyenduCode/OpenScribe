import type { AppStyleConfig, AutoCleanupConfig } from '../types';

/**
 * Wispr Pro Style Smart List & Point Formatter
 * Intelligently recognizes list-like dictation, enumeration, bullet points,
 * and numbered steps in Bengali, English, and Hindi, ensuring they format
 * with clean line breaks instead of run-on text.
 */
export function formatSmartLists(text: string): string {
  if (!text || text.trim() === '') return '';
  let res = text.trim();

  // 1. Numbered lists on single line: '... 1. Item ... 2. Item ...' -> '\n1. Item\n2. Item'
  res = res.replace(/(\S)\s+([0-9]{1,2})[\.\)]\s+/g, '$1\n$2. ');
  res = res.replace(/(\S)\s+([১-৯][০-৯]?)[\.\)]\s+/gu, '$1\n$2. ');
  res = res.replace(/(\S)\s+([१-९][०-९]?)[\.\)]\s+/gu, '$1\n$2. ');

  // 2. Point X / পয়েন্ট X patterns: '... Point 1: ... Point 2: ...' or 'পয়েন্ট ১ ... পয়েন্ট ২ ...'
  res = res.replace(/(?:^|\s+)(?:Point|point|পয়েন্ট|पॉइंट)\s*([0-9১-৯१-९]+)[:\-]?\s+/gu, (_match, num, offset) => {
    return (offset > 0 ? '\n' : '') + num + '. ';
  });

  // 3. '১ নম্বর ... ২ নম্বর ...' or 'নম্বর ১ ... নম্বর ২ ...' or 'नंबर १ ...'
  res = res.replace(/(?:^|\s+)(?:নম্বর|नंबर)\s*([0-9১-৯१-९]+)[:\-]?\s+/gu, (_match, num, offset) => {
    return (offset > 0 ? '\n' : '') + num + '. ';
  });
  res = res.replace(/(?:^|\s+)([0-9১-৯१-९]+)\s*(?:নম্বর|नंबर)[:\-]?\s+/gu, (_match, num, offset) => {
    return (offset > 0 ? '\n' : '') + num + '. ';
  });

  // 4. Bullet cues: 'bullet point ...' or 'বুলেট পয়েন্ট ...'
  res = res.replace(/(?:^|\s+)(?:bullet point|বুলেট পয়েন্ট|बुलेट पॉइंट|bullet|বুলেট|बुलेट)[:\-]?\s+/giu, (_match, offset) => {
    return (offset > 0 ? '\n- ' : '- ');
  });

  // 5. 'items: x, y, z' or 'লিস্ট: ক, খ, গ' or 'তালিকা: ...'
  res = res.replace(/(?:^|\s+)(?:items|list|লিস্ট|আইটেম|তালিকা|सूची)[:\-]\s*([^.\n]+)/giu, (match, items) => {
    const parts = items.split(/[,、]/).map((s: string) => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      return '\n' + parts.map((p: string) => '- ' + p).join('\n');
    }
    return match;
  });

  // 6. Clean up excessive newlines
  res = res.replace(/\n{3,}/g, '\n\n');

  return res.trim();
}

/**
 * Intelligent Auto Cleanup:
 * Removes verbal hesitation, stutters, and disfluency fillers across English, Bengali, and Hindi.
 */
export function applyAutoCleanup(text: string, config: AutoCleanupConfig): string {
  if (!text || text.trim() === '' || !config.enabled) return text;
  let res = text.trim();

  // 1. Remove filler words if enabled
  if (config.removeFillerWords) {
    // English verbal fillers: um, uh, ah, err, you know, like, basically, actually (when conversational fillers)
    res = res.replace(/\b(um+|uh+|err+|ah+|umm+|uhh+)\b/gi, '');
    res = res.replace(/(?:^|\s+)(?:you know|basically|actually|I mean|like,)\s+/gi, ' ');

    // Bengali verbal fillers: মানে, ইয়ে, আর কি, ধরো (when used as disfluency)
    res = res.replace(/(?:^|\s+)(?:মানে|ইয়ে|আর কি|তো মানে)\s+/gu, ' ');

    // Hindi verbal fillers: मतलब, यानी
    res = res.replace(/(?:^|\s+)(?:मतलब|यानी|अरे)\s+/gu, ' ');
  }

  // 2. Deduplicate repeated words (stutters) e.g. "I I think" -> "I think"
  if (config.deduplicateWords) {
    res = res.replace(/\b([a-zA-Z]+)\s+\1\b/gi, '$1');
    res = res.replace(/([\u0980-\u09FF]+)\s+\1/gu, '$1'); // Bengali repetition
    res = res.replace(/([\u0900-\u097F]+)\s+\1/gu, '$1'); // Devanagari repetition
  }

  // 3. Punctuation cleanup if enabled
  if (config.cleanPunctuation) {
    // Fix spacing before punctuation
    res = res.replace(/\s+([,\.!\?;:])/g, '$1');
    // Ensure space after punctuation (except trailing)
    res = res.replace(/([,\.!\?;:])([a-zA-Z0-9\u0980-\u09FF\u0900-\u097F])/g, '$1 $2');
    // Remove repeated punctuation: '..' -> '.', ',,' -> ','
    res = res.replace(/\.{2,}/g, '.');
    res = res.replace(/,{2,}/g, ',');
    // Fix multiple spaces
    res = res.replace(/[ \t]{2,}/g, ' ');
  }

  return res.trim();
}

/**
 * Applies Application-Aware Style Presets matching Wispr Pro styling:
 * - Personal messages (WhatsApp, Telegram, Discord, Instagram):
 *   - formal: Caps + Punctuation
 *   - casual: Caps + Less punctuation (drops trailing harsh period in chat)
 *   - very_casual: No Caps + Less punctuation
 * - Work messages (Slack, Teams, etc.):
 *   - professional: Formal clarity
 *   - action_oriented: Bulleted points & direct style
 *   - casual_work: Friendly Slack style
 * - Email (Gmail, Outlook, etc.):
 *   - formal_business: Formal greeting & paragraphs
 *   - semi_formal: Quick professional email
 *   - bulleted: Bulleted recap
 * - Other:
 *   - standard: Normal clean document
 *   - clean_minimal: Minimal punctuation
 *   - verbatim: Raw dictation
 */
export function applyStylePreset(
  text: string,
  category: 'personal' | 'work' | 'email' | 'other',
  styles: AppStyleConfig
): string {
  if (!text || text.trim() === '') return text;
  let res = text.trim();

  if (category === 'personal') {
    const preset = styles.personal || 'casual';

    if (preset === 'very_casual') {
      // Lowercase everything, remove trailing period
      res = res.toLowerCase().replace(/\.$/, '').trim();
    } else if (preset === 'casual') {
      // Capitalize first letter of each sentence, remove harsh trailing period
      res = capitalizeSentences(res);
      // Remove trailing period from end of single chat message
      if (!res.includes('\n')) {
        res = res.replace(/\.$/, '').trim();
      }
    } else {
      // Formal: Standard capitalization and full punctuation
      res = capitalizeSentences(res);
      if (!/[.!?]$/.test(res)) {
        res += '.';
      }
    }
  } else if (category === 'work') {
    const preset = styles.work || 'professional';

    if (preset === 'casual_work') {
      res = capitalizeSentences(res);
      if (!res.includes('\n')) {
        res = res.replace(/\.$/, '').trim();
      }
    } else if (preset === 'action_oriented') {
      res = capitalizeSentences(res);
      res = formatSmartLists(res);
    } else {
      // Professional
      res = capitalizeSentences(res);
      if (!/[.!?]$/.test(res)) {
        res += '.';
      }
    }
  } else if (category === 'email') {
    const preset = styles.email || 'semi_formal';
    res = capitalizeSentences(res);

    if (preset === 'bulleted') {
      res = formatSmartLists(res);
    }
  } else {
    // Other
    const preset = styles.other || 'standard';
    if (preset === 'verbatim') {
      return text;
    }
    res = capitalizeSentences(res);
  }

  return res.trim();
}

/**
 * Capitalizes the first letter of each sentence and standalone English pronoun "I".
 */
function capitalizeSentences(str: string): string {
  if (!str) return str;
  // Capitalize beginning of string or after . / ? / !
  let s = str.replace(/(^|[.!?]\s+)([a-z])/g, (_match, sep, char) => sep + char.toUpperCase());
  // Capitalize standalone English "i" -> "I"
  s = s.replace(/\bi\b/g, 'I');
  s = s.replace(/\bi'([a-z]+)/gi, "I'$1");
  return s;
}
