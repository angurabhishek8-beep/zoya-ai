import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  SlidersHorizontal,
  X,
  Smile,
  Volume2,
  VolumeX,
  Trash2,
  Terminal,
  Zap,
  Play,
  Check,
  Activity,
  Hand,
  Shirt,
  ScanFace,
  UserCheck,
  RotateCcw,
  Download,
} from "lucide-react";
import {
  BODY_ACTIONS,
  FACIAL_EXPRESSIONS,
  BodyAction,
  FacialExpression,
} from "../utils/wordActionMatcher";
import { getZoyaAudio } from "../services/geminiService";
import { playPCM, speakFallback, stopActiveAudio } from "../utils/audioUtils";

export interface OtherOptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentAction: BodyAction;
  onSelectAction: (action: BodyAction) => void;
  currentExpression: FacialExpression;
  onSelectExpression: (expression: FacialExpression) => void;
  autoWordSync: boolean;
  onToggleAutoWordSync: () => void;
  modelView?: string;
  onSelectModelView?: (view: any) => void;
  wardrobe: "modern_fusion" | "royal_saree";
  onSelectWardrobe: (wardrobe: "modern_fusion" | "royal_saree") => void;
  pitch: number;
  onPitchChange: (pitch: number) => void;
  voiceName: string;
  onVoiceNameChange: (voice: string) => void;
  sassyLevel: string;
  onSassyLevelChange: (level: string) => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onClearMemory: () => void;
  hasMemory: boolean;
  onOpenServices: () => void;
  onOpenInstallModal?: () => void;
  onPlayDemoLine: (line: string, action: BodyAction, expression: FacialExpression) => void;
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

const DEMO_LINES: { label: string; line: string; action: BodyAction; expression: FacialExpression }[] = [
  {
    label: "💃 Nakhra",
    line: "Excuse me? Itna attitude aur nakhra sambhal paoge? Sassy Zoya is here!",
    action: "hand_on_hip",
    expression: "sassy_smirk",
  },
  {
    label: "🤦‍♀️ Daya Gadbad",
    line: "Arey Daya! Kuch toh bohot badi gadbad hai! Dimaag ka dahi ho gaya!",
    action: "facepalm",
    expression: "shocked_drama",
  },
  {
    label: "🙏 Namaste",
    line: "Namaste Abhishek! Aapka swagat hai Zoya ke digital matrix me.",
    action: "namaste",
    expression: "warm_smile",
  },
  {
    label: "🤷‍♀️ Mujhe Kya Pata",
    line: "Mujhe kya pata? Jo man kare karo, meri sunta kaun hai yahan!",
    action: "dramatic_shrug",
    expression: "eye_roll",
  },
  {
    label: "🤔 Thinking",
    line: "Ek second ruko, dimaag ki batti jal rahi hai, let me think deeply.",
    action: "thinking_chin",
    expression: "thinking",
  },
  {
    label: "☝️ Sun Lo",
    line: "Sun lo dhyan se! Ek hi baar rule bataungi, baar baar nahi!",
    action: "pointing",
    expression: "sassy_smirk",
  },
  {
    label: "😂 Haha Laugh",
    line: "Hahaha! Bas karo yaar, itna funny joke maroge toh system overheat ho jayega!",
    action: "laughing",
    expression: "laughing",
  },
  {
    label: "🙅‍♀️ Deadpan",
    line: "Totally boring and unimpressed. Sarcasm level: one hundred percent.",
    action: "crossed_arms",
    expression: "deadpan",
  },
  {
    label: "🙌 Celebration",
    line: "Wah kamaal kar diya! Shabaash superstar, celebration time!",
    action: "celebration",
    expression: "warm_smile",
  },
];

export default function OtherOptionsModal({
  isOpen,
  onClose,
  currentAction,
  onSelectAction,
  currentExpression,
  onSelectExpression,
  autoWordSync,
  onToggleAutoWordSync,
  modelView,
  onSelectModelView,
  wardrobe,
  onSelectWardrobe,
  pitch,
  onPitchChange,
  voiceName,
  onVoiceNameChange,
  sassyLevel,
  onSassyLevelChange,
  isMuted,
  onToggleMute,
  onClearMemory,
  hasMemory,
  onOpenServices,
  onOpenInstallModal,
  onPlayDemoLine,
}: OtherOptionsModalProps) {
  const [activeTab, setActiveTab] = useState<"gestures" | "voice" | "demos" | "system">("gestures");
  const [isPlayingTest, setIsPlayingTest] = useState(false);
  const [testLineIndex, setTestLineIndex] = useState(0);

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

  const handleTestAudioPitch = async () => {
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
      setTestLineIndex((prev) => prev + 1);

      const audioBase64 = await getZoyaAudio(line, voiceName);
      if (audioBase64) {
        await playPCM(audioBase64, pitch);
      } else {
        await speakFallback(line, pitch);
      }
    } catch (err) {
      console.error("Test playback failed:", err);
    } finally {
      setIsPlayingTest(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-black/80 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="relative w-full max-w-2xl max-h-[90vh] bg-[#0c0d14]/98 border border-white/10 rounded-3xl shadow-2xl backdrop-blur-2xl text-white flex flex-col overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-violet-600 via-pink-600 to-cyan-500 flex items-center justify-center shadow-lg shadow-pink-500/20">
              <SlidersHorizontal size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-lg font-serif font-semibold text-white flex items-center gap-2">
                Zoya Controls &amp; Options
              </h2>
              <p className="text-xs text-white/50">Tune poses, expressions, voice pitch, attire, and services</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors cursor-pointer"
            title="Close Options"
          >
            <X size={20} />
          </button>
        </div>

        {/* Segmented Tab Navigation */}
        <div className="flex items-center gap-1 px-6 pt-3 pb-2 border-b border-white/5 bg-[#09090e] overflow-x-auto scrollbar-none text-xs">
          <button
            onClick={() => setActiveTab("gestures")}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-medium transition whitespace-nowrap cursor-pointer ${
              activeTab === "gestures"
                ? "bg-white/15 text-white shadow-sm"
                : "text-white/55 hover:text-white hover:bg-white/5"
            }`}
          >
            <Hand size={14} className="text-pink-400" />
            <span>Poses &amp; Expressions</span>
          </button>

          <button
            onClick={() => setActiveTab("voice")}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-medium transition whitespace-nowrap cursor-pointer ${
              activeTab === "voice"
                ? "bg-white/15 text-white shadow-sm"
                : "text-white/55 hover:text-white hover:bg-white/5"
            }`}
          >
            <Volume2 size={14} className="text-cyan-400" />
            <span>Voice &amp; Pitch</span>
          </button>

          <button
            onClick={() => setActiveTab("demos")}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-medium transition whitespace-nowrap cursor-pointer ${
              activeTab === "demos"
                ? "bg-white/15 text-white shadow-sm"
                : "text-white/55 hover:text-white hover:bg-white/5"
            }`}
          >
            <Zap size={14} className="text-amber-400" />
            <span>Demo Expressions</span>
          </button>

          <button
            onClick={() => setActiveTab("system")}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-medium transition whitespace-nowrap cursor-pointer ${
              activeTab === "system"
                ? "bg-white/15 text-white shadow-sm"
                : "text-white/55 hover:text-white hover:bg-white/5"
            }`}
          >
            <Terminal size={14} className="text-violet-400" />
            <span>Services &amp; System</span>
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-white/10">
          {/* TAB 1: GESTURES & EXPRESSIONS */}
          {activeTab === "gestures" && (
            <div className="space-y-6">
              {/* Camera Framing & Attire Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Video Avatar Mode */}
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-2.5">
                  <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <UserCheck size={14} className="text-emerald-400" /> Video Avatar Mode
                  </span>
                  <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-between text-xs text-emerald-300 font-medium">
                    <span className="flex items-center gap-1.5">
                      <Check size={14} className="text-emerald-400" /> 16:9 Widescreen Landscape HD
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200">
                      Active
                    </span>
                  </div>
                </div>

                {/* Wardrobe Styling */}
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-2.5">
                  <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Shirt size={14} className="text-amber-400" /> Wardrobe Style
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectWardrobe("modern_fusion")}
                      className={`px-3 py-2 rounded-xl text-xs font-medium border text-center transition cursor-pointer ${
                        wardrobe === "modern_fusion"
                          ? "bg-violet-500/20 text-violet-300 border-violet-500/40"
                          : "bg-white/5 text-white/60 border-white/5 hover:text-white"
                      }`}
                    >
                      Modern Top
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectWardrobe("royal_saree")}
                      className={`px-3 py-2 rounded-xl text-xs font-medium border text-center transition cursor-pointer ${
                        wardrobe === "royal_saree"
                          ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                          : "bg-white/5 text-white/60 border-white/5 hover:text-white"
                      }`}
                    >
                      Silk Saree
                    </button>
                  </div>
                </div>
              </div>

              {/* Auto Word-Sync Toggle */}
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                    <Activity size={15} className="text-emerald-400" />
                    Spoken Keyword Gesture Sync
                  </h4>
                  <p className="text-xs text-white/50 mt-0.5">
                    Automatically triggers realistic hand poses &amp; expressions when Zoya speaks keyword triggers
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleAutoWordSync}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-medium transition cursor-pointer ${
                    autoWordSync
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                      : "bg-white/10 text-white/40 border border-white/10 hover:text-white"
                  }`}
                >
                  {autoWordSync ? "SYNC ON" : "SYNC OFF"}
                </button>
              </div>

              {/* Hand Movement & Body Action Selector */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Hand size={14} className="text-pink-400" /> Body Poses &amp; Hand Gestures
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {BODY_ACTIONS.map((b) => {
                    const isSelected = currentAction === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => onSelectAction(b.id)}
                        className={`p-3 rounded-xl border text-left transition flex flex-col justify-between cursor-pointer ${
                          isSelected
                            ? "bg-pink-500/20 border-pink-500/50 shadow-lg shadow-pink-500/10 text-white"
                            : "bg-white/[0.02] border-white/5 text-white/70 hover:bg-white/5 hover:text-white"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-lg">{b.icon}</span>
                          {isSelected && <Check size={14} className="text-pink-400" />}
                        </div>
                        <div className="mt-2">
                          <div className="text-xs font-semibold text-white">{b.label}</div>
                          <div className="text-[10px] text-white/45 truncate">{b.hindiLabel}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Facial Expressions Selector */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Smile size={14} className="text-cyan-400" /> Facial Expressions
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {FACIAL_EXPRESSIONS.map((f) => {
                    const isSelected = currentExpression === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onSelectExpression(f.id)}
                        className={`p-2.5 rounded-xl border text-left transition flex flex-col justify-between cursor-pointer ${
                          isSelected
                            ? "bg-cyan-500/20 border-cyan-500/50 shadow-lg shadow-cyan-500/10 text-white"
                            : "bg-white/[0.02] border-white/5 text-white/70 hover:bg-white/5 hover:text-white"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-lg">{f.icon}</span>
                          {isSelected && <Check size={14} className="text-cyan-400" />}
                        </div>
                        <div className="mt-1.5">
                          <div className="text-xs font-medium text-white">{f.label}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: VOICE & PITCH */}
          {activeTab === "voice" && (
            <div className="space-y-6">
              {/* Pitch Slider Section */}
              <div className="p-5 rounded-2xl bg-white/[0.03] border border-white/5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-white">Vocal Pitch &amp; Sassy Tone</h3>
                    <p className="text-xs text-white/50">Higher pitch increases playful Bollywood nakhra; lower creates deadpan sarcasm</p>
                  </div>
                  <span className="text-base font-mono font-bold text-pink-400 px-3 py-1 rounded-lg bg-pink-500/10 border border-pink-500/20">
                    {pitch.toFixed(2)}x
                  </span>
                </div>

                <div className="space-y-2">
                  <input
                    type="range"
                    min="0.75"
                    max="1.35"
                    step="0.05"
                    value={pitch}
                    onChange={(e) => onPitchChange(parseFloat(e.target.value))}
                    className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-pink-500"
                  />
                  <div className="flex justify-between text-[10px] text-white/40 font-mono">
                    <span>0.75x (Deadpan)</span>
                    <span>1.00x (Classic)</span>
                    <span>1.35x (Drama Queen)</span>
                  </div>
                </div>

                {/* Preset Chips */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                  {PRESET_PITCHES.map((preset) => {
                    const isSelected = Math.abs(pitch - preset.value) < 0.03;
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => onPitchChange(preset.value)}
                        className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                          isSelected
                            ? "bg-pink-500/20 border-pink-500/50 text-white"
                            : "bg-white/[0.02] border-white/5 text-white/60 hover:text-white"
                        }`}
                      >
                        <div className="text-xs font-semibold">{preset.label}</div>
                        <div className="text-[10px] text-pink-300 font-mono mt-0.5">{preset.badge}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Audio Test Button */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleTestAudioPitch}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 text-white text-xs font-medium transition cursor-pointer shadow-lg"
                  >
                    <Play size={14} className={isPlayingTest ? "animate-spin" : ""} />
                    <span>{isPlayingTest ? "Playing Preview Voice..." : "Test Sassy Pitch Sample"}</span>
                  </button>
                </div>
              </div>

              {/* Voice Persona Selection */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Voice Model Character
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {VOICES.map((v) => {
                    const isSelected = voiceName === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => onVoiceNameChange(v.id)}
                        className={`p-3 rounded-xl border text-left transition flex items-center justify-between cursor-pointer ${
                          isSelected
                            ? "bg-cyan-500/20 border-cyan-500/50 text-white"
                            : "bg-white/[0.02] border-white/5 text-white/60 hover:text-white"
                        }`}
                      >
                        <div>
                          <div className="text-xs font-semibold text-white">{v.label}</div>
                          <div className="text-[11px] text-white/45">{v.desc}</div>
                        </div>
                        {isSelected && <Check size={14} className="text-cyan-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mute Vocal Sync */}
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                    {isMuted ? <VolumeX size={15} className="text-red-400" /> : <Volume2 size={15} className="text-pink-400" />}
                    Audio Voice Output
                  </h4>
                  <p className="text-xs text-white/50 mt-0.5">
                    {isMuted ? "Zoya's spoken voice is muted" : "Zoya will speak responses vocally"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-medium transition cursor-pointer ${
                    isMuted
                      ? "bg-red-500/20 text-red-300 border border-red-500/40"
                      : "bg-white/10 text-white/70 border border-white/10 hover:text-white"
                  }`}
                >
                  {isMuted ? "MUTED" : "VOICE ON"}
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: DEMO LINES */}
          {activeTab === "demos" && (
            <div className="space-y-4">
              <p className="text-xs text-white/50">
                Click any line to trigger Zoya performing the dialogue with synchronized real-human gestures and facial reactions:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {DEMO_LINES.map((d, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      onPlayDemoLine(d.line, d.action, d.expression);
                      onClose();
                    }}
                    className="p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-left transition group cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-pink-300">{d.label}</span>
                      <Play size={12} className="text-white/40 group-hover:text-pink-400 transition-colors" />
                    </div>
                    <p className="text-xs text-white/80 mt-1.5 line-clamp-2 italic">
                      &quot;{d.line}&quot;
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: SERVICES & SYSTEM */}
          {activeTab === "system" && (
            <div className="space-y-6">
              {/* Native App / PWA Download & Install Launcher */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-pink-950/40 via-purple-950/30 to-cyan-950/20 border border-pink-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Download size={16} className="text-pink-400" />
                    <h4 className="text-sm font-semibold text-white">Download & Install Software</h4>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-pink-500/20 text-pink-300 border border-pink-500/30">
                    Standalone PWA
                  </span>
                </div>
                <p className="text-xs text-white/70">
                  Install Zoya AI directly on Android, iPhone/iPad, Windows, Mac, or Linux as a full native-feeling app with home screen icon and offline support.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onOpenInstallModal) onOpenInstallModal();
                  }}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-pink-500 via-purple-600 to-cyan-500 hover:opacity-95 text-white text-xs font-semibold shadow-md transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <Download size={14} />
                  <span>Open App Download Center</span>
                </button>
              </div>

              {/* External Services Launcher */}
              <div className="p-4 rounded-2xl bg-indigo-950/30 border border-indigo-500/20 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Terminal size={16} className="text-indigo-400" />
                    <h4 className="text-sm font-semibold text-white">External Integrations</h4>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300">
                    5 APIs
                  </span>
                </div>
                <p className="text-xs text-white/60">
                  Dispatch commands to WhatsApp Cloud, Twilio Calls, Gmail, YouTube, and Instagram Graph.
                </p>
                <button
                  type="button"
                  onClick={onOpenServices}
                  className="w-full py-2.5 rounded-xl bg-indigo-600/40 hover:bg-indigo-600/60 border border-indigo-500/40 text-indigo-200 text-xs font-medium transition cursor-pointer"
                >
                  Open External Services Dashboard
                </button>
              </div>

              {/* Clear Chat Memory */}
              <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                    <Trash2 size={15} className="text-red-400" />
                    Clear Chat Memory
                  </h4>
                  <p className="text-xs text-white/50 mt-0.5">
                    Reset all current conversation messages and vocal context
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!hasMemory}
                  onClick={() => {
                    if (confirm("Gussa ho? Clear all chat memory?")) {
                      onClearMemory();
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-medium bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 disabled:opacity-30 transition cursor-pointer"
                >
                  Clear Memory
                </button>
              </div>

              {/* Reset to Defaults */}
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => {
                    onPitchChange(1.0);
                    onVoiceNameChange("Kore");
                    onSelectAction("idle_breath");
                    onSelectExpression("neutral");
                    onSelectModelView("real_human");
                    onSelectWardrobe("modern_fusion");
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-white/40 hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCcw size={13} />
                  <span>Reset All Settings to Defaults</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
