// Gentle Web Audio API synthesized tactile click for snap & placement feedback.
// Never creates an AudioContext until triggered after a user gesture.

let audioCtx: AudioContext | null = null;
let audioMuted = false;

export function setAudioMuted(muted: boolean) {
  audioMuted = muted;
}

export function isAudioMuted(): boolean {
  return audioMuted;
}

function getContext(): AudioContext | null {
  if (audioMuted || typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playSnapSound(kind: "snap" | "place" | "warn" = "snap") {
  const ctx = getContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    // Warm architectural wood-block envelope
    osc.type = kind === "warn" ? "triangle" : "sine";
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(kind === "warn" ? 540 : 1280, now);

    if (kind === "snap") {
      osc.frequency.setValueAtTime(290, now);
      osc.frequency.exponentialRampToValueAtTime(145, now + 0.042);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
    } else if (kind === "place") {
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.062);
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.068);
    } else {
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.exponentialRampToValueAtTime(132, now + 0.085);
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.092);
    }

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.1);
  } catch {
    // Ignore audio context autoplay restrictions silently
  }
}
