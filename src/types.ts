export type Sfx = "boom" | "whoosh" | "tick" | "riser" | "hit" | "none";

type Base = {
  /** Scene length in seconds */
  dur: number;
  /** Narration text spoken during this scene (drives the captions) */
  vo?: string;
  /** Sound effect on the first frame of the scene (default whoosh) */
  sfx?: Sfx;
  /** Colour mood: default, dark, gold, red */
  mood?: "default" | "dark" | "gold" | "red";
  /** Optional background image in public/ (photo, AI still) */
  image?: string;
};

export type Scene = Base &
  (
    | { kind: "stamp"; small?: string; big: string }
    | { kind: "bigText"; lines: string[]; accentLine?: number }
    | {
        kind: "counter";
        from: number;
        to: number;
        prefix?: string;
        suffix?: string;
        label?: string;
      }
    | { kind: "tally"; count: number; label?: string }
    | { kind: "route"; stops: string[] }
    | { kind: "clock"; label: string; endHour: number }
    | { kind: "strike"; oldText: string; newText: string; label?: string }
    | { kind: "silence"; text?: string }
    | { kind: "cta"; question: string }
    | { kind: "breaking"; headline: string; sub?: string }
    | { kind: "versus"; left: string; right: string; leftSub?: string; rightSub?: string }
    | { kind: "statGrid"; stats: { value: string; label: string }[] }
  );

export type Word = { text: string; start: number; end: number };

export type VideoSpec = {
  id: string;
  /** Series tag shown top-left, e.g. "PLAYER STORY" or "BREAKING" */
  series: string;
  accent: string;
  /** Narration file in public/, optional */
  audio?: string;
  /** Background music file in public/, optional */
  music?: string;
  /** Exact word timings from transcription, optional */
  words?: Word[];
  /** Extra words to highlight in captions */
  highlight?: string[];
  scenes: Scene[];
};
