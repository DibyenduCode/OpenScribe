import React, { useEffect, useState, useRef } from 'react';
import { WaveformCanvas } from './WaveformCanvas';
import { AudioRecorder } from './audioRecorder';
import { soundEffects } from './soundEffects';
import { Mic, Check, AlertCircle, Sparkles, ChevronUp } from 'lucide-react';
import type { HUDState } from '../../types';

declare global {
  interface Window {
    electronAPI: any;
  }
}

export const HUD: React.FC = () => {
  const [hudState, setHudState] = useState<HUDState>('idle');
  const [statusText, setStatusText] = useState<string>('Listening...');
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isClosing, setIsClosing] = useState<boolean>(false);
  const [hoveredTarget, setHoveredTarget] = useState<'mic' | 'record' | 'studio' | null>(null);
  const [isMouseRecording, setIsMouseRecording] = useState<boolean>(false);
  const [hotkeyLabel, setHotkeyLabel] = useState<string>('Right Ctrl');

  const hudStateRef = useRef<HUDState>('idle');
  const recorderRef = useRef<AudioRecorder>(new AudioRecorder());
  const hideTimerRef = useRef<NodeJS.Timeout | null>(null);
  const leaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const closeTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastActionTimeRef = useRef<number>(0);

  // Keep hudStateRef updated synchronously
  useEffect(() => {
    hudStateRef.current = hudState;
  }, [hudState]);

  // Load configured hotkey once on mount
  useEffect(() => {
    if (window.electronAPI?.getConfig) {
      window.electronAPI.getConfig().then((cfg: any) => {
        if (cfg?.sound_effects !== undefined) {
          soundEffects.setEnabled(cfg.sound_effects);
        }
        if (cfg?.hotkey) {
          if (cfg.hotkey === 'ControlRight') setHotkeyLabel('Right Ctrl');
          else if (cfg.hotkey === 'ControlLeft') setHotkeyLabel('Left Ctrl');
          else if (cfg.hotkey === 'CapsLock') setHotkeyLabel('Caps Lock');
          else if (cfg.hotkey === 'F8') setHotkeyLabel('F8');
          else setHotkeyLabel(cfg.hotkey);
        }
      }).catch(() => {});
    }
  }, []);

  // Primary IPC listeners: mount ONCE
  useEffect(() => {
    // Global Hotkey Start
    const unsubStart = window.electronAPI.onRecordingStart(async () => {
      soundEffects.playStartSound();
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      setIsClosing(false);
      window.electronAPI.setOverlayMode('hud');
      setHudState('listening');
      setStatusText('Listening...');
      setIsMouseRecording(false);
      try {
        const node = await recorderRef.current.start();
        setAnalyser(node);
      } catch (err) {
        console.error('Microphone start error:', err);
        setHudState('error');
        setStatusText('Mic Error');
      }
    });

    // Global Hotkey Stop
    const unsubStop = window.electronAPI.onRecordingStop(async () => {
      soundEffects.playStopSound();
      if (recorderRef.current && hudStateRef.current === 'listening') {
        const { wavBase64, durationMs } = recorderRef.current.stop();
        setAnalyser(null);
        if (durationMs < 400) {
          setHudState('done');
          setStatusText('Too short');
          hideAfter(800);
          return;
        }

        setHudState('transcribing');
        setStatusText('Transcribing...');

        // Trigger transcription
        window.electronAPI.sendAudioForTranscription(wavBase64, durationMs);
      }
    });

    // Global Hotkey Cancel
    const unsubCancel = window.electronAPI.onRecordingCancel(() => {
      recorderRef.current.cancel();
      setAnalyser(null);
      setHudState('idle');
      setIsMouseRecording(false);
      setIsHovered(false);
      window.electronAPI.setOverlayMode('resting');
    });

    // Transcription State updates
    const unsubState = window.electronAPI.onTranscriptionState((state: HUDState, data?: any) => {
      setHudState(state);
      if (state === 'done') {
        const text = data?.text || 'Done';
        setStatusText(text.length > 22 ? `${text.substring(0, 20)}...` : text);
        hideAfter(1100);
      } else if (state === 'error') {
        const err = data?.error || 'Failed';
        setStatusText(err.length > 22 ? `${err.substring(0, 20)}...` : err);
        hideAfter(2000);
      } else if (state === 'transcribing') {
        setStatusText('Transcribing...');
      } else if (state === 'idle') {
        if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
        setHudState('idle');
        setIsMouseRecording(false);
        setIsHovered(false);
        setHoveredTarget(null);
        window.electronAPI.setOverlayMode('resting');
      }
    });

    // Config updates (e.g. sound effects toggle)
    const unsubConfig = window.electronAPI.onConfigUpdated?.((cfg: any) => {
      if (cfg?.sound_effects !== undefined) {
        soundEffects.setEnabled(cfg.sound_effects);
      }
      if (cfg?.hotkey) {
        if (cfg.hotkey === 'ControlRight') setHotkeyLabel('Right Ctrl');
        else if (cfg.hotkey === 'ControlLeft') setHotkeyLabel('Left Ctrl');
        else if (cfg.hotkey === 'CapsLock') setHotkeyLabel('Caps Lock');
        else if (cfg.hotkey === 'F8') setHotkeyLabel('F8');
        else setHotkeyLabel(cfg.hotkey);
      }
    });

    return () => {
      unsubStart();
      unsubStop();
      unsubCancel();
      unsubState();
      unsubConfig?.();
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []); // Run ONCE on mount

  const hideAfter = (ms: number) => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      setHudState('idle');
      setIsMouseRecording(false);
      setIsHovered(false);
      setHoveredTarget(null);
      window.electronAPI.setOverlayMode('resting');
      window.electronAPI.hideOverlay();
    }, ms);
  };

  // Hover handlers for resting capsule and expanded dock
  const handleRestingEnter = () => {
    if (hudStateRef.current !== 'idle') return;
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setIsClosing(false);
    window.electronAPI.setOverlayMode('expanded');
    setIsHovered(true);
  };

  const handleExpandedEnter = () => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsClosing(false);
  };

  const handleExpandedLeave = () => {
    if (hudStateRef.current !== 'idle') return;
    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    leaveTimerRef.current = setTimeout(() => {
      setIsClosing(true);
      closeTimerRef.current = setTimeout(() => {
        setIsHovered(false);
        setIsClosing(false);
        setHoveredTarget(null);
        window.electronAPI.setOverlayMode('resting');
      }, 150);
    }, 220);
  };

  // Mouse Click Dictation Toggle
  const handleMicClick = async (e?: React.SyntheticEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const now = Date.now();
    if (now - lastActionTimeRef.current < 250) return;
    lastActionTimeRef.current = now;

    if (hudState === 'idle') {
      soundEffects.playStartSound();
      window.electronAPI.setOverlayMode('hud');
      setHudState('listening');
      setStatusText('Listening...');
      setIsMouseRecording(true);
      try {
        const node = await recorderRef.current.start();
        setAnalyser(node);
      } catch (err) {
        console.error('Mic error:', err);
        setHudState('error');
        setStatusText('Mic Error');
      }
    } else if (hudState === 'listening' && isMouseRecording) {
      soundEffects.playStopSound();
      if (recorderRef.current) {
        const { wavBase64, durationMs } = recorderRef.current.stop();
        setAnalyser(null);
        if (durationMs < 400) {
          setHudState('done');
          setStatusText('Too short');
          hideAfter(800);
          return;
        }

        setHudState('transcribing');
        setStatusText('Transcribing...');
        window.electronAPI.sendAudioForTranscription(wavBase64, durationMs);
      }
    }
  };

  const handleRecordClick = (e?: React.SyntheticEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const now = Date.now();
    if (now - lastActionTimeRef.current < 250) return;
    lastActionTimeRef.current = now;

    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setIsClosing(false);
    setIsHovered(false);
    setHoveredTarget(null);
    window.electronAPI.setOverlayMode('resting');
    window.electronAPI.startNotetakerFromDock();
  };

  const handleStudioClick = (e?: React.SyntheticEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const now = Date.now();
    if (now - lastActionTimeRef.current < 250) return;
    lastActionTimeRef.current = now;

    if (leaveTimerRef.current) clearTimeout(leaveTimerRef.current);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setIsClosing(false);
    setIsHovered(false);
    setHoveredTarget(null);
    window.electronAPI.setOverlayMode('resting');
    window.electronAPI.openDashboard();
  };

  return (
    <div className="w-full h-full select-none antialiased font-sans">
      {/* 1. STATE: ACTIVE RECORDING PILL HUD (Listening / Transcribing / Done / Error) */}
      {hudState !== 'idle' ? (
        <div className="w-full h-full flex items-center justify-center">
          <div
            className={`h-[44px] px-4 rounded-full flex items-center gap-3 backdrop-blur-2xl shadow-[0_12px_36px_rgba(0,0,0,0.55)] border transition-all duration-200 animate-fade-in ${
              hudState === 'listening'
                ? 'bg-slate-950/95 border-teal-500/40 min-w-[210px]'
                : hudState === 'transcribing'
                ? 'bg-slate-950/95 border-cyan-500/40 min-w-[210px]'
                : hudState === 'done'
                ? 'bg-slate-950/95 border-emerald-500/50 min-w-[190px]'
                : 'bg-slate-950/95 border-rose-500/50 min-w-[190px]'
            }`}
          >
            {hudState === 'listening' && (
              <>
                <button
                  onClick={handleMicClick}
                  className="relative flex items-center justify-center shrink-0 cursor-pointer"
                  title={isMouseRecording ? 'Click to finish' : 'Listening'}
                >
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-400 animate-pulse"></span>
                  <span className="absolute w-4 h-4 rounded-full bg-teal-400/30 animate-ping"></span>
                </button>

                <WaveformCanvas analyser={analyser} isActive={true} />

                <div className="flex flex-col">
                  <span className="text-xs font-bold text-slate-100 tracking-tight leading-none">
                    Listening...
                  </span>
                  <span className="text-[10px] text-slate-400 leading-none mt-1">
                    {isMouseRecording ? 'Click to finish' : 'Release key to type'}
                  </span>
                </div>
              </>
            )}

            {hudState === 'transcribing' && (
              <>
                <div className="w-5 h-5 rounded-full bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
                </div>

                <div className="flex items-center gap-1.5 h-4 px-1">
                  <span className="w-1 bg-cyan-400 rounded-full animate-bounce h-2.5"></span>
                  <span
                    className="w-1 bg-cyan-400 rounded-full animate-bounce h-4"
                    style={{ animationDelay: '0.15s' }}
                  ></span>
                  <span
                    className="w-1 bg-cyan-400 rounded-full animate-bounce h-2"
                    style={{ animationDelay: '0.3s' }}
                  ></span>
                </div>

                <span className="text-xs font-bold text-cyan-200 tracking-tight">
                  Transcribing...
                </span>
              </>
            )}

            {hudState === 'done' && (
              <>
                <div className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center text-emerald-400 shrink-0">
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                </div>
                <span className="text-xs font-bold text-emerald-200 tracking-tight truncate max-w-[180px]">
                  {statusText}
                </span>
              </>
            )}

            {hudState === 'error' && (
              <>
                <div className="w-5 h-5 rounded-full bg-rose-500/20 border border-rose-500/50 flex items-center justify-center text-rose-400 shrink-0">
                  <AlertCircle className="w-3.5 h-3.5 stroke-[2.5]" />
                </div>
                <span className="text-xs font-bold text-rose-200 tracking-tight truncate max-w-[180px]">
                  {statusText}
                </span>
              </>
            )}
          </div>
        </div>
      ) : isHovered ? (
        /* 2. STATE: EXPANDED DOCK ON HOVER (Mic + Meeting Notetaker + Studio + Floating Tooltip) */
        <div
          onMouseEnter={handleExpandedEnter}
          onMouseLeave={handleExpandedLeave}
          className={`w-full h-full flex flex-col justify-end items-center pb-1 select-none ${
            isClosing ? 'animate-dock-exit' : 'animate-dock-enter'
          }`}
        >
          {/* Tooltip Pill Floating Above */}
          <div className="px-3 py-1 rounded-full bg-black/95 text-white text-[11px] font-medium shadow-2xl border border-white/10 flex items-center gap-1.5 pointer-events-none mb-1.5 transition-all duration-200">
            <span key={hoveredTarget || 'mic'} className="inline-flex items-center gap-1.5 animate-fade-in">
              {hoveredTarget === 'record' ? (
                <>
                  <span className="font-normal text-slate-200">Start Notetaker</span>
                  <span className="font-bold text-white">Win+Alt+M</span>
                </>
              ) : hoveredTarget === 'studio' ? (
                <span className="font-medium text-white">Open OpenScribe Studio</span>
              ) : (
                <>
                  <span className="font-normal text-slate-200">Dictate</span>
                  <span className="font-bold text-white">{hotkeyLabel}</span>
                </>
              )}
            </span>
          </div>

          {/* Dock Controls: Dictate Mic + Meeting Notetaker Record + Studio Chevron */}
          <div className="flex items-center gap-1.5 p-1 rounded-full bg-[#18191c]/95 hover:bg-[#18191c] backdrop-blur-xl border border-white/15 shadow-2xl transition-all duration-200">
            {/* Mic button */}
            <button
              onMouseEnter={() => setHoveredTarget('mic')}
              onClick={handleMicClick}
              className="w-12 h-8 rounded-full bg-[#2A2B2E] hover:bg-[#383A3F] active:scale-95 text-white flex items-center justify-center transition-all duration-200 ease-out cursor-pointer shadow-sm select-none"
              title={`Dictate (${hotkeyLabel})`}
            >
              <Mic className="w-4 h-4 text-white pointer-events-none" />
            </button>

            {/* Notetaker record button */}
            <button
              onMouseEnter={() => setHoveredTarget('record')}
              onClick={handleRecordClick}
              className="w-8 h-8 rounded-full bg-[#1e2024] hover:bg-[#2c2e35] active:scale-95 text-white border border-white/20 flex items-center justify-center transition-all duration-200 ease-out cursor-pointer shadow-sm select-none"
              title="Start Meeting Notetaker (Win+Alt+M)"
            >
              <div className="w-3.5 h-3.5 rounded-full border-2 border-white flex items-center justify-center pointer-events-none">
                <div className="w-1.5 h-1.5 rounded-full bg-white"></div>
              </div>
            </button>

            {/* Chevron Studio button */}
            <button
              onMouseEnter={() => setHoveredTarget('studio')}
              onClick={handleStudioClick}
              className="w-6 h-8 text-slate-400 hover:text-white flex items-center justify-center transition-colors duration-200 ease-out cursor-pointer select-none"
              title="Open Studio"
            >
              <ChevronUp className="w-3.5 h-3.5 pointer-events-none" />
            </button>
          </div>
        </div>
      ) : (
        /* 3. STATE: TINY RESTING CAPSULE BAR (Normal Time - Sitting at Desktop Bottom) */
        <div
          onMouseEnter={handleRestingEnter}
          onClick={handleRestingEnter}
          className="w-full h-full flex items-center justify-center cursor-pointer select-none animate-resting-enter"
          title="Hover to open OpenScribe Quick Bar"
        >
          <div className="w-16 h-3.5 rounded-full bg-black/75 hover:bg-black/95 backdrop-blur-md border border-white/20 shadow-md flex items-center justify-center transition-all duration-200 hover:scale-105">
            <div className="w-6 h-0.5 rounded-full bg-white/40 pointer-events-none"></div>
          </div>
        </div>
      )}
    </div>
  );
};
