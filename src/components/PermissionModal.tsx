import React, { useState } from "react";
import { motion } from "motion/react";
import { MicOff, MessageSquare, RefreshCw, X } from "lucide-react";

interface Props {
  onClose: () => void;
  onUseTextMode?: () => void;
  onRetry?: () => void;
}

export default function PermissionModal({ onClose, onUseTextMode, onRetry }: Props) {
  const [retrying, setRetrying] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleRetryPermission = async () => {
    setRetrying(true);
    setFeedback(null);
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
        if (onRetry) {
          onRetry();
        } else {
          onClose();
        }
      } else {
        setFeedback("Your browser does not support microphone access here. Please use text mode below.");
      }
    } catch (_) {
      setFeedback("Microphone access is still blocked. Allow it in your browser site settings, or type messages below.");
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md bg-[#0f0f16] border border-white/10 rounded-3xl p-7 shadow-2xl flex flex-col items-center text-center relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-500" />

        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-white/50 hover:text-white rounded-full bg-white/5 hover:bg-white/10 transition-colors"
          title="Close dialog"
        >
          <X size={16} />
        </button>

        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-pink-500/20 to-purple-500/20 border border-pink-500/30 flex items-center justify-center mb-5 shadow-[0_0_20px_rgba(236,72,153,0.2)]">
          <MicOff size={30} className="text-pink-400" />
        </div>

        <h2 className="text-xl font-bold text-white mb-2">Microphone Access Needed</h2>
        <p className="text-white/60 text-xs sm:text-sm mb-5 leading-relaxed">
          Zoya needs microphone permission for live hands-free conversational voice mode. You can also type your messages directly below without a microphone!
        </p>

        <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 text-left w-full mb-6 space-y-2">
          <p className="text-xs text-white/80 font-semibold flex items-center gap-1.5">
            <span>To enable voice microphone:</span>
          </p>
          <ol className="text-xs text-white/60 list-decimal pl-4 space-y-1.5 leading-relaxed">
            <li>
              Click the <strong>site settings / tune icon</strong> in your browser address bar.
            </li>
            <li>
              Set <strong>Microphone</strong> to <strong>Allow</strong>.
            </li>
            <li>
              Click <strong>&quot;Try Again&quot;</strong> below.
            </li>
          </ol>
        </div>

        {feedback && (
          <div className="w-full mb-4 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-200 text-xs leading-relaxed">
            {feedback}
          </div>
        )}

        <div className="flex flex-col w-full gap-2.5">
          {onUseTextMode && (
            <button
              onClick={onUseTextMode}
              className="w-full py-3 px-4 bg-gradient-to-r from-pink-500 via-purple-600 to-cyan-500 text-white font-semibold text-xs sm:text-sm rounded-xl hover:opacity-95 transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer"
            >
              <MessageSquare size={16} />
              <span>Type Messages Instead (No Mic Needed)</span>
            </button>
          )}

          <button
            onClick={handleRetryPermission}
            disabled={retrying}
            className="w-full py-2.5 px-4 bg-white/10 hover:bg-white/15 text-white font-medium text-xs sm:text-sm rounded-xl transition-all border border-white/10 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} className={retrying ? "animate-spin" : ""} />
            <span>{retrying ? "Checking Permission..." : "Try Microphone Again"}</span>
          </button>

          <button
            onClick={onClose}
            className="w-full py-2 px-4 text-white/50 hover:text-white text-xs transition-colors cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      </motion.div>
    </div>
  );
}
