import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";

export type AssistantState = "idle" | "listening" | "processing" | "speaking";

export interface ZoyaVideoAvatarProps {
  state: AssistantState;
  lastZoyaMessage?: string;
  isMuted?: boolean;
  audioLevel?: number;
}

// 16:9 Landscape Widescreen Videos (Direct 1080p Studio Video Feeds)
export const ZOYA_VIDEOS = {
  idle: "/assets/aistudio/slight_head_movement__and_a_gentle_smile_while_looking_at_the_camera_72e9592e.mp4",
  thinking: "/assets/aistudio/happy__2__f2c69e5a.mp4",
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

  // Smooth natural state mapping
  useEffect(() => {
    let target: "idle" | "thinking" | "talking" = "idle";
    if (state === "speaking") {
      target = "talking";
    } else if (state === "processing") {
      target = "thinking";
    } else {
      // During idle and while listening to user, keep attentive eye contact with gentle smile
      target = "idle";
    }

    setActiveVideo(target);

    const playTarget = (videoEl: HTMLVideoElement | null) => {
      if (!videoEl) return;
      if (videoEl.paused) {
        const playPromise = videoEl.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {});
        }
      }
    };

    const targetRef =
      target === "talking"
        ? talkingRef.current
        : target === "thinking"
        ? thinkingRef.current
        : idleRef.current;

    playTarget(targetRef);
  }, [state]);

  // Preload and keep videos playing seamlessly in background
  useEffect(() => {
    const playAll = () => {
      const videos = [idleRef.current, thinkingRef.current, talkingRef.current];
      videos.forEach((v) => {
        if (v && v.paused) {
          v.muted = true;
          v.playsInline = true;
          v.play().catch(() => {});
        }
      });
    };

    const videos = [idleRef.current, thinkingRef.current, talkingRef.current];
    videos.forEach((v) => {
      if (v) {
        v.muted = true;
        v.playsInline = true;
        v.loop = true;
        v.load();
        v.play().catch(() => {});
      }
    });

    // Ensure seamless video autoplay on iOS/Android upon first user interaction
    window.addEventListener("touchstart", playAll, { passive: true, once: true });
    window.addEventListener("pointerdown", playAll, { passive: true, once: true });
    return () => {
      window.removeEventListener("touchstart", playAll);
      window.removeEventListener("pointerdown", playAll);
    };
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden select-none bg-black">
      {/* 100% Pure Native Video Feeds with zero movie overlays or dark shadows */}
      <div className="absolute inset-0 w-full h-full">
        {/* VIDEO 1: IDLE / ATTENTIVE LISTENING (Solid continuous base) */}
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
          className="absolute inset-0 w-full h-full object-cover object-center z-0"
        />

        {/* VIDEO 2: THINKING (Smooth cross-fade overlay) */}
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

        {/* VIDEO 3: TALKING (Smooth cross-fade overlay) */}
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
            activeVideo === "talking" ? "opacity-100 z-20" : "opacity-0 z-0 pointer-events-none"
          }`}
        />
      </div>

      {/* Natural, readable subtitles when speaking */}
      <AnimatePresence>
        {state === "speaking" && lastZoyaMessage && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-none absolute inset-x-4 bottom-28 md:bottom-32 z-30 flex items-center justify-center"
          >
            <div className="max-w-xl px-5 py-3 rounded-2xl bg-black/70 border border-white/15 backdrop-blur-xl text-center shadow-2xl">
              <p className="text-sm md:text-base text-white font-medium leading-relaxed drop-shadow">
                {lastZoyaMessage}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
