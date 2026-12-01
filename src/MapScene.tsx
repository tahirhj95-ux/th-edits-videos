import React, { useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { geoGraticule10, geoInterpolate, geoMercator, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { FeatureCollection } from "geojson";
import type { Topology } from "topojson-specification";
import world from "world-atlas/countries-50m.json";
import { BODY, HEAD } from "./fonts";

export type Stop = { name: string; lat: number; lon: number; note?: string };

const W = 1080;
const H = 1920;
const countries = feature(
  world as unknown as Topology,
  (world as unknown as Topology).objects.countries,
) as unknown as FeatureCollection;
const graticule = geoGraticule10();

/**
 * Animated map: flies in from far away, then draws a route (ground) or a
 * great-circle flight (with a plane) between stops; each stop pulses and gets
 * a label as the line reaches it.
 */
export const MapScene: React.FC<{
  stops: Stop[];
  mode?: "route" | "flight";
  accent: string;
  title?: string;
  /** ISO numeric country ids to tint, e.g. "826" = United Kingdom */
  highlight?: string[];
}> = ({ stops, mode = "route", accent, title, highlight = [] }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  // camera: fit all stops into the upper 60% of the frame
  const base = useMemo(() => {
    const pts: FeatureCollection = {
      type: "FeatureCollection",
      features: [
        ...stops.map((s) => [s.lon, s.lat]),
        // keep a minimum span (~2.4° around the centre) so close places still read as a map
        ...(() => {
          const lon = stops.reduce((a, s) => a + s.lon, 0) / stops.length;
          const lat = stops.reduce((a, s) => a + s.lat, 0) / stops.length;
          return [
            [lon - 1.6, lat - 1.2],
            [lon + 1.6, lat + 1.2],
          ];
        })(),
      ].map((c) => ({
        type: "Feature" as const,
        properties: {},
        geometry: { type: "Point" as const, coordinates: c },
      })),
    };
    const p = geoMercator().fitExtent(
      [
        [170, 330],
        [W - 170, 1250],
      ],
      pts,
    );
    // single-stop or very tight routes: cap the zoom
    const scale = Math.min(p.scale(), 9000);
    return { scale, translate: p.translate(), center: p.invert!([W / 2, 790])! };
  }, [stops]);

  // fly-in: start zoomed far out, ease into the fitted view
  const flyEnd = Math.min(30, durationInFrames * 0.3);
  const zoomT = interpolate(frame, [0, flyEnd], [0, 1], {
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const scale = interpolate(zoomT, [0, 1], [base.scale * 0.18, base.scale]) * interpolate(frame, [flyEnd, durationInFrames], [1, 1.07], { extrapolateLeft: "clamp" });
  const projection = geoMercator()
    .scale(scale)
    .center(base.center)
    .translate([W / 2, 790]);
  const path = geoPath(projection);

  // route drawing progress across all segments
  const drawStart = flyEnd - 4;
  const drawEnd = durationInFrames - 18;
  const prog = interpolate(frame, [drawStart, drawEnd], [0, stops.length - 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.quad),
  });

  // polyline of the route so far (great-circle for flights)
  const routePts: [number, number][] = [];
  let head: [number, number] | null = null;
  let headAngle = 0;
  for (let i = 0; i < stops.length - 1; i++) {
    const segP = Math.max(0, Math.min(1, prog - i));
    if (segP <= 0) break;
    const a: [number, number] = [stops[i].lon, stops[i].lat];
    const b: [number, number] = [stops[i + 1].lon, stops[i + 1].lat];
    const interp = geoInterpolate(a, b);
    const n = 40;
    for (let k = 0; k <= Math.round(n * segP); k++) {
      const xy = projection(interp(k / n))!;
      if (mode === "flight") {
        // lift the arc so it reads as a flight path
        const lift = Math.sin(Math.PI * (k / n)) * 90;
        routePts.push([xy[0], xy[1] - lift]);
      } else routePts.push(xy as [number, number]);
    }
    head = routePts[routePts.length - 1];
    const prev = routePts[Math.max(0, routePts.length - 3)];
    headAngle = (Math.atan2(head[1] - prev[1], head[0] - prev[0]) * 180) / Math.PI;
  }
  const d = routePts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("");

  const titleIn = interpolate(frame, [0, 10], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ background: "#05070d" }}>
      <svg width={W} height={H} style={{ position: "absolute" }}>
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="8" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="sea" cx="50%" cy="40%" r="70%">
            <stop offset="0%" stopColor="#10213f" />
            <stop offset="100%" stopColor="#04060c" />
          </radialGradient>
        </defs>
        <rect width={W} height={H} fill="url(#sea)" />
        <path d={path(graticule) ?? ""} fill="none" stroke="rgba(120,160,255,0.08)" strokeWidth={1.5} />
        {countries.features.map((f, i) => {
          const hl = highlight.includes(String(f.id));
          return (
            <path
              key={i}
              d={path(f) ?? ""}
              fill={hl ? `${accent}33` : "#1a2438"}
              stroke={hl ? accent : "#3a4a6b"}
              strokeWidth={hl ? 3 : 1.2}
            />
          );
        })}
        {d ? (
          <>
            <path d={d} fill="none" stroke={accent} strokeWidth={16} opacity={0.25} filter="url(#glow)" strokeLinecap="round" />
            <path
              d={d}
              fill="none"
              stroke={accent}
              strokeWidth={7}
              strokeLinecap="round"
              strokeDasharray={mode === "flight" ? "18 14" : undefined}
              strokeDashoffset={mode === "flight" ? -frame * 2 : undefined}
            />
          </>
        ) : null}
        {stops.map((s, i) => {
          const xy = projection([s.lon, s.lat])!;
          const reached = prog >= i - 0.02 && frame >= drawStart;
          const since = reached ? frame - (drawStart + (i / Math.max(1, stops.length - 1)) * (drawEnd - drawStart)) : -1;
          const ring = since >= 0 ? (since % 30) / 30 : 0;
          return (
            <g key={i} opacity={frame >= flyEnd * 0.6 ? 1 : 0}>
              {reached ? (
                <circle cx={xy[0]} cy={xy[1]} r={18 + ring * 50} fill="none" stroke={accent} strokeWidth={4} opacity={1 - ring} />
              ) : null}
              <circle cx={xy[0]} cy={xy[1]} r={reached ? 16 : 10} fill={reached ? accent : "#8090b0"} stroke="white" strokeWidth={4} />
            </g>
          );
        })}
        {head && mode === "flight" ? (
          <text
            x={head[0]}
            y={head[1]}
            fontSize={64}
            textAnchor="middle"
            dominantBaseline="central"
            fill="white"
            transform={`rotate(${headAngle + 45} ${head[0]} ${head[1]})`}
            filter="url(#glow)"
          >
            ✈
          </text>
        ) : null}
        {head && mode === "route" ? <circle cx={head[0]} cy={head[1]} r={14} fill="white" filter="url(#glow)" /> : null}
      </svg>
      {/* labels as HTML so they use the brand fonts */}
      {stops.map((s, i) => {
        const xy = projection([s.lon, s.lat])!;
        const reachAt = drawStart + (i / Math.max(1, stops.length - 1)) * (drawEnd - drawStart);
        const k = interpolate(frame, [reachAt - 2, reachAt + 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.back(2)) });
        // alternate sides so neighbouring towns never overlap
        const right = i % 2 === 0;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: right ? xy[0] + 34 : undefined,
              right: right ? undefined : W - xy[0] + 34,
              top: xy[1] - 46 + (i % 2 ? 70 : -40),
              transform: `scale(${k})`,
              transformOrigin: right ? "left center" : "right center",
              background: "rgba(0,0,0,0.7)",
              borderLeft: right ? `8px solid ${accent}` : undefined,
              borderRight: right ? undefined : `8px solid ${accent}`,
              padding: "6px 18px",
              textAlign: right ? "left" : "right",
            }}
          >
            <div style={{ fontFamily: HEAD, fontSize: 54, color: "white", lineHeight: 1.05 }}>{s.name}</div>
            {s.note ? <div style={{ fontFamily: BODY, fontWeight: 900, fontSize: 30, color: accent }}>{s.note}</div> : null}
          </div>
        );
      })}
      {title ? (
        <div
          style={{
            position: "absolute",
            top: 170,
            width: "100%",
            textAlign: "center",
            fontFamily: HEAD,
            fontSize: 96,
            color: "white",
            opacity: titleIn,
            transform: `translateY(${(1 - titleIn) * -30}px)`,
            textShadow: "0 8px 0 rgba(0,0,0,0.6)",
          }}
        >
          {title}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
