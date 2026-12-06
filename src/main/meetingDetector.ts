import { exec } from 'node:child_process';

export interface DetectedMeeting {
  app: 'Google Meet' | 'Zoom' | 'Microsoft Teams';
  title: string;
}

export class MeetingDetector {
  private timer: NodeJS.Timeout | null = null;
  private isEnabled = true;
  private isChecking = false;
  private lastDetectedTime = 0;
  private lastActiveMeetingTitle = '';
  private onMeetingDetected: (meeting: DetectedMeeting) => void;

  constructor(onMeetingDetected: (meeting: DetectedMeeting) => void) {
    this.onMeetingDetected = onMeetingDetected;
    this.start();
  }

  public setEnabled(enabled: boolean) {
    this.isEnabled = enabled;
  }

  public resetCooldown() {
    this.lastDetectedTime = 0;
    this.lastActiveMeetingTitle = '';
  }

  public start() {
    if (this.timer) return;
    // Fast 2-second polling for instant detection
    this.timer = setInterval(() => this.check(), 2000);
    setTimeout(() => this.check(), 600);
  }

  public stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private check() {
    if (!this.isEnabled || this.isChecking) return;
    this.isChecking = true;

    // Fast targeted query for browsers and meeting apps (~1s execution vs 48s full system scan)
    const cmd =
      'cmd.exe /c "tasklist /v /fo csv /fi ""IMAGENAME eq chrome.exe"" & tasklist /v /fo csv /fi ""IMAGENAME eq msedge.exe"" & tasklist /v /fo csv /fi ""IMAGENAME eq brave.exe"" & tasklist /v /fo csv /fi ""IMAGENAME eq Zoom.exe"" & tasklist /v /fo csv /fi ""IMAGENAME eq ms-teams.exe"""';

    exec(cmd, { timeout: 3500 }, (err, stdout) => {
      this.isChecking = false;
      if (err || !stdout) return;

      const lines = stdout.split('\n');
      for (const line of lines) {
        const lower = line.toLowerCase();
        // Google Meet detection
        if (lower.includes('meet -') || lower.includes('google meet') || lower.includes('meet.google.com')) {
          this.triggerMeeting('Google Meet', 'Google Meet Active');
          return;
        }
        // Zoom detection
        if (
          lower.includes('zoom meeting') ||
          lower.includes('zoom workplace') ||
          (lower.includes('zoom.exe') && !lower.includes('n/a') && lower.includes('meeting'))
        ) {
          this.triggerMeeting('Zoom', 'Zoom Meeting Active');
          return;
        }
        // Teams detection
        if (lower.includes('teams meeting') || lower.includes('microsoft teams')) {
          this.triggerMeeting('Microsoft Teams', 'Teams Meeting Active');
          return;
        }
      }

      // No meeting currently active, reset so next meeting triggers immediately
      this.lastActiveMeetingTitle = '';
    });
  }

  private triggerMeeting(app: 'Google Meet' | 'Zoom' | 'Microsoft Teams', title: string) {
    // If same meeting was already notified within 45 seconds, prevent duplicate popup
    if (this.lastActiveMeetingTitle === title && Date.now() - this.lastDetectedTime < 45000) {
      return;
    }
    this.lastDetectedTime = Date.now();
    this.lastActiveMeetingTitle = title;
    this.onMeetingDetected({ app, title });
  }
}
