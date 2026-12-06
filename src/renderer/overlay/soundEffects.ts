/**
 * OpenScribe Tactile Sound Effects Manager
 * Synthesizes ultra-crisp, non-intrusive sound effects using Web Audio API:
 * 1. Start Sound: Crisp, subtle mechanical tactile tick/pop (35ms) on hotkey press
 * 2. Stop Sound: Gentle, pristine "টুং" (Tung) chime (180ms) on hotkey release
 */
class SoundEffectsManager {
  private ctx: AudioContext | null = null;
  private isEnabled = true;

  private getContext(): AudioContext | null {
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch (e) {
      console.warn('AudioContext init error:', e);
      return null;
    }
  }

  public setEnabled(enabled: boolean) {
    this.isEnabled = enabled;
  }

  public getIsEnabled(): boolean {
    return this.isEnabled;
  }

  /**
   * Crisp, subtle tactile click / pop on hotkey press (Start recording)
   * Ultra-short 35ms pleasant tick, non-intrusive, clear confirmation that dictation started.
   */
  public playStartSound() {
    if (!this.isEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      // Soft lowpass filter to remove any harsh clicks or ear-piercing frequencies
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1800, now);

      osc.type = 'sine';
      // Pitch drops rapidly from 920Hz to 380Hz for tactile crisp tick
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(380, now + 0.035);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.038);
    } catch (e) {
      console.warn('playStartSound failed:', e);
    }
  }

  /**
   * Gentle, crisp 'টুং' (Tung) chime on hotkey release (Stop recording)
   * Pleasant melodic ding (1174 Hz D6 + subtle harmonic shimmer) with smooth 180ms decay.
   */
  public playStopSound() {
    if (!this.isEnabled) return;
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;

      // Primary oscillator (1174 Hz - D6 note)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(1174, now);

      gain1.gain.setValueAtTime(0.0001, now);
      gain1.gain.linearRampToValueAtTime(0.11, now + 0.004);
      gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

      osc1.connect(gain1);
      gain1.connect(ctx.destination);

      osc1.start(now);
      osc1.stop(now + 0.19);

      // Subtle high shimmer harmonic (2348 Hz - D7)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(2348, now);

      gain2.gain.setValueAtTime(0.0001, now);
      gain2.gain.linearRampToValueAtTime(0.025, now + 0.004);
      gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

      osc2.connect(gain2);
      gain2.connect(ctx.destination);

      osc2.start(now);
      osc2.stop(now + 0.12);
    } catch (e) {
      console.warn('playStopSound failed:', e);
    }
  }
}

export const soundEffects = new SoundEffectsManager();
