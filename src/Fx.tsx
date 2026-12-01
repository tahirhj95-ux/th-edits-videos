import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  random,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { BODY, HEAD } from "./fonts";
import type { Word } from "./types";

const MOODS = {
  default: ["#0b1020", "#1b2a5c", "#3a6df0"],
  dark: ["#040404", "#141414", "#2a2a2a"],
  gold: ["#1a1204", "#4a3208", "#f5b301"],
  red: ["#170405", "#4a0a0e", "#e11d2e"],
} as const;

/** Moving gradient + light sweep + floating particles + optional photo */
export const Background: React.FC<{
  mood?: keyof typeof MOODS;
  image?: string;
}> = ({ mood = "default", image }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const [a, b, c] = MOODS[mood];
  const angle = 160 + Math.sin(frame / 40) * 20;
  const sweep = interpolate(frame % 90, [0, 90], [-60, 160]);
  const zoom = interpolate(frame, [0, durationInFrames], [1.0, 1.12]);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(${angle}deg, ${a} 0%, ${b} 60%, ${a} 100%)` }}>
      {image ? (
        <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
          <Img src={staticFile(image)} style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.55 }} />
        </AbsoluteFill>
      ) : null}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% ${40 + Math.sin(frame / 25) * 8}%, ${c}55 0%, transparent 55%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background: `linear-gradient(115deg, transparent ${sweep - 20}%, rgba(255,255,255,0.07) ${sweep}%, transparent ${sweep + 20}%)`,
        }}
      />
      {new Array(28).fill(0).map((_, i) => {
        const x = random(`x${i}`) * 1080;
        const speed = 0.6 + random(`s${i}`) * 1.8;
        const y = (random(`y${i}`) * 1920 - frame * speed * 3 + 1920 * 4) % 1920;
        const size = 3 + random(`r${i}`) * 7;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: size,
              height: size,
              borderRadius: "50%",
              background: c,
              opacity: 0.25 + random(`o${i}`) * 0.4,
              filter: "blur(1px)",
            }}
          />
        );
      })}
      <Vignette />
    </AbsoluteFill>
  );
};

export const Vignette: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.75) 100%)" }} />
);

/** Film grain flicker */
export const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        opacity: 0.08,
        mixBlendMode: "overlay",
        backgroundImage:
          "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
        backgroundPosition: `${(frame * 37) % 200}px ${(frame * 53) % 200}px`,
      }}
    />
  );
};

/** White flash on scene cut */
export const Flash: React.FC = () => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, 5], [0.85, 0], { extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ background: "white", opacity: o, pointerEvents: "none" }} />;
};

/** Camera shake + punch-in wrapper. `impactAt` in frames. */
export const Camera: React.FC<{ children: React.ReactNode; impactAt?: number; strength?: number }> = ({
  children,
  impactAt = 0,
  strength = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 180 } });
  const punch = interpolate(enter, [0, 1], [1.25, 1]);
  const drift = interpolate(frame, [0, durationInFrames], [1, 1.06]);
  const since = frame - impactAt;
  const shake = since >= 0 && since < 12 ? (12 - since) * 2.2 * strength : 0;
  const dx = shake ? (random(`dx${frame}`) - 0.5) * shake : 0;
  const dy = shake ? (random(`dy${frame}`) - 0.5) * shake : 0;
  const rot = interpolate(enter, [0, 1], [-2.5, 0]);
  return (
    <AbsoluteFill style={{ transform: `translate(${dx}px, ${dy}px) scale(${punch * drift}) rotate(${rot}deg)` }}>
      {children}
    </AbsoluteFill>
  );
};

const isHighlight = (w: string, extra: string[]) => {
  const clean = w.replace(/[^\p{L}\p{N}£€$%-]/gu, "").toLowerCase();
  if (/\d/.test(clean)) return true;
  return extra.some((e) => e.toLowerCase() === clean);
};

/** Big 2–3 word captions that pop in on each chunk */
export const Captions: React.FC<{ words: Word[]; highlight: string[]; accent: string }> = ({
  words,
  highlight,
  accent,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  // group into chunks of up to 3 words, breaking at punctuation
  const chunks: Word[][] = [];
  let cur: Word[] = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= 3 || /[.,!?…:]$/.test(w.text)) {
      chunks.push(cur);
      cur = [];
    }
  }
  if (cur.length) chunks.push(cur);
  const active = chunks.find((c, i) => {
    const next = chunks[i + 1];
    const end = next ? Math.min(next[0].start, c[c.length - 1].end + 0.35) : c[c.length - 1].end + 0.35;
    return t >= c[0].start && t < end;
  });
  if (!active) return null;
  const startF = Math.round(active[0].start * fps);
  const pop = spring({ frame: frame - startF, fps, config: { damping: 11, stiffness: 260 } });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 430 }}>
      <div
        style={{
          transform: `scale(${interpolate(pop, [0, 1], [0.6, 1])}) translateY(${interpolate(pop, [0, 1], [40, 0])}px)`,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "0 22px",
          maxWidth: 940,
          textAlign: "center",
        }}
      >
        {active.map((w, i) => {
          const spoken = t >= w.start;
          const hl = isHighlight(w.text, highlight);
          return (
            <span
              key={i}
              style={{
                fontFamily: BODY,
                fontWeight: 900,
                fontSize: 84,
                lineHeight: 1.1,
                textTransform: "uppercase",
                color: hl ? accent : "white",
                opacity: spoken ? 1 : 0.55,
                WebkitTextStroke: "3px black",
                paintOrder: "stroke",
                textShadow: "0 6px 0 rgba(0,0,0,0.85), 0 0 30px rgba(0,0,0,0.6)",
              }}
            >
              {w.text.replace(/[,.…]$/, "")}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const Watermark: React.FC = () => (
  <div
    style={{
      position: "absolute",
      top: 70,
      right: 54,
      fontFamily: HEAD,
      fontSize: 38,
      letterSpacing: 4,
      color: "white",
      opacity: 0.4,
    }}
  >
    TH EDITS
  </div>
);

export const SeriesTag: React.FC<{ text: string; accent: string }> = ({ text, accent }) => {
  const frame = useCurrentFrame();
  const pulse = 0.6 + Math.abs(Math.sin(frame / 10)) * 0.4;
  return (
    <div style={{ position: "absolute", top: 64, left: 54, display: "flex", alignItems: "center", gap: 14 }}>
      <div style={{ width: 18, height: 18, borderRadius: 9, background: accent, opacity: pulse }} />
      <div style={{ fontFamily: BODY, fontWeight: 900, fontSize: 32, color: "white", letterSpacing: 3 }}>{text}</div>
    </div>
  );
};

export const ProgressBar: React.FC<{ accent: string }> = ({ accent }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <div style={{ position: "absolute", top: 0, left: 0, height: 10, width: `${(frame / durationInFrames) * 100}%`, background: accent }} />
  );
};
