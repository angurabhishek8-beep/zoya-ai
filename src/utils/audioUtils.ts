let activeAudioContext: AudioContext | null = null;
let activeSourceNode: AudioBufferSourceNode | null = null;
let activeAnalyserNode: AnalyserNode | null = null;
let audioLevelCallback: ((level: number) => void) | null = null;
let animFrameId: number | null = null;

export function setAudioLevelListener(cb: ((level: number) => void) | null) {
  audioLevelCallback = cb;
}

export function stopActiveAudio(): void {
  try {
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
    if (audioLevelCallback) {
      audioLevelCallback(0);
    }
    if (activeSourceNode) {
      try {
        activeSourceNode.stop();
        activeSourceNode.disconnect();
      } catch (_) {}
      activeSourceNode = null;
    }
    if (activeAudioContext && activeAudioContext.state !== "closed") {
      activeAudioContext.close().catch(() => {});
      activeAudioContext = null;
    }
    activeAnalyserNode = null;
  } catch (e) {
    console.warn("Could not cleanly stop active audio", e);
  }
}

/**
 * High-Fidelity Studio Vocal Playback Chain
 * Chains: Source -> Vocal EQ Filter -> Studio Compressor -> Master Gain -> Analyser -> Destination
 */
export async function playPCM(
  base64Data: string,
  pitch = 1.0,
  onLevel?: (level: number) => void
): Promise<void> {
  try {
    stopActiveAudio();

    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) {
      console.warn("AudioContext not supported");
      return;
    }
    const audioCtx = new AudioContextClass({ sampleRate: 24000 });
    activeAudioContext = audioCtx;

    if (audioCtx.state === "suspended") {
      await audioCtx.resume();
    }

    const cleanBase64 = String(base64Data || "")
      .replace(/[\s\r\n]+/g, "")
      .replace(/^data:audio\/[^;]+;base64,/, "");
    if (!cleanBase64) return;

    const binaryString = atob(cleanBase64);
    const len = binaryString.length;
    // Ensure even byte length for 16-bit PCM samples to avoid RangeError
    const safeLen = len - (len % 2);
    if (safeLen === 0) return;

    const bytes = new Uint8Array(safeLen);
    for (let i = 0; i < safeLen; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const buffer = new Int16Array(bytes.buffer, bytes.byteOffset, safeLen / 2);
    const audioBuffer = audioCtx.createBuffer(1, buffer.length, 24000);
    const channelData = audioBuffer.getChannelData(0);
    for (let i = 0; i < buffer.length; i++) {
      channelData[i] = buffer[i] / 32768.0;
    }

    const source = audioCtx.createBufferSource();
    source.buffer = audioBuffer;

    // Adjust playbackRate to shift pitch and cadence
    const clampedPitch = Math.max(0.65, Math.min(1.8, pitch));
    source.playbackRate.value = clampedPitch;

    // 1. Silky, Intimate Real-Woman Vocal Chain (Clean lows + subtle warmth + smiling clarity + airy breathiness)
    const highpassFilter = audioCtx.createBiquadFilter();
    highpassFilter.type = "highpass";
    highpassFilter.frequency.value = 90;

    const warmthFilter = audioCtx.createBiquadFilter();
    warmthFilter.type = "peaking";
    warmthFilter.frequency.value = 220;
    warmthFilter.Q.value = 0.9;
    warmthFilter.gain.value = 0.8;

    const presenceFilter = audioCtx.createBiquadFilter();
    presenceFilter.type = "peaking";
    presenceFilter.frequency.value = 3200;
    presenceFilter.Q.value = 1.0;
    presenceFilter.gain.value = 1.8;

    const airFilter = audioCtx.createBiquadFilter();
    airFilter.type = "highshelf";
    airFilter.frequency.value = 9500;
    airFilter.gain.value = 2.0;

    // 2. Gentle Dynamics Compressor (Preserves natural human breathing & soft smiling inflection)
    const compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 30;
    compressor.ratio.value = 2.2;
    compressor.attack.value = 0.012;
    compressor.release.value = 0.24;

    // 3. Master Gain Node with soft anti-click fade-in
    const masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.01, audioCtx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(1.0, audioCtx.currentTime + 0.035);

    // 4. Real-time Vocal Spectrum Analyser
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.8;
    activeAnalyserNode = analyser;

    // Wire chain
    source.connect(highpassFilter);
    highpassFilter.connect(warmthFilter);
    warmthFilter.connect(presenceFilter);
    presenceFilter.connect(airFilter);
    airFilter.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(analyser);
    analyser.connect(audioCtx.destination);

    activeSourceNode = source;

    // Live audio level measurement loop
    const levelCb = onLevel || audioLevelCallback;
    if (levelCb) {
      const pcmData = new Uint8Array(analyser.frequencyBinCount);
      const updateLevel = () => {
        if (!activeAnalyserNode) return;
        analyser.getByteFrequencyData(pcmData);
        let sum = 0;
        for (let i = 0; i < pcmData.length; i++) {
          sum += pcmData[i];
        }
        const avg = sum / pcmData.length / 255;
        levelCb(avg);
        animFrameId = requestAnimationFrame(updateLevel);
      };
      animFrameId = requestAnimationFrame(updateLevel);
    }

    source.start();

    return new Promise<void>((resolve) => {
      source.onended = () => {
        if (animFrameId) {
          cancelAnimationFrame(animFrameId);
          animFrameId = null;
        }
        if (levelCb) {
          levelCb(0);
        }
        if (activeSourceNode === source) {
          activeSourceNode = null;
        }
        if (activeAudioContext === audioCtx) {
          activeAudioContext = null;
          activeAnalyserNode = null;
        }
        try {
          if (audioCtx.state !== "closed") {
            audioCtx.close().catch(() => {});
          }
        } catch (_) {}
        resolve();
      };
    });
  } catch (error) {
    console.warn("Notice playing audio:", error);
    stopActiveAudio();
  }
}

/**
 * Natural Soft Mic Activation Tone (Pleasant acoustic feedback chime)
 */
export function playMicStartChime(): void {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
    osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.12); // E5

    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.2);
    osc.onended = () => ctx.close().catch(() => {});
  } catch (_) {}
}

/**
 * Natural Soft Mic Deactivation Tone
 */
export function playMicStopChime(): void {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(440.0, ctx.currentTime + 0.12); // A4

    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.09, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.18);
    osc.onended = () => ctx.close().catch(() => {});
  } catch (_) {}
}

export function speakFallback(text: string, pitch = 1.02): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      resolve();
      return;
    }

    let settled = false;
    let safetyTimer: ReturnType<typeof setTimeout> | null = null;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (safetyTimer) {
        clearTimeout(safetyTimer);
        safetyTimer = null;
      }
      resolve();
    };

    const speakNow = () => {
      if (settled) return;
      try {
        window.speechSynthesis.cancel();
      } catch (_) {}

      const cleanText = String(text || "")
        .replace(/[*_`#]+/g, "")
        .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "")
        .replace(/\s+/g, " ")
        .trim();

      if (!cleanText) {
        finish();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = "hi-IN";
      // Softly lift pitch slightly above neutral for a cute, sweet, natural feminine cadence
      const sweetPitch = Math.max(0.75, Math.min(1.55, pitch * 1.08));
      utterance.pitch = sweetPitch;
      utterance.rate = Math.max(0.86, Math.min(1.18, 0.96 + (pitch - 1.0) * 0.2));

      const voices = window.speechSynthesis.getVoices();
      const pickBestVoice = (list: SpeechSynthesisVoice[]) => {
        const lower = (s: string) => s.toLowerCase();
        const isFemaleLike = (v: SpeechSynthesisVoice) =>
          /female|neerja|priya|aditi|heera|veena|kajal|lekha|samantha|aria|jenny|emma|ava|sonia|libby|zira|maya|ananya|swara|tessa|karen|moira|fiona|allison/.test(
            lower(v.name)
          );
        const isMale = (v: SpeechSynthesisVoice) =>
          /\b(male|david|mark|ravi|prabhat|madhur|daniel|george|alex|fred|thomas|guy|christopher|ryan)\b/.test(
            lower(v.name)
          );

        return (
          list.find((v) => /hi-in/.test(lower(v.lang)) && isFemaleLike(v)) ||
          list.find((v) => /hi-in/.test(lower(v.lang)) && !isMale(v)) ||
          list.find((v) => /natural|neural|online/.test(lower(v.name)) && /hi-in|en-in/.test(lower(v.lang)) && isFemaleLike(v)) ||
          list.find((v) => /hi-in|en-in/.test(lower(v.lang)) && isFemaleLike(v) && !isMale(v)) ||
          list.find((v) => /natural|neural/.test(lower(v.name)) && isFemaleLike(v) && !isMale(v)) ||
          list.find((v) => /hi-in/.test(lower(v.lang))) ||
          list.find((v) => /en-in/.test(lower(v.lang)) && !isMale(v)) ||
          list.find((v) => isFemaleLike(v) && !isMale(v)) ||
          list.find((v) => !isMale(v)) ||
          list[0]
        );
      };

      const voice = pickBestVoice(voices);
      if (voice) {
        utterance.voice = voice;
      }
      utterance.onend = () => finish();
      utterance.onerror = () => finish();

      // Safety timeout so appState never gets stuck in "speaking" on browsers that drop onend
      const maxDurationMs = Math.min(25_000, Math.max(4_000, cleanText.length * 140));
      safetyTimer = setTimeout(finish, maxDurationMs);

      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        finish();
      }
    };

    try {
      if (window.speechSynthesis.getVoices().length === 0) {
        let fired = false;
        const onVoices = () => {
          if (fired) return;
          fired = true;
          window.speechSynthesis.onvoiceschanged = null;
          speakNow();
        };
        window.speechSynthesis.onvoiceschanged = onVoices;
        setTimeout(onVoices, 250);
      } else {
        speakNow();
      }
    } catch {
      finish();
    }
  });
}
