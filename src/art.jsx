import React, { useEffect, useId, useState } from "react";
import { frameUrl, probeFrames } from "./stage.js";

/** true once the original 300-frame sequence is found in /public */
export function useFrames() {
  const [has, setHas] = useState(false);
  useEffect(() => { let on = true; probeFrames().then((v) => on && setHas(v)); return () => { on = false; }; }, []);
  return has;
}

const THEMES = {
  coast: { sky: ["#2a2a5c", "#b4566b", "#ffb36a"], sea: ["#e89a6b", "#3a3a6e", "#121a3a"], hz: 330, sun: { x: 300, y: 322, r: 34, c: "#fff0c8" }, glow: "#ffc678", cliff: true, villa: { x: 430, y: 250, w: 270 }, palms: [[410, 290], [720, 282]] },
  signature: { sky: ["#0f1a3d", "#35457f", "#d98a8a"], sea: ["#8a6f9c", "#1a2a58", "#0a1230"], hz: 360, moon: { x: 620, y: 110, r: 22 }, glow: "#ffd18a", villa: { x: 190, y: 235, w: 420 }, pool: true, palms: [[150, 330], [650, 322]], stars: true },
  horizon: { sky: ["#3a2d5e", "#e0806e", "#ffd699"], sea: ["#ffd699", "#9b6a86", "#2a2d5c"], hz: 380, sun: { x: 400, y: 372, r: 64, c: "#fff6dc" }, glow: "#ffcf8a", villa: { x: 90, y: 318, w: 380, low: true }, palms: [[520, 336]] },
  pavilion: { sky: ["#07131f", "#173a4c", "#3f7f86"], sea: ["#3f7f86", "#12303f", "#061018"], hz: 350, moon: { x: 160, y: 120, r: 26 }, glow: "#ffe0a0", villa: { x: 300, y: 250, w: 260, glass: true }, pool: true, palms: [[250, 300], [610, 290], [680, 300]], stars: true }
};

/** Illustrated villa scene (used until real photography is supplied) */
export function VillaArt({ variant = "coast", className = "" }) {
  const T = THEMES[variant] || THEMES.coast;
  const id = useId().replace(/:/g, "");
  const v = T.villa;
  const bays = Math.max(4, Math.round(v.w / 38));
  return (
    <svg className={`villa-art ${className}`} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">{T.sky.map((c, i) => <stop key={i} offset={i / (T.sky.length - 1)} stopColor={c} />)}</linearGradient>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">{T.sea.map((c, i) => <stop key={i} offset={i / (T.sea.length - 1)} stopColor={c} />)}</linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={T.glow} stopOpacity=".95" /><stop offset="1" stopColor="#7a3f2c" stopOpacity=".95" /></linearGradient>
        <radialGradient id={`${id}h`}><stop offset="0" stopColor={T.glow} stopOpacity=".55" /><stop offset="1" stopColor={T.glow} stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a2a33" /><stop offset="1" stopColor="#100c13" /></linearGradient>
      </defs>
      <rect width="800" height={T.hz + 2} fill={`url(#${id}s)`} />
      {T.stars && Array.from({ length: 46 }, (_, i) => <circle key={i} cx={(i * 211) % 800} cy={(i * 97) % (T.hz - 60)} r={(i % 3) * 0.4 + 0.5} fill="#fff" opacity={0.25 + (i % 4) * 0.15} />)}
      {T.sun && <><circle cx={T.sun.x} cy={T.hz} r={T.sun.r * 7} fill={`url(#${id}h)`} /><circle cx={T.sun.x} cy={T.sun.y} r={T.sun.r} fill={T.sun.c} /></>}
      {T.moon && <><circle cx={T.moon.x} cy={T.moon.y} r={T.moon.r * 4} fill={`url(#${id}h)`} opacity=".5" /><circle cx={T.moon.x} cy={T.moon.y} r={T.moon.r} fill="#fff6e0" /></>}
      <path d={`M0 ${T.hz} L120 ${T.hz - 26} L300 ${T.hz - 44} L520 ${T.hz - 18} L800 ${T.hz - 52} L800 ${T.hz} Z`} fill="#000" opacity=".28" />
      <rect y={T.hz} width="800" height={600 - T.hz} fill={`url(#${id}w)`} />
      {T.sun && Array.from({ length: 16 }, (_, i) => <rect key={i} x={T.sun.x - 14 - i * 6 + ((i * 37) % 9)} y={T.hz + 4 + i * 9} width={28 + i * 12} height={2} fill="#ffe2a8" opacity={0.7 - i * 0.04} />)}
      {T.cliff && <path d={`M330 600 L390 470 L430 ${v.y + v.w * 0 + 142} L470 ${T.hz - 36} L800 ${T.hz - 40} L800 600 Z`} fill={`url(#${id}c)`} />}
      {/* villa */}
      <g>
        {v.low ? (
          <>
            <rect x={v.x} y={v.y + 30} width={v.w} height="34" fill="#efe3d0" />
            <rect x={v.x - 14} y={v.y + 22} width={v.w + 28} height="8" fill="#f8efe2" />
            {Array.from({ length: bays }, (_, i) => <rect key={i} x={v.x + 8 + i * ((v.w - 16) / bays)} y={v.y + 36} width={(v.w - 16) / bays - 4} height="26" fill={`url(#${id}g)`} />)}
            <rect x={v.x + v.w * 0.55} y={v.y} width={v.w * 0.4} height="22" fill="#e6d8c3" /><rect x={v.x + v.w * 0.55 - 10} y={v.y - 6} width={v.w * 0.4 + 20} height="7" fill="#f8efe2" />
            <rect x={v.x + v.w * 0.58} y={v.y + 5} width={v.w * 0.34} height="13" fill={`url(#${id}g)`} />
          </>
        ) : (
          <>
            <rect x={v.x} y={v.y + 80} width={v.w} height={v.glass ? 70 : 62} fill={v.glass ? "#1a1418" : "#efe3d0"} />
            {Array.from({ length: bays }, (_, i) => <rect key={i} x={v.x + 8 + i * ((v.w - 16) / bays)} y={v.y + 88} width={(v.w - 16) / bays - 3} height={v.glass ? 56 : 46} fill={`url(#${id}g)`} />)}
            <rect x={v.x - 14} y={v.y + 70} width={v.w + 28} height="10" fill="#f8efe2" />
            <rect x={v.x + v.w * 0.22} y={v.y + 16} width={v.w * 0.62} height="54" fill="#e6d8c3" />
            <rect x={v.x + v.w * 0.22 + 10} y={v.y + 28} width={v.w * 0.62 - 20} height="32" fill={`url(#${id}g)`} />
            <rect x={v.x + v.w * 0.22 - 14} y={v.y + 8} width={v.w * 0.62 + 28} height="9" fill="#f8efe2" />
          </>
        )}
        {T.pool && <><rect x={v.x - 30} y={v.y + (v.glass ? 150 : 142)} width={v.w + 60} height="9" fill="#f1e5d2" /><rect x={v.x - 10} y={v.y + (v.glass ? 159 : 151)} width={v.w + 20} height="18" fill="#52b6c4" opacity=".85" /><rect x={v.x + 10} y={v.y + (v.glass ? 163 : 155)} width={v.w - 20} height="4" fill={T.glow} opacity=".55" /></>}
      </g>
      {T.palms.map(([x, y], i) => (
        <g key={i} stroke="#130f1a" fill="#130f1a" strokeLinecap="round">
          <path d={`M${x} ${y + 64} Q${x + 4 * (i % 2 ? -1 : 1)} ${y + 30} ${x + 10 * (i % 2 ? -1 : 1)} ${y}`} fill="none" strokeWidth="3" />
          {[-150, -115, -80, -45, -10, 25].map((a, j) => { const r = (a * Math.PI) / 180, cx = x + 10 * (i % 2 ? -1 : 1); return <path key={j} d={`M${cx} ${y} Q${cx + Math.cos(r) * 26} ${y + Math.sin(r) * 26 - 8} ${cx + Math.cos(r) * 48} ${y + Math.sin(r) * 48 + 12}`} fill="none" strokeWidth="2.4" />; })}
        </g>
      ))}
    </svg>
  );
}

/** Photo from the frame sequence when it exists, illustration otherwise */
export function Visual({ variant, frame, alt = "", className = "" }) {
  const has = useFrames();
  if (has && frame) return <img className={`visual-photo ${className}`} src={frameUrl(frame - 1)} alt={alt} loading="lazy" />;
  return <VillaArt variant={variant} className={className} />;
}
