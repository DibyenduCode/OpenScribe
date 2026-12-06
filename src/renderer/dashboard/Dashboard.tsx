import React, { useState, useEffect, useRef } from 'react';
import logoImg from '../../../assets/icon.png';
import { AuthModal } from './components/AuthModal';
import { ProfileView } from './components/ProfileView';
import {
  Mic,
  MicOff,
  Radio,
  Key,
  Languages,
  Sliders,
  Search,
  Copy,
  Check,
  Trash2,
  ExternalLink,
  Sparkles,
  Zap,
  Clock,
  ShieldCheck,
  Volume2,
  Settings2,
  ArrowRight,
  BarChart3,
  Globe,
  Keyboard,
  Info,
  FileText,
  FileCheck2,
  ListTodo,
  CheckCircle2,
  Download,
  Square,
  Play,
  Share2,
  Video,
  X,
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Users,
  User,
  FolderPlus,
  Lightbulb,
  CheckSquare,
  MessageSquare,
  Send,
  Edit3,
  Bookmark,
  ArrowDown,
  MoreHorizontal,
  Link2,
  BookOpen,
} from 'lucide-react';
import { MeetingAudioRecorder } from '../overlay/meetingRecorder';
import type { AppConfig, ProviderType, LanguageCode, MeetingNote, TranscriptSegment, MeetingSection, AppStyleConfig, AutoCleanupConfig, StyleCategory } from '../../types';

declare global {
  interface Window {
    electronAPI: any;
  }
}

const PROVIDER_METADATA: Record<
  ProviderType,
  {
    name: string;
    description: string;
    speed: string;
    badge: string;
    getKeyUrl: string;
    defaultModel: string;
    models: string[];
    isFreeTier: boolean;
  }
> = {
  cloud: {
    name: 'OpenScribe Cloud AI',
    description: 'Zero-config cloud transcription with native Bengali & multilingual support. No API key required!',
    speed: '~300ms',
    badge: 'Zero-Config (Featured)',
    getKeyUrl: 'http://localhost/openscribe/credits.php',
    defaultModel: 'cloud-auto',
    models: ['cloud-auto'],
    isFreeTier: false,
  },
  gemini: {
    name: 'Google Gemini',
    description: 'Ultra-fast multimodal audio model with exceptional Bengali & Indic code-switching accuracy.',
    speed: '~350ms',
    badge: 'Recommended BYOK',
    getKeyUrl: 'https://aistudio.google.com/app/apikey',
    defaultModel: 'gemini-2.5-flash',
    models: ['gemini-2.5-flash', 'gemini-1.5-flash'],
    isFreeTier: true,
  },
  sarvam: {
    name: 'Sarvam AI',
    description: 'Engineered specifically for Indian regional languages and native phonetic nuances.',
    speed: '~500ms',
    badge: 'Best for Indic',
    getKeyUrl: 'https://dashboard.sarvam.ai/',
    defaultModel: 'saaras:v3',
    models: ['saaras:v3', 'saarika:v2.5'],
    isFreeTier: true,
  },
  groq: {
    name: 'Groq Whisper Turbo',
    description: 'Whisper-large-v3 running on dedicated Groq LPUs for near-instantaneous transcription.',
    speed: '~220ms',
    badge: 'Blazing Fast',
    getKeyUrl: 'https://console.groq.com/keys',
    defaultModel: 'whisper-large-v3-turbo',
    models: ['whisper-large-v3-turbo'],
    isFreeTier: true,
  },
  openai: {
    name: 'OpenAI Whisper',
    description: 'Gold standard multi-language speech recognition by OpenAI.',
    speed: '~700ms',
    badge: 'Standard',
    getKeyUrl: 'https://platform.openai.com/api-keys',
    defaultModel: 'whisper-1',
    models: ['whisper-1'],
    isFreeTier: false,
  },
};

function sanitizeMeetingNote(note: MeetingNote): MeetingNote {
  if (!note) return note;
  let summary = note.executiveSummary ? String(note.executiveSummary).trim() : '';

  // Check if executiveSummary is actually raw JSON string
  if (summary.startsWith('{') || summary.startsWith('```json') || summary.startsWith('```')) {
    let cleaned = summary;
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    }
    const firstB = cleaned.indexOf('{');
    const lastB = cleaned.lastIndexOf('}');
    if (firstB !== -1 && lastB !== -1 && lastB > firstB) {
      cleaned = cleaned.substring(firstB, lastB + 1);
    }

    let parsed: any = null;

    // Attempt 1: Direct JSON.parse
    try {
      parsed = JSON.parse(cleaned);
    } catch (_) {}

    // Attempt 2: Fix missing closing brace before comma-brace `] , {` and trailing commas
    if (!parsed) {
      try {
        let fixed = cleaned.replace(/\]\s*,\s*\{/g, ']}, {');
        fixed = fixed.replace(/,\s*([\]}])/g, '$1');
        parsed = JSON.parse(fixed);
      } catch (_) {}
    }

    // Attempt 3: Resilient regex field-by-field extraction
    if (!parsed) {
      try {
        let title = 'Meeting Notes';
        let readTimeMinutes = 1;
        let speakersCount = 2;
        let executiveSummary = '';
        let sections: MeetingSection[] = [];
        let transcriptSegments: TranscriptSegment[] = [];
        let rawTranscript = '';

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

        parsed = {
          title,
          readTimeMinutes,
          speakersCount: transcriptSegments.length > 0 ? new Set(transcriptSegments.map((s) => s.speaker)).size : speakersCount,
          executiveSummary,
          sections,
          transcriptSegments,
          rawTranscript: rawTranscript || transcriptSegments.map((s) => `${s.speaker}: ${s.text}`).join('\n\n'),
        };
      } catch (err) {
        console.warn('Regex parsing fallback error:', err);
      }
    }

    if (parsed) {
      return {
        ...note,
        title: parsed.title || note.title || 'Meeting Notes',
        readTimeMinutes: typeof parsed.readTimeMinutes === 'number' ? parsed.readTimeMinutes : (note.readTimeMinutes || 1),
        speakersCount: typeof parsed.speakersCount === 'number' ? parsed.speakersCount : (note.speakersCount || 2),
        executiveSummary: parsed.executiveSummary || summary,
        sections: Array.isArray(parsed.sections) ? parsed.sections : (note.sections || []),
        keyDecisions: Array.isArray(parsed.keyDecisions) ? parsed.keyDecisions : (note.keyDecisions || []),
        actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems : (note.actionItems || []),
        highlights: Array.isArray(parsed.highlights) ? parsed.highlights : (note.highlights || []),
        transcriptSegments:
          Array.isArray(parsed.transcriptSegments) && parsed.transcriptSegments.length > 0
            ? parsed.transcriptSegments
            : (note.transcriptSegments && note.transcriptSegments.length > 0)
            ? note.transcriptSegments
            : [],
        rawTranscript:
          parsed.rawTranscript ||
          note.rawTranscript ||
          (parsed.transcriptSegments ? parsed.transcriptSegments.map((s: any) => `${s.speaker}: ${s.text}`).join('\n\n') : ''),
      };
    }
  }

  // Ensure sections is parsed if it was stringified
  if (typeof note.sections === 'string') {
    try {
      note.sections = JSON.parse(note.sections);
    } catch {}
  }

  return note;
}

export const Dashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dictations' | 'notetaker' | 'style' | 'engines' | 'languages' | 'hotkeys' | 'about' | 'profile'>('dictations');
  const [styleCategory, setStyleCategory] = useState<StyleCategory>('personal');
  const [cleanupTestInput, setCleanupTestInput] = useState('Um, so basically, I I think that we we should, you know, do this.');
  const [cleanupTestOutput, setCleanupTestOutput] = useState('');
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [testingProvider, setTestingProvider] = useState<ProviderType | null>(null);
  const [testResult, setTestResult] = useState<{ provider: ProviderType; success: boolean; message: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState(false);

  // Meeting Notetaker State
  const [isMeetingRecording, setIsMeetingRecording] = useState(false);
  const [isMeetingPaused, setIsMeetingPaused] = useState(false);
  const [isGeneratingNotes, setIsGeneratingNotes] = useState(false);
  const [meetingSeconds, setMeetingSeconds] = useState(0);
  const [selectedMeeting, setSelectedMeeting] = useState<MeetingNote | null>(null);
  const [detectedMeeting, setDetectedMeeting] = useState<{ app: string; title: string } | null>(null);
  const [meetingError, setMeetingError] = useState<string | null>(null);
  const [activeNoteTab, setActiveNoteTab] = useState<'summary' | 'transcript'>('summary');
  const [overviewTab, setOverviewTab] = useState<'past' | 'shared' | 'folders'>('past');
  const [overviewSearch, setOverviewSearch] = useState<string>('');
  const [showOverviewSearch, setShowOverviewSearch] = useState<boolean>(false);
  const [transcriptSearch, setTranscriptSearch] = useState<string>('');
  const [aiQuestion, setAiQuestion] = useState<string>('');
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [isAskingAI, setIsAskingAI] = useState<boolean>(false);
  const [copiedNote, setCopiedNote] = useState<boolean>(false);
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>({});

  const formatNoteTime = (timestamp: number) => {
    const d = new Date(timestamp);
    return d.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).toLowerCase();
  };

  const formatNoteDateGroup = (timestamp: number) => {
    const d = new Date(timestamp);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday = d.toDateString() === yesterday.toDateString();

    if (isToday) return 'TODAY';
    if (isYesterday) return 'YESTERDAY';

    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
    const monthName = d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
    const dayNum = d.getDate();
    return `${dayName}, ${monthName} ${dayNum}`;
  };

  const meetingRecorderRef = useRef<MeetingAudioRecorder>(new MeetingAudioRecorder());
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const meetingSecondsRef = useRef<number>(0);
  const liveSegmentsRef = useRef<TranscriptSegment[]>([]);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const lastCloudSyncRef = useRef<number>(0);

  const syncWithCloud = async (cfg: AppConfig, pushLocal: boolean = true) => {
    if (!cfg.auth_token) return;
    const token = cfg.auth_token;

    try {
      // 1. Push real local dictations & meetings (exclude built-in sample placeholders)
      if (pushLocal) {
        const realHistory = (cfg.history || []).filter((h) => !['init-1', 'init-2'].includes(h.id));
        const realMeetings = (cfg.meetings || []).filter((m) => m.id !== 'meet-sample-1');

        const syncItems = [
          ...realHistory.map((h) => ({
            client_id: h.id,
            type: 'dictation',
            title: 'Voice Dictation',
            content: h.text,
            provider: h.provider,
            language: h.language,
            duration_ms: h.durationMs,
            timestamp: h.timestamp,
          })),
          ...realMeetings.map((m) => ({
            client_id: m.id,
            type: 'meeting',
            title: m.title,
            content: m.rawTranscript || m.executiveSummary,
            provider: m.provider,
            duration_ms: m.durationMs,
            metadata: m,
            timestamp: m.timestamp,
          })),
        ];

        if (syncItems.length > 0) {
          await fetch('http://localhost/openscribe/api/transcripts/sync_batch.php', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ items: syncItems }),
          }).catch((err) => console.warn('Background sync error:', err));
        }
      }

      // 2. Profile & Live Credits Verification
      const profRes = await fetch('http://localhost/openscribe/api/user/profile.php', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (profRes.status === 401) {
        const fresh = await window.electronAPI?.updateConfig?.({ auth_token: undefined, user_profile: undefined });
        if (fresh) setConfig(fresh);
        return;
      }

      let updatedProfile = cfg.user_profile;
      if (profRes.ok) {
        const profData = await profRes.json();
        if (profData?.success && profData?.user) {
          updatedProfile = profData.user;
        }
      }

      // 3. Pull latest cloud records so web/cloud-generated dictations & cross-device notes stay synced
      let mergedHistory = (cfg.history || []).filter((h) => !['init-1', 'init-2'].includes(h.id));
      let mergedMeetings = (cfg.meetings || []).filter((m) => m.id !== 'meet-sample-1');

      const listRes = await fetch('http://localhost/openscribe/api/transcripts/list.php?limit=100', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (listRes.ok) {
        const listData = await listRes.json();
        if (listData?.success && Array.isArray(listData.transcripts)) {
          const existingHistIds = new Set(mergedHistory.map((h) => h.id));
          const existingMeetIds = new Set(mergedMeetings.map((m) => m.id));

          for (const rec of listData.transcripts) {
            const ts = rec.created_at ? new Date(rec.created_at.replace(' ', 'T')).getTime() || Date.now() : Date.now();
            if (rec.type === 'meeting') {
              if (!existingMeetIds.has(rec.client_id)) {
                const meta = rec.metadata && typeof rec.metadata === 'object' ? rec.metadata : {};
                const note: MeetingNote = sanitizeMeetingNote({
                  id: rec.client_id || String(rec.id),
                  title: rec.title || meta.title || 'Meeting Notes',
                  timestamp: meta.timestamp || ts,
                  durationMs: rec.duration_ms || meta.durationMs || 0,
                  provider: (rec.provider || meta.provider || 'gemini') as ProviderType,
                  executiveSummary: meta.executiveSummary || rec.content || '',
                  keyDecisions: Array.isArray(meta.keyDecisions) ? meta.keyDecisions : [],
                  actionItems: Array.isArray(meta.actionItems) ? meta.actionItems : [],
                  highlights: Array.isArray(meta.highlights) ? meta.highlights : [],
                  rawTranscript: meta.rawTranscript || rec.content || '',
                  transcriptSegments: Array.isArray(meta.transcriptSegments) ? meta.transcriptSegments : [],
                  speakersCount: meta.speakersCount || 1,
                  readTimeMinutes: meta.readTimeMinutes || 1,
                  sections: Array.isArray(meta.sections) ? meta.sections : [],
                });
                mergedMeetings.push(note);
                existingMeetIds.add(note.id);
              }
            } else {
              if (!existingHistIds.has(rec.client_id)) {
                mergedHistory.push({
                  id: rec.client_id || String(rec.id),
                  timestamp: ts,
                  text: rec.content || '',
                  provider: (rec.provider || 'gemini') as ProviderType,
                  language: rec.language || 'auto',
                  durationMs: rec.duration_ms || 0,
                });
                existingHistIds.add(rec.client_id || String(rec.id));
              }
            }
          }

          mergedHistory.sort((a, b) => b.timestamp - a.timestamp);
          mergedMeetings.sort((a, b) => b.timestamp - a.timestamp);
        }
      }

      const patch: Partial<AppConfig> = {};
      if (updatedProfile) patch.user_profile = updatedProfile;
      if (mergedHistory.length > 0 || (cfg.history || []).length === 0) patch.history = mergedHistory.slice(0, 100);
      if (mergedMeetings.length > 0 || (cfg.meetings || []).length === 0) patch.meetings = mergedMeetings.slice(0, 50);

      if (Object.keys(patch).length > 0) {
        const fresh = await window.electronAPI?.updateConfig?.(patch);
        if (fresh) {
          if (fresh.meetings && fresh.meetings.length > 0) {
            fresh.meetings = fresh.meetings.map(sanitizeMeetingNote);
          }
          setConfig(fresh);
        }
      }
    } catch (err) {
      console.warn('Cloud sync warning:', err);
    }
  };

  useEffect(() => {
    if (!window.electronAPI?.getConfig) {
      console.warn('electronAPI is not available');
      return;
    }

    window.electronAPI.getConfig().then((cfg: AppConfig) => {
      if (cfg.meetings && cfg.meetings.length > 0) {
        cfg.meetings = cfg.meetings.map(sanitizeMeetingNote);
      }

      // Only show local onboarding examples when completely signed out or zero records exist locally
      const displayCfg = { ...cfg };
      if (!displayCfg.history || displayCfg.history.length === 0) {
        displayCfg.history = [
          {
            id: 'init-1',
            timestamp: Date.now() - 1000 * 60 * 12,
            text: 'OpenScribe এখন সক্রিয় আছে। যেকোনো অ্যাপে কার্সার রেখে Right Ctrl চেপে ধরে কথা বলুন, ছেড়ে দিলেই টেক্সট টাইপ হয়ে যাবে।',
            provider: 'gemini' as ProviderType,
            language: 'auto',
            durationMs: 3800,
          },
          {
            id: 'init-2',
            timestamp: Date.now() - 1000 * 60 * 45,
            text: 'You can speak in English, বাংলা, or mix both seamlessly. The speech engine maintains spoken language verbatim.',
            provider: 'groq' as ProviderType,
            language: 'auto',
            durationMs: 4100,
          },
        ];
      }

      if (!displayCfg.meetings || displayCfg.meetings.length === 0) {
        displayCfg.meetings = [
          {
            id: 'meet-sample-1',
            title: 'Event Booking Dashboard Design',
            timestamp: Date.now() - 1000 * 60 * 35,
            durationMs: 1000 * 60 * 5 + 13000,
            provider: 'gemini',
            speakersCount: 2,
            readTimeMinutes: 2,
            executiveSummary:
              'অ্যাডমিন ড্যাশবোর্ডে প্রতিটি ইভেন্টের বুকিং (কোন সাপোর্ট টিম মেম্বার, কতজন, কোন তারিখে) দেখাতে হবে, আর ইভেন্টে অ্যাডমিনকে বুকিং নেওয়ার জন্য সিলেক্ট করার অপশন যোগ হবে।',
            sections: [
              {
                heading: 'ড্যাশবোর্ডে বুকিং দেখানো',
                points: [
                  'ইভেন্টে টিম মেম্বার সিলেক্ট করা হয়েছে, কিন্তু বুক করা স্লট এখনো অ্যাডমিন ড্যাশবোর্ডে শো হচ্ছে না।',
                  'টেস্ট বুকিংয়ের পর মেইল গেছে, তবু ড্যাশবোর্ডে দেখা যায়নি; বর্তমানে ইউজার লগইন করলেই হয়তো দেখা যায়।',
                  'ড্যাশবোর্ডে দেখাতে হবে: কোন ইভেন্টে কতগুলো বুকিং, কোন তারিখে, কোন সাপোর্ট টিম মেম্বারের কাছে। না হলে বোঝা যাবে না কে কোথায় সাপোর্ট দিচ্ছে।',
                ],
              },
              {
                heading: 'টিম মেম্বার সিলেক্ট অপশন যোগ করা',
                points: [
                  'অ্যাডমিন যেন নতুন ইভেন্ট ক্রিয়েট করার সময় সাপোর্ট টিম মেম্বার অ্যাসাইন করতে পারে।',
                  'ইউজার যেন স্লট বুক করার পর কনফার্মেশন ও ক্যালেন্ডার ইনভাইটেশন স্বয়ংক্রিয়ভাবে পায়।',
                ],
              },
            ],
            keyDecisions: [
              'অ্যাডমিন ড্যাশবোর্ডে প্রতিটি বুকিং স্লটের সঙ্গে সাপোর্ট পার্সনের নাম ও টাইমস্ট্যাম্প যুক্ত করা হবে।',
              'টিম মেম্বারদের রোল-বেসড অ্যাক্সেস দিয়ে বুকিং ম্যানেজমেন্ট ফিল্টারিং করা হবে।',
            ],
            actionItems: [
              'ড্যাশবোর্ড এপিআই-তে বুকিং ফিল্টার এন্ডপয়েন্ট তৈরি করা।',
              'সাপোর্ট টিম মেম্বার ড্রপডাউন সিলেক্টর কম্পোনেন্ট ডিজাইন করা।',
              'টেস্ট বুকিংয়ের পর লাইভ নোটিফিকেশন চেক করা।',
            ],
            highlights: [
              'ড্যাশবোর্ড বুকিং ফিল্টারিং এবং সাপোর্ট অ্যাসাইনমেন্ট',
              'রিয়েলটাইম স্লট বুকিং ভিজিবিলিটি',
            ],
            transcriptSegments: [
              {
                speaker: 'Dibyendu Kumar Khaskel (You)',
                timeOffset: '0:12',
                text: 'ইয়ে, বানিয়ে দিলাম। আর এখানে ইভেন্ট বানানো আছে, যেমন বিভিন্ন ক্লাসের।\n\nঠিক আছে, এবার এখানে এডিট করে কোন কোন টিম মেম্বার এখানে থাকবে, তাদের নামগুলো সিলেক্ট করে — চেঞ্জ করে দিলাম সবকিছু। এবার যখন কেউ ধরো কোন একটা স্লট বুক করবে, সেটা কি আমাদের এখানে শো হবে? এখানে যে কার কাছে কী বুক হয়েছে।',
              },
              {
                speaker: 'Speaker 2',
                timeOffset: '1:45',
                text: 'কার কাছে কী বুক হয়েছে না, ওটা তো ওই ইউজারে লগইন করলে তখন বোধহয় শো হবে। এখানে তো শো করবে না। মানে, করাও লে যেতে পারে চাইলে।',
              },
              {
                speaker: 'Dibyendu Kumar Khaskel (You)',
                timeOffset: '3:05',
                text: 'হ্যাঁ, ওটা তো লাগবেই। আমাদের তো মেইন জিনিসটা ওটা। যে আমরা এখান থেকে যেন দেখতে পাই যে আমাদের কোন সাপোর্ট টিমের কাছে কোন কোন ক্লাসে কটা বুক হচ্ছে।',
              },
            ],
            rawTranscript:
              'Dibyendu Kumar Khaskel (You): ইয়ে, বানিয়ে দিলাম। আর এখানে ইভেন্ট বানানো আছে, যেমন বিভিন্ন ক্লাসের।\n\nSpeaker 2: কার কাছে কী বুক হয়েছে না, ওটা তো ওই ইউজারে লগইন করলে তখন বোধহয় শো হবে।\n\nDibyendu Kumar Khaskel (You): হ্যাঁ, ওটা তো লাগবেই। আমাদের তো মেইন জিনিসটা ওটা।',
          },
        ];
      }

      setConfig(displayCfg);

      if (cfg.auth_token) {
        lastCloudSyncRef.current = Date.now();
        syncWithCloud(cfg, true);
      }
    });

    // Listen for live config updates from main process (dictations, HUD actions, credit deductions)
    const unsubConfig = window.electronAPI?.onConfigUpdated?.((freshCfg: AppConfig) => {
      if (freshCfg) {
        if (freshCfg.meetings && freshCfg.meetings.length > 0) {
          freshCfg.meetings = freshCfg.meetings.map(sanitizeMeetingNote);
        }
        setConfig(freshCfg);
      }
    });

    // Re-sync live profile, cloud credits & transcripts when Desktop App regains focus (e.g. after paying on website)
    const handleFocusSync = () => {
      const now = Date.now();
      if (now - lastCloudSyncRef.current < 5000) return;
      lastCloudSyncRef.current = now;
      window.electronAPI?.getConfig?.().then((freshCfg: AppConfig) => {
        if (freshCfg?.auth_token) {
          syncWithCloud(freshCfg, false);
        }
      });
    };
    window.addEventListener('focus', handleFocusSync);

    // Listen for meeting detection from main process
    const unsubMeeting = window.electronAPI?.onMeetingDetected?.((meeting: { app: string; title: string }) => {
      setDetectedMeeting(meeting);
    });

    // Listen for tab navigation from prompt modal
    const unsubNavigate = window.electronAPI?.onNavigateTab?.((tab: string) => {
      if (tab === 'notetaker') {
        setActiveTab('notetaker');
        setSelectedMeeting(null);
        window.electronAPI?.getConfig?.().then((cfg: AppConfig) => {
          if (cfg.meetings && cfg.meetings.length > 0) {
            cfg.meetings = cfg.meetings.map(sanitizeMeetingNote);
          }
          setConfig(cfg);
        });
      }
    });

    // Listen for instant notetaker toggle from dock
    const unsubToggle = window.electronAPI?.onToggleNotetaker?.(() => {
      setActiveTab('notetaker');
      setSelectedMeeting(null);
      setTimeout(() => {
        startMeetingRecording();
      }, 150);
    });

    return () => {
      unsubConfig?.();
      unsubMeeting?.();
      unsubNavigate?.();
      unsubToggle?.();
      window.removeEventListener('focus', handleFocusSync);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const updateConfig = async (partial: Partial<AppConfig>) => {
    if (!config) return;
    const updated = await window.electronAPI.updateConfig(partial);
    setConfig(updated);
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2000);
  };

  const handleTestKey = async (provider: ProviderType) => {
    if (!config) return;
    if (provider === 'cloud') {
      const credits = Number(config.user_profile?.cloud_credits || 0);
      setTestResult({
        provider,
        success: credits > 0,
        message: credits > 0
          ? `OpenScribe Cloud AI is active! Account Balance: $${credits.toFixed(2)} (~${Math.round(credits * 100)} dictations)`
          : 'OpenScribe Cloud AI: Credits Exhausted ($0.00). Please purchase a credit pack on the website.',
      });
      return;
    }
    const key = config.api_keys[provider];
    if (!key) {
      setTestResult({ provider, success: false, message: 'Please enter an API key first.' });
      return;
    }
    setTestingProvider(provider);
    setTestResult(null);
    try {
      const res = await window.electronAPI.testProvider(provider, key);
      setTestResult({ provider, success: res.success, message: res.message });
    } catch (e: any) {
      setTestResult({ provider, success: false, message: e.message || 'Connection failed' });
    } finally {
      setTestingProvider(null);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const deleteItem = (id: string) => {
    if (!config) return;
    const updatedHistory = config.history.filter((item) => item.id !== id);
    updateConfig({ history: updatedHistory });
    if (config.auth_token) {
      fetch('http://localhost/openscribe/api/transcripts/delete.php', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.auth_token}`,
        },
        body: JSON.stringify({ client_id: id }),
      }).catch((err) => console.warn('Cloud delete error:', err));
    }
  };

  const clearHistory = async () => {
    if (confirm('Clear all transcription records?')) {
      await window.electronAPI.clearHistory();
      if (config) {
        setConfig({ ...config, history: [] });
        if (config.auth_token) {
          fetch('http://localhost/openscribe/api/transcripts/delete.php', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${config.auth_token}`,
            },
            body: JSON.stringify({ type: 'dictation', all: true }),
          }).catch((err) => console.warn('Cloud clear error:', err));
        }
      }
    }
  };

  // Meeting Notetaker Handlers
  const startMeetingRecording = async () => {
    setMeetingError(null);
    try {
      liveSegmentsRef.current = [];
      meetingSecondsRef.current = 0;
      setMeetingSeconds(0);
      setIsMeetingPaused(false);

      // Create live meeting note immediately so the user can watch the transcript stream live
      const initialLiveNote: MeetingNote = {
        id: 'meet-live-' + Date.now(),
        title: detectedMeeting?.title || 'Live Meeting Recording',
        timestamp: Date.now(),
        durationMs: 0,
        provider: config?.active_provider || 'gemini',
        executiveSummary: 'Recording in progress... Live audio is being transcribed continuously.',
        sections: [],
        keyDecisions: [],
        actionItems: [],
        highlights: [],
        transcriptSegments: [],
        rawTranscript: '',
        speakersCount: 1,
        readTimeMinutes: 1,
      };

      setSelectedMeeting(initialLiveNote);
      setActiveNoteTab('transcript'); // Immediately open transcript tab as requested
      setDetectedMeeting(null);

      // Connect continuous live chunk callback
      meetingRecorderRef.current.onLiveChunk = async (wavBase64, durMs, isMic) => {
        const currentSecs = meetingSecondsRef.current;
        const mins = Math.floor(currentSecs / 60);
        const secs = currentSecs % 60;
        const timeOffset = `${mins}:${secs.toString().padStart(2, '0')}`;

        try {
          const seg = await window.electronAPI.transcribeMeetingChunk(wavBase64, durMs, isMic, timeOffset);
          if (seg && seg.text && seg.text.trim().length > 0) {
            liveSegmentsRef.current.push(seg);
            setSelectedMeeting((prev) => {
              if (!prev) return prev;
              const updated = [...(prev.transcriptSegments || []), seg];
              return {
                ...prev,
                transcriptSegments: updated,
                rawTranscript: updated.map((s) => `${s.speaker}: ${s.text}`).join('\n\n'),
                speakersCount: new Set(updated.map((s) => s.speaker)).size,
              };
            });
            setTimeout(() => {
              transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
            }, 100);
          }
        } catch (err) {
          console.warn('Live chunk error:', err);
        }
      };

      await meetingRecorderRef.current.start();
      setIsMeetingRecording(true);

      timerRef.current = setInterval(() => {
        setMeetingSeconds((prev) => {
          meetingSecondsRef.current = prev + 1;
          return prev + 1;
        });
      }, 1000);
    } catch (err: any) {
      console.error('Failed to start meeting recorder:', err);
      setMeetingError(err?.message || 'Could not start audio capture');
    }
  };

  const pauseMeetingRecording = () => {
    meetingRecorderRef.current.pause();
    setIsMeetingPaused(true);
    if (timerRef.current) clearInterval(timerRef.current);
  };

  const resumeMeetingRecording = () => {
    meetingRecorderRef.current.resume();
    setIsMeetingPaused(false);
    timerRef.current = setInterval(() => {
      setMeetingSeconds((prev) => {
        meetingSecondsRef.current = prev + 1;
        return prev + 1;
      });
    }, 1000);
  };

  const finishMeetingRecording = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsMeetingRecording(false);
    setIsMeetingPaused(false);
    setIsGeneratingNotes(true);
    setMeetingError(null);

    try {
      const { wavBase64, durationMs } = meetingRecorderRef.current.stop();
      const existingSegments = liveSegmentsRef.current.length > 0
        ? liveSegmentsRef.current
        : (selectedMeeting?.transcriptSegments || []);

      if (durationMs < 2000 && existingSegments.length === 0) {
        setIsGeneratingNotes(false);
        setMeetingError('Meeting recording was too short to generate notes (under 2 seconds).');
        return;
      }

      const note = await window.electronAPI.summarizeMeetingAudio(wavBase64, durationMs, existingSegments);
      const sanitized = sanitizeMeetingNote(note);

      if (config) {
        const updatedMeetings = [sanitized, ...(config.meetings || []).filter((m) => m.id !== sanitized.id)];
        setConfig({ ...config, meetings: updatedMeetings });
        setSelectedMeeting(sanitized);
        setActiveNoteTab('summary'); // Switch to summary view on finish
        setAiAnswer(null);
        setAiQuestion('');
      }
    } catch (err: any) {
      console.error('Failed to summarize meeting:', err);
      setMeetingError(err?.message || 'Failed to generate meeting notes.');
    } finally {
      setIsGeneratingNotes(false);
    }
  };

  const cancelMeetingRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    meetingRecorderRef.current.cancel();
    setIsMeetingRecording(false);
    setIsMeetingPaused(false);
    setMeetingSeconds(0);
    meetingSecondsRef.current = 0;
    liveSegmentsRef.current = [];
  };

  const copyMeetingText = (note: MeetingNote) => {
    let text = `${note.title}\n\nSummary:\n${note.executiveSummary}\n\n`;
    if (note.sections && note.sections.length > 0) {
      note.sections.forEach((sec) => {
        text += `## ${sec.heading}\n${sec.points.map((p) => `- ${p}`).join('\n')}\n\n`;
      });
    }
    if (note.keyDecisions && note.keyDecisions.length > 0) {
      text += `Key Decisions:\n${note.keyDecisions.map((d) => `- ${d}`).join('\n')}\n\n`;
    }
    if (note.actionItems && note.actionItems.length > 0) {
      text += `Action Items:\n${note.actionItems.map((a) => `- [ ] ${a}`).join('\n')}\n\n`;
    }
    if (note.rawTranscript) {
      text += `Transcript:\n${note.rawTranscript}\n`;
    }
    navigator.clipboard.writeText(text);
    setCopiedNote(true);
    setTimeout(() => setCopiedNote(false), 2000);
  };

  const handleAskAI = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!aiQuestion.trim() || !selectedMeeting || isAskingAI) return;
    setIsAskingAI(true);
    try {
      const answer = await window.electronAPI.askMeetingAI(aiQuestion.trim(), selectedMeeting);
      setAiAnswer(answer);
    } catch (err: any) {
      console.error('AI Ask error:', err);
      setAiAnswer(`Error: ${err?.message || 'Failed to get answer'}`);
    } finally {
      setIsAskingAI(false);
    }
  };

  const toggleTask = (key: string) => {
    setCompletedTasks((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleDeleteMeetingNote = async (id: string) => {
    if (confirm('Delete this meeting note?')) {
      await window.electronAPI.deleteMeetingNote(id);
      if (config) {
        const updated = (config.meetings || []).filter((m) => m.id !== id);
        setConfig({ ...config, meetings: updated });
        if (selectedMeeting?.id === id) {
          setSelectedMeeting(updated[0] || null);
        }
        if (config.auth_token) {
          fetch('http://localhost/openscribe/api/transcripts/delete.php', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${config.auth_token}`,
            },
            body: JSON.stringify({ client_id: id }),
          }).catch((err) => console.warn('Cloud meeting delete error:', err));
        }
      }
    }
  };

  const exportMeetingMarkdown = (note: MeetingNote) => {
    const md = `# ${note.title}
Date: ${new Date(note.timestamp).toLocaleString()}
Duration: ${Math.round(note.durationMs / 60000)} minutes
Engine: ${note.provider.toUpperCase()}

---

## 📌 Executive Summary
${note.executiveSummary}

## 🎯 Key Decisions
${note.keyDecisions.map((d) => `- ${d}`).join('\n')}

## ✅ Action Items & Tasks
${note.actionItems.map((a) => `- [ ] ${a}`).join('\n')}

## 🗣️ Discussion Highlights
${note.highlights.map((h) => `- ${h}`).join('\n')}

---
Generated by OpenScribe (Free BYOK AI Voice Typing)
`;
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${note.title.toLowerCase().replace(/[^a-z0-9]/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (!config) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center text-slate-500 font-sans">
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm font-medium">Launching OpenScribe...</span>
        </div>
      </div>
    );
  }

  // First-run Registration & Authentication Gate
  if (!config.auth_token && !config.offline_byok) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <AuthModal
          onSuccess={async (token, user) => {
            const updated = await window.electronAPI.updateConfig({
              auth_token: token,
              offline_byok: false,
              user_profile: user,
            });
            setConfig(updated);
            lastCloudSyncRef.current = Date.now();
            syncWithCloud(updated, true);
          }}
          onUseOffline={async () => {
            const nextProvider: ProviderType = config.active_provider === 'cloud' ? 'gemini' : config.active_provider;
            const updated = await window.electronAPI.updateConfig({
              offline_byok: true,
              active_provider: nextProvider,
            });
            setConfig(updated);
            setActiveTab('engines');
          }}
        />
      </div>
    );
  }

  const totalWords = config.history.reduce((acc, item) => acc + (item.text.trim().split(/\s+/).length || 0), 0);
  const minutesSaved = Math.max(1, Math.round((totalWords / 40) - (totalWords / 130)));
  const filteredHistory = config.history.filter((item) =>
    item.text.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans select-none antialiased">
      {/* 1. Sleek Modern Top Bar */}
      <header className="h-14 bg-white border-b border-slate-200/80 px-5 flex items-center justify-between sticky top-0 z-30 select-none shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
        {/* Brand identity */}
        <div className="flex items-center gap-3 shrink-0">
          <img
            src={logoImg}
            alt="OpenScribe Logo"
            className="w-7 h-7 rounded-lg shadow-2xs object-contain"
          />
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm tracking-tight text-slate-900">OpenScribe</span>
            <span className="text-[10px] font-mono font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200/80 leading-none">
              BYOK
            </span>
          </div>
        </div>

        {/* Global Quick Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Quick Engine Selector */}
          <div className="relative flex items-center bg-slate-50 hover:bg-slate-100/70 border border-slate-200/80 rounded-lg h-8 px-2 transition-colors">
            <Zap className="w-3.5 h-3.5 text-teal-600 mr-1.5 shrink-0" />
            <span className="text-[11px] text-slate-400 font-medium mr-1 hidden lg:inline">Engine:</span>
            <select
              value={config.active_provider}
              onChange={(e) => updateConfig({ active_provider: e.target.value as ProviderType })}
              className="bg-transparent text-slate-800 font-semibold outline-none cursor-pointer text-xs pr-4 appearance-none"
            >
              <option value="cloud">☁️ Cloud AI (Zero-Config)</option>
              <option value="gemini">Gemini 2.5 Flash</option>
              <option value="groq">Groq Whisper Turbo</option>
              <option value="sarvam">Sarvam Indic</option>
              <option value="openai">OpenAI Whisper</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-1.5 pointer-events-none" />
          </div>

          {/* Quick Language Segmented Controller */}
          <div className="flex items-center bg-slate-100/90 p-0.5 rounded-lg border border-slate-200/60 h-8">
            <Globe className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-1 shrink-0" />
            {(['auto', 'bn', 'en', 'hi'] as LanguageCode[]).map((lang) => (
              <button
                key={lang}
                onClick={() => updateConfig({ language: lang })}
                className={`h-7 px-2 rounded-md text-[11px] font-semibold transition-all ${
                  config.language === lang
                    ? 'bg-white text-teal-800 font-bold shadow-xs border border-slate-200/60'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {lang === 'auto' ? 'Auto' : lang === 'bn' ? 'বাংলা' : lang === 'en' ? 'EN' : 'हिन्दी'}
              </button>
            ))}
          </div>

          <div className="h-4 w-[1px] bg-slate-200 mx-0.5 shrink-0"></div>

          {/* Engine Status Badge: Cloud AI vs 100% Local Keys */}
          {config.active_provider === 'cloud' ? (
            Number(config.user_profile?.cloud_credits || 0) <= 0 ? (
              <button
                type="button"
                onClick={() => window.electronAPI?.openExternal('http://localhost/openscribe/credits.php')}
                className="flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-rose-50 border border-rose-300 text-[11px] font-bold text-rose-700 whitespace-nowrap shrink-0 hover:bg-rose-100 transition-colors cursor-pointer shadow-2xs"
                title="Your Cloud Credits are exhausted ($0.00). Click to buy credits on website"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0"></span>
                <span>0 Credits (Buy Now &rarr;)</span>
              </button>
            ) : (
              <div 
                className="flex items-center gap-1.5 h-8 px-2 rounded-lg bg-teal-50 border border-teal-200/80 text-[11px] font-semibold text-teal-800 whitespace-nowrap shrink-0"
                title={`Cloud AI Active • Available Balance: $${Number(config.user_profile?.cloud_credits || 0).toFixed(2)}`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse shrink-0"></span>
                <span>Cloud AI (${Number(config.user_profile?.cloud_credits || 0).toFixed(2)})</span>
              </div>
            )
          ) : (
            <div className="flex items-center gap-1.5 h-8 px-2 rounded-lg bg-emerald-50 border border-emerald-200/70 text-[11px] font-semibold text-emerald-800 whitespace-nowrap shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
              <span>100% Local Keys</span>
            </div>
          )}

          {/* User Profile Button or Sign In */}
          {config.user_profile ? (
            <button
              onClick={() => setActiveTab('profile')}
              className={`flex items-center gap-1.5 h-8 pl-1.5 pr-2.5 rounded-lg border transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                activeTab === 'profile'
                  ? 'bg-teal-50 border-teal-300 text-teal-900 shadow-xs ring-1 ring-teal-200'
                  : 'bg-white border-slate-200/80 hover:bg-slate-50 hover:border-slate-300 text-slate-800 shadow-2xs'
              }`}
              title={`Profile: ${config.user_profile.name || 'User'} (${config.user_profile.email})`}
            >
              {config.user_profile.avatar_url ? (
                <img src={config.user_profile.avatar_url} alt="" className="w-5 h-5 rounded-full object-cover shrink-0" />
              ) : (
                <div className="w-5 h-5 rounded-full bg-gradient-to-br from-teal-500 to-indigo-600 text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                  {config.user_profile.name ? config.user_profile.name.charAt(0).toUpperCase() : 'U'}
                </div>
              )}
              <span className="text-xs font-semibold max-w-[85px] truncate">
                {config.user_profile.name ? config.user_profile.name.trim().split(/\s+/)[0] : 'Profile'}
              </span>
            </button>
          ) : (
            <button
              onClick={() => updateConfig({ offline_byok: false })}
              className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200/80 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all cursor-pointer shrink-0 shadow-2xs"
              title="Sign in to OpenScribe Cloud for cross-device sync"
            >
              <User className="w-3.5 h-3.5 text-teal-600" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </header>

      {/* 2. Workspace Body: Left Nav Rail + Main Studio */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Navigation Rail */}
        <aside className="w-56 bg-slate-50 border-r border-slate-200/80 p-3.5 flex flex-col justify-between shrink-0">
          <div className="space-y-6">
            {/* Primary Nav */}
            <div className="space-y-1">
              <button
                onClick={() => setActiveTab('dictations')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === 'dictations'
                    ? 'bg-white text-teal-800 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <Radio className="w-4 h-4 text-teal-600" />
                <span>Dictation Studio</span>
                {config.history.length > 0 && (
                  <span className="ml-auto text-[10px] px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-700 font-mono">
                    {config.history.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('notetaker')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all relative ${
                  activeTab === 'notetaker'
                    ? 'bg-white text-teal-800 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <FileText className="w-4 h-4 text-teal-600" />
                <span>Meeting Notetaker</span>
                {isMeetingRecording && (
                  <span className="ml-auto w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('style')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all relative ${
                  activeTab === 'style'
                    ? 'bg-white text-purple-900 shadow-xs border border-purple-200/80'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <Sparkles className="w-4 h-4 text-purple-600" />
                <span>Style Studio</span>
                <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded-full bg-purple-100 text-purple-700 font-bold uppercase tracking-wider">
                  New
                </span>
              </button>

              <button
                onClick={() => setActiveTab('engines')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === 'engines'
                    ? 'bg-white text-teal-800 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <Key className="w-4 h-4 text-teal-600" />
                <span>AI Providers (BYOK)</span>
              </button>

              <button
                onClick={() => setActiveTab('languages')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === 'languages'
                    ? 'bg-white text-teal-800 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <Languages className="w-4 h-4 text-teal-600" />
                <span>Multilingual & Script</span>
              </button>

              <button
                onClick={() => setActiveTab('hotkeys')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === 'hotkeys'
                    ? 'bg-white text-teal-800 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <Keyboard className="w-4 h-4 text-teal-600" />
                <span>Hotkeys & Modes</span>
              </button>

              <button
                onClick={() => setActiveTab('about')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === 'about'
                    ? 'bg-white text-teal-800 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <Info className="w-4 h-4 text-teal-600" />
                <span>Architecture & MIT</span>
              </button>

              <button
                onClick={() => setActiveTab('profile')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === 'profile'
                    ? 'bg-white text-teal-800 shadow-xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <User className="w-4 h-4 text-teal-600" />
                <span>Profile & Account</span>
              </button>
            </div>

            {/* Quick Trigger Reminder Card */}
            <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-xs font-bold text-slate-800">Quick Push-to-Talk</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Hold <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 font-mono text-[10px] font-bold text-slate-700">Right Ctrl</kbd> anywhere on your PC to voice-type into any active window.
              </p>
            </div>
          </div>

          {/* Footer note */}
          <div className="pt-3 border-t border-slate-200/80 text-[11px] text-slate-400 flex items-center justify-between">
            <span>OpenScribe v1.0.0</span>
            <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-mono text-[10px]">Free/OSS</span>
          </div>
        </aside>

        {/* Main Content Stage */}
        <main className="flex-1 bg-white overflow-y-auto p-8">
          {saveToast && (
            <div className="fixed bottom-6 right-8 z-50 bg-slate-900 text-white text-xs px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 animate-fade-in font-medium">
              <Check className="w-4 h-4 text-emerald-400" />
              <span>Configuration saved</span>
            </div>
          )}

          {/* TAB 1: DICTATIONS STUDIO */}
          {activeTab === 'dictations' && (
            <div className="max-w-3xl space-y-7">
              {/* Top Studio Stat Strip */}
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                  <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
                    <BarChart3 className="w-3.5 h-3.5 text-teal-600" />
                    <span>Total Words Transcribed</span>
                  </div>
                  <div className="text-2xl font-extrabold tracking-tight text-slate-900 mt-1">
                    {totalWords.toLocaleString()}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                  <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
                    <Clock className="w-3.5 h-3.5 text-teal-600" />
                    <span>Estimated Time Saved</span>
                  </div>
                  <div className="text-2xl font-extrabold tracking-tight text-slate-900 mt-1">
                    ~{minutesSaved} mins
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                  <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
                    <Zap className="w-3.5 h-3.5 text-teal-600" />
                    <span>Active Cloud Latency</span>
                  </div>
                  <div className="text-2xl font-extrabold tracking-tight text-slate-900 mt-1">
                    {PROVIDER_METADATA[config.active_provider].speed}
                  </div>
                </div>
              </div>

              {/* Dictations Feed Header & Search */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold tracking-tight text-slate-900">Recent Transcriptions</h2>
                    <p className="text-xs text-slate-500">Live feed of all voice inputs captured across your system.</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="relative w-56">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="Search transcriptions..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 focus:bg-white focus:border-teal-500 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 outline-none transition-all"
                      />
                    </div>

                    {config.history.length > 0 && (
                      <button
                        onClick={clearHistory}
                        className="p-1.5 rounded-xl hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-transparent hover:border-rose-200 transition-colors"
                        title="Clear history"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* History Cards Stream */}
                {filteredHistory.length === 0 ? (
                  <div className="py-16 text-center text-slate-400 text-xs border border-dashed border-slate-200 rounded-2xl">
                    No transcriptions found. Hold <kbd className="font-bold text-slate-700">Right Ctrl</kbd> to dictate anything!
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredHistory.map((item) => (
                      <div
                        key={item.id}
                        className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-slate-300 shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:shadow-xs transition-all space-y-2 group"
                      >
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-slate-500">
                              {new Date(item.timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                            </span>
                            <span>•</span>
                            <span className="uppercase text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                              {item.provider}
                            </span>
                            <span>•</span>
                            <span>{Math.round(item.durationMs / 1000)}s</span>
                          </div>

                          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => copyToClipboard(item.text, item.id)}
                              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-all"
                            >
                              {copiedId === item.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-teal-600" />
                                  <span className="text-teal-700">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>

                            <button
                              onClick={() => deleteItem(item.id)}
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <p className="text-sm leading-relaxed text-slate-800 font-normal selection:bg-teal-50 selection:text-teal-900">
                          {item.text}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: MEETING NOTETAKER STUDIO */}
          {activeTab === 'notetaker' && (
            <div className="max-w-4xl space-y-6">
              {/* Error Alert if any */}
              {meetingError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{meetingError}</span>
                </div>
              )}

              {/* ACTIVE RECORDING BANNER (Shows whether on note detail or list) */}
              {isMeetingRecording && (
                <div className="p-5 rounded-3xl bg-slate-950 text-white shadow-xl border border-slate-800 flex items-center justify-between animate-fade-in">
                  <div className="flex items-center gap-3.5">
                    <span className="relative flex h-3.5 w-3.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-rose-500"></span>
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold tracking-tight text-white">Live Meeting Recording...</span>
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 border border-rose-500/30">
                          {formatTimer(meetingSeconds)}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">Capturing microphone + meeting attendees loopback</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={cancelMeetingRecording}
                      className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-all cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={finishMeetingRecording}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-600 hover:to-emerald-600 text-white text-xs font-bold shadow-md shadow-emerald-500/20 flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Stop & Summarize</span>
                    </button>
                  </div>
                </div>
              )}

              {/* GENERATING NOTES LOADING STATE */}
              {isGeneratingNotes && (
                <div className="p-8 rounded-3xl bg-white border border-teal-200/80 shadow-md flex flex-col items-center justify-center gap-3 text-center animate-pulse">
                  <div className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">AI Secretary is Analyzing Audio</h4>
                    <p className="text-xs text-slate-500 mt-1 max-w-md">
                      Transcribing dialogue turns, identifying speakers, and generating executive summary, decisions, and task lists...
                    </p>
                  </div>
                </div>
              )}

              {/* VIEW 1: FULL NOTE DOSSIER DETAIL VIEW (Matching Wispr Flow Reference Images) */}
              {selectedMeeting ? (() => {
                const displayNote = sanitizeMeetingNote(selectedMeeting);
                return (
                <div className="space-y-6 animate-fade-in relative pb-16">
                  {/* Top Header Navigation */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
                    <button
                      onClick={() => setSelectedMeeting(null)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-all cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>All notes</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyMeetingText(displayNote)}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                        title="Copy note to clipboard"
                      >
                        {copiedNote ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
                        <span>{copiedNote ? 'Copied' : 'Share'}</span>
                      </button>

                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(window.location.href);
                          setCopiedNote(true);
                          setTimeout(() => setCopiedNote(false), 2000);
                        }}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                        title="Copy link"
                      >
                        <Link2 className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => exportMeetingMarkdown(displayNote)}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                        title="Export Markdown file"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export .md</span>
                      </button>

                      <button
                        onClick={() => handleDeleteMeetingNote(displayNote.id)}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                        title="Delete meeting"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Title and Metadata */}
                  <div className="space-y-2.5 pt-1">
                    <h1 className="text-3xl sm:text-4xl font-serif text-slate-900 dark:text-white tracking-tight leading-tight">
                      {displayNote.title || 'Event Booking Dashboard Design'}
                    </h1>
                    <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 font-medium">
                        {new Date(displayNote.timestamp).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 text-[11px] flex items-center gap-1">
                        <FolderPlus className="w-3 h-3 text-slate-400" />
                        <span>Add folder</span>
                      </span>
                    </div>
                  </div>

                  {/* Note Navigation Tabs (Wispr Flow Tabs: Transcript, + Summary) */}
                  <div className="flex items-center gap-6 border-b border-slate-200/80 dark:border-white/10 text-sm font-medium">
                    <button
                      onClick={() => setActiveNoteTab('transcript')}
                      className={`pb-2.5 transition-colors relative cursor-pointer ${
                        activeNoteTab === 'transcript'
                          ? 'text-slate-900 dark:text-white font-bold'
                          : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                      }`}
                    >
                      <span>Transcript</span>
                      {activeNoteTab === 'transcript' && (
                        <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-slate-900 dark:bg-white rounded-full"></span>
                      )}
                    </button>

                    <button
                      onClick={() => setActiveNoteTab('summary')}
                      className={`pb-2.5 transition-colors relative cursor-pointer flex items-center gap-1 ${
                        activeNoteTab === 'summary'
                          ? 'text-slate-900 dark:text-white font-bold'
                          : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                      }`}
                    >
                      <span>+ Summary</span>
                      {activeNoteTab === 'summary' && (
                        <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-slate-900 dark:bg-white rounded-full"></span>
                      )}
                    </button>
                  </div>

                  {/* TAB 1: SUMMARY TAB (Wispr Flow Image 4) */}
                  {activeNoteTab === 'summary' && (
                    <div className="space-y-6 pt-1 animate-fade-in">
                      {/* Sub-header meta bar */}
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pb-2">
                        <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
                          <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                          <span>{displayNote.readTimeMinutes || 1} MIN READ</span>
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              const query = prompt('Search inside summary:');
                              if (query) (window as any).find?.(query);
                            }}
                            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10"
                            title="Search"
                          >
                            <Search className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => copyMeetingText(displayNote)}
                            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10"
                            title="Copy summary"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Lead Executive Summary Paragraph (Bold & Clean) */}
                      <div className="text-base font-semibold text-slate-900 dark:text-slate-100 leading-relaxed font-sans">
                        {displayNote.executiveSummary}
                      </div>

                      {/* Thematic Sections & Points (Wispr Flow Structured Bullets) */}
                      {displayNote.sections && displayNote.sections.length > 0 ? (
                        <div className="space-y-6 pt-1">
                          {displayNote.sections.map((sec, idx) => (
                            <div key={idx} className="space-y-2.5">
                              <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                                {sec.heading}
                              </h3>
                              <ul className="space-y-2 text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                                {sec.points.map((pt, pIdx) => {
                                  // Handle sub-bullets cleanly
                                  const subLines = pt.split('\n').filter((l) => l.trim().length > 0);
                                  return (
                                    <li key={pIdx} className="space-y-1">
                                      <div className="flex items-start gap-2.5">
                                        <span className="text-slate-400 mt-1.5 shrink-0 text-xs">•</span>
                                        <span>{subLines[0]}</span>
                                      </div>
                                      {subLines.slice(1).map((sub, sIdx) => (
                                        <div key={sIdx} className="flex items-start gap-2.5 pl-6 text-slate-600 dark:text-slate-400 text-xs">
                                          <span className="text-slate-400 shrink-0 mt-0.5">▪️</span>
                                          <span>{sub.replace(/^[▪️\-*•\s]+/, '')}</span>
                                        </div>
                                      ))}
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          ))}
                        </div>
                      ) : null}

                      {/* Key Decisions */}
                      {displayNote.keyDecisions && displayNote.keyDecisions.length > 0 && (
                        <div className="p-5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 space-y-2.5">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span>Key Decisions Agreed</span>
                          </div>
                          <ul className="space-y-1.5">
                            {displayNote.keyDecisions.map((dec, i) => (
                              <li key={i} className="text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0"></span>
                                <span>{dec}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Action Items */}
                      {displayNote.actionItems && displayNote.actionItems.length > 0 && (
                        <div className="p-5 rounded-2xl bg-amber-50/40 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30 space-y-2.5">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                            <ListTodo className="w-4 h-4 text-amber-600" />
                            <span>Action Items & Tasks</span>
                          </div>
                          <ul className="space-y-2">
                            {displayNote.actionItems.map((action, i) => {
                              const isDone = completedTasks[`${displayNote.id}-${i}`];
                              return (
                                <li
                                  key={i}
                                  onClick={() => toggleTask(`${displayNote.id}-${i}`)}
                                  className="text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5 cursor-pointer hover:text-slate-900 dark:hover:text-white select-none"
                                >
                                  {isDone ? (
                                    <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                  ) : (
                                    <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                                  )}
                                  <span className={isDone ? 'line-through text-slate-400' : ''}>{action}</span>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}

                      {/* Discussion Highlights */}
                      {displayNote.highlights && displayNote.highlights.length > 0 && (
                        <div className="p-5 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/30 space-y-2.5">
                          <h4 className="text-xs font-bold text-purple-800 dark:text-purple-300 uppercase tracking-wider">Key Highlights</h4>
                          <div className="flex flex-wrap gap-2">
                            {displayNote.highlights.map((h, i) => (
                              <span
                                key={i}
                                className="px-3 py-1 rounded-xl bg-white dark:bg-purple-900/40 text-purple-700 dark:text-purple-200 text-xs font-medium border border-purple-200/60 dark:border-purple-800/40"
                              >
                                {h}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 2: TRANSCRIPT TAB (Wispr Flow Image 3) */}
                  {activeNoteTab === 'transcript' && (
                    <div className="space-y-4 pt-1 animate-fade-in">
                      {/* Sub-header meta bar */}
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-100 dark:border-white/5">
                        <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300 font-mono text-[11px]">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            {displayNote.speakersCount || 2} SPEAKERS ·{' '}
                            {Math.round(displayNote.durationMs / 60000)}:
                            {Math.floor((displayNote.durationMs % 60000) / 1000)
                              .toString()
                              .padStart(2, '0')}
                          </span>
                        </span>

                        <div className="flex items-center gap-2">
                          <div className="relative">
                            <input
                              type="text"
                              value={transcriptSearch}
                              onChange={(e) => setTranscriptSearch(e.target.value)}
                              placeholder="Search transcript..."
                              className="px-2.5 py-1 text-xs bg-slate-100 dark:bg-white/10 rounded-lg text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none w-36"
                            />
                            <Search className="w-3 h-3 text-slate-400 absolute right-2 top-2" />
                          </div>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(displayNote.rawTranscript || '');
                              setCopiedNote(true);
                              setTimeout(() => setCopiedNote(false), 2000);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10"
                            title="Copy transcript"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Speaker dialogue turns (Wispr Flow Style) */}
                      {displayNote.transcriptSegments && displayNote.transcriptSegments.length > 0 ? (
                        <div className="space-y-5 pt-2">
                          {displayNote.transcriptSegments
                            .filter(
                              (seg) =>
                                !transcriptSearch ||
                                seg.text.toLowerCase().includes(transcriptSearch.toLowerCase()) ||
                                seg.speaker.toLowerCase().includes(transcriptSearch.toLowerCase())
                            )
                            .map((seg, sIdx) => {
                              const isSelf = seg.speaker.toLowerCase().includes('you') || sIdx % 2 === 0;
                              return (
                                <div key={sIdx} className="space-y-1.5 group">
                                  <div className="flex items-center gap-2 text-xs font-semibold">
                                    <span className={isSelf ? 'text-purple-700 dark:text-purple-400' : 'text-emerald-700 dark:text-emerald-400 flex items-center gap-1'}>
                                      {!isSelf && <span className="text-[10px]">▷</span>}
                                      {seg.speaker}
                                    </span>
                                    {seg.timeOffset && (
                                      <span className="text-[10px] text-slate-400 font-mono">
                                        {seg.timeOffset}
                                      </span>
                                    )}
                                  </div>

                                  <div
                                    className={`p-4 rounded-2xl text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-100 border transition-all relative ${
                                      isSelf
                                        ? 'bg-purple-50/40 dark:bg-purple-950/20 border-purple-100/70 dark:border-purple-900/40'
                                        : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200/60 dark:border-white/5'
                                    }`}
                                  >
                                    <p className="whitespace-pre-wrap">{seg.text}</p>

                                    {/* Action icons on hover */}
                                    <div className="absolute right-3 bottom-2.5 opacity-0 group-hover:opacity-100 flex items-center gap-1.5 transition-opacity bg-white/80 dark:bg-slate-800/80 backdrop-blur px-2 py-0.5 rounded-lg border border-slate-200 dark:border-white/10">
                                      <button
                                        onClick={() => {
                                          navigator.clipboard.writeText(seg.text);
                                          setCopiedNote(true);
                                          setTimeout(() => setCopiedNote(false), 2000);
                                        }}
                                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
                                        title="Copy"
                                      >
                                        <Copy className="w-3 h-3" />
                                      </button>
                                      <button
                                        onClick={() => {
                                          const newText = prompt('Edit speech turn:', seg.text);
                                          if (newText !== null && selectedMeeting) {
                                            const updatedSegments = [...(displayNote.transcriptSegments || [])];
                                            updatedSegments[sIdx] = { ...updatedSegments[sIdx], text: newText };
                                            setSelectedMeeting({
                                              ...displayNote,
                                              transcriptSegments: updatedSegments,
                                              rawTranscript: updatedSegments.map((s) => `${s.speaker}: ${s.text}`).join('\n\n'),
                                            });
                                          }
                                        }}
                                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
                                        title="Edit"
                                      >
                                        <Edit3 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                        </div>
                      ) : (
                        /* Fallback to rawTranscript paragraphs */
                        <div className="space-y-3 pt-2">
                          {(displayNote.rawTranscript || 'No transcript available for this meeting.')
                            .split('\n\n')
                            .filter((p) => p.trim() !== '')
                            .map((para, pIdx) => (
                              <div key={pIdx} className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10 text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                                {para}
                              </div>
                            ))}
                        </div>
                      )}

                      {/* LIVE RECORDING ACTIVE PULSE CARD */}
                      {isMeetingRecording && (
                        <div className="p-4 rounded-2xl bg-slate-900 text-white flex items-center justify-between shadow-lg border border-slate-800 animate-pulse mt-4">
                          <div className="flex items-center gap-3">
                            <span className="relative flex h-3 w-3">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500"></span>
                            </span>
                            <div>
                              <span className="text-xs font-bold text-white">Live Audio Transcribing...</span>
                              <p className="text-[11px] text-slate-400">Notes & speech turns appear continuously above</p>
                            </div>
                          </div>
                          <span className="font-mono text-xs text-rose-300 bg-rose-500/20 px-2.5 py-0.5 rounded-md border border-rose-500/30">
                            {formatTimer(meetingSeconds)}
                          </span>
                        </div>
                      )}

                      <div ref={transcriptEndRef} />
                    </div>
                  )}

                  {/* STICKY BOTTOM DOCKED BAR (Wispr Flow Image 3 & 4) */}
                  <div className="sticky bottom-4 pt-4 flex flex-col gap-2 z-20">
                    {/* AI Answer Card */}
                    {aiAnswer && (
                      <div className="p-4 rounded-2xl bg-white dark:bg-[#0B0D13] border border-teal-200 dark:border-teal-500/30 shadow-xl space-y-2 animate-fade-in">
                        <div className="flex items-center justify-between text-xs font-bold text-teal-700 dark:text-teal-400">
                          <span className="flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            AI Assistant
                          </span>
                          <button
                            onClick={() => setAiAnswer(null)}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">{aiAnswer}</p>
                      </div>
                    )}

                    {/* Bottom Floating Controller Pill */}
                    <div className="p-2 rounded-full bg-white/95 dark:bg-[#0E1117]/95 backdrop-blur-xl border border-slate-200/90 dark:border-white/10 shadow-xl flex items-center gap-2">
                      {isMeetingRecording ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isMeetingPaused ? (
                            <button
                              onClick={resumeMeetingRecording}
                              className="px-3.5 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                              title="Resume Recording"
                            >
                              <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                              <span>Resume</span>
                            </button>
                          ) : (
                            <button
                              onClick={pauseMeetingRecording}
                              className="px-3.5 py-1.5 rounded-full bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                              title="Pause Recording"
                            >
                              <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                              <span>Pause</span>
                            </button>
                          )}

                          <button
                            onClick={finishMeetingRecording}
                            className="px-3.5 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                            title="Stop and generate final meeting dossier"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>Stop & Summarize</span>
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={startMeetingRecording}
                          className="px-4 py-2 rounded-full bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-800 dark:text-white text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer"
                          title="Start recording meeting audio"
                        >
                          <div className="w-2.5 h-2.5 rounded-full border-2 border-teal-600 flex items-center justify-center">
                            <div className="w-1 h-1 rounded-full bg-teal-600"></div>
                          </div>
                          <span>Resume</span>
                        </button>
                      )}

                      <form onSubmit={handleAskAI} className="flex-1 flex items-center gap-2 pr-1">
                        <input
                          type="text"
                          value={aiQuestion}
                          onChange={(e) => setAiQuestion(e.target.value)}
                          placeholder="Ask anything, or type / for Skills (e.g. কী সিদ্ধান্ত নেওয়া হয়েছিল?)..."
                          className="flex-1 px-3 py-1.5 text-xs bg-transparent text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!aiQuestion.trim() || isAskingAI}
                          className="px-3.5 py-1.5 rounded-full bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1 transition-all cursor-pointer shrink-0"
                        >
                          {isAskingAI ? (
                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          ) : (
                            <Sparkles className="w-3 h-3" />
                          )}
                          <span>Ask</span>
                        </button>
                      </form>
                    </div>
                  </div>
                </div>
                );
              })() : (
                /* VIEW 2: ALL MEETINGS OVERVIEW (Wispr Flow Past Notes List) */
                <div className="space-y-6 animate-fade-in">
                  {/* Top Header Row with Record & Auto-detect */}
                  <div className="flex items-center justify-between pb-1">
                    <div>
                      <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Notetaker</h2>
                    </div>

                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={config.auto_detect_meetings}
                          onChange={(e) => updateConfig({ auto_detect_meetings: e.target.checked })}
                          className="w-3.5 h-3.5 text-teal-600 rounded"
                        />
                        <span>Auto-detect calls</span>
                      </label>

                      {!isMeetingRecording && !isGeneratingNotes && (
                        <button
                          onClick={startMeetingRecording}
                          className="px-3.5 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-sm"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Record</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Sub-Tabs: Past notes | Shared with me | Folders (Wispr Flow Screenshot) */}
                  <div className="flex items-center justify-between border-b border-slate-200/90 dark:border-white/10 text-sm font-medium pt-1 pb-0">
                    <div className="flex items-center gap-7">
                      <button
                        onClick={() => setOverviewTab('past')}
                        className={`pb-3 relative transition-colors cursor-pointer ${
                          overviewTab === 'past'
                            ? 'text-slate-900 dark:text-white font-bold'
                            : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200'
                        }`}
                      >
                        <span>Past notes</span>
                        {overviewTab === 'past' && (
                          <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-slate-900 dark:bg-white rounded-full"></span>
                        )}
                      </button>

                      <button
                        onClick={() => setOverviewTab('shared')}
                        className={`pb-3 relative transition-colors cursor-pointer ${
                          overviewTab === 'shared'
                            ? 'text-slate-900 dark:text-white font-bold'
                            : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200'
                        }`}
                      >
                        <span>Shared with me</span>
                        {overviewTab === 'shared' && (
                          <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-slate-900 dark:bg-white rounded-full"></span>
                        )}
                      </button>

                      <button
                        onClick={() => setOverviewTab('folders')}
                        className={`pb-3 relative transition-colors cursor-pointer ${
                          overviewTab === 'folders'
                            ? 'text-slate-900 dark:text-white font-bold'
                            : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200'
                        }`}
                      >
                        <span>Folders</span>
                        {overviewTab === 'folders' && (
                          <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-slate-900 dark:bg-white rounded-full"></span>
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-2 pb-2">
                      {showOverviewSearch ? (
                        <div className="relative flex items-center animate-fade-in">
                          <input
                            type="text"
                            value={overviewSearch}
                            onChange={(e) => setOverviewSearch(e.target.value)}
                            placeholder="Search notes..."
                            autoFocus
                            className="text-xs bg-slate-100 dark:bg-white/10 rounded-xl px-3 py-1.5 pr-7 text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none w-44"
                          />
                          <button
                            onClick={() => {
                              setShowOverviewSearch(false);
                              setOverviewSearch('');
                            }}
                            className="absolute right-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setShowOverviewSearch(true)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                          title="Search notes"
                        >
                          <Search className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Past notes tab content (Matching Wispr Flow grouped by date) */}
                  {overviewTab === 'past' && (() => {
                    const filtered = (config.meetings || []).filter((m) => {
                      if (!overviewSearch.trim()) return true;
                      const q = overviewSearch.toLowerCase();
                      return (
                        (m.title || '').toLowerCase().includes(q) ||
                        (m.executiveSummary || '').toLowerCase().includes(q) ||
                        (m.rawTranscript || '').toLowerCase().includes(q)
                      );
                    });

                    // Group by date label
                    const groups: { dateLabel: string; notes: MeetingNote[] }[] = [];
                    filtered.forEach((m) => {
                      const label = formatNoteDateGroup(m.timestamp);
                      const found = groups.find((g) => g.dateLabel === label);
                      if (found) {
                        found.notes.push(m);
                      } else {
                        groups.push({ dateLabel: label, notes: [m] });
                      }
                    });

                    if (groups.length === 0) {
                      return (
                        <div className="p-12 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-white/10 rounded-3xl">
                          {overviewSearch
                            ? 'No notes match your search.'
                            : 'No meeting notes recorded yet. Click "Record" above to capture your first meeting!'}
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-6 pt-2">
                        {groups.map((group) => (
                          <div key={group.dateLabel} className="space-y-1.5">
                            {/* Date Group Header (e.g. SUN, NOV 22) */}
                            <h3 className="text-[11px] font-bold text-slate-400 dark:text-slate-500 tracking-wider uppercase px-2 mb-2">
                              {group.dateLabel}
                            </h3>

                            {/* Meeting list items */}
                            <div className="space-y-1">
                              {group.notes.map((m) => {
                                const note = sanitizeMeetingNote(m);
                                return (
                                  <div
                                    key={note.id}
                                    onClick={() => {
                                      setSelectedMeeting(note);
                                      setActiveNoteTab('summary');
                                    }}
                                    className="flex items-center justify-between p-3 px-4 rounded-2xl hover:bg-stone-100/80 dark:hover:bg-white/5 transition-all cursor-pointer group"
                                  >
                                    <div className="flex items-center gap-3.5 min-w-0">
                                      <div className="w-10 h-10 rounded-xl bg-stone-100 dark:bg-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 shrink-0">
                                        <FileText className="w-4 h-4 stroke-[1.8]" />
                                      </div>
                                      <div className="min-w-0">
                                        <h4 className="text-sm font-medium text-slate-800 dark:text-slate-100 group-hover:text-slate-900 dark:group-hover:text-white truncate">
                                          {note.title || 'Untitled'}
                                        </h4>
                                        <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 font-sans">
                                          {formatNoteTime(note.timestamp)}
                                        </p>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2.5 shrink-0">
                                      <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 px-2 py-0.5 rounded-md bg-slate-50 dark:bg-white/5">
                                        {Math.round(note.durationMs / 60000)}m
                                      </span>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleDeleteMeetingNote(note.id);
                                        }}
                                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all cursor-pointer"
                                        title="Delete note"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}

                  {/* Shared with me tab content */}
                  {overviewTab === 'shared' && (
                    <div className="p-12 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-white/10 rounded-3xl space-y-2">
                      <Users className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
                      <p className="font-semibold text-slate-600 dark:text-slate-300">Shared with me</p>
                      <p>Meeting notes and transcripts shared with you by team members will appear here.</p>
                    </div>
                  )}

                  {/* Folders tab content */}
                  {overviewTab === 'folders' && (
                    <div className="p-12 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-white/10 rounded-3xl space-y-2">
                      <FolderPlus className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
                      <p className="font-semibold text-slate-600 dark:text-slate-300">Folders</p>
                      <p>Create folders to organize client calls, sprint reviews, and 1-on-1s.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB: STYLE STUDIO (Wispr Pro Style Formatting) */}
          {activeTab === 'style' && (
            <div className="max-w-4xl space-y-7 animate-fade-in">
              {/* Header Title */}
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">Style</h1>
              </div>

              {/* Sub-Tabs Row */}
              <div className="flex items-center gap-7 border-b border-slate-200 text-sm font-medium">
                <button
                  onClick={() => setStyleCategory('personal')}
                  className={`pb-3 relative transition-colors cursor-pointer ${
                    styleCategory === 'personal'
                      ? 'text-slate-900 font-bold border-b-2 border-slate-900 -mb-[1px]'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Personal messages
                </button>

                <button
                  onClick={() => setStyleCategory('work')}
                  className={`pb-3 relative transition-colors cursor-pointer ${
                    styleCategory === 'work'
                      ? 'text-slate-900 font-bold border-b-2 border-slate-900 -mb-[1px]'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Work messages
                </button>

                <button
                  onClick={() => setStyleCategory('email')}
                  className={`pb-3 relative transition-colors cursor-pointer ${
                    styleCategory === 'email'
                      ? 'text-slate-900 font-bold border-b-2 border-slate-900 -mb-[1px]'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Email
                </button>

                <button
                  onClick={() => setStyleCategory('other')}
                  className={`pb-3 relative transition-colors cursor-pointer ${
                    styleCategory === 'other'
                      ? 'text-slate-900 font-bold border-b-2 border-slate-900 -mb-[1px]'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Other
                </button>

                <button
                  onClick={() => setStyleCategory('cleanup')}
                  className={`pb-3 relative flex items-center gap-1.5 transition-colors cursor-pointer ${
                    styleCategory === 'cleanup'
                      ? 'text-slate-900 font-bold border-b-2 border-slate-900 -mb-[1px]'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span>Auto cleanup</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 tracking-wide uppercase">
                    Beta
                  </span>
                </button>
              </div>

              {/* Banner Area (matching the dark glossy card with app icons) */}
              <div className="rounded-2xl bg-gradient-to-r from-[#171A21] via-[#1C202B] to-[#12141C] text-white p-6 shadow-xl border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-5 relative overflow-hidden">
                <div className="space-y-1 z-10">
                  <h3 className="text-xl font-serif sm:text-2xl font-normal tracking-tight text-white/95">
                    {styleCategory === 'personal' && 'This style applies in personal messengers'}
                    {styleCategory === 'work' && 'This style applies in work messaging apps'}
                    {styleCategory === 'email' && 'This style applies in email clients'}
                    {styleCategory === 'other' && 'This style applies in notes, docs & other apps'}
                    {styleCategory === 'cleanup' && 'Smart Vocal Cleanup & Disfluency Removal'}
                  </h3>
                  <p className="text-xs text-white/60">
                    {styleCategory === 'personal' && 'Style formatting only applies in English. More languages coming soon.'}
                    {styleCategory === 'work' && 'Optimized for fast team alignment in Slack, Teams, and workplace chats.'}
                    {styleCategory === 'email' && 'Polished formatting for Gmail, Outlook, Apple Mail, and Superhuman.'}
                    {styleCategory === 'other' && 'Default formatting across Notion, Google Docs, Obsidian, and code editors.'}
                    {styleCategory === 'cleanup' && 'Removes verbal stumbles, filler words, and awkward pauses in real-time.'}
                  </p>
                </div>

                {/* App icons group on the right */}
                <div className="flex items-center -space-x-1.5 shrink-0 z-10">
                  {styleCategory === 'personal' && (
                    <>
                      {/* WhatsApp */}
                      <div className="w-9 h-9 rounded-full bg-[#25D366] flex items-center justify-center shadow-md ring-2 ring-[#171A21] text-white" title="WhatsApp">
                        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm5.79 14c-.24.68-1.2 1.24-1.66 1.28-.42.04-.97.16-3.15-.74-2.62-1.08-4.29-3.76-4.42-3.94-.13-.17-1.06-1.41-1.06-2.69s.67-1.9 1-2.16c.26-.26.56-.32.75-.32.19 0 .37.01.53.02.17.01.4-.06.63.48.24.57.81 1.98.88 2.13.07.15.12.33.02.53-.1.2-.15.32-.3.5-.15.17-.31.39-.45.52-.15.15-.31.32-.13.62.17.3 1.01 1.66 2.18 2.7 1.49 1.33 2.75 1.74 3.05 1.89.3.15.48.13.66-.08.18-.21.78-.91.99-1.22.21-.31.42-.26.7-.16.29.1 1.83.86 2.14 1.02.32.15.53.23.61.37.08.13.08.77-.16 1.45z"/>
                        </svg>
                      </div>
                      {/* Telegram */}
                      <div className="w-9 h-9 rounded-full bg-[#229ED9] flex items-center justify-center shadow-md ring-2 ring-[#171A21] text-white" title="Telegram">
                        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 0 0-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.75-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .34z"/>
                        </svg>
                      </div>
                      {/* Discord */}
                      <div className="w-9 h-9 rounded-full bg-[#5865F2] flex items-center justify-center shadow-md ring-2 ring-[#171A21] text-white" title="Discord">
                        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                          <path d="M19.27 5.33C17.94 4.71 16.5 4.26 15 4a.09.09 0 0 0-.07.03c-.18.33-.39.76-.53 1.09a16.09 16.09 0 0 0-4.8 0c-.14-.34-.35-.76-.54-1.09-.01-.02-.04-.03-.07-.03-1.5.26-2.93.71-4.27 1.33-.01 0-.02.01-.03.02-2.72 4.07-3.47 8.03-3.1 11.95 0 .02.01.04.03.05 1.8 1.32 3.53 2.12 5.24 2.65.03.01.06 0 .07-.02.4-.55.76-1.13 1.07-1.74.02-.04 0-.08-.04-.09-.57-.22-1.11-.48-1.64-.78-.04-.02-.04-.08-.01-.11.11-.08.22-.17.33-.25.02-.02.05-.02.07-.01 3.44 1.57 7.15 1.57 10.55 0 .02-.01.05-.01.07.01.11.09.22.17.33.26.04.03.04.09-.01.11-.52.31-1.07.56-1.64.78-.04.01-.05.06-.04.09.32.61.68 1.19 1.07 1.74.03.01.06.02.09.02 1.72-.53 3.45-1.33 5.25-2.65.02-.01.03-.03.03-.05.44-4.53-.73-8.46-3.1-11.95-.01-.01-.02-.02-.04-.02zM8.52 14.91c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.84 2.12-1.89 2.12zm6.97 0c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.83 2.12-1.89 2.12z"/>
                        </svg>
                      </div>
                      {/* Instagram */}
                      <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] flex items-center justify-center shadow-md ring-2 ring-[#171A21] text-white" title="Instagram">
                        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                        </svg>
                      </div>
                    </>
                  )}
                  {styleCategory === 'work' && (
                    <>
                      <div className="w-9 h-9 rounded-full bg-[#4A154B] flex items-center justify-center shadow-md ring-2 ring-[#171A21] text-white font-black text-xs" title="Slack">#</div>
                      <div className="w-9 h-9 rounded-full bg-[#5059C9] flex items-center justify-center shadow-md ring-2 ring-[#171A21] text-white font-bold text-xs" title="Teams">T</div>
                      <div className="w-9 h-9 rounded-full bg-[#00AFF0] flex items-center justify-center shadow-md ring-2 ring-[#171A21] text-white font-bold text-xs" title="Skype">S</div>
                      <div className="w-9 h-9 rounded-full bg-[#2D8CFF] flex items-center justify-center shadow-md ring-2 ring-[#171A21] text-white font-bold text-xs" title="Zoom">Z</div>
                    </>
                  )}
                  {styleCategory === 'email' && (
                    <>
                      <div className="w-9 h-9 rounded-full bg-[#EA4335] flex items-center justify-center shadow-md ring-2 ring-[#171A21] text-white font-bold text-xs" title="Gmail">M</div>
                      <div className="w-9 h-9 rounded-full bg-[#0078D4] flex items-center justify-center shadow-md ring-2 ring-[#171A21] text-white font-bold text-xs" title="Outlook">O</div>
                      <div className="w-9 h-9 rounded-full bg-[#1A73E8] flex items-center justify-center shadow-md ring-2 ring-[#171A21] text-white font-bold text-xs" title="Apple Mail">@</div>
                    </>
                  )}
                  {styleCategory === 'other' && (
                    <>
                      <div className="w-9 h-9 rounded-full bg-slate-900 flex items-center justify-center shadow-md ring-2 ring-[#171A21] text-white font-bold text-xs" title="Notion">N</div>
                      <div className="w-9 h-9 rounded-full bg-[#4285F4] flex items-center justify-center shadow-md ring-2 ring-[#171A21] text-white font-bold text-xs" title="Docs">D</div>
                      <div className="w-9 h-9 rounded-full bg-[#7C3AED] flex items-center justify-center shadow-md ring-2 ring-[#171A21] text-white font-bold text-xs" title="Obsidian">O</div>
                      <div className="w-9 h-9 rounded-full bg-[#007ACC] flex items-center justify-center shadow-md ring-2 ring-[#171A21] text-white font-bold text-xs" title="VS Code">&lt;/&gt;</div>
                    </>
                  )}
                  {styleCategory === 'cleanup' && (
                    <div className="w-9 h-9 rounded-full bg-purple-600 flex items-center justify-center shadow-md ring-2 ring-[#171A21] text-white">
                      <Sparkles className="w-4 h-4" />
                    </div>
                  )}
                  <div className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 flex items-center justify-center text-white/80 font-bold text-base cursor-pointer transition-colors shadow-md ring-2 ring-[#171A21]">
                    +
                  </div>
                </div>
              </div>

              {/* Category Presets / Cards */}
              {styleCategory === 'personal' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {/* Card 1: Formal. */}
                  <div
                    onClick={() => updateConfig({ styles: { ...(config.styles || { work: 'professional', email: 'semi_formal', other: 'standard', autoCleanup: { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true } }), personal: 'formal' } })}
                    className={`rounded-2xl p-5 flex flex-col justify-between space-y-4 cursor-pointer transition-all bg-white ${
                      (config.styles?.personal || 'casual') === 'formal'
                        ? 'border-2 border-purple-500 shadow-md shadow-purple-500/10'
                        : 'border border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Formal.</h4>
                      <p className="text-xs text-slate-500 mt-0.5">Caps + Punctuation</p>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 min-h-[105px] flex flex-col justify-between relative">
                      <p className="text-xs text-slate-700 leading-relaxed font-sans pr-6">
                        Hey, are you free for lunch tomorrow? Let's do 12 if that works for you.
                      </p>
                      <div className="self-end mt-2">
                        <div className="w-7 h-7 rounded-full bg-[#EDE9FE] text-[#7E22CE] font-bold text-xs flex items-center justify-center shadow-2xs">
                          J
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Casual */}
                  <div
                    onClick={() => updateConfig({ styles: { ...(config.styles || { work: 'professional', email: 'semi_formal', other: 'standard', autoCleanup: { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true } }), personal: 'casual' } })}
                    className={`rounded-2xl p-5 flex flex-col justify-between space-y-4 cursor-pointer transition-all bg-white ${
                      (config.styles?.personal || 'casual') === 'casual'
                        ? 'border-2 border-purple-500 shadow-md shadow-purple-500/10'
                        : 'border border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Casual</h4>
                      <p className="text-xs text-slate-500 mt-0.5">Caps + Less punctuation</p>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 min-h-[105px] flex flex-col justify-between relative">
                      <p className="text-xs text-slate-700 leading-relaxed font-sans pr-6">
                        Hey are you free for lunch tomorrow? Let's do 12 if that works for you
                      </p>
                      <div className="self-end mt-2">
                        <div className="w-7 h-7 rounded-full bg-[#FCE7F3] text-[#BE185D] font-bold text-xs flex items-center justify-center shadow-2xs">
                          J
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card 3: very casual */}
                  <div
                    onClick={() => updateConfig({ styles: { ...(config.styles || { work: 'professional', email: 'semi_formal', other: 'standard', autoCleanup: { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true } }), personal: 'very_casual' } })}
                    className={`rounded-2xl p-5 flex flex-col justify-between space-y-4 cursor-pointer transition-all bg-white ${
                      (config.styles?.personal || 'casual') === 'very_casual'
                        ? 'border-2 border-purple-500 shadow-md shadow-purple-500/10'
                        : 'border border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 lowercase">very casual</h4>
                      <p className="text-xs text-slate-500 mt-0.5">No Caps + Less punctuation</p>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 min-h-[105px] flex flex-col justify-between relative">
                      <p className="text-xs text-slate-700 leading-relaxed font-sans pr-6">
                        hey are you free for lunch tomorrow? let's do 12 if that works for you
                      </p>
                      <div className="self-end mt-2">
                        <div className="w-7 h-7 rounded-full bg-[#831843] text-white font-bold text-xs flex items-center justify-center shadow-2xs">
                          J
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Work messages Presets */}
              {styleCategory === 'work' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div
                    onClick={() => updateConfig({ styles: { ...(config.styles || { personal: 'casual', email: 'semi_formal', other: 'standard', autoCleanup: { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true } }), work: 'professional' } })}
                    className={`rounded-2xl p-5 flex flex-col justify-between space-y-4 cursor-pointer transition-all bg-white ${
                      (config.styles?.work || 'professional') === 'professional'
                        ? 'border-2 border-purple-500 shadow-md shadow-purple-500/10'
                        : 'border border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Professional</h4>
                      <p className="text-xs text-slate-500 mt-0.5">Full Caps & Clear Grammar</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 min-h-[105px] flex flex-col justify-between">
                      <p className="text-xs text-slate-700 leading-relaxed font-sans">
                        Please review the updated project proposal before tomorrow's team sync.
                      </p>
                      <div className="self-end mt-2">
                        <div className="w-7 h-7 rounded-full bg-[#E0E7FF] text-[#4338CA] font-bold text-xs flex items-center justify-center shadow-2xs">P</div>
                      </div>
                    </div>
                  </div>

                  <div
                    onClick={() => updateConfig({ styles: { ...(config.styles || { personal: 'casual', email: 'semi_formal', other: 'standard', autoCleanup: { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true } }), work: 'action_oriented' } })}
                    className={`rounded-2xl p-5 flex flex-col justify-between space-y-4 cursor-pointer transition-all bg-white ${
                      (config.styles?.work || 'professional') === 'action_oriented'
                        ? 'border-2 border-purple-500 shadow-md shadow-purple-500/10'
                        : 'border border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Action-Oriented</h4>
                      <p className="text-xs text-slate-500 mt-0.5">Concise Bulleted Directness</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 min-h-[105px] flex flex-col justify-between">
                      <p className="text-xs text-slate-700 leading-relaxed font-sans whitespace-pre-line">
                        {"Updated the proposal:\n• Slide deck completed\n• Budget sheet verified"}
                      </p>
                      <div className="self-end mt-2">
                        <div className="w-7 h-7 rounded-full bg-[#CCFBF1] text-[#0F766E] font-bold text-xs flex items-center justify-center shadow-2xs">A</div>
                      </div>
                    </div>
                  </div>

                  <div
                    onClick={() => updateConfig({ styles: { ...(config.styles || { personal: 'casual', email: 'semi_formal', other: 'standard', autoCleanup: { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true } }), work: 'casual_work' } })}
                    className={`rounded-2xl p-5 flex flex-col justify-between space-y-4 cursor-pointer transition-all bg-white ${
                      (config.styles?.work || 'professional') === 'casual_work'
                        ? 'border-2 border-purple-500 shadow-md shadow-purple-500/10'
                        : 'border border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Casual Work</h4>
                      <p className="text-xs text-slate-500 mt-0.5">Friendly Slack Chat Style</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 min-h-[105px] flex flex-col justify-between">
                      <p className="text-xs text-slate-700 leading-relaxed font-sans">
                        Hey team, proposal is updated! Let me know if you need any changes
                      </p>
                      <div className="self-end mt-2">
                        <div className="w-7 h-7 rounded-full bg-[#D1FAE5] text-[#047857] font-bold text-xs flex items-center justify-center shadow-2xs">C</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Email Presets */}
              {styleCategory === 'email' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div
                    onClick={() => updateConfig({ styles: { ...(config.styles || { personal: 'casual', work: 'professional', other: 'standard', autoCleanup: { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true } }), email: 'formal_business' } })}
                    className={`rounded-2xl p-5 flex flex-col justify-between space-y-4 cursor-pointer transition-all bg-white ${
                      (config.styles?.email || 'semi_formal') === 'formal_business'
                        ? 'border-2 border-purple-500 shadow-md shadow-purple-500/10'
                        : 'border border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Formal Business</h4>
                      <p className="text-xs text-slate-500 mt-0.5">Greeting, Paragraphs & Sign-off</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 min-h-[105px] flex flex-col justify-between">
                      <p className="text-xs text-slate-700 leading-relaxed font-sans whitespace-pre-line">
                        {"Hi Team,\n\nPlease find attached the project summary.\n\nBest regards,\nOpenScribe"}
                      </p>
                      <div className="self-end mt-2">
                        <div className="w-7 h-7 rounded-full bg-[#FEF3C7] text-[#B45309] font-bold text-xs flex items-center justify-center shadow-2xs">B</div>
                      </div>
                    </div>
                  </div>

                  <div
                    onClick={() => updateConfig({ styles: { ...(config.styles || { personal: 'casual', work: 'professional', other: 'standard', autoCleanup: { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true } }), email: 'semi_formal' } })}
                    className={`rounded-2xl p-5 flex flex-col justify-between space-y-4 cursor-pointer transition-all bg-white ${
                      (config.styles?.email || 'semi_formal') === 'semi_formal'
                        ? 'border-2 border-purple-500 shadow-md shadow-purple-500/10'
                        : 'border border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Semi-Formal</h4>
                      <p className="text-xs text-slate-500 mt-0.5">Quick Direct Professional Email</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 min-h-[105px] flex flex-col justify-between">
                      <p className="text-xs text-slate-700 leading-relaxed font-sans whitespace-pre-line">
                        {"Hi Alex,\n\nFollowing up on our call. Let's sync Thursday afternoon.\n\nThanks!"}
                      </p>
                      <div className="self-end mt-2">
                        <div className="w-7 h-7 rounded-full bg-[#E0F2FE] text-[#0369A1] font-bold text-xs flex items-center justify-center shadow-2xs">S</div>
                      </div>
                    </div>
                  </div>

                  <div
                    onClick={() => updateConfig({ styles: { ...(config.styles || { personal: 'casual', work: 'professional', other: 'standard', autoCleanup: { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true } }), email: 'bulleted' } })}
                    className={`rounded-2xl p-5 flex flex-col justify-between space-y-4 cursor-pointer transition-all bg-white ${
                      (config.styles?.email || 'semi_formal') === 'bulleted'
                        ? 'border-2 border-purple-500 shadow-md shadow-purple-500/10'
                        : 'border border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Bulleted Summary</h4>
                      <p className="text-xs text-slate-500 mt-0.5">Executive Recap Style</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 min-h-[105px] flex flex-col justify-between">
                      <p className="text-xs text-slate-700 leading-relaxed font-sans whitespace-pre-line">
                        {"Hi all,\n\nQuick recap:\n• Roadmap on track\n• Next release Friday\n\nThanks!"}
                      </p>
                      <div className="self-end mt-2">
                        <div className="w-7 h-7 rounded-full bg-[#FFE4E6] text-[#BE123C] font-bold text-xs flex items-center justify-center shadow-2xs">R</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Other Presets */}
              {styleCategory === 'other' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div
                    onClick={() => updateConfig({ styles: { ...(config.styles || { personal: 'casual', work: 'professional', email: 'semi_formal', autoCleanup: { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true } }), other: 'standard' } })}
                    className={`rounded-2xl p-5 flex flex-col justify-between space-y-4 cursor-pointer transition-all bg-white ${
                      (config.styles?.other || 'standard') === 'standard'
                        ? 'border-2 border-purple-500 shadow-md shadow-purple-500/10'
                        : 'border border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Standard Document</h4>
                      <p className="text-xs text-slate-500 mt-0.5">Clean Grammar & Natural Structure</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 min-h-[105px] flex flex-col justify-between">
                      <p className="text-xs text-slate-700 leading-relaxed font-sans">
                        OpenScribe delivers high-speed, privacy-first local dictation directly into any active application.
                      </p>
                      <div className="self-end mt-2">
                        <div className="w-7 h-7 rounded-full bg-[#F1F5F9] text-[#334155] font-bold text-xs flex items-center justify-center shadow-2xs">D</div>
                      </div>
                    </div>
                  </div>

                  <div
                    onClick={() => updateConfig({ styles: { ...(config.styles || { personal: 'casual', work: 'professional', email: 'semi_formal', autoCleanup: { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true } }), other: 'clean_minimal' } })}
                    className={`rounded-2xl p-5 flex flex-col justify-between space-y-4 cursor-pointer transition-all bg-white ${
                      (config.styles?.other || 'standard') === 'clean_minimal'
                        ? 'border-2 border-purple-500 shadow-md shadow-purple-500/10'
                        : 'border border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Clean Minimal</h4>
                      <p className="text-xs text-slate-500 mt-0.5">Normalized Spacing & Light Trim</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 min-h-[105px] flex flex-col justify-between">
                      <p className="text-xs text-slate-700 leading-relaxed font-sans">
                        Fast thoughts, zero clutter, instant focus.
                      </p>
                      <div className="self-end mt-2">
                        <div className="w-7 h-7 rounded-full bg-[#EDE9FE] text-[#6D28D9] font-bold text-xs flex items-center justify-center shadow-2xs">M</div>
                      </div>
                    </div>
                  </div>

                  <div
                    onClick={() => updateConfig({ styles: { ...(config.styles || { personal: 'casual', work: 'professional', email: 'semi_formal', autoCleanup: { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true } }), other: 'verbatim' } })}
                    className={`rounded-2xl p-5 flex flex-col justify-between space-y-4 cursor-pointer transition-all bg-white ${
                      (config.styles?.other || 'standard') === 'verbatim'
                        ? 'border-2 border-purple-500 shadow-md shadow-purple-500/10'
                        : 'border border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Verbatim Speech</h4>
                      <p className="text-xs text-slate-500 mt-0.5">Raw Speech (No Post-Formatting)</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-4 min-h-[105px] flex flex-col justify-between">
                      <p className="text-xs text-slate-700 leading-relaxed font-sans italic">
                        Raw output exactly as spoken without style alterations.
                      </p>
                      <div className="self-end mt-2">
                        <div className="w-7 h-7 rounded-full bg-[#F4F4F5] text-[#52525B] font-bold text-xs flex items-center justify-center shadow-2xs">V</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Auto Cleanup [Beta] Controls & Live Sandbox */}
              {styleCategory === 'cleanup' && (
                <div className="space-y-6">
                  <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-5">
                    <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">Auto Vocal Cleanup Engine</h4>
                        <p className="text-xs text-slate-500">Automatically filter disfluencies before inserting into active apps.</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={config.styles?.autoCleanup?.enabled ?? true}
                          onChange={(e) => {
                            const cur = config.styles || { personal: 'casual', work: 'professional', email: 'semi_formal', other: 'standard', autoCleanup: { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true } };
                            updateConfig({
                              styles: {
                                ...cur,
                                autoCleanup: {
                                  ...(cur.autoCleanup || { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true }),
                                  enabled: e.target.checked,
                                },
                              },
                            });
                          }}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                      {/* Toggle 1: Filler Words */}
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-800">Remove Fillers</span>
                          <input
                            type="checkbox"
                            checked={config.styles?.autoCleanup?.removeFillerWords ?? true}
                            onChange={(e) => {
                              const cur = config.styles || { personal: 'casual', work: 'professional', email: 'semi_formal', other: 'standard', autoCleanup: { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true } };
                              updateConfig({
                                styles: {
                                  ...cur,
                                  autoCleanup: {
                                    ...(cur.autoCleanup || { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true }),
                                    removeFillerWords: e.target.checked,
                                  },
                                },
                              });
                            }}
                            className="rounded text-purple-600 focus:ring-0"
                          />
                        </div>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          Filters verbal hesitation: "um", "uh", "you know", "like", and Bengali "মানে", "ইয়ে", "তো".
                        </p>
                      </div>

                      {/* Toggle 2: Stutter Deduplication */}
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-800">Deduplicate Words</span>
                          <input
                            type="checkbox"
                            checked={config.styles?.autoCleanup?.deduplicateWords ?? true}
                            onChange={(e) => {
                              const cur = config.styles || { personal: 'casual', work: 'professional', email: 'semi_formal', other: 'standard', autoCleanup: { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true } };
                              updateConfig({
                                styles: {
                                  ...cur,
                                  autoCleanup: {
                                    ...(cur.autoCleanup || { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true }),
                                    deduplicateWords: e.target.checked,
                                  },
                                },
                              });
                            }}
                            className="rounded text-purple-600 focus:ring-0"
                          />
                        </div>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          Fixes stuttered speech like "I I think" &rarr; "I think", "আমরা আমরা" &rarr; "আমরা".
                        </p>
                      </div>

                      {/* Toggle 3: Punctuation Normalization */}
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-800">Clean Punctuation</span>
                          <input
                            type="checkbox"
                            checked={config.styles?.autoCleanup?.cleanPunctuation ?? true}
                            onChange={(e) => {
                              const cur = config.styles || { personal: 'casual', work: 'professional', email: 'semi_formal', other: 'standard', autoCleanup: { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true } };
                              updateConfig({
                                styles: {
                                  ...cur,
                                  autoCleanup: {
                                    ...(cur.autoCleanup || { enabled: true, removeFillerWords: true, deduplicateWords: true, cleanPunctuation: true }),
                                    cleanPunctuation: e.target.checked,
                                  },
                                },
                              });
                            }}
                            className="rounded text-purple-600 focus:ring-0"
                          />
                        </div>
                        <p className="text-[11px] text-slate-500 leading-relaxed">
                          Normalizes double spaces, cleans spaces before punctuation, and enforces clean sentence endings.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Interactive Live Sandbox */}
                  <div className="p-6 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-purple-600" />
                        <h4 className="text-sm font-bold text-slate-900">Interactive Vocal Cleanup Sandbox</h4>
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono">Real-time simulation</span>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-mono text-slate-500 mb-1">Input Sample Speech (with stutters & fillers):</label>
                        <textarea
                          rows={2}
                          value={cleanupTestInput}
                          onChange={(e) => setCleanupTestInput(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:bg-white focus:border-purple-500 outline-none"
                        />
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            let res = cleanupTestInput.trim();
                            res = res.replace(/\b(um+|uh+|err+|ah+|umm+|uhh+)\b/gi, '');
                            res = res.replace(/(?:^|\s+)(?:you know|basically|actually|I mean|like,)\s+/gi, ' ');
                            res = res.replace(/(?:^|\s+)(?:মানে|ইয়ে|আর কি|তো মানে)\s+/gu, ' ');
                            res = res.replace(/\b([a-zA-Z]+)\s+\1\b/gi, '$1');
                            res = res.replace(/([\u0980-\u09FF]+)\s+\1/gu, '$1');
                            res = res.replace(/\s+([,\.!\?;:])/g, '$1');
                            res = res.replace(/([,\.!\?;:])([a-zA-Z0-9\u0980-\u09FF])/g, '$1 $2');
                            res = res.replace(/[ \t]{2,}/g, ' ');
                            setCleanupTestOutput(res.trim());
                          }}
                          className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Test Clean Up</span>
                        </button>
                      </div>

                      {cleanupTestOutput && (
                        <div className="p-4 rounded-xl bg-purple-50/60 border border-purple-200/80 space-y-1 animate-fade-in">
                          <span className="text-[11px] font-bold text-purple-800 uppercase tracking-wider block">Cleaned Result:</span>
                          <p className="text-xs font-medium text-slate-800 leading-relaxed">{cleanupTestOutput}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: AI PROVIDERS (BYOK) */}
          {activeTab === 'engines' && (
            <div className="max-w-2xl space-y-6">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900">Bring Your Own Key (BYOK)</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Configure your free or paid API keys. All keys remain encrypted/stored strictly on your machine.
                </p>
              </div>

              <div className="space-y-4">
                {(Object.keys(PROVIDER_METADATA) as ProviderType[]).map((prov) => {
                  const meta = PROVIDER_METADATA[prov];
                  const isSelected = config.active_provider === prov;
                  const currentKey = config.api_keys[prov] || '';
                  const isTesting = testingProvider === prov;
                  const currentTest = testResult?.provider === prov ? testResult : null;

                  return (
                    <div
                      key={prov}
                      className={`p-5 rounded-2xl border transition-all ${
                        isSelected
                          ? 'bg-teal-50/20 border-teal-500/50 shadow-xs ring-1 ring-teal-500/20'
                          : 'bg-white border-slate-200/80 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <input
                            type="radio"
                            name="active_provider"
                            checked={isSelected}
                            onChange={() => updateConfig({ active_provider: prov })}
                            className="w-4 h-4 text-teal-600 focus:ring-teal-500 cursor-pointer"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-bold text-slate-900">{meta.name}</h3>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                                {meta.badge}
                              </span>
                              <span className="text-[10px] font-mono text-slate-400">
                                {meta.speed}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">{meta.description}</p>
                          </div>
                        </div>

                        <button
                          onClick={() => window.electronAPI.openExternal(meta.getKeyUrl)}
                          className="flex items-center gap-1 text-xs text-teal-700 hover:text-teal-800 font-semibold cursor-pointer shrink-0"
                        >
                          <span>{prov === 'cloud' ? 'Top Up Credits' : 'Get Free Key'}</span>
                          <ExternalLink className="w-3 h-3" />
                        </button>
                      </div>

                      {prov === 'cloud' ? (
                        <div className="mt-4 p-3.5 rounded-xl bg-teal-50/70 border border-teal-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <Zap className="w-4 h-4 text-teal-600 shrink-0" />
                            <span className="text-xs font-semibold text-teal-900">
                              Zero-Config Active: No API key needed! Powered by your OpenScribe Cloud Balance.
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`text-xs font-mono font-bold ${Number(config.user_profile?.cloud_credits || 0) <= 0 ? 'text-rose-600' : 'text-teal-800'}`}>
                              ${Number(config.user_profile?.cloud_credits || 0).toFixed(2)}
                            </span>
                            {Number(config.user_profile?.cloud_credits || 0) <= 0 && (
                              <button
                                type="button"
                                onClick={() => window.electronAPI?.openExternal('http://localhost/openscribe/credits.php')}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all cursor-pointer shadow-2xs"
                              >
                                Buy Credits &rarr;
                              </button>
                            )}
                            <button
                              onClick={() => handleTestKey('cloud')}
                              className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-all cursor-pointer shadow-2xs"
                            >
                              Test Ready
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-4 flex items-center gap-2">
                          <input
                            type="password"
                            placeholder={`Enter ${meta.name} API Key...`}
                            value={currentKey}
                            onChange={(e) =>
                              updateConfig({
                                api_keys: { ...config.api_keys, [prov]: e.target.value },
                              })
                            }
                            className="flex-1 bg-slate-50 border border-slate-200 focus:bg-white focus:border-teal-500 rounded-xl px-3.5 py-2 text-xs font-mono text-slate-800 placeholder:text-slate-400 outline-none transition-all"
                          />
                          <button
                            onClick={() => handleTestKey(prov)}
                            disabled={isTesting || !currentKey}
                            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-semibold text-slate-700 border border-slate-200 shadow-2xs transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
                          >
                            {isTesting ? (
                              <div className="w-3 h-3 border-2 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
                            ) : (
                              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                            )}
                            <span>Test</span>
                          </button>
                        </div>
                      )}

                      {currentTest && (
                        <div
                          className={`mt-3 px-3 py-1.5 rounded-xl text-xs flex items-center gap-2 ${
                            currentTest.success
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-rose-50 text-rose-800 border border-rose-200'
                          }`}
                        >
                          {currentTest.success ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Info className="w-3.5 h-3.5 text-rose-600" />}
                          <span className="font-medium">{currentTest.message}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: LANGUAGES */}
          {activeTab === 'languages' && (
            <div className="max-w-2xl space-y-6">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900">Language Recognition & Code-Switching</h2>
                <p className="text-xs text-slate-500 mt-1">
                  OpenScribe preserves the exact words and technical jargon you speak without forced translations.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'auto', title: 'Auto-Detect (Multilingual)', desc: 'Seamlessly mixes Bengali, English, and Hindi. English technical words remain in English Latin script.' },
                  { id: 'bn', title: 'Bengali (বাংলা)', desc: 'Locks transcription output to Bengali Unicode script.' },
                  { id: 'en', title: 'English (Latin)', desc: 'Verbatim English Latin script transcription.' },
                  { id: 'hi', title: 'Hindi (हिन्दी)', desc: 'Locks transcription output to Devanagari Unicode script.' },
                ].map((l) => (
                  <div
                    key={l.id}
                    onClick={() => updateConfig({ language: l.id as LanguageCode })}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                      config.language === l.id
                        ? 'bg-teal-50/30 border-teal-500 text-slate-900 shadow-2xs'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">{l.title}</span>
                      {config.language === l.id && <Check className="w-4 h-4 text-teal-600 stroke-[2.5]" />}
                    </div>
                    <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{l.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 5: HOTKEYS & MODES */}
          {activeTab === 'hotkeys' && (
            <div className="max-w-2xl space-y-6">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900">Push-to-Talk & Hotkeys</h2>
                <p className="text-xs text-slate-500 mt-1">Configure your preferred hardware trigger key and recording mode.</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div
                  onClick={() => updateConfig({ recording_mode: 'push_to_talk' })}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    config.recording_mode === 'push_to_talk'
                      ? 'bg-teal-50/30 border-teal-500 shadow-2xs'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">Push-to-Talk (Hold)</span>
                    {config.recording_mode === 'push_to_talk' && <Check className="w-4 h-4 text-teal-600 stroke-[2.5]" />}
                  </div>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    Hold the hotkey down to speak. Release key to transcribe and auto-paste directly into your document.
                  </p>
                </div>

                <div
                  onClick={() => updateConfig({ recording_mode: 'toggle' })}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    config.recording_mode === 'toggle'
                      ? 'bg-teal-50/30 border-teal-500 shadow-2xs'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">Toggle Mode</span>
                    {config.recording_mode === 'toggle' && <Check className="w-4 h-4 text-teal-600 stroke-[2.5]" />}
                  </div>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                    Tap the hotkey once to start recording; tap again whenever you finish talking.
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-slate-200/80 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">Primary Trigger Key</h3>
                <div className="flex items-center gap-3">
                  {[
                    { id: 'ControlRight', label: 'Right Ctrl' },
                    { id: 'ControlLeft', label: 'Left Ctrl' },
                    { id: 'CapsLock', label: 'Caps Lock' },
                    { id: 'F8', label: 'F8' },
                  ].map((hk) => (
                    <button
                      key={hk.id}
                      onClick={() => updateConfig({ hotkey: hk.id })}
                      className={`px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all ${
                        config.hotkey === hk.id
                          ? 'bg-teal-700 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {hk.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400">
                  Built-in collision safety: holding <kbd className="font-semibold text-slate-600">Ctrl+C</kbd> or <kbd className="font-semibold text-slate-600">Ctrl+V</kbd> cancels recording automatically.
                </p>
              </div>

              {/* Wispr Pro Smart Formatting Card */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-600 shrink-0">
                      <Sparkles className="w-4 h-4 text-teal-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">Wispr Pro Smart Formatting</h3>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200 font-bold uppercase">
                          Auto-Lists & Points
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Detects list tone, enumeration, and items (e.g. &apos;আম, জাম, কাঁঠাল&apos;, &apos;Point 1...&apos;, &apos;১ নম্বর...&apos;) and automatically formats them into structured bullet points and numbered lists with clean line breaks.
                      </p>
                    </div>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-4">
                    <input
                      type="checkbox"
                      checked={config.smart_formatting !== false}
                      onChange={(e) => updateConfig({ smart_formatting: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
                  </label>
                </div>
              </div>

              {/* Tactile Audio Feedback Card */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-600 shrink-0">
                      <Volume2 className="w-4 h-4 text-purple-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">Push-to-Talk Sound Feedback</h3>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 font-bold uppercase">
                          Crisp & Minimal
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Plays a subtle crisp tick when you press the hotkey to start speaking, and a gentle chime (&apos;টুং&apos;) when you release the key to transcribe.
                      </p>
                    </div>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-4">
                    <input
                      type="checkbox"
                      checked={config.sound_effects !== false}
                      onChange={(e) => updateConfig({ sound_effects: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: ABOUT */}
          {activeTab === 'about' && (
            <div className="max-w-2xl space-y-6">
              <div className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80 space-y-4">
                <div className="flex items-center gap-3">
                  <img
                    src={logoImg}
                    alt="OpenScribe Logo"
                    className="w-10 h-10 rounded-xl shadow-md object-contain"
                  />
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">OpenScribe Studio</h2>
                    <p className="text-xs text-slate-500">The 100% Free & Open-Source BYOK Voice Typing Architecture</p>
                  </div>
                </div>

                <div className="border-t border-slate-200/80 pt-4 grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 font-medium">License:</span>
                    <p className="text-slate-800 font-semibold mt-0.5">MIT License (Free Forever)</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-medium">Privacy:</span>
                    <p className="text-slate-800 font-semibold mt-0.5">Zero Telemetry • Direct Cloud API</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-medium">Framework:</span>
                    <p className="text-slate-800 font-semibold mt-0.5">Electron 33 + React 19 + TypeScript</p>
                  </div>
                  <div>
                    <span className="text-slate-400 font-medium">Supported OS:</span>
                    <p className="text-slate-800 font-semibold mt-0.5">Windows 10 / 11 (x64)</p>
                  </div>
                </div>

                {/* Account & Profile Box */}
                {config.user_profile && (
                  <div className="border-t border-slate-200/80 pt-4 text-xs">
                    <span className="text-slate-400 font-medium uppercase tracking-wider text-[10px]">Registered Account</span>
                    <div className="flex items-center justify-between mt-2">
                      <div>
                        <div className="font-bold text-slate-900">{config.user_profile.name}</div>
                        <div className="text-slate-500 font-mono text-[11px]">{config.user_profile.email} • {config.user_profile.phone}</div>
                        <div className="inline-flex items-center gap-1.5 mt-1 px-2.5 py-0.5 rounded-full bg-teal-50 border border-teal-200 text-teal-800 font-bold text-[10px]">
                          <span className="w-1.5 h-1.5 rounded-full bg-teal-600"></span> Verified Client (100% Free BYOK)
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedMeeting(null);
                          updateConfig({ auth_token: undefined, user_profile: undefined, history: [], meetings: [] });
                          setActiveTab('dictations');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-200/70 hover:bg-rose-100 hover:text-rose-700 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                      >
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 7: PROFILE & ACCOUNT */}
          {activeTab === 'profile' && (
            config.user_profile ? (
              <ProfileView
                user={config.user_profile}
                authToken={config.auth_token}
                onUpdateUser={(updated) => updateConfig({ user_profile: updated })}
                onUpdateAuth={(newToken) => updateConfig({ auth_token: newToken })}
                onLogout={() => {
                  setSelectedMeeting(null);
                  updateConfig({ auth_token: undefined, offline_byok: false, user_profile: undefined, history: [], meetings: [] });
                  setActiveTab('dictations');
                }}
              />
            ) : (
              <div className="max-w-xl p-8 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-600">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">100% Local BYOK Mode Active</h2>
                    <p className="text-xs text-slate-500">All API keys, dictations, and meeting notes remain strictly on this Windows PC.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => updateConfig({ offline_byok: false })}
                  className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                >
                  Sign In / Connect OpenScribe Cloud Account
                </button>
              </div>
            )
          )}
        </main>
      </div>
    </div>
  );
};
