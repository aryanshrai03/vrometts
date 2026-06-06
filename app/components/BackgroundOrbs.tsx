"use client";

const orbs = [
  {
    size: 500,
    color: "rgba(124, 92, 252, 0.2)",
    top: "-10%",
    left: "-10%",
    animationDuration: "20s",
  },
  {
    size: 400,
    color: "rgba(192, 132, 252, 0.15)",
    top: "60%",
    right: "-8%",
    animationDuration: "25s",
  },
  {
    size: 300,
    color: "rgba(244, 114, 182, 0.12)",
    bottom: "-5%",
    left: "30%",
    animationDuration: "22s",
  },
];

export default function BackgroundOrbs() {
  return (
    <>
      {orbs.map((orb, i) => (
        <div
          key={i}
          className="bg-orb animate-float"
          style={{
            width: orb.size,
            height: orb.size,
            background: `radial-gradient(circle, ${orb.color}, transparent 70%)`,
            top: orb.top,
            left: orb.left,
            right: (orb as Record<string, unknown>).right as string | undefined,
            bottom: (orb as Record<string, unknown>).bottom as string | undefined,
            animationDuration: orb.animationDuration,
          }}
        />
      ))}
    </>
  );
}
