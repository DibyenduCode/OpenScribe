export type ProviderType = 'gemini' | 'sarvam' | 'groq' | 'openai' | 'cloud';

export type LanguageCode = 'auto' | 'bn' | 'en' | 'hi';

export type RecordingMode = 'push_to_talk' | 'toggle';

export interface HistoryItem {
  id: string;
  timestamp: number;
  text: string;
  provider: ProviderType;
  language: string;
  durationMs: number;
}

export interface TranscriptSegment {
  speaker: string;
  text: string;
  timeOffset?: string;
}

export interface MeetingSection {
  heading: string;
  points: string[];
}

export interface MeetingNote {
  id: string;
  title: string;
  timestamp: number;
  durationMs: number;
  provider: ProviderType;
  executiveSummary: string;
  keyDecisions: string[];
  actionItems: string[];
  highlights: string[];
  rawTranscript: string;
  transcriptSegments?: TranscriptSegment[];
  speakersCount?: number;
  readTimeMinutes?: number;
  sections?: MeetingSection[];
}

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  phone: string;
  avatar_url?: string;
  is_verified: boolean;
  plan_type: 'free_byok' | 'cloud_paid';
  cloud_credits: number;
  cloud_usage_count?: number;
  cloud_usage_amount?: number;
  created_at?: string;
}

export type StyleCategory = 'personal' | 'work' | 'email' | 'other' | 'cleanup';

export type PersonalStylePreset = 'formal' | 'casual' | 'very_casual';
export type WorkStylePreset = 'professional' | 'action_oriented' | 'casual_work';
export type EmailStylePreset = 'formal_business' | 'semi_formal' | 'bulleted';
export type OtherStylePreset = 'standard' | 'clean_minimal' | 'verbatim';

export interface AutoCleanupConfig {
  enabled: boolean;
  removeFillerWords: boolean;
  deduplicateWords: boolean;
  cleanPunctuation: boolean;
}

export interface AppStyleConfig {
  personal: PersonalStylePreset;
  work: WorkStylePreset;
  email: EmailStylePreset;
  other: OtherStylePreset;
  autoCleanup: AutoCleanupConfig;
}

export interface AppConfig {
  auth_token?: string;
  offline_byok?: boolean;
  user_profile?: UserProfile;
  active_provider: ProviderType;
  language: LanguageCode;
  api_keys: Record<ProviderType, string>;
  models: Record<ProviderType, string>;
  hotkey: string;
  recording_mode: RecordingMode;
  input_device: string;
  auto_start: boolean;
  auto_detect_meetings: boolean;
  sound_effects: boolean;
  smart_formatting?: boolean;
  styles?: AppStyleConfig;
  history: HistoryItem[];
  meetings: MeetingNote[];
}

export type HUDState = 'idle' | 'listening' | 'transcribing' | 'done' | 'error';

export interface TranscriptionResult {
  success: boolean;
  text?: string;
  error?: string;
  language?: string;
  durationMs?: number;
}
