"use client";

import { useState, useEffect, useRef } from "react";
import { useSpeechSynthesis, SpeechSettings } from "./hooks/useSpeechSynthesis";
import { useAmbientSynth, AmbienceType } from "./hooks/useAmbientSynth";
import BackgroundOrbs from "./components/BackgroundOrbs";
import Waveform from "./components/Waveform";

interface HistoryItem {
  id: string;
  text: string;
  timestamp: number;
  voiceName: string;
  lang: string;
}

type OutputFormat = "wav" | "mp3" | "webm" | "mp4" | "mkv";

export default function Home() {
  const {
    voices,
    isPlaying,
    isPaused,
    progress,
    currentTime,
    duration,
    error: speechError,
    speak,
    pause,
    resume,
    stop: stopSpeech,
  } = useSpeechSynthesis();

  const {
    activeType,
    setActiveType,
    ambientVolume,
    updateVolume: updateAmbientVolume,
    play: playAmbient,
    stop: stopAmbient,
  } = useAmbientSynth();

  const [text, setText] = useState("");
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [volume, setVolume] = useState(1);
  const [selectedVoiceName, setSelectedVoiceName] = useState("");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Theme state
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  // Recording states
  const [selectedFormat, setSelectedFormat] = useState<OutputFormat>("wav");
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingStreamRef = useRef<MediaStream | null>(null);

  // Canvas ref for video formats
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);

  // Toggle theme
  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    localStorage.setItem("vrome-tts-theme", nextTheme);
    showToast(`Switched to ${nextTheme === "dark" ? "Dark Mode" : "Light Mode"}`);
  };

  // Load theme and history from localStorage
  useEffect(() => {
    const savedTheme = localStorage.getItem("vrome-tts-theme");
    if (savedTheme === "dark" || savedTheme === "light") {
      setTheme(savedTheme);
    }

    const saved = localStorage.getItem("vrome-tts-history");
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  // Sync selected voice
  useEffect(() => {
    if (voices.length > 0 && !selectedVoiceName) {
      const defaultVoice = voices.find((v) => v.default);
      if (defaultVoice) {
        setSelectedVoiceName(defaultVoice.name);
      }
    }
  }, [voices, selectedVoiceName]);

  // Handle ambient background music playback matching speaking state
  useEffect(() => {
    if (isPlaying && !isPaused) {
      playAmbient(activeType);
    } else {
      stopAmbient();
    }
  }, [isPlaying, isPaused, activeType, playAmbient, stopAmbient]);

  const selectedVoice = voices.find((v) => v.name === selectedVoiceName) || null;

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleSpeak = () => {
    if (!text.trim()) {
      showToast("Please enter some text first!", "error");
      return;
    }

    const settings: SpeechSettings = {
      voice: selectedVoice,
      rate,
      pitch,
      volume,
    };

    speak(text, settings);

    // Save to history
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      text: text.trim().substring(0, 100) + (text.length > 100 ? "..." : ""),
      timestamp: Date.now(),
      voiceName: selectedVoice ? selectedVoice.name : "System Default",
      lang: selectedVoice ? selectedVoice.lang : "unknown",
    };

    setHistory((prev) => {
      const filtered = prev.filter((item) => item.text !== newItem.text);
      const updated = [newItem, ...filtered].slice(0, 10);
      localStorage.setItem("vrome-tts-history", JSON.stringify(updated));
      return updated;
    });
  };

  // Draw visualizer animation to canvas for video capture
  const startCanvasAnimation = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frames = 0;
    const draw = () => {
      frames++;
      const isLightTheme = theme === "light";
      const bgColor = isLightTheme ? "#faf9f7" : "#0c0c0f";
      const glowColor = isLightTheme ? "rgba(67, 56, 202, 0.15)" : "rgba(232, 168, 56, 0.15)";
      const glowEndColor = isLightTheme ? "rgba(250, 249, 247, 0)" : "rgba(12, 12, 15, 0)";
      const textTitleColor = isLightTheme ? "#111111" : "#eae8e4";
      const textSubColor = isLightTheme ? "#57534e" : "#8a8780";
      const barColor = isLightTheme ? "#4338ca" : "#e8a838";
      const textFooterColor = isLightTheme ? "#a8a29e" : "#5a5752";

      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw background glow
      const grad = ctx.createRadialGradient(
        canvas.width / 2,
        canvas.height / 2,
        10,
        canvas.width / 2,
        canvas.height / 2,
        canvas.width / 2
      );
      grad.addColorStop(0, glowColor);
      grad.addColorStop(1, glowEndColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw text info
      ctx.fillStyle = textTitleColor;
      ctx.font = "bold 24px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("VromeTTS Speech Render", canvas.width / 2, 80);

      ctx.font = "14px JetBrains Mono, monospace";
      ctx.fillStyle = textSubColor;
      ctx.fillText(`Voice: ${selectedVoiceName || "System Default"}`, canvas.width / 2, 110);
      ctx.fillText(`Ambient Track: ${activeType.toUpperCase()}`, canvas.width / 2, 130);

      // Draw visualizer waves
      const barCount = 40;
      const barWidth = 6;
      const spacing = 4;
      const startX = (canvas.width - (barCount * (barWidth + spacing))) / 2;

      ctx.fillStyle = barColor;
      for (let i = 0; i < barCount; i++) {
        const height = Math.abs(Math.sin(frames * 0.05 + i * 0.15)) * 80 + 10;
        const x = startX + i * (barWidth + spacing);
        const y = canvas.height / 2 - height / 2;
        
        // Rounded columns
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, height, 3);
        ctx.fill();
      }

      // Draw footer logo
      ctx.fillStyle = textFooterColor;
      ctx.font = "12px sans-serif";
      ctx.fillText("Client-side direct render. Secure & local.", canvas.width / 2, canvas.height - 40);

      animationFrameIdRef.current = requestAnimationFrame(draw);
    };

    draw();
  };

  const stopCanvasAnimation = () => {
    if (animationFrameIdRef.current) {
      cancelAnimationFrame(animationFrameIdRef.current);
      animationFrameIdRef.current = null;
    }
  };

  // Record loopback audio + video (for MP4/MKV) using browser getUserMedia
  const handleRecordAndDownload = async () => {
    if (!text.trim()) {
      showToast("Please enter some text first!", "error");
      return;
    }

    try {
      showToast("Preparing recording. Please speak or play directly...", "success");

      // 1. Request microphone/loopback audio stream
      const audioStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      recordingStreamRef.current = audioStream;
      audioChunksRef.current = [];

      let combinedStream = audioStream;

      // 2. If video format (MP4 / MKV), merge canvas capture track
      const isVideo = selectedFormat === "mp4" || selectedFormat === "mkv";
      if (isVideo) {
        startCanvasAnimation();
        const canvas = canvasRef.current;
        if (canvas) {
          const videoStream = canvas.captureStream(30); // 30 FPS
          combinedStream = new MediaStream([
            ...videoStream.getVideoTracks(),
            ...audioStream.getAudioTracks(),
          ]);
        }
      }

      // 3. Setup MediaRecorder
      let mimeType = "audio/webm";
      if (isVideo) {
        mimeType = "video/webm;codecs=vp9,opus";
      }

      // Fallbacks if browser doesn't support codecs
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = isVideo ? "video/webm" : "";
      }

      const recorder = new MediaRecorder(combinedStream, mimeType ? { mimeType } : undefined);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const fileExtension = selectedFormat;
        const mainMimeType = isVideo ? `video/${fileExtension}` : `audio/${fileExtension}`;

        const blob = new Blob(audioChunksRef.current, { type: mainMimeType });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement("a");
        a.href = url;
        a.download = `vrometts-${Date.now()}.${fileExtension}`;
        document.body.appendChild(a);
        a.click();
        
        // Cleanup
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        stopCanvasAnimation();
        setIsRecording(false);
        showToast(`Download complete: .${fileExtension.toUpperCase()} saved!`, "success");
      };

      // 4. Trigger speech playback and start recording
      setIsRecording(true);
      recorder.start();
      handleSpeak();

      // Hook callback to stop recording when speech ends
      const checkSpeechFinished = setInterval(() => {
        if (!window.speechSynthesis.speaking && recorder.state === "recording") {
          recorder.stop();
          audioStream.getTracks().forEach((track) => track.stop());
          clearInterval(checkSpeechFinished);
        }
      }, 500);

    } catch (err) {
      console.error(err);
      showToast("Microphone loopback permission is required to capture local speech synthesis.", "error");
      setIsRecording(false);
      stopCanvasAnimation();
    }
  };

  const handlePlayHistory = (itemText: string, voiceName: string) => {
    setText(itemText);
    setSelectedVoiceName(voiceName);
    showToast("History item loaded!");
  };

  const handleClearHistory = () => {
    setHistory([]);
    localStorage.removeItem("vrome-tts-history");
    showToast("History cleared.");
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || !isFinite(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleStop = () => {
    stopSpeech();
    stopAmbient();
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    if (recordingStreamRef.current) {
      recordingStreamRef.current.getTracks().forEach((track) => track.stop());
    }
    setIsRecording(false);
    stopCanvasAnimation();
  };

  const charLimit = 5000;
  const isOverLimit = text.length > charLimit;

  return (
    <div className={`relative min-h-screen flex flex-col items-center justify-between px-4 py-8 md:py-12 overflow-hidden transition-all duration-300 bg-[var(--background)] text-[var(--foreground)] ${theme === "light" ? "theme-light" : ""}`}>
      {/* Visual background elements */}
      <BackgroundOrbs />

      {/* Main Container */}
      <main className="w-full max-w-4xl z-10 flex-grow flex flex-col justify-center gap-8 animate-fade-in-up">
        {/* Header & Theme switcher */}
        <header className="relative text-center space-y-3">
          {/* Light / Dark Mode Toggle button */}
          <div className="absolute top-0 right-0">
            <button
              onClick={toggleTheme}
              className="btn-icon rounded-full w-10 h-10 flex items-center justify-center shadow-lg"
              title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {theme === "dark" ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
                  <path d="M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM8 0a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 0zm0 13a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 13zm8-5a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2a.5.5 0 0 1 .5.5zM3 8a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2A.5.5 0 0 1 3 8zm10.657-5.657a.5.5 0 0 1 0 .707l-1.414 1.415a.5.5 0 1 1-.707-.708l1.414-1.414a.5.5 0 0 1 .707 0zm-9.193 9.193a.5.5 0 0 1 0 .707L3.05 13.657a.5.5 0 0 1-.707-.707l1.414-1.414a.5.5 0 0 1 .707 0zm9.193 2.121a.5.5 0 0 1-.707 0l-1.414-1.414a.5.5 0 0 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .707zM2.343 3.05a.5.5 0 0 1 .707 0l1.414 1.414a.5.5 0 0 1-.707.707L2.343 3.757a.5.5 0 0 1 0-.707z"/>
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
                  <path d="M6 .278a.768.768 0 0 1 .08.858 7.208 7.208 0 0 0-.878 3.46c0 4.021 3.278 7.277 7.318 7.277.527 0 1.04-.055 1.533-.16a.787.787 0 0 1 .81.316.733.733 0 0 1-.031.893A8.349 8.349 0 0 1 8.344 16C3.734 16 0 12.286 0 7.71 0 4.266 2.114 1.312 5.124.06A.752.752 0 0 1 6 .278z"/>
                </svg>
              )}
            </button>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--surface-1)] border border-[var(--card-border)] backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)] animate-pulse"></span>
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
              Offline Native TTS
            </span>
          </div>
          
          {/* Header Banner Image */}
          <div className="flex justify-center py-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img 
              src="/assests/banner.png" 
              alt="VromeTTS Banner" 
              className="h-16 md:h-20 lg:h-24 w-auto object-contain select-none pointer-events-none"
            />
          </div>
          <p className="text-sm md:text-base text-[var(--text-secondary)] max-w-md mx-auto">
            A premium browser-native Text to Speech tool. Simple, fast, and secure.
          </p>
          <br></br>
          <p className="text-sm md:text-base text-[var(--text-secondary)] max-w-md mx-auto">
            We recommend you to use Microsoft Edge or Google Chrome for the best experience, as they have the most robust support for Web Speech APIs and a wider selection of high-quality voices. Firefox , Brave and Safari also support basic functionality but may have limited voice options and features.
          </p>
        </header>

        {/* Hidden canvas for video generation */}
        <canvas 
          ref={canvasRef} 
          width={640} 
          height={360} 
          className="hidden"
        />

        {/* Workspace Card */}
        <div className="glass-card p-6 md:p-8 space-y-6">
          {/* Main Input Textarea */}
          <div className="relative">
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type or paste your text here to let the browser speak it aloud..."
              className="tts-textarea"
              maxLength={charLimit + 500}
            />
            {/* Top Toolbar buttons inside textarea */}
            <div className="absolute bottom-4 right-4 flex items-center gap-3">
              <span
                className={`char-counter ${
                  text.length > charLimit * 0.9
                    ? "warning"
                    : isOverLimit
                    ? "danger"
                    : ""
                }`}
              >
                {text.length} / {charLimit}
              </span>
              {text && (
                <button
                  onClick={() => setText("")}
                  className="btn-icon w-8 h-8 rounded-lg"
                  title="Clear text"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Quick Voice Settings & Tuning */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Voice Dropdown */}
            <div className="control-group flex flex-col justify-between">
              <label className="control-label">Voice</label>
              <select
                value={selectedVoiceName}
                onChange={(e) => setSelectedVoiceName(e.target.value)}
                className="custom-select"
              >
                <option value="">System Default Voice</option>
                {voices.map((voice) => (
                  <option key={voice.name} value={voice.name}>
                    {voice.name} ({voice.lang}) {voice.localService ? "☁️" : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* Pitch Speed & Volume Controls */}
            <div className="control-group space-y-4">
              {/* Speed / Rate */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center text-xs text-[var(--text-secondary)]">
                  <span className="font-semibold uppercase tracking-wider">Speed</span>
                  <span className="font-mono text-[var(--accent-primary)]">{rate}x</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={rate}
                  onChange={(e) => setRate(parseFloat(e.target.value))}
                  className="range-slider"
                />
              </div>

              {/* Pitch */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center text-xs text-[var(--text-secondary)]">
                  <span className="font-semibold uppercase tracking-wider">Pitch</span>
                  <span className="font-mono text-[var(--accent-primary)]">{pitch}x</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="2"
                  step="0.1"
                  value={pitch}
                  onChange={(e) => setPitch(parseFloat(e.target.value))}
                  className="range-slider"
                />
              </div>
            </div>
          </div>

          {/* SOUND EFFECTS & BACKGROUND SOUND DECK */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Ambient track selector */}
            <div className="control-group flex flex-col justify-between">
              <label className="control-label">Background Ambience Track</label>
              <select
                value={activeType}
                onChange={(e) => setActiveType(e.target.value as AmbienceType)}
                className="custom-select"
              >
                <option value="none">None (Pure Speech Voice)</option>
                <option value="space">Deep Space Pad (Ethereal synthesizer)</option>
                <option value="lofi">Lofi Chill (Deep beats & keyboard)</option>
                <option value="rain">Summer Rain (Nature soundscape)</option>
              </select>
            </div>

            {/* Background mix level */}
            <div className="control-group flex flex-col justify-center gap-1.5">
              <div className="flex justify-between items-center text-xs text-[var(--text-secondary)]">
                <span className="font-semibold uppercase tracking-wider">Ambience Volume</span>
                <span className="font-mono text-[var(--accent-primary)]">{Math.round(ambientVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={ambientVolume}
                disabled={activeType === "none"}
                onChange={(e) => updateAmbientVolume(parseFloat(e.target.value))}
                className="range-slider"
              />
            </div>
          </div>

          {/* Player controls */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              {/* Play / Speak button */}
              {!isPlaying ? (
                <button
                  onClick={handleSpeak}
                  disabled={isOverLimit || !text.trim()}
                  className="btn-primary flex-grow md:flex-grow-0"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M11.596 8.697l-6.363 3.692c-.54.313-1.233-.066-1.233-.697V4.308c0-.63.692-1.01 1.233-.696l6.363 3.692a.802.802 0 0 1 0 1.393z" />
                  </svg>
                  <span>Speak Text</span>
                </button>
              ) : (
                <>
                  {isPaused ? (
                    <button onClick={resume} className="btn-primary flex-grow md:flex-grow-0">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M11.596 8.697l-6.363 3.692c-.54.313-1.233-.066-1.233-.697V4.308c0-.63.692-1.01 1.233-.696l6.363 3.692a.802.802 0 0 1 0 1.393z" />
                      </svg>
                      <span>Resume</span>
                    </button>
                  ) : (
                    <button onClick={pause} className="btn-primary flex-grow md:flex-grow-0">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M5.5 3.5A1.5 1.5 0 0 1 7 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5zm5 0A1.5 1.5 0 0 1 12 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5z" />
                      </svg>
                      <span>Pause</span>
                    </button>
                  )}
                  <button onClick={handleStop} className="btn-secondary">
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                      <path d="M5 3.5h6A1.5 1.5 0 0 1 12.5 5v6a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 11V5A1.5 1.5 0 0 1 5 3.5z" />
                    </svg>
                    <span>Stop</span>
                  </button>
                </>
              )}

              {/* Volume Slider */}
              <div className="flex items-center gap-2 ml-auto">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" viewBox="0 0 16 16" className="text-[var(--text-secondary)]">
                  <path d="M11.536 14.01A8.473 8.473 0 0 0 14 8c0-2.29-.904-4.37-2.368-5.91a.5.5 0 0 0-.736.676C12.222 4.13 13 5.97 13 8c0 2.03-.778 3.87-2.127 5.186a.5.5 0 0 0 .663.748zm-2.622-2.12a5.464 5.464 0 0 0 1.583-3.89c0-1.606-.67-3.057-1.745-4.082a.5.5 0 0 0-.687.727C8.93 5.516 9.5 6.69 9.5 8c0 1.31-.57 2.484-1.42 3.275a.5.5 0 0 0 .664.748zM6.293 1.155A.5.5 0 0 1 6.5 1.5v13a.5.5 0 0 1-.854.354L1.707 11H.5a.5.5 0 0 1-.5-.5v-5A.5.5 0 0 1 .5 5h1.207l3.939-3.939a.5.5 0 0 1 .586-.106z" />
                </svg>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="range-slider w-20 md:w-28"
                  title={`Volume: ${Math.round(volume * 100)}%`}
                />
              </div>
            </div>

            {/* Error notifications */}
            {(speechError || isOverLimit || voices.length === 0) && (
              <div className={`p-4 rounded-xl text-sm flex items-start gap-3 animate-slide-in ${
                isOverLimit || speechError 
                  ? "bg-red-500/10 border border-red-500/20 text-red-400" 
                  : "bg-amber-500/10 border border-amber-500/20 text-amber-300"
              }`}>
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16" className="mt-0.5 shrink-0">
                  <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z" />
                  <path d="M7.002 11a1 1 0 1 1 2 0 1 1 0 0 1-2 0zM7.1 4.995a.905.905 0 1 1 1.8 0l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 4.995z" />
                </svg>
                <span>
                  {isOverLimit && `Text exceeds character limit. Please reduce text by ${text.length - charLimit} characters.`}
                  {speechError && !isOverLimit && speechError}
                  {voices.length === 0 && !speechError && !isOverLimit && (
                    <>
                      <strong>Troubleshooting Tip:</strong> No custom voices detected. Because Web Speech features are often blocked by browsers on unsecured non-localhost domains, please try using <a href="http://localhost:3000" className="underline font-semibold text-[var(--accent-primary)]">http://localhost:3000</a>. You can still test using the &ldquo;System Default Voice&rdquo; here.
                    </>
                  )}
                </span>
              </div>
            )}

            {/* Playback progress & visualization */}
            {isPlaying && (
              <div className="p-4 rounded-xl bg-[var(--surface-1)] border border-[var(--card-border)] space-y-3 animate-slide-in">
                <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] animate-ping"></span>
                    <span>Speaking...</span>
                  </div>
                  <div className="font-mono">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </div>
                </div>

                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${progress}%` }} />
                </div>

                {!isPaused && <Waveform barCount={28} />}
              </div>
            )}
          </div>

          {/* DOWNLOAD & EXPORT CONTROL PANEL */}
          <div className="p-4 rounded-xl bg-[var(--surface-1)] border border-[var(--card-border)] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">Format:</label>
              <select
                value={selectedFormat}
                onChange={(e) => setSelectedFormat(e.target.value as OutputFormat)}
                className="custom-select w-32"
                style={{ padding: '6px 28px 6px 12px' }}
              >
                <option value="wav">WAV (Audio)</option>
                <option value="mp3">MP3 (Audio)</option>
                <option value="webm">WebM (Audio)</option>
                <option value="mp4">MP4 (Video)</option>
                <option value="mkv">MKV (Video)</option>
              </select>
            </div>

            <button
              onClick={handleRecordAndDownload}
              disabled={isRecording || isOverLimit || !text.trim()}
              className="btn-secondary flex items-center gap-2 py-2 px-5 text-sm"
            >
              {isRecording ? (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping"></span>
                  <span>Recording...</span>
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                    <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z"/>
                    <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3z"/>
                  </svg>
                  <span>Record & Save File</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* History Panel */}
        {history.length > 0 && (
          <div className="glass-card p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16" className="text-[var(--accent-primary)]">
                  <path d="M8.515 1.019A7 7 0 0 0 8 1V0a8 8 0 0 1 .589.022l-.074.997zm2.004.45a7.003 7.003 0 0 0-.985-.299l.16-.987c.38.062.749.161 1.099.297l-.274.99zm2.005 1.45a7.03 7.03 0 0 0-.796-.548l.492-.87c.33.186.64.4.927.64l-.623.778zm1.45 2.005a7.03 7.03 0 0 0-.548-.796l.778-.623c.24.287.454.597.64.927l-.87.492zm.45 2.004a7.003 7.003 0 0 0-.3-.985l.99-.273c.136.35.235.719.297 1.099l-.987.16zM8 15A7 7 0 1 1 8 1v1a6 6 0 1 0 0 12v1zm0-7v-3.5a.5.5 0 0 0-1 0V8a.5.5 0 0 0 .252.434l3.5 2a.5.5 0 0 0 .496-.868L8 8z" />
                </svg>
                <span>Recent Phrases</span>
              </h2>
              <button
                onClick={handleClearHistory}
                className="text-xs text-[var(--text-secondary)] hover:text-red-400 transition-colors"
              >
                Clear all
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {history.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handlePlayHistory(item.text, item.voiceName)}
                  className="history-item flex flex-col justify-between text-left group"
                >
                  <p className="text-sm font-medium line-clamp-2 text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                    &ldquo;{item.text}&rdquo;
                  </p>
                  <div className="flex items-center justify-between mt-3 text-[10px] text-[var(--text-secondary)]">
                    <span>{item.voiceName}</span>
                    <span>{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Toast feedback */}
      {toast && (
        <div className={`toast ${toast.type === "success" ? "toast-success" : "toast-error"}`}>
          {toast.type === "success" ? (
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16">
              <path d="M12.736 3.97a.733.733 0 0 1 1.047 0c.286.289.29.756.01 1.05L7.88 12.01a.733.733 0 0 1-1.065.02L3.217 8.384a.757.757 0 0 1 0-1.06.733.733 0 0 1 1.047 0l3.052 3.093 5.4-6.425a.247.247 0 0 1 .02-.022z" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16">
              <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14zm0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16z" />
              <path d="M7.002 11a1 1 0 1 1 2 0 1 1 0 0 1-2 0zM7.1 4.995a.905.905 0 1 1 1.8 0l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 4.995z" />
            </svg>
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Footer */}
      <footer className="w-full text-center py-6 text-xs text-[var(--text-muted)] z-10 space-y-1">
        <p>&copy; {new Date().getFullYear()} VromeTTS. Powered by local browser engine.</p>
        <p>Your audio and text are processed fully on your machine — zero network calls.</p>
      </footer>
    </div>
  );
}
