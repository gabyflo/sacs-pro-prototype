import { useState } from "react";
import { useOutletContext } from "react-router";
import type { EditorContext } from "../EditorShell";
import type { NoteFile } from "../../noteData";
import ImageUploadModal, { FileBadge } from "../../components/ImageUploadModal";

// "Archivo" tab, following the Figma flow:
// 00 empty → "Subir Archivo" modal (computer / Drive / URL, naming options, errors) → 07 file card
// with original name, editable name and path, how it shows in the note, and Abrir / Eliminar.

function FloatingInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block border border-[#dadce0] rounded-[6px] px-3 pt-1.5 pb-1.5 bg-white focus-within:border-[#5c96f6]">
      <span className="block text-[11px] text-[#6b7280] leading-4">{label}</span>
      <input value={value} onChange={e => onChange(e.target.value)} placeholder={label} className="w-full text-[14px] text-[#2d353c] bg-transparent outline-none placeholder:text-[#9aa0a6]" />
    </label>
  );
}

const DISPLAY_OPTIONS: [NoteFile["display"], string][] = [
  ["boton", "Botón de descarga"],
  ["enlace", "Enlace en el texto"],
  ["visor", "Visor dentro de la nota"],
];

export default function Archivo() {
  const { noteFiles, setNoteFiles } = useOutletContext<EditorContext>();
  const [uploadOpen, setUploadOpen] = useState(false);
  const update = (id: string, patch: Partial<NoteFile>) => setNoteFiles(fs => fs.map(f => (f.id === id ? { ...f, ...patch } : f)));

  return (
    <div className="flex-1 overflow-y-auto font-['Roboto',sans-serif] bg-white">
      {/* Header */}
      <div className="flex items-center justify-between px-10 h-[82px] border-b border-[#dee2e6]">
        <span className="text-[20px] font-semibold text-[#2d353c]">Archivo</span>
        <div className="flex items-center gap-4">
          <button onClick={() => setUploadOpen(true)} className="h-9 px-4 border border-[#c4c7cc] rounded-[6px] text-[14px] text-[#2d353c] hover:bg-[#f5f5f5] transition-colors">Subir Archivo</button>
          <button className="h-9 px-4 border border-[#c4c7cc] rounded-[6px] text-[14px] text-[#2d353c] hover:bg-[#f5f5f5] transition-colors">Buscar en Librería</button>
        </div>
      </div>

      {noteFiles.length === 0 ? (
        /* 00 – no files yet */
        <button
          onClick={() => setUploadOpen(true)}
          className="mx-10 mt-10 w-[calc(100%-80px)] h-[200px] rounded-[6px] border-2 border-dashed border-[#dadce0] flex flex-col items-center justify-center gap-2 text-[#9aa0a6] hover:border-[#5c96f6] hover:text-[#5c96f6] transition-colors"
        >
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none"><path d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /><path d="M14 2v5h5M12 11v6M9 14l3-3 3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span className="text-[14px]">La nota no tiene archivos adjuntos</span>
          <span className="text-[12px]">Haz clic aquí o en <b>Subir Archivo</b> · PDF, Word, Excel, PowerPoint, ZIP</span>
        </button>
      ) : (
        /* 07 – attached files */
        <div className="px-10 py-10 flex flex-col gap-10">
          {noteFiles.map(f => (
            <div key={f.id} className="flex gap-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="pt-0.5"><FileBadge ext={f.ext} size={34} /></div>
              <div className="w-[460px] max-w-full flex flex-col gap-3">
                <div>
                  <p className="text-[12px] text-[#585858]">Nombre Original del Archivo</p>
                  <p className="text-[15px] font-semibold text-[#2d353c]">{f.originalName} <span className="font-normal text-[12px] text-[#9aa0a6]">· {f.size}</span></p>
                </div>
                <FloatingInput label="Nombre del Archivo" value={f.name} onChange={v => update(f.id, { name: v })} />
                <FloatingInput label="Ruta del Archivo" value={f.path} onChange={v => update(f.id, { path: v })} />
                <label className="relative block border border-[#dadce0] rounded-[6px] px-3 pt-1.5 pb-1.5">
                  <span className="block text-[11px] text-[#6b7280] leading-4">Mostrar en la nota como</span>
                  <select value={f.display} onChange={e => update(f.id, { display: e.target.value as NoteFile["display"] })} className="w-full appearance-none bg-transparent outline-none text-[14px] text-[#2d353c] pr-6 cursor-pointer">
                    {DISPLAY_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                  <svg className="absolute right-3 bottom-3 pointer-events-none" width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 4l4 4 4-4" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </label>
                <div className="flex gap-2">
                  <a href={f.src} target="_blank" rel="noreferrer" className="h-9 px-3 inline-flex items-center rounded-[6px] border border-[#c4c7cc] text-[13px] text-[#2d353c] hover:bg-[#f5f5f5]">Abrir</a>
                  <button onClick={() => setNoteFiles(fs => fs.filter(x => x.id !== f.id))} className="h-9 px-3 rounded-[6px] border border-[#c4c7cc] text-[13px] text-[#2d353c] hover:bg-[#fdecea] hover:border-[#f4c7c3] hover:text-[#d93025]">Eliminar</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ImageUploadModal
        open={uploadOpen}
        kind="file"
        onClose={() => setUploadOpen(false)}
        onAcceptFile={file => { setNoteFiles(fs => [...fs, file]); setUploadOpen(false); }}
      />
    </div>
  );
}
