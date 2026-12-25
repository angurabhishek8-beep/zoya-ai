import React from "react";
import { Download } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";

interface PWAInstallButtonProps {
  onOpenModal: () => void;
  className?: string;
  variant?: "pill" | "icon" | "full";
}

export default function PWAInstallButton({
  onOpenModal,
  className = "",
  variant = "pill",
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, install } = usePWAInstall();

  // If already running standalone, we can still allow viewing download/install options or suppress
  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isInstallable) {
      const outcome = await install();
      if (!outcome) {
        onOpenModal();
      }
    } else {
      onOpenModal();
    }
  };

  if (variant === "icon") {
    return (
      <button
        onClick={handleClick}
        className={`p-2.5 rounded-full bg-black/50 hover:bg-black/70 text-white/90 hover:text-white transition-all border border-white/15 shadow-md cursor-pointer group backdrop-blur-md ${className}`}
        title="Download & Install Zoya App"
      >
        <Download size={16} className="text-pink-400 group-hover:scale-110 transition-transform" />
      </button>
    );
  }

  if (variant === "full") {
    return (
      <button
        onClick={handleClick}
        className={`w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-pink-500/20 via-purple-500/20 to-cyan-500/20 hover:from-pink-500/30 hover:to-cyan-500/30 border border-pink-500/40 text-white font-medium text-xs flex items-center justify-between transition-all cursor-pointer shadow-lg active:scale-98 ${className}`}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-pink-500/20 flex items-center justify-center text-pink-400">
            <Download size={16} />
          </div>
          <div className="text-left">
            <div className="font-semibold text-white">
              {isInstalled ? "App Installed (PWA)" : "Install Software / App"}
            </div>
            <div className="text-[10px] text-white/60">
              {isInstalled ? "Running in standalone mode" : "Download to Home Screen or Desktop"}
            </div>
          </div>
        </div>
        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-white/10 text-pink-300">
          {isInstalled ? "Installed" : "Install"}
        </span>
      </button>
    );
  }

  return (
    <button
      onClick={handleClick}
      className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-r from-pink-500/30 via-purple-600/30 to-cyan-500/30 hover:from-pink-500/40 hover:to-cyan-500/40 text-white border border-pink-500/40 shadow-lg shadow-pink-500/10 cursor-pointer backdrop-blur-md transition-all active:scale-95 group text-xs font-semibold ${className}`}
      title="Download & Install Zoya App"
    >
      <Download size={13} className="text-pink-400 group-hover:translate-y-0.5 transition-transform" />
      <span>Install App</span>
    </button>
  );
}
