"use client";

import { useEffect, useState, useRef, useCallback } from "react";

export interface SpeechSettings {
  voice: SpeechSynthesisVoice | null;
  rate: number;
  pitch: number;
  volume: number;
}

export function useSpeechSynthesis() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const textLengthRef = useRef(0);
  const charIndexRef = useRef(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Load voices
  const loadVoices = useCallback(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      const availableVoices = window.speechSynthesis.getVoices();
      // Sort voices by language, then name
      const sortedVoices = [...availableVoices].sort((a, b) => {
        const langA = a.lang.toLowerCase();
        const langB = b.lang.toLowerCase();
        if (langA < langB) return -1;
        if (langA > langB) return 1;
        return a.name.localeCompare(b.name);
      });
      setVoices(sortedVoices);
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      setError("Speech synthesis is not supported in this browser.");
      return;
    }

    loadVoices();
    
    // Periodically poll for voices in case onvoiceschanged is not fired or fired too early
    let retries = 0;
    const interval = setInterval(() => {
      if (window.speechSynthesis.getVoices().length > 0) {
        loadVoices();
        clearInterval(interval);
      } else if (retries > 16) { // Stop after 4 seconds if no voices
        clearInterval(interval);
      }
      retries++;
    }, 250);

    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = () => {
        loadVoices();
        clearInterval(interval);
      };
    }

    return () => {
      clearInterval(interval);
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [loadVoices]);

  // Estimate duration based on text length and speech rate
  // Average reading speed is ~150 words per minute (2.5 words per second) at rate = 1.0
  const estimateDuration = (text: string, rate: number) => {
    const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
    if (wordCount === 0) return 0;
    const baseWordsPerSecond = 2.5;
    const wordsPerSecond = baseWordsPerSecond * rate;
    return wordCount / wordsPerSecond;
  };

  const startTimer = (estDuration: number) => {
    if (timerRef.current) clearInterval(timerRef.current);
    
    const startTime = Date.now();
    timerRef.current = setInterval(() => {
      if (window.speechSynthesis.paused) return;

      const elapsed = (Date.now() - startTime) / 1000;
      setCurrentTime(prev => {
        const nextTime = Math.min(elapsed, estDuration);
        if (estDuration > 0) {
          setProgress((nextTime / estDuration) * 100);
        }
        return nextTime;
      });
    }, 100);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const speak = useCallback((text: string, settings: SpeechSettings) => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();
    stopTimer();

    if (!text.trim()) {
      setError("Please enter some text to speak.");
      return;
    }

    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utteranceRef.current = utterance;
      textLengthRef.current = text.length;
      charIndexRef.current = 0;

      if (settings.voice) {
        utterance.voice = settings.voice;
      }
      utterance.rate = settings.rate;
      utterance.pitch = settings.pitch;
      utterance.volume = settings.volume;

      const estDuration = estimateDuration(text, settings.rate);
      setDuration(estDuration);
      setCurrentTime(0);
      setProgress(0);

      utterance.onstart = () => {
        setIsPlaying(true);
        setIsPaused(false);
        setError(null);
        startTimer(estDuration);
      };

      utterance.onend = () => {
        setIsPlaying(false);
        setIsPaused(false);
        setProgress(100);
        setCurrentTime(estDuration);
        stopTimer();
      };

      utterance.onerror = (event) => {
        // "interrupted" is normal when user cancels or starts new speech
        if (event.error !== "interrupted") {
          setError(`Speech synthesis error: ${event.error}`);
        }
        setIsPlaying(false);
        setIsPaused(false);
        stopTimer();
      };

      utterance.onboundary = (event) => {
        if (event.name === "word") {
          charIndexRef.current = event.charIndex;
          if (text.length > 0) {
            // Refine progress based on actual text boundary index if possible
            const rawProgress = (event.charIndex / text.length) * 100;
            setProgress(rawProgress);
            setCurrentTime(estDuration * (event.charIndex / text.length));
          }
        }
      };

      window.speechSynthesis.speak(utterance);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unknown error occurred during speech synthesis.");
      setIsPlaying(false);
      setIsPaused(false);
      stopTimer();
    }
  }, []);

  const pause = useCallback(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    if (isPlaying && !isPaused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  }, [isPlaying, isPaused]);

  const resume = useCallback(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    if (isPlaying && isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    }
  }, [isPlaying, isPaused]);

  const stop = useCallback(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setIsPaused(false);
    setProgress(0);
    setCurrentTime(0);
    stopTimer();
  }, []);

  return {
    voices,
    isPlaying,
    isPaused,
    progress,
    currentTime,
    duration,
    error,
    speak,
    pause,
    resume,
    stop,
    refreshVoices: loadVoices,
  };
}
