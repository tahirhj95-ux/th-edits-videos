import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { Background, Captions, Flash, Grain, ProgressBar, SeriesTag, Watermark } from "./Fx";
import { SceneView } from "./Scenes";
import type { VideoSpec, Word } from "./types";

/** Captions from spec.words, or evenly spread over each scene's narration */
export const buildWords = (spec: VideoSpec): Word[] => {
  if (spec.words?.length) return spec.words;
  const out: Word[] = [];
  let t = 0;
  for (const s of spec.scenes) {
    const ws = (s.vo ?? "").split(/\s+/).filter(Boolean);
    const usable = s.dur * 0.92;
    const weights = ws.map((w) => 1 + w.length / 6);
    const total = weights.reduce((a, b) => a + b, 0) || 1;
    let c = t === 0 ? 0 : t + 0.05; // first word on frame 0 for the hook
    ws.forEach((w, i) => {
      const d = (weights[i] / total) * usable;
      out.push({ text: w, start: c, end: c + d });
      c += d;
    });
    t += s.dur;
  }
  return out;
};

export const Story: React.FC<VideoSpec> = (spec) => {
  const { fps } = useVideoConfig();
  const words = buildWords(spec);
  let from = 0;
  return (
    <AbsoluteFill style={{ background: "black" }}>
      {spec.scenes.map((s, i) => {
        const len = Math.round(s.dur * fps);
        const start = from;
        from += len;
        return (
          <Sequence key={i} from={start} durationInFrames={len} name={`${i + 1} ${s.kind}`}>
            {!["silence", "map", "flashForward"].includes(s.kind) ? <Background mood={s.mood} image={s.image} /> : null}
            <SceneView scene={s} accent={spec.accent} />
            {i > 0 && s.kind !== "silence" ? <Flash /> : null}
            {s.kind === "flashForward"
              ? s.flashes.slice(1).map((_, k) => (
                  <Sequence key={k} from={Math.floor(len / s.flashes.length) * (k + 1)}>
                    <Audio src={staticFile("sfx/hit.wav")} volume={0.7} />
                  </Sequence>
                ))
              : null}
            {s.sfx !== "none" ? (
              <Audio src={staticFile(`sfx/${s.sfx ?? (i === 0 ? "boom" : "whoosh")}.wav`)} volume={0.55} />
            ) : null}
          </Sequence>
        );
      })}
      <Grain />
      <Captions words={words} highlight={spec.highlight ?? []} accent={spec.accent} />
      <SeriesTag text={spec.series} accent={spec.accent} />
      <Watermark />
      <ProgressBar accent={spec.accent} />
      {spec.audio ? <Audio src={staticFile(spec.audio)} /> : null}
      {spec.music ? <Audio src={staticFile(spec.music)} volume={0.12} /> : null}
    </AbsoluteFill>
  );
};
