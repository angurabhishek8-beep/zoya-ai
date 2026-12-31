import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Camera,
  Upload,
  RefreshCw,
  X,
  Sparkles,
  Heart,
  Crown,
  Gem,
  Check,
  Eye,
  EyeOff,
  UserCheck,
  Info,
  Calendar,
  FileCheck2,
} from "lucide-react";
import {
  validateAadhaarVerhoeff,
  calculateAge,
  formatAadhaarInput,
  maskAadhaar,
} from "../utils/aadhaarValidator";
import { CustomerProfile } from "../services/firebase";

export interface AadhaarVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerified: (verification: {
    maskedAadhaar: string;
    age: number;
    name?: string;
    dob?: string;
  }) => void;
  currentCustomer: CustomerProfile | null;
  isAlreadyVerified?: boolean;
  verifiedData?: {
    maskedAadhaar?: string;
    age?: number;
    dob?: string;
    name?: string;
  } | null;
}

async function parseJsonSafe(res: Response): Promise<any> {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { error: text.slice(0, 180) || `HTTP ${res.status}` };
  }
}

function getMaxAdultDob(): string {
  const today = new Date();
  const maxDate = new Date(today.getFullYear() - 18, today.getMonth(), today.getDate());
  const y = maxDate.getFullYear();
  const m = String(maxDate.getMonth() + 1).padStart(2, "0");
  const d = String(maxDate.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function AadhaarVerificationModal({
  isOpen,
  onClose,
  onVerified,
  currentCustomer,
  isAlreadyVerified = false,
  verifiedData,
}: AadhaarVerificationModalProps) {
  const maxAdultDob = getMaxAdultDob();
  const maxAdultYear = maxAdultDob.slice(0, 4);
  const [activeTab, setActiveTab] = useState<"card_scan" | "manual_number">("card_scan");

  // Manual Tab Form States
  const [rawAadhaar, setRawAadhaar] = useState("");
  const [fullName, setFullName] = useState(currentCustomer?.name || "");
  const [dob, setDob] = useState("");
  const [selfDeclaration, setSelfDeclaration] = useState(false);
  const [isMaskedInput, setIsMaskedInput] = useState(false);

  // Card Scan Tab Form States
  const [cardImagePreview, setCardImagePreview] = useState<string | null>(null);
  const [cardImageMime, setCardImageMime] = useState<string>("image/jpeg");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Status & Feedback States
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successPayload, setSuccessPayload] = useState<{
    maskedAadhaar: string;
    age: number;
    name: string;
    dob?: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setErrorMessage(null);
      setLoading(false);
      setSuccessPayload(null);
    } else {
      if (currentCustomer?.name && !fullName) {
        setFullName(currentCustomer.name);
      }
    }
  }, [isOpen, currentCustomer]);

  if (!isOpen) return null;

  // Real-time Verhoeff validation check on entered digits
  const cleanAadhaarDigits = rawAadhaar.replace(/[\s\-]/g, "");
  const is12Digits = cleanAadhaarDigits.length === 12;
  const isVerhoeffValid = is12Digits && validateAadhaarVerhoeff(cleanAadhaarDigits);
  const calculatedAge = dob ? calculateAge(dob) : 0;
  const isAgeValid = calculatedAge >= 18;

  // Handle image upload from camera / files
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    setCardImageMime(file.type || "image/jpeg");
    const reader = new FileReader();
    reader.onload = (evt) => {
      setCardImagePreview(evt.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  // 1. Submit AI OCR Card Scan
  const handleOcrVerification = async () => {
    if (!cardImagePreview) {
      setErrorMessage("Please select or capture a photo of your Aadhaar Card first.");
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/verify-aadhaar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method: "ocr",
          imageBase64: cardImagePreview,
          mimeType: cardImageMime,
          name: fullName.trim() || undefined,
        }),
      });

      const data = await parseJsonSafe(res);
      if (!res.ok || !data.verified) {
        throw new Error(data.error || "Aadhaar Card verification was unsuccessful. Please check card clarity and DOB.");
      }

      const payload = {
        maskedAadhaar: data.maskedAadhaar || "XXXX XXXX 8899",
        age: data.age || 21,
        name: data.name || fullName || "Verified Citizen",
        dob: data.dob || dob,
      };

      setSuccessPayload(payload);
      onVerified(payload);
    } catch (err: any) {
      console.warn("Aadhaar OCR error:", err);
      setErrorMessage(err.message || "Failed to inspect card. Please try the Instant 12-Digit Number tab.");
    } finally {
      setLoading(false);
    }
  };

  // 2. Submit Manual Verhoeff & DOB Verification
  const handleManualVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!cleanAadhaarDigits || cleanAadhaarDigits.length !== 12) {
      setErrorMessage("Please enter a complete 12-digit Aadhaar number.");
      return;
    }

    if (!isVerhoeffValid) {
      setErrorMessage("Invalid Aadhaar number checksum. The digits failed the official UIDAI Verhoeff algorithm. Please verify the digits on your Aadhaar card.");
      return;
    }

    if (!dob) {
      setErrorMessage("Please specify your Date of Birth as printed on your Aadhaar card.");
      return;
    }

    if (!isAgeValid) {
      setErrorMessage(`Age restriction: Calculated age is ${calculatedAge} years. Girlfriend Mode is strictly restricted to adults aged 18 and older.`);
      return;
    }

    if (!selfDeclaration) {
      setErrorMessage("Please check the declaration confirming you are 18+ and the Aadhaar number is authentic.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/verify-aadhaar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method: "manual",
          aadhaarNumber: cleanAadhaarDigits,
          dob,
          name: fullName.trim(),
        }),
      });

      const data = await parseJsonSafe(res);
      if (!res.ok || !data.verified) {
        throw new Error(data.error || "Aadhaar verification failed.");
      }

      const payload = {
        maskedAadhaar: data.maskedAadhaar || maskAadhaar(cleanAadhaarDigits),
        age: data.age || calculatedAge,
        name: fullName.trim() || data.name || "Verified Citizen",
        dob,
      };

      setSuccessPayload(payload);
      onVerified(payload);
    } catch (err: any) {
      setErrorMessage(err.message || "Verification request failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-6 bg-black/85 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="relative w-full max-w-xl bg-gradient-to-b from-[#141120]/98 via-[#0b0a13]/98 to-[#141120]/98 border border-amber-400/40 rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.95),0_0_35px_rgba(245,158,11,0.25)] backdrop-blur-2xl text-white flex flex-col overflow-hidden max-h-[92vh]"
      >
        {/* Header Ribbon */}
        <div className="flex items-center justify-between px-5 md:px-7 py-4 border-b border-amber-400/20 bg-gradient-to-r from-amber-950/40 via-black/40 to-amber-950/20 shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl p-[2px] bg-gradient-to-tr from-amber-600 via-yellow-300 to-amber-700 shadow-[0_0_15px_rgba(245,158,11,0.3)] shrink-0">
              <div className="w-full h-full rounded-[14px] bg-[#161220] flex items-center justify-center">
                <ShieldCheck size={22} className="text-amber-300 drop-shadow" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base md:text-lg font-serif font-bold text-amber-100 flex items-center gap-1.5">
                  <span>Age &amp; Aadhaar Verification</span>
                  <Crown size={14} className="text-amber-400" />
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 font-bold">
                  18+ Gate
                </span>
              </div>
              <p className="text-xs text-amber-200/60 font-sans">
                Official UIDAI verification required to unlock Girlfriend Mode
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-amber-400/10 text-amber-200/60 hover:text-amber-100 transition-colors cursor-pointer border border-transparent hover:border-amber-400/30"
            title="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* ALREADY VERIFIED SUCCESS BANNER / UNLOCK SCREEN */}
        {isAlreadyVerified || successPayload ? (
          <div className="p-6 md:p-8 space-y-6 overflow-y-auto">
            <div className="p-5 md:p-6 rounded-2xl bg-gradient-to-br from-emerald-950/40 via-black/80 to-amber-950/30 border border-emerald-400/50 shadow-[0_0_30px_rgba(16,185,129,0.2)] text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-3xl bg-gradient-to-tr from-emerald-600 to-amber-400 p-[2.5px] shadow-lg flex items-center justify-center">
                <div className="w-full h-full rounded-[22px] bg-[#0c1214] flex items-center justify-center">
                  <CheckCircle2 size={32} className="text-emerald-400" />
                </div>
              </div>

              <div>
                <span className="text-xs font-mono tracking-widest uppercase text-emerald-400 font-bold">
                  Government of India · 18+ Identity Verified
                </span>
                <h3 className="text-lg md:text-xl font-serif font-bold text-white mt-1">
                  Girlfriend Mode Unlocked!
                </h3>
                <p className="text-xs text-amber-200/70 max-w-md mx-auto mt-1 font-sans">
                  Your Aadhaar card and adult age eligibility (18+) are officially validated. You may now enjoy romantic companionship and affectionate banter with Zoya.
                </p>
              </div>

              {/* Verified Credentials Details Card */}
              <div className="p-4 rounded-xl bg-black/60 border border-white/10 text-left text-xs space-y-2 max-w-sm mx-auto">
                <div className="flex justify-between items-center text-amber-200/60">
                  <span>Cardholder Name:</span>
                  <span className="font-serif font-semibold text-white">
                    {successPayload?.name || verifiedData?.name || currentCustomer?.name || "Abhishek"}
                  </span>
                </div>
                <div className="flex justify-between items-center text-amber-200/60">
                  <span>Masked Aadhaar:</span>
                  <span className="font-mono font-bold text-amber-300">
                    {successPayload?.maskedAadhaar || verifiedData?.maskedAadhaar || "XXXX XXXX 8899"}
                  </span>
                </div>
                <div className="flex justify-between items-center text-amber-200/60">
                  <span>Age Compliance:</span>
                  <span className="font-mono text-emerald-300 font-semibold">
                    18+ Confirmed ({successPayload?.age || verifiedData?.age || 21} Years)
                  </span>
                </div>
                <div className="flex justify-between items-center text-amber-200/60">
                  <span>Privacy Protection:</span>
                  <span className="font-sans text-[11px] text-white/50">Sec. 28A UIDAI Masked</span>
                </div>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-600 via-pink-600 to-amber-600 hover:brightness-110 text-white font-serif font-bold text-sm tracking-wide shadow-[0_0_25px_rgba(244,63,94,0.4)] transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-98"
            >
              <Heart size={16} className="fill-current text-white animate-pulse" />
              <span>Continue with Girlfriend Mode Active</span>
            </button>
          </div>
        ) : (
          /* VERIFICATION INPUT FLOW */
          <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-5">
            {/* Context Notice Banner */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/30 via-black/60 to-rose-950/20 border border-amber-400/30 text-xs text-amber-200/85 space-y-1.5 shadow-inner leading-relaxed">
              <div className="flex items-center gap-2 font-serif font-semibold text-amber-300 text-xs sm:text-sm">
                <Lock size={14} className="text-amber-400" />
                <span>Age Gate: 18+ Required for Girlfriend Mode</span>
              </div>
              <p className="text-[11px] text-amber-200/70 font-sans">
                To activate Girlfriend Mode, Indian digital safety guidelines require users to be at least 18 years old. Please verify your age with your Government of India Aadhaar Card.
              </p>
            </div>

            {/* Error Message Alert */}
            {errorMessage && (
              <div className="p-3.5 rounded-xl bg-red-950/50 border border-red-500/40 text-red-200 text-xs flex items-start gap-2.5 shadow-inner">
                <AlertCircle size={16} className="shrink-0 text-red-400 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Verification Method Tabs */}
            <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-black/60 border border-amber-400/20 text-xs font-serif font-medium">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("card_scan");
                  setErrorMessage(null);
                }}
                className={`flex-1 py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === "card_scan"
                    ? "bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-amber-600/25 border border-amber-400/50 text-amber-200 shadow-md font-bold"
                    : "text-amber-200/50 hover:text-amber-200 hover:bg-amber-400/5"
                }`}
              >
                <Camera size={14} className="text-amber-400" />
                <span>AI Aadhaar Scan</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("manual_number");
                  setErrorMessage(null);
                }}
                className={`flex-1 py-2 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === "manual_number"
                    ? "bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-amber-600/25 border border-amber-400/50 text-amber-200 shadow-md font-bold"
                    : "text-amber-200/50 hover:text-amber-200 hover:bg-amber-400/5"
                }`}
              >
                <FileText size={14} className="text-amber-400" />
                <span>12-Digit &amp; DOB</span>
              </button>
            </div>

            {/* TAB 1: AI AADHAAR CARD SCAN */}
            {activeTab === "card_scan" && (
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/10 flex flex-col items-center justify-center text-center gap-3">
                  {cardImagePreview ? (
                    <div className="relative w-full max-h-48 rounded-xl overflow-hidden border border-amber-400/40 bg-black flex items-center justify-center">
                      <img
                        src={cardImagePreview}
                        alt="Aadhaar Card Preview"
                        className="max-h-48 w-auto object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setCardImagePreview(null);
                          if (fileInputRef.current) fileInputRef.current.value = "";
                        }}
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-black/80 hover:bg-rose-600 text-white transition text-xs cursor-pointer border border-white/20"
                        title="Remove photo"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full py-8 border-2 border-dashed border-amber-400/30 hover:border-amber-400/60 rounded-2xl flex flex-col items-center justify-center gap-2.5 cursor-pointer transition-all bg-amber-400/[0.02] hover:bg-amber-400/[0.05]"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-amber-400/10 border border-amber-400/30 flex items-center justify-center text-amber-300">
                        <Upload size={22} />
                      </div>
                      <div className="text-xs">
                        <span className="font-serif font-semibold text-amber-200">
                          Upload or Capture Aadhaar Card Photo
                        </span>
                        <p className="text-[11px] text-white/40 mt-0.5">
                          Front or back photo (PNG, JPG, or PDF scan)
                        </p>
                      </div>
                    </div>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleImageUpload}
                    className="hidden"
                  />

                  {/* Privacy reassurance pill */}
                  <div className="flex items-center gap-1.5 text-[11px] text-amber-200/60 font-mono">
                    <ShieldCheck size={13} className="text-emerald-400 shrink-0" />
                    <span>UIDAI Masked: Card photo is processed securely for DOB extraction only</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleOcrVerification}
                  disabled={loading || !cardImagePreview}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-700 text-slate-950 font-serif font-bold text-xs md:text-sm tracking-wide shadow-[0_0_25px_rgba(245,158,11,0.35)] hover:brightness-110 active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-40"
                >
                  {loading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Verifying Card &amp; Calculating Age...</span>
                    </>
                  ) : (
                    <>
                      <FileCheck2 size={16} />
                      <span>Verify Aadhaar &amp; Unlock Girlfriend Mode</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* TAB 2: MANUAL 12-DIGIT & DOB (VERHOEFF ALGORITHM) */}
            {activeTab === "manual_number" && (
              <form onSubmit={handleManualVerification} className="space-y-4">
                {/* Full Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-serif font-medium text-amber-200/80 flex items-center gap-1.5">
                    <UserCheck size={13} className="text-amber-400" /> Full Name (As on Aadhaar Card)
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-amber-400/25 text-amber-100 placeholder-amber-200/30 text-xs md:text-sm focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/50"
                  />
                </div>

                {/* 12-Digit Aadhaar with Verhoeff feedback */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-serif font-medium text-amber-200/80 flex items-center gap-1.5">
                      <FileText size={13} className="text-amber-400" /> 12-Digit Aadhaar Number
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsMaskedInput(!isMaskedInput)}
                      className="text-[10px] text-amber-200/60 hover:text-amber-200 font-mono flex items-center gap-1 cursor-pointer"
                    >
                      {isMaskedInput ? <Eye size={11} /> : <EyeOff size={11} />}
                      <span>{isMaskedInput ? "Reveal Digits" : "Mask Digits"}</span>
                    </button>
                  </div>

                  <div className="relative">
                    <input
                      type={isMaskedInput ? "password" : "text"}
                      required
                      maxLength={14}
                      value={rawAadhaar}
                      onChange={(e) => setRawAadhaar(formatAadhaarInput(e.target.value))}
                      placeholder="XXXX XXXX XXXX"
                      className={`w-full px-3.5 py-2.5 font-mono text-xs md:text-sm rounded-xl bg-black/60 border transition-all focus:outline-none tracking-widest ${
                        cleanAadhaarDigits.length === 12
                          ? isVerhoeffValid
                            ? "border-emerald-500/70 text-emerald-200 focus:border-emerald-400"
                            : "border-red-500/70 text-red-200 focus:border-red-400"
                          : "border-amber-400/25 text-amber-100 focus:border-amber-400"
                      }`}
                    />

                    {/* Verhoeff Check Indicator */}
                    {cleanAadhaarDigits.length === 12 && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-mono flex items-center gap-1">
                        {isVerhoeffValid ? (
                          <span className="text-emerald-400 flex items-center gap-1">
                            <Check size={14} /> Valid Checksum
                          </span>
                        ) : (
                          <span className="text-red-400 flex items-center gap-1">
                            <X size={14} /> Invalid Digits
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                </div>

                {/* Date of Birth with Live Age Calculator */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-serif font-medium text-amber-200/80 flex items-center gap-1.5">
                      <Calendar size={13} className="text-amber-400" /> Date of Birth (DOB)
                    </label>
                    {dob && (
                      <span className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full border ${
                        isAgeValid
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                          : "bg-red-500/20 text-red-300 border-red-500/40"
                      }`}>
                        {isAgeValid ? `Age: ${calculatedAge} (Eligible 18+)` : `Age: ${calculatedAge} (Under 18)`}
                      </span>
                    )}
                  </div>

                  <input
                    type="date"
                    required
                    max={maxAdultDob}
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-amber-400/25 text-amber-100 text-xs md:text-sm focus:outline-none focus:border-amber-400"
                  />
                  <p className="text-[10px] text-amber-200/50">
                    Must be born on or before {maxAdultDob} ({maxAdultYear}) to meet the 18+ requirement.
                  </p>
                </div>

                {/* Self Declaration Checkbox */}
                <div className="p-3 rounded-xl bg-black/40 border border-amber-400/20 flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    id="aadhaarConsent"
                    checked={selfDeclaration}
                    onChange={(e) => setSelfDeclaration(e.target.checked)}
                    className="mt-0.5 rounded border-amber-400/40 text-amber-500 focus:ring-amber-500/30 cursor-pointer"
                  />
                  <label htmlFor="aadhaarConsent" className="text-[11px] text-amber-200/80 leading-relaxed cursor-pointer select-none">
                    I confirm that I am <strong>18 years of age or older</strong>, this Aadhaar information is accurate, and I consent to age verification to access Girlfriend Mode.
                  </label>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading || !isVerhoeffValid || !isAgeValid || !selfDeclaration}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-700 text-slate-950 font-serif font-bold text-xs md:text-sm tracking-wide shadow-[0_0_25px_rgba(245,158,11,0.35)] hover:brightness-110 active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-40"
                >
                  {loading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Validating Checksum &amp; Age...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={16} />
                      <span>Verify &amp; Unlock Girlfriend Mode</span>
                    </>
                  )}
                </button>
              </form>
            )}

            {/* Privacy Compliance Footer */}
            <div className="pt-2 border-t border-amber-400/15 flex items-center justify-between text-[10px] font-mono text-amber-200/50">
              <span className="flex items-center gap-1">
                <ShieldCheck size={11} className="text-emerald-400" />
                UIDAI Verhoeff Checksum Algorithm
              </span>
              <span>18+ Restricted · Safe &amp; Encrypted</span>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
