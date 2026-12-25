let activeAudioContext: AudioContext | null = null;
let activeSourceNode: AudioBufferSourceNode | null = null;

export function stopActiveAudio(): void {
  try {
    if (activeSourceNode) {
      activeSourceNode.stop();
      activeSourceNode.disconnect();
      activeSourceNode = null;
    }
    if (activeAudioContext && activeAudioContext.state !== "closed") {
      activeAudioContext.close();
      activeAudioContext = null;
    }
  } catch (e) {
    console.warn("Could not cleanly stop active audio", e);
  }
}

export async function playPCM(base64Data: string, pitch = 1.0): Promise<void> {
  try {
    stopActiveAudio();

    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) {
      console.warn("AudioContext not supported");
      return;
    }
    const audioCtx = new AudioContextClass({ sampleRate: 24000 });
    activeAudioContext = audioCtx;

    const binaryString = atob(base64Data);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const buffer = new Int16Array(bytes.buffer);
    const audioBuffer = audioCtx.createBuffer(1, buffer.length, 24000);
    const channelData = audioBuffer.getChannelData(0);
    for (let i = 0; i < buffer.length; i++) {
      channelData[i] = buffer[i] / 32768.0;
    }

    const source = audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    
    // Adjust playbackRate to shift pitch and sassy speed
    const clampedPitch = Math.max(0.5, Math.min(2.0, pitch));
    source.playbackRate.value = clampedPitch;
    
    source.connect(audioCtx.destination);
    activeSourceNode = source;
    source.start();

    return new Promise<void>((resolve) => {
      source.onended = () => {
        if (activeSourceNode === source) {
          activeSourceNode = null;
        }
        try {
          if (audioCtx.state !== "closed") {
            audioCtx.close();
          }
        } catch (_) {}
        resolve();
      };
    });
  } catch (error) {
    console.error("Error playing audio:", error);
  }
}

export function speakFallback(text: string, pitch = 1.0): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      resolve();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const clampedPitch = Math.max(0.6, Math.min(1.8, pitch));
    utterance.pitch = clampedPitch;
    utterance.rate = Math.max(0.85, Math.min(1.4, 0.95 + (pitch - 1.0) * 0.3));

    const voices = window.speechSynthesis.getVoices();
    // Prioritize Indian English / Hindi or feminine voice
    const voice = voices.find(
      (v) =>
        (v.lang.includes("IN") || v.lang.includes("hi") || v.name.toLowerCase().includes("india")) &&
        (v.name.toLowerCase().includes("female") ||
          v.name.toLowerCase().includes("zira") ||
          v.name.toLowerCase().includes("samantha") ||
          v.name.toLowerCase().includes("google"))
    ) || voices.find((v) => v.lang.includes("en-IN")) || voices.find((v) => v.name.toLowerCase().includes("female")) || voices[0];

    if (voice) {
      utterance.voice = voice;
    }
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}
