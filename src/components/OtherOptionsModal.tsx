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
  Heart,
  Crown,
  Gem,
  Sparkles,
  Lock,
  ShieldCheck,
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
  onPlayDemoLine: (line: string, action: BodyAction, expression: FacialExpression, spokenLine?: string) => void;
  girlfriendMode?: boolean;
  onToggleGirlfriendMode?: () => void;
  isAadhaarVerified?: boolean;
  onOpenAadhaarModal?: () => void;
}

const PRESET_PITCHES = [
  { value: 0.94, label: "Soft & Cozy", badge: "0.94x", desc: "Gentle, intimate & calming real-woman tone" },
  { value: 1.0, label: "Real Woman", badge: "1.00x", desc: "Natural, warm & effortlessly lifelike cadence" },
  { value: 1.04, label: "Cute & Sweet", badge: "1.04x", desc: "Light smiling bounce & affectionate warmth" },
  { value: 1.1, label: "Bubbly & Playful", badge: "1.10x", desc: "Cheerful, lively energy & sweet giggles" },
];

const PREVIEW_LINES = [
  {
    display: "Hey! It's so nice to hear your voice. How is your day going?",
    spokenHindi: "नमस्ते! आपकी आवाज़ सुनकर बहुत अच्छा लगा। बताइए, आपका दिन कैसा जा रहा है?",
  },
  {
    display: "You're so sweet! Does my voice sound softer and more natural now?",
    spokenHindi: "आप बहुत प्यारे हैं! बताइए, क्या अब मेरी आवाज़ पहले से ज़्यादा मधुर और स्वाभाविक लग रही है?",
  },
  {
    display: "Listen, I was just thinking about our next lesson. Did you smile today?",
    spokenHindi: "सुनिए न, मैं अभी हमारे अगले लेसन के बारे में सोच रही थी। क्या आप आज मुस्कुराए?",
  },
  {
    display: "I love this tone! It feels warm and cozy, like chatting face to face.",
    spokenHindi: "मुझे यह आवाज़ बहुत पसंद आई! बिल्कुल आमने-सामने बैठकर बात करने जैसा महसूस हो रहा है।",
  },
  {
    display: "Tell me something fun! I'm all ears and ready to listen.",
    spokenHindi: "चलिए, कुछ मज़ेदार बात बताइए! मैं पूरे ध्यान से आपकी बात सुनने के लिए तैयार हूँ।",
  },
];

const VOICES = [
  { id: "Aoede", label: "Aoede", desc: "Sweet, Bright & Melodic (Recommended · Real Woman)" },
  { id: "Leda", label: "Leda", desc: "Cute, Youthful & Warm" },
  { id: "Zephyr", label: "Zephyr", desc: "Soft, Airy & Intimate" },
  { id: "Callirrhoe", label: "Callirrhoe", desc: "Silky, Gentle & Caring" },
  { id: "Kore", label: "Kore", desc: "Classic, Warm & Expressive" },
  { id: "Puck", label: "Puck", desc: "Playful & Cheerful" },
];

const DEMO_LINES: { label: string; line: string; spokenHindi: string; action: BodyAction; expression: FacialExpression }[] = [
  {
    label: "Sassy Attitude",
    line: "Excuse me? Can you really handle this much confidence and charm?",
    spokenHindi: "एक्सक्यूज़ मी? क्या आप इतना कॉन्फिडेंस और अंदाज़ संभाल पाएंगे?",
    action: "hand_on_hip",
    expression: "sassy_smirk",
  },
  {
    label: "Dramatic Surprise",
    line: "Wait a second! Something really unexpected just happened!",
    spokenHindi: "अरे रुको! कुछ तो बहुत बड़ी गड़बड़ हो गई है!",
    action: "facepalm",
    expression: "shocked_drama",
  },
  {
    label: "Warm Greeting",
    line: "Hello and welcome! It is wonderful to see you inside Zoya.",
    spokenHindi: "नमस्ते! ज़ोया की दुनिया में आपका बहुत-बहुत स्वागत है।",
    action: "namaste",
    expression: "warm_smile",
  },
  {
    label: "Playful Shrug",
    line: "How would I know? Do whatever you like, nobody ever listens to me anyway!",
    spokenHindi: "मुझे क्या पता? जो मन करे करो, मेरी सुनता ही कौन है यहाँ!",
    action: "dramatic_shrug",
    expression: "eye_roll",
  },
  {
    label: "Deep Thinking",
    line: "Give me a moment, let me think through that carefully.",
    spokenHindi: "एक सेकंड रुकिए, ज़रा गहराई से सोचने दीजिए!",
    action: "thinking_chin",
    expression: "thinking",
  },
  {
    label: "Listen Closely",
    line: "Listen carefully! I am only going to explain this rule once.",
    spokenHindi: "ध्यान से सुन लीजिए! मैं यह नियम सिर्फ़ एक ही बार बताऊँगी।",
    action: "pointing",
    expression: "sassy_smirk",
  },
  {
    label: "Big Laugh",
    line: "Haha, stop it! If you tell another joke that funny, my circuits will overheat!",
    spokenHindi: "हाहाहा! बस कीजिए यार, इतना मज़ेदार चुटकुला सुनाओगे तो मेरा सिस्टम ओवरहीट हो जाएगा!",
    action: "laughing",
    expression: "laughing",
  },
  {
    label: "Deadpan",
    line: "Totally unimpressed. Sarcasm level: one hundred percent.",
    spokenHindi: "बिल्कुल मज़ा नहीं आया। सरकैज़्म लेवल सौ प्रतिशत है।",
    action: "crossed_arms",
    expression: "deadpan",
  },
  {
    label: "Celebration",
    line: "Amazing job! Well done, superstar — it is celebration time!",
    spokenHindi: "वाह कमाल कर दिया! शाबाश सुपरस्टार, अब तो जश्न का वक़्त है!",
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
  girlfriendMode,
  onToggleGirlfriendMode,
  isAadhaarVerified = false,
  onOpenAadhaarModal,
}: OtherOptionsModalProps) {
  const [activeTab, setActiveTab] = useState<"gestures" | "voice" | "demos" | "system">("gestures");
  const [isPlayingTest, setIsPlayingTest] = useState(false);
  const [testLineIndex, setTestLineIndex] = useState(0);
  const [confirmingClear, setConfirmingClear] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setConfirmingClear(false);
      if (isPlayingTest) {
        stopActiveAudio();
        if ("speechSynthesis" in window) {
          window.speechSynthesis.cancel();
        }
        setIsPlayingTest(false);
      }
    }
  }, [isOpen, isPlayingTest]);

  useEffect(() => {
    if (activeTab !== "system" && confirmingClear) {
      setConfirmingClear(false);
    }
  }, [activeTab, confirmingClear]);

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
      const preview = PREVIEW_LINES[testLineIndex % PREVIEW_LINES.length];
      setTestLineIndex((prev) => prev + 1);

      const personaMode = girlfriendMode ? "girlfriend" : "language_coach";
      const audioBase64 = await getZoyaAudio(preview.spokenHindi, voiceName, personaMode);
      if (audioBase64) {
        await playPCM(audioBase64, pitch);
      } else {
        await speakFallback(preview.spokenHindi, pitch);
      }
    } catch (err) {
      console.warn("Test playback notice:", err);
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
        className="relative w-full max-w-2xl max-h-[90vh] bg-gradient-to-b from-[#141120]/98 via-[#0b0a13]/98 to-[#141120]/98 border border-amber-400/40 rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.9),0_0_35px_rgba(245,158,11,0.2)] backdrop-blur-2xl text-white flex flex-col overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 md:px-6 py-4 border-b border-amber-400/20 bg-gradient-to-r from-amber-950/30 via-black/40 to-amber-950/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 md:w-11 md:h-11 rounded-2xl p-[2px] bg-gradient-to-tr from-amber-600 via-yellow-300 to-amber-700 shadow-[0_0_15px_rgba(245,158,11,0.3)] shrink-0">
              <div className="w-full h-full rounded-[14px] bg-[#1a1526] flex items-center justify-center">
                <SlidersHorizontal size={18} className="text-amber-300 drop-shadow" />
              </div>
            </div>
            <div>
              <h2 className="text-base md:text-lg font-serif font-semibold text-amber-100 flex items-center gap-2">
                <span>Royal Controls &amp; Voice Suite</span>
                <Crown size={14} className="text-amber-400" />
              </h2>
              <p className="text-xs text-amber-200/60 font-sans">Tune poses, royal expressions, voice pitch, attire, and services</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-amber-400/10 text-amber-200/60 hover:text-amber-100 transition-colors cursor-pointer border border-transparent hover:border-amber-400/30"
            title="Close Options"
          >
            <X size={18} />
          </button>
        </div>

        {/* Segmented Tab Navigation */}
        <div className="flex items-center gap-1.5 px-4 md:px-6 pt-3 pb-2.5 border-b border-amber-400/15 bg-black/60 overflow-x-auto scrollbar-none text-xs">
          <button
            onClick={() => setActiveTab("gestures")}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-serif font-medium transition-all whitespace-nowrap cursor-pointer ${
              activeTab === "gestures"
                ? "bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-amber-600/25 border border-amber-400/50 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.25)]"
                : "text-amber-200/50 hover:text-amber-200 hover:bg-amber-400/5"
            }`}
          >
            <Hand size={14} className="text-amber-400" />
            <span>Poses &amp; Expressions</span>
          </button>

          <button
            onClick={() => setActiveTab("voice")}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-serif font-medium transition-all whitespace-nowrap cursor-pointer ${
              activeTab === "voice"
                ? "bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-amber-600/25 border border-amber-400/50 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.25)]"
                : "text-amber-200/50 hover:text-amber-200 hover:bg-amber-400/5"
            }`}
          >
            <Volume2 size={14} className="text-amber-300" />
            <span>Voice &amp; Pitch</span>
          </button>

          <button
            onClick={() => setActiveTab("demos")}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-serif font-medium transition-all whitespace-nowrap cursor-pointer ${
              activeTab === "demos"
                ? "bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-amber-600/25 border border-amber-400/50 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.25)]"
                : "text-amber-200/50 hover:text-amber-200 hover:bg-amber-400/5"
            }`}
          >
            <Zap size={14} className="text-amber-400" />
            <span>Demo Expressions</span>
          </button>

          <button
            onClick={() => setActiveTab("system")}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-serif font-medium transition-all whitespace-nowrap cursor-pointer ${
              activeTab === "system"
                ? "bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-amber-600/25 border border-amber-400/50 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.25)]"
                : "text-amber-200/50 hover:text-amber-200 hover:bg-amber-400/5"
            }`}
          >
            <Terminal size={14} className="text-amber-300" />
            <span>Services &amp; System</span>
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-white/10">
          {/* TAB 1: GESTURES & EXPRESSIONS */}
          {activeTab === "gestures" && (
            <div className="space-y-6">
              {/* Persona Mode Switcher: Language Coach (Default) vs Girlfriend Mode */}
              <div className="p-4 md:p-5 rounded-2xl bg-gradient-to-r from-amber-950/30 via-black/50 to-rose-950/20 border border-amber-400/35 space-y-3 shadow-inner">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-serif font-semibold text-amber-200 uppercase tracking-wider flex items-center gap-1.5">
                    <Crown size={14} className="text-amber-400" /> AI Persona &amp; Interaction Mode
                  </span>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                    girlfriendMode
                      ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                      : "bg-amber-400/20 text-amber-300 border-amber-400/40"
                  }`}>
                    {girlfriendMode ? "💖 Girlfriend Active" : "📚 Language Coach (Default)"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (girlfriendMode && onToggleGirlfriendMode) onToggleGirlfriendMode();
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1 ${
                      !girlfriendMode
                        ? "bg-gradient-to-r from-amber-500/25 to-yellow-500/15 border-amber-400/60 text-amber-100 shadow-[0_0_15px_rgba(245,158,11,0.2)]"
                        : "bg-black/40 border-white/10 text-white/60 hover:text-white hover:bg-black/60"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-serif font-bold">
                      <span className="flex items-center gap-1.5">
                        <Sparkles size={13} className="text-amber-400" />
                        Language Coaching (Default)
                      </span>
                      {!girlfriendMode && <Check size={14} className="text-amber-400" />}
                    </div>
                    <p className="text-[11px] text-amber-200/70 font-sans leading-relaxed">
                      All text is shown in English while Zoya always speaks to you in sweet Hindi for practice and coaching.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!girlfriendMode) {
                        if (!isAadhaarVerified && onOpenAadhaarModal) {
                          onOpenAadhaarModal();
                          return;
                        }
                        if (onToggleGirlfriendMode) onToggleGirlfriendMode();
                      } else {
                        if (onToggleGirlfriendMode) onToggleGirlfriendMode();
                      }
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1 ${
                      girlfriendMode
                        ? "bg-gradient-to-r from-rose-950/70 via-pink-900/50 to-rose-950/70 border-rose-400/70 text-rose-100 shadow-[0_0_18px_rgba(244,63,94,0.3)]"
                        : "bg-black/40 border-white/10 text-white/60 hover:text-white hover:bg-black/60"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-serif font-bold">
                      <span className="flex items-center gap-1.5">
                        <Heart size={13} className="text-rose-400 fill-rose-400" />
                        Girlfriend Mode
                      </span>
                      <div className="flex items-center gap-1.5">
                        {isAadhaarVerified ? (
                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1">
                            <ShieldCheck size={10} /> 18+
                          </span>
                        ) : (
                          <span className="text-[9px] font-mono px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-0.5">
                            <Lock size={9} /> 18+ Aadhaar
                          </span>
                        )}
                        {girlfriendMode && <Check size={14} className="text-rose-400" />}
                      </div>
                    </div>
                    <p className="text-[11px] text-rose-200/70 font-sans leading-relaxed">
                      Affectionate, sweet, and witty AI girlfriend with romantic banter and loving devotion.
                    </p>
                  </button>
                </div>
              </div>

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
                          <div className="text-[10px] text-white/45 truncate">{b.description}</div>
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
                    <h3 className="text-sm font-semibold text-white">Vocal Warmth &amp; Pitch</h3>
                    <p className="text-xs text-white/50">Higher pitch feels cute, bright &amp; smiling; lower feels soft, cozy &amp; calm</p>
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
                    <span>0.75x (Velvet Low)</span>
                    <span>1.00x (Real Woman)</span>
                    <span>1.35x (Bubbly High)</span>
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
                    <span>{isPlayingTest ? "Playing Preview Voice..." : "Preview Cute Voice Sample"}</span>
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

              {/* Persona & Relationship Mode */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Heart size={14} className="text-pink-400" /> Relationship & Persona Mode
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "girlfriend", label: "💖 Loving Girlfriend", desc: "Sweet, caring & romantic" },
                    { id: "witty", label: "🔥 Sassy Girlfriend", desc: "Playful teasing & wit" },
                    { id: "mild", label: "🌸 Calm Companion", desc: "Gentle & supportive" },
                  ].map((lvl) => {
                    const isSelected = (sassyLevel || "girlfriend") === lvl.id;
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => onSassyLevelChange(lvl.id)}
                        className={`p-3 rounded-xl border text-center transition cursor-pointer ${
                          isSelected
                            ? "bg-pink-500/20 border-pink-500/50 text-white shadow-lg shadow-pink-500/10"
                            : "bg-white/[0.02] border-white/5 text-white/60 hover:text-white"
                        }`}
                      >
                        <div className="text-xs font-semibold">{lvl.label}</div>
                        <div className="text-[10px] text-white/40 mt-0.5">{lvl.desc}</div>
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
                      onPlayDemoLine(d.line, d.action, d.expression, d.spokenHindi);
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
                {confirmingClear ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setConfirmingClear(false)}
                      className="px-3 py-1.5 rounded-xl text-xs font-medium bg-white/10 hover:bg-white/20 text-white/80 transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmingClear(false);
                        onClearMemory();
                      }}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-500 text-white border border-red-400/50 transition cursor-pointer"
                    >
                      Confirm Clear
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!hasMemory}
                    onClick={() => setConfirmingClear(true)}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-medium bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 disabled:opacity-30 transition cursor-pointer shrink-0"
                  >
                    Clear Memory
                  </button>
                )}
              </div>

              {/* Reset to Defaults */}
              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => {
                    onPitchChange(1.02);
                    onVoiceNameChange("Aoede");
                    onSelectAction("idle_breath");
                    onSelectExpression("neutral");
                    if (onSelectModelView) onSelectModelView("widescreen");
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
