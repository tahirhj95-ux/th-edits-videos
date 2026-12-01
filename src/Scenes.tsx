import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { BODY, HEAD } from "./fonts";
import { Camera } from "./Fx";
import type { Scene } from "./types";
import { MapScene } from "./MapScene";

const Stage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", paddingBottom: 520, paddingTop: 160 }}>
    {children}
  </AbsoluteFill>
);

const useIn = (delay = 0, damping = 12, stiffness = 200) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping, stiffness } });
};

const headStyle = (size: number, color = "white"): React.CSSProperties => ({
  fontFamily: HEAD,
  fontSize: size,
  color,
  lineHeight: 0.95,
  textTransform: "uppercase",
  textAlign: "center",
  textShadow: "0 10px 0 rgba(0,0,0,0.6), 0 0 50px rgba(0,0,0,0.5)",
});

const Stamp: React.FC<{ small?: string; big: string; accent: string }> = ({ small, big, accent }) => {
  const s = useIn(4, 9, 320);
  const scale = interpolate(s, [0, 1], [3.2, 1]);
  const o = interpolate(s, [0, 0.2], [0, 1], { extrapolateRight: "clamp" });
  const sm = useIn(0);
  return (
    <Camera impactAt={8} strength={1.6}>
      <Stage>
        {small ? (
          <div style={{ ...headStyle(70), opacity: sm, marginBottom: 40, transform: `translateY(${(1 - sm) * -40}px)` }}>{small}</div>
        ) : null}
        <div
          style={{
            ...headStyle(big.length > 9 ? 150 : big.length > 6 ? 180 : 230, accent),
            border: `14px solid ${accent}`,
            whiteSpace: "nowrap",
            padding: "20px 50px 10px",
            transform: `scale(${scale}) rotate(-7deg)`,
            opacity: o,
            borderRadius: 18,
          }}
        >
          {big}
        </div>
      </Stage>
    </Camera>
  );
};

const BigText: React.FC<{ lines: string[]; accentLine?: number; accent: string }> = ({ lines, accentLine, accent }) => (
  <Camera>
    <Stage>
      {lines.map((l, i) => {
        // eslint-disable-next-line react-hooks/rules-of-hooks
        const s = useIn(i * 7);
        return (
          <div
            key={i}
            style={{
              ...headStyle(lines.length > 2 ? 120 : 150, i === accentLine ? accent : "white"),
              transform: `translateX(${(1 - s) * (i % 2 ? 300 : -300)}px)`,
              opacity: s,
              marginBottom: 14,
              maxWidth: 980,
            }}
          >
            {l}
          </div>
        );
      })}
    </Stage>
  </Camera>
);

const fmt = (n: number) => Math.round(n).toLocaleString("en-GB");

const Counter: React.FC<{ from: number; to: number; prefix?: string; suffix?: string; label?: string; accent: string }> = ({
  from,
  to,
  prefix = "",
  suffix = "",
  label,
  accent,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const end = Math.min(durationInFrames - 8, 40);
  const v = interpolate(frame, [4, end], [from, to], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const done = frame >= end;
  const l = useIn(end - 4);
  const text = `${prefix}${fmt(v)}${suffix}`;
  const size = text.length > 9 ? 150 : text.length > 6 ? 200 : 260;
  return (
    <Camera impactAt={end} strength={1.2}>
      <Stage>
        <div style={{ ...headStyle(size, done ? accent : "white"), transform: `scale(${done ? 1.06 : 1})` }}>{text}</div>
        {label ? (
          <div style={{ ...headStyle(80), opacity: l, transform: `translateY(${(1 - l) * 50}px)`, marginTop: 20 }}>{label}</div>
        ) : null}
      </Stage>
    </Camera>
  );
};

const Tally: React.FC<{ count: number; label?: string; accent: string }> = ({ count, label, accent }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const per = Math.max(3, Math.floor((durationInFrames - 20) / count));
  const shown = Math.min(count, Math.floor(frame / per) + 1);
  const lastImpact = (shown - 1) * per;
  return (
    <Camera impactAt={lastImpact} strength={0.5}>
      <Stage>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 18, maxWidth: 900 }}>
          {new Array(count).fill(0).map((_, i) => {
            const on = i < shown;
            const pop = on ? Math.min(1, (frame - i * per) / 5) : 0;
            return (
              <div
                key={i}
                style={{
                  width: 120,
                  height: 120,
                  borderRadius: 60,
                  background: on ? accent : "rgba(255,255,255,0.08)",
                  border: "6px solid rgba(255,255,255,0.25)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  transform: `scale(${on ? 0.7 + pop * 0.3 : 0.85})`,
                  ...headStyle(64, on ? "black" : "rgba(255,255,255,0.3)"),
                  textShadow: "none",
                }}
              >
                {i + 1}
              </div>
            );
          })}
        </div>
        {label ? <div style={{ ...headStyle(110, accent), marginTop: 50 }}>{label}</div> : null}
      </Stage>
    </Camera>
  );
};

const Route: React.FC<{ stops: string[]; accent: string }> = ({ stops, accent }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const p = interpolate(frame, [5, durationInFrames - 10], [0, stops.length - 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const gap = 900 / Math.max(1, stops.length - 1);
  return (
    <Camera>
      <Stage>
        <div style={{ position: "relative", width: 900, height: 960, transform: "translateX(40px)" }}>
          <div style={{ position: "absolute", left: 40, top: 30, width: 12, height: 900, background: "rgba(255,255,255,0.15)", borderRadius: 6 }} />
          <div style={{ position: "absolute", left: 40, top: 30, width: 12, height: p * gap, background: accent, borderRadius: 6, boxShadow: `0 0 30px ${accent}` }} />
          {stops.map((s, i) => {
            const on = p >= i - 0.05;
            return (
              <div key={i} style={{ position: "absolute", top: i * gap, left: 0, display: "flex", alignItems: "center", gap: 40 }}>
                <div style={{ width: 92, height: 92, borderRadius: 46, background: on ? accent : "#222", border: "8px solid white", transform: `scale(${on ? 1 : 0.7})` }} />
                <div style={{ ...headStyle(s.length > 10 ? 84 : 100, on ? "white" : "rgba(255,255,255,0.25)"), whiteSpace: "nowrap", textAlign: "left" }}>{s}</div>
              </div>
            );
          })}
        </div>
      </Stage>
    </Camera>
  );
};

const Clock: React.FC<{ label: string; endHour: number; accent: string }> = ({ label, endHour, accent }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const turns = interpolate(frame, [0, durationInFrames - 10], [endHour - 2, endHour], { extrapolateRight: "clamp" });
  const hourDeg = (turns % 12) * 30;
  const minDeg = (turns % 1) * 360;
  return (
    <Camera impactAt={durationInFrames - 10}>
      <Stage>
        <div style={{ position: "relative", width: 560, height: 560, borderRadius: 280, border: `18px solid ${accent}`, background: "rgba(0,0,0,0.5)" }}>
          {new Array(12).fill(0).map((_, i) => (
            <div key={i} style={{ position: "absolute", left: 266, top: 20, width: 10, height: 40, background: "white", transformOrigin: "5px 250px", transform: `rotate(${i * 30}deg)` }} />
          ))}
          <div style={{ position: "absolute", left: 266, top: 130, width: 12, height: 150, background: "white", borderRadius: 6, transformOrigin: "6px 150px", transform: `rotate(${hourDeg}deg)` }} />
          <div style={{ position: "absolute", left: 269, top: 60, width: 6, height: 220, background: accent, borderRadius: 3, transformOrigin: "3px 220px", transform: `rotate(${minDeg}deg)` }} />
        </div>
        <div style={{ ...headStyle(120, accent), marginTop: 40 }}>{label}</div>
      </Stage>
    </Camera>
  );
};

const Strike: React.FC<{ oldText: string; newText: string; label?: string; accent: string }> = ({ oldText, newText, label, accent }) => {
  const frame = useCurrentFrame();
  const line = interpolate(frame, [10, 20], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const n = useIn(22, 9, 300);
  return (
    <Camera impactAt={24} strength={1.3}>
      <Stage>
        <div style={{ position: "relative" }}>
          <div style={{ ...headStyle(180, "rgba(255,255,255,0.5)") }}>{oldText}</div>
          <div style={{ position: "absolute", left: 0, top: "48%", height: 22, width: `${line}%`, background: "#e11d2e", transform: "rotate(-6deg)" }} />
        </div>
        <div style={{ ...headStyle(260, accent), transform: `scale(${interpolate(n, [0, 1], [2.5, 1])})`, opacity: n }}>{newText}</div>
        {label ? <div style={{ ...headStyle(80), opacity: n }}>{label}</div> : null}
      </Stage>
    </Camera>
  );
};

const Silence: React.FC<{ text?: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "black", justifyContent: "center", alignItems: "center", paddingBottom: 300 }}>
      {text ? <div style={{ ...headStyle(90, "rgba(255,255,255,0.8)"), opacity: interpolate(frame, [0, 12], [0, 1]) }}>{text}</div> : null}
    </AbsoluteFill>
  );
};

const Cta: React.FC<{ question: string; accent: string }> = ({ question, accent }) => {
  const frame = useCurrentFrame();
  const s = useIn(0);
  const bob = Math.sin(frame / 6) * 18;
  return (
    <Camera>
      <Stage>
        <div style={{ ...headStyle(120), transform: `scale(${s})`, maxWidth: 950 }}>{question}</div>
        <div style={{ ...headStyle(200, accent), marginTop: 50, transform: `translateY(${bob}px)` }}>↓</div>
        <div style={{ fontFamily: BODY, fontWeight: 900, fontSize: 52, color: "white", marginTop: 10, letterSpacing: 3 }}>COMMENT BELOW</div>
      </Stage>
    </Camera>
  );
};

const Breaking: React.FC<{ headline: string; sub?: string; accent: string }> = ({ headline, sub, accent }) => {
  const frame = useCurrentFrame();
  const bar = useIn(0, 14, 220);
  const h = useIn(6, 10, 260);
  const blink = Math.floor(frame / 8) % 2 === 0;
  return (
    <Camera impactAt={8} strength={1.4}>
      <Stage>
        <div
          style={{
            background: accent,
            padding: "12px 40px",
            transform: `scaleX(${bar}) skewX(-8deg)`,
            fontFamily: BODY,
            fontWeight: 900,
            fontSize: 70,
            color: "white",
            letterSpacing: 6,
            marginBottom: 40,
          }}
        >
          {blink ? "● " : "  "}BREAKING
        </div>
        <div style={{ ...headStyle(150), transform: `scale(${interpolate(h, [0, 1], [1.8, 1])})`, opacity: h, maxWidth: 980 }}>{headline}</div>
        {sub ? <div style={{ ...headStyle(70, accent), marginTop: 30, opacity: h }}>{sub}</div> : null}
      </Stage>
    </Camera>
  );
};

const Versus: React.FC<{ left: string; right: string; leftSub?: string; rightSub?: string; accent: string }> = ({
  left,
  right,
  leftSub,
  rightSub,
  accent,
}) => {
  const l = useIn(0);
  const r = useIn(6);
  const v = useIn(14, 8, 320);
  return (
    <Camera impactAt={16} strength={1.3}>
      <Stage>
        <div style={{ transform: `translateX(${(1 - l) * -700}px)`, textAlign: "center" }}>
          <div style={headStyle(140)}>{left}</div>
          {leftSub ? <div style={headStyle(60, accent)}>{leftSub}</div> : null}
        </div>
        <div style={{ ...headStyle(200, accent), transform: `scale(${interpolate(v, [0, 1], [3, 1])})`, opacity: v, margin: "30px 0" }}>VS</div>
        <div style={{ transform: `translateX(${(1 - r) * 700}px)`, textAlign: "center" }}>
          <div style={headStyle(140)}>{right}</div>
          {rightSub ? <div style={headStyle(60, accent)}>{rightSub}</div> : null}
        </div>
      </Stage>
    </Camera>
  );
};

const StatGrid: React.FC<{ stats: { value: string; label: string }[]; accent: string }> = ({ stats, accent }) => (
  <Camera>
    <Stage>
      <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
        {stats.map((s, i) => {
          // eslint-disable-next-line react-hooks/rules-of-hooks
          const k = useIn(i * 8);
          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 36,
                background: "rgba(0,0,0,0.45)",
                borderLeft: `14px solid ${accent}`,
                padding: "18px 40px",
                transform: `translateX(${(1 - k) * 900}px)`,
                width: 860,
              }}
            >
              <div style={{ ...headStyle(130, accent), minWidth: 260, textAlign: "left" }}>{s.value}</div>
              <div style={{ ...headStyle(62), textAlign: "left" }}>{s.label}</div>
            </div>
          );
        })}
      </div>
    </Stage>
  </Camera>
);

/** Rapid-fire hook: equal slices, each slams in with scale punch, flash and shake */
const FlashForward: React.FC<{ flashes: { text: string; sub?: string; color?: "accent" | "white" | "red" }[]; accent: string }> = ({
  flashes,
  accent,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const per = Math.floor(durationInFrames / flashes.length);
  const idx = Math.min(flashes.length - 1, Math.floor(frame / per));
  const local = frame - idx * per;
  const f = flashes[idx];
  const color = f.color === "red" ? "#ff2a3d" : f.color === "white" ? "white" : accent;
  const punch = interpolate(local, [0, 6], [1.45, 1.0], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  // no flash on the very first frame: frame 0 must be readable for the thumbnail/hook
  const flash = idx === 0 ? 0 : interpolate(local, [0, 3], [1, 0], { extrapolateRight: "clamp" });
  const shake = local < 8 ? (8 - local) * 3 : 0;
  const dx = Math.sin(frame * 12.9) * shake;
  const dy = Math.cos(frame * 7.3) * shake;
  const size = f.text.length > 12 ? 140 : f.text.length > 7 ? 165 : 230;
  return (
    <AbsoluteFill style={{ background: idx % 2 ? "#0a0a0a" : "#14060a" }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%, ${color}44 0%, transparent 60%)` }} />
      <AbsoluteFill style={{ transform: `translate(${dx}px, ${dy}px) scale(${punch})` }}>
        <Stage>
          <div style={{ ...headStyle(size, color), maxWidth: 1000 }}>{f.text}</div>
          {f.sub ? <div style={{ ...headStyle(80), marginTop: 24 }}>{f.sub}</div> : null}
        </Stage>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "white", opacity: flash * 0.9 }} />
    </AbsoluteFill>
  );
};

export const SceneView: React.FC<{ scene: Scene; accent: string }> = ({ scene, accent }) => {
  switch (scene.kind) {
    case "stamp":
      return <Stamp {...scene} accent={accent} />;
    case "bigText":
      return <BigText {...scene} accent={accent} />;
    case "counter":
      return <Counter {...scene} accent={accent} />;
    case "tally":
      return <Tally {...scene} accent={accent} />;
    case "route":
      return <Route {...scene} accent={accent} />;
    case "clock":
      return <Clock {...scene} accent={accent} />;
    case "strike":
      return <Strike {...scene} accent={accent} />;
    case "silence":
      return <Silence {...scene} />;
    case "cta":
      return <Cta {...scene} accent={accent} />;
    case "breaking":
      return <Breaking {...scene} accent={accent} />;
    case "versus":
      return <Versus {...scene} accent={accent} />;
    case "statGrid":
      return <StatGrid {...scene} accent={accent} />;
    case "map":
      return <MapScene {...scene} accent={accent} />;
    case "flashForward":
      return <FlashForward flashes={scene.flashes} accent={accent} />;
  }
};
