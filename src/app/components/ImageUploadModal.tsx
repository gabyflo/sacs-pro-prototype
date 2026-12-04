import { useEffect, useRef, useState } from "react";
import demoPhoto from "../../assets/demo/g-callejon.jpg";
import demoPdf from "../../assets/demo/informe-productividad-remota-2026.pdf?no-inline";
import type { NoteFile, NoteImage } from "../noteData";

// Upload modal from the Figma flows "Imagen de la nota" (kind="image") and "Archivo" (kind="file"):
// 01 Subir → 02 Progreso → 03 Éxito / Error, and Link (URL) with progress / invalid-URL error.
// Clicking the drop zone (or the empty URL field) fills it with sample content, like the rest of the prototype.

type Source = "computer" | "drive" | "url";
type Naming = "keep" | "ai" | "custom";
type Picked = { src: string; fileName: string; fileSize: string; naturalWidth: number; naturalHeight: number; isImage: boolean };
type Kind = "image" | "file";

const DEMO_URL: Record<Kind, string> = {
  image: "https://fotos.elsitio.com/2026/callejon-cultura.jpg",
  file: "https://docs.elsitio.com/2026/informe-productividad-remota-2026.pdf",
};
const DEMO_FILE = { fileName: "Informe productividad remota 2026.pdf", fileSize: "1.2 MB" };
const FILE_TYPES = /\.(pdf|docx?|xlsx?|pptx?|csv|txt|zip|jpe?g|png)$/i;
const AI_NAME: Record<Kind, string> = {
  image: "turistas-callejon-de-la-cultura-monterrey",
  file: "informe-habitos-productividad-equipos-remotos-2026",
};
const extOf = (name: string) => (name.match(/\.(\w+)$/)?.[1] ?? "").toLowerCase();
export const WATERMARKS = ["", "El Sitio", "El Sitio · Exclusiva"];

const formatSize = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`);
const loadSize = (src: string) => new Promise<{ w: number; h: number }>(res => {
  const im = new Image();
  im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight });
  im.src = src;
});

export function Icon({ name }: { name: "computer" | "drive" | "url" | "close" }) {
  const p = { stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, fill: "none" };
  return (
    <svg width="18" height="18" viewBox="0 0 24 24">
      {name === "computer" && <><rect x="3" y="4" width="18" height="12" rx="1.5" {...p} /><path d="M1 20h22" {...p} /></>}
      {name === "drive" && <path d="M8.5 3h7l6.5 11-3.5 6h-13L2 14z M8.5 3l7 11H22 M15.5 3L9 14H2 M5.5 20L9 14" {...p} />}
      {name === "url" && <><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" {...p} /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" {...p} /></>}
      {name === "close" && <path d="M6 6l12 12M18 6L6 18" {...p} />}
    </svg>
  );
}

export function FloatSelect({ label, value, options, onChange }: { label: string; value: string; options: [string, string][]; onChange: (v: string) => void }) {
  return (
    <label className="relative block border border-[#dadce0] rounded-[6px] px-3 pt-1.5 pb-1.5 bg-white">
      <span className="block text-[11px] text-[#6b7280] leading-4">{label}</span>
      <select value={value} onChange={e => onChange(e.target.value)} className="w-full appearance-none bg-transparent outline-none text-[14px] text-[#2d353c] pr-6 cursor-pointer">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <svg className="absolute right-3 bottom-3 pointer-events-none" width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 4l4 4 4-4" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </label>
  );
}

export default function ImageUploadModal({ open, kind = "image", onClose, onAccept, onAcceptFile }: {
  open: boolean;
  kind?: Kind;
  onClose: () => void;
  onAccept?: (img: NoteImage) => void;
  onAcceptFile?: (file: NoteFile) => void;
}) {
  const [source, setSource] = useState<Source>("computer");
  const [naming, setNaming] = useState<Naming>("keep");
  const [customName, setCustomName] = useState("");
  const [watermark, setWatermark] = useState("");
  const [picked, setPicked] = useState<Picked | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [aiThinking, setAiThinking] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  const stopAll = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => () => stopAll(), []);

  // Reset every time the modal opens.
  useEffect(() => {
    if (!open) return;
    stopAll();
    setSource("computer"); setNaming("keep"); setCustomName(""); setWatermark("");
    setPicked(null); setProgress(null); setError(null); setUrl(""); setAiThinking(false);
  }, [open]);

  // "Renombrar con Inteligencia Artificial": brief thinking state, then a descriptive name.
  useEffect(() => {
    if (naming !== "ai") return;
    setAiThinking(true);
    later(() => { setCustomName(AI_NAME[kind] + (kind === "file" && picked ? `.${extOf(picked.fileName)}` : "")); setAiThinking(false); }, 900);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [naming]);

  if (!open) return null;

  function simulateUpload(p: Picked) {
    stopAll();
    setError(null);
    setPicked(p);
    setProgress(0);
    let v = 0;
    const tick = () => {
      v = Math.min(100, v + 8 + Math.random() * 14);
      setProgress(v);
      if (v >= 100) later(() => setProgress(null), 250);
      else later(tick, 110);
    };
    later(tick, 150);
  }

  async function pickDemo(fileName?: string) {
    if (kind === "file") {
      simulateUpload({ src: demoPdf, fileName: fileName ?? DEMO_FILE.fileName, fileSize: DEMO_FILE.fileSize, naturalWidth: 0, naturalHeight: 0, isImage: false });
      return;
    }
    const { w, h } = await loadSize(demoPhoto);
    simulateUpload({ src: demoPhoto, fileName: fileName ?? "callejon-cultura.jpg", fileSize: "262 KB", naturalWidth: w, naturalHeight: h, isImage: true });
  }

  async function pickFile(f: File | undefined) {
    if (!f) return;
    if (kind === "image" && !/^image\/(jpeg|png|webp)$/.test(f.type)) { setError("Solo archivos JPG, PNG o WEBP"); return; }
    if (kind === "file" && !FILE_TYPES.test(f.name)) { setError("Solo archivos PDF, Word, Excel, PowerPoint, ZIP o imágenes"); return; }
    const src = URL.createObjectURL(f);
    const isImage = f.type.startsWith("image/");
    const { w, h } = isImage ? await loadSize(src) : { w: 0, h: 0 };
    simulateUpload({ src, fileName: f.name, fileSize: formatSize(f.size), naturalWidth: w, naturalHeight: h, isImage });
  }

  function uploadFromUrl() {
    const ok = kind === "image" ? /^https?:\/\/\S+\.(jpe?g|png|webp)(\?.*)?$/i : /^https?:\/\/\S+\.\w{2,5}(\?.*)?$/i;
    if (!ok.test(url.trim())) {
      setError("Dirección URL inválida. Por favor intenta de nuevo.");
      return;
    }
    pickDemo(decodeURIComponent(url.trim().split("/").pop() || (kind === "file" ? "archivo.pdf" : "imagen.jpg")));
  }

  const ready = !!picked && progress === null;
  const finalName = naming === "keep" ? picked?.fileName ?? "" : customName;

  function accept() {
    if (!picked) return;
    if (kind === "file") {
      const name = finalName || picked.fileName;
      onAcceptFile?.({
        id: Math.random().toString(36).slice(2, 9),
        src: picked.src,
        originalName: picked.fileName,
        name,
        path: `Notas/2026/12/${name}`,
        size: picked.fileSize,
        ext: extOf(picked.fileName) || "pdf",
        display: "boton",
      });
      return;
    }
    onAccept?.({
      src: picked.src,
      naturalWidth: picked.naturalWidth,
      naturalHeight: picked.naturalHeight,
      fileName: finalName || picked.fileName,
      fileSize: picked.fileSize,
      url: `https://www.elsitio.com/imagenes/${(finalName || picked.fileName).replace(/\.\w+$/, "")}`,
      tipo: "Foto",
      author: "Gerardo Juárez",
      caption: "Turistas y vecinos recorren el Callejón de la Cultura",
      tags: "ciudad, cultura, turismo",
      size: "original",
      watermark,
      rotation: 0,
      focus: { x: 0.5, y: 0.5 },
    });
  }

  const sources: { id: Source; label: string }[] = [
    { id: "computer", label: "Mi Computadora" },
    { id: "drive", label: "Google Drive" },
    { id: "url", label: "Link (URL)" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 animate-in fade-in duration-150" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-[8px] shadow-xl w-[968px] max-w-[94vw] font-['Roboto',sans-serif] animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 h-[62px] border-b border-[#dadce0]">
          <span className="text-[18px] text-[#2d353c]">{kind === "file" ? "Subir Archivo" : "Subir Imagen"}</span>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#f0f0f0] text-[#585858]" title="Cerrar"><Icon name="close" /></button>
        </div>

        <div className="flex min-h-[412px]">
          {/* Source menu */}
          <div className="w-[216px] shrink-0 border-r border-[#dadce0] pt-10 pr-10">
            {sources.map(s => (
              <button
                key={s.id}
                onClick={() => { setSource(s.id); setError(null); }}
                className={`w-full flex items-center gap-3 pl-8 h-10 rounded-r-full text-[13px] text-left transition-colors ${source === s.id ? "bg-[#e8f0fe] text-[#1a73e8]" : "text-[#2d353c] hover:bg-[#f5f5f5]"}`}
              >
                <Icon name={s.id} />{s.label}
              </button>
            ))}
          </div>

          {/* Settings */}
          <div className="w-[380px] shrink-0 border-r border-[#dadce0] px-10 pt-10 pb-8 flex flex-col gap-3">
            {kind === "image" && (
              <>
                <FloatSelect label="Tamaño" value="original" options={[["original", "Original"]]} onChange={() => {}} />
                <FloatSelect label="Marca de Agua" value={watermark} onChange={setWatermark} options={WATERMARKS.map(w => [w, w || "– Asignar Marca de Agua –"])} />
              </>
            )}
            <p className={`text-[13px] font-semibold text-[#2d353c] ${kind === "image" ? "mt-2" : ""}`}>{kind === "file" ? "Nombre del Archivo" : "Nombre de la imagen"}</p>
            {([
              ["keep", "Conservar el nombre del archivo"],
              ["ai", "Renombrar con Inteligencia Artificial de SACSPro"],
              ["custom", "Agregar nuevo nombre al archivo"],
            ] as [Naming, string][]).map(([id, label]) => (
              <label key={id} className="flex items-center gap-2.5 cursor-pointer text-[13px] text-[#2d353c]">
                <input type="radio" name="img-naming" checked={naming === id} onChange={() => { setNaming(id); if (id === "custom") setCustomName(""); }} className="accent-[#1a73e8] w-4 h-4" />
                {label}
              </label>
            ))}
            <div className="mt-1">
              <input
                value={naming === "keep" ? picked?.fileName ?? "" : aiThinking ? "" : customName}
                onChange={e => setCustomName(e.target.value.slice(0, 100))}
                disabled={naming !== "custom"}
                placeholder={aiThinking ? "✨ Generando nombre…" : kind === "file" ? "Nombre del Archivo" : "Nombre de la Imagen"}
                className={`w-full h-[50px] border border-[#dadce0] rounded-[6px] px-4 text-[14px] text-[#2d353c] placeholder:text-[#9aa0a6] outline-none focus:border-[#5c96f6] ${naming !== "custom" ? "bg-[#f8f9fa]" : ""} ${aiThinking ? "animate-pulse" : ""}`}
              />
              <p className="mt-1.5 text-[11px] text-[#9aa0a6]">Hasta 100 caracteres, incluyendo espacios.</p>
            </div>
          </div>

          {/* Source panel */}
          <div className="flex-1 px-10 pt-10 pb-8 flex flex-col items-center">
            {source === "computer" && (
              <div
                onClick={() => !picked && pickDemo()}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={e => { e.preventDefault(); setDragOver(false); pickFile(e.dataTransfer.files[0]); }}
                className={`relative w-full h-[192px] rounded-[4px] border-2 border-dashed flex items-center justify-center text-center transition-colors ${picked ? "" : "cursor-pointer"} ${dragOver ? "border-[#5c96f6] bg-[#f0f6ff]" : "border-[#c4c7cc]"}`}
              >
                <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={e => pickFile(e.target.files?.[0])} />
                {!picked ? (
                  <p className="text-[15px] text-[#585858] leading-relaxed px-6"><b className="text-[#2d353c]">Soltar</b> archivos aquí o <b className="text-[#2d353c]">click</b><br />para subir desde computadora</p>
                ) : (
                  <Thumb picked={picked} progress={progress} onRemove={() => { stopAll(); setPicked(null); setProgress(null); }} />
                )}
                {error && (
                  <div className="absolute left-1/2 -translate-x-1/2 -bottom-11 bg-[#ea4335] text-white text-[12px] px-3 py-1.5 rounded whitespace-nowrap shadow animate-in fade-in slide-in-from-top-1">
                    <span className="absolute left-1/2 -translate-x-1/2 -top-1 w-2 h-2 bg-[#ea4335] rotate-45" />{error}
                  </div>
                )}
              </div>
            )}

            {source === "drive" && (
              <div className="w-full h-[192px] rounded-[4px] border border-[#dadce0] flex flex-col items-center justify-center gap-3 text-center">
                {picked ? <Thumb picked={picked} progress={progress} onRemove={() => setPicked(null)} /> : (
                  <>
                    <span className="text-[#585858]"><Icon name="drive" /></span>
                    <p className="text-[13px] text-[#585858] px-6">Elige {kind === "file" ? "un archivo" : "una imagen"} de tu Google Drive</p>
                    <button onClick={() => pickDemo()} className="h-9 px-4 rounded-[6px] border border-[#dadce0] text-[13px] text-[#2d353c] hover:bg-[#f5f5f5]">Abrir Google Drive</button>
                  </>
                )}
              </div>
            )}

            {source === "url" && (
              <div className="w-full flex flex-col items-center gap-4">
                {picked && progress === null ? (
                  <div className="w-full h-[192px] rounded-[4px] border-2 border-dashed border-[#c4c7cc] flex items-center justify-center">
                    <Thumb picked={picked} progress={null} onRemove={() => setPicked(null)} />
                  </div>
                ) : (
                  <>
                    <svg width="58" height="67" viewBox="0 0 58 67" fill="none" aria-hidden>
                      <rect x="16" y="6" width="26" height="22" rx="2" transform="rotate(8 16 6)" fill="#4fc3f7" />
                      <path d="M24 22l5-6 5 5 3-3 5 6z" fill="#fff" opacity=".8" />
                      <path d="M2 24a3 3 0 0 1 3-3h14l4 4h30a3 3 0 0 1 3 3v31a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3z" fill="#fcd87b" />
                    </svg>
                    <label className="block w-full border border-[#dadce0] rounded-[6px] px-3 pt-1.5 pb-1.5 focus-within:border-[#5c96f6]">
                      <span className="block text-[11px] text-[#6b7280] leading-4">Pegar URL</span>
                      <input
                        value={url}
                        onFocus={() => !url && setUrl(DEMO_URL[kind])}
                        onChange={e => { setUrl(e.target.value); setError(null); }}
                        placeholder="Insertar URL"
                        className="w-full bg-transparent outline-none text-[14px] text-[#2d353c]"
                      />
                    </label>
                    {progress !== null ? (
                      <div className="w-full flex items-center gap-3 text-[12px] text-[#585858]">
                        <span className="w-8">{Math.round(progress)}%</span>
                        <div className="flex-1 h-2 rounded-full bg-[#e5e7eb] overflow-hidden"><div className="h-full bg-[#1a73e8] transition-[width] duration-100" style={{ width: `${progress}%` }} /></div>
                        <button onClick={() => { stopAll(); setPicked(null); setProgress(null); }} className="text-[#1a73e8] hover:underline">Cancelar</button>
                      </div>
                    ) : (
                      <button onClick={uploadFromUrl} disabled={!url.trim()} className={`h-9 px-4 rounded-[6px] text-[13px] ${url.trim() ? "bg-[#1a73e8] text-white hover:bg-[#1765cc]" : "border border-[#dadce0] text-[#9aa0a6]"}`}>Subir</button>
                    )}
                    {error && <p className="-mt-2 text-[12px] text-[#ea4335] text-center">{error}</p>}
                  </>
                )}
              </div>
            )}

            {/* Footer (under the source panel, as in Figma 03) */}
            <div className="flex gap-4 mt-10">
              <button onClick={onClose} className="h-9 px-4 rounded-[6px] border border-[#c4c7cc] text-[13px] font-medium text-[#2d353c] hover:bg-[#f5f5f5]">Cancelar</button>
              <button onClick={accept} disabled={!ready} className={`h-9 px-4 rounded-[6px] text-[13px] font-medium text-white ${ready ? "bg-[#1a73e8] hover:bg-[#1765cc]" : "bg-[#a8c7fa] cursor-not-allowed"}`}>Aceptar</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Thumb({ picked, progress, onRemove }: { picked: Picked; progress: number | null; onRemove: () => void }) {
  return (
    <div className="relative w-[124px] h-[124px] rounded-[12px] overflow-hidden shadow-sm group animate-in fade-in zoom-in-90 duration-200">
      {picked.isImage ? (
        <img src={picked.src} alt="" className={`w-full h-full object-cover ${progress !== null ? "brightness-75" : ""}`} />
      ) : (
        <div className={`w-full h-full bg-[#f1f3f4] flex items-start justify-center pt-4 ${progress !== null ? "brightness-90" : ""}`}><FileBadge ext={(picked.fileName.match(/\.(\w+)$/)?.[1] ?? "").toLowerCase()} /></div>
      )}
      {progress !== null ? (
        <div className="absolute left-5 right-5 top-1/2 -translate-y-1/2 h-4 rounded-full bg-white/70 overflow-hidden">
          <div className="h-full bg-[#1a73e8] transition-[width] duration-100" style={{ width: `${progress}%` }} />
        </div>
      ) : (
        <>
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 text-[11px] text-[#2d353c] group-hover:opacity-0 transition-opacity">
            <span className="bg-white/85 px-1.5 rounded">{picked.fileSize}</span>
            <span className="bg-white/85 px-1.5 rounded max-w-[100px] truncate">{picked.fileName}</span>
          </div>
          <button
            onClick={e => { e.stopPropagation(); onRemove(); }}
            title="Quitar imagen"
            className="absolute inset-0 m-auto w-11 h-11 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
          ><Icon name="close" /></button>
        </>
      )}
    </div>
  );
}

// Document icon with the file extension (used for non-image uploads and in the Archivo tab).
export function FileBadge({ ext, size = 40 }: { ext: string; size?: number }) {
  const color = ext === "pdf" ? "#d93025" : /docx?/.test(ext) ? "#1a73e8" : /xlsx?|csv/.test(ext) ? "#188038" : /pptx?/.test(ext) ? "#e37400" : "#2d353c";
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 40 48" fill="none" aria-hidden>
      <path d="M4 3a3 3 0 0 1 3-3h19l10 10v35a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#2d353c" />
      <path d="M26 0v7a3 3 0 0 0 3 3h7" fill="#5f6368" />
      <rect x="0" y="22" width="34" height="15" rx="2" fill={color} />
      <text x="17" y="33" textAnchor="middle" fontFamily="Roboto, sans-serif" fontSize="10" fontWeight="700" fill="#fff">{(ext || "doc").toUpperCase().slice(0, 4)}</text>
    </svg>
  );
}
