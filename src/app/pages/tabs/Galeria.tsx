import { useRef, useState } from "react";
import { useOutletContext } from "react-router";
import type { EditorContext } from "../EditorShell";
import type { GalleryPhoto } from "../../noteData";
import GalleryUploadModal from "../../components/GalleryUploadModal";
import ImageEditModal from "../../components/ImageEditModal";
import { CroppedImage, cropGeometry } from "../../components/CroppedImage";
import { WATERMARKS } from "../../components/ImageUploadModal";

// "Galería" tab, following the Figma "4-Galeria" flow:
// 00 empty → Subir Imagen (multi) → 06 vista grande (Autor / Pie de Foto / Tags, select, drag to reorder)
// → 07 vista chica (Editar + focal point). Editar opens the same "Editar Imagen" tool as the main image.

const BOX = 176;

// Thumbnail shows the photo as it will be published: the crop for its size (e.g. 614 x 576),
// rotation and watermark — the same result "Editar Imagen" saves.
function PhotoThumb({ photo, showFocus }: { photo: GalleryPhoto; showFocus?: boolean }) {
  const g = cropGeometry(photo);
  const width = Math.round(Math.min(BOX, BOX * g.ratio));
  const s = width / g.fw;
  return (
    <div className="w-full h-[176px] bg-[#dee2e6] flex items-center justify-center overflow-hidden">
      <div className="relative">
        <CroppedImage img={photo} width={width} className="transition-all duration-300" />
        {showFocus && (
          <svg className="absolute -translate-x-1/2 -translate-y-1/2 drop-shadow pointer-events-none" style={{ left: (photo.focus.x * g.W - g.fx) * s, top: (photo.focus.y * g.H - g.fy) * s }} width="48" height="48" viewBox="0 0 76 76" fill="none">
            <circle cx="38" cy="38" r="24" stroke="white" strokeWidth="4" />
            <path d="M38 6v12M38 58v12M6 38h12M58 38h12" stroke="white" strokeWidth="6" />
          </svg>
        )}
      </div>
    </div>
  );
}

function SmallField({ label, value, onChange, multiline }: { label: string; value: string; onChange: (v: string) => void; multiline?: boolean }) {
  const cls = "w-full border border-[#dadce0] rounded-[4px] px-3 text-[12px] text-[#2d353c] placeholder:text-[#adb5bd] outline-none focus:border-[#5c96f6] bg-white resize-none";
  return multiline
    ? <textarea rows={3} value={value} onChange={e => onChange(e.target.value)} placeholder={label} className={`${cls} py-2`} />
    : <input value={value} onChange={e => onChange(e.target.value)} placeholder={label} className={`${cls} h-[30px]`} />;
}

function GridIcon({ small }: { small?: boolean }) {
  const n = small ? 3 : 2;
  const cell = small ? 4 : 7;
  const gap = small ? 1.5 : 2;
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      {Array.from({ length: n * n }).map((_, i) => (
        <rect key={i} x={1 + (i % n) * (cell + gap)} y={1 + Math.floor(i / n) * (cell + gap)} width={cell} height={cell} rx="1" stroke="currentColor" strokeWidth="1.2" />
      ))}
    </svg>
  );
}

export default function Galeria() {
  const { gallery, setGallery } = useOutletContext<EditorContext>();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [view, setView] = useState<"grande" | "chica">("grande");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<GalleryPhoto | null>(null);
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number; target: number } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const update = (id: string, patch: Partial<GalleryPhoto>) => setGallery(g => g.map(p => (p.id === id ? { ...p, ...patch } : p)));
  const toggle = (id: string) => setSelected(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const remove = (ids: Set<string>) => { setGallery(g => g.filter(p => !ids.has(p.id))); setSelected(new Set()); };
  const galleryWatermark = gallery.length && gallery.every(p => p.watermark === gallery[0].watermark) ? gallery[0].watermark : "";

  // Drag a card to reorder (Figma 06 shows a lifted card). A press without movement toggles selection instead.
  function startDrag(id: string, e: React.PointerEvent) {
    if ((e.target as HTMLElement).closest("button, input, textarea")) return;
    e.preventDefault();
    const from = gallery.findIndex(p => p.id === id);
    const rects = Array.from(gridRef.current?.querySelectorAll<HTMLElement>("[data-photo-card]") ?? []).map(el => el.getBoundingClientRect());
    const start = { x: e.clientX, y: e.clientY };
    let moved = false;
    const targetAt = (x: number, y: number) => {
      let best = from, dist = Infinity;
      rects.forEach((r, i) => { const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)); if (d < dist) { dist = d; best = i; } });
      return best;
    };
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      moved = true;
      document.body.style.cursor = "grabbing";
      setDrag({ id, dx, dy, target: targetAt(ev.clientX, ev.clientY) });
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      document.body.style.cursor = "";
      setDrag(null);
      if (!moved) { toggle(id); return; }
      const to = targetAt(ev.clientX, ev.clientY);
      if (to !== from) setGallery(g => { const n = [...g]; const [m] = n.splice(from, 1); n.splice(to, 0, m); return n; });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  return (
    <div className="flex-1 overflow-y-auto font-['Roboto',sans-serif] bg-white">
      {/* Header */}
      <div className="flex items-center justify-between px-10 h-[82px] border-b border-[#dee2e6]">
        <span className="text-[20px] font-semibold text-[#2d353c]">Galería</span>
        <div className="flex items-center gap-4">
          <button onClick={() => setUploadOpen(true)} className="h-9 px-4 border border-[#c4c7cc] rounded-[6px] text-[14px] text-[#2d353c] hover:bg-[#f5f5f5] transition-colors">Subir Imagen</button>
          <button className="h-9 px-4 border border-[#c4c7cc] rounded-[6px] text-[14px] text-[#2d353c] hover:bg-[#f5f5f5] transition-colors">Buscar en Sitio</button>
        </div>
      </div>

      {gallery.length === 0 ? (
        /* 00 – empty */
        <button
          onClick={() => setUploadOpen(true)}
          className="mx-10 mt-10 w-[calc(100%-80px)] h-[260px] rounded-[6px] border-2 border-dashed border-[#dadce0] flex flex-col items-center justify-center gap-2 text-[#9aa0a6] hover:border-[#5c96f6] hover:text-[#5c96f6] transition-colors"
        >
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none"><rect x="6" y="3" width="15" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.5" /><path d="M3 7v12a2 2 0 0 0 2 2h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><path d="M6 12l4-3 3 2 3-2 5 4" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>
          <span className="text-[14px]">La nota aún no tiene galería</span>
          <span className="text-[12px]">Haz clic aquí o en <b>Subir Imagen</b> para agregar varias fotos</span>
        </button>
      ) : (
        <div className="px-10 pt-5 pb-12">
          {/* Toolbar: watermark for all photos + selection actions + view toggle */}
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 mb-8">
            <label className="relative block w-[257px] shrink-0 border border-[#dadce0] rounded-[6px] px-3 pt-1.5 pb-1.5">
              <span className="block text-[11px] text-[#6b7280] leading-4">Marca de Agua</span>
              <select value={galleryWatermark} onChange={e => setGallery(g => g.map(p => ({ ...p, watermark: e.target.value })))} className="w-full appearance-none bg-transparent outline-none text-[14px] text-[#2d353c] pr-6 cursor-pointer">
                {WATERMARKS.map(w => <option key={w} value={w}>{w || "- Sin Marca de Agua -"}</option>)}
              </select>
              <svg className="absolute right-3 bottom-3 pointer-events-none" width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 4l4 4 4-4" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </label>
            <div className="flex items-center gap-5 text-[12px] whitespace-nowrap">
              {selected.size > 0 && <span className="text-[#2d353c] font-medium">{selected.size} {selected.size === 1 ? "Imagen Seleccionada" : "Imágenes Seleccionadas"}</span>}
              <button onClick={() => setSelected(new Set(gallery.map(p => p.id)))} className="text-[#1a73e8] hover:underline">Seleccionar Todos</button>
              <button onClick={() => setSelected(new Set())} disabled={!selected.size} className={selected.size ? "text-[#1a73e8] hover:underline" : "text-[#adb5bd]"}>Deseleccionar</button>
              <button onClick={() => remove(selected)} disabled={!selected.size} className={selected.size ? "text-[#1a73e8] hover:underline" : "text-[#adb5bd]"}>Borrar</button>
              <span className="w-px h-5 bg-[#dadce0]" />
              <div className="flex border border-[#dadce0] rounded-[4px] overflow-hidden">
                <button onClick={() => setView("grande")} title="Vista grande" className={`w-7 h-6 flex items-center justify-center ${view === "grande" ? "bg-[#e8f0fe] text-[#1a73e8]" : "text-[#9aa0a6] hover:bg-[#f5f5f5]"}`}><GridIcon /></button>
                <button onClick={() => setView("chica")} title="Vista chica" className={`w-7 h-6 flex items-center justify-center border-l border-[#dadce0] ${view === "chica" ? "bg-[#e8f0fe] text-[#1a73e8]" : "text-[#9aa0a6] hover:bg-[#f5f5f5]"}`}><GridIcon small /></button>
              </div>
            </div>
          </div>

          {/* Photo cards */}
          <div ref={gridRef} className="grid grid-cols-[repeat(auto-fill,minmax(192px,1fr))] gap-x-8 gap-y-10 justify-items-center">
            {gallery.map((p, i) => {
              const isDragged = drag?.id === p.id;
              const isTarget = drag && !isDragged && drag.target === i;
              const sel = selected.has(p.id);
              return (
                <div
                  key={p.id}
                  data-photo-card
                  onPointerDown={e => startDrag(p.id, e)}
                  className={`relative w-[192px] bg-white rounded-[6px] p-2 select-none touch-none transition-shadow ${isDragged ? "z-20 cursor-grabbing shadow-[0_12px_32px_rgba(0,0,0,0.22)] rotate-2" : "cursor-grab shadow-[0_0_4px_rgba(0,0,0,0.12),0_4px_4px_rgba(52,61,65,0.12)]"} ${sel ? "ring-2 ring-[#1a73e8]" : ""}`}
                  style={isDragged ? { transform: `translate(${drag!.dx}px, ${drag!.dy}px) rotate(2deg)` } : undefined}
                >
                  {isTarget && <span className="absolute -left-5 top-2 bottom-2 w-[3px] rounded bg-[#1a73e8]" />}
                  <div className="flex items-center justify-between h-7 px-1">
                    {view === "chica"
                      ? <button onClick={() => setEditing(p)} className="text-[13px] text-[#2d353c] hover:text-[#1a73e8]">Editar</button>
                      : <span className={`w-4 h-4 rounded-full border flex items-center justify-center text-[10px] ${sel ? "bg-[#1a73e8] border-[#1a73e8] text-white" : "border-[#c4c7cc] text-transparent"}`}>✓</span>}
                    <button onClick={() => remove(new Set([p.id]))} title="Quitar foto" className="w-6 h-6 flex items-center justify-center text-[#585858] hover:text-[#111]">
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                    </button>
                  </div>
                  <PhotoThumb photo={p} showFocus={view === "chica"} />
                  {view === "grande" && (
                    <div className="flex flex-col gap-2 mt-2">
                      <SmallField label="Autor" value={p.author} onChange={v => update(p.id, { author: v })} />
                      <SmallField label="Pie de Foto" value={p.caption} onChange={v => update(p.id, { caption: v })} multiline />
                      <SmallField label="Tags" value={p.tags} onChange={v => update(p.id, { tags: v })} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <p className="mt-8 text-[12px] text-[#9aa0a6]">Arrastra las tarjetas para cambiar el orden · clic en una foto para seleccionarla{view === "chica" ? " · Editar para recortar o rotar" : ""}</p>
        </div>
      )}

      <GalleryUploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} onAccept={photos => { setGallery(g => [...g, ...photos]); setUploadOpen(false); }} />
      <ImageEditModal image={editing} onClose={() => setEditing(null)} onSave={img => { update(editing!.id, img); setEditing(null); }} />
    </div>
  );
}
