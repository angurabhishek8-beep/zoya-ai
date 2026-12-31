import { processCommand } from "./commandService";

export class LiveSessionManager {
  private ws: WebSocket | null = null;
  private audioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;

  // Audio playback state
  private playbackContext: AudioContext | null = null;
  private playbackChain: AudioNode | null = null;
  private silentGain: GainNode | null = null;
  private nextPlayTime: number = 0;
  private activeSourceCount: number = 0;
  private isPlaying: boolean = false;
  private isStopping: boolean = false;
  private playbackGeneration: number = 0;
  public isMuted: boolean = false;
  public voicePitch: number = 1.0;

  public onStateChange: (state: "idle" | "listening" | "processing" | "speaking") => void = () => {};
  public onMessage: (sender: "user" | "zoya", text: string, meta?: { isChunk?: boolean; turnComplete?: boolean }) => void = () => {};
  public onCommand: (url: string) => void = () => {};
  public onError: (error: string) => void = () => {};
  public onClose: () => void = () => {};

  private createAudioContext(preferredRate: number): AudioContext {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) {
      throw new Error("Web Audio API is not supported in this browser.");
    }
    try {
      return new AudioContextClass({ sampleRate: preferredRate });
    } catch {
      return new AudioContextClass();
    }
  }

  private downsampleTo16k(input: Float32Array, sourceRate: number): Float32Array {
    const targetRate = 16000;
    if (sourceRate === targetRate || sourceRate <= 0) return input;
    const ratio = sourceRate / targetRate;
    const newLength = Math.max(1, Math.round(input.length / ratio));
    const result = new Float32Array(newLength);
    let offsetResult = 0;
    let offsetBuffer = 0;
    while (offsetResult < result.length) {
      const nextOffsetBuffer = Math.min(input.length, Math.round((offsetResult + 1) * ratio));
      let accum = 0;
      let count = 0;
      for (let i = offsetBuffer; i < nextOffsetBuffer; i++) {
        accum += input[i];
        count++;
      }
      result[offsetResult] = count > 0 ? accum / count : 0;
      offsetResult++;
      offsetBuffer = nextOffsetBuffer;
    }
    return result;
  }

  async start(
    customerName?: string,
    customerRole?: string,
    personaMode?: "girlfriend" | "language_coach",
    voiceName: string = "Aoede"
  ) {
    try {
      this.isStopping = false;
      this.onStateChange("processing");

      // Initialize Audio Contexts for Recording & Playback (with Safari/iOS fallback & resume)
      this.audioContext = this.createAudioContext(16000);
      this.playbackContext = this.createAudioContext(24000);
      if (this.audioContext.state === "suspended") {
        await this.audioContext.resume().catch(() => {});
      }
      if (this.playbackContext.state === "suspended") {
        await this.playbackContext.resume().catch(() => {});
      }
      this.nextPlayTime = this.playbackContext.currentTime;

      // Request User Microphone
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Microphone access is not supported in this browser or context.");
      }
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });

      this.source = this.audioContext.createMediaStreamSource(this.mediaStream);
      this.processor = this.audioContext.createScriptProcessor(4096, 1, 1);

      // Connect to Server-Side Gemini Live WebSocket Proxy with customer, mode, and voice context
      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const params = new URLSearchParams();
      if (customerName) params.set("customerName", customerName);
      if (customerRole) params.set("customerRole", customerRole);
      if (personaMode) params.set("personaMode", personaMode);
      if (voiceName) params.set("voiceName", voiceName);
      const queryString = params.toString() ? `?${params.toString()}` : "";
      const wsUrl = `${protocol}//${window.location.host}/ws/live${queryString}`;
      console.log("[Live Client] Connecting to server Live API proxy at:", wsUrl);
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log("[Live Client] Connected to server live session");
        this.onStateChange("listening");
      };

      this.ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === "connected") {
            this.onStateChange("listening");
          } else if (msg.type === "audio" && msg.data) {
            this.onStateChange("speaking");
            this.playAudioChunk(msg.data);
          } else if (msg.type === "interrupted") {
            this.stopPlayback();
            this.onStateChange("listening");
          } else if (msg.type === "text" && msg.text) {
            this.onMessage(msg.sender || "zoya", msg.text, { isChunk: Boolean(msg.isChunk) });
          } else if (msg.type === "turnComplete") {
            this.onMessage("zoya", "", { turnComplete: true });
          } else if (msg.type === "command" && msg.url) {
            this.onCommand(msg.url);
          } else if (msg.type === "closed") {
            console.log("[Live Client] Server session closed");
            this.stop();
          } else if (msg.type === "error") {
            console.warn("[Live Client] Server Live API Notice:", msg.error);
            if (msg.error) {
              this.onError(String(msg.error));
            }
          }
        } catch (e) {
          console.warn("[Live Client] Error parsing server message:", e);
        }
      };

      this.ws.onclose = () => {
        console.log("[Live Client] WebSocket closed");
        this.stop();
      };

      this.ws.onerror = (err) => {
        console.warn("[Live Client] WebSocket notice:", err);
        this.stop();
      };

      // Process and stream audio to server (downsampled to 16kHz PCM16 if needed)
      this.processor.onaudioprocess = (e) => {
        if (this.isStopping || !this.ws || this.ws.readyState !== WebSocket.OPEN) return;
        const rawInput = e.inputBuffer.getChannelData(0);
        const inputData = this.downsampleTo16k(rawInput, this.audioContext?.sampleRate || 16000);
        const pcm16 = new Int16Array(inputData.length);
        for (let i = 0; i < inputData.length; i++) {
          const s = Math.max(-1, Math.min(1, inputData[i]));
          pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
        }

        // Convert to base64
        const buffer = new ArrayBuffer(pcm16.length * 2);
        const view = new DataView(buffer);
        for (let i = 0; i < pcm16.length; i++) {
          view.setInt16(i * 2, pcm16[i], true);
        }

        let binary = "";
        const bytes = new Uint8Array(buffer);
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64Data = btoa(binary);

        this.ws.send(
          JSON.stringify({
            type: "audio",
            data: base64Data,
          })
        );
      };

      // Route ScriptProcessor through a zero-gain node so onaudioprocess fires without mic feedback
      this.silentGain = this.audioContext.createGain();
      this.silentGain.gain.value = 0;
      this.source.connect(this.processor);
      this.processor.connect(this.silentGain);
      this.silentGain.connect(this.audioContext.destination);
    } catch (e: any) {
      console.warn("[Live Client] Microphone or live session initialization notice:", e?.message || e);
      this.stop();
      throw e;
    }
  }

  private playAudioChunk(base64Data: string) {
    if (!this.playbackContext || this.isMuted) {
      if (this.isMuted && this.isPlaying) {
        this.isPlaying = false;
        this.onStateChange("listening");
      }
      return;
    }

    if (this.playbackContext.state === "suspended") {
      this.playbackContext.resume().catch(() => {});
    }

    try {
      const cleanBase64 = String(base64Data || "")
        .replace(/[\s\r\n]+/g, "")
        .replace(/^data:audio\/[^;]+;base64,/, "");
      if (!cleanBase64) return;

      const binaryString = atob(cleanBase64);
      const len = binaryString.length;
      const safeLen = len - (len % 2);
      if (safeLen === 0) return;

      const bytes = new Uint8Array(safeLen);
      for (let i = 0; i < safeLen; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const buffer = new Int16Array(bytes.buffer, bytes.byteOffset, safeLen / 2);
      const audioBuffer = this.playbackContext.createBuffer(1, buffer.length, 24000);
      const channelData = audioBuffer.getChannelData(0);
      for (let i = 0; i < buffer.length; i++) {
        channelData[i] = buffer[i] / 32768.0;
      }

      const source = this.playbackContext.createBufferSource();
      source.buffer = audioBuffer;
      const pitch = Math.max(0.5, Math.min(2.0, this.voicePitch || 1.0));
      source.playbackRate.value = pitch;

      if (!this.playbackChain && this.playbackContext) {
        // Silky, warm, airy real-woman vocal chain
        const highpass = this.playbackContext.createBiquadFilter();
        highpass.type = "highpass";
        highpass.frequency.value = 90;

        const warmth = this.playbackContext.createBiquadFilter();
        warmth.type = "peaking";
        warmth.frequency.value = 220;
        warmth.Q.value = 0.9;
        warmth.gain.value = 0.8;

        const presence = this.playbackContext.createBiquadFilter();
        presence.type = "peaking";
        presence.frequency.value = 3200;
        presence.Q.value = 1.0;
        presence.gain.value = 1.8;

        const air = this.playbackContext.createBiquadFilter();
        air.type = "highshelf";
        air.frequency.value = 9500;
        air.gain.value = 2.0;

        const comp = this.playbackContext.createDynamicsCompressor();
        comp.threshold.value = -18;
        comp.knee.value = 30;
        comp.ratio.value = 2.2;
        comp.attack.value = 0.012;
        comp.release.value = 0.24;

        highpass.connect(warmth);
        warmth.connect(presence);
        presence.connect(air);
        air.connect(comp);
        comp.connect(this.playbackContext.destination);
        this.playbackChain = highpass;
      }

      if (this.playbackChain) {
        source.connect(this.playbackChain);
      } else {
        source.connect(this.playbackContext.destination);
      }

      const currentTime = this.playbackContext.currentTime;
      if (this.nextPlayTime < currentTime) {
        this.nextPlayTime = currentTime;
      }

      const chunkGen = this.playbackGeneration;
      source.start(this.nextPlayTime);
      this.nextPlayTime += audioBuffer.duration / pitch;
      this.activeSourceCount += 1;
      this.isPlaying = true;

      source.onended = () => {
        if (chunkGen !== this.playbackGeneration) return;
        this.activeSourceCount = Math.max(0, this.activeSourceCount - 1);
        if (this.activeSourceCount === 0 && !this.isStopping) {
          this.isPlaying = false;
          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.onStateChange("listening");
          }
        }
      };
    } catch (e) {
      console.warn("[Live Client] Notice playing audio chunk:", e);
    }
  }

  private stopPlayback(recreate: boolean = true) {
    this.playbackGeneration += 1;
    if (this.playbackContext) {
      const ctxToClose = this.playbackContext;
      this.playbackContext = null;
      this.playbackChain = null;
      this.activeSourceCount = 0;
      this.isPlaying = false;
      ctxToClose.close().catch(() => {});
    }
    if (recreate && !this.isStopping) {
      try {
        this.playbackContext = this.createAudioContext(24000);
        this.nextPlayTime = this.playbackContext.currentTime;
      } catch {
        this.playbackContext = null;
      }
    }
  }

  stop() {
    if (this.isStopping) return;
    this.isStopping = true;

    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }
    if (this.silentGain) {
      this.silentGain.disconnect();
      this.silentGain = null;
    }
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
      this.mediaStream = null;
    }
    if (this.audioContext && this.audioContext.state !== "closed") {
      this.audioContext.close().catch(() => {});
      this.audioContext = null;
    }
    this.stopPlayback(false);

    if (this.ws) {
      const socket = this.ws;
      this.ws = null;
      socket.onclose = null;
      socket.onerror = null;
      if (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING) {
        socket.close();
      }
    }

    this.onStateChange("idle");
    this.onClose();
  }

  sendText(text: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: "text", text }));
    }
  }
}
