import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Volume2 } from "lucide-react";

export type AssistantState = "idle" | "listening" | "processing" | "speaking";

export interface ZoyaVideoAvatarProps {
  state: AssistantState;
  lastZoyaMessage?: string;
  isMuted?: boolean;
}

// 16:9 Landscape Widescreen Videos (Cinematic HD for all screens)
export const ZOYA_VIDEOS = {
  idle: "/assets/aistudio/slight_head_movement__and_a_gentle_smile_while_looking_at_the_camera_72e9592e.mp4",
  thinking: "/assets/aistudio/angry__2__fe172e5f.mp4",
  talking: "/assets/aistudio/hand_moments__2__ed70bcb2.mp4",
};

export default function ZoyaVideoAvatar({
  state,
  lastZoyaMessage,
}: ZoyaVideoAvatarProps) {
  // Video element references
  const idleRef = useRef<HTMLVideoElement>(null);
  const thinkingRef = useRef<HTMLVideoElement>(null);
  const talkingRef = useRef<HTMLVideoElement>(null);

  // Active video type: 'idle' | 'thinking' | 'talking'
  const [activeVideo, setActiveVideo] = useState<"idle" | "thinking" | "talking">("idle");

  // State mapping:
  // - IDLE: idle video
  // - LISTENING: continue idle video (do not interrupt)
  // - PROCESSING: thinking video
  // - SPEAKING: talking video until voice ends
  useEffect(() => {
    let target: "idle" | "thinking" | "talking" = "idle";
    if (state === "speaking") {
      target = "talking";
    } else if (state === "processing") {
      target = "thinking";
    } else {
      target = "idle";
    }

    setActiveVideo(target);

    // Play helper with catch handler to prevent browser abort errors
    const playTarget = (videoEl: HTMLVideoElement | null) => {
      if (!videoEl) return;
      videoEl.currentTime = 0;
      const playPromise = videoEl.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {});
      }
    };

    const targetRef =
      target === "talking"
        ? talkingRef.current
        : target === "thinking"
        ? thinkingRef.current
        : idleRef.current;

    if (target === "idle") {
      if (targetRef && targetRef.paused) {
        targetRef.play().catch(() => {});
      }
    } else {
      playTarget(targetRef);
    }
  }, [state]);

  // Preload and initialize videos on mount
  useEffect(() => {
    const videos = [idleRef.current, thinkingRef.current, talkingRef.current];

    videos.forEach((v) => {
      if (v) {
        v.muted = true;
        v.load();
      }
    });

    if (idleRef.current) {
      idleRef.current.play().catch(() => {});
    }
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden select-none bg-black">
      {/* VIDEO 1: IDLE */}
      <video
        ref={idleRef}
        src={ZOYA_VIDEOS.idle}
        playsInline
        muted
        autoPlay
        loop
        preload="auto"
        controls={false}
        disablePictureInPicture
        className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-300 ease-in-out ${
          activeVideo === "idle" ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
        }`}
      />

      {/* VIDEO 2: THINKING */}
      <video
        ref={thinkingRef}
        src={ZOYA_VIDEOS.thinking}
        playsInline
        muted
        loop
        preload="auto"
        controls={false}
        disablePictureInPicture
        className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-300 ease-in-out ${
          activeVideo === "thinking" ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
        }`}
      />

      {/* VIDEO 3: TALKING */}
      <video
        ref={talkingRef}
        src={ZOYA_VIDEOS.talking}
        playsInline
        muted
        loop
        preload="auto"
        controls={false}
        disablePictureInPicture
        className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-300 ease-in-out ${
          activeVideo === "talking" ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
        }`}
      />

      {/* Gradient Scrims for Floating Header and Floating Voice Dock contrast */}
      <div className="pointer-events-none absolute inset-0 z-20">
        <div className="absolute inset-x-0 top-0 h-36 md:h-44 bg-gradient-to-b from-black/85 via-black/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-52 md:h-64 bg-gradient-to-t from-black/95 via-black/50 to-transparent" />
      </div>

      {/* THINKING STATE: Glowing futuristic loading rings */}
      {state === "processing" && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="relative flex items-center justify-center"
          >
            <div className="w-24 h-24 md:w-28 md:h-28 rounded-full border-2 border-sky-400/20 border-t-sky-400 animate-spin" />
            <div
              className="absolute w-16 h-16 md:w-20 md:h-20 rounded-full border border-sky-300/30 border-b-cyan-300 animate-spin"
              style={{ animationDirection: "reverse", animationDuration: "2s" }}
            />
            <div className="absolute w-3 h-3 rounded-full bg-sky-300 shadow-[0_0_16px_#38bdf8] animate-ping" />
          </motion.div>
        </div>
      )}

      {/* SPEAKING STATE: Live Subtitle Caption */}
      {state === "speaking" && lastZoyaMessage && (
        <div className="pointer-events-none absolute inset-x-4 bottom-32 md:bottom-36 z-30 flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-lg px-5 py-3 md:px-6 md:py-3.5 rounded-2xl bg-[#090a12]/90 border border-pink-500/35 backdrop-blur-xl shadow-2xl text-center"
          >
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <Volume2 size={13} className="text-pink-400 animate-pulse" />
              <span className="text-[10px] font-mono text-pink-300 uppercase tracking-widest">
                Zoya Speaking
              </span>
            </div>
            <p className="text-xs md:text-sm text-white font-medium line-clamp-3 leading-relaxed">
              {lastZoyaMessage}
            </p>
          </motion.div>
        </div>
      )}
    </div>
  );
}
