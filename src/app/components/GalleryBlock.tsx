import { useEffect, useRef, useState } from "react";
import fotoCallejon from "../../assets/demo/g-callejon.jpg";
import fotoCalle from "../../assets/demo/g-calle-japon.jpg";
import fotoBosque from "../../assets/demo/g-bosque.jpg";
import fotoPradera from "../../assets/demo/g-pradera.jpg";

// Gallery block for the text editor, following the "03-PH-Galería" Figma flow:
// 02 Abierto (fields + "Soltar archivos aquí") → 03 Cargado (thumbnails) →
// 04 Preview (photo cards: Autor / Pie de foto / Tags) → 07 Carrousel or 08 Lista in the note.

export interface Photo {
  id: string;
  src: string;
  fileName: string;
  fileSize: string;
  author: string;
  caption: string;
  tags: string;
}

export interface GalleryData {
  title: string;
  summary: string;
  type: "carrousel" | "lista";
  size: "original" | "completo" | "mediano";
  photos: Photo[];
}

export const DEMO_GALLERY: GalleryData = {
  title: "Lugares para trabajar en remoto",
  summary: "Cuatro escenarios que inspiran a equipos distribuidos alrededor del mundo.",
  type: "carrousel",
  size: "completo",
  photos: [
    { id: "p1", src: fotoCallejon, fileName: "callejon-cultura.jpg", fileSize: "262 KB", author: "Gerardo Juárez", caption: "Turistas y vecinos en el Callejón de la Cultura", tags: "ciudad, cultura" },
    { id: "p2", src: fotoCalle, fileName: "calle-comercial.jpg", fileSize: "313 KB", author: "Ana Morales", caption: "Comercios iluminados al caer la tarde", tags: "ciudad, noche" },
    { id: "p3", src: fotoBosque, fileName: "sendero-bosque.jpg", fileSize: "190 KB", author: "Luis Peña", caption: "Un sendero entre árboles para desconectar", tags: "naturaleza" },
    { id: "p4", src: fotoPradera, fileName: "pradera-amanecer.jpg", fileSize: "212 KB", author: "Ales Krivec", caption: "Pradera al amanecer", tags: "naturaleza, paisaje" },
  ],
};

export function parseGallery(content: string): GalleryData | null {
  try { return content ? (JSON.parse(content) as GalleryData) : null; } catch { return null; }
}

const newPhotoId = () => Math.random().toString(36).slice(2, 9);
const formatSize = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`);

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
function Chevron({ dir = "down", size = 12 }: { dir?: "down" | "left" | "right"; size?: number }) {
  const d = dir === "down" ? "M2.5 4.5L6 8l3.5-3.5" : dir === "left" ? "M7.5 2.5L4 6l3.5 3.5" : "M4.5 2.5L8 6l-3.5 3.5";
  return <svg width={size} height={size} viewBox="0 0 12 12" fill="none"><path d={d} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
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

// ── Form fields (floating label, like the Figma "00-Form" inputs) ────────────

function Field({ label, value, onChange, multiline, small }: { label: string; value: string; onChange: (v: string) => void; multiline?: boolean; small?: boolean }) {
  const filled = value.length > 0;
  const text = small ? "text-[12px]" : "text-[14px]";
  const common = `w-full outline-none bg-transparent ${text} text-[#373737] font-['Roboto',sans-serif] resize-none placeholder:text-[#adb5bd]`;
  return (
    <label className={`block bg-white border rounded-[6px] ${small ? "px-2" : "px-3"} transition-colors ${filled ? "pt-1 pb-1.5" : small ? "py-1.5" : "py-3"} border-[#dadce0] focus-within:border-[#5c96f6]`}>
      {filled && <span className="block text-[10px] text-[#6b7280] leading-4">{label}</span>}
      {multiline ? (
        <textarea rows={2} className={common} placeholder={label} value={value} onChange={e => onChange(e.target.value)} />
      ) : (
        <input className={common} placeholder={label} value={value} onChange={e => onChange(e.target.value)} />
      )}
    </label>
  );
}

function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <label className="relative block border border-[#dadce0] rounded-[6px] px-3 pt-1 pb-1.5 bg-white">
      <span className="block text-[10px] text-[#6b7280] leading-4">{label}</span>
      <select value={value} onChange={e => onChange(e.target.value as T)} className="w-full appearance-none bg-transparent outline-none text-[14px] text-[#373737]">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <span className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#585858]"><Chevron /></span>
    </label>
  );
}

// ── Upload card ───────────────────────────────────────────────────────────────

type Uploading = { photo: Photo; progress: number };

interface CardProps {
  initial: GalleryData | null;
  demo?: "auto" | "prefill";
  onAccept: (g: GalleryData) => void;
  onCancel: () => void;
  onUp: () => void;
  onDown: () => void;
}

function GalleryUploadCard({ initial, demo, onAccept, onCancel, onUp, onDown }: CardProps) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [summary, setSummary] = useState(initial?.summary ?? "");
  const [type, setType] = useState<GalleryData["type"]>(initial?.type ?? "carrousel");
  const [size, setSize] = useState<GalleryData["size"]>(initial?.size ?? "original");
  const [photos, setPhotos] = useState<Photo[]>(initial?.photos ?? []);
  const [uploading, setUploading] = useState<Uploading[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dragOver, setDragOver] = useState(false);
  const [pressAccept, setPressAccept] = useState(false);
  const [hintAccept, setHintAccept] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Simulated upload: each file shows a thumbnail with a progress bar, then joins the photo grid.
  function upload(list: Photo[], stagger = 350) {
    list.forEach((photo, i) => {
      later(() => {
        setUploading(u => [...u, { photo, progress: 0 }]);
        let p = 0;
        const tick = () => {
          p = Math.min(100, p + 12 + Math.random() * 16);
          setUploading(u => u.map(x => (x.photo.id === photo.id ? { ...x, progress: p } : x)));
          if (p >= 100) later(() => { setUploading(u => u.filter(x => x.photo.id !== photo.id)); setPhotos(ps => [...ps, photo]); }, 250);
          else later(tick, 90);
        };
        later(tick, 100);
      }, i * stagger);
    });
  }

  function pickFiles(files: FileList | null | undefined) {
    const imgs = Array.from(files ?? []).filter(f => f.type.startsWith("image/"));
    upload(imgs.map(f => ({ id: newPhotoId(), src: URL.createObjectURL(f), fileName: f.name, fileSize: formatSize(f.size), author: "", caption: "", tags: "" })));
  }

  const updatePhoto = (id: string, patch: Partial<Photo>) => setPhotos(ps => ps.map(p => (p.id === id ? { ...p, ...patch } : p)));
  const removePhotos = (ids: Set<string>) => { setPhotos(ps => ps.filter(p => !ids.has(p.id))); setSelected(new Set()); };
  const toggle = (id: string) => setSelected(s => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const ready = photos.length > 0 && uploading.length === 0;
  const accept = () => { if (ready) onAccept({ title, summary, type, size, photos }); };

  // Scripted fill with the 4 sample photos. "auto" (portfolio demo) presses Aceptar;
  // "prefill" (user picked Galería from "+", or clicked a cleared card) stops so the user accepts.
  const [filling, setFilling] = useState(false);
  function runFill(mode: "auto" | "prefill") {
    setFilling(true);
    const fast = mode === "prefill";
    const speed = fast ? 16 : 34;
    const typeText = (text: string, set: (s: string) => void, start: number) => {
      for (let i = 1; i <= text.length; i++) later(() => set(text.slice(0, i)), start + i * speed);
      return start + text.length * speed;
    };
    let t = typeText(DEMO_GALLERY.title, setTitle, fast ? 300 : 600);
    t = typeText(DEMO_GALLERY.summary, setSummary, t + 200);
    later(() => setDragOver(true), t + 300);
    later(() => { setDragOver(false); upload(DEMO_GALLERY.photos.map(p => ({ ...p, author: "", caption: "", tags: "" })), fast ? 250 : 400); }, t + (fast ? 700 : 1000));
    t += (fast ? 700 : 1000) + 4 * (fast ? 250 : 400) + 1400;
    // Fill each photo card's author + caption.
    DEMO_GALLERY.photos.forEach((p, i) => {
      later(() => updatePhoto(p.id, { author: p.author, caption: p.caption, tags: p.tags }), t + i * (fast ? 200 : 450));
    });
    t += 4 * (fast ? 200 : 450) + 300;
    later(() => { setType("carrousel"); setSize("completo"); }, t);
    if (fast) { later(() => { setHintAccept(true); setFilling(false); }, t + 300); return; }
    later(() => setPressAccept(true), t + 900);
    later(() => { setPressAccept(false); onAccept(DEMO_GALLERY); }, t + 1200);
  }
  useEffect(() => {
    if (demo) runFill(demo);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo]);

  // "Borrar": wipe the card back to its clean, empty state (a click refills it).
  function clearAll() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setFilling(false);
    setTitle(""); setSummary(""); setType("carrousel"); setSize("original");
    setPhotos([]); setUploading([]); setSelected(new Set());
    setDragOver(false); setPressAccept(false); setHintAccept(false);
  }
  const isEmpty = !filling && !title && !summary && photos.length === 0 && uploading.length === 0;

  return (
    <div data-gallery-card className="my-3 bg-white border border-[#dadce0] rounded-[8px] shadow-[0_2px_8px_rgba(0,0,0,0.08)] font-['Roboto',sans-serif]" contentEditable={false}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 h-[50px] border-b border-[#dadce0]">
        <span className="text-[16px] font-medium text-[#373737]">Galería</span>
        <button onClick={clearAll} className="text-[13px] text-[#d93025] hover:underline px-1">Borrar</button>
      </div>

      {/* Fields + drop zone (when the card is clean, a click anywhere here refills it) */}
      <div
        className={`grid grid-cols-[3fr_2fr] gap-6 p-6 ${isEmpty ? "cursor-pointer" : ""}`}
        onClickCapture={e => { if (isEmpty) { e.preventDefault(); e.stopPropagation(); runFill("prefill"); } }}
      >
        <div className="flex flex-col gap-3">
          <Field label="Título" value={title} onChange={setTitle} />
          <Field label="Sumario" value={summary} onChange={setSummary} multiline />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Tipo" value={type} onChange={setType} options={[["carrousel", "Carrousel"], ["lista", "Lista"]]} />
            <Select label="Tamaño" value={size} onChange={setSize} options={[["original", "Original"], ["completo", "Ancho completo"], ["mediano", "Mediano"]]} />
          </div>
        </div>

        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={e => { e.preventDefault(); setDragOver(false); pickFiles(e.dataTransfer.files); }}
          className={`rounded-[6px] border-2 border-dashed flex flex-col items-center justify-center text-center min-h-[192px] p-3 cursor-pointer transition-colors ${dragOver ? "border-[#5c96f6] bg-[#f0f6ff]" : "border-[#dadce0] bg-[#fafafa]"}`}
        >
          <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={e => pickFiles(e.target.files)} />
          {uploading.length === 0 ? (
            <>
              <UploadCloud />
              <p className="mt-2 text-[15px] text-[#585858]">Soltar archivos aquí</p>
              <p className="text-[12px] text-[#9aa0a6]">o <span className="text-[#0d6efd]">selecciona varias fotos</span> · JPG, PNG</p>
              {photos.length > 0 && <p className="mt-2 text-[12px] text-[#1e8e3e]">✓ {photos.length} {photos.length === 1 ? "foto cargada" : "fotos cargadas"}</p>}
            </>
          ) : (
            <div className="flex flex-wrap justify-center gap-2">
              {uploading.map(({ photo, progress }) => (
                <div key={photo.id} className="relative w-[72px] h-[72px] rounded-[10px] overflow-hidden border-2 border-[#00acac] animate-in fade-in zoom-in-90 duration-200">
                  <img src={photo.src} alt="" className="w-full h-full object-cover opacity-70" />
                  <div className="absolute inset-x-0 bottom-0 bg-black/55 text-white text-[9px] leading-tight px-1 py-0.5 text-left">
                    <div>{photo.fileSize}</div>
                    <div className="truncate">{photo.fileName}</div>
                  </div>
                  <div className="absolute top-1 inset-x-1 h-1 rounded-full bg-white/50 overflow-hidden"><div className="h-full bg-[#4285f4]" style={{ width: `${progress}%` }} /></div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Photo cards (Figma 04 Preview / 05 Ordenar / 06 Deseleccionar) */}
      {photos.length > 0 && (
        <div className="border-t border-[#dadce0] px-6 pt-4 pb-2">
          <div className="flex items-center justify-end gap-4 text-[12px] mb-3">
            {selected.size > 0 && <span className="text-[#6b7280] mr-auto">{selected.size} {selected.size === 1 ? "imagen seleccionada" : "imágenes seleccionadas"}</span>}
            <button
              onClick={() => setSelected(selected.size === photos.length ? new Set() : new Set(photos.map(p => p.id)))}
              className="text-[#0d6efd] hover:underline"
            >{selected.size === photos.length ? "Deseleccionar todos" : "Seleccionar todos"}</button>
            <button onClick={() => removePhotos(selected)} disabled={selected.size === 0} className={selected.size ? "text-[#0d6efd] hover:underline" : "text-[#adb5bd]"}>Borrar</button>
          </div>
          <div className="grid grid-cols-3 gap-4">
            {photos.map(p => (
              <div key={p.id} className={`relative bg-white rounded-[6px] p-2 shadow-[0_0_4px_rgba(0,0,0,0.12),0_4px_4px_rgba(52,61,65,0.12)] animate-in fade-in slide-in-from-bottom-2 duration-300 ${selected.has(p.id) ? "ring-2 ring-[#5c96f6]" : ""}`}>
                <div className="flex items-center justify-between h-6 mb-1">
                  <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} className="accent-[#4285f4]" title="Seleccionar" />
                  <button onClick={() => removePhotos(new Set([p.id]))} title="Quitar foto" className="w-6 h-6 flex items-center justify-center text-[#585858] hover:text-[#111]">✕</button>
                </div>
                <div className="h-[130px] bg-[#dee2e6] flex items-center justify-center overflow-hidden">
                  <img src={p.src} alt="" className="max-h-full max-w-full object-contain" />
                </div>
                <div className="flex flex-col gap-2 mt-2">
                  <Field small label="Autor" value={p.author} onChange={v => updatePhoto(p.id, { author: v })} />
                  <Field small label="Pie de foto" value={p.caption} onChange={v => updatePhoto(p.id, { caption: v })} multiline />
                  <Field small label="Tags" value={p.tags} onChange={v => updatePhoto(p.id, { tags: v })} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="flex justify-end gap-3 px-6 py-5">
        <button onClick={onCancel} className="h-9 px-4 rounded-[6px] border border-[#dadce0] text-[13px] text-[#373737] hover:bg-[#f5f5f5]">Cancelar</button>
        <button
          onClick={accept}
          disabled={!ready}
          className={`h-9 px-4 rounded-[6px] text-[13px] text-white transition-all ${ready ? "bg-[#4285f4] hover:bg-[#3367d6]" : "bg-[#a8c4f5] cursor-not-allowed"} ${pressAccept ? "scale-95 bg-[#3367d6]" : ""} ${hintAccept && ready ? "ring-4 ring-[#4285f4]/30 animate-pulse" : ""}`}
        >Aceptar</button>
      </div>
    </div>
  );
}

// ── Rendered gallery (used in the editor and in the reader preview) ─────────

export function GalleryView({ gallery, mobile }: { gallery: GalleryData; mobile?: boolean }) {
  const [i, setI] = useState(0);
  const photos = gallery.photos;
  if (photos.length === 0) return null;
  const p = photos[Math.min(i, photos.length - 1)];
  const credit = (ph: Photo) => (ph.caption || ph.author) && <>{ph.caption}{ph.author && ` (${ph.author})`}</>;

  return (
    <div className="font-['Roboto',sans-serif]">
      {(gallery.title || gallery.summary) && (
        <div className="mb-3">
          {gallery.title && <h3 className={`${mobile ? "text-[18px]" : "text-[22px]"} font-semibold text-[#1f2937] leading-tight`}>{gallery.title}</h3>}
          {gallery.summary && <p className="text-[13px] text-[#6b7280] mt-1">{gallery.summary}</p>}
        </div>
      )}

      {gallery.type === "carrousel" ? (
        <div>
          <div className="relative bg-[#111] rounded-[4px] overflow-hidden">
            <div className={`${mobile ? "h-[230px]" : gallery.size === "mediano" ? "h-[300px]" : "h-[420px]"} flex items-center justify-center`}>
              <img key={p.id} src={p.src} alt={p.caption} className="max-h-full max-w-full object-contain animate-in fade-in duration-300" />
            </div>
            {photos.length > 1 && (
              <>
                <button onClick={() => setI((i - 1 + photos.length) % photos.length)} title="Anterior" className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 hover:bg-white text-[#1f2937] flex items-center justify-center shadow"><Chevron dir="left" size={16} /></button>
                <button onClick={() => setI((i + 1) % photos.length)} title="Siguiente" className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/85 hover:bg-white text-[#1f2937] flex items-center justify-center shadow"><Chevron dir="right" size={16} /></button>
                <span className="absolute right-2 top-2 text-[11px] text-white bg-black/50 rounded-full px-2 py-0.5">{Math.min(i, photos.length - 1) + 1} / {photos.length}</span>
              </>
            )}
          </div>
          <div className="flex items-start justify-between gap-3 mt-2">
            <p className="text-[12px] text-[#6b7280]">{credit(p)}</p>
            <div className="flex gap-1.5 pt-1 shrink-0">
              {photos.map((ph, k) => <button key={ph.id} onClick={() => setI(k)} className={`w-1.5 h-1.5 rounded-full ${k === i ? "bg-[#4285f4]" : "bg-[#d1d5db]"}`} />)}
            </div>
          </div>
        </div>
      ) : (
        <div className={`${mobile ? "columns-1" : "columns-3"} gap-4`}>
          {photos.map(ph => (
            <figure key={ph.id} className="break-inside-avoid mb-4">
              <img src={ph.src} alt={ph.caption} className="w-full rounded-[2px]" />
              <figcaption className="text-[12px] text-[#2d353c] mt-1.5">{credit(ph)}</figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Block wrapper ─────────────────────────────────────────────────────────────

export function GalleryBlock({ content, demo, onChange, onRemove, onUp, onDown }: {
  content: string;
  demo?: "auto" | "prefill";
  onChange: (content: string) => void;
  onRemove: () => void;
  onUp: () => void;
  onDown: () => void;
}) {
  const gallery = parseGallery(content);
  const [editing, setEditing] = useState(!gallery);
  const [cleared, setCleared] = useState(false); // after "Borrar" show a clean card, don't auto-run the demo

  if (editing || !gallery) {
    return (
      <GalleryUploadCard
        initial={gallery}
        demo={gallery || cleared ? undefined : demo}
        onAccept={g => { onChange(JSON.stringify(g)); setEditing(false); }}
        onCancel={() => (gallery ? setEditing(false) : onRemove())}
        onUp={onUp}
        onDown={onDown}
      />
    );
  }
  return (
    <figure className="my-4 group animate-in fade-in zoom-in-95 duration-300" contentEditable={false}>
      <div className="flex justify-end pb-2 mb-3 border-b border-[#e5e7eb] opacity-60 group-hover:opacity-100 transition-opacity">
        <div className="flex items-center gap-2 text-[13px]">
          <button onClick={() => setEditing(true)} className="text-[#0d6efd] hover:underline px-1">Editar</button>
          <div className="w-px h-5 bg-[#dadce0]" />
          <button onClick={() => { setCleared(true); onChange(""); setEditing(true); }} className="text-[#d93025] hover:underline px-1">Borrar</button>
        </div>
      </div>
      <GalleryView gallery={gallery} />
    </figure>
  );
}
