"use client";

import { useRef, useCallback, useState } from "react";

export type AmbienceType = "none" | "space" | "lofi" | "rain";

export function useAmbientSynth() {
  const [activeType, setActiveType] = useState<AmbienceType>("none");
  const [ambientVolume, setAmbientVolume] = useState(0.25);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const sourcesRef = useRef<any[]>([]);
  const isPlayingRef = useRef(false);

  const initContext = () => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      gainNodeRef.current = audioCtxRef.current.createGain();
      gainNodeRef.current.connect(audioCtxRef.current.destination);
    }
    gainNodeRef.current!.gain.value = ambientVolume;
  };

  const stop = useCallback(() => {
    isPlayingRef.current = false;
    // Fade out
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setValueAtTime(gainNodeRef.current.gain.value, audioCtxRef.current.currentTime);
      gainNodeRef.current.gain.exponentialRampToValueAtTime(0.001, audioCtxRef.current.currentTime + 0.5);
    }
    setTimeout(() => {
      if (!isPlayingRef.current) {
        sourcesRef.current.forEach((src) => {
          try {
            src.stop();
          } catch (e) {}
        });
        sourcesRef.current = [];
      }
    }, 500);
  }, []);

  const playSpace = (ctx: AudioContext, output: AudioNode) => {
    // Space drone pad - soft synth playing majestic minor 7th chords
    const chordNotes = [130.81, 164.81, 196.00, 246.94]; // Cmaj7 chords
    chordNotes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = idx % 2 === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      // Low pass filter to remove harsh frequencies
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(400, ctx.currentTime);
      
      // Slow LFO modulation for filter to create space movement
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(0.1 + idx * 0.05, ctx.currentTime);
      lfoGain.gain.setValueAtTime(100, ctx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      oscGain.gain.setValueAtTime(0.08 / chordNotes.length, ctx.currentTime);

      osc.connect(filter);
      filter.connect(oscGain);
      oscGain.connect(output);

      osc.start();
      sourcesRef.current.push(osc);
      sourcesRef.current.push(lfo);
    });
  };

  const playLofi = (ctx: AudioContext, output: AudioNode) => {
    // Lofi beat - a simple deep synthesized kick and a soft vinyl crackle static
    
    // 1. Vinyl Crackle Static using white noise
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const outputData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      outputData[i] = Math.random() * 2 - 1;
    }
    
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;
    
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.setValueAtTime(1000, ctx.currentTime);
    noiseFilter.Q.setValueAtTime(1.5, ctx.currentTime);
    
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.015, ctx.currentTime);
    
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(output);
    noise.start();
    sourcesRef.current.push(noise);

    // 2. Repetitive low lofi keyboard chord block
    const synthNotes = [146.83, 174.61, 220.00, 261.63]; // Dm7 chords
    synthNotes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(300, ctx.currentTime);

      // Tremolo / LFO volume effect
      const tremolo = ctx.createOscillator();
      const tremoloGain = ctx.createGain();
      tremolo.frequency.setValueAtTime(4, ctx.currentTime);
      tremoloGain.gain.setValueAtTime(0.02, ctx.currentTime);
      tremolo.connect(tremoloGain);
      tremoloGain.connect(gain.gain);
      tremolo.start();

      gain.gain.setValueAtTime(0.04 / synthNotes.length, ctx.currentTime);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(output);
      osc.start();

      sourcesRef.current.push(osc);
      sourcesRef.current.push(tremolo);
    });
  };

  const playRain = (ctx: AudioContext, output: AudioNode) => {
    // Nature Summer Rain - synthesized via modulated bandpass white noise
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const outputData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      outputData[i] = Math.random() * 2 - 1;
    }
    
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;
    
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(800, ctx.currentTime);
    filter.Q.setValueAtTime(0.5, ctx.currentTime);
    
    // Modulate filter to sound like wind/gusts of rain
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(0.2, ctx.currentTime);
    lfoGain.gain.setValueAtTime(300, ctx.currentTime);
    
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(output);
    
    lfo.start();
    noise.start();
    
    sourcesRef.current.push(lfo);
    sourcesRef.current.push(noise);
  };

  const play = useCallback((type: AmbienceType) => {
    if (typeof window === "undefined") return;
    initContext();
    stop();

    if (type === "none") return;
    
    isPlayingRef.current = true;
    initContext();
    
    // Fade in
    gainNodeRef.current!.gain.setValueAtTime(0.001, audioCtxRef.current!.currentTime);
    gainNodeRef.current!.gain.exponentialRampToValueAtTime(ambientVolume, audioCtxRef.current!.currentTime + 0.3);

    const ctx = audioCtxRef.current!;
    const output = gainNodeRef.current!;

    if (type === "space") playSpace(ctx, output);
    else if (type === "lofi") playLofi(ctx, output);
    else if (type === "rain") playRain(ctx, output);

  }, [ambientVolume, stop]);

  const updateVolume = useCallback((vol: number) => {
    setAmbientVolume(vol);
    if (gainNodeRef.current && audioCtxRef.current && isPlayingRef.current) {
      gainNodeRef.current.gain.setValueAtTime(vol, audioCtxRef.current.currentTime);
    }
  }, []);

  return {
    activeType,
    setActiveType,
    ambientVolume,
    updateVolume,
    play,
    stop,
  };
}
