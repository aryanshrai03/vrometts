"use client";

export default function Waveform({ barCount = 24 }: { barCount?: number }) {
  return (
    <div className="waveform" aria-hidden="true">
      {Array.from({ length: barCount }).map((_, i) => (
        <span
          key={i}
          className="bar"
          style={{
            height: `${Math.random() * 60 + 40}%`,
            animationDelay: `${i * 0.05}s`,
            opacity: 0.5 + Math.random() * 0.5,
          }}
        />
      ))}
    </div>
  );
}
