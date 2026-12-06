import { BrowserWindow, screen, Tray, Menu, app, nativeImage, shell } from 'electron';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { AppConfig } from '../types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const getPreloadPath = () => {
  const cjs = path.join(__dirname, 'index.cjs');
  if (fs.existsSync(cjs)) return cjs;
  return path.join(__dirname, 'index.mjs');
};

const getDevUrl = (page: string) => {
  const base = (process.env.VITE_DEV_SERVER_URL || '').replace(/\/+$/, '');
  return `${base}/${page}`;
};

const getAppIconPath = () => {
  const candidates = [
    path.join(process.cwd(), 'assets/icon.png'),
    path.join(app.getAppPath(), 'assets/icon.png'),
    path.join(__dirname, '../assets/icon.png'),
    path.join(__dirname, '../../assets/icon.png'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return candidates[0];
};

export class WindowManager {
  public overlayWindow: BrowserWindow | null = null;
  public promptWindow: BrowserWindow | null = null;
  public dashboardWindow: BrowserWindow | null = null;
  public tray: Tray | null = null;

  constructor(
    private onQuit: () => void,
    private onShowDashboard: () => void
  ) {}

  public createOverlayWindow(): BrowserWindow {
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width: screenWidth, height: screenHeight, x: screenX, y: screenY } = primaryDisplay.workArea;

    // Initial resting capsule bounds: compact 108x28 at bottom center
    const restingW = 108;
    const restingH = 28;
    const posX = Math.round(screenX + (screenWidth - restingW) / 2);
    const posY = Math.round(screenY + screenHeight - restingH - 4);

    this.overlayWindow = new BrowserWindow({
      width: restingW,
      height: restingH,
      x: posX,
      y: posY,
      frame: false,
      transparent: true,
      hasShadow: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      focusable: false,
      resizable: false,
      show: true,
      webPreferences: {
        preload: getPreloadPath(),
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: false,
        backgroundThrottling: false,
      },
    });

    this.overlayWindow.webContents.setWindowOpenHandler(({ url }) => {
      try {
        const parsed = new URL(url);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          shell.openExternal(url);
        }
      } catch {}
      return { action: 'deny' };
    });

    this.overlayWindow.setAlwaysOnTop(true, 'screen-saver');
    this.overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

    if (process.env.VITE_DEV_SERVER_URL) {
      this.overlayWindow.loadURL(getDevUrl('overlay.html'));
    } else {
      this.overlayWindow.loadFile(path.join(__dirname, '../dist/overlay.html'));
    }

    this.overlayWindow.on('closed', () => {
      this.overlayWindow = null;
    });

    return this.overlayWindow;
  }

  public createPromptWindow(): BrowserWindow {
    if (this.promptWindow && !this.promptWindow.isDestroyed()) {
      return this.promptWindow;
    }

    const primaryDisplay = screen.getPrimaryDisplay();
    const { width: screenWidth, height: screenHeight, x: screenX, y: screenY } = primaryDisplay.workArea;

    // Floating sleek Notetaker prompt pill (width: 480, height: 84)
    const promptWidth = 480;
    const promptHeight = 84;
    const posX = Math.round(screenX + (screenWidth - promptWidth) / 2);
    const posY = Math.round(screenY + screenHeight - promptHeight - 48);

    this.promptWindow = new BrowserWindow({
      width: promptWidth,
      height: promptHeight,
      x: posX,
      y: posY,
      frame: false,
      transparent: true,
      hasShadow: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      resizable: false,
      show: false,
      webPreferences: {
        preload: getPreloadPath(),
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: false,
        backgroundThrottling: false,
      },
    });

    this.promptWindow.webContents.setWindowOpenHandler(({ url }) => {
      try {
        const parsed = new URL(url);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          shell.openExternal(url);
        }
      } catch {}
      return { action: 'deny' };
    });

    this.promptWindow.setAlwaysOnTop(true, 'screen-saver');
    this.promptWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

    if (process.env.VITE_DEV_SERVER_URL) {
      this.promptWindow.loadURL(getDevUrl('prompt.html'));
    } else {
      this.promptWindow.loadFile(path.join(__dirname, '../dist/prompt.html'));
    }

    this.promptWindow.on('closed', () => {
      this.promptWindow = null;
    });

    return this.promptWindow;
  }

  public showPrompt(meeting: { app: string; title: string }) {
    if (!this.promptWindow || this.promptWindow.isDestroyed()) {
      this.createPromptWindow();
    }
    if (this.promptWindow) {
      this.promptWindow.webContents.send('show-meeting-prompt', meeting);
      this.promptWindow.show();
    }
  }

  public hidePrompt() {
    if (this.promptWindow && !this.promptWindow.isDestroyed()) {
      this.promptWindow.hide();
    }
  }

  public createDashboardWindow(): BrowserWindow {
    if (this.dashboardWindow) {
      if (this.dashboardWindow.isMinimized()) this.dashboardWindow.restore();
      this.dashboardWindow.show();
      this.dashboardWindow.focus();
      return this.dashboardWindow;
    }

    const iconPath = getAppIconPath();

    this.dashboardWindow = new BrowserWindow({
      width: 1040,
      height: 700,
      minWidth: 900,
      minHeight: 580,
      title: 'OpenScribe',
      icon: iconPath,
      backgroundColor: '#F8FAFC',
      autoHideMenuBar: true,
      webPreferences: {
        preload: getPreloadPath(),
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: false,
      },
    });

    // Security: Restrict window navigation and handle links via default system browser
    this.dashboardWindow.webContents.setWindowOpenHandler(({ url }) => {
      try {
        const parsed = new URL(url);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          shell.openExternal(url);
        }
      } catch {}
      return { action: 'deny' };
    });

    this.dashboardWindow.webContents.on('will-navigate', (event, navigationUrl) => {
      const devBase = (process.env.VITE_DEV_SERVER_URL || '').replace(/\/+$/, '');
      if (devBase && navigationUrl.startsWith(devBase)) {
        return;
      }
      if (navigationUrl.startsWith('file://')) {
        return;
      }
      // Block uninvited internal navigation, open in external browser instead
      event.preventDefault();
      try {
        const parsed = new URL(navigationUrl);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          shell.openExternal(navigationUrl);
        }
      } catch {}
    });

    this.dashboardWindow.webContents.on('console-message', (_e, level, message, line, sourceId) => {
      console.log(`[Dashboard Renderer Log] ${message} (${sourceId}:${line})`);
    });

    this.dashboardWindow.webContents.on('did-fail-load', (_e, code, desc, url) => {
      console.error(`[Dashboard Failed Load] ${code}: ${desc} for ${url}`);
    });

    if (process.env.VITE_DEV_SERVER_URL) {
      this.dashboardWindow.loadURL(getDevUrl('index.html'));
    } else {
      this.dashboardWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    }

    // Do not quit app when dashboard is closed, keep running in tray
    this.dashboardWindow.on('close', (e) => {
      // @ts-ignore
      if (!app.isQuitting) {
        e.preventDefault();
        this.dashboardWindow?.hide();
      }
    });

    this.dashboardWindow.on('closed', () => {
      this.dashboardWindow = null;
    });

    return this.dashboardWindow;
  }

  public setOverlayMode(mode: 'resting' | 'expanded' | 'hud') {
    if (!this.overlayWindow || this.overlayWindow.isDestroyed()) return;

    const primaryDisplay = screen.getPrimaryDisplay();
    const { width: screenWidth, height: screenHeight, x: screenX, y: screenY } = primaryDisplay.workArea;

    if (mode === 'resting') {
      const w = 108;
      const h = 28;
      const x = Math.round(screenX + (screenWidth - w) / 2);
      const y = Math.round(screenY + screenHeight - h - 4);
      this.overlayWindow.setBounds({ x, y, width: w, height: h });
    } else if (mode === 'expanded') {
      const w = 280;
      const h = 96;
      const x = Math.round(screenX + (screenWidth - w) / 2);
      const y = Math.round(screenY + screenHeight - h - 4);
      this.overlayWindow.setBounds({ x, y, width: w, height: h });
    } else if (mode === 'hud') {
      const w = 280;
      const h = 64;
      const x = Math.round(screenX + (screenWidth - w) / 2);
      const y = Math.round(screenY + screenHeight - h - 8);
      this.overlayWindow.setBounds({ x, y, width: w, height: h });
    }
  }

  public showHUD() {
    if (!this.overlayWindow || this.overlayWindow.isDestroyed()) {
      this.createOverlayWindow();
    }
    if (this.overlayWindow) {
      this.setOverlayMode('hud');
      this.overlayWindow.showInactive();
    }
  }

  public hideHUD() {
    if (this.overlayWindow && !this.overlayWindow.isDestroyed()) {
      this.setOverlayMode('resting');
    }
  }

  public createTray(config: AppConfig) {
    if (this.tray) return;

    const iconPath = getAppIconPath();
    let trayIcon = nativeImage.createFromPath(iconPath);
    if (trayIcon.isEmpty()) {
      trayIcon = nativeImage.createEmpty();
    } else {
      trayIcon = trayIcon.resize({ width: 16, height: 16 });
    }

    this.tray = new Tray(trayIcon);
    this.tray.setToolTip('OpenScribe — Free BYOK Voice Typing & Notetaker');

    const updateMenu = () => {
      const contextMenu = Menu.buildFromTemplate([
        {
          label: 'OpenScribe Studio',
          click: () => this.onShowDashboard(),
        },
        { type: 'separator' },
        {
          label: `Provider: ${config.active_provider.toUpperCase()}`,
          enabled: false,
        },
        {
          label: `Language: ${config.language.toUpperCase()}`,
          enabled: false,
        },
        {
          label: `Mode: ${config.recording_mode === 'push_to_talk' ? 'Push-to-Talk' : 'Toggle'}`,
          enabled: false,
        },
        { type: 'separator' },
        {
          label: 'Quit OpenScribe',
          click: () => this.onQuit(),
        },
      ]);
      this.tray?.setContextMenu(contextMenu);
    };

    updateMenu();

    this.tray.on('click', () => {
      this.onShowDashboard();
    });
    this.tray.on('double-click', () => {
      this.onShowDashboard();
    });
  }

  public updateTray(config: AppConfig) {
    if (!this.tray) return;
    const contextMenu = Menu.buildFromTemplate([
      {
        label: 'OpenScribe Studio',
        click: () => this.onShowDashboard(),
      },
      { type: 'separator' },
      {
        label: `Provider: ${config.active_provider.toUpperCase()}`,
        enabled: false,
      },
      {
        label: `Language: ${config.language.toUpperCase()}`,
        enabled: false,
      },
      {
        label: `Mode: ${config.recording_mode === 'push_to_talk' ? 'Push-to-Talk' : 'Toggle'}`,
        enabled: false,
      },
      { type: 'separator' },
      {
        label: 'Quit OpenScribe',
        click: () => this.onQuit(),
      },
    ]);
    this.tray.setContextMenu(contextMenu);
  }

  public destroy() {
    if (this.tray) {
      this.tray.destroy();
      this.tray = null;
    }
    if (this.promptWindow && !this.promptWindow.isDestroyed()) {
      this.promptWindow.destroy();
      this.promptWindow = null;
    }
    if (this.overlayWindow && !this.overlayWindow.isDestroyed()) {
      this.overlayWindow.destroy();
      this.overlayWindow = null;
    }
  }
}
