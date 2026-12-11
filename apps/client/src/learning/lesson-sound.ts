import { useEffect, useRef, useState } from "react";

const storageKey = "buildly.lessonSound.v1";
const cues = {
  ready: [440, 554],
  correct: [523, 659, 784],
  retry: [349, 294],
  module: [523, 659, 784, 1047],
} as const;
type Cue = keyof typeof cues;
let context: AudioContext | undefined;

function getContext() {
  if (typeof window !== "undefined" && typeof window.AudioContext === "function") {
    context ??= new window.AudioContext();
  }
  return context;
}

function playCue(audio: AudioContext | undefined, cue: Cue) {
  if (audio?.state !== "running") return;
  for (const [index, frequency] of cues[cue].entries()) {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const start = audio.currentTime + index * 0.075;
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(0.045, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.125);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.13);
  }
}

export function useLessonSound() {
  const [available, setAvailable] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const preference = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.AudioContext !== "function") return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setAvailable(true);
      try { preference.current = localStorage.getItem(storageKey) === "on"; } catch { /* Optional preference. */ }
      setEnabled(preference.current);
    });
    return () => { active = false; };
  }, []);

  async function prepare() {
    if (!preference.current) return;
    try { await getContext()?.resume(); } catch { /* Audio is optional. */ }
  }

  function play(cue: Cue) {
    if (preference.current) playCue(context, cue);
  }

  function toggle() {
    preference.current = !preference.current;
    setEnabled(preference.current);
    try { localStorage.setItem(storageKey, preference.current ? "on" : "off"); } catch { /* Optional preference. */ }
    if (preference.current) void prepare().then(() => play("ready"));
  }

  return { available, enabled, prepare, play, toggle };
}
