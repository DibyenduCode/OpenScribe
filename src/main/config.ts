import fs from 'node:fs';
import path from 'node:path';
import { app } from 'electron';
import type { AppConfig, HistoryItem, ProviderType, LanguageCode } from '../types';

const DEFAULT_CONFIG: AppConfig = {
  active_provider: 'cloud',
  language: 'auto',
  api_keys: {
    cloud: '',
    gemini: '',
    sarvam: '',
    groq: '',
    openai: '',
  },
  models: {
    cloud: 'cloud-auto',
    gemini: 'gemini-2.5-flash',
    sarvam: 'saaras:v3',
    groq: 'whisper-large-v3-turbo',
    openai: 'whisper-1',
  },
  hotkey: 'ControlRight',
  recording_mode: 'push_to_talk',
  input_device: 'default',
  auto_start: false,
  auto_detect_meetings: true,
  sound_effects: true,
  smart_formatting: true,
  styles: {
    personal: 'casual',
    work: 'professional',
    email: 'semi_formal',
    other: 'standard',
    autoCleanup: {
      enabled: true,
      removeFillerWords: true,
      deduplicateWords: true,
      cleanPunctuation: true,
    },
  },
  history: [],
  meetings: [],
};

export class ConfigManager {
  private configDir: string;
  private configPath: string;
  private currentConfig: AppConfig;

  constructor() {
    const appData = process.env.APPDATA || (app && app.getPath ? app.getPath('appData') : path.join(process.cwd(), 'data'));
    this.configDir = path.join(appData, 'OpenScribe');
    this.configPath = path.join(this.configDir, 'config.json');
    this.currentConfig = this.loadConfig();
  }

  private loadConfig(): AppConfig {
    try {
      if (!fs.existsSync(this.configDir)) {
        fs.mkdirSync(this.configDir, { recursive: true });
      }

      if (fs.existsSync(this.configPath)) {
        const raw = fs.readFileSync(this.configPath, 'utf-8');
        const parsed = JSON.parse(raw);
        return {
          ...DEFAULT_CONFIG,
          ...parsed,
          api_keys: { ...DEFAULT_CONFIG.api_keys, ...(parsed.api_keys || {}) },
          models: { ...DEFAULT_CONFIG.models, ...(parsed.models || {}) },
          styles: {
            ...DEFAULT_CONFIG.styles,
            ...(parsed.styles || {}),
            autoCleanup: {
              ...DEFAULT_CONFIG.styles?.autoCleanup,
              ...(parsed.styles?.autoCleanup || {}),
            },
          },
        };
      }

      // Check for legacy OpenWispr config to seamlessly import keys!
      const appData = process.env.APPDATA || (app && app.getPath ? app.getPath('appData') : '');
      const legacyPath = path.join(appData, 'OpenWispr', 'config.json');
      if (fs.existsSync(legacyPath)) {
        try {
          const legacyRaw = fs.readFileSync(legacyPath, 'utf-8');
          const legacy = JSON.parse(legacyRaw);
          const imported: AppConfig = {
            ...DEFAULT_CONFIG,
            active_provider: (legacy.active_provider as ProviderType) || 'gemini',
            language: (legacy.language as LanguageCode) || 'auto',
            api_keys: {
              gemini: legacy.gemini_api_key || '',
              sarvam: legacy.sarvam_api_key || '',
              groq: legacy.groq_api_key || '',
              openai: legacy.openai_api_key || '',
              cloud: '',
            },
          };
          this.saveConfigFile(imported);
          return imported;
        } catch {
          // ignore error and proceed with default
        }
      }

      this.saveConfigFile(DEFAULT_CONFIG);
      return { ...DEFAULT_CONFIG };
    } catch (err) {
      console.error('Failed to load OpenScribe config, using defaults:', err);
      return { ...DEFAULT_CONFIG };
    }
  }

  private saveConfigFile(cfg: AppConfig): void {
    try {
      if (!fs.existsSync(this.configDir)) {
        fs.mkdirSync(this.configDir, { recursive: true });
      }
      fs.writeFileSync(this.configPath, JSON.stringify(cfg, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to write OpenScribe config:', err);
    }
  }

  public get(): AppConfig {
    return { ...this.currentConfig };
  }

  public update(partial: Partial<AppConfig>): AppConfig {
    this.currentConfig = {
      ...this.currentConfig,
      ...partial,
      api_keys: {
        ...this.currentConfig.api_keys,
        ...(partial.api_keys || {}),
      },
      models: {
        ...this.currentConfig.models,
        ...(partial.models || {}),
      },
    };
    this.saveConfigFile(this.currentConfig);
    return this.get();
  }

  public addHistory(item: Omit<HistoryItem, 'id' | 'timestamp'>): HistoryItem {
    const historyItem: HistoryItem = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
      ...item,
    };
    // Keep last 100 history items
    const updatedHistory = [historyItem, ...this.currentConfig.history.slice(0, 99)];
    this.update({ history: updatedHistory });
    return historyItem;
  }

  public clearHistory(): void {
    this.update({ history: [] });
  }

  public addMeetingNote(note: Omit<import('../types').MeetingNote, 'id' | 'timestamp'>): import('../types').MeetingNote {
    const meetingNote: import('../types').MeetingNote = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
      ...note,
    };
    const updated = [meetingNote, ...(this.currentConfig.meetings || []).slice(0, 49)];
    this.update({ meetings: updated });
    return meetingNote;
  }

  public deleteMeetingNote(id: string): void {
    const updated = (this.currentConfig.meetings || []).filter((m) => m.id !== id);
    this.update({ meetings: updated });
  }
}

export const configManager = new ConfigManager();
