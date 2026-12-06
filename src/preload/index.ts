import { contextBridge, ipcRenderer, shell } from 'electron';
import type { AppConfig, ProviderType, TranscriptionResult, HUDState, MeetingNote } from '../types';

export const api = {
  getConfig: (): Promise<AppConfig> => ipcRenderer.invoke('get-config'),
  updateConfig: (partial: Partial<AppConfig>): Promise<AppConfig> => ipcRenderer.invoke('update-config', partial),
  clearHistory: (): Promise<void> => ipcRenderer.invoke('clear-history'),
  testProvider: (provider: ProviderType, apiKey: string): Promise<{ success: boolean; message: string }> =>
    ipcRenderer.invoke('test-provider', { provider, apiKey }),

  sendAudioForTranscription: (wavBase64: string, durationMs: number): Promise<TranscriptionResult> =>
    ipcRenderer.invoke('transcribe-audio', { wavBase64, durationMs }),

  transcribeMeetingChunk: (
    wavBase64: string,
    durationMs: number,
    isMic: boolean,
    timeOffset: string
  ): Promise<{ text: string; speaker: string; timeOffset: string } | null> =>
    ipcRenderer.invoke('transcribe-meeting-chunk', { wavBase64, durationMs, isMic, timeOffset }),

  summarizeMeetingAudio: (
    wavBase64: string,
    durationMs: number,
    existingSegments?: any[]
  ): Promise<MeetingNote> =>
    ipcRenderer.invoke('summarize-meeting-audio', { wavBase64, durationMs, existingSegments }),

  deleteMeetingNote: (id: string): Promise<void> => ipcRenderer.invoke('delete-meeting-note', id),
  askMeetingAI: (question: string, meeting: MeetingNote): Promise<string> =>
    ipcRenderer.invoke('ask-meeting-ai', { question, meeting }),

  hideOverlay: (): void => ipcRenderer.send('hide-overlay'),
  dismissMeetingPrompt: (): void => ipcRenderer.send('dismiss-meeting-prompt'),
  openDashboard: (): void => ipcRenderer.send('open-dashboard'),
  startNotetakerFromDock: (): void => ipcRenderer.send('start-notetaker-from-dock'),
  openDashboardNotetaker: (): void => ipcRenderer.send('open-dashboard-notetaker'),

  setOverlayMode: (mode: 'resting' | 'expanded' | 'hud'): void => {
    ipcRenderer.send('set-overlay-mode', mode);
  },

  openExternal: (url: string): void => {
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        shell.openExternal(url);
      } else {
        console.warn('Blocked opening non-HTTP external URL:', url);
      }
    } catch {
      console.warn('Invalid URL passed to openExternal:', url);
    }
  },

  onRecordingStart: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on('recording-start', handler);
    return () => ipcRenderer.removeListener('recording-start', handler);
  },

  onRecordingStop: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on('recording-stop', handler);
    return () => ipcRenderer.removeListener('recording-stop', handler);
  },

  onRecordingCancel: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on('recording-cancel', handler);
    return () => ipcRenderer.removeListener('recording-cancel', handler);
  },

  onTranscriptionState: (callback: (state: HUDState, data?: any) => void) => {
    const handler = (_event: any, payload: { state: HUDState; data?: any }) => callback(payload.state, payload.data);
    ipcRenderer.on('transcription-state', handler);
    return () => ipcRenderer.removeListener('transcription-state', handler);
  },

  onMeetingDetected: (callback: (meeting: { app: string; title: string }) => void) => {
    const handler = (_event: any, payload: { app: string; title: string }) => callback(payload);
    ipcRenderer.on('meeting-detected', handler);
    return () => ipcRenderer.removeListener('meeting-detected', handler);
  },

  onShowMeetingPrompt: (callback: (meeting: { app: string; title: string }) => void) => {
    const handler = (_event: any, payload: { app: string; title: string }) => callback(payload);
    ipcRenderer.on('show-meeting-prompt', handler);
    return () => ipcRenderer.removeListener('show-meeting-prompt', handler);
  },

  onToggleNotetaker: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on('toggle-notetaker', handler);
    return () => ipcRenderer.removeListener('toggle-notetaker', handler);
  },

  onNavigateTab: (callback: (tab: string) => void) => {
    const handler = (_event: any, tab: string) => callback(tab);
    ipcRenderer.on('navigate-tab', handler);
    return () => ipcRenderer.removeListener('navigate-tab', handler);
  },

  onConfigUpdated: (callback: (config: AppConfig) => void) => {
    const handler = (_event: any, cfg: AppConfig) => callback(cfg);
    ipcRenderer.on('config-updated', handler);
    return () => ipcRenderer.removeListener('config-updated', handler);
  },
};

contextBridge.exposeInMainWorld('electronAPI', api);
