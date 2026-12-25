import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Download,
  Smartphone,
  Monitor,
  CheckCircle2,
  ExternalLink,
  Share,
  X,
  ShieldCheck,
  Zap,
  Globe,
  Radio,
} from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";

interface InstallAppModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function InstallAppModal({ isOpen, onClose }: InstallAppModalProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, isDesktop, install } = usePWAInstall();
  const [activeTab, setActiveTab] = useState<"quick" | "android" | "ios" | "desktop">("quick");
  const [installSuccess, setInstallSuccess] = useState(false);

  if (!isOpen) return null;

  const handleInstallClick = async () => {
    if (isInstallable) {
      const res = await install();
      if (res) {
        setInstallSuccess(true);
      }
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-xl max-h-[90vh] flex flex-col rounded-3xl bg-[#0c0d16] border border-white/15 shadow-[0_0_50px_rgba(236,72,153,0.15)] text-white overflow-hidden"
        >
          {/* Header Banner */}
          <div className="relative p-6 pb-4 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-pink-950/40 via-purple-950/30 to-cyan-950/20">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl overflow-hidden border border-white/20 shadow-lg bg-black shrink-0">
                <img
                  src="/assets/aistudio/1_d895c6a4.png"
                  alt="Zoya AI"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-bold tracking-tight text-white">
                    Download & Install Zoya AI
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-pink-500/20 text-pink-300 border border-pink-500/30">
                    PWA v2.0
                  </span>
                </div>
                <p className="text-xs text-white/60">
                  Native standalone software for Android, iOS, Windows & Mac
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-white/10 text-white/60 hover:text-white transition-colors cursor-pointer"
              title="Close modal"
            >
              <X size={20} />
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex border-b border-white/10 px-6 pt-3 bg-black/30 gap-2 overflow-x-auto text-xs font-medium">
            <button
              onClick={() => setActiveTab("quick")}
              className={`pb-2.5 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "quick"
                  ? "border-pink-500 text-pink-400 font-semibold"
                  : "border-transparent text-white/50 hover:text-white"
              }`}
            >
              <Zap size={14} />
              <span>One-Click Install</span>
            </button>
            <button
              onClick={() => setActiveTab("android")}
              className={`pb-2.5 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "android"
                  ? "border-pink-500 text-pink-400 font-semibold"
                  : "border-transparent text-white/50 hover:text-white"
              }`}
            >
              <Smartphone size={14} />
              <span>Android Guide</span>
            </button>
            <button
              onClick={() => setActiveTab("ios")}
              className={`pb-2.5 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "ios"
                  ? "border-pink-500 text-pink-400 font-semibold"
                  : "border-transparent text-white/50 hover:text-white"
              }`}
            >
              <Share size={14} />
              <span>iOS / iPhone</span>
            </button>
            <button
              onClick={() => setActiveTab("desktop")}
              className={`pb-2.5 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "desktop"
                  ? "border-pink-500 text-pink-400 font-semibold"
                  : "border-transparent text-white/50 hover:text-white"
              }`}
            >
              <Monitor size={14} />
              <span>PC / Mac</span>
            </button>
          </div>

          {/* Tab Content */}
          <div className="p-6 overflow-y-auto max-h-[60vh] space-y-5 text-sm">
            {activeTab === "quick" && (
              <div className="space-y-4">
                {/* Standalone status badge */}
                {isInstalled ? (
                  <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 flex items-start gap-3">
                    <CheckCircle2 className="text-emerald-400 shrink-0 mt-0.5" size={20} />
                    <div>
                      <h4 className="font-semibold text-emerald-300">App Already Installed!</h4>
                      <p className="text-xs text-emerald-200/80 mt-1">
                        You are currently running Zoya AI in full standalone native app mode.
                        Voice features, audio playback, and video avatar are fully enabled.
                      </p>
                    </div>
                  </div>
                ) : installSuccess ? (
                  <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 flex items-start gap-3">
                    <CheckCircle2 className="text-emerald-400 shrink-0 mt-0.5" size={20} />
                    <div>
                      <h4 className="font-semibold text-emerald-300">Installation Initiated</h4>
                      <p className="text-xs text-emerald-200/80 mt-1">
                        Zoya AI is now installed on your home screen and desktop launcher.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-purple-900/20 via-pink-900/20 to-black border border-pink-500/30 flex flex-col items-center text-center gap-4">
                    <div className="w-16 h-16 rounded-3xl bg-pink-500/20 border border-pink-400/40 flex items-center justify-center shadow-[0_0_24px_rgba(236,72,153,0.3)]">
                      <Download size={30} className="text-pink-400 animate-bounce" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white">
                        Install Zoya AI on this Device
                      </h3>
                      <p className="text-xs text-white/70 max-w-sm mt-1">
                        Get the full standalone experience with zero browser frames, instant
                        microphone access, background caching, and home screen icon.
                      </p>
                    </div>

                    {isInstallable ? (
                      <button
                        onClick={handleInstallClick}
                        className="w-full sm:w-auto px-8 py-3 rounded-full bg-gradient-to-r from-pink-500 via-purple-600 to-cyan-500 text-white font-semibold shadow-lg hover:shadow-pink-500/30 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
                      >
                        <Download size={18} />
                        <span>Install App Now</span>
                      </button>
                    ) : isIOS ? (
                      <button
                        onClick={() => setActiveTab("ios")}
                        className="w-full sm:w-auto px-8 py-3 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold shadow-lg hover:scale-[1.02] active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
                      >
                        <Share size={18} />
                        <span>View iOS Install Steps</span>
                      </button>
                    ) : (
                      <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-3">
                        <button
                          onClick={() => setActiveTab(isAndroid ? "android" : "desktop")}
                          className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-white font-medium border border-white/20 transition-all cursor-pointer flex items-center justify-center gap-2 text-xs"
                        >
                          <Smartphone size={15} />
                          <span>How to Install on {isAndroid ? "Android" : "PC / Mac"}</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Benefits Grid */}
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                    <div className="flex items-center gap-2 text-pink-400 mb-1">
                      <Zap size={15} />
                      <span className="font-semibold text-xs text-white">Full-Screen UI</span>
                    </div>
                    <p className="text-[11px] text-white/60">
                      Edge-to-edge immersive view without browser toolbars or URL address bars.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                    <div className="flex items-center gap-2 text-cyan-400 mb-1">
                      <Radio size={15} />
                      <span className="font-semibold text-xs text-white">Offline Caching</span>
                    </div>
                    <p className="text-[11px] text-white/60">
                      Core assets and video loops cached for ultra-fast startup and smooth 60 FPS.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                    <div className="flex items-center gap-2 text-purple-400 mb-1">
                      <ShieldCheck size={15} />
                      <span className="font-semibold text-xs text-white">Secure Audio</span>
                    </div>
                    <p className="text-[11px] text-white/60">
                      Direct microphone integration with low-latency live conversational audio.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                    <div className="flex items-center gap-2 text-emerald-400 mb-1">
                      <Globe size={15} />
                      <span className="font-semibold text-xs text-white">Cross-Platform</span>
                    </div>
                    <p className="text-[11px] text-white/60">
                      Works seamlessly across Android APK/PWA, iPhone, iPad, Windows, and Mac.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "android" && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-white flex items-center gap-2">
                      <Smartphone className="text-emerald-400" size={18} />
                      Method 1: Instant Native WebAPK (Recommended)
                    </h4>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px]">
                      Zero Setup
                    </span>
                  </div>
                  <ol className="space-y-2.5 text-xs text-white/80 list-decimal list-inside leading-relaxed">
                    <li className="pl-1">
                      Open this URL in <strong>Google Chrome</strong> on your Android phone.
                    </li>
                    <li className="pl-1">
                      Tap the <strong>&quot;Install App&quot;</strong> button at the top header, or tap Chrome&apos;s <strong>three dots (&vellip;)</strong> menu.
                    </li>
                    <li className="pl-1">
                      Select <strong>&quot;Install app&quot;</strong>. Google Play Services automatically compiles and installs a signed <strong>WebAPK (.apk)</strong> into your Android app drawer.
                    </li>
                  </ol>
                </div>

                <div className="p-4 rounded-2xl bg-purple-950/30 border border-purple-500/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-white flex items-center gap-2">
                      <Download className="text-purple-400" size={18} />
                      Method 2: Download Standalone .APK Package
                    </h4>
                    <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono text-[10px]">
                      PWABuilder
                    </span>
                  </div>
                  <p className="text-xs text-white/70">
                    Need a raw signed <code>.apk</code> / <code>.aab</code> package for sideloading or distribution? Generate it directly using Microsoft PWABuilder:
                  </p>
                  <a
                    href="https://www.pwabuilder.com/reportcard?site=https://ais-pre-u4oy2qnqtytsrlcujig7q5-342228725185.asia-southeast1.run.app"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-medium text-xs shadow-md transition"
                  >
                    <span>Generate &amp; Download Android APK (.apk)</span>
                    <ExternalLink size={14} />
                  </a>
                </div>
              </div>
            )}

            {activeTab === "ios" && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                  <h4 className="font-semibold text-white flex items-center gap-2">
                    <Share className="text-sky-400" size={18} />
                    Apple iOS (iPhone & iPad Safari)
                  </h4>
                  <ol className="space-y-3 text-xs text-white/80 list-decimal list-inside leading-relaxed">
                    <li className="pl-1">
                      Open this link in <strong>Safari</strong> on your iPhone or iPad.
                    </li>
                    <li className="pl-1">
                      Tap the <strong>Share</strong> button at the bottom of the screen (the square with an arrow pointing up <span className="inline-block px-1.5 py-0.5 rounded bg-white/10 font-mono text-[10px]">📤</span>).
                    </li>
                    <li className="pl-1">
                      Scroll down and tap <strong>&quot;Add to Home Screen&quot;</strong> (<span className="inline-block px-1.5 py-0.5 rounded bg-white/10 font-mono text-[10px]">➕</span>).
                    </li>
                    <li className="pl-1">
                      Tap <strong>&quot;Add&quot;</strong> in the top-right corner. Zoya will now open in full-screen native mode from your home screen!
                    </li>
                  </ol>
                </div>
              </div>
            )}

            {activeTab === "desktop" && (
              <div className="space-y-4">
                {/* 1-Click Desktop Installer */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/40 via-cyan-950/30 to-black border border-purple-500/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-white flex items-center gap-2">
                      <Monitor className="text-cyan-400" size={18} />
                      Native PC Desktop App (Windows &amp; Mac)
                    </h4>
                    <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono text-[10px]">
                      Recommended
                    </span>
                  </div>
                  <p className="text-xs text-white/70">
                    Runs in its own borderless desktop window with taskbar pin, desktop icon, and instant full-screen widescreen 16:9 video avatar.
                  </p>
                  {isInstallable ? (
                    <button
                      onClick={handleInstallClick}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-pink-500 via-purple-600 to-cyan-500 text-white font-semibold text-xs shadow-lg hover:opacity-95 transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Download size={15} />
                      <span>Install PC Desktop App Now</span>
                    </button>
                  ) : (
                    <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white/80 space-y-2">
                      <p className="font-medium text-pink-300">Quick 2-Second Install in Browser:</p>
                      <ol className="list-decimal list-inside space-y-1 text-white/70">
                        <li>Look at the right side of your Chrome/Edge address bar.</li>
                        <li>Click the <strong>Install App icon (computer monitor with down arrow 📥)</strong>.</li>
                        <li>Click <strong>Install</strong> — Zoya will open as a desktop software window!</li>
                      </ol>
                    </div>
                  )}
                </div>

                {/* Windows Package Builder */}
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-white flex items-center gap-2">
                      <Download className="text-pink-400" size={18} />
                      Package into Windows Installer (.MSIX / .EXE)
                    </h4>
                    <span className="px-2 py-0.5 rounded bg-white/10 text-white/70 font-mono text-[10px]">
                      Windows Store / MSIX
                    </span>
                  </div>
                  <p className="text-xs text-white/70 leading-relaxed">
                    Need an offline Windows executable (<code>.msix</code> or <code>.exe</code>)? Generate a signed Windows desktop package with 1 click:
                  </p>
                  <a
                    href="https://www.pwabuilder.com/reportcard?site=https://ais-pre-u4oy2qnqtytsrlcujig7q5-342228725185.asia-southeast1.run.app"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs border border-white/15 transition cursor-pointer"
                  >
                    <span>Generate Windows PC Package (.msix / .exe)</span>
                    <ExternalLink size={14} />
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="p-4 border-t border-white/10 bg-black/40 flex items-center justify-between">
            <div className="text-[11px] text-white/50 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Offline-ready Service Worker Active</span>
            </div>
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-all cursor-pointer"
            >
              Done
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
