import { createRequire } from 'node:module';
import type { StyleCategory } from '../types';

const require = createRequire(import.meta.url);

let GetForegroundWindow: (() => number) | null = null;
let GetWindowTextW: ((hwnd: number, buf: Uint16Array, maxCount: number) => number) | null = null;

try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const koffi = require('koffi');
  const user32 = koffi.load('user32.dll');
  GetForegroundWindow = user32.func('uintptr __stdcall GetForegroundWindow()');
  GetWindowTextW = user32.func('int __stdcall GetWindowTextW(uintptr hWnd, _Out_ uint16 *lpString, int nMaxCount)');
} catch (e) {
  console.warn('koffi user32 window detector not available, using default style category:', e);
}

/**
 * Returns the title of the current foreground window on Windows.
 */
export function getActiveWindowTitle(): string {
  if (!GetForegroundWindow || !GetWindowTextW) return '';
  try {
    const hwnd = GetForegroundWindow();
    if (!hwnd) return '';

    const buf = new Uint16Array(256);
    const len = GetWindowTextW(hwnd, buf, 256);
    if (len <= 0) return '';

    return String.fromCharCode(...buf.subarray(0, len));
  } catch {
    return '';
  }
}

/**
 * Detects the category of application currently focused:
 * - 'personal': WhatsApp, Telegram, Discord, Instagram, Messenger, Signal
 * - 'work': Slack, Microsoft Teams, Zoom, Skype, Lark, Mattermost
 * - 'email': Outlook, Thunderbird, Gmail, Mail
 * - 'other': General apps (Notion, VS Code, Google Docs, Notes, etc.)
 */
export function detectActiveAppCategory(): 'personal' | 'work' | 'email' | 'other' {
  const title = getActiveWindowTitle().toLowerCase();
  if (!title) return 'other';

  // 1. Personal Messengers
  if (
    title.includes('whatsapp') ||
    title.includes('telegram') ||
    title.includes('discord') ||
    title.includes('instagram') ||
    title.includes('messenger') ||
    title.includes('signal')
  ) {
    return 'personal';
  }

  // 2. Work Messengers & Collaboration
  if (
    title.includes('slack') ||
    title.includes('teams') ||
    title.includes('ms-teams') ||
    title.includes('skype') ||
    title.includes('lark') ||
    title.includes('mattermost') ||
    title.includes('zoom meeting') ||
    title.includes('basecamp')
  ) {
    return 'work';
  }

  // 3. Email Clients
  if (
    title.includes('outlook') ||
    title.includes('thunderbird') ||
    title.includes('gmail') ||
    title.includes('superhuman') ||
    title.includes('mail') ||
    title.includes('inbox')
  ) {
    return 'email';
  }

  return 'other';
}
