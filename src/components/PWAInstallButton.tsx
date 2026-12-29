import React from "react";
import { Download, Crown } from "lucide-react";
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
        className={`p-2 md:p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-amber-200/80 hover:text-amber-100 hover:border-amber-400 transition-all border border-amber-400/30 shadow-md cursor-pointer group backdrop-blur-xl ${className}`}
        title="Download & Install Royal Zoya App"
      >
        <Download size={15} className="text-amber-400 group-hover:scale-110 transition-transform" />
      </button>
    );
  }

  if (variant === "full") {
    return (
      <button
        onClick={handleClick}
        className={`w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-950/40 via-yellow-950/25 to-black/60 hover:from-amber-900/40 hover:to-black/80 border border-amber-400/40 text-amber-100 font-serif font-medium text-xs flex items-center justify-between transition-all cursor-pointer shadow-lg active:scale-98 ${className}`}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
            <Download size={16} />
          </div>
          <div className="text-left font-serif">
            <div className="font-semibold text-amber-100 flex items-center gap-1.5">
              <span>{isInstalled ? "Royal App Installed" : "Install Royal App"}</span>
              <Crown size={12} className="text-amber-400" />
            </div>
            <div className="text-[10px] text-amber-200/60 font-sans">
              {isInstalled ? "Running in standalone royal mode" : "Download to Home Screen or Desktop"}
            </div>
          </div>
        </div>
        <span className="text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40">
          {isInstalled ? "Active" : "Install"}
        </span>
      </button>
    );
  }

  return (
    <button
      onClick={handleClick}
      className={`flex items-center gap-1.5 px-3 py-1.5 md:px-3.5 md:py-2 rounded-full bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-amber-600/25 hover:from-amber-500/35 hover:to-amber-600/35 text-amber-200 border border-amber-400/40 shadow-[0_0_15px_rgba(245,158,11,0.2)] cursor-pointer backdrop-blur-xl transition-all active:scale-95 group text-xs font-serif font-medium ${className}`}
      title="Download & Install Royal Zoya App"
    >
      <Download size={13} className="text-amber-400 group-hover:translate-y-0.5 transition-transform" />
      <span className="hidden sm:inline">Install App</span>
      <span className="sm:hidden">Install</span>
    </button>
  );
}
