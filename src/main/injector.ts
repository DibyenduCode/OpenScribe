import { clipboard } from 'electron';
import { exec } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

let keybd_event_fn: ((bVk: number, bScan: number, dwFlags: number, dwExtraInfo: number) => void) | null = null;

try {
  // Dynamically require koffi so if it's unavailable, fallback gracefully
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const koffi = require('koffi');
  const user32 = koffi.load('user32.dll');
  keybd_event_fn = user32.func('void __stdcall keybd_event(uint8 bVk, uint8 bScan, uint32 dwFlags, uintptr dwExtraInfo)');
} catch (e) {
  console.warn('koffi Win32 hook not loaded, using WScript fallback for key injection:', e);
}

const VK_CONTROL = 0x11;
const VK_V = 0x56;
const KEYEVENTF_KEYUP = 0x0002;

export class TextInjector {
  public static async inject(text: string): Promise<void> {
    if (!text || text.trim() === '') return;

    const previousClipboard = clipboard.readText();
    clipboard.writeText(text);

    // Give the OS 40ms to commit text to clipboard buffer
    await new Promise((resolve) => setTimeout(resolve, 40));

    if (keybd_event_fn) {
      try {
        // Press Ctrl
        keybd_event_fn(VK_CONTROL, 0, 0, 0);
        // Press V
        keybd_event_fn(VK_V, 0, 0, 0);
        // Release V
        keybd_event_fn(VK_V, 0, KEYEVENTF_KEYUP, 0);
        // Release Ctrl
        keybd_event_fn(VK_CONTROL, 0, KEYEVENTF_KEYUP, 0);
      } catch (err) {
        console.error('keybd_event failed, falling back to WScript:', err);
        TextInjector.fallbackPaste();
      }
    } else {
      TextInjector.fallbackPaste();
    }

    // Restore previous clipboard contents after 450ms
    setTimeout(() => {
      try {
        clipboard.writeText(previousClipboard);
      } catch {
        // ignore
      }
    }, 450);
  }

  private static fallbackPaste(): void {
    // Ultra-reliable WScript.Shell SendKeys "^v"
    exec('mshta "javascript:new ActiveXObject(\'WScript.Shell\').SendKeys(\'^v\');close();"', (err) => {
      if (err) {
        // Last-resort powershell
        exec("powershell -Command \"Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait('^v')\"");
      }
    });
  }
}
