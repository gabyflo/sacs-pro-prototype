import { useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router";
import type { EditorContext } from "../EditorShell";
import type { NoteImage } from "../../noteData";
import ImageUploadModal from "../../components/ImageUploadModal";
import ImageEditModal from "../../components/ImageEditModal";
import { CroppedImage, cropGeometry } from "../../components/CroppedImage";

// "Imagen de la Nota" tab, following the Figma flow:
// 00 empty → "Subir Imagen" modal → 09/12 image + metadata → "Edit" opens "Editar Imagen".

const TIPOS = ["Foto", "Ilustración", "Infografía", "Captura de pantalla", "Foto de archivo"];

function FloatingInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block border border-[#dadce0] rounded-[6px] px-3 pt-1.5 pb-1.5 focus-within:border-[#5c96f6]">
      <span className="block text-[11px] text-[#6b7280] leading-4">{label}</span>
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={label} className="w-full text-[14px] text-[#2d353c] bg-transparent outline-none placeholder:text-[#9aa0a6]" />
    </label>
  );
}

export default function ImagenNota() {
  const { noteImage, setNoteImage } = useOutletContext<EditorContext>();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editing, setEditing] = useState<NoteImage | null>(null);
  const [copied, setCopied] = useState(false);
  const update = (patch: Partial<NoteImage>) => noteImage && setNoteImage({ ...noteImage, ...patch });

  // Fit the cropped image in a 576 × 430 slot (horizontal photos fill the width, vertical ones the height),
  // never wider than the column actually available.
  const colRef = useRef<HTMLDivElement>(null);
  const [colWidth, setColWidth] = useState(576);
  useEffect(() => {
    const el = colRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setColWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [noteImage === null]);
  const displayWidth = noteImage ? Math.round(Math.min(576, colWidth, 430 * cropGeometry(noteImage).ratio)) : 0;

  function copyUrl() {
    if (!noteImage) return;
    navigator.clipboard?.writeText(noteImage.url).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  return (
    <div className="flex-1 overflow-y-auto font-['Roboto',sans-serif] bg-white">
      {/* Header */}
      <div className="flex items-center justify-between px-10 h-[82px] border-b border-[#dee2e6]">
        <span className="text-[20px] font-semibold text-[#2d353c]">Imagen de la Nota</span>
        <div className="flex items-center gap-4">
          <button onClick={() => setUploadOpen(true)} className="h-9 px-4 border border-[#c4c7cc] rounded-[6px] text-[14px] text-[#2d353c] hover:bg-[#f5f5f5] transition-colors">Subir Imagen</button>
          <button className="h-9 px-4 border border-[#c4c7cc] rounded-[6px] text-[14px] text-[#2d353c] hover:bg-[#f5f5f5] transition-colors">Buscar en Sitio</button>
        </div>
      </div>

      {!noteImage ? (
        /* 00 – no image yet */
        <button
          onClick={() => setUploadOpen(true)}
          className="mx-10 mt-10 w-[calc(100%-80px)] h-[260px] rounded-[6px] border-2 border-dashed border-[#dadce0] flex flex-col items-center justify-center gap-2 text-[#9aa0a6] hover:border-[#5c96f6] hover:text-[#5c96f6] transition-colors"
        >
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" /><circle cx="8.5" cy="10" r="1.6" stroke="currentColor" strokeWidth="1.5" /><path d="M3 16l5-4 4 3 3-2 6 4" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>
          <span className="text-[14px]">La nota aún no tiene imagen principal</span>
          <span className="text-[12px]">Haz clic aquí o en <b>Subir Imagen</b></span>
        </button>
      ) : (
        /* 09 / 12 – image + metadata */
        <div className="px-10 py-10 flex gap-10 animate-in fade-in duration-300">
          <div ref={colRef} className="flex-1 min-w-0 flex justify-center">
            <div className="relative h-fit">
              <CroppedImage img={noteImage} width={displayWidth} />
              <button onClick={() => setEditing(noteImage)} className="absolute top-5 left-5 h-[26px] px-3 bg-white rounded-[4px] text-[12px] text-[#2d353c] shadow-sm hover:bg-[#f5f5f5]">Edit</button>
              <button onClick={() => setNoteImage(null)} title="Quitar imagen" className="absolute top-5 right-5 w-6 h-[26px] bg-white rounded-[4px] flex items-center justify-center text-[#585858] shadow-sm hover:bg-[#f5f5f5]">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M9 3L3 9M3 3l6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
              </button>
            </div>
          </div>

          <div className="w-[300px] shrink-0 flex flex-col gap-5">
            <div className="relative flex items-center gap-2 h-10 border border-[#dadce0] rounded-[6px] px-3">
              <button onClick={copyUrl} title="Copiar URL" className="text-[#585858] hover:text-[#1a73e8]">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="1.8" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" stroke="currentColor" strokeWidth="1.8" /></svg>
              </button>
              <span className="flex-1 truncate text-[13px] text-[#9aa0a6]">{noteImage.url}</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-[#585858]"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
              {copied && <span className="absolute -top-8 left-0 bg-[#2d353c] text-white text-[11px] px-2 py-1 rounded animate-in fade-in">Copiado</span>}
            </div>
            <label className="relative block border border-[#dadce0] rounded-[6px] px-3 pt-1.5 pb-1.5">
              <span className="block text-[11px] text-[#6b7280] leading-4">Tipo</span>
              <select value={noteImage.tipo} onChange={e => update({ tipo: e.target.value })} className="w-full appearance-none bg-transparent outline-none text-[14px] text-[#2d353c] pr-6 cursor-pointer">
                <option value="">- Seleccionar Tipo -</option>
                {TIPOS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              <svg className="absolute right-3 bottom-3 pointer-events-none" width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 4l4 4 4-4" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </label>
            <FloatingInput label="Autor" value={noteImage.author} onChange={v => update({ author: v })} />
            <FloatingInput label="Pie de Foto" value={noteImage.caption} onChange={v => update({ caption: v })} />
            <FloatingInput label="Tags" value={noteImage.tags} onChange={v => update({ tags: v })} />
          </div>
        </div>
      )}

      <ImageUploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} onAccept={img => { setNoteImage(img); setUploadOpen(false); }} />
      <ImageEditModal image={editing} onClose={() => setEditing(null)} onSave={img => { setNoteImage(img); setEditing(null); }} />
    </div>
  );
}
