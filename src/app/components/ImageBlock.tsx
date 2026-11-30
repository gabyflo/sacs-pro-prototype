import { useEffect, useRef, useState } from "react";
import demoPhoto from "../../assets/demo/foto-demo.jpg";

// Image block for the text editor. Flow (from the FORMULARIO-EDITOR Figma templates):
// 1. "Imagen" card: caption/author/size fields + "Soltar archivos aquí" drop zone
// 2. Uploading → loaded thumbnail (name + size, removable)
// 3. Aceptar → image rendered inline with caption and Editar / ↓ / ↑ / ✕ controls

export interface ImageData {
  src: string;
  fileName: string;
  fileSize: string;
  caption: string;
  author: string;
  size: "original" | "completo" | "mediano";
}

export const DEMO_IMAGE: ImageData = {
  src: demoPhoto,
  fileName: "callejon-cultura.jpg",
  fileSize: "141 KB",
  caption: "Turistas locales y extranjeros disfrutando del Callejón de la Cultura",
  author: "Gerardo Juárez",
  size: "completo",
};

export function parseImage(content: string): ImageData | null {
  try { return content ? (JSON.parse(content) as ImageData) : null; } catch { return null; }
}

// ── Icons ─────────────────────────────────────────────────────────────────────

function CircleArrow({ dir }: { dir: "up" | "down" }) {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
      <circle cx="11" cy="11" r="10" stroke="currentColor" strokeWidth="1.4" />
      <path d={dir === "down" ? "M11 6v10M7 12l4 4 4-4" : "M11 16V6M7 10l4-4 4 4"} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function CircleX() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
      <circle cx="11" cy="11" r="10" stroke="currentColor" strokeWidth="1.4" />
      <path d="M7.5 7.5l7 7M14.5 7.5l-7 7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
function UploadCloud() {
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
      <path d="M7 18a4.5 4.5 0 0 1-.9-8.9A6 6 0 0 1 17.7 8.6 4 4 0 0 1 17 18" stroke="#9aa0a6" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M12 12v8M9 15l3-3 3 3" stroke="#9aa0a6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function Chevron() {
  return <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 4.5L6 8l3.5-3.5" stroke="#585858" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function BlockControls({ onUp, onDown, onRemove, onEdit }: { onUp: () => void; onDown: () => void; onRemove: () => void; onEdit?: () => void }) {
  return (
    <div className="flex items-center gap-2 text-[#585858]">
      {onEdit && (
        <>
          <button onClick={onEdit} className="text-[#0d6efd] text-[13px] hover:underline px-1">Editar</button>
          <div className="w-px h-5 bg-[#dadce0]" />
        </>
      )}
      <button onClick={onDown} title="Bajar" className="hover:text-[#373737]"><CircleArrow dir="down" /></button>
      <button onClick={onUp} title="Subir" className="hover:text-[#373737]"><CircleArrow dir="up" /></button>
      <button onClick={onRemove} title="Quitar" className="hover:text-[#373737]"><CircleX /></button>
    </div>
  );
}

// ── Floating-label field (matches the Figma "00-Form" inputs) ───────────────

function Field({ label, value, onChange, multiline }: { label: string; value: string; onChange: (v: string) => void; multiline?: boolean }) {
  const filled = value.length > 0;
  const common = "w-full outline-none bg-transparent text-[14px] text-[#373737] font-['Roboto',sans-serif] resize-none";
  return (
    <label className={`block border rounded-[6px] px-3 transition-colors ${filled ? "pt-1.5 pb-2" : "py-3"} border-[#dadce0] focus-within:border-[#5c96f6]`}>
      {filled && <span className="block text-[11px] text-[#6b7280] leading-4">{label}</span>}
      {multiline ? (
        <textarea rows={2} className={common} placeholder={label} value={value} onChange={e => onChange(e.target.value)} />
      ) : (
        <input className={common} placeholder={label} value={value} onChange={e => onChange(e.target.value)} />
      )}
    </label>
  );
}

// ── Upload card ───────────────────────────────────────────────────────────────

type UploadState = "empty" | "uploading" | "loaded";

interface CardProps {
  initial: ImageData | null;
  demo?: boolean;
  onAccept: (img: ImageData) => void;
  onCancel: () => void;
  onUp: () => void;
  onDown: () => void;
}

function formatSize(bytes: number) {
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}

function ImageUploadCard({ initial, demo, onAccept, onCancel, onUp, onDown }: CardProps) {
  const [state, setState] = useState<UploadState>(initial ? "loaded" : "empty");
  const [file, setFile] = useState<Pick<ImageData, "src" | "fileName" | "fileSize"> | null>(initial);
  const [caption, setCaption] = useState(initial?.caption ?? "");
  const [author, setAuthor] = useState(initial?.author ?? "");
  const [size, setSize] = useState<ImageData["size"]>(initial?.size ?? "original");
  const [progress, setProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [pressAccept, setPressAccept] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Simulated upload with a progress bar, so the flow reads well in the demo/animation.
  function startUpload(f: Pick<ImageData, "src" | "fileName" | "fileSize">) {
    setFile(f);
    setState("uploading");
    setProgress(0);
    let p = 0;
    const tick = () => {
      p = Math.min(100, p + 9 + Math.random() * 14);
      setProgress(p);
      if (p >= 100) later(() => setState("loaded"), 200);
      else later(tick, 90);
    };
    later(tick, 120);
  }

  function pickFile(f: File | undefined) {
    if (!f || !f.type.startsWith("image/")) return;
    startUpload({ src: URL.createObjectURL(f), fileName: f.name, fileSize: formatSize(f.size) });
  }

  const ready = state === "loaded" && file;
  const accept = () => { if (ready) onAccept({ ...file, caption, author, size }); };

  // Demo script: drop the sample photo, type caption + author, press Aceptar.
  useEffect(() => {
    if (!demo) return;
    const typeText = (text: string, set: (s: string) => void, start: number) => {
      for (let i = 1; i <= text.length; i++) later(() => set(text.slice(0, i)), start + i * 38);
      return start + text.length * 38;
    };
    later(() => setDragOver(true), 700);
    later(() => { setDragOver(false); startUpload(DEMO_IMAGE); }, 1300);
    let t = typeText(DEMO_IMAGE.caption, setCaption, 2900);
    t = typeText(DEMO_IMAGE.author, setAuthor, t + 400);
    later(() => setSize("completo"), t + 400);
    later(() => setPressAccept(true), t + 1000);
    later(() => { setPressAccept(false); onAccept(DEMO_IMAGE); }, t + 1300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo]);

  return (
    <div className="my-3 bg-white border border-[#dadce0] rounded-[8px] shadow-[0_2px_8px_rgba(0,0,0,0.08)] font-['Roboto',sans-serif]" contentEditable={false}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-[50px] border-b border-[#dadce0]">
        <span className="text-[16px] font-medium text-[#373737]">Imagen</span>
        <BlockControls onUp={onUp} onDown={onDown} onRemove={onCancel} />
      </div>

      {/* Body: fields + drop zone */}
      <div className="grid grid-cols-[1fr_300px] gap-6 p-6">
        <div className="flex flex-col gap-4">
          <Field label="Pie de foto" value={caption} onChange={setCaption} multiline />
          <Field label="Autor / Crédito" value={author} onChange={setAuthor} />
          <label className="relative block border border-[#dadce0] rounded-[6px] px-3 pt-1.5 pb-2">
            <span className="block text-[11px] text-[#6b7280] leading-4">Tamaño</span>
            <select value={size} onChange={e => setSize(e.target.value as ImageData["size"])} className="w-full appearance-none bg-transparent outline-none text-[14px] text-[#373737]">
              <option value="original">Original</option>
              <option value="completo">Ancho completo</option>
              <option value="mediano">Mediano</option>
            </select>
            <span className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"><Chevron /></span>
          </label>
        </div>

        <div
          onClick={() => state === "empty" && inputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={e => { e.preventDefault(); setDragOver(false); pickFile(e.dataTransfer.files[0]); }}
          className={`relative rounded-[6px] border-2 border-dashed flex flex-col items-center justify-center text-center min-h-[192px] transition-colors ${dragOver ? "border-[#5c96f6] bg-[#f0f6ff]" : "border-[#dadce0] bg-[#fafafa]"} ${state === "empty" ? "cursor-pointer" : ""}`}
        >
          <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={e => pickFile(e.target.files?.[0])} />

          {state === "empty" && (
            <>
              <UploadCloud />
              <p className="mt-2 text-[15px] text-[#585858]">Soltar archivos aquí</p>
              <p className="text-[12px] text-[#9aa0a6]">o <span className="text-[#0d6efd]">selecciona un archivo</span> · JPG, PNG</p>
            </>
          )}

          {state !== "empty" && file && (
            <div className="flex flex-col items-center gap-3 w-full px-4">
              <div className="relative w-[120px] h-[120px] rounded-[8px] overflow-hidden shadow-sm">
                <img src={file.src} alt="" className={`w-full h-full object-cover transition-opacity ${state === "uploading" ? "opacity-50" : ""}`} />
                <div className="absolute inset-x-0 bottom-0 bg-black/55 text-white text-[10px] leading-tight px-1.5 py-1 text-left">
                  <div>{file.fileSize}</div>
                  <div className="truncate">{file.fileName}</div>
                </div>
                {state === "loaded" && (
                  <button
                    onClick={(e) => { e.stopPropagation(); setFile(null); setState("empty"); }}
                    title="Quitar imagen"
                    className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center text-[12px] hover:bg-black/80"
                  >✕</button>
                )}
              </div>
              {state === "uploading" ? (
                <div className="w-full max-w-[180px]">
                  <div className="h-1.5 rounded-full bg-[#e5e7eb] overflow-hidden"><div className="h-full bg-[#4285f4] transition-[width] duration-100" style={{ width: `${progress}%` }} /></div>
                  <p className="mt-1 text-[11px] text-[#6b7280]">Subiendo… {Math.round(progress)}%</p>
                </div>
              ) : (
                <p className="text-[12px] text-[#1e8e3e]">✓ Imagen cargada</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex justify-end gap-3 px-6 pb-5">
        <button onClick={onCancel} className="h-9 px-4 rounded-[6px] border border-[#dadce0] text-[13px] text-[#373737] hover:bg-[#f5f5f5]">Cancelar</button>
        <button
          onClick={accept}
          disabled={!ready}
          className={`h-9 px-4 rounded-[6px] text-[13px] text-white transition-all ${ready ? "bg-[#4285f4] hover:bg-[#3367d6]" : "bg-[#a8c4f5] cursor-not-allowed"} ${pressAccept ? "scale-95 bg-[#3367d6]" : ""}`}
        >Aceptar</button>
      </div>
    </div>
  );
}

// ── Rendered image ────────────────────────────────────────────────────────────

function ImageView({ img, onEdit, onUp, onDown, onRemove }: { img: ImageData; onEdit: () => void; onUp: () => void; onDown: () => void; onRemove: () => void }) {
  const width = img.size === "mediano" ? "max-w-[60%]" : img.size === "original" ? "max-w-[80%]" : "w-full";
  return (
    <figure className="my-4 group font-['Roboto',sans-serif] animate-in fade-in zoom-in-95 duration-300" contentEditable={false}>
      <div className="flex justify-end pb-2 mb-3 border-b border-[#e5e7eb] opacity-60 group-hover:opacity-100 transition-opacity">
        <BlockControls onEdit={onEdit} onUp={onUp} onDown={onDown} onRemove={onRemove} />
      </div>
      <img src={img.src} alt={img.caption} className={`${width} mx-auto rounded-[4px]`} />
      {(img.caption || img.author) && (
        <figcaption className="mt-2 text-[12px] text-[#6b7280]">
          {img.caption}{img.author && ` (${img.author})`}
        </figcaption>
      )}
    </figure>
  );
}

// ── Block wrapper ─────────────────────────────────────────────────────────────

export function ImageBlock({ content, demo, onChange, onRemove, onUp, onDown }: {
  content: string;
  demo?: boolean;
  onChange: (content: string) => void;
  onRemove: () => void;
  onUp: () => void;
  onDown: () => void;
}) {
  const img = parseImage(content);
  const [editing, setEditing] = useState(!img);

  if (editing || !img) {
    return (
      <ImageUploadCard
        initial={img}
        demo={demo && !img}
        onAccept={(data) => { onChange(JSON.stringify(data)); setEditing(false); }}
        onCancel={() => (img ? setEditing(false) : onRemove())}
        onUp={onUp}
        onDown={onDown}
      />
    );
  }
  return <ImageView img={img} onEdit={() => setEditing(true)} onUp={onUp} onDown={onDown} onRemove={onRemove} />;
}
