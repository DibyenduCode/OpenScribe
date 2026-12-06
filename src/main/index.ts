import { app, BrowserWindow, ipcMain, session, desktopCapturer } from 'electron';
import { configManager } from './config';
import { WindowManager } from './windows';
import { HotkeyManager } from './hotkeys';
import { TextInjector } from './injector';
import { transcribeAudio, testProviderKey } from './providers';
import { formatSmartLists, applyAutoCleanup, applyStylePreset } from './formatter';
import { detectActiveAppCategory } from './appDetector';
import { MeetingDetector } from './meetingDetector';
import { summarizeMeetingAudio, askMeetingAI } from './providers/meetingSummarizer';
import type { AppConfig, ProviderType } from '../types';

// Ensure single instance lock
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  // @ts-ignore
  app.isQuitting = false;

  let windowManager: WindowManager | null = null;
  let hotkeyManager: HotkeyManager | null = null;
  let meetingDetector: MeetingDetector | null = null;

  app.on('second-instance', () => {
    // Focus dashboard window when user tries to launch second instance
    if (windowManager?.dashboardWindow) {
      if (windowManager.dashboardWindow.isMinimized()) windowManager.dashboardWindow.restore();
      windowManager.dashboardWindow.show();
      windowManager.dashboardWindow.focus();
    } else {
      windowManager?.createDashboardWindow();
    }
  });

  app.whenReady().then(() => {
    const config = configManager.get();

    // Configure system audio loopback capture handler
    try {
      session.defaultSession.setDisplayMediaRequestHandler((_request, callback) => {
        desktopCapturer.getSources({ types: ['screen'] }).then((sources) => {
          callback({ video: sources[0], audio: 'loopback' });
        });
      });
    } catch (e) {
      console.warn('setDisplayMediaRequestHandler not supported:', e);
    }

    windowManager = new WindowManager(
      () => {
        // @ts-ignore
        app.isQuitting = true;
        app.quit();
      },
      () => {
        windowManager?.createDashboardWindow();
      }
    );

    // Create windows & tray
    windowManager.createOverlayWindow();
    windowManager.createPromptWindow();
    windowManager.createDashboardWindow();
    windowManager.createTray(config);

    // Initialize Hotkey Manager
    hotkeyManager = new HotkeyManager({
      onStartRecording: () => {
        if (windowManager?.overlayWindow) {
          windowManager.showHUD();
          windowManager.overlayWindow.webContents.send('recording-start');
        }
      },
      onStopRecording: () => {
        if (windowManager?.overlayWindow) {
          windowManager.overlayWindow.webContents.send('recording-stop');
        }
      },
      onCancelRecording: () => {
        if (windowManager?.overlayWindow) {
          windowManager.overlayWindow.webContents.send('recording-cancel');
          setTimeout(() => {
            windowManager?.hideHUD();
          }, 300);
        }
      },
      onToggleNotetaker: () => {
        if (windowManager?.promptWindow) {
          windowManager.promptWindow.webContents.send('toggle-notetaker');
        }
      },
    });

    hotkeyManager.updateConfig(config);

    // Initialize Meeting Detector
    meetingDetector = new MeetingDetector((meeting) => {
      // Pop up the sleek floating Notetaker prompt over any active meeting
      if (windowManager) {
        windowManager.showPrompt(meeting);
      }
      if (windowManager?.dashboardWindow && !windowManager.dashboardWindow.isDestroyed()) {
        windowManager.dashboardWindow.webContents.send('meeting-detected', meeting);
      }
    });

    const broadcastConfigUpdated = (updated: AppConfig) => {
      if (windowManager) {
        windowManager.updateTray(updated);
        if (windowManager.overlayWindow && !windowManager.overlayWindow.isDestroyed()) {
          windowManager.overlayWindow.webContents.send('config-updated', updated);
        }
        if (windowManager.dashboardWindow && !windowManager.dashboardWindow.isDestroyed()) {
          windowManager.dashboardWindow.webContents.send('config-updated', updated);
        }
      }
    };

    const syncLocalCredits = (newCredits: number) => {
      const cfg = configManager.get();
      if (cfg.user_profile) {
        const updated = configManager.update({
          user_profile: {
            ...cfg.user_profile,
            cloud_credits: newCredits,
          },
        });
        broadcastConfigUpdated(updated);
      }
    };

    // Register IPC handlers
    ipcMain.handle('get-config', () => {
      return configManager.get();
    });

    ipcMain.handle('update-config', (_event, partial: Partial<AppConfig>) => {
      const updated = configManager.update(partial);
      if (hotkeyManager) {
        hotkeyManager.updateConfig(updated);
      }
      broadcastConfigUpdated(updated);
      if (meetingDetector && partial.auto_detect_meetings !== undefined) {
        meetingDetector.setEnabled(partial.auto_detect_meetings);
      }
      return updated;
    });

    ipcMain.handle('clear-history', () => {
      configManager.clearHistory();
      broadcastConfigUpdated(configManager.get());
      return true;
    });

    ipcMain.handle('test-provider', async (_event, { provider, apiKey }: { provider: ProviderType; apiKey: string }) => {
      return await testProviderKey(provider, apiKey);
    });

    ipcMain.on('hide-overlay', () => {
      windowManager?.hideHUD();
      hotkeyManager?.setRecordingFinished();
    });

    ipcMain.on('dismiss-meeting-prompt', () => {
      windowManager?.hidePrompt();
    });

    ipcMain.on('open-dashboard', () => {
      windowManager?.createDashboardWindow();
    });

    ipcMain.on('start-notetaker-from-dock', () => {
      if (windowManager) {
        windowManager.hidePrompt();
        const win = windowManager.createDashboardWindow();
        if (win.isMinimized()) win.restore();
        win.show();
        win.focus();
        const sendCommands = () => {
          win.webContents.send('navigate-tab', 'notetaker');
          win.webContents.send('toggle-notetaker');
        };
        if (win.webContents.isLoading()) {
          win.webContents.once('did-finish-load', sendCommands);
        } else {
          sendCommands();
        }
      }
    });

    ipcMain.on('set-overlay-mode', (_event, mode: 'resting' | 'expanded' | 'hud') => {
      windowManager?.setOverlayMode(mode);
    });

    ipcMain.on('open-dashboard-notetaker', () => {
      if (windowManager) {
        windowManager.hidePrompt();
        const win = windowManager.createDashboardWindow();
        if (win.isMinimized()) win.restore();
        win.show();
        win.focus();
        const sendTab = () => win.webContents.send('navigate-tab', 'notetaker');
        if (win.webContents.isLoading()) {
          win.webContents.once('did-finish-load', sendTab);
        } else {
          sendTab();
        }
      }
    });

    ipcMain.handle('transcribe-audio', async (_event, { wavBase64, durationMs }: { wavBase64: string; durationMs: number }) => {
      try {
        const currentCfg = configManager.get();
        const buffer = Buffer.from(wavBase64, 'base64');

        // Notify overlay that transcription is in progress
        if (windowManager?.overlayWindow) {
          windowManager.overlayWindow.webContents.send('transcription-state', {
            state: 'transcribing',
          });
        }

        let text = await transcribeAudio(buffer, currentCfg, {
          onCreditsUpdate: (newCredits) => syncLocalCredits(newCredits),
        });

        if (text && text.trim() !== '') {
          // 1. Detect target active application category (personal, work, email, other)
          const category = detectActiveAppCategory();

          // 2. Apply auto-cleanup if enabled
          if (currentCfg.styles?.autoCleanup?.enabled !== false && currentCfg.styles?.autoCleanup) {
            text = applyAutoCleanup(text, currentCfg.styles.autoCleanup);
          }

          // 3. Apply application style preset (formal, casual, very_casual, etc.)
          if (currentCfg.styles) {
            text = applyStylePreset(text, category, currentCfg.styles);
          }

          // 4. Apply smart lists formatting
          if (currentCfg.smart_formatting !== false) {
            text = formatSmartLists(text);
          }
        }

        if (!text || text.trim() === '') {
          if (windowManager?.overlayWindow) {
            windowManager.overlayWindow.webContents.send('transcription-state', {
              state: 'done',
              data: { text: 'No speech detected' },
            });
            setTimeout(() => {
              if (windowManager?.overlayWindow && !windowManager.overlayWindow.isDestroyed()) {
                windowManager.overlayWindow.webContents.send('transcription-state', { state: 'idle' });
                windowManager.hideHUD();
              }
            }, 1000);
          }
          return { success: true, text: '' };
        }

        // Add to history
        const historyItem = configManager.addHistory({
          text,
          provider: currentCfg.active_provider,
          language: currentCfg.language,
          durationMs: durationMs || 0,
        });
        broadcastConfigUpdated(configManager.get());

        // Sync dictation to server if authenticated
        if (currentCfg.auth_token) {
          fetch('http://localhost/openscribe/api/transcripts/save.php', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${currentCfg.auth_token}`,
            },
            body: JSON.stringify({
              client_id: historyItem.id,
              type: 'dictation',
              title: 'Voice Dictation',
              content: text,
              provider: currentCfg.active_provider,
              language: currentCfg.language,
              duration_ms: durationMs || 0,
            }),
          }).catch((syncErr) => console.warn('Cloud dictation sync warning:', syncErr));
        }

        // Insert into active application
        await TextInjector.inject(text);

        // Notify overlay of success
        if (windowManager?.overlayWindow) {
          windowManager.overlayWindow.webContents.send('transcription-state', {
            state: 'done',
            data: { text },
          });

          // Guaranteed main-process timer: return HUD to dock after 1100ms
          setTimeout(() => {
            if (windowManager?.overlayWindow && !windowManager.overlayWindow.isDestroyed()) {
              windowManager.overlayWindow.webContents.send('transcription-state', { state: 'idle' });
              windowManager.hideHUD();
            }
          }, 1100);
        }

        return { success: true, text };
      } catch (err: any) {
        console.error('Transcription error:', err);
        const errorMsg = err?.message || 'Transcription failed';

        if (windowManager?.overlayWindow) {
          windowManager.overlayWindow.webContents.send('transcription-state', {
            state: 'error',
            data: { error: errorMsg },
          });

          setTimeout(() => {
            if (windowManager?.overlayWindow && !windowManager.overlayWindow.isDestroyed()) {
              windowManager.overlayWindow.webContents.send('transcription-state', { state: 'idle' });
              windowManager.hideHUD();
            }
          }, 2000);
        }

        return { success: false, error: errorMsg };
      } finally {
        hotkeyManager?.setRecordingFinished();
      }
    });

    // Meeting Live Chunk Transcriber IPC
    ipcMain.handle(
      'transcribe-meeting-chunk',
      async (
        _event,
        {
          wavBase64,
          durationMs,
          isMic,
          timeOffset,
        }: {
          wavBase64: string;
          durationMs: number;
          isMic: boolean;
          timeOffset: string;
        }
      ) => {
        try {
          const currentCfg = configManager.get();
          const buffer = Buffer.from(wavBase64, 'base64');
          const text = await transcribeAudio(buffer, currentCfg, {
            isLiveChunk: true,
            onCreditsUpdate: (newCredits) => syncLocalCredits(newCredits),
          });
          if (!text || text.trim().length === 0) {
            return null;
          }
          const userName = currentCfg.user_profile?.name || 'Dibyendu Kumar Khaskel';
          const speaker = isMic ? `${userName} (You)` : 'Speaker 2';
          return {
            speaker,
            text: text.trim(),
            timeOffset: timeOffset || '0:00',
          };
        } catch (err: any) {
          console.warn('Live meeting chunk transcription warning:', err);
          return null;
        }
      }
    );

    // Meeting Note Summarizer IPC
    ipcMain.handle(
      'summarize-meeting-audio',
      async (
        _event,
        {
          wavBase64,
          durationMs,
          existingSegments,
        }: {
          wavBase64: string;
          durationMs: number;
          existingSegments?: any[];
        }
      ) => {
        try {
          const currentCfg = configManager.get();
          const buffer = Buffer.from(wavBase64, 'base64');
          const noteData = await summarizeMeetingAudio(buffer, currentCfg, durationMs, existingSegments, (newCredits) =>
            syncLocalCredits(newCredits)
          );
          const savedNote = configManager.addMeetingNote(noteData);
          broadcastConfigUpdated(configManager.get());

          // Sync meeting note to server if authenticated
          if (currentCfg.auth_token) {
            fetch('http://localhost/openscribe/api/transcripts/save.php', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${currentCfg.auth_token}`,
              },
              body: JSON.stringify({
                client_id: savedNote.id,
                type: 'meeting',
                title: savedNote.title,
                content: savedNote.rawTranscript || savedNote.executiveSummary,
                provider: savedNote.provider,
                language: currentCfg.language,
                duration_ms: savedNote.durationMs,
                metadata: savedNote,
              }),
            }).catch((syncErr) => console.warn('Cloud meeting note sync warning:', syncErr));
          }

          return savedNote;
        } catch (err: any) {
          console.error('Meeting summarization error:', err);
          throw err;
        }
      }
    );

    ipcMain.handle('delete-meeting-note', (_event, id: string) => {
      configManager.deleteMeetingNote(id);
      broadcastConfigUpdated(configManager.get());
      return true;
    });

    ipcMain.handle('ask-meeting-ai', async (_event, { question, meeting }: { question: string; meeting: any }) => {
      try {
        const currentCfg = configManager.get();
        const answer = await askMeetingAI(question, meeting, currentCfg, (newCredits) =>
          syncLocalCredits(newCredits)
        );
        return answer;
      } catch (err: any) {
        console.error('Meeting AI error:', err);
        throw err;
      }
    });
  });

  app.on('window-all-closed', () => {
    // Keep app running in background tray
  });

  app.on('before-quit', () => {
    // @ts-ignore
    app.isQuitting = true;
    meetingDetector?.stop();
    hotkeyManager?.destroy();
    windowManager?.destroy();
  });
}
