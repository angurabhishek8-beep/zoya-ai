import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  User as UserIcon,
  X,
  LogIn,
  UserPlus,
  Mail,
  Lock,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Clock,
  MessageSquare,
  HelpCircle,
  ShieldCheck,
  ChevronRight,
  Crown,
  Gem,
  Phone,
  KeyRound,
  ArrowRight,
  Check,
  RotateCw,
} from "lucide-react";
import {
  auth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  signInAnonymously,
  updateProfile,
  CustomerProfile,
  createOrUpdateCustomerProfile,
  getCustomerProfile,
  getCustomerInquiries,
  CustomerInquiryItem,
} from "../services/firebase";

export interface CustomerAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCustomer: CustomerProfile | null;
  onCustomerLogin: (profile: CustomerProfile) => void;
  onCustomerLogout: () => void;
  onSelectCustomerPrompt?: (prompt: string) => void;
  girlfriendMode?: boolean;
  isAadhaarVerified?: boolean;
  onOpenAadhaarModal?: () => void;
  verifiedData?: { maskedAadhaar?: string; age?: number } | null;
  isTrialExpired?: boolean;
  guestTimeLeft?: number;
  onStartGuestTrial?: (name: string) => Promise<void> | void;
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

function normalizeDialCode(code: string): string {
  return code.split("-")[0] || "+91";
}

export default function CustomerAuthModal({
  isOpen,
  onClose,
  currentCustomer,
  onCustomerLogin,
  onCustomerLogout,
  onSelectCustomerPrompt,
  girlfriendMode = false,
  isAadhaarVerified = false,
  onOpenAadhaarModal,
  verifiedData,
  isTrialExpired = false,
  guestTimeLeft,
  onStartGuestTrial,
}: CustomerAuthModalProps) {
  const [activeTab, setActiveTab] = useState<"phone" | "guest" | "email" | "profile">("phone");
  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [receivedOtp, setReceivedOtp] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Email login state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegisteringEmail, setIsRegisteringEmail] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successNotice, setSuccessNotice] = useState("");
  const [inquiries, setInquiries] = useState<CustomerInquiryItem[]>([]);
  const [loadingInquiries, setLoadingInquiries] = useState(false);
  const inquiryRequestRef = useRef(0);

  const formatInquiryDate = (raw: any): string => {
    if (!raw) return "Just now";
    const ms = typeof raw?.seconds === "number" ? raw.seconds * 1000 : Date.parse(String(raw));
    if (!Number.isFinite(ms)) return "Recent";
    return new Date(ms).toLocaleDateString();
  };

  useEffect(() => {
    let timer: any;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (!isOpen) {
      setPassword("");
      setErrorMessage("");
      setSuccessNotice("");
      return;
    }
    if (currentCustomer && !currentCustomer.isGuest) {
      setActiveTab("profile");
      loadInquiries(currentCustomer.id);
    } else if (isTrialExpired) {
      setActiveTab("phone");
      setErrorMessage("Your 15-minute guest trial has expired! Please verify your phone number to continue.");
    } else {
      setActiveTab("phone");
      setInquiries([]);
    }
  }, [currentCustomer, isOpen, isTrialExpired]);

  const loadInquiries = async (uid: string) => {
    const requestId = ++inquiryRequestRef.current;
    setLoadingInquiries(true);
    try {
      const items = await getCustomerInquiries(uid);
      if (inquiryRequestRef.current === requestId) {
        setInquiries(items || []);
      }
    } catch (err) {
      console.warn("Could not load inquiries:", err);
    } finally {
      if (inquiryRequestRef.current === requestId) {
        setLoadingInquiries(false);
      }
    }
  };

  if (!isOpen) return null;

  // Handle Send OTP
  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanDigits = phoneNumber.replace(/[\s\-\(\)]/g, "");
    if (cleanDigits.length < 10) {
      setErrorMessage("Please enter a valid 10-digit mobile number.");
      return;
    }
    setLoading(true);
    setErrorMessage("");
    setSuccessNotice("");

    const dialCode = normalizeDialCode(countryCode);
    const fullPhone = `${dialCode} ${cleanDigits}`;

    try {
      const res = await fetch("/api/auth/phone/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: fullPhone, name: name.trim() || undefined }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.success) {
        setErrorMessage(data.error || "Failed to send verification code. Please try again.");
        return;
      }

      setOtpSent(true);
      setReceivedOtp(data.otp || null);
      setResendCooldown(30);
      setSuccessNotice(`Verification code sent to ${fullPhone}!`);
    } catch (err: any) {
      setErrorMessage(err.message || "Network error while sending verification code.");
    } finally {
      setLoading(false);
    }
  };

  // Handle Verify OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = otpCode.trim();
    if (!cleanCode || cleanCode.length < 4) {
      setErrorMessage("Please enter the 6-digit verification code.");
      return;
    }
    setLoading(true);
    setErrorMessage("");
    setSuccessNotice("");

    const dialCode = normalizeDialCode(countryCode);
    const fullPhone = `${dialCode} ${phoneNumber.replace(/[\s\-\(\)]/g, "")}`;

    try {
      const res = await fetch("/api/auth/phone/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: fullPhone,
          otp: cleanCode,
          name: name.trim() || undefined,
        }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.verified) {
        setErrorMessage(data.error || "Verification failed. Please check your code.");
        return;
      }

      // Successful phone verification! Sign into Firebase Auth
      let user = auth.currentUser;
      if (!user) {
        const cred = await signInAnonymously(auth);
        user = cred.user;
      }

      const finalName = data.name || name.trim() || "Zoya Member";
      await updateProfile(user, { displayName: finalName });

      const profile = await createOrUpdateCustomerProfile(user.uid, {
        name: finalName,
        phoneNumber: fullPhone,
        phoneVerified: true,
        isGuest: false,
        role: "customer",
      });

      // Clear guest session
      try {
        localStorage.removeItem("zoya_is_guest");
        localStorage.removeItem("zoya_guest_trial_expired");
        localStorage.removeItem("zoya_guest_trial_start");
      } catch (_) {}

      onCustomerLogin(profile);
      onClose();
    } catch (err: any) {
      console.error("Phone verification error:", err);
      setErrorMessage(err.message || "Failed to complete phone login. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Handle Start 15-Minute Guest Trial
  const handleGuestTrialStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isTrialExpired) {
      setErrorMessage("Your 15-minute guest trial has already been used. Please verify with your phone number to log in.");
      return;
    }
    const guestName = name.trim() || "Guest";
    setLoading(true);
    setErrorMessage("");

    try {
      if (onStartGuestTrial) {
        await onStartGuestTrial(guestName);
      } else {
        const cred = await signInAnonymously(auth);
        await updateProfile(cred.user, { displayName: guestName });
        const profile = await createOrUpdateCustomerProfile(cred.user.uid, {
          name: guestName,
          isGuest: true,
          role: "customer",
        });
        onCustomerLogin(profile);
      }
      onClose();
    } catch (err: any) {
      console.error("Guest trial error:", err);
      setErrorMessage(err.message || "Failed to initiate guest trial. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Handle Email Sign In / Register
  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage("");
    try {
      if (isRegisteringEmail) {
        if (!name.trim()) {
          setErrorMessage("Please enter your name.");
          setLoading(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: name.trim() });
        const profile = await createOrUpdateCustomerProfile(cred.user.uid, {
          name: name.trim(),
          email: cred.user.email || email.trim(),
          role: "customer",
        });
        onCustomerLogin(profile);
      } else {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        let profile = await getCustomerProfile(cred.user.uid);
        if (!profile) {
          const fallbackName = cred.user.displayName || email.split("@")[0] || "Customer";
          profile = await createOrUpdateCustomerProfile(cred.user.uid, {
            name: fallbackName,
            email: cred.user.email || email,
          });
        }
        onCustomerLogin(profile);
      }
      onClose();
    } catch (err: any) {
      console.error("Email auth error:", err);
      if (err.code === "auth/invalid-credential" || err.code === "auth/wrong-password") {
        setErrorMessage("Invalid credentials. Please verify your email and password.");
      } else if (err.code === "auth/user-not-found") {
        setErrorMessage("No account found with this email. Try registering instead.");
      } else if (err.code === "auth/email-already-in-use") {
        setErrorMessage("An account with this email already exists. Try signing in.");
      } else {
        setErrorMessage(err.message || "Authentication failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setPassword("");
      setInquiries([]);
      setOtpSent(false);
      setOtpCode("");
      onCustomerLogout();
      onClose();
    } catch (err) {
      console.warn("Sign out notice:", err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-6 bg-black/85 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="relative w-full max-w-lg bg-gradient-to-b from-[#141120]/98 via-[#0b0a13]/98 to-[#141120]/98 border border-amber-400/40 rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.9),0_0_35px_rgba(245,158,11,0.2)] backdrop-blur-2xl text-white flex flex-col overflow-hidden max-h-[92vh]"
      >
        {/* Trial Expired Alert Banner */}
        {isTrialExpired && (
          <div className="px-5 py-3 bg-gradient-to-r from-rose-950/90 via-red-900/80 to-amber-950/90 border-b border-rose-500/50 flex items-center gap-2.5 text-rose-100 text-xs shadow-md">
            <Clock size={16} className="text-rose-400 shrink-0 animate-pulse" />
            <div className="flex-1">
              <span className="font-bold text-rose-200">15-Minute Guest Trial Ended: </span>
              <span>Please verify with your phone number to continue enjoying Zoya.</span>
            </div>
          </div>
        )}

        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 md:px-6 py-4 border-b border-amber-400/20 bg-gradient-to-r from-amber-950/30 via-black/40 to-amber-950/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 md:w-11 md:h-11 rounded-2xl p-[2px] bg-gradient-to-tr from-amber-600 via-yellow-300 to-amber-700 shadow-[0_0_15px_rgba(245,158,11,0.3)] shrink-0">
              <div className="w-full h-full rounded-[14px] bg-gradient-to-br from-[#1d1927] to-black flex items-center justify-center">
                <Crown size={20} className="text-amber-300 drop-shadow" />
              </div>
            </div>
            <div>
              <h2 className="text-base md:text-lg font-serif font-semibold text-amber-100 flex items-center gap-2">
                <span>{currentCustomer && !currentCustomer.isGuest ? "My Zoya Profile" : "Login & Phone Verification"}</span>
                <Gem size={13} className="text-amber-400" />
              </h2>
              <p className="text-xs text-amber-200/60 font-sans">
                {currentCustomer && !currentCustomer.isGuest
                  ? `Signed in as ${currentCustomer.name}`
                  : "Quick phone verification or 15-minute guest trial"}
              </p>
            </div>
          </div>

          {!isTrialExpired && (
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-amber-400/10 text-amber-200/60 hover:text-amber-100 transition-colors cursor-pointer border border-transparent hover:border-amber-400/30"
              title="Close"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Tab switch if not currently signed in with verified phone */}
        {(!currentCustomer || currentCustomer.isGuest) && (
          <div className="flex items-center gap-1.5 px-4 md:px-6 pt-3 pb-2.5 border-b border-amber-400/15 bg-black/60 text-xs">
            <button
              onClick={() => {
                setActiveTab("phone");
                setErrorMessage("");
                setSuccessNotice("");
              }}
              className={`flex-1 py-2 md:py-2.5 rounded-xl font-serif font-medium transition-all text-center cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === "phone"
                  ? "bg-gradient-to-r from-amber-500/30 via-yellow-500/20 to-amber-600/30 border border-amber-400/60 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.25)] font-bold"
                  : "text-amber-200/50 hover:text-amber-200 hover:bg-amber-400/5"
              }`}
            >
              <Phone size={13} className="text-amber-400" />
              <span>Phone Login</span>
            </button>
            <button
              onClick={() => {
                setActiveTab("guest");
                setErrorMessage("");
                setSuccessNotice("");
              }}
              className={`flex-1 py-2 md:py-2.5 rounded-xl font-serif font-medium transition-all text-center cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === "guest"
                  ? "bg-gradient-to-r from-amber-600/30 via-yellow-500/20 to-amber-700/30 text-amber-100 border border-amber-400/60 shadow-[0_0_15px_rgba(245,158,11,0.3)] font-bold"
                  : "text-amber-200/50 hover:text-amber-200 hover:bg-amber-400/5"
              }`}
            >
              <Clock size={13} className="text-amber-400" />
              <span>15-Min Guest</span>
            </button>
            <button
              onClick={() => {
                setActiveTab("email");
                setErrorMessage("");
                setSuccessNotice("");
              }}
              className={`flex-1 py-2 md:py-2.5 rounded-xl font-serif font-medium transition-all text-center cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === "email"
                  ? "bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-amber-600/25 border border-amber-400/50 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.25)]"
                  : "text-amber-200/50 hover:text-amber-200 hover:bg-amber-400/5"
              }`}
            >
              <Mail size={13} className="text-amber-400" />
              <span>Email</span>
            </button>
            {currentCustomer && currentCustomer.isGuest && !isTrialExpired && (
              <button
                onClick={() => {
                  setActiveTab("profile");
                  setErrorMessage("");
                  setSuccessNotice("");
                  loadInquiries(currentCustomer.id);
                }}
                className={`flex-1 py-2 md:py-2.5 rounded-xl font-serif font-medium transition-all text-center cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeTab === "profile"
                    ? "bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-amber-600/25 border border-amber-400/50 text-amber-200 shadow-[0_0_12px_rgba(245,158,11,0.25)] font-bold"
                    : "text-amber-200/50 hover:text-amber-200 hover:bg-amber-400/5"
                }`}
              >
                <UserIcon size={13} className="text-amber-400" />
                <span>Profile</span>
              </button>
            )}
          </div>
        )}

        {/* Modal Body */}
        <div className="p-5 md:p-6 overflow-y-auto space-y-4">
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/40 text-red-200 text-xs flex items-center gap-2 shadow-inner">
              <AlertCircle size={15} className="shrink-0 text-red-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successNotice && (
            <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2 shadow-inner">
              <CheckCircle2 size={15} className="shrink-0 text-emerald-400" />
              <span>{successNotice}</span>
            </div>
          )}

          {/* TAB 1: PHONE LOGIN WITH OTP VERIFICATION */}
          {(!currentCustomer || currentCustomer.isGuest) && activeTab === "phone" && (
            <div className="space-y-4">
              {!otpSent ? (
                // STEP 1: ENTER PHONE NUMBER
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-serif font-medium text-amber-200/80 flex items-center gap-1.5">
                      <UserIcon size={13} className="text-amber-400" /> Your Full Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Abhishek Sharma"
                      className="w-full px-3.5 py-2.5 md:py-3 rounded-xl bg-black/60 border border-amber-400/25 text-amber-100 placeholder-amber-200/30 text-xs md:text-sm focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/50 transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-serif font-medium text-amber-200/80 flex items-center gap-1.5">
                      <Phone size={13} className="text-amber-400" /> Mobile / Phone Number:
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={countryCode}
                        onChange={(e) => setCountryCode(e.target.value)}
                        className="px-3 py-2.5 rounded-xl bg-black/80 border border-amber-400/30 text-amber-200 text-xs focus:outline-none focus:border-amber-400 cursor-pointer"
                      >
                        <option value="+91">🇮🇳 +91 (India)</option>
                        <option value="+1">🇺🇸 +1 (USA)</option>
                        <option value="+44">🇬🇧 +44 (UK)</option>
                        <option value="+971">🇦🇪 +971 (UAE)</option>
                        <option value="+65">🇸🇬 +65 (Singapore)</option>
                        <option value="+61">🇦🇺 +61 (Australia)</option>
                        <option value="+1-CA">🇨🇦 +1 (Canada)</option>
                      </select>
                      <input
                        type="tel"
                        required
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="98765 43210"
                        maxLength={15}
                        className="flex-1 px-3.5 py-2.5 md:py-3 rounded-xl bg-black/60 border border-amber-400/25 text-amber-100 placeholder-amber-200/30 text-xs md:text-sm focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/50 transition-all font-mono"
                        autoFocus
                      />
                    </div>
                    <p className="text-[11px] text-amber-200/50">
                      We will send a 6-digit verification code to confirm your phone number.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !phoneNumber.trim()}
                    className="w-full py-3 md:py-3.5 rounded-xl bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-700 text-slate-950 font-serif font-bold text-xs md:text-sm tracking-wide shadow-[0_0_25px_rgba(245,158,11,0.35)] hover:brightness-110 active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Phone size={15} />
                    <span>{loading ? "Sending Verification Code..." : "Send Verification Code"}</span>
                  </button>

                  <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-400/20 text-xs text-amber-200/70 flex items-start gap-2">
                    <Sparkles size={14} className="text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      Logging in with phone number unlocks permanent unlimited sessions, cloud sync, and personal memory.
                    </span>
                  </div>
                </form>
              ) : (
                // STEP 2: ENTER OTP
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-amber-950/30 border border-amber-400/30 flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-amber-200/60 block">Code sent to:</span>
                      <span className="font-mono text-sm font-bold text-amber-100">
                        {normalizeDialCode(countryCode)} {phoneNumber}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpSent(false);
                        setOtpCode("");
                        setErrorMessage("");
                      }}
                      className="text-xs text-amber-300 hover:underline cursor-pointer"
                    >
                      Change Number
                    </button>
                  </div>

                  {receivedOtp && (
                    <div className="p-3 rounded-xl bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-amber-600/15 border border-amber-400/40 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs text-amber-200">
                        <KeyRound size={15} className="text-amber-400" />
                        <span>Verification Code: <strong className="text-amber-100 font-mono text-sm tracking-widest">{receivedOtp}</strong></span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setOtpCode(receivedOtp)}
                        className="px-2.5 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 text-xs font-serif font-bold transition cursor-pointer"
                      >
                        Auto-Fill
                      </button>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-xs font-serif font-medium text-amber-200/80 flex items-center gap-1.5">
                      <KeyRound size={13} className="text-amber-400" /> Enter 6-Digit Code:
                    </label>
                    <input
                      type="text"
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="• • • • • •"
                      maxLength={6}
                      className="w-full text-center tracking-[0.5em] px-3.5 py-3 rounded-xl bg-black/70 border border-amber-400/40 text-amber-100 font-mono text-lg font-bold placeholder-amber-200/20 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/40 transition-all"
                      autoFocus
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading || otpCode.length < 4}
                    className="w-full py-3 md:py-3.5 rounded-xl bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-700 text-slate-950 font-serif font-bold text-xs md:text-sm tracking-wide shadow-[0_0_25px_rgba(245,158,11,0.35)] hover:brightness-110 active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Check size={16} />
                    <span>{loading ? "Verifying Phone..." : "Verify & Log In"}</span>
                  </button>

                  <div className="flex items-center justify-between text-xs text-amber-200/60 pt-1">
                    <span>Didn&apos;t receive code?</span>
                    <button
                      type="button"
                      disabled={resendCooldown > 0}
                      onClick={() => handleSendOtp()}
                      className="text-amber-300 hover:text-amber-100 disabled:opacity-40 cursor-pointer flex items-center gap-1"
                    >
                      <RotateCw size={12} className={resendCooldown > 0 ? "animate-spin" : ""} />
                      <span>{resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend Code"}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* TAB 2: 15-MINUTE GUEST TRIAL */}
          {(!currentCustomer || currentCustomer.isGuest) && activeTab === "guest" && (
            <form onSubmit={handleGuestTrialStart} className="space-y-4">
              <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/40 via-yellow-950/20 to-black/60 border border-amber-400/40 text-xs text-amber-200 shadow-inner space-y-2">
                <div className="flex items-center justify-between">
                  <p className="font-serif font-semibold text-amber-300 flex items-center gap-1.5 text-sm">
                    <Clock size={16} className="text-amber-400" /> 15-Minute Guest Trial
                  </p>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-400/40">
                    Free Access
                  </span>
                </div>
                <p className="text-amber-200/80 leading-relaxed">
                  Try Royal Zoya with full conversational English & Hindi voice, Language Coaching mode, and avatar animations free for 15 minutes.
                </p>
                <div className="p-2.5 rounded-xl bg-black/40 border border-amber-400/20 text-[11px] text-amber-300/90 flex items-center gap-2">
                  <Sparkles size={13} className="text-amber-400 shrink-0" />
                  <span>After 15 minutes, you will be prompted to log in with your phone number to continue.</span>
                </div>
              </div>

              {isTrialExpired ? (
                <div className="p-4 rounded-xl bg-red-950/50 border border-red-500/40 text-center space-y-2">
                  <p className="text-red-200 font-bold text-xs">Your 15-minute guest trial has expired.</p>
                  <p className="text-red-200/70 text-[11px]">
                    To unlock unlimited conversations, please log in with your phone number.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab("phone")}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-yellow-500 text-slate-950 font-serif font-bold text-xs cursor-pointer shadow-md hover:brightness-110"
                  >
                    Switch to Phone Login →
                  </button>
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-serif font-medium text-amber-200/80 flex items-center gap-1.5">
                      <UserIcon size={13} className="text-amber-400" /> What should Zoya call you?
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Rahul, Priya, Alex..."
                      className="w-full px-3.5 py-2.5 md:py-3 rounded-xl bg-black/60 border border-amber-400/25 text-amber-100 placeholder-amber-200/30 text-xs md:text-sm focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/50 transition-all"
                      autoFocus
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 md:py-3.5 rounded-xl bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-700 text-slate-950 font-serif font-bold text-xs md:text-sm tracking-wide shadow-[0_0_25px_rgba(245,158,11,0.35)] hover:brightness-110 active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Clock size={16} />
                    <span>{loading ? "Starting Trial..." : "Start 15-Minute Guest Trial"}</span>
                  </button>
                </>
              )}
            </form>
          )}

          {/* TAB 3: EMAIL / PASSWORD */}
          {(!currentCustomer || currentCustomer.isGuest) && activeTab === "email" && (
            <form onSubmit={handleEmailAuth} className="space-y-4">
              {isRegisteringEmail && (
                <div className="space-y-1.5">
                  <label className="text-xs font-serif font-medium text-amber-200/80 flex items-center gap-1.5">
                    <Crown size={13} className="text-amber-400" /> Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Abhishek Sharma"
                    className="w-full px-3.5 py-2.5 md:py-3 rounded-xl bg-black/60 border border-amber-400/25 text-amber-100 placeholder-amber-200/30 text-xs md:text-sm focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/50 transition-all"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-serif font-medium text-amber-200/80 flex items-center gap-1.5">
                  <Mail size={13} className="text-amber-400" /> Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@example.com"
                  className="w-full px-3.5 py-2.5 md:py-3 rounded-xl bg-black/60 border border-amber-400/25 text-amber-100 placeholder-amber-200/30 text-xs md:text-sm focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/50 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-serif font-medium text-amber-200/80 flex items-center gap-1.5">
                  <Lock size={13} className="text-amber-400" /> Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 md:py-3 rounded-xl bg-black/60 border border-amber-400/25 text-amber-100 placeholder-amber-200/30 text-xs md:text-sm focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/50 transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 md:py-3.5 rounded-xl bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-700 text-slate-950 font-serif font-bold text-xs md:text-sm tracking-wide shadow-[0_0_25px_rgba(245,158,11,0.35)] hover:brightness-110 active:scale-98 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <LogIn size={16} />
                <span>
                  {loading
                    ? "Authenticating..."
                    : isRegisteringEmail
                    ? "Create Account & Sign In"
                    : "Sign In with Email"}
                </span>
              </button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => setIsRegisteringEmail(!isRegisteringEmail)}
                  className="text-xs text-amber-200/60 hover:text-amber-200 transition cursor-pointer"
                >
                  {isRegisteringEmail
                    ? "Already have an account? Sign In →"
                    : "Need a new account? Register here →"}
                </button>
              </div>
            </form>
          )}

          {/* TAB 4: PROFILE / SIGNED IN STATE */}
          {currentCustomer && activeTab === "profile" && (
            <div className="space-y-5">
              {/* User ID Card */}
              <div className="p-4 md:p-5 rounded-2xl bg-gradient-to-r from-amber-950/40 via-purple-950/30 to-black/60 border border-amber-400/40 shadow-[0_0_25px_rgba(245,158,11,0.15)] flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl p-[2px] bg-gradient-to-tr from-amber-600 via-yellow-300 to-amber-700 shadow-md shrink-0">
                    <div className="w-full h-full rounded-[14px] bg-[#161220] flex items-center justify-center text-amber-200 text-lg font-serif font-bold">
                      {currentCustomer.name ? currentCustomer.name.charAt(0).toUpperCase() : "U"}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-serif font-semibold text-amber-100">{currentCustomer.name}</span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40">
                        {currentCustomer.role === "creator"
                          ? "👑 Creator"
                          : currentCustomer.isGuest
                          ? "⏱️ Guest Trial"
                          : "⭐ Verified"}
                      </span>
                    </div>
                    <span className="text-xs text-amber-200/50 font-sans">
                      {currentCustomer.phoneNumber || currentCustomer.email || "Connected"}
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className="p-2.5 rounded-xl bg-black/60 hover:bg-black/90 text-amber-200/60 hover:text-rose-300 border border-amber-400/30 hover:border-rose-400/40 transition cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut size={16} />
                </button>
              </div>

              {/* Guest Upgrade Banner if in Guest Mode */}
              {currentCustomer.isGuest && (
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-900/30 via-black to-amber-900/20 border border-amber-400/40 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Clock size={16} className="text-amber-400" />
                    <div>
                      <span className="text-xs font-serif font-bold text-amber-100 block">
                        Guest Trial: {guestTimeLeft !== undefined ? `${Math.floor(guestTimeLeft / 60)}:${(guestTimeLeft % 60).toString().padStart(2, "0")} remaining` : "Active"}
                      </span>
                      <span className="text-[11px] text-amber-200/60">Log in with phone for permanent unlimited access</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("phone")}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-yellow-500 text-slate-950 font-serif font-bold text-xs shrink-0 cursor-pointer shadow hover:brightness-110"
                  >
                    Log In Now
                  </button>
                </div>
              )}

              {/* Aadhaar 18+ Verification Status Card */}
              <div className="p-3.5 rounded-2xl bg-black/50 border border-amber-400/25 flex items-center justify-between gap-3 shadow-inner">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                    isAadhaarVerified
                      ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                      : "bg-amber-500/15 border-amber-500/30 text-amber-400"
                  }`}>
                    <ShieldCheck size={18} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-serif font-bold text-amber-100">
                        {isAadhaarVerified ? "18+ Aadhaar Verified" : "Aadhaar Age Gate (18+)"}
                      </span>
                      <span className={`text-[9px] font-mono px-2 py-0.2 rounded-full border ${
                        isAadhaarVerified
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-bold"
                          : "bg-amber-500/20 text-amber-300 border-amber-500/40"
                      }`}>
                        {isAadhaarVerified ? "18+ Approved" : "Action Required"}
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-200/60 font-sans">
                      {isAadhaarVerified
                        ? `${verifiedData?.maskedAadhaar || currentCustomer?.maskedAadhaar || "XXXX XXXX 8899"} · Girlfriend Mode Unlocked`
                        : "Verify your Government of India Aadhaar card to unlock Girlfriend Mode"}
                    </p>
                  </div>
                </div>

                {!isAadhaarVerified ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      if (onOpenAadhaarModal) onOpenAadhaarModal();
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-yellow-500 text-slate-950 font-serif font-bold text-xs shadow-md hover:brightness-110 transition cursor-pointer shrink-0"
                  >
                    Verify Now
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      if (onOpenAadhaarModal) onOpenAadhaarModal();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white border border-white/10 text-[10px] font-mono transition cursor-pointer shrink-0"
                  >
                    View Card
                  </button>
                )}
              </div>

              {/* Quick Customer Assistance Starters */}
              <div className="space-y-2">
                <span className="text-xs font-serif font-semibold text-amber-200/80 uppercase tracking-wider flex items-center gap-1.5">
                  <Crown size={14} className="text-amber-400" />
                  Conversation Starters with Zoya
                </span>
                <div className="grid grid-cols-1 gap-2">
                  {(girlfriendMode
                    ? [
                        `Hi Zoya! Did you miss me today, sweetheart?`,
                        `Hey Jaan, I am ${currentCustomer.name}. Tell me how much you care about me!`,
                        `Zoya, say something sweet and playful to make me smile today!`,
                      ]
                    : [
                        `Hi Zoya! I am ${currentCustomer.name}. Can we practice an English conversation?`,
                        `Can you teach me 3 useful English idioms or phrases for daily conversation?`,
                        `Please check my grammar and suggest better ways to express my thoughts in English.`,
                      ]
                  ).map((prompt, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        onClose();
                        if (onSelectCustomerPrompt) onSelectCustomerPrompt(prompt);
                      }}
                      className="p-3 md:p-3.5 rounded-xl bg-black/40 hover:bg-black/80 border border-amber-400/20 hover:border-amber-400/50 text-left text-xs font-serif text-amber-100 hover:text-amber-50 transition-all flex items-center justify-between group cursor-pointer shadow-sm hover:shadow-[0_0_15px_rgba(245,158,11,0.2)]"
                    >
                      <span>&quot;{prompt}&quot;</span>
                      <ChevronRight size={14} className="text-amber-400/50 group-hover:text-amber-300 group-hover:translate-x-0.5 transition-all" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Past Assistance History from Firestore */}
              <div className="space-y-2 pt-2 border-t border-amber-400/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-serif font-semibold text-amber-200/80 uppercase tracking-wider flex items-center gap-1.5">
                    <Clock size={14} className="text-amber-400" />
                    Chat History Logs
                  </span>
                  <span className="text-[11px] font-mono text-amber-200/50">{inquiries.length} records</span>
                </div>

                {loadingInquiries ? (
                  <div className="text-xs text-amber-200/40 py-3 text-center">Loading records...</div>
                ) : inquiries.length === 0 ? (
                  <div className="p-4 rounded-xl bg-black/40 border border-amber-400/15 text-center text-xs text-amber-200/50">
                    No inquiries recorded yet. Converse with Zoya to log conversation records!
                  </div>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto scrollbar-thin">
                    {inquiries.map((inq) => (
                      <div
                        key={inq.id}
                        className="p-3 rounded-xl bg-black/40 border border-amber-400/15 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between text-amber-200/50 text-[10px]">
                          <span className="font-serif">Inquiry</span>
                          <span className="font-mono">{formatInquiryDate(inq.createdAt)}</span>
                        </div>
                        <p className="text-amber-100 font-medium">&quot;{inq.query}&quot;</p>
                        <p className="text-amber-300/85 text-[11px] line-clamp-2">Zoya: {inq.response}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
