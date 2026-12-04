import { useState } from "react";
import { useOutletContext } from "react-router";
import type { EditorContext } from "../EditorShell";
import { VIDEOS } from "../../noteData";
import { VideoPlayer, VideoSearchModal } from "../../components/VideoPlayer";

// "Video" tab, following the Figma "6-Video" flow:
// 00 ID Video + Validar | Buscar → 04 valid ID shows the player / 05 "El ID del video no existe."
// Buscar opens the search modal (01–03) and fills the ID with the chosen video.

export default function VideoTab() {
  const { video, setVideo } = useOutletContext<EditorContext>();
  const [id, setId] = useState(video?.id ?? "");
  const [status, setStatus] = useState<"idle" | "checking" | "error" | "valid">(video ? "valid" : "idle");
  const [searchOpen, setSearchOpen] = useState(false);

  function validate(value = id) {
    const v = value.trim();
    if (!v) return;
    setStatus("checking");
    window.setTimeout(() => {
      const found = VIDEOS.find(x => x.id.toLowerCase() === v.toLowerCase());
      if (found) { setVideo(found); setId(found.id); setStatus("valid"); }
      else { setVideo(null); setStatus("error"); }
    }, 600);
  }

  return (
    <div className="flex-1 overflow-y-auto font-['Roboto',sans-serif] bg-white">
      {/* Header: ID Video + Validar | Buscar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-10 min-h-[82px] py-3 border-b border-[#dee2e6]">
        <span className="text-[20px] font-semibold text-[#2d353c]">Video</span>
        <div className="flex items-center gap-4">
          <form onSubmit={e => { e.preventDefault(); validate(); }} className="flex items-start gap-3">
            <span className="text-[14px] font-semibold text-[#2d353c] leading-10">ID Video</span>
            <div className="relative">
              <input
                value={id}
                onChange={e => { setId(e.target.value); setStatus("idle"); }}
                onFocus={() => !id && setId(VIDEOS[0].id)}
                placeholder="Identificador del video en JWPlayer"
                className={`w-[300px] h-10 px-3 rounded-[4px] border text-[13px] text-[#2d353c] placeholder:text-[#adb5bd] outline-none transition-colors ${status === "error" ? "border-[#ea4335]" : status === "valid" ? "border-[#00acac] pr-9" : "border-[#c4c7cc] focus:border-[#00acac]"}`}
              />
              {status === "valid" && (
                <>
                  <svg className="absolute right-3 top-3 animate-in zoom-in-50 duration-200" width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="8" fill="#00acac" /><path d="M4.5 8.2l2.3 2.3 4.7-4.9" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  <p className="absolute left-0 top-full mt-1 text-[11px] text-[#00897b] whitespace-nowrap animate-in fade-in slide-in-from-top-1">ID válido · video encontrado en JWPlayer</p>
                </>
              )}
              {status === "error" && <p className="absolute left-0 top-full mt-1 text-[11px] text-[#ea4335] animate-in fade-in slide-in-from-top-1">El ID del video no existe.</p>}
            </div>
            <button type="submit" disabled={!id.trim() || status === "checking"} className={`h-9 mt-0.5 px-3 rounded-[4px] border text-[13px] transition-colors ${id.trim() ? "border-[#348fe2] text-[#348fe2] hover:bg-[#e8f0fe]" : "border-[#dadce0] text-[#adb5bd]"}`}>
              {status === "checking" ? <span className="inline-block w-4 h-4 border-2 border-[#348fe2] border-t-transparent rounded-full animate-spin align-middle" /> : "Validar"}
            </button>
          </form>
          <span className="w-px h-11 bg-[#dadce0]" />
          <button onClick={() => setSearchOpen(true)} className="h-9 px-4 border border-[#c4c7cc] rounded-[6px] text-[14px] text-[#2d353c] hover:bg-[#f5f5f5]">Buscar</button>
        </div>
      </div>

      {video ? (
        /* 04 – valid ID: player */
        <div className="px-10 py-10 flex flex-col items-center gap-3 animate-in fade-in duration-300">
          <VideoPlayer video={video} className="w-full max-w-[703px]" />
          <div className="w-full max-w-[703px] flex items-center justify-between text-[12px] text-[#6b7280]">
            <span><b className="text-[#2d353c]">{video.title}</b> · {video.date}</span>
            <button onClick={() => { setVideo(null); setId(""); setStatus("idle"); }} className="text-[#d93025] hover:underline">Quitar video</button>
          </div>
        </div>
      ) : (
        status !== "error" && (
          <p className="px-10 pt-8 text-[13px] text-[#9aa0a6]">Escribe el ID de JWPlayer y pulsa <b>Validar</b>, o usa <b>Buscar</b> para elegir un video de la librería.</p>
        )
      )}

      <VideoSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} onAccept={v => { setSearchOpen(false); setId(v.id); validate(v.id); }} />
    </div>
  );
}
