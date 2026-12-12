"use client";

import { useState } from "react";
import { compact } from "@/lib/format";

export function ActivityChart({
  labels,
  politics,
  movies,
  height = 250,
}: {
  labels: string[];
  politics: number[];
  movies: number[];
  height?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  if (labels.length === 0) {
    return <p className="py-16 text-center text-sm text-slate-400">No vote activity in this range yet.</p>;
  }

  const width = 520;
  const plot = { left: 46, right: 504, top: 18, bottom: 196 };
  const peak = Math.max(1, ...politics, ...movies);
  const max = niceMax(peak);

  const xAt = (index: number) => {
    if (labels.length === 1) return (plot.left + plot.right) / 2;
    return plot.left + (index * (plot.right - plot.left)) / (labels.length - 1);
  };
  const yAt = (value: number) => plot.bottom - (value / max) * (plot.bottom - plot.top);
  const politicsPoints = politics.map((value, index) => ({ x: xAt(index), y: yAt(value) }));
  const moviesPoints = movies.map((value, index) => ({ x: xAt(index), y: yAt(value) }));
  const politicsPath = smoothPath(politicsPoints);
  const moviesPath = smoothPath(moviesPoints);
  const area = politicsPoints.length
    ? `${politicsPath} L ${politicsPoints[politicsPoints.length - 1].x} ${plot.bottom} L ${politicsPoints[0].x} ${plot.bottom} Z`
    : "";
  const ticks = [max, Math.round((max * 2) / 3), Math.round(max / 3), 0];

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${width} 230`}
        className="w-full"
        style={{ height }}
        role="img"
        aria-label="Poll activity for politics and movies"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const x = ((event.clientX - rect.left) / rect.width) * width;
          let nearest = 0;
          let best = Number.POSITIVE_INFINITY;
          labels.forEach((_, index) => {
            const distance = Math.abs(xAt(index) - x);
            if (distance < best) {
              best = distance;
              nearest = index;
            }
          });
          setHover(nearest);
        }}
      >
        <defs>
          <linearGradient id="politicsFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={plot.left} x2={plot.right} y1={yAt(tick)} y2={yAt(tick)} stroke="#e7edf7" strokeWidth="1" />
            <text x={0} y={yAt(tick) + 4} fill="#94a3b8" fontSize="11">
              {compact(tick)}
            </text>
          </g>
        ))}
        <path d={area} fill="url(#politicsFill)" />
        <path d={moviesPath} fill="none" stroke="#8b5cf6" strokeWidth="3" strokeLinecap="round" />
        <path d={politicsPath} fill="none" stroke="#3b82f6" strokeWidth="3" strokeLinecap="round" />
        {moviesPoints.map((point, index) => (
          <circle key={`m-${labels[index]}`} cx={point.x} cy={point.y} r={hover === index ? 5 : 3.5} fill="white" stroke="#8b5cf6" strokeWidth="2.4" />
        ))}
        {politicsPoints.map((point, index) => (
          <circle key={`p-${labels[index]}`} cx={point.x} cy={point.y} r={hover === index ? 6 : 4} fill="white" stroke="#3b82f6" strokeWidth="2.6" />
        ))}
        {hover !== null && <line x1={xAt(hover)} x2={xAt(hover)} y1={plot.top} y2={plot.bottom} stroke="#cbd5e1" strokeDasharray="3 4" />}
        {labels.map((label, index) => (
          <text key={`${label}-${index}`} x={xAt(index)} y="220" textAnchor="middle" fill="#94a3b8" fontSize="12">
            {label}
          </text>
        ))}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute top-2 z-10 -translate-x-1/2 rounded-2xl bg-slate-900 px-3 py-2 text-xs text-white shadow-xl"
          style={{ left: `${(xAt(hover) / width) * 100}%` }}
        >
          <p className="font-semibold">{labels[hover]}</p>
          <p className="mt-1 text-blue-200">Politics · {compact(politics[hover] ?? 0)}</p>
          <p className="text-violet-200">Movies · {compact(movies[hover] ?? 0)}</p>
        </div>
      )}
    </div>
  );
}

function niceMax(peak: number) {
  if (peak <= 4) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(peak));
  return Math.ceil(peak / magnitude) * magnitude;
}

function smoothPath(points: { x: number; y: number }[]) {
  if (points.length === 0) return "";
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[index === 0 ? index : index - 1];
    const current = points[index];
    const next = points[index + 1];
    const after = points[index + 2] ?? next;
    const control1x = current.x + (next.x - previous.x) / 6;
    const control1y = current.y + (next.y - previous.y) / 6;
    const control2x = next.x - (after.x - current.x) / 6;
    const control2y = next.y - (after.y - current.y) / 6;
    path += ` C ${control1x} ${control1y}, ${control2x} ${control2y}, ${next.x} ${next.y}`;
  }
  return path;
}
