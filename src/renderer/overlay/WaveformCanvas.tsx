import React, { useEffect, useRef } from 'react';

interface WaveformCanvasProps {
  analyser: AnalyserNode | null;
  isActive: boolean;
}

export const WaveformCanvas: React.FC<WaveformCanvasProps> = ({ analyser, isActive }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    const barCount = 7;
    const bufferLength = analyser ? analyser.frequencyBinCount : 32;
    const dataArray = new Uint8Array(bufferLength);
    let idlePhase = 0;

    const render = () => {
      animId = requestAnimationFrame(render);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (isActive && analyser) {
        analyser.getByteFrequencyData(dataArray);
      }

      const totalWidth = canvas.width;
      const barWidth = 3;
      const gap = 3;
      const fullWidth = barCount * barWidth + (barCount - 1) * gap;
      const startX = (totalWidth - fullWidth) / 2;
      const centerY = canvas.height / 2;

      idlePhase += 0.08;

      for (let i = 0; i < barCount; i++) {
        let height = 4;
        if (isActive && analyser) {
          const binIndex = Math.min(bufferLength - 1, Math.floor((i / barCount) * 16) + 2);
          const val = dataArray[binIndex] || 0;
          // Scale smoothly between 4px and 22px
          height = Math.max(4, Math.min(22, (val / 255) * 22));
        } else {
          // Gentle idle breathing wave
          height = 4 + Math.sin(idlePhase + i * 0.6) * 2;
        }

        const x = startX + i * (barWidth + gap);
        const y = centerY - height / 2;

        // Vivid teal-to-emerald gradient for audio bars
        const grad = ctx.createLinearGradient(0, y, 0, y + height);
        grad.addColorStop(0, '#2DD4BF'); // teal-400
        grad.addColorStop(1, '#10B981'); // emerald-500

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, height, 1.5);
        ctx.fill();
      }
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [analyser, isActive]);

  return <canvas ref={canvasRef} width={48} height={26} className="block shrink-0" />;
};
