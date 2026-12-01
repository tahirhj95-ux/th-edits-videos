import { CalculateMetadataFunction, Composition } from "remotion";
import { Story } from "./Story";
import type { VideoSpec } from "./types";
import sample from "../videos/2026-12-01-vardy/spec.json";

const FPS = 30;

const calculateMetadata: CalculateMetadataFunction<VideoSpec> = ({ props }) => ({
  durationInFrames: props.scenes.reduce((a, s) => a + Math.round(s.dur * FPS), 0),
});

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Story"
    component={Story}
    fps={FPS}
    width={1080}
    height={1920}
    durationInFrames={300}
    defaultProps={sample as VideoSpec}
    calculateMetadata={calculateMetadata}
  />
);
