import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  SlidersHorizontal,
  X,
  Volume2,
  Sparkles,
  Play,
  Square,
  RotateCcw,
  Flame,
  Smile,
  Zap,
  Check,
  AudioWaveform,
} from "lucide-react";
import { getZoyaAudio } from "../services/geminiService";
import { playPCM, speakFallback, stopActiveAudio } from "../utils/audioUtils";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  pitch: number;
  onPitchChange: (newPitch: number) => void;
  voiceName: string;
  onVoiceNameChange: (newVoice: string) => void;
  sassyLevel: string;
  onSassyLevelChange: (newLevel: string) => void;
}

const PRESET_PITCHES = [
  { value: 0.8, label: "Deadpan Sarcasm", badge: "0.80x", desc: "Dry, slow-burn roasts & unbothered attitude" },
  { value: 1.0, label: "Classic Zoya", badge: "1.00x", desc: "Balanced intelligence, playful wit & natural rhythm" },
  { value: 1.15, label: "Spicy Sassy", badge: "1.15x", desc: "High nakhre, energetic banter & sharp comebacks" },
  { value: 1.35, label: "Drama Queen", badge: "1.35x", desc: "Full Bollywood hyper-drama & maximum attitude!" },
];

const PREVIEW_LINES = [
  "Arey wah! Itna attitude sambhal paoge? Sassy pitch ekdum on point hai!",
  "Abhishek, dekh rahe ho? Ek slider hilate hi mera nakhra double ho gaya!",
  "Excuse me? Tumhe kya laga mai boring assistant jaisi bolungi? Kabhi nahi!",
  "Pitch check 1, 2, 3! Sassy level out of control, ab bolo kya kaam hai?",
  "Arey Daya, kuch toh gadbad hai! Itni sassy awaz pehle kyu nahi suni?",
];

const VOICES = [
  { id: "Kore", label: "Kore", desc: "Dynamic & Expressive (Zoya Original)" },
  { id: "Aoede", label: "Aoede", desc: "Melodic, Bright & Charming" },
  { id: "Puck", label: "Puck", desc: "Playful & Mischievous" },
  { id: "Fenrir", label: "Fenrir", desc: "Crisp, Sharp & Bold" },
  { id: "Charon", label: "Charon", desc: "Deep & Mysterious" },
];

export default function SettingsModal({
  isOpen,
  onClose,
  pitch,
  onPitchChange,
  voiceName,
  onVoiceNameChange,
  sassyLevel,
  onSassyLevelChange,
}: SettingsModalProps) {
  const [isPlayingTest, setIsPlayingTest] = useState(false);
  const [currentTestLine, setCurrentTestLine] = useState("");
  const [testLineIndex, setTestLineIndex] = useState(0);

  // Stop test playback on modal close
  useEffect(() => {
    if (!isOpen && isPlayingTest) {
      stopActiveAudio();
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setIsPlayingTest(false);
    }
  }, [isOpen, isPlayingTest]);

  if (!isOpen) return null;

  // Determine current attitude flavor based on pitch
  const getAttitudeTag = (val: number) => {
    if (val < 0.85) {
      return {
        title: "Deadpan Sarcasm",
        tag: "Low Pitch",
        color: "text-amber-400 bg-amber-500/10 border-amber-500/30",
        barColor: "from-blue-600 to-indigo-600",
        description: "Dry, unflappable, deadpan roasts with deep comedic timing.",
      };
    }
    if (val < 0.96) {
      return {
        title: "Subtle Wit & Sultry",
        tag: "Mellow Pitch",
        color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/30",
        barColor: "from-indigo-600 to-cyan-500",
        description: "Composed, teasing wit with smooth undertones.",
      };
    }
    if (val <= 1.05) {
      return {
        title: "Classic Zoya (Balanced)",
        tag: "Natural Pitch",
        color: "text-purple-400 bg-purple-500/10 border-purple-500/30",
        barColor: "from-cyan-500 to-violet-500",
        description: "The signature mix of high intelligence and sharp playful roasts.",
      };
    }
    if (val <= 1.2) {
      return {
        title: "Tez & Nakhrewali (Spicy)",
        tag: "High Sassy",
        color: "text-pink-400 bg-pink-500/10 border-pink-500/30",
        barColor: "from-violet-500 to-pink-500",
        description: "Sharper vocal bounce, animated banter, and dramatic punchlines.",
      };
    }
    return {
      title: "Ultra Drama Queen",
      tag: "Maximum Sassy",
      color: "text-rose-400 bg-rose-500/10 border-rose-500/30",
      barColor: "from-pink-500 via-rose-500 to-amber-400",
      description: "Hyper-expressive, maximum Bollywood sass and unstoppable attitude!",
    };
  };

  const attitudeInfo = getAttitudeTag(pitch);

  const handleTestVoice = async () => {
    if (isPlayingTest) {
      stopActiveAudio();
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      setIsPlayingTest(false);
      return;
    }

    try {
      setIsPlayingTest(true);
      const line = PREVIEW_LINES[testLineIndex % PREVIEW_LINES.length];
      setCurrentTestLine(line);
      setTestLineIndex((prev) => prev + 1);

      // Try fetching audio from TTS service
      const audioBase64 = await getZoyaAudio(line, voiceName);
      if (audioBase64) {
        await playPCM(audioBase64, pitch);
      } else {
        // Fallback to speech synthesis
        await speakFallback(line, pitch);
      }
    } catch (e) {
      console.error("Test voice error:", e);
    } finally {
      setIsPlayingTest(false);
    }
  };

  const handleResetDefaults = () => {
    onPitchChange(1.0);
    onVoiceNameChange("Kore");
    onSassyLevelChange("witty");
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/80 backdrop-blur-md"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[#0d0d12]/95 border border-white/10 rounded-3xl shadow-2xl backdrop-blur-2xl text-white p-6 md:p-8 z-10 flex flex-col gap-6 scrollbar-thin scrollbar-thumb-white/10"
        >
          {/* Header */}
          <div className="flex items-start justify-between pb-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-violet-600 via-pink-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-pink-500/20">
                <SlidersHorizontal size={20} className="text-white" />
              </div>
              <div>
                <h2 className="text-xl font-serif font-semibold tracking-wide text-white flex items-center gap-2">
                  Zoya Vocal & Personality Matrix
                </h2>
                <p className="text-xs text-white/50">Tune voice pitch, sassy attitude intensity, and live presence</p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors cursor-pointer"
              title="Close Settings"
            >
              <X size={20} />
            </button>
          </div>

          {/* MAIN SECTION: Voice Pitch & Sassy Tone Intensity Slider */}
          <div className="bg-gradient-to-b from-white/[0.04] to-white/[0.01] border border-white/10 rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 size={18} className="text-pink-400" />
                <label htmlFor="pitch-slider" className="text-sm font-semibold tracking-wide text-white">
                  Vocal Pitch & Sassy Intensity
                </label>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-[11px] font-mono font-medium px-2.5 py-0.5 rounded-full border ${attitudeInfo.color}`}>
                  {attitudeInfo.tag}
                </span>
                <span className="text-sm font-mono font-bold text-pink-300 bg-pink-500/20 px-2 py-0.5 rounded-md border border-pink-500/30">
                  {pitch.toFixed(2)}x
                </span>
              </div>
            </div>

            <p className="text-xs text-white/60 leading-relaxed">
              Adjust Zoya&apos;s vocal frequency and tempo. Elevating pitch sharpens her expressive Bollywood nakhre and sassy comeback punch, while dialing it down evokes deadpan, sarcastic comedy.
            </p>

            {/* Slider with dynamic track gradient */}
            <div className="flex flex-col gap-2 pt-2">
              <div className="relative flex items-center">
                <input
                  id="pitch-slider"
                  type="range"
                  min="0.70"
                  max="1.40"
                  step="0.02"
                  value={pitch}
                  onChange={(e) => onPitchChange(parseFloat(e.target.value))}
                  className="w-full h-2.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/50"
                  style={{
                    background: `linear-gradient(to right, #8b5cf6 0%, #ec4899 ${
                      ((pitch - 0.7) / (1.4 - 0.7)) * 100
                    }%, rgba(255, 255, 255, 0.1) ${((pitch - 0.7) / (1.4 - 0.7)) * 100}%, rgba(255, 255, 255, 0.1) 100%)`,
                  }}
                />
              </div>

              <div className="flex justify-between text-[10px] font-mono text-white/40 px-1">
                <span>0.70x (Deep Sarcasm)</span>
                <span>1.00x (Standard)</span>
                <span>1.40x (Maximum Sassy)</span>
              </div>
            </div>

            {/* Dynamic Attitude Card */}
            <div className="bg-[#09090d] border border-white/5 rounded-xl p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center shrink-0">
                {pitch < 0.95 ? (
                  <Smile size={18} className="text-amber-400" />
                ) : pitch <= 1.05 ? (
                  <Sparkles size={18} className="text-cyan-400" />
                ) : (
                  <Flame size={18} className="text-pink-400 animate-pulse" />
                )}
              </div>
              <div className="flex-1">
                <div className="text-xs font-semibold text-white flex items-center gap-2">
                  <span>{attitudeInfo.title}</span>
                  {pitch >= 1.15 && (
                    <span className="text-[10px] text-pink-400 bg-pink-500/20 px-1.5 py-0.2 rounded font-sans">
                      Extra Spicy 🔥
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-white/50">{attitudeInfo.description}</div>
              </div>
            </div>

            {/* Quick Preset Selector Buttons */}
            <div className="flex flex-col gap-1.5 pt-1">
              <span className="text-[11px] font-medium text-white/50">Quick Sassy Presets:</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {PRESET_PITCHES.map((preset) => {
                  const isSelected = Math.abs(pitch - preset.value) < 0.03;
                  return (
                    <button
                      key={preset.badge}
                      type="button"
                      onClick={() => onPitchChange(preset.value)}
                      className={`px-3 py-2 rounded-xl text-left transition-all border cursor-pointer ${
                        isSelected
                          ? "bg-gradient-to-r from-pink-500/30 to-purple-600/30 border-pink-500/60 shadow-lg shadow-pink-500/10 text-white"
                          : "bg-white/5 border-white/5 hover:bg-white/10 text-white/70 hover:text-white"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>{preset.badge}</span>
                        {isSelected && <Check size={12} className="text-pink-400" />}
                      </div>
                      <div className="text-[10px] opacity-70 truncate mt-0.5">{preset.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Voice Preview Tester Button */}
            <div className="pt-2 flex flex-col gap-2">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleTestVoice}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-medium text-xs tracking-wide transition-all shadow-md cursor-pointer ${
                    isPlayingTest
                      ? "bg-red-500/20 text-red-400 border border-red-500/40 hover:bg-red-500/30"
                      : "bg-gradient-to-r from-pink-500 via-purple-600 to-cyan-500 text-white hover:opacity-95 hover:scale-[1.01]"
                  }`}
                >
                  {isPlayingTest ? (
                    <>
                      <Square size={14} className="fill-current" />
                      <span>Stop Voice Preview</span>
                    </>
                  ) : (
                    <>
                      <Play size={14} className="fill-current" />
                      <span>Test Sassy Voice ({pitch.toFixed(2)}x Pitch)</span>
                    </>
                  )}
                </button>
              </div>

              {/* Spoken preview dialogue box */}
              {isPlayingTest && currentTestLine && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-purple-950/40 border border-purple-500/30 rounded-xl p-3 flex items-center gap-3"
                >
                  <div className="flex items-center gap-1 text-pink-400">
                    <span className="w-1 h-3 bg-pink-400 animate-pulse rounded-full" />
                    <span className="w-1 h-5 bg-pink-400 animate-pulse delay-75 rounded-full" />
                    <span className="w-1 h-2 bg-pink-400 animate-pulse delay-150 rounded-full" />
                  </div>
                  <p className="text-xs text-purple-200 italic font-serif leading-relaxed">
                    &quot;{currentTestLine}&quot;
                  </p>
                </motion.div>
              )}
            </div>
          </div>

          {/* SECONDARY SECTION: Gemini Prebuilt Voice Selection */}
          <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-violet-400" />
                <span className="text-sm font-semibold text-white">Vocal Persona Model</span>
              </div>
              <span className="text-[11px] font-mono text-white/40">Gemini 2.5 TTS</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {VOICES.map((v) => {
                const isSelected = voiceName === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => onVoiceNameChange(v.id)}
                    className={`p-3 rounded-xl text-left border transition-all cursor-pointer ${
                      isSelected
                        ? "bg-violet-500/20 border-violet-500/50 text-white"
                        : "bg-white/[0.03] border-white/5 hover:bg-white/[0.07] text-white/70"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>{v.label}</span>
                      {isSelected && <Check size={14} className="text-violet-400" />}
                    </div>
                    <div className="text-[10px] text-white/50 mt-0.5">{v.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* TERTIARY SECTION: Sassy Quip Frequency / Attitude Flavor */}
          <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-5 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <Zap size={16} className="text-cyan-400" />
              <span className="text-sm font-semibold text-white">Banter & Roast Intensity</span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "mild", label: "Mild & Polite", desc: "Gentle humor" },
                { id: "witty", label: "Spicy & Sassy", desc: "Zoya standard" },
                { id: "savage", label: "Maximum Savage", desc: "Unfiltered burns" },
              ].map((lvl) => {
                const isSelected = sassyLevel === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => onSassyLevelChange(lvl.id)}
                    className={`p-2.5 rounded-xl text-center border transition-all cursor-pointer ${
                      isSelected
                        ? "bg-cyan-500/20 border-cyan-500/50 text-white"
                        : "bg-white/[0.03] border-white/5 hover:bg-white/[0.07] text-white/70"
                    }`}
                  >
                    <div className="text-xs font-semibold">{lvl.label}</div>
                    <div className="text-[10px] text-white/40 mt-0.5">{lvl.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer Controls: Reset & Done */}
          <div className="flex items-center justify-between pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="flex items-center gap-2 text-xs text-white/50 hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw size={13} />
              <span>Reset to Defaults</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold tracking-wide border border-white/20 transition-all cursor-pointer"
            >
              Done & Save
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
