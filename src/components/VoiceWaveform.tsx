import React from "react";
import { motion } from "motion/react";

interface VoiceWaveformProps {
  state: "idle" | "listening" | "processing" | "speaking";
  audioLevel?: number;
}

export default function VoiceWaveform({ state, audioLevel = 0 }: VoiceWaveformProps) {
  // 9 soundwave bars with distinct rhythmic frequencies
  const bars = [0.4, 0.7, 1.0, 0.6, 0.9, 0.5, 0.8, 1.0, 0.4];

  const getBarColors = () => {
    switch (state) {
      case "listening":
        return "bg-gradient-to-t from-violet-600 via-purple-400 to-cyan-300";
      case "processing":
        return "bg-gradient-to-t from-sky-600 via-cyan-400 to-blue-300";
      case "speaking":
        return "bg-gradient-to-t from-rose-500 via-pink-400 to-amber-300";
      default:
        return "bg-white/20";
    }
  };

  const getAnimationDuration = (index: number) => {
    switch (state) {
      case "listening":
        return 0.5 + (index % 4) * 0.12;
      case "processing":
        return 0.8 + (index % 3) * 0.15;
      case "speaking":
        return 0.28 + (index % 3) * 0.08;
      default:
        return 1.8 + (index % 3) * 0.2;
    }
  };

  const dynamicSpeechScale = Math.max(0.4, Math.min(1.8, 0.5 + audioLevel * 2.8));

  const getScaleYRange = (multiplier: number) => {
    switch (state) {
      case "listening":
        return [0.25, 0.85 * multiplier, 0.35, 1.15 * multiplier, 0.25];
      case "processing":
        return [0.3, 0.6 * multiplier, 0.4, 0.7 * multiplier, 0.3];
      case "speaking":
        return [
          0.2,
          1.2 * multiplier * dynamicSpeechScale,
          0.35,
          1.0 * multiplier * dynamicSpeechScale,
          0.2,
        ];
      default:
        return [0.2, 0.35 * multiplier, 0.2];
    }
  };

  const barColor = getBarColors();

  return (
    <div className="flex items-center justify-center gap-1.5 h-8 px-4 select-none pointer-events-none">
      {bars.map((bar, i) => (
        <motion.span
          key={i}
          animate={{
            scaleY: getScaleYRange(bar),
          }}
          transition={{
            duration: getAnimationDuration(i),
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className={`w-1 rounded-full origin-center transition-colors duration-300 ${barColor}`}
          style={{ height: "24px" }}
        />
      ))}
    </div>
  );
}
