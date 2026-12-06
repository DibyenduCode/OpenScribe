import { globalShortcut } from 'electron';
import { createRequire } from 'node:module';
import type { AppConfig } from '../types';

const require = createRequire(import.meta.url);

interface HotkeyCallbacks {
  onStartRecording: () => void;
  onStopRecording: () => void;
  onCancelRecording: () => void;
  onToggleNotetaker: () => void;
}

export class HotkeyManager {
  private callbacks: HotkeyCallbacks;
  private isPressed = false;
  private isCancelled = false;
  private isRecordingActive = false;
  private uiohookInstance: any = null;
  private currentMode: 'push_to_talk' | 'toggle' = 'push_to_talk';
  private targetKeycode: number = 3613; // Default Right Ctrl

  constructor(callbacks: HotkeyCallbacks) {
    this.callbacks = callbacks;
    this.initUiohook();
    this.registerNotetakerHotkeys();
  }

  private initUiohook() {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { uIOhook } = require('uiohook-napi');
      this.uiohookInstance = uIOhook;

      uIOhook.on('keydown', (e: { keycode: number }) => {
        if (this.currentMode !== 'push_to_talk') return;

        // Check if target key is pressed
        if (e.keycode === this.targetKeycode) {
          if (!this.isPressed) {
            this.isPressed = true;
            this.isCancelled = false;
            this.callbacks.onStartRecording();
          }
        } else if (this.isPressed) {
          // If holding target hotkey and another key is tapped (e.g. C, V, X, A, Z), cancel
          this.isCancelled = true;
          this.callbacks.onCancelRecording();
        }
      });

      uIOhook.on('keyup', (e: { keycode: number }) => {
        if (this.currentMode !== 'push_to_talk') return;

        if (e.keycode === this.targetKeycode) {
          this.isPressed = false;
          if (!this.isCancelled) {
            this.callbacks.onStopRecording();
          }
          this.isCancelled = false;
        }
      });

      uIOhook.start();
    } catch (err) {
      console.warn('uiohook-napi failed to initialize, using globalShortcut:', err);
    }
  }

  private registerNotetakerHotkeys() {
    // Register Win+Alt+M (Super+Alt+M in Electron) & Alt+M fallback
    try {
      globalShortcut.register('Super+Alt+M', () => {
        this.callbacks.onToggleNotetaker();
      });
    } catch (err) {
      console.warn('Super+Alt+M registration:', err);
    }

    try {
      globalShortcut.register('CommandOrControl+Alt+M', () => {
        this.callbacks.onToggleNotetaker();
      });
    } catch (err) {
      console.warn('CommandOrControl+Alt+M registration:', err);
    }

    try {
      globalShortcut.register('Alt+M', () => {
        this.callbacks.onToggleNotetaker();
      });
    } catch (err) {
      console.warn('Alt+M registration:', err);
    }
  }

  public updateConfig(config: AppConfig) {
    this.currentMode = config.recording_mode;

    // Map hotkey name to uiohook keycode
    // Default Right Ctrl = 3613, Left Ctrl = 29, CapsLock = 58, F8 = 66
    if (config.hotkey === 'ControlLeft') {
      this.targetKeycode = 29;
    } else if (config.hotkey === 'CapsLock') {
      this.targetKeycode = 58;
    } else if (config.hotkey === 'F8') {
      this.targetKeycode = 66;
    } else {
      this.targetKeycode = 3613; // ControlRight
    }

    // Re-register hotkeys safely
    globalShortcut.unregisterAll();
    this.registerNotetakerHotkeys();

    if (config.recording_mode === 'toggle') {
      const shortcutStr = config.hotkey === 'F8' ? 'F8' : 'CommandOrControl+Shift+Space';
      try {
        globalShortcut.register(shortcutStr, () => {
          if (!this.isRecordingActive) {
            this.isRecordingActive = true;
            this.callbacks.onStartRecording();
          } else {
            this.isRecordingActive = false;
            this.callbacks.onStopRecording();
          }
        });
      } catch (err) {
        console.error('Failed to register globalShortcut:', err);
      }
    }
  }

  public setRecordingFinished() {
    this.isRecordingActive = false;
    this.isPressed = false;
  }

  public destroy() {
    globalShortcut.unregisterAll();
    if (this.uiohookInstance) {
      try {
        this.uiohookInstance.stop();
      } catch {}
    }
  }
}
