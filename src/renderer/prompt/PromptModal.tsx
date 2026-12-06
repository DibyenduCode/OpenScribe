import React, { useState, useEffect, useRef } from 'react';
import { Video, Square, Sparkles, X, Check, Loader2 } from 'lucide-react';
import { MeetingAudioRecorder } from '../overlay/meetingRecorder';

declare global {
  interface Window {
    electronAPI: any;
  }
}

type PromptState = 'hidden' | 'prompt' | 'recording' | 'summarizing' | 'done';

export const PromptModal: React.FC = () => {
  const [state, setState] = useState<PromptState>('hidden');
  const [meetingApp, setMeetingApp] = useState<string>('Google Meet');
  const [seconds, setSeconds] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recorderRef = useRef<MeetingAudioRecorder>(new MeetingAudioRecorder());
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const autoDismissTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // 1. Listen for meeting detection from main process
    const unsubPrompt = window.electronAPI.onShowMeetingPrompt((meeting: { app: string; title: string }) => {
      // Only show if not currently recording
      if (state === 'recording' || state === 'summarizing') return;

      setMeetingApp(meeting.app || 'Google Meet');
      setState('prompt');
      setErrorMsg(null);

      // Auto dismiss prompt after 25 seconds if ignored
      if (autoDismissTimerRef.current) clearTimeout(autoDismissTimerRef.current);
      autoDismissTimerRef.current = setTimeout(() => {
        dismiss();
      }, 25000);
    });

    // 2. Listen for global hotkey Win+Alt+M / Alt+M
    const unsubToggle = window.electronAPI.onToggleNotetaker(() => {
      if (state === 'prompt') {
        startRecording();
      } else if (state === 'recording') {
        finishRecording();
      } else if (state === 'hidden') {
        // Hotkey pressed while idle: bring up prompt ready to record
        setMeetingApp('Meeting');
        setState('prompt');
      }
    });

    return () => {
      unsubPrompt();
      unsubToggle();
      if (timerRef.current) clearInterval(timerRef.current);
      if (autoDismissTimerRef.current) clearTimeout(autoDismissTimerRef.current);
    };
  }, [state]);

  const dismiss = () => {
    if (autoDismissTimerRef.current) clearTimeout(autoDismissTimerRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    setState('hidden');
    window.electronAPI.dismissMeetingPrompt();
  };

  const startRecording = async () => {
    if (autoDismissTimerRef.current) clearTimeout(autoDismissTimerRef.current);
    setErrorMsg(null);
    try {
      await recorderRef.current.start();
      setState('recording');
      setSeconds(0);

      timerRef.current = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Failed to start meeting recorder:', err);
      setErrorMsg('Microphone or Loopback access denied');
      setTimeout(() => dismiss(), 3000);
    }
  };

  const finishRecording = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setState('summarizing');

    try {
      const { wavBase64, durationMs } = recorderRef.current.stop();

      if (durationMs < 2000) {
        setErrorMsg('Meeting audio too short (< 2s)');
        setTimeout(() => dismiss(), 2000);
        return;
      }

      // Summarize via Google Gemini
      await window.electronAPI.summarizeMeetingAudio(wavBase64, durationMs);

      setState('done');
      setTimeout(() => {
        // Bring OpenScribe Dashboard to front on Notetaker tab
        window.electronAPI.openDashboardNotetaker();
      }, 600);
    } catch (err: any) {
      console.error('Summarize error:', err);
      setErrorMsg('Summarization failed');
      setTimeout(() => dismiss(), 2500);
    }
  };

  const cancelRecording = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    recorderRef.current.cancel();
    dismiss();
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (state === 'hidden') {
    return null;
  }

  return (
    <div className="w-full h-full flex items-center justify-center p-2 font-sans select-none antialiased">
      {/* 1. STATE: PROMPT (User Confirmation) */}
      {state === 'prompt' && (
        <div className="w-full max-w-[460px] bg-slate-950/95 backdrop-blur-xl border border-slate-700/80 rounded-full py-2 px-3.5 shadow-2xl flex items-center justify-between gap-3 text-white animate-fade-in">
          {/* Left badge */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-full bg-teal-500/20 border border-teal-500/40 text-teal-400 flex items-center justify-center relative">
              <Video className="w-4 h-4" />
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-teal-400 rounded-full animate-ping"></span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                <span>{meetingApp} Active</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-none mt-0.5">Start Notetaker?</p>
            </div>
          </div>

          {/* Middle shortcut pill */}
          <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800/80 border border-slate-700/60 text-[10px] font-mono text-slate-300">
            <span className="font-bold">Win+Alt+M</span>
          </div>

          {/* Right action buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={startRecording}
              className="px-3.5 py-1.5 rounded-full bg-teal-500 hover:bg-teal-400 active:scale-95 text-slate-950 text-xs font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-slate-950" />
              <span>Start Notes</span>
            </button>
            <button
              onClick={dismiss}
              className="w-7 h-7 rounded-full bg-slate-800/80 hover:bg-slate-700 active:scale-95 text-slate-400 hover:text-white flex items-center justify-center transition-all cursor-pointer"
              title="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 2. STATE: RECORDING */}
      {state === 'recording' && (
        <div className="w-full max-w-[460px] bg-slate-950/95 backdrop-blur-xl border border-rose-500/40 rounded-full py-2 px-3.5 shadow-2xl flex items-center justify-between gap-3 text-white animate-fade-in">
          {/* Left indicator */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center relative">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse"></span>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                <span>{meetingApp} Notes</span>
                <span className="text-[10px] font-mono font-bold text-rose-400">{formatTimer(seconds)}</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-none mt-0.5">Recording dual-audio...</p>
            </div>
          </div>

          {/* Mini dynamic audio activity bars */}
          <div className="flex items-center gap-1 h-4 px-1.5">
            <span className="w-1 bg-teal-400 rounded-full animate-bounce h-3"></span>
            <span className="w-1 bg-teal-400 rounded-full animate-bounce h-4" style={{ animationDelay: '0.15s' }}></span>
            <span className="w-1 bg-teal-400 rounded-full animate-bounce h-2" style={{ animationDelay: '0.3s' }}></span>
            <span className="w-1 bg-teal-400 rounded-full animate-bounce h-3.5" style={{ animationDelay: '0.45s' }}></span>
          </div>

          {/* Right action buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={finishRecording}
              className="px-3.5 py-1.5 rounded-full bg-teal-500 hover:bg-teal-400 active:scale-95 text-slate-950 text-xs font-bold shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Square className="w-3 h-3 fill-slate-950" />
              <span>Stop & Notes</span>
            </button>
            <button
              onClick={cancelRecording}
              className="text-slate-400 hover:text-rose-400 text-xs font-medium px-2 py-1 transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* 3. STATE: SUMMARIZING */}
      {state === 'summarizing' && (
        <div className="w-full max-w-[460px] bg-slate-950/95 backdrop-blur-xl border border-teal-500/40 rounded-full py-2.5 px-4 shadow-2xl flex items-center justify-center gap-3 text-white animate-fade-in">
          <Loader2 className="w-4 h-4 text-teal-400 animate-spin" />
          <span className="text-xs font-bold text-slate-100">
            Summarizing meeting with Gemini 2.5 Flash...
          </span>
        </div>
      )}

      {/* 4. STATE: DONE */}
      {state === 'done' && (
        <div className="w-full max-w-[460px] bg-slate-950/95 backdrop-blur-xl border border-emerald-500/40 rounded-full py-2.5 px-4 shadow-2xl flex items-center justify-center gap-2.5 text-white animate-fade-in">
          <Check className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-bold text-emerald-300">Notes generated! Opening studio...</span>
        </div>
      )}

      {/* Error alert toast */}
      {errorMsg && (
        <div className="absolute -top-7 text-xs px-3 py-1 rounded-full bg-rose-600 text-white font-medium shadow-md animate-fade-in">
          {errorMsg}
        </div>
      )}
    </div>
  );
};
