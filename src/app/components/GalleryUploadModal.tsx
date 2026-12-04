import { useEffect, useRef, useState } from "react";
import fotoCallejon from "../../assets/demo/g-callejon.jpg";
import fotoCalle from "../../assets/demo/g-calle-japon.jpg";
import fotoBosque from "../../assets/demo/g-bosque.jpg";
import fotoPradera from "../../assets/demo/g-pradera.jpg";
import { IMAGE_SIZES, type GalleryPhoto, type ImageSize } from "../noteData";
import { FloatSelect, Icon, WATERMARKS } from "./ImageUploadModal";

// Multi-photo "Subir Imagen" modal for the Galería tab (Figma "4-Galeria" 01 Subir → 02 Progreso → 03 Éxito y Error).
// Clicking the drop zone (or the empty URL field) fills it with the 4 sample photos, like the rest of the prototype.

type Item = { id: string; src: string; fileName: string; fileSize: string; w: number; h: number; progress: number | null; author: string; caption: string; tags: string };

const DEMO = [
  { src: fotoCallejon, fileName: "callejon-cultura.jpg", fileSize: "262 KB", author: "Gerardo Juárez", caption: "Turistas y vecinos en el Callejón de la Cultura", tags: "ciudad, cultura" },
  { src: fotoCalle, fileName: "calle-comercial.jpg", fileSize: "313 KB", author: "Ana Morales", caption: "Comercios iluminados al caer la tarde", tags: "ciudad, noche" },
  { src: fotoBosque, fileName: "sendero-bosque.jpg", fileSize: "190 KB", author: "Luis Peña", caption: "Un sendero entre árboles para desconectar", tags: "naturaleza" },
  { src: fotoPradera, fileName: "pradera-amanecer.jpg", fileSize: "212 KB", author: "Ales Krivec", caption: "Pradera al amanecer", tags: "naturaleza, paisaje" },
];
const DEMO_URL = "https://fotos.elsitio.com/2026/callejon-cultura.jpg";

const newId = () => Math.random().toString(36).slice(2, 9);
const formatSize = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`);
const loadSize = (src: string) => new Promise<{ w: number; h: number }>(res => {
  const im = new Image();
  im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight });
  im.src = src;
});

export default function GalleryUploadModal({ open, onClose, onAccept }: { open: boolean; onClose: () => void; onAccept: (photos: GalleryPhoto[], watermark: string) => void }) {
  const [source, setSource] = useState<"computer" | "drive" | "url">("computer");
  const [size, setSize] = useState<ImageSize>("nota");
  const [watermark, setWatermark] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  const stopAll = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => () => stopAll(), []);

  useEffect(() => {
    if (!open) return;
    stopAll();
    setSource("computer"); setSize("nota"); setWatermark(""); setItems([]); setError(null); setUrl("");
  }, [open]);

  if (!open) return null;

  // Each photo appears with its own progress bar, staggered (Figma 02).
  async function addItems(list: Omit<Item, "id" | "w" | "h" | "progress">[]) {
    const withSizes = await Promise.all(list.map(async x => ({ ...x, ...(await loadSize(x.src)), id: newId(), progress: 0 })));
    withSizes.forEach((item, i) => {
      later(() => {
        setItems(prev => [...prev, item]);
        let v = 0;
        const tick = () => {
          v = Math.min(100, v + 10 + Math.random() * 16);
          setItems(prev => prev.map(x => (x.id === item.id ? { ...x, progress: v >= 100 ? null : v } : x)));
          if (v < 100) later(tick, 100);
        };
        later(tick, 120);
      }, i * 300);
    });
  }

  const addDemo = (n = DEMO.length) => { setError(null); addItems(DEMO.slice(0, n)); };

  function pickFiles(files: FileList | null | undefined) {
    const all = Array.from(files ?? []);
    const ok = all.filter(f => /^image\/(jpeg|png|webp)$/.test(f.type));
    setError(ok.length < all.length ? "Solo archivos JPG, PNG o WEBP" : null);
    addItems(ok.map(f => ({ src: URL.createObjectURL(f), fileName: f.name, fileSize: formatSize(f.size), author: "", caption: "", tags: "" })));
  }

  function uploadFromUrl() {
    if (!/^https?:\/\/\S+\.(jpe?g|png|webp)(\?.*)?$/i.test(url.trim())) { setError("Dirección URL inválida. Por favor intenta de nuevo."); return; }
    setError(null);
    addItems([{ ...DEMO[0], fileName: decodeURIComponent(url.trim().split("/").pop() || DEMO[0].fileName) }]);
    setUrl("");
  }

  const uploading = items.some(x => x.progress !== null);
  const ready = items.length > 0 && !uploading;

  function accept() {
    onAccept(items.map(x => ({
      id: x.id, src: x.src, naturalWidth: x.w, naturalHeight: x.h,
      fileName: x.fileName, fileSize: x.fileSize,
      url: `https://www.elsitio.com/imagenes/${x.fileName.replace(/\.\w+$/, "")}`,
      tipo: "Foto", author: x.author, caption: x.caption, tags: x.tags,
      size, watermark, rotation: 0, focus: { x: 0.5, y: 0.5 },
    })), watermark);
  }

  const Thumbs = () => (
    <div className="flex flex-wrap justify-center gap-3">
      {items.map(x => (
        <div key={x.id} className="relative w-[72px] h-[72px] rounded-[10px] overflow-hidden shadow-sm group animate-in fade-in zoom-in-90 duration-200">
          <img src={x.src} alt="" className={`w-full h-full object-cover ${x.progress !== null ? "brightness-75" : ""}`} />
          {x.progress !== null ? (
            <div className="absolute left-3 right-3 top-1/2 -translate-y-1/2 h-2 rounded-full bg-white/70 overflow-hidden">
              <div className="h-full bg-[#1a73e8] transition-[width] duration-100" style={{ width: `${x.progress}%` }} />
            </div>
          ) : (
            <>
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex flex-col items-center text-[9px] leading-tight text-[#2d353c] group-hover:opacity-0 transition-opacity">
                <span className="bg-white/85 px-1 rounded">{x.fileSize}</span>
                <span className="bg-white/85 px-1 rounded max-w-[64px] truncate">{x.fileName}</span>
              </div>
              <button
                onClick={e => { e.stopPropagation(); setItems(prev => prev.filter(y => y.id !== x.id)); }}
                title="Quitar"
                className="absolute inset-0 m-auto w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              ><Icon name="close" /></button>
            </>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 animate-in fade-in duration-150" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-[8px] shadow-xl w-[961px] max-w-[94vw] font-['Roboto',sans-serif] animate-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-6 h-[62px] border-b border-[#dadce0]">
          <span className="text-[18px] text-[#2d353c]">Subir Imagen</span>
          <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#f0f0f0] text-[#585858]" title="Cerrar"><Icon name="close" /></button>
        </div>

        <div className="flex min-h-[340px]">
          {/* Source menu */}
          <div className="w-[216px] shrink-0 border-r border-[#dadce0] pt-10 pr-10">
            {([["computer", "Mi Computadora"], ["drive", "Google Drive"], ["url", "Link (URL)"]] as const).map(([id, label]) => (
              <button key={id} onClick={() => { setSource(id); setError(null); }} className={`w-full flex items-center gap-3 pl-8 h-10 rounded-r-full text-[13px] text-left transition-colors ${source === id ? "bg-[#e8f0fe] text-[#1a73e8]" : "text-[#2d353c] hover:bg-[#f5f5f5]"}`}>
                <Icon name={id} />{label}
              </button>
            ))}
          </div>

          {/* Settings applied to every photo */}
          <div className="w-[321px] shrink-0 border-r border-[#dadce0] px-10 pt-10 pb-8 flex flex-col gap-4">
            <FloatSelect label="Tamaño" value={size} onChange={v => setSize(v as ImageSize)} options={(Object.keys(IMAGE_SIZES) as ImageSize[]).map(k => [k, IMAGE_SIZES[k].label])} />
            <FloatSelect label="Marca de Agua" value={watermark} onChange={setWatermark} options={WATERMARKS.map(w => [w, w || "– Asignar Marca de Agua –"])} />
            <p className="text-[11px] text-[#9aa0a6] leading-snug">El tamaño y la marca de agua se aplican a todas las fotos. Después puedes editar cada una.</p>
          </div>

          {/* Source panel */}
          <div className="flex-1 px-10 pt-10 pb-8 flex flex-col items-center">
            {source === "url" ? (
              <div className="w-full flex flex-col items-center gap-4">
                {items.length > 0 && <Thumbs />}
                <label className="block w-full border border-[#dadce0] rounded-[6px] px-3 pt-1.5 pb-1.5 focus-within:border-[#5c96f6]">
                  <span className="block text-[11px] text-[#6b7280] leading-4">Pegar URL</span>
                  <input value={url} onFocus={() => !url && setUrl(DEMO_URL)} onChange={e => { setUrl(e.target.value); setError(null); }} placeholder="Insertar URL" className="w-full bg-transparent outline-none text-[14px] text-[#2d353c]" />
                </label>
                {error && <p className="-mt-2 text-[12px] text-[#ea4335] text-center">{error}</p>}
                <button onClick={uploadFromUrl} disabled={!url.trim()} className={`h-9 px-4 rounded-[6px] text-[13px] ${url.trim() ? "bg-[#1a73e8] text-white hover:bg-[#1765cc]" : "border border-[#dadce0] text-[#9aa0a6]"}`}>Subir</button>
              </div>
            ) : source === "drive" ? (
              <div className="w-full min-h-[192px] rounded-[4px] border border-[#dadce0] flex flex-col items-center justify-center gap-3 p-4 text-center">
                {items.length > 0 ? <Thumbs /> : (
                  <>
                    <span className="text-[#585858]"><Icon name="drive" /></span>
                    <p className="text-[13px] text-[#585858]">Elige varias fotos de tu Google Drive</p>
                    <button onClick={() => addDemo()} className="h-9 px-4 rounded-[6px] border border-[#dadce0] text-[13px] text-[#2d353c] hover:bg-[#f5f5f5]">Abrir Google Drive</button>
                  </>
                )}
              </div>
            ) : (
              <div
                onClick={() => (items.length === 0 ? addDemo() : inputRef.current?.click())}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={e => { e.preventDefault(); setDragOver(false); pickFiles(e.dataTransfer.files); }}
                className={`relative w-full min-h-[192px] rounded-[4px] border-2 border-dashed flex items-center justify-center text-center p-4 cursor-pointer transition-colors ${dragOver ? "border-[#5c96f6] bg-[#f0f6ff]" : "border-[#c4c7cc]"}`}
              >
                <input ref={inputRef} type="file" accept="image/*" multiple className="hidden" onChange={e => pickFiles(e.target.files)} />
                {items.length === 0 ? (
                  <p className="text-[15px] text-[#585858] leading-relaxed"><b className="text-[#2d353c]">Soltar</b> archivos aquí o <b className="text-[#2d353c]">click</b> para subir<br />desde computadora</p>
                ) : <Thumbs />}
                {error && (
                  <div className="absolute left-1/2 -translate-x-1/2 -bottom-4 bg-[#ea4335] text-white text-[12px] px-3 py-1.5 rounded whitespace-nowrap shadow animate-in fade-in slide-in-from-top-1">
                    <span className="absolute left-1/2 -translate-x-1/2 -top-1 w-2 h-2 bg-[#ea4335] rotate-45" />{error}
                  </div>
                )}
              </div>
            )}
            {items.length > 0 && !uploading && source !== "url" && <p className="mt-3 text-[12px] text-[#1e8e3e]">✓ {items.length} {items.length === 1 ? "foto cargada" : "fotos cargadas"} · clic en la zona para agregar más</p>}

            <div className="flex gap-4 mt-8">
              <button onClick={onClose} className="h-9 px-4 rounded-[6px] border border-[#c4c7cc] text-[13px] font-medium text-[#2d353c] hover:bg-[#f5f5f5]">Cancelar</button>
              <button onClick={accept} disabled={!ready} className={`h-9 px-4 rounded-[6px] text-[13px] font-medium text-white ${ready ? "bg-[#1a73e8] hover:bg-[#1765cc]" : "bg-[#a8c7fa] cursor-not-allowed"}`}>Aceptar</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
