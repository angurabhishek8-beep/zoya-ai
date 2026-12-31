import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  ChevronUp,
  ChevronDown,
  Volume2,
  Wand2,
  Zap,
  Check,
  Activity,
  Smile,
  User,
} from "lucide-react";
import {
  BODY_ACTIONS,
  FACIAL_EXPRESSIONS,
  BodyAction,
  FacialExpression,
} from "../utils/wordActionMatcher";

interface ActionMatrixControlProps {
  currentAction: BodyAction;
  currentExpression: FacialExpression;
  onSelectAction: (action: BodyAction) => void;
  onSelectExpression: (expression: FacialExpression) => void;
  autoWordSync: boolean;
  onToggleAutoWordSync: () => void;
  detectedWord: string | null;
  ruleExplanation?: string;
  onPlayDemoLine?: (line: string, action: BodyAction, expression: FacialExpression, spokenLine?: string) => void;
}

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

export default function ActionMatrixControl({
  currentAction,
  currentExpression,
  onSelectAction,
  onSelectExpression,
  autoWordSync,
  onToggleAutoWordSync,
  detectedWord,
  ruleExplanation,
  onPlayDemoLine,
}: ActionMatrixControlProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<"actions" | "expressions" | "demos">("actions");

  const currentActionDef = BODY_ACTIONS.find((a) => a.id === currentAction) || BODY_ACTIONS[0];
  const currentExpressionDef =
    FACIAL_EXPRESSIONS.find((e) => e.id === currentExpression) || FACIAL_EXPRESSIONS[0];

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col items-center z-30 select-none">
      {/* Floating Status Bar & Expand Toggle Button */}
      <div className="w-full bg-[#0d0d14]/90 border border-white/10 rounded-2xl p-2.5 px-4 backdrop-blur-xl shadow-2xl flex items-center justify-between gap-3">
        {/* Left: Active Pose and Expression Badges */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-0.5">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-pink-500/15 border border-pink-500/30 text-xs text-pink-300 font-medium whitespace-nowrap">
            <span>{currentActionDef.icon}</span>
            <span className="font-semibold">{currentActionDef.label}</span>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-violet-500/15 border border-violet-500/30 text-xs text-violet-300 font-medium whitespace-nowrap">
            <span>{currentExpressionDef.icon}</span>
            <span>{currentExpressionDef.label}</span>
          </div>

          {detectedWord && (
            <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-[11px] text-cyan-300 font-mono whitespace-nowrap">
              <Zap size={11} className="text-cyan-400" />
              <span>Word: &quot;{detectedWord}&quot;</span>
            </div>
          )}
        </div>

        {/* Right: Auto Word Sync Toggle & Open/Close button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleAutoWordSync}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono tracking-wider transition-all cursor-pointer ${
              autoWordSync
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                : "bg-white/5 text-white/50 border border-white/10 hover:text-white"
            }`}
            title="Auto Word-to-Action sync: triggers poses based on talking keywords"
          >
            <Activity size={12} className={autoWordSync ? "animate-pulse" : ""} />
            <span className="hidden md:inline">Word Sync</span>
            <span>{autoWordSync ? "ON" : "OFF"}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-medium border border-white/10 transition-all cursor-pointer"
          >
            <span className="hidden sm:inline">Actions Deck</span>
            {isExpanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
        </div>
      </div>

      {/* Expanded Actions & Expressions Matrix Drawer */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0, y: -10 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -10 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="w-full mt-2 bg-[#09090e]/95 border border-white/10 rounded-2xl p-4 backdrop-blur-2xl shadow-2xl flex flex-col gap-3 overflow-hidden"
          >
            {/* Tab navigation */}
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab("actions")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                    activeTab === "actions"
                      ? "bg-pink-500/20 text-pink-300 border border-pink-500/40"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  Body Actions ({BODY_ACTIONS.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("expressions")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                    activeTab === "expressions"
                      ? "bg-violet-500/20 text-violet-300 border border-violet-500/40"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  Face Expressions ({FACIAL_EXPRESSIONS.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("demos")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer flex items-center gap-1 ${
                    activeTab === "demos"
                      ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  <Wand2 size={12} />
                  <span>Word Demos</span>
                </button>
              </div>

              <div className="text-[11px] text-white/40 hidden sm:block">
                Trigger poses manually or let words sync
              </div>
            </div>

            {/* TAB 1: Body Actions Grid */}
            {activeTab === "actions" && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 max-h-52 overflow-y-auto pr-1 scrollbar-thin">
                {BODY_ACTIONS.map((act) => {
                  const isSelected = currentAction === act.id;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => onSelectAction(act.id)}
                      className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? "bg-gradient-to-br from-pink-500/25 to-purple-600/25 border-pink-500/60 shadow-lg shadow-pink-500/10 text-white"
                          : "bg-white/[0.03] border-white/5 hover:bg-white/[0.08] text-white/70 hover:text-white"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-base">{act.icon}</span>
                        {isSelected && <Check size={12} className="text-pink-400" />}
                      </div>
                      <div className="text-xs font-medium text-white truncate mt-1">
                        {act.label}
                      </div>
                      <div className="text-[10px] text-white/50 truncate">{act.description}</div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* TAB 2: Facial Expressions Grid */}
            {activeTab === "expressions" && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-52 overflow-y-auto pr-1 scrollbar-thin">
                {FACIAL_EXPRESSIONS.map((exp) => {
                  const isSelected = currentExpression === exp.id;
                  return (
                    <button
                      key={exp.id}
                      type="button"
                      onClick={() => onSelectExpression(exp.id)}
                      className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? "bg-gradient-to-br from-violet-500/25 to-cyan-500/25 border-violet-500/60 shadow-lg shadow-violet-500/10 text-white"
                          : "bg-white/[0.03] border-white/5 hover:bg-white/[0.08] text-white/70 hover:text-white"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="text-base">{exp.icon}</span>
                        {isSelected && <Check size={12} className="text-violet-400" />}
                      </div>
                      <div className="text-xs font-medium text-white truncate mt-1">
                        {exp.label}
                      </div>
                      <div className="text-[10px] text-white/50 truncate">{exp.desc}</div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* TAB 3: Word-to-Talking Demos */}
            {activeTab === "demos" && (
              <div className="flex flex-col gap-2 max-h-56 overflow-y-auto pr-1 scrollbar-thin">
                <p className="text-xs text-white/60">
                  Click any talking scenario to hear Zoya speak in Hindi and trigger the matching body gesture and expression simultaneously:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {DEMO_LINES.map((demo, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        onPlayDemoLine && onPlayDemoLine(demo.line, demo.action, demo.expression, demo.spokenHindi)
                      }
                      className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/5 hover:border-cyan-500/30 text-left transition-all cursor-pointer group flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-cyan-300">
                        <span>{demo.label}</span>
                        <Volume2 size={13} className="text-pink-400 opacity-70 group-hover:opacity-100" />
                      </div>
                      <div className="text-[11px] text-white/70 italic font-serif line-clamp-2 mt-1">
                        &quot;{demo.line}&quot;
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Explanation footer */}
            {ruleExplanation && (
              <div className="text-[11px] text-cyan-300/80 bg-cyan-950/20 border border-cyan-500/20 rounded-xl p-2 px-3 flex items-center gap-2">
                <Sparkles size={13} className="text-cyan-400 shrink-0" />
                <span className="truncate">{ruleExplanation}</span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
