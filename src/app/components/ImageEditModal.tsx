import { useEffect, useState } from "react";
import { IMAGE_SIZES, type ImageSize, type NoteImage } from "../noteData";
import { RotatedImage, cropGeometry } from "./CroppedImage";
import { WATERMARKS } from "./ImageUploadModal";

// "Editar Imagen" (Figma 10 / 11 / 13): pick an output size, watermark, rotate,
// and drag the crop frame (with its focal target) over the photo.

const BOX_W = 470;
const BOX_H = 420;

function RotateIcon({ dir }: { dir: "left" | "right" }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" style={dir === "right" ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M4 4v5h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4.5 9A8 8 0 1 1 4 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function ImageEditModal({ image, onClose, onSave }: { image: NoteImage | null; onClose: () => void; onSave: (img: NoteImage) => void }) {
  const [draft, setDraft] = useState<NoteImage | null>(image);
  const [sizeOpen, setSizeOpen] = useState(false);
  useEffect(() => { setDraft(image); setSizeOpen(false); }, [image]);
  if (!image || !draft) return null;

  const g = cropGeometry(draft);
  const s = Math.min(BOX_W / g.W, BOX_H / g.H);
  const set = (patch: Partial<NoteImage>) => setDraft(d => (d ? { ...d, ...patch } : d));
  const rotate = (delta: 90 | -90) => set({ rotation: (((draft.rotation + delta) % 360) + 360) % 360 as NoteImage["rotation"], focus: { x: 0.5, y: 0.5 } });

  // Drag the crop frame: move the focus point by the pointer delta (in rotated-image fractions).
  function startDrag(e: React.PointerEvent) {
    e.preventDefault();
    const start = { x: e.clientX, y: e.clientY, fx: draft!.focus.x, fy: draft!.focus.y };
    const move = (ev: PointerEvent) => {
      const nx = start.fx + (ev.clientX - start.x) / (g.W * s);
      const ny = start.fy + (ev.clientY - start.y) / (g.H * s);
      // Keep the focus where the frame can still sit fully inside the image.
      const hx = g.fw / g.W / 2, hy = g.fh / g.H / 2;
      set({ focus: { x: Math.min(Math.max(nx, hx), 1 - hx), y: Math.min(Math.max(ny, hy), 1 - hy) } });
    };
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); document.body.style.cursor = ""; };
    document.body.style.cursor = "grabbing";
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  const handles = [[0, 0], [1 / 3, 0], [2 / 3, 0], [1, 0], [0, 1], [1 / 3, 1], [2 / 3, 1], [1, 1], [0, 1 / 3], [0, 2 / 3], [1, 1 / 3], [1, 2 / 3]];
  const fullFrame = g.fw >= g.W - 1 && g.fh >= g.H - 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 animate-in fade-in duration-150" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-[8px] shadow-xl w-[864px] max-w-[94vw] font-['Roboto',sans-serif] animate-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-6 h-[62px] border-b border-[#dadce0]">
          <span className="text-[18px] text-[#2d353c]">Editar Imagen</span>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#f0f0f0] text-[#585858]" title="Cerrar">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </button>
        </div>

        <div className="flex">
          {/* Controls */}
          <div className="w-[300px] shrink-0 border-r border-[#dadce0] px-10 pt-10 pb-8 flex flex-col gap-3">
            <div className="relative">
              <button onClick={() => setSizeOpen(o => !o)} className="w-full text-left border border-[#dadce0] rounded-[6px] px-3 pt-1.5 pb-1.5 bg-white">
                <span className="block text-[11px] text-[#6b7280] leading-4">Tamaño</span>
                <span className="flex items-center justify-between text-[14px] text-[#2d353c]">
                  {IMAGE_SIZES[draft.size].label}
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className={sizeOpen ? "rotate-180" : ""}><path d="M2 4l4 4 4-4" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
              </button>
              {sizeOpen && (
                <div className="absolute z-10 left-0 right-0 top-full mt-1 bg-white border border-[#dadce0] rounded-[6px] shadow-lg py-1 animate-in fade-in slide-in-from-top-1 duration-100">
                  {(Object.keys(IMAGE_SIZES) as ImageSize[]).map(k => (
                    <button key={k} onClick={() => { set({ size: k, focus: { x: 0.5, y: 0.5 } }); setSizeOpen(false); }} className={`w-full text-left px-4 h-9 text-[13px] ${draft.size === k ? "bg-[#e8f0fe] text-[#1a73e8]" : "text-[#2d353c] hover:bg-[#f5f5f5]"}`}>
                      {IMAGE_SIZES[k].label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <label className="relative block border border-[#dadce0] rounded-[6px] px-3 pt-1.5 pb-1.5">
              <span className="block text-[11px] text-[#6b7280] leading-4">Marca de Agua</span>
              <select value={draft.watermark} onChange={e => set({ watermark: e.target.value })} className="w-full appearance-none bg-transparent outline-none text-[14px] text-[#2d353c] pr-6 cursor-pointer">
                {WATERMARKS.map(w => <option key={w} value={w}>{w || "– Asignar Marca de Agua –"}</option>)}
              </select>
              <svg className="absolute right-3 bottom-3 pointer-events-none" width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 4l4 4 4-4" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </label>
            <button onClick={() => rotate(-90)} className="flex items-center gap-2 h-10 px-3 rounded-[6px] border border-[#dadce0] text-[13px] text-[#585858] hover:bg-[#f5f5f5]"><RotateIcon dir="left" />Rotar Izquierda</button>
            <button onClick={() => rotate(90)} className="-mt-1 flex items-center gap-2 h-10 px-3 rounded-[6px] border border-[#dadce0] text-[13px] text-[#585858] hover:bg-[#f5f5f5]"><RotateIcon dir="right" />Rotar Derecha</button>
            <p className="mt-2 text-[11px] text-[#9aa0a6] leading-snug">Arrastra el recuadro para elegir qué parte de la foto se muestra.</p>
          </div>

          {/* Crop canvas */}
          <div className="flex-1 flex flex-col items-center px-8 pt-10 pb-8">
            <div className="flex items-center justify-center" style={{ width: BOX_W, height: BOX_H }}>
              <div className="relative overflow-hidden" style={{ width: g.W * s, height: g.H * s }}>
                <RotatedImage img={draft} scale={s} />
                {/* Crop frame: dims the outside, thirds grid, handles, focal target */}
                <div
                  onPointerDown={fullFrame ? undefined : startDrag}
                  className={`absolute border-2 border-[#1a73e8] ${fullFrame ? "" : "cursor-grab"} touch-none transition-[width,height] duration-200`}
                  style={{ left: g.fx * s, top: g.fy * s, width: g.fw * s, height: g.fh * s, boxShadow: "0 0 0 9999px rgba(0,0,0,0.45)" }}
                >
                  <div className="absolute inset-0 pointer-events-none">
                    {[1 / 3, 2 / 3].map(p => <div key={`v${p}`} className="absolute top-0 bottom-0 border-l border-dashed border-white/80" style={{ left: `${p * 100}%` }} />)}
                    {[1 / 3, 2 / 3].map(p => <div key={`h${p}`} className="absolute left-0 right-0 border-t border-dashed border-white/80" style={{ top: `${p * 100}%` }} />)}
                    {handles.map(([x, y], i) => <span key={i} className="absolute w-2 h-2 bg-[#1a73e8] -translate-x-1/2 -translate-y-1/2" style={{ left: `${x * 100}%`, top: `${y * 100}%` }} />)}
                    <svg className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 drop-shadow" width="76" height="76" viewBox="0 0 76 76" fill="none">
                      <circle cx="38" cy="38" r="24" stroke="white" strokeWidth="3" />
                      <path d="M38 6v12M38 58v12M6 38h12M58 38h12" stroke="white" strokeWidth="5" />
                      <path d="M38 30v16M30 38h16" stroke="white" strokeWidth="2" opacity=".8" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex gap-4 mt-8">
              <button onClick={onClose} className="h-9 px-4 rounded-[6px] border border-[#c4c7cc] text-[13px] font-medium text-[#2d353c] hover:bg-[#f5f5f5]">Cancelar</button>
              <button onClick={() => onSave(draft)} className="h-9 px-4 rounded-[6px] bg-[#1a73e8] text-white text-[13px] font-medium hover:bg-[#1765cc]">Guardar</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
