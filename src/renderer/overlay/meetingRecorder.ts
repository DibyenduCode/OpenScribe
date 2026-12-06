export class MeetingAudioRecorder {
  private audioCtx: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private systemStream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private micAnalyser: AnalyserNode | null = null;
  private sysAnalyser: AnalyserNode | null = null;
  private recordedChunks: Float32Array[] = [];
  private liveChunkBuffer: Float32Array[] = [];
  private isRecording = false;
  private isPaused = false;
  private startTime = 0;
  private chunkStartTime = 0;

  // Callback triggered every ~4-5 seconds when speech chunk is detected
  public onLiveChunk: ((wavBase64: string, durationMs: number, isMic: boolean) => void) | null = null;

  public async start(): Promise<{ success: boolean }> {
    this.recordedChunks = [];
    this.liveChunkBuffer = [];
    this.isPaused = false;
    this.startTime = Date.now();
    this.chunkStartTime = Date.now();

    this.audioCtx = new AudioContext({ sampleRate: 16000 });
    const dest = this.audioCtx.createMediaStreamDestination();

    // 1. Microphone capture (User / "You")
    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });

      const micSource = this.audioCtx.createMediaStreamSource(this.micStream);
      this.micAnalyser = this.audioCtx.createAnalyser();
      this.micAnalyser.fftSize = 256;
      micSource.connect(this.micAnalyser);
      micSource.connect(dest);
    } catch (micErr) {
      console.warn('Microphone stream access error:', micErr);
    }

    // 2. System Audio (Speaker loopback / Remote attendees)
    try {
      this.systemStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });

      // Stop video track immediately to save CPU/memory
      this.systemStream.getVideoTracks().forEach((track) => track.stop());

      if (this.systemStream.getAudioTracks().length > 0) {
        const sysSource = this.audioCtx.createMediaStreamSource(this.systemStream);
        this.sysAnalyser = this.audioCtx.createAnalyser();
        this.sysAnalyser.fftSize = 256;
        sysSource.connect(this.sysAnalyser);
        sysSource.connect(dest);
      }
    } catch (sysErr) {
      console.warn('System loopback skipped or fallback to mic only:', sysErr);
    }

    // 3. Process merged stream
    const mergedSource = this.audioCtx.createMediaStreamSource(dest.stream);
    this.processor = this.audioCtx.createScriptProcessor(4096, 1, 1);

    this.processor.onaudioprocess = (e) => {
      if (!this.isRecording || this.isPaused) return;

      const input = e.inputBuffer.getChannelData(0);
      const copy = new Float32Array(input);
      this.recordedChunks.push(copy);
      this.liveChunkBuffer.push(copy);

      // Check chunk length: 16000 samples/sec * 4.5 seconds = 72,000 samples
      const accumulatedSamples = this.liveChunkBuffer.reduce((acc, c) => acc + c.length, 0);
      if (accumulatedSamples >= 64000) {
        this.processLiveChunk();
      }
    };

    mergedSource.connect(this.processor);
    this.processor.connect(this.audioCtx.destination);

    this.isRecording = true;
    return { success: true };
  }

  private processLiveChunk(): void {
    if (this.liveChunkBuffer.length === 0) return;

    // Check RMS volume to avoid transcribing pure silence
    let sumSquares = 0;
    let totalSamples = 0;
    for (const chunk of this.liveChunkBuffer) {
      for (let i = 0; i < chunk.length; i++) {
        sumSquares += chunk[i] * chunk[i];
      }
      totalSamples += chunk.length;
    }
    const rms = Math.sqrt(sumSquares / totalSamples);

    // If volume is above threshold (active speech)
    if (rms > 0.008 && this.onLiveChunk) {
      // Determine if speech originated from microphone or system loopback
      const micVolume = this.getAnalyserVolume(this.micAnalyser);
      const sysVolume = this.getAnalyserVolume(this.sysAnalyser);
      const isMic = micVolume >= sysVolume || sysVolume < 0.01;

      // Merge chunk samples
      const merged = new Float32Array(totalSamples);
      let offset = 0;
      for (const chunk of this.liveChunkBuffer) {
        merged.set(chunk, offset);
        offset += chunk.length;
      }

      const chunkDurationMs = Date.now() - this.chunkStartTime;
      const wavBuffer = this.encodeWAV(merged, 16000);
      const base64 = this.arrayBufferToBase64(wavBuffer);

      try {
        this.onLiveChunk(base64, chunkDurationMs, isMic);
      } catch (err) {
        console.warn('Error invoking onLiveChunk:', err);
      }
    }

    this.liveChunkBuffer = [];
    this.chunkStartTime = Date.now();
  }

  private getAnalyserVolume(analyser: AnalyserNode | null): number {
    if (!analyser) return 0;
    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      sum += data[i];
    }
    return sum / data.length / 255;
  }

  public pause(): void {
    this.isPaused = true;
  }

  public resume(): void {
    this.isPaused = false;
    this.chunkStartTime = Date.now();
  }

  public stop(): { wavBase64: string; durationMs: number } {
    this.isRecording = false;
    this.isPaused = false;
    const durationMs = Date.now() - this.startTime;

    // Final flush of remaining chunk buffer if any
    if (this.liveChunkBuffer.length > 0) {
      this.processLiveChunk();
    }

    if (this.micStream) {
      this.micStream.getTracks().forEach((track) => track.stop());
      this.micStream = null;
    }
    if (this.systemStream) {
      this.systemStream.getTracks().forEach((track) => track.stop());
      this.systemStream = null;
    }
    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close();
      this.audioCtx = null;
    }

    // Merge all recorded chunks for complete meeting dossier
    const totalLength = this.recordedChunks.reduce((acc, chunk) => acc + chunk.length, 0);
    const merged = new Float32Array(totalLength);
    let offset = 0;
    for (const chunk of this.recordedChunks) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }

    const wavBuffer = this.encodeWAV(merged, 16000);
    const base64 = this.arrayBufferToBase64(wavBuffer);
    this.recordedChunks = [];
    this.liveChunkBuffer = [];

    return { wavBase64: base64, durationMs };
  }

  public cancel(): void {
    this.isRecording = false;
    this.isPaused = false;
    if (this.micStream) {
      this.micStream.getTracks().forEach((track) => track.stop());
      this.micStream = null;
    }
    if (this.systemStream) {
      this.systemStream.getTracks().forEach((track) => track.stop());
      this.systemStream = null;
    }
    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close();
      this.audioCtx = null;
    }
    this.recordedChunks = [];
    this.liveChunkBuffer = [];
  }

  private encodeWAV(samples: Float32Array, sampleRate: number): ArrayBuffer {
    const buffer = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buffer);

    this.writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + samples.length * 2, true);
    this.writeString(view, 8, 'WAVE');
    this.writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    this.writeString(view, 36, 'data');
    view.setUint32(40, samples.length * 2, true);

    let writeOffset = 44;
    for (let i = 0; i < samples.length; i++, writeOffset += 2) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(writeOffset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }

    return buffer;
  }

  private writeString(view: DataView, offset: number, string: string): void {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }

  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }
}
