import React, { useState, useEffect, useRef } from "react";
import { motion } from "motion/react";
import { Crosshair, Cpu, UserCheck, Hand, Smile } from "lucide-react";
import { BodyAction, FacialExpression, BODY_ACTIONS, FACIAL_EXPRESSIONS } from "../utils/wordActionMatcher";

import zoyaWarmIdle from "../assets/images/zoya_portrait_warm_idle_1797510470708.jpg";
import zoyaSassySmirk from "../assets/images/zoya_portrait_sassy_smirk_1797510469245.jpg";
import zoyaNamasteSaree from "../assets/images/zoya_portrait_namaste_saree_1797510470250.jpg";
import zoyaLaughing from "../assets/images/zoya_portrait_laughing_1797510469885.jpg";
import zoyaThinking from "../assets/images/zoya_portrait_thinking_1797510470749.jpg";
import zoyaSpeaking from "../assets/images/zoya_portrait_speaking_1797510469799.jpg";
import zoyaDramaticShrug from "../assets/images/zoya_action_dramatic_shrug_1797511668626.jpg";
import zoyaFacepalm from "../assets/images/zoya_action_facepalm_1797511667450.jpg";
import zoyaPointing from "../assets/images/zoya_action_pointing_1797511670381.jpg";
import zoyaCrossedArms from "../assets/images/zoya_action_crossed_arms_1797511670597.jpg";
import zoyaCelebration from "../assets/images/zoya_action_celebration_1797511671658.jpg";
import zoyaEyeRoll from "../assets/images/zoya_expression_eye_roll_1797511673385.jpg";

interface RealHumanZoyaModelProps {
  action: BodyAction;
  expression: FacialExpression;
  focusPriority?: "action" | "expression";
  state: "idle" | "listening" | "processing" | "speaking";
  lipsFactor: number;
  showBlink: boolean;
  glowColor: string;
  ringStyle: string;
  detectedWord: string | null;
  wardrobe?: "modern_fusion" | "royal_saree";
  onOpenSettings?: () => void;
}

const REAL_HUMAN_POSES: Record<BodyAction, string> = {
  idle_breath: zoyaWarmIdle,
  namaste: zoyaNamasteSaree,
  hand_on_hip: zoyaSassySmirk,
  thinking_chin: zoyaThinking,
  dramatic_shrug: zoyaDramaticShrug,
  facepalm: zoyaFacepalm,
  pointing: zoyaPointing,
  laughing: zoyaLaughing,
  crossed_arms: zoyaCrossedArms,
  celebration: zoyaCelebration,
  speaking_gesture: zoyaSpeaking,
};

const REAL_HUMAN_EXPRESSIONS: Record<FacialExpression, string> = {
  sassy_smirk: zoyaSassySmirk,
  eye_roll: zoyaEyeRoll,
  shocked_drama: zoyaFacepalm,
  laughing: zoyaLaughing,
  thinking: zoyaThinking,
  warm_smile: zoyaWarmIdle,
  deadpan: zoyaCrossedArms,
  neutral: zoyaWarmIdle,
};

const ALL_PORTRAITS = [
  zoyaWarmIdle,
  zoyaSassySmirk,
  zoyaNamasteSaree,
  zoyaLaughing,
  zoyaThinking,
  zoyaSpeaking,
  zoyaDramaticShrug,
  zoyaFacepalm,
  zoyaPointing,
  zoyaCrossedArms,
  zoyaCelebration,
  zoyaEyeRoll,
];

export default function RealHumanZoyaModel({
  action,
  expression,
  focusPriority = "action",
  state,
  lipsFactor,
  showBlink,
  glowColor,
  ringStyle,
  detectedWord,
  wardrobe = "modern_fusion",
}: RealHumanZoyaModelProps) {
  const [showMesh, setShowMesh] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [gazeOffset, setGazeOffset] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Preload all 12 real-woman hand movement & facial expression portraits on mount
  useEffect(() => {
    ALL_PORTRAITS.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // Subtle natural head-follow response to cursor position
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
      setGazeOffset({ x: nx * 3.5, y: ny * 2.5 });
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", handlePointerMove);
  }, []);

  const getDisplayImage = (): string => {
    if (wardrobe === "royal_saree" || action === "namaste") {
      return zoyaNamasteSaree;
    }
    if (focusPriority === "expression") {
      return REAL_HUMAN_EXPRESSIONS[expression] || zoyaWarmIdle;
    }
    if (state === "speaking" && action === "idle_breath") {
      return zoyaSpeaking;
    }
    if (action !== "idle_breath") {
      return REAL_HUMAN_POSES[action];
    }
    return REAL_HUMAN_EXPRESSIONS[expression] || zoyaWarmIdle;
  };

  const activeImageUrl = getDisplayImage();
  const [previousImageUrl, setPreviousImageUrl] = useState<string>(activeImageUrl);
  const lastActiveRef = useRef<string>(activeImageUrl);

  useEffect(() => {
    if (lastActiveRef.current !== activeImageUrl) {
      setPreviousImageUrl(lastActiveRef.current);
      lastActiveRef.current = activeImageUrl;
    }
  }, [activeImageUrl]);

  const currentActionDef = BODY_ACTIONS.find((b) => b.id === action) || BODY_ACTIONS[0];
  const currentExpressionDef = FACIAL_EXPRESSIONS.find((e) => e.id === expression) || FACIAL_EXPRESSIONS[0];

  const postureTilt =
    action === "hand_on_hip"
      ? -1.2
      : action === "dramatic_shrug"
      ? 1.5
      : action === "thinking_chin"
      ? -0.8
      : action === "celebration"
      ? 0.8
      : 0;

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-sm md:max-w-md aspect-[3.6/4.6] flex items-center justify-center select-none pointer-events-auto"
    >
      <div
        className={`relative w-full h-full rounded-[28px] overflow-hidden border bg-[#0c0a0d] shadow-2xl transition-all duration-500 ${ringStyle}`}
        style={{
          boxShadow:
            state === "speaking"
              ? `0 20px 55px -12px ${glowColor}55, inset 0 0 24px rgba(0,0,0,0.65)`
              : `0 18px 45px -12px rgba(0,0,0,0.85), inset 0 0 20px rgba(0,0,0,0.55)`,
        }}
      >
        {!imgError ? (
          <div className="absolute inset-0 w-full h-full">
            {/* Base layer prevents blank gap during crossfade */}
            <img
              src={previousImageUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover object-top"
              referrerPolicy="no-referrer"
            />
            {/* Active real-woman layer with organic breathing, hand gesture transition & subtle gaze response */}
            <motion.div
              key={activeImageUrl}
              initial={{ opacity: 0.15, scale: 1.015 }}
              animate={{
                opacity: 1,
                scale: state === "speaking" ? [1.01, 1.02 + lipsFactor * 0.008, 1.01] : [1, 1.008, 1],
                x: gazeOffset.x,
                y: state === "speaking" ? [gazeOffset.y, gazeOffset.y - 2.5, gazeOffset.y] : [gazeOffset.y, gazeOffset.y - 1.5, gazeOffset.y],
                rotate: postureTilt,
              }}
              transition={{
                opacity: { duration: 0.24, ease: "easeOut" },
                scale: { duration: state === "speaking" ? 1.35 : 4.2, repeat: Infinity, ease: "easeInOut" },
                y: { duration: 3.6, repeat: Infinity, ease: "easeInOut" },
                x: { duration: 0.25, ease: "easeOut" },
                rotate: { duration: 0.35, ease: "easeOut" },
              }}
              className="absolute inset-0 w-full h-full origin-center"
            >
              <img
                src={activeImageUrl}
                alt={`Zoya - ${currentActionDef.label} with ${currentExpressionDef.label}`}
                className="w-full h-full object-cover object-top"
                referrerPolicy="no-referrer"
                loading="eager"
                onError={() => setImgError(true)}
              />
            </motion.div>
          </div>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-stone-900 to-neutral-950 text-stone-300 p-6 text-center">
            <UserCheck size={36} className="text-rose-400 mb-3" />
            <p className="text-sm font-medium text-white">Zoya Studio Portrait</p>
            <p className="text-xs text-stone-400 mt-1">{currentActionDef.label}</p>
          </div>
        )}

        {/* Warm Studio Scrim for Crisp Bottom Readability */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/85 via-transparent to-black/30" />

        {/* Subtle Audio-Reactive Vocal Warmth */}
        {state === "speaking" && (
          <div
            className="absolute inset-x-0 bottom-0 h-24 pointer-events-none transition-opacity duration-150"
            style={{
              opacity: 0.2 + lipsFactor * 0.3,
              background: `radial-gradient(ellipse at 50% 100%, ${glowColor}50, transparent 70%)`,
            }}
          />
        )}

        {/* Natural Micro-Blink Simulation */}
        {showBlink && (
          <div className="absolute inset-0 bg-black/8 pointer-events-none transition-opacity duration-100" />
        )}

        {/* Optional Facial Landmark Overlay */}
        {showMesh && (
          <svg
            className="absolute inset-0 w-full h-full z-20 pointer-events-none"
            viewBox="0 0 100 120"
          >
            <g stroke={glowColor} strokeWidth="0.35" opacity="0.5" fill="none">
              <circle cx="50" cy="30" r="1.2" fill="#ef4444" />
              <circle cx="39" cy={showBlink ? 39 : 37} r="2.8" />
              <circle cx="61" cy={showBlink ? 39 : 37} r="2.8" />
              <path d="M 33,32 Q 39,29 45,32" strokeWidth="0.6" />
              <path d="M 55,32 Q 61,29 67,32" strokeWidth="0.6" />
              <line x1="50" y1="33" x2="50" y2="45" strokeWidth="0.5" />
              <path
                d={`M 43,58 Q 50,${56 - lipsFactor * 3} 57,58 Q 50,${60 + lipsFactor * 5} 43,58 Z`}
                strokeWidth="0.8"
                fill={`${glowColor}22`}
              />
              <path d="M 38,66 Q 50,74 62,66" strokeWidth="0.45" strokeDasharray="1 2" />
            </g>
          </svg>
        )}
      </div>
    </div>
  );
}
