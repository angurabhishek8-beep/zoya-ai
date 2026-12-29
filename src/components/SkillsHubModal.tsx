import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Sparkles,
  Check,
  Play,
  Download,
  Search,
  Crown,
  Gem,
  GraduationCap,
  Hand,
  MessageSquare,
  PhoneCall,
  Mail,
  Youtube,
  Instagram,
  Music,
  Video,
  Image as ImageIcon,
  Globe,
  Heart,
  Database,
  Clock,
  Zap,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import {
  SkillItem,
  SkillCategory,
  getStoredSkills,
  installAllSkills,
  toggleSkillInstallState,
  toggleSkillActiveState,
} from "../utils/skillsRegistry";

interface SkillsHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExecutePrompt: (prompt: string) => void;
  onOpenStudio?: (tab: "music" | "images" | "videos") => void;
  onOpenServices?: () => void;
  onOpenCustomerModal?: () => void;
  onOpenOptions?: () => void;
}

const CATEGORIES: Array<"All" | SkillCategory> = [
  "All",
  "Human Skills",
  "Communication",
  "Creative AI",
  "Knowledge",
  "Productivity",
  "Companion",
];

export default function SkillsHubModal({
  isOpen,
  onClose,
  onExecutePrompt,
  onOpenStudio,
  onOpenServices,
  onOpenCustomerModal,
  onOpenOptions,
}: SkillsHubModalProps) {
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<"All" | SkillCategory>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSkills(getStoredSkills());
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

  const showToast = (msg: string) => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setToastMessage(msg);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimeoutRef.current = null;
    }, 2800);
  };

  const handleInstallAll = () => {
    const updated = installAllSkills();
    setSkills(updated);
    showToast(`All ${updated.length} Royal Skills installed and fully operational!`);
  };

  const handleToggleInstall = (id: string, name: string) => {
    const updated = toggleSkillInstallState(id);
    setSkills(updated);
    const target = updated.find((s) => s.id === id);
    showToast(target?.installed ? `Installed ${name} successfully!` : `Uninstalled ${name}`);
  };

  const handleToggleActive = (id: string, name: string) => {
    const updated = toggleSkillActiveState(id);
    setSkills(updated);
    const target = updated.find((s) => s.id === id);
    showToast(target?.isActive ? `Activated ${name}` : `Deactivated ${name}`);
  };

  const handleStartUsing = (skill: SkillItem, customPrompt?: string) => {
    onClose();
    const promptToSend = customPrompt || skill.samplePrompts[0];

    if (skill.actionType === "studio" && onOpenStudio && skill.actionTarget) {
      onOpenStudio(skill.actionTarget as "music" | "images" | "videos");
      return;
    }

    if (skill.actionType === "service" && onOpenServices) {
      // If user clicked a specific prompt, execute it
      if (customPrompt) {
        onExecutePrompt(promptToSend);
      } else {
        onOpenServices();
      }
      return;
    }

    if (skill.actionType === "modal" && onOpenCustomerModal) {
      onOpenCustomerModal();
      return;
    }

    if (skill.actionType === "gesture" && onOpenOptions) {
      onOpenOptions();
      return;
    }

    // Default: Execute the skill's natural prompt via text/voice
    onExecutePrompt(promptToSend);
  };

  if (!isOpen) return null;

  const filteredSkills = skills.filter((skill) => {
    const matchesCategory = selectedCategory === "All" || skill.category === selectedCategory;
    const matchesQuery =
      searchQuery.trim() === "" ||
      skill.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      skill.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      skill.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesQuery;
  });

  const installedCount = skills.filter((s) => s.installed).length;
  const activeCount = skills.filter((s) => s.installed && s.isActive).length;

  const getSkillIcon = (iconName: string) => {
    switch (iconName) {
      case "GraduationCap":
        return <GraduationCap size={20} className="text-amber-400" />;
      case "Hand":
        return <Hand size={20} className="text-amber-300" />;
      case "MessageSquare":
        return <MessageSquare size={20} className="text-emerald-400" />;
      case "PhoneCall":
        return <PhoneCall size={20} className="text-cyan-400" />;
      case "Mail":
        return <Mail size={20} className="text-indigo-400" />;
      case "Youtube":
        return <Youtube size={20} className="text-rose-400" />;
      case "Instagram":
        return <Instagram size={20} className="text-pink-400" />;
      case "Music":
        return <Music size={20} className="text-purple-400" />;
      case "Video":
        return <Video size={20} className="text-amber-400" />;
      case "Image":
        return <ImageIcon size={20} className="text-yellow-400" />;
      case "Globe":
        return <Globe size={20} className="text-blue-400" />;
      case "Heart":
        return <Heart size={20} className="text-rose-400 fill-rose-400" />;
      case "Database":
        return <Database size={20} className="text-amber-300" />;
      case "Clock":
        return <Clock size={20} className="text-cyan-300" />;
      default:
        return <Sparkles size={20} className="text-amber-400" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-6 bg-black/85 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="relative w-full max-w-4xl bg-gradient-to-b from-[#141120]/98 via-[#0b0a13]/98 to-[#141120]/98 border border-amber-400/40 rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.9),0_0_35px_rgba(245,158,11,0.25)] backdrop-blur-2xl text-white flex flex-col overflow-hidden max-h-[92vh]"
      >
        {/* Toast Notification */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-gradient-to-r from-amber-600 to-yellow-500 text-slate-950 font-serif font-bold text-xs shadow-xl flex items-center gap-2 pointer-events-none"
            >
              <CheckCircle2 size={16} />
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 md:px-7 py-4 border-b border-amber-400/20 bg-gradient-to-r from-amber-950/30 via-black/40 to-amber-950/20 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl p-[2px] bg-gradient-to-tr from-amber-600 via-yellow-300 to-amber-700 shadow-[0_0_15px_rgba(245,158,11,0.3)] shrink-0">
              <div className="w-full h-full rounded-[14px] bg-[#161220] flex items-center justify-center">
                <Crown size={20} className="text-amber-300 drop-shadow" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base md:text-xl font-serif font-bold text-amber-100">
                  Royal Skills &amp; Intelligence Suite
                </h2>
                <span className="hidden sm:inline-block text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30">
                  {installedCount}/{skills.length} Installed
                </span>
              </div>
              <p className="text-xs text-amber-200/60 font-sans">
                Install, activate, and start using all human, communication, and creative skills
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleInstallAll}
              className="hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-700 text-slate-950 font-serif font-bold text-xs shadow-md hover:brightness-110 active:scale-95 transition-all cursor-pointer"
              title="Install and activate all skills with one click"
            >
              <Download size={13} />
              <span>Install All Skills</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-amber-400/10 text-amber-200/60 hover:text-amber-100 transition-colors cursor-pointer border border-transparent hover:border-amber-400/30"
              title="Close Skills Hub"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Search & Stats Strip */}
        <div className="p-4 md:px-7 border-b border-amber-400/15 bg-black/60 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          {/* Search Bar */}
          <div className="relative w-full sm:w-72">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-400/60" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills, triggers, or tags..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/50 border border-amber-400/25 text-amber-100 placeholder-amber-200/30 text-xs focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/50"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-amber-200/40 hover:text-amber-100"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto scrollbar-none pb-1 sm:pb-0 text-xs font-serif">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-amber-400/25 text-amber-200 border border-amber-400/50 font-bold"
                    : "text-amber-200/50 hover:text-amber-100 hover:bg-amber-400/5"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Mobile Install All Button */}
          <button
            onClick={handleInstallAll}
            className="sm:hidden w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-700 text-slate-950 font-serif font-bold text-xs"
          >
            <Download size={13} />
            <span>Install All Skills ({skills.length})</span>
          </button>
        </div>

        {/* Skills Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-7 space-y-4 scrollbar-thin scrollbar-thumb-amber-400/20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSkills.map((skill) => (
              <div
                key={skill.id}
                className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-black/60 via-[#120f1b]/80 to-black/80 border border-amber-400/25 hover:border-amber-400/50 transition-all flex flex-col justify-between gap-3 shadow-md hover:shadow-[0_0_20px_rgba(245,158,11,0.15)] group"
              >
                {/* Top Row: Icon, Title, and State */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-950/40 via-[#1b1528] to-black border border-amber-400/30 flex items-center justify-center shrink-0 shadow-inner group-hover:scale-105 transition-transform">
                      {getSkillIcon(skill.icon)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-serif font-bold text-amber-100 group-hover:text-amber-50">
                          {skill.name}
                        </h3>
                      </div>
                      {/* Zero-Pill Unboxed Category text */}
                      <div className="flex items-center gap-1.5 text-[11px] text-amber-200/60 font-sans mt-0.5">
                        <span>{skill.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{skill.version}</span>
                        <span aria-hidden="true">·</span>
                        <span className={skill.installed ? "text-emerald-400" : "text-amber-400/70"}>
                          {skill.installed ? "Installed" : "Not Installed"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Active Toggle Switch */}
                  <button
                    onClick={() => handleToggleActive(skill.id, skill.name)}
                    className="p-1 text-amber-200/60 hover:text-amber-200 transition cursor-pointer"
                    title={skill.isActive ? "Active skill (Click to pause)" : "Paused skill (Click to activate)"}
                  >
                    {skill.isActive ? (
                      <ToggleRight size={24} className="text-amber-400" />
                    ) : (
                      <ToggleLeft size={24} className="text-white/30" />
                    )}
                  </button>
                </div>

                {/* Description */}
                <p className="text-xs text-amber-200/75 font-sans leading-relaxed">
                  {skill.description}
                </p>

                {/* Interactive Sample Prompts (Click to Use Instantly) */}
                <div className="space-y-1.5 pt-1 border-t border-amber-400/10">
                  <span className="text-[10px] font-serif font-semibold text-amber-300/80 uppercase tracking-wider flex items-center gap-1">
                    <Zap size={11} className="text-amber-400" />
                    Try Live Prompts (Click to Run):
                  </span>
                  <div className="flex flex-col gap-1">
                    {skill.samplePrompts.slice(0, 2).map((prompt, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleStartUsing(skill, prompt)}
                        className="text-left text-[11px] text-amber-100/90 hover:text-amber-50 bg-black/40 hover:bg-amber-400/10 p-2 rounded-lg border border-amber-400/15 hover:border-amber-400/40 transition-all flex items-center justify-between group/prompt cursor-pointer"
                      >
                        <span className="truncate">&quot;{prompt}&quot;</span>
                        <ArrowRight size={12} className="text-amber-400/40 group-hover/prompt:text-amber-300 group-hover/prompt:translate-x-0.5 transition-all shrink-0 ml-1" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Action Buttons: Start Using & Install/Uninstall */}
                <div className="flex items-center gap-2 pt-2 border-t border-amber-400/10">
                  <button
                    onClick={() => handleStartUsing(skill)}
                    disabled={!skill.installed}
                    className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-700 hover:brightness-110 disabled:opacity-40 text-slate-950 font-serif font-bold text-xs tracking-wide shadow-md active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Play size={13} className="fill-current" />
                    <span>Start Using</span>
                  </button>

                  <button
                    onClick={() => handleToggleInstall(skill.id, skill.name)}
                    className={`py-2 px-3 rounded-xl text-xs font-serif border transition-all cursor-pointer ${
                      skill.installed
                        ? "bg-black/50 text-amber-200/70 border-amber-400/20 hover:text-rose-300 hover:border-rose-400/40"
                        : "bg-amber-500/20 text-amber-300 border-amber-400/50 hover:bg-amber-500/30"
                    }`}
                  >
                    {skill.installed ? "Installed" : "Install"}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filteredSkills.length === 0 && (
            <div className="p-8 text-center text-amber-200/50 font-serif text-sm">
              No skills found matching &quot;{searchQuery}&quot;. Try another term.
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
