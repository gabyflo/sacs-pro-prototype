import { useEffect, useMemo, useRef, useState } from "react";
import fotoCallejon from "../../assets/demo/g-callejon.jpg";
import fotoCalle from "../../assets/demo/g-calle-japon.jpg";
import fotoBosque from "../../assets/demo/g-bosque.jpg";
import fotoPradera from "../../assets/demo/g-pradera.jpg";
import { VIDEOS, type Video } from "../noteData";

// Video pieces for the "Video" tab (Figma "6-Video"): a JWPlayer-style player and the search modal.
// The player simulates playback (no real media in the prototype): poster with slow zoom, progress, time, controls.

export const POSTERS: Record<Video["poster"], string> = { callejon: fotoCallejon, calle: fotoCalle, bosque: fotoBosque, pradera: fotoPradera };
export const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function VideoPlayer({ video, className = "" }: { video: Video; className?: string }) {
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [muted, setMuted] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setPlaying(false); setT(0); }, [video.id]);
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setT(v => { if (v + 0.25 >= video.duration) { setPlaying(false); return video.duration; } return v + 0.25; }), 250);
    return () => clearInterval(id);
  }, [playing, video.duration]);

  const seek = (e: React.MouseEvent) => {
    const r = barRef.current!.getBoundingClientRect();
    setT(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * video.duration);
  };
  const pct = (t / video.duration) * 100;

  return (
    <div className={`relative aspect-video bg-black overflow-hidden rounded-[2px] group select-none ${className}`}>
      <img src={POSTERS[video.poster]} alt="" className="absolute inset-0 w-full h-full object-cover transition-transform ease-linear" style={{ transform: `scale(${1 + (t / video.duration) * 0.15})`, transitionDuration: playing ? "250ms" : "0ms" }} />
      <div className={`absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/70 transition-opacity ${playing ? "opacity-0 group-hover:opacity-100" : ""}`} />

      {/* Title bar */}
      <div className={`absolute top-0 inset-x-0 flex items-center gap-3 p-4 transition-opacity ${playing ? "opacity-0 group-hover:opacity-100" : ""}`}>
        <span className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#1f2937] font-['Georgia',serif] font-bold text-[16px] shrink-0">S</span>
        <span className="text-white text-[16px] font-medium leading-tight drop-shadow line-clamp-2">{video.title}</span>
      </div>

      {/* Big play button */}
      {!playing && (
        <button onClick={() => { if (t >= video.duration) setT(0); setPlaying(true); }} title="Reproducir" className="absolute inset-0 m-auto w-[84px] h-[58px] rounded-[14px] bg-[#e62117] hover:bg-[#ff2a1f] flex items-center justify-center shadow-lg transition-transform hover:scale-105">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="white"><path d="M7 4.5v15l13-7.5z" /></svg>
        </button>
      )}
      {playing && <button onClick={() => setPlaying(false)} className="absolute inset-0" aria-label="Pausar" />}

      {/* Controls */}
      <div className={`absolute bottom-0 inset-x-0 px-3 pb-2 pt-6 transition-opacity ${playing ? "opacity-0 group-hover:opacity-100" : ""}`}>
        <div ref={barRef} onClick={seek} className="h-1.5 rounded-full bg-white/30 cursor-pointer mb-2 relative">
          <div className="absolute inset-y-0 left-0 rounded-full bg-[#e62117]" style={{ width: `${pct}%` }} />
          <span className="absolute -top-[3px] w-3 h-3 rounded-full bg-[#e62117] -translate-x-1/2" style={{ left: `${pct}%` }} />
        </div>
        <div className="flex items-center gap-3 text-white text-[12px]">
          <button onClick={() => setPlaying(p => !p)} title={playing ? "Pausar" : "Reproducir"} className="w-6 h-6 flex items-center justify-center">
            {playing
              ? <svg width="16" height="16" viewBox="0 0 24 24" fill="white"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
              : <svg width="16" height="16" viewBox="0 0 24 24" fill="white"><path d="M7 4.5v15l13-7.5z" /></svg>}
          </button>
          <button onClick={() => setMuted(m => !m)} title={muted ? "Activar sonido" : "Silenciar"} className="w-6 h-6 flex items-center justify-center">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 9v6h4l5 4V5L8 9z" fill="white" />{muted ? <path d="M16 9l5 6M21 9l-5 6" stroke="white" strokeWidth="1.8" strokeLinecap="round" /> : <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="white" strokeWidth="1.8" strokeLinecap="round" />}</svg>
          </button>
          <span className="tabular-nums">{fmtTime(t)} / {fmtTime(video.duration)}</span>
          <span className="ml-auto text-white/70 text-[11px]">JW Player · {video.id}</span>
        </div>
      </div>
    </div>
  );
}

export function VideoSearchModal({ open, onClose, onAccept }: { open: boolean; onClose: () => void; onAccept: (v: Video) => void }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [sort, setSort] = useState<{ key: "title" | "ts"; dir: "asc" | "desc" }>({ key: "ts", dir: "desc" });
  useEffect(() => { if (open) { setQ(""); setSel(null); } }, [open]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return VIDEOS.filter(v => !s || v.title.toLowerCase().includes(s) || v.id.toLowerCase().includes(s))
      .sort((a, b) => { const c = sort.key === "ts" ? a.ts - b.ts : a.title.localeCompare(b.title); return sort.dir === "asc" ? c : -c; });
  }, [q, sort]);

  if (!open) return null;
  const chosen = VIDEOS.find(v => v.id === sel);
  const Head = ({ k, label, className }: { k: "title" | "ts"; label: string; className: string }) => (
    <button onClick={() => setSort(s => ({ key: k, dir: s.key === k && s.dir === "asc" ? "desc" : "asc" }))} className={`flex items-center gap-1 text-[14px] font-semibold text-[#2d353c] ${className}`}>
      {label}
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={`${sort.key === k && sort.dir === "asc" ? "rotate-180" : ""} ${sort.key === k ? "text-[#1a73e8]" : ""}`}><path d="M3 4.5l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 animate-in fade-in duration-150" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-[6px] shadow-xl w-[705px] max-w-[94vw] font-['Roboto',sans-serif] animate-in zoom-in-95 duration-150">
        {/* 01 – search */}
        <div className="flex items-center justify-between px-5 h-[80px] border-b border-[#b6c2c9]">
          <label className="flex items-center gap-2 w-[300px] h-10 px-3 border border-[#c4c7cc] rounded-[6px] focus-within:border-[#5c96f6]">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none"><circle cx="11" cy="11" r="6.5" stroke="#2d353c" strokeWidth="1.8" /><path d="M16 16l4 4" stroke="#2d353c" strokeWidth="1.8" strokeLinecap="round" /></svg>
            <input autoFocus value={q} onChange={e => { setQ(e.target.value); setSel(null); }} placeholder="Buscar video por título o ID" className="flex-1 min-w-0 outline-none text-[13px] text-[#2d353c] placeholder:text-[#9aa0a6]" />
          </label>
          <button onClick={onClose} title="Cerrar" className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#f0f0f0] text-[#585858]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </button>
        </div>

        {/* 02/03 – results */}
        <div className="flex items-center h-[56px] px-10 border-b border-[#b6c2c9]">
          <Head k="title" label="Título" className="flex-1" />
          <Head k="ts" label="Fecha" className="w-[190px]" />
        </div>
        <div className="max-h-[306px] overflow-y-auto mr-2">
          {list.map(v => (
            <button
              key={v.id}
              onClick={() => setSel(v.id)}
              onDoubleClick={() => onAccept(v)}
              className={`w-full flex items-center h-[51px] px-10 border-b border-[#dee2e6] text-left text-[13px] text-[#2d353c] transition-colors ${sel === v.id ? "bg-[#e9ecef]" : "hover:bg-[#f8f9fa]"}`}
            >
              <span className="flex-1 min-w-0 truncate pr-4">{v.title}</span>
              <span className="w-[190px] whitespace-nowrap text-[12px]">{v.date}</span>
            </button>
          ))}
          {list.length === 0 && <p className="py-10 text-center text-[13px] text-[#9aa0a6]">No hay videos con esa búsqueda.</p>}
        </div>

        <div className="flex flex-col items-center gap-2 py-8">
          {chosen && <span className="text-[12px] text-[#6b7280]">Seleccionado: <b className="text-[#2d353c]">{chosen.id}</b> · {fmtTime(chosen.duration)}</span>}
          <button onClick={() => chosen && onAccept(chosen)} disabled={!chosen} className={`h-9 px-4 rounded-[4px] text-[13px] font-semibold text-white ${chosen ? "bg-[#348fe2] hover:bg-[#1a73e8]" : "bg-[#a8c7fa] cursor-not-allowed"}`}>Aceptar</button>
        </div>
      </div>
    </div>
  );
}
